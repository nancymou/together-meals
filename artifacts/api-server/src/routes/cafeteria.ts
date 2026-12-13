import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  cafeteriaRedemptionsTable,
  db,
  donationsTable,
  mealVouchersTable,
  nurseDistributionsTable,
  type MealVoucherRecord,
} from "@workspace/db";
import {
  ListCafeteriaRedemptionsResponse,
  RedeemCafeteriaCodeParams,
  RedeemCafeteriaCodeResponse,
  ValidateCafeteriaCodeParams,
  ValidateCafeteriaCodeResponse,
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

async function buildVoucherLookup(voucher: MealVoucherRecord) {
  let message: string | null = null;
  let nurseReason: string | null = null;

  if (voucher.recipientType === "caregiver") {
    const [donation] = await db
      .select({ message: donationsTable.message })
      .from(donationsTable)
      .where(eq(donationsTable.id, voucher.donationId))
      .limit(1);
    message = donation?.message ?? null;
  } else {
    const [dist] = await db
      .select({ reason: nurseDistributionsTable.reason })
      .from(nurseDistributionsTable)
      .where(eq(nurseDistributionsTable.issuedCode, voucher.code))
      .limit(1);
    nurseReason = dist?.reason ?? null;
  }

  return {
    id: voucher.id,
    code: voucher.code,
    recipientType: voucher.recipientType,
    caregiverPhone: voucher.caregiverPhone,
    message,
    nurseReason,
    mealsCount: voucher.mealsCount,
    remainingMeals: voucher.remainingMeals,
    status: voucher.status,
    validForRedemption:
      voucher.remainingMeals > 0 && voucher.status !== "redeemed",
    createdAt: voucher.createdAt,
  };
}

router.get("/cafeteria/redemptions", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(cafeteriaRedemptionsTable)
    .orderBy(desc(cafeteriaRedemptionsTable.redeemedAt))
    .limit(25);

  res.json(ListCafeteriaRedemptionsResponse.parse(rows));
});

router.get("/cafeteria/vouchers/:code", async (req, res): Promise<void> => {
  const params = ValidateCafeteriaCodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(404).json({ error: "Please enter a valid FTN-XXXXX code." });
    return;
  }

  const normalized = normalizeFtnCode(params.data.code);
  if (!normalized) {
    res.status(404).json({ error: "Please enter a valid FTN-XXXXX code." });
    return;
  }

  const [voucher] = await db
    .select()
    .from(mealVouchersTable)
    .where(eq(mealVouchersTable.code, normalized))
    .limit(1);

  if (!voucher) {
    res.status(404).json({
      error: `Code "${normalized}" was not found. Double-check the characters and try again.`,
    });
    return;
  }

  const lookup = await buildVoucherLookup(voucher);
  res.json(ValidateCafeteriaCodeResponse.parse(lookup));
});

router.post(
  "/cafeteria/vouchers/:code/redeem",
  async (req, res): Promise<void> => {
    const params = RedeemCafeteriaCodeParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ error: "Please enter a valid FTN-XXXXX code." });
      return;
    }

    const normalized = normalizeFtnCode(params.data.code);
    if (!normalized) {
      res.status(404).json({ error: "Please enter a valid FTN-XXXXX code." });
      return;
    }

    const outcome = await db.transaction(async (tx) => {
      const [voucher] = await tx
        .select()
        .from(mealVouchersTable)
        .where(eq(mealVouchersTable.code, normalized))
        .limit(1);

      if (!voucher) {
        return { kind: "not_found" as const };
      }

      if (voucher.remainingMeals <= 0 || voucher.status === "redeemed") {
        return { kind: "already_redeemed" as const, voucher };
      }

      const nextRemaining = voucher.remainingMeals - 1;
      const nextStatus = nextRemaining === 0 ? "redeemed" : "partially_redeemed";

      const [updatedVoucher] = await tx
        .update(mealVouchersTable)
        .set({
          remainingMeals: nextRemaining,
          status: nextStatus,
        })
        .where(eq(mealVouchersTable.id, voucher.id))
        .returning();

      const [redemption] = await tx
        .insert(cafeteriaRedemptionsTable)
        .values({
          voucherId: voucher.id,
          code: voucher.code,
          recipientType: voucher.recipientType,
          mealsRedeemed: 1,
          remainingAfter: nextRemaining,
        })
        .returning();

      return {
        kind: "ok" as const,
        redemption: redemption!,
        voucher: updatedVoucher!,
      };
    });

    if (outcome.kind === "not_found") {
      res.status(404).json({
        error: `Code "${normalized}" was not found.`,
      });
      return;
    }

    if (outcome.kind === "already_redeemed") {
      res.status(400).json({
        error: `Code "${normalized}" has already been redeemed.`,
      });
      return;
    }

    const lookup = await buildVoucherLookup(outcome.voucher);

    req.log.info(
      {
        code: outcome.redemption.code,
        redemptionId: outcome.redemption.id,
        remainingAfter: outcome.redemption.remainingAfter,
      },
      "Cafeteria redeemed meal voucher",
    );

    res.json(
      RedeemCafeteriaCodeResponse.parse({
        redemption: outcome.redemption,
        voucher: lookup,
      }),
    );
  },
);

export default router;
