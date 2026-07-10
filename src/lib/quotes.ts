type LineItem = { quantity: number; unitPrice: number };

export function calculateQuoteTotals(
  lineItems: LineItem[],
  taxRate: number,
  discountType: "PERCENT" | "FLAT",
  discountValue: number
) {
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const discountAmount = Math.min(
    subtotal,
    discountType === "PERCENT" ? subtotal * (discountValue / 100) : discountValue
  );

  const discountedSubtotal = subtotal - discountAmount;
  const taxAmount = discountedSubtotal * (taxRate / 100);
  const total = discountedSubtotal + taxAmount;

  return { subtotal, discountAmount, discountedSubtotal, taxAmount, total };
}

export function formatCurrency(value: number) {
  return `$${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
