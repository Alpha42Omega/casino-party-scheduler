"use client";

import { useActionState, useState } from "react";
import { forgotPasswordAction } from "./actions";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    undefined
  );
  const [email, setEmail] = useState("");

  if (state?.message) {
    return (
      <div className="flex flex-col gap-2 rounded border border-green-200 bg-green-50 p-4">
        <p className="text-sm text-green-800">{state.message}</p>
        {state.devResetUrl && (
          <p className="text-xs text-green-700">
            Dev mode (no email provider configured yet):{" "}
            <a href={state.devResetUrl} className="underline">
              click here to reset
            </a>
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}
