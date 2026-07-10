"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function respondToQuoteAction(
  token: string,
  response: "ACCEPTED" | "DECLINED"
) {
  const quote = await prisma.quote.findUnique({ where: { token } });
  if (!quote || quote.status !== "SENT") {
    throw new Error("This quote can't be responded to.");
  }
  if (quote.validUntil && quote.validUntil < new Date()) {
    throw new Error("This quote has expired.");
  }

  await prisma.quote.update({
    where: { token },
    data: { status: response, respondedAt: new Date() },
  });

  revalidatePath(`/quotes/${token}`);
  revalidatePath("/owner/quotes");
}
