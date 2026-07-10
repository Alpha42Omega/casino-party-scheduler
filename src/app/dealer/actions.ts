"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { rangesOverlap } from "@/lib/scheduling";

export async function applyForGameAction(gameId: string) {
  const user = await requireRole("DEALER");

  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: { event: true, signups: true },
  });

  if (!game || game.event.status !== "PUBLISHED") {
    throw new Error("This game is not open for applications.");
  }

  const approvedCount = game.signups.filter(
    (s) => s.status === "APPROVED"
  ).length;
  if (approvedCount >= game.slotsNeeded) {
    throw new Error("This game is already fully staffed.");
  }

  const existingSignups = await prisma.signup.findMany({
    where: {
      dealerId: user.id,
      game: { event: { status: { not: "CANCELLED" } } },
    },
    include: { game: { include: { event: true } } },
  });

  const conflict = existingSignups.find((s) =>
    rangesOverlap(game.event, s.game.event)
  );

  if (conflict) {
    throw new Error(
      `You already have ${conflict.status === "APPROVED" ? "a confirmed shift" : "a pending application"} for ${conflict.game.name} at "${conflict.game.event.title}" during that time.`
    );
  }

  await prisma.signup.create({
    data: { gameId, dealerId: user.id, status: "PENDING" },
  });

  revalidatePath("/dealer");
  revalidatePath("/dealer/my-shifts");
}

export async function withdrawSignupAction(signupId: string) {
  const user = await requireRole("DEALER");

  const signup = await prisma.signup.findUnique({ where: { id: signupId } });
  if (!signup || signup.dealerId !== user.id) {
    throw new Error("Not found");
  }

  await prisma.signup.delete({ where: { id: signupId } });

  revalidatePath("/dealer");
  revalidatePath("/dealer/my-shifts");
}
