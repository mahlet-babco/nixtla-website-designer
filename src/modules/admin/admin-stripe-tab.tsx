"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CreditCard,
  Receipt,
  Loader2,
  AlertTriangle,
  Trash2,
  ExternalLink,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { UserRow } from "./users-table";
import { getAccessToken } from "@/shared/lib/admin-utils";

interface StripeCustomer {
  id: string;
  email: string | null;
  name: string | null;
  created: number;
  currency: string | null;
  balance: number;
  metadata: Record<string, string>;
}

interface StripeSubscription {
  id: string;
  status: string;
  current_period_start: number;
  current_period_end: number;
  plan?: {
    nickname: string | null;
    amount: number | null;
    currency: string;
    interval: string;
  };
  items?: {
    data: Array<{
      price: {
        nickname: string | null;
        unit_amount: number | null;
        currency: string;
        recurring: { interval: string } | null;
      };
    }>;
  };
}

interface StripePaymentMethod {
  id: string;
  type: string;
  card?: { brand: string; last4: string; exp_month: number; exp_year: number };
}

interface StripeInvoice {
  id: string;
  number: string | null;
  status: string | null;
  amount_due: number;
  amount_paid: number;
  currency: string;
  created: number;
  hosted_invoice_url: string | null;
}

interface StripeData {
  customer: StripeCustomer | null;
  subscriptions: StripeSubscription[];
  paymentMethods: StripePaymentMethod[];
  invoices: StripeInvoice[];
  storedCustomerId: string | null;
}

interface AdminStripeTabProps {
  user: UserRow;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

function formatDate(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "active":
    case "paid":
      return "secondary";
    case "past_due":
    case "unpaid":
      return "destructive";
    case "trialing":
      return "default";
    default:
      return "outline";
  }
}

