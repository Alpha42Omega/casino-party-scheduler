"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";

async function getOrCreateChipInventory(ownerId: string) {
  const existing = await prisma.chipInventory.findUnique({
    where: { ownerId },
  });
  if (existing) return existing;

  return prisma.chipInventory.create({ data: { ownerId } });
}

const gameTableSchema = z.object({
  name: z.string().min(1, "Table name is required"),
  quantity: z.coerce.number().int().min(0).max(1000),
  notes: z.string().optional(),
});

export async function createGameTableAction(formData: FormData) {
  const user = await requireRole("OWNER");

  const parsed = gameTableSchema.safeParse({
    name: formData.get("name"),
    quantity: formData.get("quantity"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  await prisma.gameTable.create({
    data: {
      name: parsed.data.name,
      quantity: parsed.data.quantity,
      notes: parsed.data.notes || null,
      ownerId: user.id,
    },
  });

  revalidatePath("/owner/inventory");
}

export async function updateGameTableAction(
  tableId: string,
  formData: FormData
) {
  const user = await requireRole("OWNER");

  const parsed = gameTableSchema.safeParse({
    name: formData.get("name"),
    quantity: formData.get("quantity"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  await prisma.gameTable.update({
    where: { id: tableId, ownerId: user.id },
    data: {
      name: parsed.data.name,
      quantity: parsed.data.quantity,
      notes: parsed.data.notes || null,
    },
  });

  revalidatePath("/owner/inventory");
}

export async function deleteGameTableAction(tableId: string) {
  const user = await requireRole("OWNER");

  await prisma.gameTable.delete({
    where: { id: tableId, ownerId: user.id },
  });

  revalidatePath("/owner/inventory");
}

const trayCountSchema = z.object({
  fullTraysAvailable: z.coerce.number().int().min(0).max(100000),
});

export async function updateTrayCountAction(formData: FormData) {
  const user = await requireRole("OWNER");

  const parsed = trayCountSchema.safeParse({
    fullTraysAvailable: formData.get("fullTraysAvailable"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  const inventory = await getOrCreateChipInventory(user.id);

  await prisma.chipInventory.update({
    where: { id: inventory.id },
    data: { fullTraysAvailable: parsed.data.fullTraysAvailable },
  });

  revalidatePath("/owner/inventory");
}

const denominationSchema = z.object({
  label: z.string().min(1, "Label is required"),
  value: z.coerce.number().int().min(0).max(1000000),
  countPerTray: z.coerce.number().int().min(0).max(100000),
});

export async function createChipDenominationAction(formData: FormData) {
  const user = await requireRole("OWNER");

  const parsed = denominationSchema.safeParse({
    label: formData.get("label"),
    value: formData.get("value"),
    countPerTray: formData.get("countPerTray"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  const inventory = await getOrCreateChipInventory(user.id);
  const count = await prisma.chipDenomination.count({
    where: { chipInventoryId: inventory.id },
  });

  await prisma.chipDenomination.create({
    data: {
      chipInventoryId: inventory.id,
      label: parsed.data.label,
      value: parsed.data.value,
      countPerTray: parsed.data.countPerTray,
      order: count,
    },
  });

  revalidatePath("/owner/inventory");
}

export async function updateChipDenominationAction(
  denominationId: string,
  formData: FormData
) {
  const user = await requireRole("OWNER");

  const denomination = await prisma.chipDenomination.findUnique({
    where: { id: denominationId },
    include: { chipInventory: true },
  });
  if (!denomination || denomination.chipInventory.ownerId !== user.id) {
    throw new Error("Not found");
  }

  const parsed = denominationSchema.safeParse({
    label: formData.get("label"),
    value: formData.get("value"),
    countPerTray: formData.get("countPerTray"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  await prisma.chipDenomination.update({
    where: { id: denominationId },
    data: {
      label: parsed.data.label,
      value: parsed.data.value,
      countPerTray: parsed.data.countPerTray,
    },
  });

  revalidatePath("/owner/inventory");
}

export async function deleteChipDenominationAction(denominationId: string) {
  const user = await requireRole("OWNER");

  const denomination = await prisma.chipDenomination.findUnique({
    where: { id: denominationId },
    include: { chipInventory: true },
  });
  if (!denomination || denomination.chipInventory.ownerId !== user.id) {
    throw new Error("Not found");
  }

  await prisma.chipDenomination.delete({ where: { id: denominationId } });

  revalidatePath("/owner/inventory");
}
