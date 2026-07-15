import { startOfDay } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import {
  createGameTableAction,
  updateGameTableAction,
  deleteGameTableAction,
  updateTrayCountAction,
  createChipDenominationAction,
  updateChipDenominationAction,
  deleteChipDenominationAction,
} from "./actions";

export default async function InventoryPage() {
  const user = await requireRole("OWNER");
  const today = startOfDay(new Date());

  const [tables, chipInventory, tableReservations, trayReservation] =
    await Promise.all([
      prisma.gameTable.findMany({
        where: { ownerId: user.id },
        orderBy: { name: "asc" },
      }),
      prisma.chipInventory.findUnique({
        where: { ownerId: user.id },
        include: { denominations: { orderBy: { order: "asc" } } },
      }),
      prisma.game.groupBy({
        by: ["tableId"],
        where: {
          tableId: { not: null },
          event: {
            ownerId: user.id,
            status: { not: "CANCELLED" },
            date: { gte: today },
          },
        },
        _sum: { tablesNeeded: true },
      }),
      prisma.event.aggregate({
        where: {
          ownerId: user.id,
          status: { not: "CANCELLED" },
          date: { gte: today },
        },
        _sum: { traysNeeded: true },
      }),
    ]);

  const reservedByTableId = new Map(
    tableReservations.map((r) => [r.tableId, r._sum.tablesNeeded ?? 0])
  );

  const denominations = chipInventory?.denominations ?? [];
  const fullTraysAvailable = chipInventory?.fullTraysAvailable ?? 0;
  const traysReserved = trayReservation._sum.traysNeeded ?? 0;
  const traysAvailableNow = fullTraysAvailable - traysReserved;

  const chipsPerTray = denominations.reduce(
    (sum, d) => sum + d.countPerTray,
    0
  );
  const valuePerTray = denominations.reduce(
    (sum, d) => sum + d.countPerTray * d.value,
    0
  );
  const totalChips = chipsPerTray * fullTraysAvailable;
  const totalValue = valuePerTray * fullTraysAvailable;

  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-2xl font-semibold">Inventory</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Game tables</h2>

        <p className="text-xs text-neutral-500">
          &ldquo;Available now&rdquo; sums reservations across all upcoming
          events — for exact date/time availability, the event form checks
          for real scheduling conflicts when you assign a table.
        </p>

        <ul className="flex flex-col gap-2">
          {tables.map((table) => {
            const reserved = reservedByTableId.get(table.id) ?? 0;
            const available = table.quantity - reserved;

            return (
              <li
                key={`${table.id}-${table.name}-${table.quantity}-${table.notes}`}
                className="flex flex-col gap-2 rounded border border-neutral-200 p-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <form
                    action={async (formData) => {
                      "use server";
                      await updateGameTableAction(table.id, formData);
                    }}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_2fr_auto] sm:items-center sm:gap-3"
                  >
                    <input
                      name="name"
                      defaultValue={table.name}
                      className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    />
                    <input
                      name="quantity"
                      type="number"
                      min={0}
                      defaultValue={table.quantity}
                      className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    />
                    <input
                      name="notes"
                      defaultValue={table.notes ?? ""}
                      placeholder="notes"
                      className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded border border-neutral-300 px-3 py-1.5 text-sm"
                    >
                      Save
                    </button>
                  </form>
                  <form
                    action={async () => {
                      "use server";
                      await deleteGameTableAction(table.id);
                    }}
                  >
                    <button
                      type="submit"
                      className="text-sm text-red-600 underline"
                    >
                      Delete
                    </button>
                  </form>
                </div>
                <p className="text-xs text-neutral-500">
                  {table.quantity} owned &middot; {reserved} reserved for{" "}
                  upcoming events &middot;{" "}
                  <span
                    className={available < 0 ? "font-medium text-red-600" : ""}
                  >
                    {available} available now
                  </span>
                </p>
              </li>
            );
          })}
          {tables.length === 0 && (
            <li className="text-sm text-neutral-400">
              No table types added yet.
            </li>
          )}
        </ul>

        <form
          action={createGameTableAction}
          className="grid grid-cols-1 gap-2 rounded border border-dashed border-neutral-300 p-3 sm:grid-cols-[2fr_1fr_2fr_auto] sm:items-center sm:gap-3"
        >
          <input
            name="name"
            placeholder="e.g. Blackjack table"
            required
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          <input
            name="quantity"
            type="number"
            min={0}
            defaultValue={1}
            required
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          <input
            name="notes"
            placeholder="notes (optional)"
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white"
          >
            + Add table type
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Chip trays</h2>

        <form
          key={fullTraysAvailable}
          action={updateTrayCountAction}
          className="flex flex-wrap items-end gap-3 rounded border border-neutral-200 p-3"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="fullTraysAvailable" className="text-sm font-medium">
              Full trays available
            </label>
            <input
              id="fullTraysAvailable"
              name="fullTraysAvailable"
              type="number"
              min={0}
              defaultValue={fullTraysAvailable}
              className="w-32 rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded border border-neutral-300 px-3 py-1.5 text-sm"
          >
            Update
          </button>
        </form>

        <p className="text-xs text-neutral-500">
          {fullTraysAvailable} owned &middot; {traysReserved} reserved for{" "}
          upcoming events &middot;{" "}
          <span
            className={
              traysAvailableNow < 0 ? "font-medium text-red-600" : ""
            }
          >
            {traysAvailableNow} available now
          </span>
        </p>

        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-medium uppercase text-neutral-400">
            Tray contents
          </h3>
          <ul className="flex flex-col gap-2">
            {denominations.map((d) => (
              <li
                key={`${d.id}-${d.label}-${d.value}-${d.countPerTray}`}
                className="flex flex-col gap-2 rounded border border-neutral-200 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <form
                  action={async (formData) => {
                    "use server";
                    await updateChipDenominationAction(d.id, formData);
                  }}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-center sm:gap-3"
                >
                  <input
                    name="label"
                    defaultValue={d.label}
                    className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                  />
                  <input
                    name="value"
                    type="number"
                    min={0}
                    defaultValue={d.value}
                    className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    title="Chip value ($)"
                  />
                  <input
                    name="countPerTray"
                    type="number"
                    min={0}
                    defaultValue={d.countPerTray}
                    className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
                    title="Count per tray"
                  />
                  <button
                    type="submit"
                    className="rounded border border-neutral-300 px-3 py-1.5 text-sm"
                  >
                    Save
                  </button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await deleteChipDenominationAction(d.id);
                  }}
                >
                  <button
                    type="submit"
                    className="text-sm text-red-600 underline"
                  >
                    Delete
                  </button>
                </form>
              </li>
            ))}
            {denominations.length === 0 && (
              <li className="text-sm text-neutral-400">
                No chip denominations added yet.
              </li>
            )}
          </ul>

          <form
            action={createChipDenominationAction}
            className="mt-2 grid grid-cols-1 gap-2 rounded border border-dashed border-neutral-300 p-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-center sm:gap-3"
          >
            <input
              name="label"
              placeholder="e.g. $5 Red"
              required
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
            <input
              name="value"
              type="number"
              min={0}
              placeholder="value ($)"
              required
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
            <input
              name="countPerTray"
              type="number"
              min={0}
              placeholder="count per tray"
              required
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white"
            >
              + Add denomination
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-4">
          <Stat label="Chips per tray" value={chipsPerTray.toLocaleString()} />
          <Stat
            label="Value per tray"
            value={`$${valuePerTray.toLocaleString()}`}
          />
          <Stat
            label="Total chips in inventory"
            value={totalChips.toLocaleString()}
          />
          <Stat
            label="Total value in inventory"
            value={`$${totalValue.toLocaleString()}`}
          />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-neutral-500">{label}</span>
      <span className="text-lg font-semibold">{value}</span>
    </div>
  );
}
