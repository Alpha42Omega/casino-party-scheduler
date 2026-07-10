"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { rangesOverlap } from "@/lib/scheduling";
import { getTableAvailability, getTrayAvailability } from "@/lib/inventory";

const gameSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  slotsNeeded: z.coerce.number().int().min(1).max(50),
  notes: z.string().optional(),
  tableId: z.string().optional(),
  tablesNeeded: z.coerce.number().int().min(0).max(50),
});

const eventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  clientName: z.string().optional(),
  location: z.string().min(1, "Location is required"),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  notes: z.string().optional(),
  traysNeeded: z.coerce.number().int().min(0).max(100000),
  games: z.array(gameSchema).min(1, "Add at least one game"),
});

export type EventFormState = { error?: string } | undefined;

function parseGamesFromFormData(formData: FormData) {
  const games: {
    id?: string;
    name: string;
    slotsNeeded: string;
    notes: string;
    tableId?: string;
    tablesNeeded: string;
  }[] = [];
  let index = 0;
  while (formData.has(`games[${index}].name`)) {
    const idValue = formData.get(`games[${index}].id`);
    const tableIdValue = formData.get(`games[${index}].tableId`);
    games.push({
      id: idValue ? String(idValue) : undefined,
      name: String(formData.get(`games[${index}].name`) ?? ""),
      slotsNeeded: String(formData.get(`games[${index}].slotsNeeded`) ?? "1"),
      notes: String(formData.get(`games[${index}].notes`) ?? ""),
      tableId: tableIdValue ? String(tableIdValue) : undefined,
      tablesNeeded: String(
        formData.get(`games[${index}].tablesNeeded`) ?? "1"
      ),
    });
    index += 1;
  }
  return games;
}

async function validateTableAndTrayAvailability(
  ownerId: string,
  games: { name: string; tableId?: string; tablesNeeded: number }[],
  traysNeeded: number,
  targetEvent: { date: Date; startTime: string; endTime: string },
  excludeEventId?: string
): Promise<string | null> {
  const neededByTable = new Map<string, number>();
  for (const g of games) {
    if (!g.tableId || g.tablesNeeded <= 0) continue;
    neededByTable.set(
      g.tableId,
      (neededByTable.get(g.tableId) ?? 0) + g.tablesNeeded
    );
  }

  for (const [tableId, needed] of neededByTable) {
    const table = await prisma.gameTable.findUnique({ where: { id: tableId } });
    if (!table || table.ownerId !== ownerId) continue;

    const available = await getTableAvailability(
      ownerId,
      tableId,
      targetEvent,
      excludeEventId
    );
    if (needed > available) {
      return `Only ${available} "${table.name}" available for this date/time (need ${needed}).`;
    }
  }

  if (traysNeeded > 0) {
    const available = await getTrayAvailability(
      ownerId,
      targetEvent,
      excludeEventId
    );
    if (traysNeeded > available) {
      return `Only ${available} chip tray(s) available for this date/time (need ${traysNeeded}).`;
    }
  }

  return null;
}

