import { Router, type IRouter } from "express";
import { desc, eq, inArray } from "drizzle-orm";
import { db, donationsTable, hospitalsTable, mealVouchersTable } from "@workspace/db";
import {
  CreateDonationBody,
  CreateDonationResponse,
  GetDonationSummaryResponse,
  ListDonationsResponse,
} from "@workspace/api-zod";
import { generateUniqueFtnCode } from "../lib/ftnCode";

const router: IRouter = Router();

const PRICE_PER_MEAL_CENTS = 800;
const DONOR_RECIPIENT_TYPES = ["caregiver", "hospital_pool", "no_one_pool"];

router.get("/donations/summary", async (_req, res): Promise<void> => {
  const donations = await db.select().from(donationsTable);
  const vouchers = await db
    .select()
    .from(mealVouchersTable)
    .where(inArray(mealVouchersTable.recipientType, DONOR_RECIPIENT_TYPES));

  let totalMealsFunded = 0;
  let caregiverMealsFunded = 0;
  let hospitalPoolMeals = 0;
  let noOneCaregiverMeals = 0;
  let activeVouchersCount = 0;

  for (const v of vouchers) {
    totalMealsFunded += v.mealsCount;
    if (v.recipientType === "caregiver") {
      caregiverMealsFunded += v.mealsCount;
    } else if (v.recipientType === "hospital_pool") {
      hospitalPoolMeals += v.mealsCount;
    } else if (v.recipientType === "no_one_pool") {
      noOneCaregiverMeals += v.mealsCount;
    }
    if (v.status === "active" || v.status === "partially_redeemed") {
      activeVouchersCount += 1;
    }
  }

  res.json(
    GetDonationSummaryResponse.parse({
      totalDonations: donations.length,
      totalMealsFunded,
      caregiverMealsFunded,
      hospitalPoolMeals,
      noOneCaregiverMeals,
      activeVouchersCount,
    }),
  );
});

router.get("/donations", async (_req, res): Promise<void> => {
  const donations = await db
    .select()
    .from(donationsTable)
    .orderBy(desc(donationsTable.createdAt))
    .limit(25);

  if (donations.length === 0) {
    res.json(ListDonationsResponse.parse([]));
    return;
  }

  const donationIds = donations.map((d) => d.id);
  const vouchers = await db
    .select()
    .from(mealVouchersTable)
    .where(inArray(mealVouchersTable.donationId, donationIds))
    .orderBy(mealVouchersTable.id);

  const vouchersByDonationId = new Map<number, typeof vouchers>();
  for (const voucher of vouchers) {
    if (!DONOR_RECIPIENT_TYPES.includes(voucher.recipientType)) {
      continue;
    }
    const list = vouchersByDonationId.get(voucher.donationId) ?? [];
    list.push(voucher);
    vouchersByDonationId.set(voucher.donationId, list);
  }

  const payload = donations.map((donation) => ({
    ...donation,
    vouchers: vouchersByDonationId.get(donation.id) ?? [],
  }));

  res.json(ListDonationsResponse.parse(payload));
});

