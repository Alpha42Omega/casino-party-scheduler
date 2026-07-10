"use client";

import { useActionState, useState } from "react";
import { createQuoteAction, updateQuoteAction, type QuoteFormState } from "./actions";
import { calculateQuoteTotals, formatCurrency } from "@/lib/quotes";

type LineItemRow = {
  description: string;
  quantity: string;
  unitPrice: string;
};

type QuoteFields = {
  clientName: string;
  clientEmail: string;
  eventDate: string;
  location: string;
  notes: string;
  validUntil: string;
  taxRate: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: string;
};

const EMPTY_FIELDS: QuoteFields = {
  clientName: "",
  clientEmail: "",
  eventDate: "",
  location: "",
  notes: "",
  validUntil: "",
  taxRate: "0",
  discountType: "PERCENT",
  discountValue: "0",
};

export function QuoteForm({
  mode,
  quoteId,
  initialValues,
  initialLineItems,
}: {
  mode: "new" | "edit";
  quoteId?: string;
  initialValues?: QuoteFields;
  initialLineItems?: LineItemRow[];
}) {
  const boundAction =
    mode === "edit" && quoteId
      ? (prev: QuoteFormState, formData: FormData) =>
          updateQuoteAction(quoteId, prev, formData)
      : createQuoteAction;

  const [state, formAction, pending] = useActionState(boundAction, undefined);
  const [fields, setFields] = useState<QuoteFields>(
    initialValues ?? EMPTY_FIELDS
  );
  const [items, setItems] = useState<LineItemRow[]>(
    initialLineItems?.length
      ? initialLineItems
      : [{ description: "", quantity: "1", unitPrice: "0" }]
  );

  function updateField(patch: Partial<QuoteFields>) {
    setFields((f) => ({ ...f, ...patch }));
  }

  function updateItem(index: number, patch: Partial<LineItemRow>) {
    setItems((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  function addItem() {
    setItems((rows) => [
      ...rows,
      { description: "", quantity: "1", unitPrice: "0" },
    ]);
  }

  function removeItem(index: number) {
    setItems((rows) => rows.filter((_, i) => i !== index));
  }

  const totals = calculateQuoteTotals(
    items.map((item) => ({
      quantity: Number(item.quantity) || 0,
      unitPrice: Number(item.unitPrice) || 0,
    })),
    Number(fields.taxRate) || 0,
    fields.discountType,
    Number(fields.discountValue) || 0
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Client name"
          name="clientName"
          required
          value={fields.clientName}
          onChange={(v) => updateField({ clientName: v })}
        />
        <Field
          label="Client email"
          name="clientEmail"
          type="email"
          required
          value={fields.clientEmail}
          onChange={(v) => updateField({ clientEmail: v })}
        />
        <Field
          label="Proposed event date"
          name="eventDate"
          type="date"
          value={fields.eventDate}
          onChange={(v) => updateField({ eventDate: v })}
        />
        <Field
          label="Location"
          name="location"
          value={fields.location}
          onChange={(v) => updateField({ location: v })}
        />
        <Field
          label="Valid until"
          name="validUntil"
          type="date"
          value={fields.validUntil}
          onChange={(v) => updateField({ validUntil: v })}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes / terms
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

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Line items</h2>
          <button
            type="button"
            onClick={addItem}
            className="text-sm text-blue-600 underline"
          >
            + Add line item
          </button>
        </div>

        {items.map((item, index) => (
          <div
            key={index}
            className="grid grid-cols-1 gap-3 rounded border border-neutral-200 p-3 sm:grid-cols-[3fr_1fr_1fr_auto]"
          >
            <div className="flex flex-col gap-1">
              <label className="text-xs text-neutral-500">Description</label>
              <input
                value={item.description}
                onChange={(e) =>
                  updateItem(index, { description: e.target.value })
                }
                name={`lineItems[${index}].description`}
                className="rounded border border-neutral-300 px-2 py-1.5"
                placeholder="e.g. Blackjack table with 2 dealers, 4 hrs"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-neutral-500">Qty</label>
              <input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(e) =>
                  updateItem(index, { quantity: e.target.value })
                }
                name={`lineItems[${index}].quantity`}
                className="rounded border border-neutral-300 px-2 py-1.5"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-neutral-500">Unit price ($)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={item.unitPrice}
                onChange={(e) =>
                  updateItem(index, { unitPrice: e.target.value })
                }
                name={`lineItems[${index}].unitPrice`}
                className="rounded border border-neutral-300 px-2 py-1.5"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
                className="text-sm text-red-600 underline disabled:opacity-30"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded border border-neutral-200 p-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-neutral-500">Discount type</label>
          <select
            name="discountType"
            value={fields.discountType}
            onChange={(e) =>
              updateField({
                discountType: e.target.value as "PERCENT" | "FLAT",
              })
            }
            className="rounded border border-neutral-300 px-2 py-1.5"
          >
            <option value="PERCENT">Percent (%)</option>
            <option value="FLAT">Flat amount ($)</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-neutral-500">
            Discount {fields.discountType === "PERCENT" ? "(%)" : "($)"}
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            name="discountValue"
            value={fields.discountValue}
            onChange={(e) => updateField({ discountValue: e.target.value })}
            className="rounded border border-neutral-300 px-2 py-1.5"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-neutral-500">Tax rate (%)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            name="taxRate"
            value={fields.taxRate}
            onChange={(e) => updateField({ taxRate: e.target.value })}
            className="rounded border border-neutral-300 px-2 py-1.5"
          />
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 text-sm">
        <span className="text-neutral-500">
          Subtotal: {formatCurrency(totals.subtotal)}
        </span>
        {totals.discountAmount > 0 && (
          <span className="text-neutral-500">
            Discount: -{formatCurrency(totals.discountAmount)}
          </span>
        )}
        {totals.taxAmount > 0 && (
          <span className="text-neutral-500">
            Tax: {formatCurrency(totals.taxAmount)}
          </span>
        )}
        <span className="text-lg font-semibold">
          Total: {formatCurrency(totals.total)}
        </span>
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
            : "Create quote"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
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
