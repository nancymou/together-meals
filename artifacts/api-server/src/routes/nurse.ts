import { Router, type IRouter } from "express";
import { and, asc, desc, gt, inArray, notInArray } from "drizzle-orm";
import {
  cafeteriaRedemptionsTable,
  db,
  mealVouchersTable,
  nurseDistributionsTable,
} from "@workspace/db";
import {
  GetNursePoolResponse,
  GiveNurseMealBody,
  GiveNurseMealResponse,
  ListNurseDistributionsResponse,
  NurseLoginBody,
  NurseLoginResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const NURSE_PIN = process.env.NURSE_PIN?.trim() || "2468";
const POOL_RECIPIENT_TYPES = ["no_one_pool", "hospital_pool"];

router.post("/nurse/login", async (req, res): Promise<void> => {
  const parsed = NurseLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(401).json({ error: "Please enter a valid 4-digit staff PIN." });
    return;
  }

  if (parsed.data.pin.trim() !== NURSE_PIN) {
    req.log.warn("Failed nurse PIN login attempt");
    res.status(401).json({ error: "Incorrect staff PIN. Try again." });
    return;
  }

  req.log.info("Nurse PIN login succeeded");
  res.json(NurseLoginResponse.parse({ authenticated: true }));
});

router.get("/nurse/pool", async (_req, res): Promise<void> => {
  const allDistributions = await db.select().from(nurseDistributionsTable);
  const issuedVoucherIds = allDistributions.map((d) => d.sourceVoucherId);

  const whereConditions = [
    inArray(mealVouchersTable.recipientType, POOL_RECIPIENT_TYPES),
    gt(mealVouchersTable.remainingMeals, 0),
  ];
  if (issuedVoucherIds.length > 0) {
    whereConditions.push(notInArray(mealVouchersTable.id, issuedVoucherIds));
  }

  const poolVouchers = await db
    .select()
    .from(mealVouchersTable)
    .where(and(...whereConditions));

  let generalPoolMeals = 0;
  let noOnePoolMeals = 0;

  for (const v of poolVouchers) {
    if (v.recipientType === "hospital_pool") {
      generalPoolMeals += v.remainingMeals;
    } else if (v.recipientType === "no_one_pool") {
      noOnePoolMeals += v.remainingMeals;
    }
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  let mealsGivenToday = 0;
  for (const d of allDistributions) {
    if (d.createdAt >= startOfToday) {
      mealsGivenToday += 1;
    }
  }

  res.json(
    GetNursePoolResponse.parse({
      availableMeals: generalPoolMeals + noOnePoolMeals,
      generalPoolMeals,
      noOnePoolMeals,
      mealsGivenToday,
      totalMealsGiven: allDistributions.length,
    }),
  );
});

router.get("/nurse/distributions", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(nurseDistributionsTable)
    .orderBy(desc(nurseDistributionsTable.createdAt))
    .limit(25);

  if (rows.length === 0) {
    res.json(ListNurseDistributionsResponse.parse([]));
    return;
  }

  const codes = rows.map((r) => r.issuedCode);
  const voucherIds = rows.map((r) => r.sourceVoucherId);

  const [redemptions, vouchers] = await Promise.all([
    db
      .select()
      .from(cafeteriaRedemptionsTable)
      .where(inArray(cafeteriaRedemptionsTable.code, codes)),
    db
      .select()
      .from(mealVouchersTable)
      .where(inArray(mealVouchersTable.id, voucherIds)),
  ]);

  const redemptionByCode = new Map<string, (typeof redemptions)[number]>();
  for (const r of redemptions) {
    if (!redemptionByCode.has(r.code)) {
      redemptionByCode.set(r.code, r);
    }
  }
  const voucherById = new Map(vouchers.map((v) => [v.id, v]));

  const payload = rows.map((row) => {
    const redemption = redemptionByCode.get(row.issuedCode);
    const voucher = voucherById.get(row.sourceVoucherId);
    const redeemed =
      Boolean(redemption) ||
      voucher?.status === "redeemed" ||
      (voucher !== undefined && voucher.remainingMeals <= 0);
    return {
      ...row,
      redeemed,
      redeemedAt: redemption?.redeemedAt ?? null,
    };
  });

  res.json(ListNurseDistributionsResponse.parse(payload));
});

router.post("/nurse/give-meal", async (req, res): Promise<void> => {
  const parsed = GiveNurseMealBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid give-meal payload");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.pin.trim() !== NURSE_PIN) {
    res.status(401).json({ error: "Session PIN invalid. Please sign in again." });
    return;
  }

  const { reason } = parsed.data;

  const distribution = await db.transaction(async (tx) => {
    const existingDistributions = await tx
      .select({ sourceVoucherId: nurseDistributionsTable.sourceVoucherId })
      .from(nurseDistributionsTable);
    const issuedVoucherIds = existingDistributions.map(
      (d) => d.sourceVoucherId,
    );

    const whereConditions = [
      inArray(mealVouchersTable.recipientType, POOL_RECIPIENT_TYPES),
      gt(mealVouchersTable.remainingMeals, 0),
    ];
    if (issuedVoucherIds.length > 0) {
      whereConditions.push(notInArray(mealVouchersTable.id, issuedVoucherIds));
    }

    const availableVouchers = await tx
      .select()
      .from(mealVouchersTable)
      .where(and(...whereConditions))
      .orderBy(asc(mealVouchersTable.createdAt), asc(mealVouchersTable.id));

    if (availableVouchers.length === 0) {
      return null;
    }

    // Issue the exact same FTN-XXXXX code that was created when the meal was donated.
    // The voucher stays active (remainingMeals = 1) until redeemed at the cafeteria.
    const chosen = availableVouchers[0]!;

    const [created] = await tx
      .insert(nurseDistributionsTable)
      .values({
        sourceVoucherId: chosen.id,
        issuedCode: chosen.code,
        reason,
        sourcePoolType: chosen.recipientType,
      })
      .returning();

    return created!;
  });

  if (!distribution) {
    res.status(400).json({
      error: "The hospital meal pool is currently empty. Add meals from the Donor page first.",
    });
    return;
  }

  req.log.info(
    {
      distributionId: distribution.id,
      issuedCode: distribution.issuedCode,
      reason: distribution.reason,
      sourcePoolType: distribution.sourcePoolType,
    },
    "Nurse issued meal from hospital pool using original FTN code",
  );

  res.status(201).json(
    GiveNurseMealResponse.parse({
      ...distribution,
      redeemed: false,
      redeemedAt: null,
    }),
  );
});

export default router;
