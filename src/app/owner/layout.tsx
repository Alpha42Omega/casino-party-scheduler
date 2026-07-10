import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { SiteHeader } from "@/components/site-header";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("OWNER");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader name={user.name ?? "Owner"} homeHref="/owner" />
      <nav className="mx-auto flex w-full max-w-3xl gap-4 px-4 pt-4 text-sm">
        <Link href="/owner" className="text-blue-600 underline">
          Events
        </Link>
        <Link href="/owner/inventory" className="text-blue-600 underline">
          Inventory
        </Link>
        <Link href="/owner/quotes" className="text-blue-600 underline">
          Quotes
        </Link>
      </nav>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
