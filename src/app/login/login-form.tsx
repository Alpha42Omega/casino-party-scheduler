"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  loginAction,
  resendVerificationAction,
  type ResendState,
} from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  const [resendState, resendAction, resendPending] = useActionState<
    ResendState,
    FormData
  >(
    (_prev, formData) =>
      resendVerificationAction(String(formData.get("email") ?? "")),
    undefined
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex flex-col gap-4">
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
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-blue-600 underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      {state?.unverifiedEmail && (
        <form action={resendAction} className="flex flex-col gap-2 rounded border border-amber-200 bg-amber-50 p-3">
          <input type="hidden" name="email" value={state.unverifiedEmail} />
          <p className="text-sm text-amber-800">
            Didn&apos;t get the verification email?
          </p>
          {resendState?.message ? (
            <p className="text-sm text-amber-800">{resendState.message}</p>
          ) : (
            <button
              type="submit"
              disabled={resendPending}
              className="self-start text-sm text-blue-600 underline disabled:opacity-50"
            >
              {resendPending ? "Sending..." : "Resend verification email"}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
