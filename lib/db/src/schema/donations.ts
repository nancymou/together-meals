import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const donationsTable = pgTable("donations", {
  id: serial("id").primaryKey(),
  mode: text("mode").notNull(),
  caregiverName: text("caregiver_name"),
  caregiverPhone: text("caregiver_phone"),
  donorName: text("donor_name"),
  donorPhone: text("donor_phone"),
  hospitalId: integer("hospital_id"),
  hospitalName: text("hospital_name"),
  message: text("message"),
  mealsCount: integer("meals_count").notNull(),
  addNoOneMeal: boolean("add_no_one_meal").notNull().default(false),
  totalMeals: integer("total_meals").notNull(),
  pricePerMealCents: integer("price_per_meal_cents").notNull().default(800),
  totalAmountCents: integer("total_amount_cents").notNull(),
  paymentStatus: text("payment_status").notNull().default("paid"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDonationSchema = createInsertSchema(donationsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertDonation = z.infer<typeof insertDonationSchema>;
export type DonationRecord = typeof donationsTable.$inferSelect;
