import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { Check, HandHeart, Building2, Phone, User, Minus, Plus, Lock, ArrowLeft, RotateCw, ChevronDown } from "lucide-react";
import {
  useCreateDonation,
  useGetDonationSummary,
  useListDonations,
  useListHospitals,
  getListDonationsQueryKey,
  getGetDonationSummaryQueryKey,
  getGetNursePoolQueryKey,
  getListCaregiverMealsQueryKey,
  getListVoucherLedgerQueryKey,
  getListHospitalsQueryKey,
} from "@workspace/api-client-react";
import type { Donation, DonationMode } from "@workspace/api-client-react";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const PRICE = 8;
const formatPhoneInput = (raw: string) => {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (digits.length > 10) return raw;
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
};
const buildDefaultCaregiverMessage = ({
  caregiverName,
  donorName,
  meals,
}: {
  caregiverName: string;
  donorName: string;
  meals: number;
}) => {
  const safeMeals = Math.max(1, meals || 1);
  const mealPhrase =
    safeMeals === 1 ? "1 hospital meal" : `${safeMeals} hospital meals`;
  const trimmedCaregiver = caregiverName.trim();
  const trimmedDonor = donorName.trim();
  const greeting = trimmedCaregiver ? `Hi ${trimmedCaregiver},\n` : "";
  const intro = trimmedDonor
    ? `${trimmedDonor} sent you ${mealPhrase} ❤️`
    : `Someone who cares about you sent you ${mealPhrase} ❤️.`;
  return `${greeting}${intro}\nThank you for being there. Caring is hard work, so please take a moment for yourself too.`;
};

function Success({ d, onAgain }: { d: Donation; onAgain: () => void }) {
  const caregiverMealsCount = d.vouchers
    .filter((v) => v.recipientType === "caregiver")
    .reduce((sum, v) => sum + v.mealsCount, 0);
  const poolMealsAdded = d.vouchers
    .filter((v) => v.recipientType === "hospital_pool" || v.recipientType === "no_one_pool")
    .reduce((sum, v) => sum + v.mealsCount, 0);
  const fullPhone = d.caregiverPhone?.trim() || "the caregiver";

  return (
    <motion.div key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
      <div className="flex items-start gap-4">
        <motion.div
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}
          className="h-14 w-14 rounded-full bg-primary text-primary-foreground grid place-items-center shrink-0 mt-0.5"
        >
          <Check className="h-7 w-7" strokeWidth={3} />
        </motion.div>
        <div className="space-y-2">
          <h2 className="font-serif text-3xl sm:text-4xl leading-tight" data-testid="text-success">
            {d.mode === "send_to_caregiver"
              ? `Thank you! ${caregiverMealsCount} ${caregiverMealsCount === 1 ? "meal was" : "meals were"} sent to ${fullPhone}.`
              : `Thank you! ${poolMealsAdded} ${poolMealsAdded === 1 ? "meal was" : "meals were"} added to ${d.hospitalName ? d.hospitalName : "the hospital pool"}.`}
          </h2>
          <p className="text-base text-muted-foreground" data-testid="text-success-subtitle">
            {d.mode === "send_to_caregiver"
              ? `They'll receive a text with their ${caregiverMealsCount === 1 ? "meal code" : "meal codes"}.`
              : "Nurses will share them privately with caregivers who need a warm meal."}
          </p>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground pt-1">
            ${(d.totalAmountCents / 100).toFixed(2)} paid · {d.totalMeals} {d.totalMeals === 1 ? "meal" : "meals"} total
          </p>
        </div>
      </div>

      {d.mode === "send_to_caregiver" && poolMealsAdded > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl p-5 border-2 border-dashed bg-accent/40 border-secondary/40"
          data-testid="card-pool-confirmation"
        >
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-semibold">
            Hospital pool
          </p>
          <p className="font-serif text-2xl mt-1">
            +{poolMealsAdded} {poolMealsAdded === 1 ? "meal" : "meals"} added for a caregiver who has no one
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Held privately for nurses to hand out when a caregiver needs a warm meal.
          </p>
        </motion.div>
      )}

      {d.mode === "send_to_caregiver" && d.message && (
        <div className="rounded-2xl bg-accent/25 border border-accent/60 p-4" data-testid="card-sent-message">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
            Message included
          </p>
          <p className="font-serif italic text-base leading-relaxed text-foreground whitespace-pre-line">
            "{d.message}"
          </p>
        </div>
      )}

      <button onClick={onAgain} data-testid="button-donate-again" className="inline-flex items-center gap-2 font-semibold text-primary hover:gap-3 transition-all">
        <ArrowLeft className="h-4 w-4" /> Give another meal
      </button>
    </motion.div>
  );
}