export async function createEventAction(
  _prevState: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  const user = await requireRole("OWNER");

  const games = parseGamesFromFormData(formData).filter((g) => g.name.trim());

  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    clientName: formData.get("clientName"),
    location: formData.get("location"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    notes: formData.get("notes"),
    traysNeeded: formData.get("traysNeeded") ?? "0",
    games,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const data = parsed.data;
  const eventDate = new Date(`${data.date}T00:00:00`);

  const availabilityError = await validateTableAndTrayAvailability(
    user.id,
    data.games,
    data.traysNeeded,
    { date: eventDate, startTime: data.startTime, endTime: data.endTime }
  );
  if (availabilityError) {
    return { error: availabilityError };
  }

  const event = await prisma.event.create({
    data: {
      title: data.title,
      clientName: data.clientName || null,
      location: data.location,
      date: eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      notes: data.notes || null,
      traysNeeded: data.traysNeeded,
      ownerId: user.id,
      games: {
        create: data.games.map((g) => ({
          name: g.name,
          slotsNeeded: g.slotsNeeded,
          notes: g.notes || null,
          tableId: g.tableId || null,
          tablesNeeded: g.tablesNeeded,
        })),
      },
    },
  });

  redirect(`/owner/events/${event.id}`);
}

export async function updateEventAction(
  eventId: string,
  _prevState: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  const user = await requireRole("OWNER");

  const existingEvent = await prisma.event.findUnique({
    where: { id: eventId },
    include: { games: { include: { signups: true } } },
  });

  if (!existingEvent || existingEvent.ownerId !== user.id) {
    throw new Error("Not found");
  }

  const games = parseGamesFromFormData(formData).filter((g) => g.name.trim());

  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    clientName: formData.get("clientName"),
    location: formData.get("location"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    notes: formData.get("notes"),
    traysNeeded: formData.get("traysNeeded") ?? "0",
    games,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const data = parsed.data;
  const eventDate = new Date(`${data.date}T00:00:00`);

  const availabilityError = await validateTableAndTrayAvailability(
    user.id,
    data.games,
    data.traysNeeded,
    { date: eventDate, startTime: data.startTime, endTime: data.endTime },
    eventId
  );
  if (availabilityError) {
    return { error: availabilityError };
  }

  const submittedIds = new Set(
    data.games.filter((g) => g.id).map((g) => g.id)
  );
  const removedGames = existingEvent.games.filter(
    (g) => !submittedIds.has(g.id)
  );
  const blockedRemoval = removedGames.find((g) => g.signups.length > 0);
  if (blockedRemoval) {
    return {
      error: `Can't remove "${blockedRemoval.name}" — dealers are already signed up. Remove their signups first.`,
    };
  }

  for (const g of data.games) {
    if (!g.id) continue;
    const existing = existingEvent.games.find((eg) => eg.id === g.id);
    const approvedCount =
      existing?.signups.filter((s) => s.status === "APPROVED").length ?? 0;
    if (existing && g.slotsNeeded < approvedCount) {
      return {
        error: `"${g.name}" has ${approvedCount} dealers confirmed — remove some before lowering the slot count.`,
      };
    }
  }

  await prisma.$transaction([
    prisma.event.update({
      where: { id: eventId },
      data: {
        title: data.title,
        clientName: data.clientName || null,
        location: data.location,
        date: eventDate,
        startTime: data.startTime,
        endTime: data.endTime,
        notes: data.notes || null,
        traysNeeded: data.traysNeeded,
      },
    }),
    ...removedGames.map((g) => prisma.game.delete({ where: { id: g.id } })),
    ...data.games
      .filter((g): g is typeof g & { id: string } => Boolean(g.id))
      .map((g) =>
        prisma.game.update({
          where: { id: g.id },
          data: {
            name: g.name,
            slotsNeeded: g.slotsNeeded,
            notes: g.notes || null,
            tableId: g.tableId || null,
            tablesNeeded: g.tablesNeeded,
          },
        })
      ),
    ...data.games
      .filter((g) => !g.id)
      .map((g) =>
        prisma.game.create({
          data: {
            name: g.name,
            slotsNeeded: g.slotsNeeded,
            notes: g.notes || null,
            tableId: g.tableId || null,
            tablesNeeded: g.tablesNeeded,
            eventId,
          },
        })
      ),
  ]);

  redirect(`/owner/events/${eventId}`);
}

export async function publishEventAction(eventId: string) {
  const user = await requireRole("OWNER");

  await prisma.event.update({
    where: { id: eventId, ownerId: user.id },
    data: { status: "PUBLISHED" },
  });

  revalidatePath("/owner");
  revalidatePath(`/owner/events/${eventId}`);
  revalidatePath("/dealer");
}

export async function cancelEventAction(eventId: string) {
  const user = await requireRole("OWNER");

  await prisma.event.update({
    where: { id: eventId, ownerId: user.id },
    data: { status: "CANCELLED" },
  });

  revalidatePath("/owner");
  revalidatePath(`/owner/events/${eventId}`);
  revalidatePath("/dealer");
  revalidatePath("/dealer/my-shifts");
}

export async function approveSignupAction(signupId: string) {
  const user = await requireRole("OWNER");

  const signup = await prisma.signup.findUnique({
    where: { id: signupId },
    include: { game: { include: { event: true, signups: true } } },
  });

  if (!signup || signup.game.event.ownerId !== user.id) {
    throw new Error("Not found");
  }

  if (signup.status === "APPROVED") return;

  const approvedCount = signup.game.signups.filter(
    (s) => s.status === "APPROVED"
  ).length;
  if (approvedCount >= signup.game.slotsNeeded) {
    throw new Error("This game is already fully staffed.");
  }

  const otherApprovedShifts = await prisma.signup.findMany({
    where: {
      dealerId: signup.dealerId,
      status: "APPROVED",
      id: { not: signup.id },
      game: { event: { status: { not: "CANCELLED" } } },
    },
    include: { game: { include: { event: true } } },
  });

  const conflict = otherApprovedShifts.find((s) =>
    rangesOverlap(signup.game.event, s.game.event)
  );
  if (conflict) {
    throw new Error(
      `This dealer already has a confirmed shift for ${conflict.game.name} at "${conflict.game.event.title}" during that time.`
    );
  }

  await prisma.signup.update({
    where: { id: signupId },
    data: { status: "APPROVED" },
  });

  revalidatePath(`/owner/events/${signup.game.event.id}`);
  revalidatePath("/owner");
  revalidatePath("/dealer");
  revalidatePath("/dealer/my-shifts");
}

export async function removeSignupAction(signupId: string) {
  const user = await requireRole("OWNER");

  const signup = await prisma.signup.findUnique({
    where: { id: signupId },
    include: { game: { include: { event: true } } },
  });

  if (!signup || signup.game.event.ownerId !== user.id) {
    throw new Error("Not found");
  }

  await prisma.signup.delete({ where: { id: signupId } });

  revalidatePath(`/owner/events/${signup.game.event.id}`);
  revalidatePath("/owner");
  revalidatePath("/dealer");
  revalidatePath("/dealer/my-shifts");
}
