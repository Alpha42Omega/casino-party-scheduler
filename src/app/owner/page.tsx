import Link from "next/link";
import { format } from "date-fns";
import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function OwnerEventsPage() {
  const user = await requireRole("OWNER");

  const events = await prisma.event.findMany({
    where: { ownerId: user.id },
    orderBy: { date: "asc" },
    include: {
      games: {
        include: { signups: true },
      },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your events</h1>
        <Link
          href="/owner/events/new"
          className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
        >
          + New event
        </Link>
      </div>

      {events.length === 0 && (
        <p className="text-neutral-500">
          No events yet. Create your first one to start staffing games.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {events.map((event) => {
          const totalSlots = event.games.reduce(
            (sum, g) => sum + g.slotsNeeded,
            0
          );
          const filledSlots = event.games.reduce(
            (sum, g) =>
              sum + g.signups.filter((s) => s.status === "APPROVED").length,
            0
          );
          const pendingCount = event.games.reduce(
            (sum, g) =>
              sum + g.signups.filter((s) => s.status === "PENDING").length,
            0
          );

          return (
            <li key={event.id}>
              <Link
                href={`/owner/events/${event.id}`}
                className="flex flex-col gap-1 rounded border border-neutral-200 p-4 hover:border-neutral-400"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{event.title}</span>
                  <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs uppercase text-neutral-600">
                    {event.status}
                  </span>
                </div>
                <span className="text-sm text-neutral-500">
                  {format(event.date, "EEE, MMM d yyyy")} &middot;{" "}
                  {event.startTime}&ndash;{event.endTime} &middot;{" "}
                  {event.location}
                </span>
                <span className="text-sm text-neutral-500">
                  {filledSlots}/{totalSlots} dealer slots filled
                  {pendingCount > 0 && (
                    <span className="text-amber-700">
                      {" "}
                      &middot; {pendingCount} pending{" "}
                      {pendingCount === 1 ? "application" : "applications"}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
