import Link from "next/link";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { calculateQuoteTotals, formatCurrency } from "@/lib/quotes";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-neutral-100 text-neutral-600",
  SENT: "bg-blue-100 text-blue-700",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
};

export default async function QuotesPage() {
  const user = await requireRole("OWNER");

  const quotes = await prisma.quote.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { lineItems: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Quotes</h1>
        <Link
          href="/owner/quotes/new"
          className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
        >
          + New quote
        </Link>
      </div>

      {quotes.length === 0 && (
        <p className="text-neutral-500">
          No quotes yet. Create one to send to a prospective client.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {quotes.map((quote) => {
          const totals = calculateQuoteTotals(
            quote.lineItems,
            quote.taxRate,
            quote.discountType,
            quote.discountValue
          );

          return (
            <li key={quote.id}>
              <Link
                href={`/owner/quotes/${quote.id}`}
                className="flex flex-col gap-1 rounded border border-neutral-200 p-4 hover:border-neutral-400"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{quote.clientName}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs uppercase ${STATUS_STYLES[quote.status]}`}
                  >
                    {quote.status}
                  </span>
                </div>
                <span className="text-sm text-neutral-500">
                  {quote.clientEmail}
                  {quote.eventDate &&
                    ` · ${format(quote.eventDate, "EEE, MMM d yyyy")}`}
                </span>
                <span className="text-sm text-neutral-500">
                  Total: {formatCurrency(totals.total)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
