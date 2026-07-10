import { VerifyEmailForm } from "./verify-email-form";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-6 text-2xl font-semibold">Verify your email</h1>
      {token ? (
        <VerifyEmailForm token={token} />
      ) : (
        <p className="text-sm text-red-600">Missing verification token.</p>
      )}
    </div>
  );
}
