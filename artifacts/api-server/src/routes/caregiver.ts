import { Router, type IRouter } from "express";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  db,
  donationsTable,
  mealVouchersTable,
  nurseDistributionsTable,
  type MealVoucherRecord,
} from "@workspace/db";
import {
  ListCaregiverMealsQueryParams,
  ListCaregiverMealsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function normalizeFtnCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("FTN-")) return cleaned;
  if (cleaned.startsWith("FTN") && cleaned.length === 8) {
    return `FTN-${cleaned.slice(3)}`;
  }
  if (/^[A-Z0-9]{5}$/.test(cleaned)) {
    return `FTN-${cleaned}`;
  }
  return cleaned;
}

function digitsOnly(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\D/g, "");
}

async function hydratePasses(vouchers: MealVoucherRecord[]) {
  if (vouchers.length === 0) return [];

  const donationIds = Array.from(new Set(vouchers.map((v) => v.donationId)));
  const codes = vouchers.map((v) => v.code);

  const [donations, distributions] = await Promise.all([
    db
      .select()
      .from(donationsTable)
      .where(inArray(donationsTable.id, donationIds)),
    db
      .select()
      .from(nurseDistributionsTable)
      .where(inArray(nurseDistributionsTable.issuedCode, codes)),
  ]);

  const donationById = new Map(donations.map((d) => [d.id, d]));
  const distByCode = new Map(distributions.map((d) => [d.issuedCode, d]));

  return vouchers.map((v) => {
    const donation = donationById.get(v.donationId);
    const dist = distByCode.get(v.code);
    return {
      id: v.id,
      code: v.code,
      caregiverPhone: v.caregiverPhone,
      message:
        v.recipientType === "caregiver" ? (donation?.message ?? null) : null,
      nurseReason: dist?.reason ?? null,
      mealsCount: v.mealsCount,
      remainingMeals: v.remainingMeals,
      status: v.status,
      createdAt: v.createdAt,
    };
  });
}

router.get("/caregiver/meals", async (req, res): Promise<void> => {
  const parsed = ListCaregiverMealsQueryParams.safeParse(req.query);
  const phoneParam = parsed.success ? parsed.data.phone?.trim() : undefined;
  const codeParam = parsed.success ? parsed.data.code?.trim() : undefined;

  let vouchers: MealVoucherRecord[] = [];

  if (codeParam) {
    const normalized = normalizeFtnCode(codeParam);
    if (normalized) {
      const matched = await db
        .select()
        .from(mealVouchersTable)
        .where(eq(mealVouchersTable.code, normalized))
        .limit(1);

      if (matched.length > 0 && matched[0]!.recipientType === "caregiver") {
        vouchers = await db
          .select()
          .from(mealVouchersTable)
          .where(
            and(
              eq(mealVouchersTable.donationId, matched[0]!.donationId),
              eq(mealVouchersTable.recipientType, "caregiver"),
            ),
          )
          .orderBy(asc(mealVouchersTable.id));
      } else {
        vouchers = matched;
      }
    }
  } else if (phoneParam) {
    const targetDigits = digitsOnly(phoneParam);
    if (targetDigits.length >= 4) {
      const allCaregiverVouchers = await db
        .select()
        .from(mealVouchersTable)
        .where(eq(mealVouchersTable.recipientType, "caregiver"))
        .orderBy(desc(mealVouchersTable.createdAt), desc(mealVouchersTable.id))
        .limit(100);

      vouchers = allCaregiverVouchers.filter((v) => {
        const d = digitsOnly(v.caregiverPhone);
        return d.length > 0 && (d === targetDigits || d.endsWith(targetDigits));
      });
    }
  } else {
    vouchers = await db
      .select()
      .from(mealVouchersTable)
      .where(eq(mealVouchersTable.recipientType, "caregiver"))
      .orderBy(desc(mealVouchersTable.createdAt), desc(mealVouchersTable.id))
      .limit(60);
  }

  const passes = await hydratePasses(vouchers);
  res.json(ListCaregiverMealsResponse.parse(passes));
});

export default router;
