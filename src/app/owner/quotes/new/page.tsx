import { QuoteForm } from "../quote-form";

export default function NewQuotePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New quote</h1>
      <QuoteForm mode="new" />
    </div>
  );
}
