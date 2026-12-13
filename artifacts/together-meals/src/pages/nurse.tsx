import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Baby,
  Check,
  Copy,
  HandHeart,
  HeartHandshake,
  Home,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import {
  getGetDonationSummaryQueryKey,
  getGetNursePoolQueryKey,
  getListDonationsQueryKey,
  getListNurseDistributionsQueryKey,
  useGetNursePool,
  useGiveNurseMeal,
  useListNurseDistributions,
  useNurseLogin,
} from "@workspace/api-client-react";
import type { NurseDistribution, NurseMealReason } from "@workspace/api-client-react";
import { AdminSubnav } from "@/components/admin-subnav";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatNurseReason } from "@/lib/utils";

const SESSION_KEY = "together_nurse_pin";

const REASONS: {
  value: NurseMealReason;
  label: string;
  subtitle: string;
  Icon: typeof Home;
}[] = [
  {
    value: "Homeless",
    label: "Housing-insecure",
    subtitle: "Caregiver facing housing insecurity or without support",
    Icon: Home,
  },
  {
    value: "ICU",
    label: "ICU",
    subtitle: "Family keeping vigil in intensive care",
    Icon: Activity,
  },
  {
    value: "NICU",
    label: "NICU",
    subtitle: "Parents staying bedside with a newborn",
    Icon: Baby,
  },
];

function reasonBadgeStyle(reason: NurseMealReason) {
  if (reason === "Homeless") {
    return "bg-accent/55 border-accent text-accent-foreground";
  }
  if (reason === "ICU") {
    return "bg-primary/12 border-primary/40 text-primary";
  }
  return "bg-secondary/10 border-secondary/30 text-secondary";
}

function PinLoginCard({ onUnlocked }: { onUnlocked: (pin: string) => void }) {
  const login = useNurseLogin();
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const handleDigit = (digit: string) => {
    setErr(null);
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setErr(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (pin.trim().length < 4) {
      setErr("Enter your 4-digit nurse station PIN.");
      return;
    }
    login.mutate(
      { data: { pin: pin.trim() } },
      {
        onSuccess: () => {
          sessionStorage.setItem(SESSION_KEY, pin.trim());
          onUnlocked(pin.trim());
        },
        onError: (error) => {
          const msg = (error as { data?: { error?: string } })?.data?.error;
          setErr(msg || "Incorrect staff PIN. Try again.");
          setPin("");
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-6" data-testid="form-nurse-login">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-2xl bg-secondary text-secondary-foreground grid place-items-center shrink-0">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-serif text-2xl leading-tight">Nurse station PIN</h2>
          <p className="text-sm text-muted-foreground">
            Enter the hospital staff PIN#{" "}
            <span className="font-mono font-semibold text-foreground">2468</span>{" "}
            for demo purpose
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="nurse-pin" className="text-sm font-semibold block mb-2">
          4-digit staff PIN
        </label>
        <input
          id="nurse-pin"
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          value={pin}
          onChange={(e) => {
            setErr(null);
            setPin(e.target.value.replace(/\D/g, "").slice(0, 8));
          }}
          placeholder="••••"
          data-testid="input-nurse-pin"
          className="w-full rounded-2xl border-2 border-input bg-background/70 px-5 py-4 text-center font-mono text-3xl tracking-[0.5em] focus:border-primary focus:outline-none transition"
        />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"].map(
          (key) => {
            if (key === "Clear") {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setErr(null);
                    setPin("");
                  }}
                  className="rounded-xl border border-border bg-background/60 py-3 text-sm font-medium text-muted-foreground hover:border-secondary/50 hover:text-foreground transition"
                >
                  Clear
                </button>
              );
            }
            if (key === "⌫") {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="rounded-xl border border-border bg-background/60 py-3 text-sm font-medium text-muted-foreground hover:border-secondary/50 hover:text-foreground transition"
                >
                  Delete
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                data-testid={`pin-key-${key}`}
                className="rounded-xl border border-border bg-background/80 py-3 font-mono text-lg font-semibold hover:border-primary hover:bg-primary/5 active:scale-95 transition"
              >
                {key}
              </button>
            );
          },
        )}
      </div>

      <AnimatePresence>
        {err && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-destructive text-sm font-medium"
            data-testid="text-pin-error"
          >
            {err}
          </motion.p>
        )}
      </AnimatePresence>

      <button
        type="submit"
        disabled={login.isPending}
        data-testid="button-nurse-login"
        className="w-full rounded-2xl bg-primary text-primary-foreground py-4 px-6 flex items-center justify-center gap-2 font-semibold text-base shadow-[0_10px_30px_-10px_hsl(12_78%_45%/.6)] hover:-translate-y-0.5 active:translate-y-0 transition disabled:opacity-70"
      >
        {login.isPending ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Verifying PIN…
          </>
        ) : (
          <>
            <ShieldCheck className="h-5 w-5" />
            Unlock nurse station
          </>
        )}
      </button>
    </form>
  );
}

