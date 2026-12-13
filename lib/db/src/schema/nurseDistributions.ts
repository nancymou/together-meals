import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { mealVouchersTable } from "./mealVouchers";

export const nurseDistributionsTable = pgTable("nurse_distributions", {
  id: serial("id").primaryKey(),
  sourceVoucherId: integer("source_voucher_id")
    .notNull()
    .references(() => mealVouchersTable.id, { onDelete: "cascade" }),
  issuedCode: text("issued_code").notNull().unique(),
  reason: text("reason").notNull(),
  sourcePoolType: text("source_pool_type").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNurseDistributionSchema = createInsertSchema(nurseDistributionsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertNurseDistribution = z.infer<typeof insertNurseDistributionSchema>;
export type NurseDistributionRecord = typeof nurseDistributionsTable.$inferSelect;