router.post("/donations", async (req, res): Promise<void> => {
  const parsed = CreateDonationBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid donation payload");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { mode, mealsCount, addNoOneMeal } = parsed.data;
  const trimmedName = parsed.data.caregiverName?.trim() ?? "";
  const trimmedPhone = parsed.data.caregiverPhone?.trim() ?? "";
  const trimmedDonorName = parsed.data.donorName?.trim() ?? "";
  const trimmedDonorPhone = parsed.data.donorPhone?.trim() ?? "";
  const trimmedMessage = parsed.data.message?.trim() ?? "";
  let selectedHospitalId: number | null = null;
  let selectedHospitalName: string | null = null;

  if (mode === "send_to_caregiver") {
    const digitsOnly = trimmedPhone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      res.status(400).json({
        error: "Please enter a valid caregiver phone number (at least 7 digits).",
      });
      return;
    }
  } else if (mode === "hospital_pool") {
    if (!parsed.data.hospitalId) {
      res.status(400).json({
        error: "Please select a participating hospital.",
      });
      return;
    }
    const [hospital] = await db
      .select()
      .from(hospitalsTable)
      .where(eq(hospitalsTable.id, parsed.data.hospitalId))
      .limit(1);
    if (!hospital) {
      res.status(400).json({
        error: "Selected hospital was not found in the system.",
      });
      return;
    }
    selectedHospitalId = hospital.id;
    selectedHospitalName = hospital.name;
  }

  const normalizedName =
    mode === "send_to_caregiver" && trimmedName.length > 0 ? trimmedName : null;
  const normalizedPhone = mode === "send_to_caregiver" ? trimmedPhone : null;
  const normalizedDonorName =
    trimmedDonorName.length > 0 ? trimmedDonorName : null;
  const normalizedDonorPhone =
    trimmedDonorPhone.length > 0 ? trimmedDonorPhone : null;
  const normalizedMessage =
    mode === "send_to_caregiver" && trimmedMessage.length > 0
      ? trimmedMessage
      : null;
  const totalMeals = mealsCount + (addNoOneMeal ? 1 : 0);
  const totalAmountCents = totalMeals * PRICE_PER_MEAL_CENTS;

  const usedCodes = new Set<string>();
  const nextUniqueCode = async (): Promise<string> => {
    let code = await generateUniqueFtnCode();
    while (usedCodes.has(code)) {
      code = await generateUniqueFtnCode();
    }
    usedCodes.add(code);
    return code;
  };

  const voucherSpecs: {
    code: string;
    recipientType: "caregiver" | "hospital_pool";
    caregiverPhone: string | null;
    mealsCount: number;
    remainingMeals: number;
    status: string;
  }[] = [];

  if (mode === "send_to_caregiver") {
    // Every individual meal gets its own 1-meal FTN-XXXXX code.
    for (let i = 0; i < mealsCount; i += 1) {
      voucherSpecs.push({
        code: await nextUniqueCode(),
        recipientType: "caregiver",
        caregiverPhone: normalizedPhone,
        mealsCount: 1,
        remainingMeals: 1,
        status: "active",
      });
    }
    if (addNoOneMeal) {
      voucherSpecs.push({
        code: await nextUniqueCode(),
        recipientType: "hospital_pool",
        caregiverPhone: null,
        mealsCount: 1,
        remainingMeals: 1,
        status: "active",
      });
    }
  } else {
    // Each meal donated to the hospital pool gets its own 1-meal FTN-XXXXX code
    // so the nurse hands out and the cafeteria redeems that exact same code.
    for (let i = 0; i < mealsCount; i += 1) {
      voucherSpecs.push({
        code: await nextUniqueCode(),
        recipientType: "hospital_pool",
        caregiverPhone: null,
        mealsCount: 1,
        remainingMeals: 1,
        status: "active",
      });
    }
  }

  const result = await db.transaction(async (tx) => {
    const [donation] = await tx
      .insert(donationsTable)
      .values({
        mode,
        caregiverName: normalizedName,
        caregiverPhone: normalizedPhone,
        donorName: normalizedDonorName,
        donorPhone: normalizedDonorPhone,
        hospitalId: selectedHospitalId,
        hospitalName: selectedHospitalName,
        message: normalizedMessage,
        mealsCount,
        addNoOneMeal,
        totalMeals,
        pricePerMealCents: PRICE_PER_MEAL_CENTS,
        totalAmountCents,
        paymentStatus: "paid",
      })
      .returning();

    const vouchersToInsert = voucherSpecs.map((spec) => ({
      donationId: donation!.id,
      ...spec,
    }));

    const insertedVouchers = await tx
      .insert(mealVouchersTable)
      .values(vouchersToInsert)
      .returning();

    return {
      ...donation!,
      vouchers: insertedVouchers,
    };
  });

  req.log.info(
    {
      donationId: result.id,
      mode: result.mode,
      totalMeals: result.totalMeals,
      codes: result.vouchers.map((v) => v.code),
    },
    "Created meal donation and generated FTN codes",
  );

  res.status(201).json(CreateDonationResponse.parse(result));
});

export default router;
