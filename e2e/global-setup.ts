import { execSync } from "child_process";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";
import { TEST_ENV } from "../playwright.config";

const ROOT = path.resolve(__dirname, "..");
const TEST_DB_PATH = path.resolve(ROOT, "prisma/test.db");

export default async function globalSetup() {
  for (const file of [TEST_DB_PATH, `${TEST_DB_PATH}-journal`]) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  execSync("npx prisma migrate deploy", {
    cwd: ROOT,
    env: { ...process.env, ...TEST_ENV },
    stdio: "inherit",
  });

  const db = new Database(TEST_DB_PATH);
  const passwordHash = await bcrypt.hash("owner12345", 10);
  db.prepare(
    `INSERT INTO User (id, name, email, passwordHash, role, emailVerified, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    "Business Owner",
    "owner@casinoparty.test",
    passwordHash,
    "OWNER",
    new Date().toISOString(),
    new Date().toISOString()
  );
  db.close();
}
