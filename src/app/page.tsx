import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();

  if (session?.user) {
    redirect(session.user.role === "OWNER" ? "/owner" : "/dealer");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-semibold">Casino Party Scheduler</h1>
      <p className="text-neutral-500">
        Post casino party events and staff them with dealers, or sign up to
        deal games at upcoming events.
      </p>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded bg-neutral-900 px-4 py-2 text-white"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="rounded border border-neutral-300 px-4 py-2"
        >
          Dealer sign up
        </Link>
      </div>
    </div>
  );
}
