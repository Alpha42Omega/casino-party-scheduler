import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { QuoteForm } from "../../quote-form";

export default async function EditQuotePage({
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
  if (quote.status === "ACCEPTED" || quote.status === "DECLINED") {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit quote</h1>
      <QuoteForm
        mode="edit"
        quoteId={quote.id}
        initialValues={{
          clientName: quote.clientName,
          clientEmail: quote.clientEmail,
          eventDate: quote.eventDate ? format(quote.eventDate, "yyyy-MM-dd") : "",
          location: quote.location ?? "",
          notes: quote.notes ?? "",
          validUntil: quote.validUntil
            ? format(quote.validUntil, "yyyy-MM-dd")
            : "",
          taxRate: String(quote.taxRate),
          discountType: quote.discountType,
          discountValue: String(quote.discountValue),
        }}
        initialLineItems={quote.lineItems.map((item) => ({
          description: item.description,
          quantity: String(item.quantity),
          unitPrice: String(item.unitPrice),
        }))}
      />
    </div>
  );
}
