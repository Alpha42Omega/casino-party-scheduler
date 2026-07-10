import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { withdrawSignupAction } from "../actions";

export default async function MyShiftsPage() {
  const user = await requireRole("DEALER");

  const signups = await prisma.signup.findMany({
    where: { dealerId: user.id },
    include: { game: { include: { event: true } } },
    orderBy: { game: { event: { date: "asc" } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">My shifts</h1>

      {signups.length === 0 && (
        <p className="text-neutral-500">
          You haven&apos;t applied for any games yet.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {signups.map((signup) => {
          const event = signup.game.event;
          const cancelled = event.status === "CANCELLED";

          return (
            <li
              key={signup.id}
              className="flex items-center justify-between rounded border border-neutral-200 p-4"
            >
              <div>
                <p className="font-medium">
                  {signup.game.name} &mdash; {event.title}
                </p>
                <p className="text-sm text-neutral-500">
                  {format(event.date, "EEE, MMM d yyyy")} &middot;{" "}
                  {event.startTime}&ndash;{event.endTime} &middot;{" "}
                  {event.location}
                </p>
                <p
                  className={`text-sm font-medium ${
                    signup.status === "APPROVED"
                      ? "text-green-700"
                      : "text-amber-700"
                  }`}
                >
                  {signup.status === "APPROVED"
                    ? "Confirmed"
                    : "Application pending"}
                </p>
                {cancelled && (
                  <p className="text-sm font-medium text-red-600">
                    This event was cancelled
                  </p>
                )}
              </div>
              <form
                action={async () => {
                  "use server";
                  await withdrawSignupAction(signup.id);
                }}
              >
                <button type="submit" className="text-sm text-red-600 underline">
                  {signup.status === "APPROVED" ? "Cancel" : "Withdraw"}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