function IssuedMealTicket({
  distribution,
  onAnother,
}: {
  distribution: NurseDistribution;
  onAnother: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(distribution.issuedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
      data-testid="issued-meal-ticket"
    >
      <div className="flex items-start gap-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 210, damping: 14 }}
          className="h-12 w-12 rounded-full bg-primary text-primary-foreground grid place-items-center shrink-0"
        >
          <Check className="h-6 w-6" strokeWidth={2.6} />
        </motion.div>
        <div>
          <h2 className="font-serif text-3xl leading-tight">
            Meal code ready.
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Share this code with the caregiver for one warm meal.
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="rounded-2xl border-2 border-dashed border-accent bg-accent/35 p-6"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider",
              reasonBadgeStyle(distribution.reason),
            )}
            data-testid="text-issued-reason"
          >
            {formatNurseReason(distribution.reason)}
          </span>
          <span className="text-xs text-muted-foreground">
            1 meal ·{" "}
            {distribution.sourcePoolType === "no_one_pool"
              ? "From 'no one' pool"
              : "From hospital pool"}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            className="font-mono text-3xl sm:text-4xl font-semibold tracking-[0.14em]"
            data-testid="text-issued-code"
          >
            {distribution.issuedCode}
          </p>
          <button
            type="button"
            onClick={copyCode}
            data-testid="button-copy-issued-code"
            className="inline-flex items-center gap-1.5 rounded-full bg-card border border-border px-4 py-2 text-sm font-medium hover:border-primary hover:text-primary transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-primary" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy code
              </>
            )}
          </button>
        </div>
      </motion.div>

      <button
        type="button"
        onClick={onAnother}
        data-testid="button-give-another"
        className="w-full rounded-2xl border-2 border-border bg-background/70 py-3.5 px-5 font-semibold text-sm hover:border-primary hover:text-primary transition"
      >
        Give another meal
      </button>
    </motion.div>
  );
}

