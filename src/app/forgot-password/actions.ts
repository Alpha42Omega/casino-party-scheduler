"use server";

import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/tokens";
import { sendMail } from "@/lib/mailer";

export type ForgotPasswordState =
  | { message: string; devResetUrl?: string }
  | undefined;

export async function forgotPasswordAction(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") ?? "").trim();

  let devResetUrl: string | undefined;

  if (email) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = await createToken(email, "PASSWORD_RESET");
      const url = `${process.env.APP_URL}/reset-password?token=${token}`;

      await sendMail({
        to: email,
        subject: "Reset your password",
        text: `Click the link to reset your password (expires in 1 hour):\n\n${url}`,
      });

      if (process.env.NODE_ENV !== "production") {
        devResetUrl = url;
      }
    }
  }

  return {
    message: "If an account exists for that email, we've sent a password reset link.",
    devResetUrl,
  };
}
