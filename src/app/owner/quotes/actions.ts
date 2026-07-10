"use server";

import crypto from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { sendMail } from "@/lib/mailer";

const lineItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(1000),
  unitPrice: z.coerce.number().min(0).max(1000000),
});

const quoteSchema = z.object({
  clientName: z.string().min(1, "Client name is required"),
  clientEmail: z.email("Enter a valid email"),
  eventDate: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
  validUntil: z.string().optional(),
  taxRate: z.coerce.number().min(0).max(100),
  discountType: z.enum(["PERCENT", "FLAT"]),
  discountValue: z.coerce.number().min(0).max(1000000),
  lineItems: z.array(lineItemSchema).min(1, "Add at least one line item"),
});

export type QuoteFormState = { error?: string } | undefined;

function parseLineItemsFromFormData(formData: FormData) {
  const items: { description: string; quantity: string; unitPrice: string }[] =
    [];
  let index = 0;
  while (formData.has(`lineItems[${index}].description`)) {
    items.push({
      description: String(
        formData.get(`lineItems[${index}].description`) ?? ""
      ),
      quantity: String(formData.get(`lineItems[${index}].quantity`) ?? "1"),
      unitPrice: String(formData.get(`lineItems[${index}].unitPrice`) ?? "0"),
    });
    index += 1;
  }
  return items;
}

export async function createQuoteAction(
  _prevState: QuoteFormState,
  formData: FormData
): Promise<QuoteFormState> {
  const user = await requireRole("OWNER");

  const lineItems = parseLineItemsFromFormData(formData).filter((i) =>
    i.description.trim()
  );

  const parsed = quoteSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    eventDate: formData.get("eventDate"),
    location: formData.get("location"),
    notes: formData.get("notes"),
    validUntil: formData.get("validUntil"),
    taxRate: formData.get("taxRate") ?? "0",
    discountType: formData.get("discountType") ?? "PERCENT",
    discountValue: formData.get("discountValue") ?? "0",
    lineItems,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const data = parsed.data;
  const token = crypto.randomBytes(24).toString("hex");

  const quote = await prisma.quote.create({
    data: {
      token,
      clientName: data.clientName,
      clientEmail: data.clientEmail,
      eventDate: data.eventDate ? new Date(`${data.eventDate}T00:00:00`) : null,
      location: data.location || null,
      notes: data.notes || null,
      validUntil: data.validUntil
        ? new Date(`${data.validUntil}T00:00:00`)
        : null,
      taxRate: data.taxRate,
      discountType: data.discountType,
      discountValue: data.discountValue,
      ownerId: user.id,
      lineItems: {
        create: data.lineItems.map((item, i) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          order: i,
        })),
      },
    },
  });

  redirect(`/owner/quotes/${quote.id}`);
}

export async function updateQuoteAction(
  quoteId: string,
  _prevState: QuoteFormState,
  formData: FormData
): Promise<QuoteFormState> {
  const user = await requireRole("OWNER");

  const existing = await prisma.quote.findUnique({ where: { id: quoteId } });
  if (!existing || existing.ownerId !== user.id) {
    throw new Error("Not found");
  }
  if (existing.status === "ACCEPTED" || existing.status === "DECLINED") {
    return { error: "This quote has already been responded to and can't be edited." };
  }

  const lineItems = parseLineItemsFromFormData(formData).filter((i) =>
    i.description.trim()
  );

  const parsed = quoteSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    eventDate: formData.get("eventDate"),
    location: formData.get("location"),
    notes: formData.get("notes"),
    validUntil: formData.get("validUntil"),
    taxRate: formData.get("taxRate") ?? "0",
    discountType: formData.get("discountType") ?? "PERCENT",
    discountValue: formData.get("discountValue") ?? "0",
    lineItems,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const data = parsed.data;

  await prisma.$transaction([
    prisma.quoteLineItem.deleteMany({ where: { quoteId } }),
    prisma.quote.update({
      where: { id: quoteId },
      data: {
        clientName: data.clientName,
        clientEmail: data.clientEmail,
        eventDate: data.eventDate
          ? new Date(`${data.eventDate}T00:00:00`)
          : null,
        location: data.location || null,
        notes: data.notes || null,
        validUntil: data.validUntil
          ? new Date(`${data.validUntil}T00:00:00`)
          : null,
        taxRate: data.taxRate,
        discountType: data.discountType,
        discountValue: data.discountValue,
        lineItems: {
          create: data.lineItems.map((item, i) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            order: i,
          })),
        },
      },
    }),
  ]);

  redirect(`/owner/quotes/${quoteId}`);
}

export async function sendQuoteAction(quoteId: string) {
  const user = await requireRole("OWNER");

  const quote = await prisma.quote.findUnique({ where: { id: quoteId } });
  if (!quote || quote.ownerId !== user.id) {
    throw new Error("Not found");
  }
  if (quote.status === "ACCEPTED" || quote.status === "DECLINED") {
    throw new Error("This quote has already been responded to.");
  }

  const url = `${process.env.APP_URL}/quotes/${quote.token}`;

  await sendMail({
    to: quote.clientEmail,
    subject: "Your casino party quote",
    text: `Hi ${quote.clientName},\n\nHere's your quote. View and respond here:\n\n${url}`,
  });

  await prisma.quote.update({
    where: { id: quoteId },
    data: { status: "SENT", sentAt: new Date() },
  });

  revalidatePath("/owner/quotes");
  revalidatePath(`/owner/quotes/${quoteId}`);
}

export async function markQuoteStatusAction(
  quoteId: string,
  status: "ACCEPTED" | "DECLINED"
) {
  const user = await requireRole("OWNER");

  const quote = await prisma.quote.findUnique({ where: { id: quoteId } });
  if (!quote || quote.ownerId !== user.id) {
    throw new Error("Not found");
  }
  if (quote.status === "ACCEPTED" || quote.status === "DECLINED") {
    return;
  }

  await prisma.quote.update({
    where: { id: quoteId },
    data: { status, respondedAt: new Date() },
  });

  revalidatePath("/owner/quotes");
  revalidatePath(`/owner/quotes/${quoteId}`);
}

export async function deleteQuoteAction(quoteId: string) {
  const user = await requireRole("OWNER");

  const quote = await prisma.quote.findUnique({ where: { id: quoteId } });
  if (!quote || quote.ownerId !== user.id) {
    throw new Error("Not found");
  }
  if (quote.status !== "DRAFT") {
    throw new Error("Only draft quotes can be deleted.");
  }

  await prisma.quote.delete({ where: { id: quoteId } });

  revalidatePath("/owner/quotes");
}