function RecentDistributions() {
  const { data, isLoading, isError, refetch } = useListNurseDistributions({
    query: {
      queryKey: getListNurseDistributionsQueryKey(),
      refetchInterval: 4000,
      refetchOnWindowFocus: true,
    },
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
        <RefreshCw className="h-4 w-4" /> Couldn't load recent nurse issuances — retry
      </button>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border p-10 text-center">
        <UtensilsCrossed className="h-7 w-7 mx-auto mb-3 text-muted-foreground" />
        <p className="font-serif text-2xl">No pool meals issued yet.</p>
        <p className="text-muted-foreground mt-1 text-sm">
          Choose a reason above and click Give meal to issue the first code.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border" data-testid="list-nurse-distributions">
      {data.slice(0, 12).map((item, i) => (
        <motion.li
          key={item.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className="py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
                reasonBadgeStyle(item.reason),
              )}
            >
              {formatNurseReason(item.reason)}
            </span>
            <div>
              <p className="text-sm font-medium">
                1 meal from{" "}
                {item.sourcePoolType === "no_one_pool"
                  ? "caregiver-alone pool"
                  : "hospital pool"}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(
                  new Date(item.redeemed && item.redeemedAt ? item.redeemedAt : item.createdAt),
                  { addSuffix: true },
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {item.redeemed && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-600/12 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                data-testid={`badge-redeemed-${item.issuedCode}`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                Fully redeemed
              </span>
            )}
            <span className="font-mono text-sm font-semibold rounded-full border border-border bg-card px-3.5 py-1 tracking-wider">
              {item.issuedCode}
            </span>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

export default function NursePage() {
  const qc = useQueryClient();
  const [pin, setPin] = useState<string | null>(() =>
    sessionStorage.getItem(SESSION_KEY),
  );
  const [reason, setReason] = useState<NurseMealReason>("ICU");
  const [issued, setIssued] = useState<NurseDistribution | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pool = useGetNursePool({
    query: { queryKey: getGetNursePoolQueryKey() },
  });
  const giveMeal = useGiveNurseMeal();

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setPin(null);
    setIssued(null);
    setErr(null);
  };

  const handleGiveMeal = () => {
    if (!pin) return;
    setErr(null);
    giveMeal.mutate(
      { data: { pin, reason } },
      {
        onSuccess: (distribution) => {
          setIssued(distribution);
          qc.invalidateQueries({ queryKey: getGetNursePoolQueryKey() });
          qc.invalidateQueries({ queryKey: getListNurseDistributionsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDonationSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getListDonationsQueryKey() });
        },
        onError: (error) => {
          const status = (error as { status?: number })?.status;
          const msg = (error as { data?: { error?: string } })?.data?.error;
          if (status === 401) {
            handleLock();
            return;
          }
          setErr(msg || "Couldn't issue a meal right now. Please try again.");
        },
      },
    );
  };

  const available = pool.data?.availableMeals ?? 0;

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader showDemoNav omitAdminInDemoNav />
      <AdminSubnav active="nurse" />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-20 grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-start">
        <section className="rise lg:sticky lg:top-10 space-y-6">
          <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs">
            Nurse screen
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl leading-[0.96] tracking-tight">
            Quietly hand a warm meal{" "}
            <span className="italic text-primary">to who needs it.</span>
          </h1>
          <p className="text-lg max-w-md text-muted-foreground">
            Draw directly from the community hospital meal pool for caregivers
            in the ICU, NICU, or those facing the night without a support
            system.
          </p>

          {pin && (
            <div
              className="rounded-3xl bg-secondary text-secondary-foreground p-6 sm:p-7 shadow-md"
              data-testid="card-pool-count"
            >
              <div className="flex items-start justify-between gap-4">
                <div aria-live="polite">
                  <p className="text-xs uppercase tracking-[0.2em] text-secondary-foreground/70">
                    Hospital pool available
                  </p>
                  {pool.isLoading ? (
                    <Skeleton className="h-14 w-28 mt-2 bg-white/15" />
                  ) : (
                    <div className="flex flex-wrap items-baseline gap-3 mt-1">
                      <span
                        className="font-serif text-6xl text-accent leading-none"
                        data-testid="text-pool-count"
                      >
                        {available}
                      </span>
                      <span className="text-secondary-foreground/90 text-xl sm:text-2xl font-medium">
                        {available === 1
                          ? "meal voucher available"
                          : "meal vouchers available"}
                      </span>
                    </div>
                  )}
                </div>
                <div className="h-11 w-11 rounded-2xl bg-white/10 grid place-items-center shrink-0">
                  <HeartHandshake className="h-5 w-5 text-accent" />
                </div>
              </div>

              {pool.data && (
                <div className="mt-5 pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-serif text-2xl">
                      {pool.data.mealsGivenToday}
                    </p>
                    <p className="text-xs text-secondary-foreground/70">
                      Given today
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-2xl">
                      {pool.data.totalMealsGiven}
                    </p>
                    <p className="text-xs text-secondary-foreground/70">
                      Total given
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section
          className="rise rounded-[28px] bg-card border border-card-border p-6 sm:p-9 shadow-[0_30px_80px_-40px_hsl(340_35%_16%/.45)]"
          style={{ animationDelay: "100ms" }}
        >
          {!pin ? (
            <PinLoginCard onUnlocked={(verifiedPin) => setPin(verifiedPin)} />
          ) : issued ? (
            <IssuedMealTicket
              distribution={issued}
              onAnother={() => {
                setIssued(null);
                setErr(null);
              }}
            />
          ) : (
            <div className="space-y-6" data-testid="panel-nurse-give">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-3xl leading-tight">
                    Give a meal
                  </h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Select the care setting and generate an FTN meal code.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLock}
                  data-testid="button-nurse-lock"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:border-secondary hover:text-foreground transition shrink-0"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Lock
                </button>
              </div>

              <div>
                <p className="text-sm font-semibold mb-3">Reason</p>
                <div className="space-y-2.5">
                  {REASONS.map(({ value, label, subtitle, Icon }) => {
                    const selected = reason === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setReason(value);
                          setErr(null);
                        }}
                        data-testid={`button-reason-${value.toLowerCase()}`}
                        className={cn(
                          "w-full text-left rounded-2xl p-4 border-2 transition-all flex items-center gap-4",
                          selected
                            ? "border-primary bg-primary/[0.08] shadow-xs"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <div
                          className={cn(
                            "h-10 w-10 rounded-xl grid place-items-center shrink-0 transition",
                            selected
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-base">{label}</p>
                          <p className="text-xs text-muted-foreground">
                            {subtitle}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "h-5 w-5 rounded-full border-2 grid place-items-center shrink-0 transition",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-input",
                          )}
                        >
                          {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence>
                {err && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-destructive text-sm font-medium"
                    data-testid="text-give-error"
                  >
                    {err}
                  </motion.p>
                )}
              </AnimatePresence>

              {available === 0 && !pool.isLoading ? (
                <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-3">
                  <span>The hospital pool is empty right now.</span>
                  <Link
                    href="/"
                    className="font-semibold text-primary hover:underline"
                  >
                    Add meals on Donor page →
                  </Link>
                </div>
              ) : null}

              <button
                type="button"
                disabled={giveMeal.isPending || available === 0}
                onClick={handleGiveMeal}
                data-testid="button-give-meal"
                className="w-full rounded-2xl bg-primary text-primary-foreground py-5 px-6 flex items-center justify-between font-semibold text-lg shadow-[0_10px_30px_-10px_hsl(12_78%_45%/.6)] hover:-translate-y-0.5 active:translate-y-0 transition disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className="flex items-center gap-2.5">
                  {giveMeal.isPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <HandHeart className="h-5 w-5" />
                  )}
                  {giveMeal.isPending ? "Generating code…" : "Give meal"}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-sm font-medium">
                  {formatNurseReason(reason)}
                </span>
              </button>
            </div>
          )}
        </section>
      </main>

      {pin && (
        <section className="max-w-4xl mx-auto px-5 sm:px-8 pb-20">
          <h2 className="font-serif text-3xl mb-1">Recently given by nurses</h2>
          <p className="text-muted-foreground mb-6">
            Meal codes drawn from the hospital pool and handed to caregivers.
          </p>
          <RecentDistributions />
        </section>
      )}
    </div>
  );
}
