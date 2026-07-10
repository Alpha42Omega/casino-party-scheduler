import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

async function main() {
  const ownerEmail = "owner@casinoparty.test";
  const ownerPassword = "owner12345";

  const existing = await prisma.user.findUnique({ where: { email: ownerEmail } });
  if (existing) {
    if (!existing.emailVerified) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { emailVerified: new Date() },
      });
      console.log(`Marked existing owner account as verified: ${ownerEmail}`);
    } else {
      console.log(`Owner account already exists: ${ownerEmail}`);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(ownerPassword, 10);

  await prisma.user.create({
    data: {
      name: "Business Owner",
      email: ownerEmail,
      passwordHash,
      role: "OWNER",
      emailVerified: new Date(),
    },
  });

  console.log("Seeded owner account:");
  console.log(`  email:    ${ownerEmail}`);
  console.log(`  password: ${ownerPassword}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
