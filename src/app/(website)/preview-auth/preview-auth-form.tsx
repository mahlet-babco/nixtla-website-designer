"use client";

import { useActionState } from "react";
import { verifyPreviewPassword } from "./actions";

export function PreviewAuthForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, isPending] = useActionState(
    async (_prev: { error?: string } | null, formData: FormData) => {
      return await verifyPreviewPassword(formData);
    },
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="redirect" value={redirectTo} />
      <div>
        <input
          type="password"
          name="password"
          placeholder="Password"
          required
          autoFocus
          className="w-full rounded-md border bg-canvas px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-alt px-4 py-2 text-sm font-medium text-canvas hover:bg-alt/90 disabled:opacity-50 transition-colors"
      >
        {isPending ? "Verifying..." : "Continue"}
      </button>
    </form>
  );
}