function DonateForm({ onDone }: { onDone: (d: Donation) => void }) {
  const qc = useQueryClient();
  const create = useCreateDonation();
  const hospitalsQuery = useListHospitals({
    query: { queryKey: getListHospitalsQueryKey() },
  });
  const [mode, setMode] = useState<DonationMode>("send_to_caregiver");
  const [caregiverName, setCaregiverName] = useState("");
  const [phone, setPhone] = useState("");
  const [donorName, setDonorName] = useState("");
  const [donorPhone, setDonorPhone] = useState("");
  const [hospitalId, setHospitalId] = useState<string>("");
  const [meals, setMeals] = useState(1);
  const [message, setMessage] = useState(() =>
    buildDefaultCaregiverMessage({ caregiverName: "", donorName: "", meals: 1 }),
  );
  const [messageEdited, setMessageEdited] = useState(false);
  const [noOne, setNoOne] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const effectiveNoOne = mode === "send_to_caregiver" && noOne;
  const total = (meals + (effectiveNoOne ? 1 : 0)) * PRICE;

  useEffect(() => {
    if (!messageEdited) {
      setMessage(
        buildDefaultCaregiverMessage({ caregiverName, donorName, meals }),
      );
    }
  }, [caregiverName, donorName, meals, messageEdited]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (mode === "send_to_caregiver" && phone.replace(/\D/g, "").length < 7) {
      setErr("We need the caregiver's phone number to send the meal.");
      return;
    }
    if (mode === "hospital_pool" && !hospitalId) {
      setErr("Please select a participating hospital.");
      return;
    }
    if (meals < 1 || meals > 100) { setErr("Choose between 1 and 100 meals."); return; }
    create.mutate(
      {
        data: {
          mode,
          caregiverName: mode === "send_to_caregiver" ? (caregiverName.trim() || null) : null,
          caregiverPhone: mode === "send_to_caregiver" ? phone.trim() : null,
          donorName: donorName.trim() || null,
          donorPhone: donorPhone.trim() || null,
          hospitalId: mode === "hospital_pool" ? Number(hospitalId) : null,
          message: mode === "send_to_caregiver" ? message.trim() : null,
          mealsCount: meals,
          addNoOneMeal: effectiveNoOne,
        },
      },
      {
        onSuccess: (d) => {
          qc.invalidateQueries({ queryKey: getListDonationsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDonationSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getGetNursePoolQueryKey() });
          qc.invalidateQueries({ queryKey: getListCaregiverMealsQueryKey() });
          qc.invalidateQueries({ queryKey: getListVoucherLedgerQueryKey() });
          onDone(d);
        },
        onError: (e) => setErr((e as { data?: { error?: string } })?.data?.error ?? "The payment didn't go through. Please try again."),
      },
    );
  };

  const modes = [
    { id: "send_to_caregiver" as const, icon: HandHeart, title: "Send a meal voucher to a caregiver", sub: "Someone you know, by text" },
    { id: "hospital_pool" as const, icon: Building2, title: "Give a meal voucher to a hospital", sub: "Shared by nurses with someone in need" },
  ];

  return (
    <motion.form key="form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }} className="space-y-7">
      <div className="grid sm:grid-cols-2 gap-3">
        {modes.map((m) => (
          <button
            type="button" key={m.id} onClick={() => { setMode(m.id); if (m.id === "hospital_pool") setNoOne(false); }} data-testid={`button-mode-${m.id}`}
            className={cn(
              "text-left rounded-2xl p-4 border-2 transition-all",
              mode === m.id ? "border-primary bg-primary/10 -translate-y-0.5" : "border-border hover:border-primary/40",
            )}
          >
            <m.icon className={cn("h-6 w-6 mb-2", mode === m.id ? "text-primary" : "text-muted-foreground")} />
            <p className="font-semibold">{m.title}</p>
            <p className="text-sm text-muted-foreground">{m.sub}</p>
          </button>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {mode === "send_to_caregiver" && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-1.5" htmlFor="caregiver-name">
                Caregiver's name <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-4 focus-within:border-primary transition-colors">
                <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  id="caregiver-name"
                  type="text"
                  value={caregiverName}
                  onChange={(e) => setCaregiverName(e.target.value)}
                  placeholder="e.g. Nancy"
                  data-testid="input-caregiver-name"
                  className="w-full bg-transparent py-3 outline-none"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Personalizes their text greeting
              </p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" htmlFor="phone">
                Caregiver's phone <span className="text-primary">*</span>{" "}
                <span className="font-normal text-muted-foreground">(required)</span>
              </label>
              <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-4 focus-within:border-primary transition-colors">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  id="phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  placeholder="(555) 204-7731"
                  inputMode="tel"
                  data-testid="input-phone"
                  className="w-full bg-transparent py-3 outline-none tabular-nums"
                />
              </div>
            </div>
            <fieldset className="rounded-2xl border border-border/80 bg-background/45 p-4 space-y-3">
              <legend className="text-sm font-semibold">
                Donor information{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </legend>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-foreground/85 mb-1.5" htmlFor="donor-name">
                    Your name
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-3.5 focus-within:border-primary transition-colors">
                    <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      id="donor-name"
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Your name"
                      data-testid="input-donor-name"
                      className="w-full bg-transparent py-2.5 outline-none"
                    />
                  </div>
                  <p className="text-xs leading-snug text-muted-foreground mt-1.5">
                    Shows who sent the meal
                  </p>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-foreground/85 mb-1.5" htmlFor="donor-phone">
                    Your phone
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-3.5 focus-within:border-primary transition-colors">
                    <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      id="donor-phone"
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(formatPhoneInput(e.target.value))}
                      placeholder="(555) 000-0000"
                      inputMode="tel"
                      data-testid="input-donor-phone"
                      className="w-full bg-transparent py-2.5 outline-none tabular-nums"
                    />
                  </div>
                  <p className="text-xs leading-snug text-muted-foreground mt-1.5">
                    Get a text receipt for your meal gift
                  </p>
                </div>
              </div>
            </fieldset>
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label className="block text-sm font-semibold" htmlFor="caregiver-message">
                  Message to caregiver
                </label>
                {messageEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessageEdited(false);
                      setMessage(
                        buildDefaultCaregiverMessage({ caregiverName, donorName, meals }),
                      );
                    }}
                    className="text-xs font-medium text-primary hover:underline"
                    data-testid="button-reset-message"
                  >
                    Reset to default
                  </button>
                )}
              </div>
              <textarea
                id="caregiver-message"
                rows={5}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setMessageEdited(true);
                }}
                data-testid="input-caregiver-message"
                className="w-full rounded-xl border-2 border-input bg-card px-4 py-3 text-sm leading-relaxed outline-none focus:border-primary transition-colors resize-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {mode === "hospital_pool" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden space-y-5"
          >
            <div>
              <label className="block text-sm font-semibold mb-1.5" htmlFor="hospital-select">
                Hospital <span className="text-primary">*</span>{" "}
                <span className="font-normal text-muted-foreground">(required)</span>
              </label>
              <div className="relative flex items-center gap-3 rounded-xl border-2 border-input bg-card px-4 focus-within:border-primary transition-colors">
                <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                <select
                  id="hospital-select"
                  required
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  disabled={hospitalsQuery.isLoading}
                  data-testid="select-hospital"
                  className={cn(
                    "w-full appearance-none bg-transparent py-3 pr-7 outline-none text-sm cursor-pointer",
                    !hospitalId && "text-muted-foreground",
                  )}
                >
                  <option value="" disabled>
                    {hospitalsQuery.isLoading
                      ? "Loading hospitals..."
                      : "Select a participating hospital"}
                  </option>
                  {(hospitalsQuery.data ?? []).map((h) => (
                    <option key={h.id} value={String(h.id)} className="text-foreground">
                      {h.name} — {h.city}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Nurses at this hospital share these vouchers directly with caregivers in need.
              </p>
            </div>
            <fieldset className="rounded-2xl border border-border/80 bg-background/45 p-4 space-y-3">
              <legend className="text-sm font-semibold">
                Donor information{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </legend>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-medium text-foreground/85 mb-1.5" htmlFor="hospital-donor-name">
                    Your name
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-3.5 focus-within:border-primary transition-colors">
                    <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      id="hospital-donor-name"
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Your name"
                      data-testid="input-hospital-donor-name"
                      className="w-full bg-transparent py-2.5 outline-none"
                    />
                  </div>
                  <p className="text-xs leading-snug text-muted-foreground mt-1.5">
                    Lets the hospital thank you by name
                  </p>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-foreground/85 mb-1.5" htmlFor="hospital-donor-phone">
                    Your phone
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border-2 border-input bg-card px-3.5 focus-within:border-primary transition-colors">
                    <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                      id="hospital-donor-phone"
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(formatPhoneInput(e.target.value))}
                      placeholder="(555) 000-0000"
                      inputMode="tel"
                      data-testid="input-hospital-donor-phone"
                      className="w-full bg-transparent py-2.5 outline-none tabular-nums"
                    />
                  </div>
                  <p className="text-xs leading-snug text-muted-foreground mt-1.5">
                    The hospital will send a thank-you message to your phone
                  </p>
                </div>
              </div>
            </fieldset>
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <p className="text-sm font-semibold mb-2">How many meals?</p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setMeals((m) => Math.max(1, m - 1))} data-testid="button-meals-minus" className="h-12 w-12 rounded-full border-2 border-border grid place-items-center hover:border-primary active:scale-90 transition">
            <Minus className="h-4 w-4" />
          </button>
          <input type="number" min={1} max={100} value={meals} onChange={(e) => setMeals(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
            data-testid="input-meals" className="w-20 text-center font-serif text-5xl bg-transparent outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
          <button type="button" onClick={() => setMeals((m) => Math.min(100, m + 1))} data-testid="button-meals-plus" className="h-12 w-12 rounded-full border-2 border-border grid place-items-center hover:border-primary active:scale-90 transition">
            <Plus className="h-4 w-4" />
          </button>
          <span className="text-muted-foreground text-sm">× ${PRICE} a meal</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {[
            { n: 1, label: "1 meal" },
            { n: 3, label: "3 meals · A day" },
            { n: 7, label: "7 meals · A week" },
            { n: 14, label: "14 meals · 2 weeks" },
          ].map(({ n, label }) => (
            <button
              type="button"
              key={n}
              onClick={() => setMeals(n)}
              data-testid={`button-preset-${n}`}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs sm:text-sm border transition",
                meals === n
                  ? "bg-secondary text-secondary-foreground border-secondary"
                  : "border-border hover:border-secondary/50",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mode === "send_to_caregiver" && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <label
              className={cn(
                "flex gap-4 items-start rounded-2xl p-4 cursor-pointer border-2 transition-all focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:border-primary",
                noOne ? "bg-accent/45 border-accent" : "border-dashed border-border",
              )}
              data-testid="label-no-one"
            >
              <input
                type="checkbox"
                checked={noOne}
                onChange={(e) => setNoOne(e.target.checked)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setNoOne((prev) => !prev);
                  }
                }}
                className="sr-only"
                data-testid="checkbox-no-one"
              />
              <span className={cn("mt-0.5 h-6 w-6 shrink-0 rounded-md border-2 grid place-items-center transition", noOne ? "bg-secondary border-secondary text-secondary-foreground" : "border-input")}>
                {noOne && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
              <span>
                <span className="font-semibold block">Add a meal for a caregiver who has no one</span>
                <span className="text-sm text-muted-foreground">+${PRICE}. Goes directly to the hospital pool for a nurse to share.</span>
              </span>
            </label>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {err && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-destructive text-sm font-medium" data-testid="text-error">{err}</motion.p>
        )}
      </AnimatePresence>

      <div className="space-y-2.5">
        {effectiveNoOne && (
          <p className="text-xs text-center text-muted-foreground tabular-nums">
            {meals} caregiver {meals === 1 ? "meal" : "meals"} + 1 hospital meal · ${total}.00 total
          </p>
        )}
        <button type="submit" disabled={create.isPending} data-testid="button-pay"
          className="w-full rounded-2xl bg-primary text-primary-foreground py-5 px-6 flex items-center justify-between font-semibold text-lg shadow-[0_10px_30px_-10px_hsl(12_78%_45%/.6)] hover:-translate-y-0.5 active:translate-y-0 transition disabled:opacity-70">
          <span className="inline-flex items-center gap-2">
            {create.isPending ? <RotateCw className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
            {create.isPending ? "Processing..." : "Pay"}
          </span>
          <motion.span key={total} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-serif text-2xl tabular-nums" data-testid="text-total">${total}.00</motion.span>
        </button>
        <p className="text-xs text-center text-muted-foreground">Simulated payment. No card is charged.</p>
      </div>
    </motion.form>
  );
}

function Impact() {
  const { data, isLoading, isError, refetch } = useGetDonationSummary({ query: { queryKey: getGetDonationSummaryQueryKey() } });
  if (isError) return <ErrorRow onRetry={refetch} what="community totals" />;
  const items = data ? [
    ["Meals funded", data.totalMealsFunded, "total"],
    ["To caregivers", data.caregiverMealsFunded, "caregiver"],
    ["Hospital pool", data.hospitalPoolMeals + data.noOneCaregiverMeals, "pool"],
    ["Donations", data.totalDonations, "donations"],
    ["Meals ready to use", data.activeVouchersCount, "active"],
  ] as const : [];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-secondary-foreground/15 rounded-2xl overflow-hidden">
      {isLoading
        ? Array.from({ length: 5 }).map((_, i) => <div key={i} className={cn("bg-secondary p-5", i === 0 && "col-span-2")}><Skeleton className="h-9 w-16 bg-secondary-foreground/15" /><Skeleton className="h-3 w-20 mt-2 bg-secondary-foreground/10" /></div>)
        : items.map(([label, n, id], i) => (
            <div key={id} className={cn("bg-secondary p-5 rise", i === 0 && "bg-primary col-span-2")} style={{ animationDelay: `${i * 60}ms` }}>
              <p className="font-serif text-4xl" data-testid={`stat-${id}`}>{n.toLocaleString()}</p>
              <p className="text-sm opacity-75 mt-1">{label}</p>
            </div>
          ))}
    </div>
  );
}

function ErrorRow({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-current/30 p-6 text-center">
      <p className="mb-3 opacity-80">We couldn't load the {what} just now.</p>
      <button onClick={onRetry} data-testid="button-retry" className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold"><RotateCw className="h-4 w-4" /> Try again</button>
    </div>
  );
}

function Recent() {
  const { data, isLoading, isError, refetch } = useListDonations({ query: { queryKey: getListDonationsQueryKey() } });
  if (isError) return <ErrorRow onRetry={refetch} what="recent gifts" />;
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl bg-muted" />)}</div>;
  if (!data?.length)
    return (
      <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center">
        <p className="font-serif text-2xl italic">The corridor is quiet.</p>
        <p className="text-muted-foreground mt-1">Be the first to leave a meal tonight.</p>
      </div>
    );
  return (
    <ol className="space-y-3">
      {data.slice(0, 5).map((d, i) => (
        <li key={d.id} className="rise rounded-2xl bg-card border border-card-border p-4 flex flex-wrap items-center gap-x-5 gap-y-2" style={{ animationDelay: `${i * 50}ms` }} data-testid={`row-donation-${d.id}`}>
          <div className="flex-1 min-w-[180px]">
            <p className="font-semibold">
              {d.totalMeals} {d.totalMeals === 1 ? "meal" : "meals"}{" "}
              <span className="font-normal text-muted-foreground">{d.mode === "send_to_caregiver" ? "sent to a caregiver" : "left with the hospital"}</span>
            </p>
            <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(d.createdAt), { addSuffix: true })}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(() => {
              const poolCount = d.vouchers
                .filter((v) => v.recipientType === "hospital_pool" || v.recipientType === "no_one_pool")
                .reduce((sum, v) => sum + v.mealsCount, 0);
              if (poolCount === 0) return null;
              return (
                <span className="text-xs font-medium rounded-md px-2.5 py-1 bg-accent/60 text-accent-foreground">
                  +{poolCount} to hospital pool
                </span>
              );
            })()}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function DonorPage() {
  const [done, setDone] = useState<Donation | null>(null);
  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-20 grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-start">
        <section className="rise lg:sticky lg:top-10">
          <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs mb-4">For the ones sitting bedside</p>
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight">
            They haven't left the room <span className="italic text-primary">all day.</span>
          </h1>
          <p className="mt-6 text-lg max-w-md text-muted-foreground">
            Buy a warm meal for someone keeping watch over a person they love. Send it straight to their phone, or leave it with the hospital for whoever needs it.
          </p>
          <blockquote className="mt-10 border-l-4 border-accent pl-5 font-serif italic text-xl max-w-md">
            "I didn't know who sent it. I just remember it was still warm."
            <footer className="not-italic font-sans text-sm text-muted-foreground mt-2">Marisol, four nights in pediatric ICU</footer>
          </blockquote>
        </section>

        <section className="rise rounded-[28px] bg-card border border-card-border p-6 sm:p-9 shadow-[0_30px_80px_-40px_hsl(340_35%_16%/.45)]" style={{ animationDelay: "120ms" }}>
          <AnimatePresence mode="wait">
            {done ? <Success d={done} onAgain={() => setDone(null)} /> : <DonateForm onDone={setDone} />}
          </AnimatePresence>
        </section>
      </main>

      <section className="bg-secondary text-secondary-foreground">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-[1fr_2fr] gap-10 items-end">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs text-accent mb-3">Tonight, so far</p>
            <h2 className="font-serif text-4xl leading-tight">Every number here is a tray set down beside a chair.</h2>
          </div>
          <Impact />
        </div>
      </section>

      {!done && (
        <section className="max-w-4xl mx-auto px-5 sm:px-8 py-16">
          <h2 className="font-serif text-3xl mb-1">Recent gifts</h2>
          <p className="text-muted-foreground mb-6">Recent meal gifts from the community. Meal codes stay private for caregivers and nurses.</p>
          <Recent />
        </section>
      )}
    </div>
  );
}
