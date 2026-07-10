"use client";

import { useActionState } from "react";
import { verifyEmailAction, type VerifyState } from "./actions";

export function VerifyEmailForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<VerifyState, FormData>(
    (prev) => verifyEmailAction(token, prev),
    undefined
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <p className="text-sm text-neutral-500">
        Click below to confirm your email address.
      </p>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Verifying..." : "Verify my email"}
      </button>
    </form>
  );
}
