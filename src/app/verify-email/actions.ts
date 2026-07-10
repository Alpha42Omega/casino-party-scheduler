"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { consumeToken } from "@/lib/tokens";

export type VerifyState = { error: string } | undefined;

export async function verifyEmailAction(
  token: string,
  _prevState: VerifyState
): Promise<VerifyState> {
  const email = await consumeToken(token, "EMAIL_VERIFICATION");

  if (!email) {
    return { error: "That verification link is invalid or has expired." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "That verification link is invalid or has expired." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: new Date() },
  });

  redirect("/login?verified=1");
}
