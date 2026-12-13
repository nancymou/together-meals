import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { donationsTable } from "./donations";

export const mealVouchersTable = pgTable("meal_vouchers", {
  id: serial("id").primaryKey(),
  donationId: integer("donation_id")
    .notNull()
    .references(() => donationsTable.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  recipientType: text("recipient_type").notNull(),
  caregiverPhone: text("caregiver_phone"),
  mealsCount: integer("meals_count").notNull(),
  remainingMeals: integer("remaining_meals").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMealVoucherSchema = createInsertSchema(mealVouchersTable).omit({
  id: true,
  createdAt: true,
});
export type InsertMealVoucher = z.infer<typeof insertMealVoucherSchema>;
export type MealVoucherRecord = typeof mealVouchersTable.$inferSelect;
