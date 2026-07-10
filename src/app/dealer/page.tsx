import { format, startOfDay } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { applyForGameAction, withdrawSignupAction } from "./actions";

export default async function DealerHomePage() {
  const user = await requireRole("DEALER");

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      date: { gte: startOfDay(new Date()) },
    },
    orderBy: { date: "asc" },
    include: {
      games: { include: { signups: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Open events</h1>

      {events.length === 0 && (
        <p className="text-neutral-500">
          No upcoming events are open for applications right now. Check back
          soon.
        </p>
      )}

      <ul className="flex flex-col gap-4">
        {events.map((event) => (
          <li key={event.id} className="rounded border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{event.title}</span>
              <span className="text-sm text-neutral-500">
                {format(event.date, "EEE, MMM d yyyy")}
              </span>
            </div>
            <p className="text-sm text-neutral-500">
              {event.startTime}&ndash;{event.endTime} &middot; {event.location}
            </p>

            <ul className="mt-3 flex flex-col gap-2">
              {event.games.map((game) => {
                const mySignup = game.signups.find(
                  (s) => s.dealerId === user.id
                );
                const approvedCount = game.signups.filter(
                  (s) => s.status === "APPROVED"
                ).length;
                const full = approvedCount >= game.slotsNeeded && !mySignup;

                return (
                  <li
                    key={game.id}
                    className="flex items-center justify-between rounded bg-neutral-50 px-3 py-2"
                  >
                    <div>
                      <span className="text-sm font-medium">{game.name}</span>
                      <span className="ml-2 text-xs text-neutral-500">
                        {approvedCount}/{game.slotsNeeded} filled
                      </span>
                      {game.notes && (
                        <p className="text-xs text-neutral-400">{game.notes}</p>
                      )}
                    </div>

                    {mySignup ? (
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs ${
                            mySignup.status === "APPROVED"
                              ? "text-green-700"
                              : "text-amber-700"
                          }`}
                        >
                          {mySignup.status === "APPROVED"
                            ? "Confirmed"
                            : "Application pending"}
                        </span>
                        <form
                          action={async () => {
                            "use server";
                            await withdrawSignupAction(mySignup.id);
                          }}
                        >
                          <button
                            type="submit"
                            className="text-sm text-red-600 underline"
                          >
                            {mySignup.status === "APPROVED"
                              ? "Cancel"
                              : "Withdraw"}
                          </button>
                        </form>
                      </div>
                    ) : full ? (
                      <span className="text-sm text-neutral-400">Full</span>
                    ) : (
                      <form
                        action={async () => {
                          "use server";
                          await applyForGameAction(game.id);
                        }}
                      >
                        <button
                          type="submit"
                          className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white"
                        >
                          Apply
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
