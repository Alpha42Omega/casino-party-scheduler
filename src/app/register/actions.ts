"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/tokens";
import { sendMail } from "@/lib/mailer";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type RegisterState =
  | { error: string }
  | { success: true; email: string; devVerifyUrl?: string }
  | undefined;

export async function registerAction(
  _prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "An account with that email already exists." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: { name, email, passwordHash, role: "DEALER" },
  });

  const token = await createToken(email, "EMAIL_VERIFICATION");
  const url = `${process.env.APP_URL}/verify-email?token=${token}`;

  await sendMail({
    to: email,
    subject: "Verify your email",
    text: `Welcome! Click the link to verify your email and activate your dealer account:\n\n${url}`,
  });

  return {
    success: true,
    email,
    devVerifyUrl: process.env.NODE_ENV !== "production" ? url : undefined,
  };
}
