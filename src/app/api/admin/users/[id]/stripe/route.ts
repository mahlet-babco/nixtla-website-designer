import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAdmin, isAdminError, auditLog } from "@/shared/lib/admin-auth";
import {
  validateNumericId,
  validateStripeDeleteConfirmation,
} from "@/shared/lib/validation";

/**
 * Module-scope Stripe instance. Instantiated once per cold start.
 * Returns null when STRIPE_SECRET_KEY is not set (detected at startup via
 * console warning so misconfiguration is visible in logs immediately).
 */
const stripe: Stripe | null = (() => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    console.warn(
      "[admin/stripe] STRIPE_SECRET_KEY is not set — Stripe endpoints will return 503"
    );
    return null;
  }
  return new Stripe(secretKey);
})();

/**
 * GET: Retrieve Stripe customer info for a user.
 * Looks up the user's email in Stripe and returns customer + subscriptions + payment methods.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe not configured" },
        { status: 503 }
      );
    }

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    const { client } = auth;

    // Get user email
    const { data: user, error: userError } = await client
      .from("users")
      .select("email, details")
      .eq("id", userId)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Also check if we have stripe_customer_id stored in user details
    const storedCustomerId = user.details?.stripe_customer_id ?? null;

    let customer = null;
    let subscriptions: unknown[] = [];
    let paymentMethods: unknown[] = [];
    let invoices: unknown[] = [];

    // Try stored customer ID first, then fall back to email lookup
    if (storedCustomerId) {
      try {
        customer = await stripe.customers.retrieve(storedCustomerId);
        if ((customer as { deleted?: boolean }).deleted) {
          customer = null;
        }
      } catch {
        // Customer might have been deleted from Stripe
        customer = null;
      }
    }

    if (!customer) {
      // Search by email
      const customers = await stripe.customers.list({
        email: user.email,
        limit: 1,
      });
      if (customers.data.length > 0) {
        customer = customers.data[0];
      }
    }

    if (customer && !(customer as { deleted?: boolean }).deleted) {
      const cust = customer as { id: string };

      // Fetch subscriptions, payment methods, and invoices in parallel
      const [subs, pms, invs] = await Promise.all([
        stripe.subscriptions.list({ customer: cust.id, limit: 10 }),
        stripe.paymentMethods.list({ customer: cust.id, limit: 10 }),
        stripe.invoices.list({ customer: cust.id, limit: 5 }),
      ]);

      subscriptions = subs.data;
      paymentMethods = pms.data;
      invoices = invs.data;
    }

    return NextResponse.json({
      customer,
      subscriptions,
      paymentMethods,
      invoices,
      storedCustomerId,
    });
  } catch (error) {
    console.error("Admin stripe error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE: Archive/remove user from Stripe.
 * Cancels all subscriptions, deletes payment methods, and deletes the customer.
 * Also removes stripe_customer_id from our DB.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe not configured" },
        { status: 503 }
      );
    }

    // Require explicit confirmation in request body
    const body = await request.json().catch(() => ({}));
    const confirmError = validateStripeDeleteConfirmation(body.confirm);
    if (confirmError) {
      return NextResponse.json({ error: confirmError }, { status: 400 });
    }

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }
    const { client } = auth;

    // Get user email and stored customer ID
    const { data: user, error: userError } = await client
      .from("users")
      .select("email, details")
      .eq("id", userId)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const storedCustomerId = user.details?.stripe_customer_id ?? null;
    let customerId: string | null = null;

    // Find customer
    if (storedCustomerId) {
      try {
        const cust = await stripe.customers.retrieve(storedCustomerId);
        if (!(cust as { deleted?: boolean }).deleted) {
          customerId = storedCustomerId;
        }
      } catch {
        // not found
      }
    }

    if (!customerId) {
      const customers = await stripe.customers.list({
        email: user.email,
        limit: 1,
      });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      }
    }

    if (!customerId) {
      return NextResponse.json(
        { error: "No Stripe customer found" },
        { status: 404 }
      );
    }

    const actions: string[] = [];

    // 1. Cancel all active, past_due, and trialing subscriptions in parallel
    const subStatuses = ["active", "past_due", "trialing"] as const;
    const subLists = await Promise.all(
      subStatuses.map((status) =>
        stripe.subscriptions.list({ customer: customerId!, status })
      )
    );
    const allSubs = subLists.flatMap((list) => list.data);
    await Promise.all(
      allSubs.map(async (sub) => {
        try {
          await stripe.subscriptions.cancel(sub.id);
          actions.push(`Cancelled ${sub.status} subscription ${sub.id}`);
        } catch (err) {
          // Sub may have been cancelled between list and cancel (race condition)
          actions.push(
            `Failed to cancel subscription ${sub.id}: ${err instanceof Error ? err.message : "unknown error"}`
          );
        }
      })
    );

    // 2. Detach all payment methods in parallel
    const pms = await stripe.paymentMethods.list({ customer: customerId });
    await Promise.all(
      pms.data.map(async (pm) => {
        try {
          await stripe.paymentMethods.detach(pm.id);
          actions.push(`Detached payment method ${pm.id}`);
        } catch (err) {
          actions.push(
            `Failed to detach payment method ${pm.id}: ${err instanceof Error ? err.message : "unknown error"}`
          );
        }
      })
    );

    // 3. Delete the customer
    await stripe.customers.del(customerId);
    actions.push(`Deleted customer ${customerId}`);

    // 4. Remove stripe_customer_id from our DB
    const currentDetails = user.details ?? {};
    const { stripe_customer_id: _, ...restDetails } = currentDetails;

    await client
      .from("users")
      .update({ details: restDetails })
      .eq("id", userId);

    actions.push("Removed stripe_customer_id from database");

    await auditLog({
      admin_email: auth.user.email,
      action: "stripe_customer_deleted",
      target_user_id: userId,
      details: { customer_id: customerId, actions },
    });

    return NextResponse.json({ success: true, actions });
  } catch (error) {
    console.error("Admin stripe delete error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
