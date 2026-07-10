import { prisma } from "@/lib/prisma";
import { rangesOverlap } from "@/lib/scheduling";

type EventTimeRange = { date: Date; startTime: string; endTime: string };

// Availability is scoped to events whose date/time actually overlap the
// target slot — a table booked for one date doesn't affect a different date.
export async function getTableAvailability(
  ownerId: string,
  tableId: string,
  targetEvent: EventTimeRange,
  excludeEventId?: string
) {
  const table = await prisma.gameTable.findUnique({ where: { id: tableId } });
  if (!table || table.ownerId !== ownerId) return 0;

  const games = await prisma.game.findMany({
    where: {
      tableId,
      event: {
        ownerId,
        status: { not: "CANCELLED" },
        ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
      },
    },
    include: { event: true },
  });

  const reserved = games
    .filter((g) => rangesOverlap(targetEvent, g.event))
    .reduce((sum, g) => sum + g.tablesNeeded, 0);

  return table.quantity - reserved;
}

export async function getTrayAvailability(
  ownerId: string,
  targetEvent: EventTimeRange,
  excludeEventId?: string
) {
  const inventory = await prisma.chipInventory.findUnique({
    where: { ownerId },
  });
  const total = inventory?.fullTraysAvailable ?? 0;

  const events = await prisma.event.findMany({
    where: {
      ownerId,
      status: { not: "CANCELLED" },
      traysNeeded: { gt: 0 },
      ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
    },
  });

  const reserved = events
    .filter((e) => rangesOverlap(targetEvent, e))
    .reduce((sum, e) => sum + e.traysNeeded, 0);

  return total - reserved;
}
