import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { EventForm } from "../event-form";

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ clientName?: string; location?: string; date?: string }>;
}) {
  const user = await requireRole("OWNER");
  const { clientName, location, date } = await searchParams;

  const [tables, chipInventory] = await Promise.all([
    prisma.gameTable.findMany({
      where: { ownerId: user.id },
      orderBy: { name: "asc" },
    }),
    prisma.chipInventory.findUnique({ where: { ownerId: user.id } }),
  ]);

  const hasPrefill = Boolean(clientName || location || date);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New event</h1>
      <EventForm
        mode="new"
        tables={tables}
        fullTraysAvailable={chipInventory?.fullTraysAvailable ?? 0}
        initialValues={
          hasPrefill
            ? {
                title: "",
                clientName: clientName ?? "",
                location: location ?? "",
                date: date ?? "",
                startTime: "",
                endTime: "",
                notes: "",
                traysNeeded: "0",
              }
            : undefined
        }
      />
    </div>
  );
}
