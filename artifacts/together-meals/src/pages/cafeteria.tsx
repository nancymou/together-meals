import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  Utensils,
  XCircle,
} from "lucide-react";
import {
  getGetDonationSummaryQueryKey,
  getGetNursePoolQueryKey,
  getListCafeteriaRedemptionsQueryKey,
  getListCaregiverMealsQueryKey,
  getListDonationsQueryKey,
  getListVoucherLedgerQueryKey,
  getValidateCafeteriaCodeQueryKey,
  useListCafeteriaRedemptions,
  useRedeemCafeteriaCode,
  useValidateCafeteriaCode,
} from "@workspace/api-client-react";
import type {
  CafeteriaRedemptionResult,
  CafeteriaVoucherLookup,
} from "@workspace/api-client-react";
import { AdminSubnav } from "@/components/admin-subnav";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatNurseReason } from "@/lib/utils";

const RECIPIENT_LABELS: Record<CafeteriaVoucherLookup["recipientType"], string> = {
  caregiver: "Caregiver gift",
  hospital_pool: "Hospital pool",
  no_one_pool: "Caregiver-alone pool",
  nurse_issued: "Nurse-issued meal",
};

function normalizeInputCode(raw: string): string {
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

function RecentRedemptionsList() {
  const { data, isLoading, isError, refetch } = useListCafeteriaRedemptions({
    query: { queryKey: getListCafeteriaRedemptionsQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <button
        type="button"
        onClick={() => refetch()}
        className="inline-flex items-center gap-2 text-sm text-destructive font-medium"
      >
        <RefreshCw className="h-4 w-4" /> Couldn't load recent redemptions — retry
      </button>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border p-10 text-center">
        <Utensils className="h-7 w-7 mx-auto mb-3 text-muted-foreground" />
        <p className="font-serif text-2xl">No meals redeemed yet.</p>
        <p className="text-muted-foreground mt-1 text-sm">
          Enter an FTN-XXXXX code above to validate and mark the first meal redeemed.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border" data-testid="list-cafeteria-redemptions">
      {data.slice(0, 12).map((item, i) => (
        <motion.li
          key={item.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className="py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div>
              <p className="text-sm font-medium">
                {RECIPIENT_LABELS[item.recipientType]}
                {item.remainingAfter > 0 && (
                  <>
                    {" · "}
                    <span className="text-muted-foreground font-normal">
                      {item.remainingAfter}{" "}
                      {item.remainingAfter === 1 ? "meal" : "meals"} left
                    </span>
                  </>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(item.redeemedAt), {
                  addSuffix: true,
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-600/12 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              {item.remainingAfter === 0 ? "Fully redeemed" : "Redeemed"}
            </span>
            <span className="font-mono text-sm font-semibold rounded-full border border-border bg-card px-3.5 py-1 tracking-wider">
              {item.code}
            </span>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

export default function CafeteriaPage() {
  const qc = useQueryClient();
  const [inputCode, setInputCode] = useState("");
  const [lookupCode, setLookupCode] = useState<string>("");
  const [redeemedResult, setRedeemedResult] =
    useState<CafeteriaRedemptionResult | null>(null);
  const [redeemErr, setRedeemErr] = useState<string | null>(null);

  const redemptionsQuery = useListCafeteriaRedemptions({
    query: { queryKey: getListCafeteriaRedemptionsQueryKey() },
  });

  const validationQuery = useValidateCafeteriaCode(lookupCode, {
    query: {
      enabled: lookupCode.length > 0,
      queryKey: getValidateCafeteriaCodeQueryKey(lookupCode),
      retry: false,
    },
  });

  const redeemMutation = useRedeemCafeteriaCode();

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemedResult(null);
    setRedeemErr(null);
    const normalized = normalizeInputCode(inputCode);
    if (!normalized) return;
    setInputCode(normalized);
    if (normalized === lookupCode) {
      validationQuery.refetch();
    } else {
      setLookupCode(normalized);
    }
  };

  const handleRedeem = (codeToRedeem: string) => {
    setRedeemErr(null);
    redeemMutation.mutate(
      { code: codeToRedeem },
      {
        onSuccess: (result) => {
          setRedeemedResult(result);
          qc.invalidateQueries({
            queryKey: getValidateCafeteriaCodeQueryKey(codeToRedeem),
          });
          qc.invalidateQueries({
            queryKey: getListCafeteriaRedemptionsQueryKey(),
          });
          qc.invalidateQueries({ queryKey: getGetDonationSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getListDonationsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetNursePoolQueryKey() });
          qc.invalidateQueries({ queryKey: getListCaregiverMealsQueryKey() });
          qc.invalidateQueries({ queryKey: getListVoucherLedgerQueryKey() });
        },
        onError: (error) => {
          const msg = (error as { data?: { error?: string } })?.data?.error;
          setRedeemErr(msg || "Could not redeem this code. Please try again.");
        },
      },
    );
  };

  const handleReset = () => {
    setInputCode("");
    setLookupCode("");
    setRedeemedResult(null);
    setRedeemErr(null);
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const allRedemptions = redemptionsQuery.data ?? [];
  const redeemedToday = allRedemptions.filter(
    (r) => new Date(r.redeemedAt) >= startOfToday,
  ).length;

  const lookupErrorMsg =
    (validationQuery.error as { data?: { error?: string } } | null)?.data
      ?.error || `Code "${lookupCode}" was not found.`;

  const activeVoucher: CafeteriaVoucherLookup | null = redeemedResult
    ? redeemedResult.voucher
    : validationQuery.data ?? null;

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader />
      <AdminSubnav active="cafeteria" />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-20 grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-start">
        <section className="rise lg:sticky lg:top-10 space-y-6">
          <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs">
            Cafeteria screen
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl leading-[0.96] tracking-tight">
            Check a code, serve a{" "}
            <span className="italic text-primary">warm meal.</span>
          </h1>
          <p className="text-lg max-w-md text-muted-foreground">
            Enter the caregiver's FTN-XXXXX code to confirm it is valid, see how
            many meals remain, and mark it redeemed at the counter.
          </p>

          <div
            className="rounded-3xl bg-secondary text-secondary-foreground p-6 sm:p-7 shadow-md"
            data-testid="card-cafeteria-summary"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-secondary-foreground/70">
                  Meals redeemed today
                </p>
                {redemptionsQuery.isLoading ? (
                  <Skeleton className="h-14 w-24 mt-2 bg-white/15" />
                ) : (
                  <div className="flex items-baseline gap-3 mt-1">
                    <span
                      className="font-serif text-6xl text-accent leading-none"
                      data-testid="text-redeemed-today"
                    >
                      {redeemedToday}
                    </span>
                    <span className="text-secondary-foreground/80 text-base">
                      {redeemedToday === 1 ? "meal served" : "meals served"}
                    </span>
                  </div>
                )}
              </div>
              <div className="h-11 w-11 rounded-2xl bg-white/10 grid place-items-center shrink-0">
                <Utensils className="h-5 w-5 text-accent" />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between text-sm">
              <span className="text-secondary-foreground/70">
                Total redeemed (recent)
              </span>
              <span className="font-serif text-2xl">{allRedemptions.length}</span>
            </div>
          </div>
        </section>

        <section
          className="rise rounded-[28px] bg-card border border-card-border p-6 sm:p-9 shadow-[0_30px_80px_-40px_hsl(340_35%_16%/.45)] space-y-6"
          style={{ animationDelay: "100ms" }}
        >
          <form
            onSubmit={handleValidate}
            className="space-y-4"
            data-testid="form-cafeteria-lookup"
          >
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-primary/12 text-primary grid place-items-center shrink-0">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-2xl leading-tight">
                  Validate meal code
                </h2>
                <p className="text-sm text-muted-foreground">
                  Type or paste an FTN-XXXXX code from a caregiver.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value.toUpperCase());
                  setLookupCode("");
                  setRedeemedResult(null);
                  setRedeemErr(null);
                }}
                placeholder="FTN-7K3M9"
                aria-label="Meal code"
                data-testid="input-cafeteria-code"
                className="flex-1 rounded-2xl border-2 border-input bg-background/70 px-4 py-3.5 font-mono text-xl tracking-[0.14em] uppercase focus:border-primary focus:outline-none transition"
              />
              <button
                type="submit"
                disabled={!inputCode.trim() || validationQuery.isFetching}
                data-testid="button-validate-code"
                className="rounded-2xl bg-secondary text-secondary-foreground px-6 py-3.5 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition disabled:opacity-50 shrink-0"
              >
                {validationQuery.isFetching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking…
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Validate
                  </>
                )}
              </button>
            </div>
          </form>

          <AnimatePresence mode="wait">
            {validationQuery.isFetching && !activeVoucher && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3 pt-2"
              >
                <Skeleton className="h-28 w-full rounded-2xl" />
              </motion.div>
            )}

            {validationQuery.isError && lookupCode && !redeemedResult && (
              <motion.div
                key="not-found"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border-2 border-destructive/35 bg-destructive/8 p-5 space-y-3"
                data-testid="card-code-not-found"
              >
                <div className="flex items-start gap-3">
                  <XCircle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-destructive">
                      Invalid code
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {lookupErrorMsg}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-sm font-semibold text-foreground hover:text-primary transition"
                >
                  Clear and try another code
                </button>
              </motion.div>
            )}

            {redeemedResult ? (
              <motion.div
                key={`redeemed-${redeemedResult.redemption.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div
                  className="rounded-2xl bg-emerald-600/12 border-2 border-emerald-600/35 p-6 space-y-3"
                  data-testid="banner-redeemed-success"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-7 w-7 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-serif text-2xl font-semibold text-emerald-900">
                        Meal marked redeemed!
                      </p>
                      <p className="text-sm text-emerald-900/80">
                        1 meal served for{" "}
                        <span className="font-mono font-semibold">
                          {redeemedResult.redemption.code}
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  data-testid="button-check-another"
                  className="w-full rounded-2xl border-2 border-border bg-background/70 py-3.5 px-5 font-semibold text-sm hover:border-primary hover:text-primary transition"
                >
                  Check another code
                </button>
              </motion.div>
            ) : activeVoucher ? (
              <motion.div
                key={activeVoucher.code + String(activeVoucher.remainingMeals)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div
                  className={cn(
                    "rounded-2xl border-2 border-dashed p-5 space-y-4",
                    activeVoucher.validForRedemption
                      ? "border-primary/45 bg-primary/[0.04]"
                      : "border-border bg-muted/50",
                  )}
                  data-testid="card-voucher-validation"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider",
                        activeVoucher.validForRedemption
                          ? "bg-emerald-600/15 text-emerald-800"
                          : "bg-secondary/12 text-secondary",
                      )}
                      data-testid="badge-voucher-status"
                    >
                      {activeVoucher.validForRedemption ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Valid code
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" />
                          Already redeemed
                        </>
                      )}
                    </span>

                    <span className="text-xs font-medium text-muted-foreground">
                      {RECIPIENT_LABELS[activeVoucher.recipientType]}
                      {activeVoucher.nurseReason
                        ? ` · ${formatNurseReason(activeVoucher.nurseReason)}`
                        : ""}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p
                      className="font-mono text-3xl font-bold tracking-[0.12em]"
                      data-testid="text-validated-code"
                    >
                      {activeVoucher.code}
                    </p>
                    <p
                      className="text-sm font-semibold"
                      data-testid="text-remaining-meals"
                    >
                      {activeVoucher.remainingMeals} of{" "}
                      {activeVoucher.mealsCount}{" "}
                      {activeVoucher.mealsCount === 1 ? "meal" : "meals"}{" "}
                      remaining
                    </p>
                  </div>

                  {activeVoucher.caregiverPhone && (
                    <p className="text-xs text-muted-foreground">
                      Caregiver phone:{" "}
                      <span className="font-mono text-foreground">
                        {activeVoucher.caregiverPhone}
                      </span>
                    </p>
                  )}

                  {activeVoucher.message && (
                    <div className="rounded-xl bg-accent/30 border border-accent/60 p-3.5">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1">
                        Note from donor
                      </p>
                      <p className="font-serif italic text-sm text-foreground">
                        "{activeVoucher.message}"
                      </p>
                    </div>
                  )}
                </div>

                {redeemErr && (
                  <p
                    className="text-destructive text-sm font-medium"
                    data-testid="text-redeem-error"
                  >
                    {redeemErr}
                  </p>
                )}

                {activeVoucher.validForRedemption ? (
                  <button
                    type="button"
                    disabled={redeemMutation.isPending}
                    onClick={() => handleRedeem(activeVoucher.code)}
                    data-testid="button-mark-redeemed"
                    className="w-full rounded-2xl bg-primary text-primary-foreground py-5 px-6 flex items-center justify-between font-semibold text-lg shadow-[0_10px_30px_-10px_hsl(12_78%_45%/.6)] hover:-translate-y-0.5 active:translate-y-0 transition disabled:opacity-60"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {redeemMutation.isPending ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Check className="h-5 w-5" strokeWidth={2.6} />
                      )}
                      {redeemMutation.isPending
                        ? "Marking redeemed…"
                        : "Mark redeemed"}
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-0.5 text-sm font-medium">
                      1 meal
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReset}
                    data-testid="button-check-another"
                    className="w-full rounded-2xl border-2 border-border bg-background/70 py-3.5 px-5 font-semibold text-sm hover:border-primary hover:text-primary transition"
                  >
                    Check another code
                  </button>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      </main>

      <section className="max-w-4xl mx-auto px-5 sm:px-8 pb-20">
        <h2 className="font-serif text-3xl mb-1">
          Recently redeemed at the cafeteria
        </h2>
        <p className="text-muted-foreground mb-6">
          Meals validated and served at the hospital cafeteria counter.
        </p>
        <RecentRedemptionsList />
      </section>
    </div>
  );
}
