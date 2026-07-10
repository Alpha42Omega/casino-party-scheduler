// No real email provider is wired up yet. This logs the message to the
// server console so verification/reset links are usable during development.
// Swap this out for a real provider (Resend, SMTP, etc.) before going live.
export async function sendMail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}) {
  console.log(
    `\n--- DEV EMAIL ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n-----------------\n`
  );
}
