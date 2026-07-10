import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import {
  approveSignupAction,
  cancelEventAction,
  publishEventAction,
  removeSignupAction,
} from "../actions";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("OWNER");

  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      games: {
        include: { signups: { include: { dealer: true } }, table: true },
      },
    },
  });

  if (!event || event.ownerId !== user.id) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{event.title}</h1>
          <p className="text-sm text-neutral-500">
            {format(event.date, "EEE, MMM d yyyy")} &middot; {event.startTime}
            &ndash;{event.endTime} &middot; {event.location}
          </p>
          {event.clientName && (
            <p className="text-sm text-neutral-500">
              Client: {event.clientName}
            </p>
          )}
        </div>
        <span className="rounded bg-neutral-100 px-2 py-1 text-xs uppercase text-neutral-600">
          {event.status}
        </span>
      </div>

      {event.notes && <p className="text-sm text-neutral-600">{event.notes}</p>}

      {event.traysNeeded > 0 && (
        <p className="text-sm text-neutral-600">
          Chip trays needed: {event.traysNeeded}
        </p>
      )}

      <div className="flex gap-3">
        <Link
          href={`/owner/events/${event.id}/edit`}
          className="rounded border border-neutral-300 px-3 py-2 text-sm"
        >
          Edit event
        </Link>
        {event.status !== "PUBLISHED" && event.status !== "CANCELLED" && (
          <form
            action={async () => {
              "use server";
              await publishEventAction(event.id);
            }}
          >
            <button
              type="submit"
              className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
            >
              Publish (open for dealer applications)
            </button>
          </form>
        )}
        {event.status !== "CANCELLED" && (
          <form
            action={async () => {
              "use server";
              await cancelEventAction(event.id);
            }}
          >
            <button
              type="submit"
              className="rounded border border-red-300 px-3 py-2 text-sm text-red-600"
            >
              Cancel event
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="font-medium">Games</h2>
        {event.games.map((game) => {
          const approved = game.signups.filter((s) => s.status === "APPROVED");
          const pending = game.signups.filter((s) => s.status === "PENDING");
          const slotsFull = approved.length >= game.slotsNeeded;

          return (
            <div key={game.id} className="rounded border border-neutral-200 p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{game.name}</span>
                <span className="text-sm text-neutral-500">
                  {approved.length}/{game.slotsNeeded} filled
                </span>
              </div>
              {game.notes && (
                <p className="mt-1 text-sm text-neutral-500">{game.notes}</p>
              )}
              {game.table && (
                <p className="mt-1 text-sm text-neutral-500">
                  Tables: {game.tablesNeeded}&times; {game.table.name}
                </p>
              )}

              <div className="mt-3 flex flex-col gap-1">
                <h3 className="text-xs font-medium uppercase text-neutral-400">
                  Confirmed dealers
                </h3>
                <ul className="flex flex-col gap-2">
                  {approved.map((signup) => (
                    <li
                      key={signup.id}
                      className="flex items-center justify-between rounded bg-neutral-50 px-3 py-2 text-sm"
                    >
                      <span>
                        {signup.dealer.name}{" "}
                        <span className="text-neutral-400">
                          ({signup.dealer.email})
                        </span>
                      </span>
                      <form
                        action={async () => {
                          "use server";
                          await removeSignupAction(signup.id);
                        }}
                      >
                        <button type="submit" className="text-red-600 underline">
                          Remove
                        </button>
                      </form>
                    </li>
                  ))}
                  {approved.length === 0 && (
                    <li className="text-sm text-neutral-400">
                      No dealers confirmed yet.
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-4 flex flex-col gap-1">
                <h3 className="text-xs font-medium uppercase text-neutral-400">
                  Applicants
                </h3>
                <ul className="flex flex-col gap-2">
                  {pending.map((signup) => (
                    <li
                      key={signup.id}
                      className="flex items-center justify-between rounded bg-amber-50 px-3 py-2 text-sm"
                    >
                      <span>
                        {signup.dealer.name}{" "}
                        <span className="text-neutral-400">
                          ({signup.dealer.email})
                        </span>
                      </span>
                      <div className="flex items-center gap-3">
                        <form
                          action={async () => {
                            "use server";
                            await approveSignupAction(signup.id);
                          }}
                        >
                          <button
                            type="submit"
                            disabled={slotsFull}
                            title={slotsFull ? "Slots are already full" : undefined}
                            className="text-green-700 underline disabled:opacity-30"
                          >
                            Approve
                          </button>
                        </form>
                        <form
                          action={async () => {
                            "use server";
                            await removeSignupAction(signup.id);
                          }}
                        >
                          <button type="submit" className="text-red-600 underline">
                            Reject
                          </button>
                        </form>
                      </div>
                    </li>
                  ))}
                  {pending.length === 0 && (
                    <li className="text-sm text-neutral-400">
                      No pending applicants.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
