import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { calculateQuoteTotals, formatCurrency } from "@/lib/quotes";
import {
  deleteQuoteAction,
  markQuoteStatusAction,
  sendQuoteAction,
} from "../actions";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-neutral-100 text-neutral-600",
  SENT: "bg-blue-100 text-blue-700",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
};

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("OWNER");

  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { lineItems: { orderBy: { order: "asc" } } },
  });

  if (!quote || quote.ownerId !== user.id) {
    notFound();
  }

  const totals = calculateQuoteTotals(
    quote.lineItems,
    quote.taxRate,
    quote.discountType,
    quote.discountValue
  );
  const canEdit = quote.status === "DRAFT" || quote.status === "SENT";
  const canRespondManually = quote.status === "DRAFT" || quote.status === "SENT";
  const publicUrl = `${process.env.APP_URL}/quotes/${quote.token}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{quote.clientName}</h1>
          <p className="text-sm text-neutral-500">{quote.clientEmail}</p>
          {quote.eventDate && (
            <p className="text-sm text-neutral-500">
              Proposed date: {format(quote.eventDate, "EEE, MMM d yyyy")}
            </p>
          )}
          {quote.location && (
            <p className="text-sm text-neutral-500">
              Location: {quote.location}
            </p>
          )}
          {quote.validUntil && (
            <p className="text-sm text-neutral-500">
              Valid until: {format(quote.validUntil, "EEE, MMM d yyyy")}
            </p>
          )}
        </div>
        <span
          className={`rounded px-2 py-1 text-xs uppercase ${STATUS_STYLES[quote.status]}`}
        >
          {quote.status}
        </span>
      </div>

      {quote.notes && <p className="text-sm text-neutral-600">{quote.notes}</p>}

      <div className="flex flex-wrap gap-3">
        {canEdit && (
          <Link
            href={`/owner/quotes/${quote.id}/edit`}
            className="rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            Edit
          </Link>
        )}
        {canEdit && (
          <form
            action={async () => {
              "use server";
              await sendQuoteAction(quote.id);
            }}
          >
            <button
              type="submit"
              className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
            >
              {quote.status === "DRAFT" ? "Send to client" : "Resend"}
            </button>
          </form>
        )}
        {canRespondManually && (
          <>
            <form
              action={async () => {
                "use server";
                await markQuoteStatusAction(quote.id, "ACCEPTED");
              }}
            >
              <button
                type="submit"
                className="rounded border border-green-300 px-3 py-2 text-sm text-green-700"
              >
                Mark accepted
              </button>
            </form>
            <form
              action={async () => {
                "use server";
                await markQuoteStatusAction(quote.id, "DECLINED");
              }}
            >
              <button
                type="submit"
                className="rounded border border-red-300 px-3 py-2 text-sm text-red-600"
              >
                Mark declined
              </button>
            </form>
          </>
        )}
        {quote.status === "DRAFT" && (
          <form
            action={async () => {
              "use server";
              await deleteQuoteAction(quote.id);
            }}
          >
            <button type="submit" className="text-sm text-red-600 underline">
              Delete
            </button>
          </form>
        )}
      </div>

      {quote.status === "ACCEPTED" && (
        <Link
          href={`/owner/events/new?clientName=${encodeURIComponent(quote.clientName)}&location=${encodeURIComponent(quote.location ?? "")}&date=${quote.eventDate ? format(quote.eventDate, "yyyy-MM-dd") : ""}`}
          className="self-start rounded bg-green-700 px-3 py-2 text-sm text-white"
        >
          Create event from this quote
        </Link>
      )}

      {quote.sentAt && (
        <div className="rounded border border-neutral-200 bg-neutral-50 p-3">
          <p className="text-xs font-medium uppercase text-neutral-400">
            Client view link
          </p>
          <p className="break-all text-sm text-blue-600">{publicUrl}</p>
          <p className="mt-1 text-xs text-neutral-500">
            No email provider is configured yet, so the email itself is only
            logged to the server console — share this link directly in the
            meantime.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h2 className="font-medium">Line items</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-neutral-500">
              <th className="py-1 font-medium">Description</th>
              <th className="py-1 font-medium">Qty</th>
              <th className="py-1 font-medium">Unit price</th>
              <th className="py-1 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {quote.lineItems.map((item) => (
              <tr key={item.id} className="border-b border-neutral-100">
                <td className="py-2">{item.description}</td>
                <td className="py-2">{item.quantity}</td>
                <td className="py-2">${item.unitPrice.toFixed(2)}</td>
                <td className="py-2 text-right">
                  ${(item.quantity * item.unitPrice).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-col items-end gap-1 pt-2 text-sm">
          <span className="text-neutral-500">
            Subtotal: {formatCurrency(totals.subtotal)}
          </span>
          {totals.discountAmount > 0 && (
            <span className="text-neutral-500">
              Discount ({quote.discountType === "PERCENT"
                ? `${quote.discountValue}%`
                : formatCurrency(quote.discountValue)}
              ): -{formatCurrency(totals.discountAmount)}
            </span>
          )}
          {totals.taxAmount > 0 && (
            <span className="text-neutral-500">
              Tax ({quote.taxRate}%): {formatCurrency(totals.taxAmount)}
            </span>
          )}
          <span className="text-lg font-semibold">
            Total: {formatCurrency(totals.total)}
          </span>
        </div>
      </div>
    </div>
  );
}
