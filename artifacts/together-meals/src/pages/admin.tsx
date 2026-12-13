import { Link } from "wouter";
import { ArrowRight, HeartHandshake, ShieldCheck, Utensils } from "lucide-react";
import {
  getGetNursePoolQueryKey,
  getListCafeteriaRedemptionsQueryKey,
  useGetNursePool,
  useListCafeteriaRedemptions,
} from "@workspace/api-client-react";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminPage() {
  const pool = useGetNursePool({
    query: {
      queryKey: getGetNursePoolQueryKey(),
      refetchInterval: 4000,
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });
  const redemptions = useListCafeteriaRedemptions({
    query: {
      queryKey: getListCafeteriaRedemptionsQueryKey(),
      refetchInterval: 4000,
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
    },
  });

  const allRedemptions = redemptions.data ?? [];
  const totalRedeemed = allRedemptions.reduce(
    (sum, r) => sum + r.mealsRedeemed,
    0,
  );

  const availablePool = pool.data?.availableMeals ?? 0;

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader showDemoNav />

      <main className="max-w-5xl mx-auto px-5 sm:px-8 pt-12 pb-20 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-primary font-semibold uppercase tracking-[0.2em] text-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin screen
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[0.98] tracking-tight">
            Hospital staff{" "}
            <span className="italic text-primary">screens.</span>
          </h1>
          <p className="text-muted-foreground text-base">
            Open the Nurse screen to hand out meals from the hospital pool, or
            the Cafeteria screen to validate and redeem meal codes at the
            register.
          </p>
        </div>

        <section className="grid md:grid-cols-2 gap-6">
          <Link
            href="/nurse"
            data-testid="card-admin-nurse-screen"
            className="group rounded-[28px] bg-card border-2 border-card-border hover:border-primary p-7 sm:p-8 shadow-[0_24px_60px_-36px_hsl(340_35%_16%/.35)] transition flex flex-col justify-between gap-8"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="h-12 w-12 rounded-2xl bg-primary/12 text-primary grid place-items-center shrink-0">
                  <HeartHandshake className="h-6 w-6" />
                </div>
                {pool.isLoading ? (
                  <Skeleton className="h-11 w-56 rounded-full" />
                ) : (
                  <span
                    aria-live="polite"
                    className="inline-flex items-baseline gap-1.5 rounded-full bg-secondary text-secondary-foreground px-3.5 py-1.5 text-sm sm:text-base font-semibold leading-snug shadow-xs"
                  >
                    <span className="font-serif text-xl sm:text-2xl font-bold text-accent tabular-nums leading-none">
                      {availablePool}
                    </span>
                    <span>
                      {availablePool === 1 ? "meal voucher" : "meal vouchers"}{" "}
                      available
                    </span>
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="font-serif text-3xl tracking-tight group-hover:text-primary transition">
                  Nurse screen
                </h2>
                <p className="text-muted-foreground text-base leading-relaxed">
                  Sign in with the nurse station PIN to issue warm meals from
                  the hospital pool for caregivers in the ICU, NICU, or facing
                  the night alone.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              Open Nurse screen
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/cafeteria"
            data-testid="card-admin-cafeteria-screen"
            className="group rounded-[28px] bg-card border-2 border-card-border hover:border-primary p-7 sm:p-8 shadow-[0_24px_60px_-36px_hsl(340_35%_16%/.35)] transition flex flex-col justify-between gap-8"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="h-12 w-12 rounded-2xl bg-accent/55 text-accent-foreground grid place-items-center shrink-0">
                  <Utensils className="h-6 w-6" />
                </div>
                {redemptions.isLoading ? (
                  <Skeleton className="h-11 w-56 rounded-full" />
                ) : (
                  <span
                    aria-live="polite"
                    className="inline-flex items-baseline gap-1.5 rounded-full bg-secondary/10 border border-secondary/25 text-secondary px-3.5 py-1.5 text-sm sm:text-base font-semibold leading-snug"
                    data-testid="badge-admin-cafeteria-redeemed"
                  >
                    <span className="font-serif text-xl sm:text-2xl font-bold tabular-nums leading-none">
                      {totalRedeemed}
                    </span>
                    <span>
                      {totalRedeemed === 1 ? "meal voucher" : "meal vouchers"}{" "}
                      redeemed
                    </span>
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="font-serif text-3xl tracking-tight group-hover:text-primary transition">
                  Cafeteria screen
                </h2>
                <p className="text-muted-foreground text-base leading-relaxed">
                  Enter a caregiver's FTN-XXXXX meal code at the register,
                  verify remaining meals, and mark it redeemed in one tap.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              Open Cafeteria screen
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </section>
      </main>
    </div>
  );
}
