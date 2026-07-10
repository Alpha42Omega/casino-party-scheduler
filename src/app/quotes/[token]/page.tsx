import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { calculateQuoteTotals, formatCurrency } from "@/lib/quotes";
import { RespondButtons } from "./respond-buttons";

export default async function PublicQuotePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const quote = await prisma.quote.findUnique({
    where: { token },
    include: { lineItems: { orderBy: { order: "asc" } } },
  });

  if (!quote) {
    notFound();
  }

  if (quote.status === "DRAFT") {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
        <p className="text-neutral-500">This quote isn&apos;t ready to view yet.</p>
      </div>
    );
  }

  const totals = calculateQuoteTotals(
    quote.lineItems,
    quote.taxRate,
    quote.discountType,
    quote.discountValue
  );
  const isExpired = quote.validUntil && quote.validUntil < new Date();

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold">Casino party quote</h1>

      <div className="flex flex-col gap-1 rounded border border-neutral-200 p-4">
        <p className="text-sm text-neutral-500">Prepared for</p>
        <p className="font-medium">{quote.clientName}</p>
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

      {quote.notes && <p className="text-sm text-neutral-600">{quote.notes}</p>}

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

      <div className="flex flex-col items-end gap-1 text-sm">
        <span className="text-neutral-500">
          Subtotal: {formatCurrency(totals.subtotal)}
        </span>
        {totals.discountAmount > 0 && (
          <span className="text-neutral-500">
            Discount: -{formatCurrency(totals.discountAmount)}
          </span>
        )}
        {totals.taxAmount > 0 && (
          <span className="text-neutral-500">
            Tax: {formatCurrency(totals.taxAmount)}
          </span>
        )}
        <span className="text-lg font-semibold">
          Total: {formatCurrency(totals.total)}
        </span>
      </div>

      {quote.status === "SENT" && !isExpired && (
        <RespondButtons token={quote.token} />
      )}
      {quote.status === "SENT" && isExpired && (
        <p className="text-sm font-medium text-red-600">
          This quote has expired. Please contact us for an updated quote.
        </p>
      )}
      {quote.status === "ACCEPTED" && (
        <p className="text-sm font-medium text-green-700">
          You&apos;ve accepted this quote. We&apos;ll be in touch to confirm
          details.
        </p>
      )}
      {quote.status === "DECLINED" && (
        <p className="text-sm text-neutral-500">
          You&apos;ve declined this quote.
        </p>
      )}
    </div>
  );
}
