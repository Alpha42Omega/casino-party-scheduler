"use client";

import { useActionState, useState } from "react";
import { createEventAction, updateEventAction, type EventFormState } from "./actions";

type GameRow = {
  id?: string;
  name: string;
  slotsNeeded: string;
  notes: string;
  signupCount?: number;
  tableId?: string;
  tablesNeeded: string;
};

type EventFields = {
  title: string;
  clientName: string;
  location: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
  traysNeeded: string;
};

const COMMON_GAMES = [
  "Blackjack",
  "Roulette",
  "Craps",
  "Three Card Poker",
  "Texas Hold'em Poker",
  "Big Six Wheel",
];

const EMPTY_FIELDS: EventFields = {
  title: "",
  clientName: "",
  location: "",
  date: "",
  startTime: "",
  endTime: "",
  notes: "",
  traysNeeded: "0",
};

export function EventForm({
  mode,
  eventId,
  initialValues,
  initialGames,
  tables,
  fullTraysAvailable,
}: {
  mode: "new" | "edit";
  eventId?: string;
  initialValues?: EventFields;
  initialGames?: GameRow[];
  tables: { id: string; name: string; quantity: number }[];
  fullTraysAvailable: number;
}) {
  const boundAction =
    mode === "edit" && eventId
      ? (prev: EventFormState, formData: FormData) =>
          updateEventAction(eventId, prev, formData)
      : createEventAction;

  const [state, formAction, pending] = useActionState(boundAction, undefined);
  const [fields, setFields] = useState<EventFields>(
    initialValues ?? EMPTY_FIELDS
  );
  const [games, setGames] = useState<GameRow[]>(
    initialGames?.length
      ? initialGames
      : [{ name: "", slotsNeeded: "1", notes: "", tablesNeeded: "1" }]
  );

  function updateField(patch: Partial<EventFields>) {
    setFields((f) => ({ ...f, ...patch }));
  }

  function updateGame(index: number, patch: Partial<GameRow>) {
    setGames((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  function addGame() {
    setGames((rows) => [
      ...rows,
      { name: "", slotsNeeded: "1", notes: "", tablesNeeded: "1" },
    ]);
  }

  function removeGame(index: number) {
    setGames((rows) => rows.filter((_, i) => i !== index));
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Event title"
          name="title"
          required
          value={fields.title}
          onChange={(v) => updateField({ title: v })}
        />
        <Field
          label="Client name"
          name="clientName"
          value={fields.clientName}
          onChange={(v) => updateField({ clientName: v })}
        />
        <Field
          label="Location"
          name="location"
          required
          className="sm:col-span-2"
          value={fields.location}
          onChange={(v) => updateField({ location: v })}
        />
        <Field
          label="Date"
          name="date"
          type="date"
          required
          value={fields.date}
          onChange={(v) => updateField({ date: v })}
        />
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Start time"
            name="startTime"
            type="time"
            required
            value={fields.startTime}
            onChange={(v) => updateField({ startTime: v })}
          />
          <Field
            label="End time"
            name="endTime"
            type="time"
            required
            value={fields.endTime}
            onChange={(v) => updateField({ endTime: v })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          value={fields.notes}
          onChange={(e) => updateField({ notes: e.target.value })}
          className="rounded border border-neutral-300 px-3 py-2"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="traysNeeded" className="text-sm font-medium">
          Chip trays needed
        </label>
        <input
          id="traysNeeded"
          name="traysNeeded"
          type="number"
          min={0}
          value={fields.traysNeeded}
          onChange={(e) => updateField({ traysNeeded: e.target.value })}
          className="w-32 rounded border border-neutral-300 px-3 py-2"
        />
        <span className="text-xs text-neutral-500">
          {fullTraysAvailable} full tray{fullTraysAvailable === 1 ? "" : "s"}{" "}
          owned in total
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Games needing dealers</h2>
          <button
            type="button"
            onClick={addGame}
            className="text-sm text-blue-600 underline"
          >
            + Add game
          </button>
        </div>

        {games.map((game, index) => {
          const hasSignups = (game.signupCount ?? 0) > 0;

          return (
            <div
              key={game.id ?? index}
              className="flex flex-col gap-3 rounded border border-neutral-200 p-3"
            >
              {game.id && (
                <input type="hidden" name={`games[${index}].id`} value={game.id} />
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_2fr_auto]">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-500">Game</label>
                  <input
                    list="common-games"
                    value={game.name}
                    onChange={(e) => updateGame(index, { name: e.target.value })}
                    name={`games[${index}].name`}
                    className="rounded border border-neutral-300 px-2 py-1.5"
                    placeholder="e.g. Blackjack"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-500">
                    Dealers needed
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={game.slotsNeeded}
                    onChange={(e) =>
                      updateGame(index, { slotsNeeded: e.target.value })
                    }
                    name={`games[${index}].slotsNeeded`}
                    className="rounded border border-neutral-300 px-2 py-1.5"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-500">Notes</label>
                  <input
                    value={game.notes}
                    onChange={(e) => updateGame(index, { notes: e.target.value })}
                    name={`games[${index}].notes`}
                    className="rounded border border-neutral-300 px-2 py-1.5"
                    placeholder="optional"
                  />
                </div>
                <div className="flex flex-col items-start justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => removeGame(index)}
                    disabled={games.length === 1 || hasSignups}
                    title={
                      hasSignups ? "Remove dealer signups first" : undefined
                    }
                    className="text-sm text-red-600 underline disabled:opacity-30"
                  >
                    Remove
                  </button>
                  {hasSignups && (
                    <span className="text-xs text-neutral-400">
                      {game.signupCount} signed up
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-neutral-100 pt-3 sm:grid-cols-[2fr_1fr]">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-500">
                    Table (from inventory)
                  </label>
                  <select
                    value={game.tableId ?? ""}
                    onChange={(e) =>
                      updateGame(index, { tableId: e.target.value || undefined })
                    }
                    name={`games[${index}].tableId`}
                    className="rounded border border-neutral-300 px-2 py-1.5"
                  >
                    <option value="">No table assigned</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.quantity} owned)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-500">
                    Tables needed
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={game.tablesNeeded}
                    onChange={(e) =>
                      updateGame(index, { tablesNeeded: e.target.value })
                    }
                    name={`games[${index}].tablesNeeded`}
                    className="rounded border border-neutral-300 px-2 py-1.5"
                  />
                </div>
              </div>
            </div>
          );
        })}

        <datalist id="common-games">
          {COMMON_GAMES.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
      >
        {pending
          ? mode === "edit"
            ? "Saving..."
            : "Creating..."
          : mode === "edit"
            ? "Save changes"
            : "Create event"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  className,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  className?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-neutral-300 px-3 py-2"
      />
    </div>
  );
}
