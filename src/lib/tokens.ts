import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import type { TokenType } from "@/generated/prisma/enums";

const EXPIRY_MINUTES: Record<TokenType, number> = {
  EMAIL_VERIFICATION: 60 * 24,
  PASSWORD_RESET: 60,
};

export async function createToken(email: string, type: TokenType) {
  await prisma.verificationToken.deleteMany({ where: { email, type } });

  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + EXPIRY_MINUTES[type] * 60_000);

  await prisma.verificationToken.create({
    data: { email, token, type, expires },
  });

  return token;
}

export async function consumeToken(token: string, type: TokenType) {
  const record = await prisma.verificationToken.findUnique({ where: { token } });

  if (!record || record.type !== type) {
    return null;
  }

  await prisma.verificationToken.delete({ where: { token } });

  if (record.expires < new Date()) {
    return null;
  }

  return record.email;
}
