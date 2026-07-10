import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { EventForm } from "../../event-form";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("OWNER");

  const [event, tables, chipInventory] = await Promise.all([
    prisma.event.findUnique({
      where: { id },
      include: { games: { include: { signups: true } } },
    }),
    prisma.gameTable.findMany({
      where: { ownerId: user.id },
      orderBy: { name: "asc" },
    }),
    prisma.chipInventory.findUnique({ where: { ownerId: user.id } }),
  ]);

  if (!event || event.ownerId !== user.id) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit event</h1>
      <EventForm
        mode="edit"
        eventId={event.id}
        tables={tables}
        fullTraysAvailable={chipInventory?.fullTraysAvailable ?? 0}
        initialValues={{
          title: event.title,
          clientName: event.clientName ?? "",
          location: event.location,
          date: format(event.date, "yyyy-MM-dd"),
          startTime: event.startTime,
          endTime: event.endTime,
          notes: event.notes ?? "",
          traysNeeded: String(event.traysNeeded),
        }}
        initialGames={event.games.map((g) => ({
          id: g.id,
          name: g.name,
          slotsNeeded: String(g.slotsNeeded),
          notes: g.notes ?? "",
          signupCount: g.signups.length,
          tableId: g.tableId ?? undefined,
          tablesNeeded: String(g.tablesNeeded),
        }))}
      />
    </div>
  );
}
