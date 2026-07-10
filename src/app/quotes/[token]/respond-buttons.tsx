"use client";

import { useState, useTransition } from "react";
import { respondToQuoteAction } from "./actions";

export function RespondButtons({ token }: { token: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [responded, setResponded] = useState<"ACCEPTED" | "DECLINED" | null>(
    null
  );

  function respond(response: "ACCEPTED" | "DECLINED") {
    setError(null);
    startTransition(async () => {
      try {
        await respondToQuoteAction(token, response);
        setResponded(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  if (responded) {
    return (
      <p className="text-sm font-medium text-green-700">
        {responded === "ACCEPTED"
          ? "Thanks — you've accepted this quote. We'll be in touch to confirm details."
          : "You've declined this quote."}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3">
        <button
          onClick={() => respond("ACCEPTED")}
          disabled={isPending}
          className="rounded bg-green-700 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          Accept quote
        </button>
        <button
          onClick={() => respond("DECLINED")}
          disabled={isPending}
          className="rounded border border-red-300 px-4 py-2 text-sm text-red-600 disabled:opacity-50"
        >
          Decline
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
