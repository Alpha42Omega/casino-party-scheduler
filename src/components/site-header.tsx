import Link from "next/link";
import { signOut } from "@/auth";

export function SiteHeader({
  name,
  homeHref,
}: {
  name: string;
  homeHref: string;
}) {
  return (
    <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
      <Link href={homeHref} className="font-semibold">
        Casino Party Scheduler
      </Link>
      <div className="flex items-center gap-4 text-sm">
        <span className="text-neutral-500">{name}</span>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button type="submit" className="text-blue-600 underline">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
