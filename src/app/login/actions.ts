"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/tokens";
import { sendMail } from "@/lib/mailer";

export type LoginState =
  | { error?: string; unverifiedEmail?: string }
  | undefined;

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    return { error: "Invalid email or password." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (valid) {
      return {
        error: "Please verify your email before signing in.",
        unverifiedEmail: email,
      };
    }
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw error;
  }
}

export type ResendState = { message: string } | undefined;

export async function resendVerificationAction(
  email: string
): Promise<ResendState> {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && !user.emailVerified) {
    const token = await createToken(email, "EMAIL_VERIFICATION");
    const url = `${process.env.APP_URL}/verify-email?token=${token}`;
    await sendMail({
      to: email,
      subject: "Verify your email",
      text: `Click the link to verify your email:\n\n${url}`,
    });
  }

  return { message: "If that account exists, we've sent a new verification email." };
}