export function AdminStripeTab({ user }: AdminStripeTabProps) {
  const [data, setData] = useState<StripeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteResult, setDeleteResult] = useState<string[] | null>(null);

  const fetchStripeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/admin/users/${user.id}/stripe`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 503) {
        setError(
          "Stripe is not configured. Set STRIPE_SECRET_KEY in environment variables."
        );
        return;
      }

      if (!res.ok) throw new Error("Failed to fetch Stripe data");
      const json: StripeData = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch Stripe data:", err);
      setError("Failed to load Stripe data.");
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchStripeData();
  }, [fetchStripeData]);

  const hasActiveSubscription = data?.subscriptions.some((s) =>
    ["active", "trialing", "past_due"].includes(s.status)
  );

  const handleDelete = async () => {
    if (deleteConfirmation.trim().toLowerCase() !== "delete") return;
    setDeleting(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/admin/users/${user.id}/stripe`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ confirm: "delete" }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete from Stripe");
      }

      const result = await res.json();
      setDeleteResult(result.actions);
      // Refresh data
      await fetchStripeData();
      setShowDeleteConfirm(false);
      setDeleteConfirmation("");
    } catch (err) {
      console.error("Failed to delete from Stripe:", err);
      setError(
        err instanceof Error ? err.message : "Failed to delete from Stripe"
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-semibold">Stripe</h3>
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-semibold">Stripe</h3>
        <div className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-4 py-3">
          <AlertTriangle className="error-icon" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      </div>
    );
  }

  const customer = data?.customer ?? null;
  const subscriptions = data?.subscriptions ?? [];
  const paymentMethods = data?.paymentMethods ?? [];
  const invoices = data?.invoices ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Stripe</h3>
        {customer && (
          <a
            href={`https://dashboard.stripe.com/customers/${customer.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ink-muted transition-colors flex items-center gap-1"
            data-track-event="admin_action"
            data-track-label="view_in_stripe"
            data-track-section="admin_stripe"
            data-track-href={`https://dashboard.stripe.com/customers/${customer.id}`}
          >
            View in Stripe <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      {!customer ? (
        <div className="empty-state-box">
          <CreditCard className="size-10 text-ink-muted mb-4" />
          <h4 className="text-lg font-medium">No Stripe customer</h4>
          <p className="field-hint">
            No Stripe customer found for {user.email}.
          </p>
        </div>
      ) : (
        <>
          {/* Customer Info */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-ink-muted">ID:</span>{" "}
                  <code className="text-xs font-mono">{customer.id}</code>
                </div>
                <div>
                  <span className="text-ink-muted">Email:</span>{" "}
                  {customer.email ?? "—"}
                </div>
                <div>
                  <span className="text-ink-muted">Name:</span>{" "}
                  {customer.name ?? "—"}
                </div>
                <div>
                  <span className="text-ink-muted">Created:</span>{" "}
                  {formatDate(customer.created)}
                </div>
                {customer.balance !== 0 && (
                  <div>
                    <span className="text-ink-muted">Balance:</span>{" "}
                    {formatCurrency(
                      customer.balance,
                      customer.currency ?? "usd"
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Subscriptions */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Subscriptions ({subscriptions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {subscriptions.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  No subscriptions found.
                </p>
              ) : (
                <div className="space-y-3">
                  {subscriptions.map((sub) => {
                    const price = sub.items?.data?.[0]?.price;
                    return (
                      <div key={sub.id} className="border p-3 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <code className="text-xs font-mono">{sub.id}</code>
                          <Badge
                            variant={statusVariant(sub.status)}
                            className="text-xs"
                          >
                            {sub.status}
                          </Badge>
                        </div>
                        {price && (
                          <p className="text-sm">
                            {price.nickname ?? "Plan"} &mdash;{" "}
                            {price.unit_amount != null
                              ? formatCurrency(
                                  price.unit_amount,
                                  price.currency
                                )
                              : "Custom"}{" "}
                            / {price.recurring?.interval ?? "one-time"}
                          </p>
                        )}
                        <p>
                          Period: {formatDate(sub.current_period_start)} &ndash;{" "}
                          {formatDate(sub.current_period_end)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CreditCard className="size-4" />
                Payment Methods ({paymentMethods.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {paymentMethods.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  No payment methods on file.
                </p>
              ) : (
                <div className="space-y-2">
                  {paymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      className="flex items-center gap-3 text-sm border p-3"
                    >
                      <span className="font-medium capitalize">
                        {pm.card?.brand ?? pm.type}
                      </span>
                      {pm.card && (
                        <>
                          <span className="text-ink-muted">
                            •••• {pm.card.last4}
                          </span>
                          <span>
                            Exp {String(pm.card.exp_month).padStart(2, "0")}/
                            {pm.card.exp_year}
                          </span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Invoices */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Receipt className="size-4" />
                Recent Invoices ({invoices.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <p className="text-sm text-ink-muted">No invoices found.</p>
              ) : (
                <div className="space-y-2">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between text-sm border p-3 gap-2 flex-wrap"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs">
                          {inv.number ?? inv.id}
                        </span>
                        <Badge
                          variant={statusVariant(inv.status ?? "")}
                          className="text-xs"
                        >
                          {inv.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <span>
                          {formatCurrency(inv.amount_paid, inv.currency)}
                        </span>
                        <span>{formatDate(inv.created)}</span>
                        {inv.hosted_invoice_url && (
                          <a
                            href={inv.hosted_invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-ink-muted"
                            data-track-event="admin_action"
                            data-track-label="view_invoice"
                            data-track-section="admin_stripe"
                          >
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delete from Stripe */}
          {!hasActiveSubscription && (
            <Card className="border-destructive/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-destructive flex items-center gap-2">
                  <Trash2 className="size-4" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-ink-muted">
                  This user has no active subscription. You can remove them from
                  Stripe entirely. This will cancel any remaining subscriptions,
                  detach payment methods, and delete the customer record.
                </p>

                {deleteResult && (
                  <div className="border bg-surface/30 p-3 space-y-1">
                    <p className="text-xs font-medium text-success">
                      Completed actions:
                    </p>
                    {deleteResult.map((action, i) => (
                      <p key={i}>• {action}</p>
                    ))}
                  </div>
                )}

                {!showDeleteConfirm ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(true)}
                    data-track-event="admin_action"
                    data-track-label="stripe_delete_open"
                    data-track-section="admin_stripe"
                  >
                    <Trash2 className="size-3.5" />
                    Delete from Stripe
                  </Button>
                ) : (
                  <div className="space-y-3 border border-destructive/40 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="error-icon" />
                      <p className="text-sm text-destructive font-medium">
                        This action is irreversible. All Stripe data for this
                        user will be permanently deleted.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="stripe-delete-confirm"
                        className="text-sm font-medium"
                      >
                        Type{" "}
                        <span className="font-supply bg-destructive text-destructive px-1.5 py-0.5 text-xs">
                          delete
                        </span>{" "}
                        to confirm
                      </label>
                      <Input
                        id="stripe-delete-confirm"
                        value={deleteConfirmation}
                        onChange={(e) => setDeleteConfirmation(e.target.value)}
                        placeholder="delete"
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            deleteConfirmation.trim().toLowerCase() === "delete"
                          ) {
                            handleDelete();
                          }
                        }}
                        className="bg-canvas border-border"
                        autoFocus
                        disabled={deleting}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeleteConfirmation("");
                        }}
                        disabled={deleting}
                        data-track-event="admin_action"
                        data-track-label="stripe_delete_cancel"
                        data-track-section="admin_stripe"
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleDelete}
                        disabled={
                          deleteConfirmation.trim().toLowerCase() !==
                            "delete" || deleting
                        }
                        data-track-event="admin_action"
                        data-track-label="stripe_delete_confirm"
                        data-track-section="admin_stripe"
                      >
                        {deleting ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          "Confirm Delete"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {error && (
            <div className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-4 py-3">
              <AlertTriangle className="error-icon" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
