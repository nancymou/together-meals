import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, mealVouchersTable } from "@workspace/db";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function buildCandidateFtnCode(): string {
  const bytes = crypto.randomBytes(5);
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return `FTN-${suffix}`;
}

export async function generateUniqueFtnCode(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = buildCandidateFtnCode();
    const existing = await db
      .select({ id: mealVouchersTable.id })
      .from(mealVouchersTable)
      .where(eq(mealVouchersTable.code, code))
      .limit(1);
    if (existing.length === 0) {
      return code;
    }
  }
  throw new Error("Failed to generate a unique FTN meal code");
}
