"use client";

export default function DealerError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <p className="text-neutral-700">{error.message || "Something went wrong."}</p>
      <button
        onClick={reset}
        className="rounded bg-neutral-900 px-4 py-2 text-white"
      >
        Try again
      </button>
    </div>
  );
}
