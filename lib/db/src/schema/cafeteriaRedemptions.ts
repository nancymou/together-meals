import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { mealVouchersTable } from "./mealVouchers";

export const cafeteriaRedemptionsTable = pgTable("cafeteria_redemptions", {
  id: serial("id").primaryKey(),
  voucherId: integer("voucher_id")
    .notNull()
    .references(() => mealVouchersTable.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  recipientType: text("recipient_type").notNull(),
  mealsRedeemed: integer("meals_redeemed").notNull().default(1),
  remainingAfter: integer("remaining_after").notNull(),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCafeteriaRedemptionSchema = createInsertSchema(
  cafeteriaRedemptionsTable,
).omit({
  id: true,
  redeemedAt: true,
});
export type InsertCafeteriaRedemption = z.infer<
  typeof insertCafeteriaRedemptionSchema
>;
export type CafeteriaRedemptionRecord =
  typeof cafeteriaRedemptionsTable.$inferSelect;
