import { Router, type IRouter } from "express";
import { desc, eq, inArray } from "drizzle-orm";
import {
  cafeteriaRedemptionsTable,
  db,
  donationsTable,
  mealVouchersTable,
  nurseDistributionsTable,
} from "@workspace/db";
import {
  DeleteVoucherParams,
  DeleteVoucherResponse,
  ListVoucherLedgerResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DONOR_VOUCHER_TYPES = ["caregiver", "hospital_pool", "no_one_pool"];

router.get("/vouchers/ledger", async (_req, res): Promise<void> => {
  const vouchers = await db
    .select()
    .from(mealVouchersTable)
    .where(inArray(mealVouchersTable.recipientType, DONOR_VOUCHER_TYPES))
    .orderBy(desc(mealVouchersTable.createdAt), desc(mealVouchersTable.id))
    .limit(100);

  if (vouchers.length === 0) {
    res.json(ListVoucherLedgerResponse.parse([]));
    return;
  }

  const donationIds = Array.from(new Set(vouchers.map((v) => v.donationId)));
  const voucherIds = vouchers.map((v) => v.id);

  const [donations, distributions, redemptions] = await Promise.all([
    db
      .select()
      .from(donationsTable)
      .where(inArray(donationsTable.id, donationIds)),
    db
      .select()
      .from(nurseDistributionsTable)
      .where(inArray(nurseDistributionsTable.sourceVoucherId, voucherIds)),
    db
      .select()
      .from(cafeteriaRedemptionsTable)
      .where(inArray(cafeteriaRedemptionsTable.voucherId, voucherIds))
      .orderBy(desc(cafeteriaRedemptionsTable.redeemedAt)),
  ]);

  const donationById = new Map(donations.map((d) => [d.id, d]));
  const distributionByVoucherId = new Map(
    distributions.map((dist) => [dist.sourceVoucherId, dist]),
  );

  const redemptionsByVoucherId = new Map<
    number,
    { count: number; lastRedeemedAt: Date | null }
  >();
  for (const r of redemptions) {
    const existing = redemptionsByVoucherId.get(r.voucherId);
    if (!existing) {
      redemptionsByVoucherId.set(r.voucherId, {
        count: r.mealsRedeemed,
        lastRedeemedAt: r.redeemedAt,
      });
    } else {
      existing.count += r.mealsRedeemed;
    }
  }

  const payload = vouchers.map((voucher) => {
    const donation = donationById.get(voucher.donationId);
    const dist = distributionByVoucherId.get(voucher.id);
    const redemptionInfo = redemptionsByVoucherId.get(voucher.id);

    return {
      id: voucher.id,
      donationId: voucher.donationId,
      code: voucher.code,
      recipientType: voucher.recipientType,
      donationMode: donation?.mode ?? "hospital_pool",
      caregiverPhone: voucher.caregiverPhone,
      message:
        voucher.recipientType === "caregiver"
          ? (donation?.message ?? null)
          : null,
      mealsCount: voucher.mealsCount,
      remainingMeals: voucher.remainingMeals,
      status: voucher.status,
      nurseIssuedCode: dist?.issuedCode ?? null,
      nurseReason: dist?.reason ?? null,
      nurseIssuedAt: dist?.createdAt ?? null,
      codesMatch: dist ? dist.issuedCode === voucher.code : null,
      redemptionsCount: redemptionInfo?.count ?? 0,
      lastRedeemedAt: redemptionInfo?.lastRedeemedAt ?? null,
      createdAt: voucher.createdAt,
    };
  });

  res.json(ListVoucherLedgerResponse.parse(payload));
});

router.delete("/vouchers/:id", async (req, res): Promise<void> => {
  const params = DeleteVoucherParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid voucher ID." });
    return;
  }

  const voucherId = params.data.id;

  const deleted = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(mealVouchersTable)
      .where(eq(mealVouchersTable.id, voucherId))
      .limit(1);

    if (!existing) {
      return null;
    }

    await tx
      .delete(mealVouchersTable)
      .where(eq(mealVouchersTable.id, voucherId));

    const remainingForDonation = await tx
      .select({ id: mealVouchersTable.id })
      .from(mealVouchersTable)
      .where(eq(mealVouchersTable.donationId, existing.donationId))
      .limit(1);

    if (remainingForDonation.length === 0) {
      await tx
        .delete(donationsTable)
        .where(eq(donationsTable.id, existing.donationId));
    }

    return existing;
  });

  if (!deleted) {
    res.status(404).json({ error: "Voucher not found." });
    return;
  }

  req.log.info(
    { voucherId: deleted.id, code: deleted.code },
    "Deleted voucher from testing codes data",
  );

  res.json(DeleteVoucherResponse.parse({ deleted: true, id: deleted.id }));
});

export default router;
