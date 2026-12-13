import { Router, type IRouter } from "express";
import { asc, eq } from "drizzle-orm";
import { db, hospitalsTable } from "@workspace/db";
import { ListHospitalsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_HOSPITALS = [
  { name: "Henry Ford Hospital", city: "Detroit, MI" },
  { name: "University of Michigan Health — C.S. Mott Children's Hospital", city: "Ann Arbor, MI" },
  { name: "Corewell Health William Beaumont University Hospital", city: "Royal Oak, MI" },
  { name: "Children's Hospital of Michigan", city: "Detroit, MI" },
  { name: "Trinity Health Ann Arbor Hospital", city: "Ypsilanti, MI" },
  { name: "Windsor Regional Hospital", city: "Windsor, ON" },
];

export async function ensureDefaultHospitals(): Promise<void> {
  const existing = await db
    .select({ name: hospitalsTable.name })
    .from(hospitalsTable);
  const existingNames = new Set(existing.map((h) => h.name));
  const missing = DEFAULT_HOSPITALS.filter((h) => !existingNames.has(h.name));
  if (missing.length > 0) {
    await db.insert(hospitalsTable).values(missing);
  }
}

router.get("/hospitals", async (_req, res): Promise<void> => {
  await ensureDefaultHospitals();
  const hospitals = await db
    .select({
      id: hospitalsTable.id,
      name: hospitalsTable.name,
      city: hospitalsTable.city,
    })
    .from(hospitalsTable)
    .where(eq(hospitalsTable.active, true))
    .orderBy(asc(hospitalsTable.name));

  hospitals.sort((a, b) => {
    if (a.name === "Windsor Regional Hospital") return -1;
    if (b.name === "Windsor Regional Hospital") return 1;
    return a.name.localeCompare(b.name);
  });

  res.json(ListHospitalsResponse.parse(hospitals));
});

export default router;
