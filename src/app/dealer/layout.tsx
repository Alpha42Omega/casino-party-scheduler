import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { SiteHeader } from "@/components/site-header";

export default async function DealerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("DEALER");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader name={user.name ?? "Dealer"} homeHref="/dealer" />
      <nav className="mx-auto flex w-full max-w-3xl gap-4 px-4 pt-4 text-sm">
        <Link href="/dealer" className="text-blue-600 underline">
          Open events
        </Link>
        <Link href="/dealer/my-shifts" className="text-blue-600 underline">
          My shifts
        </Link>
      </nav>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
