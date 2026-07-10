import Link from "next/link";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-2 text-2xl font-semibold">Dealer registration</h1>
      <p className="mb-6 text-sm text-neutral-500">
        Create a dealer account to sign up for open games at upcoming events.
      </p>
      <RegisterForm />
      <p className="mt-6 text-sm text-neutral-500">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-600 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
