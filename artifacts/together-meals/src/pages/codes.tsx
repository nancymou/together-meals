import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HandHeart,
  Loader2,
  RefreshCw,
  Ticket,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  getGetDonationSummaryQueryKey,
  getGetNursePoolQueryKey,
  getListCafeteriaRedemptionsQueryKey,
  getListCaregiverMealsQueryKey,
  getListDonationsQueryKey,
  getListNurseDistributionsQueryKey,
  getListVoucherLedgerQueryKey,
  useDeleteVoucher,
  useListVoucherLedger,
} from "@workspace/api-client-react";
import type { VoucherLedgerItem } from "@workspace/api-client-react";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatNurseReason } from "@/lib/utils";

type FilterKey = "all" | "caregiver" | "hospital_pool" | "nurse_issued" | "redeemed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All codes" },
  { key: "caregiver", label: "To caregiver" },
  { key: "hospital_pool", label: "Hospital pool" },
  { key: "nurse_issued", label: "Issued by nurse" },
  { key: "redeemed", label: "Redeemed" },
];

function CopyCodePill({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* ignore */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy code"
      data-testid={`button-copy-ledger-${code}`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/80 px-2.5 py-1 font-mono text-sm font-bold tracking-wider hover:border-primary hover:text-primary transition"
    >
      <span>{code}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
      )}
    </button>
  );
}

function isPoolVoucher(item: VoucherLedgerItem) {
  return (
    item.recipientType === "hospital_pool" ||
    item.recipientType === "no_one_pool"
  );
}

export default function CodesPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const { data, isLoading, isFetching, isError, refetch } =
    useListVoucherLedger({
      query: {
        queryKey: getListVoucherLedgerQueryKey(),
        refetchInterval: 4000,
        refetchOnWindowFocus: true,
      },
    });
  const deleteVoucherMutation = useDeleteVoucher();

  const handleDelete = (id: number) => {
    deleteVoucherMutation.mutate(
      { id },
      {
        onSuccess: () => {
          setConfirmDeleteId(null);
          qc.invalidateQueries({ queryKey: getListVoucherLedgerQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDonationSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getListDonationsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetNursePoolQueryKey() });
          qc.invalidateQueries({ queryKey: getListNurseDistributionsQueryKey() });
          qc.invalidateQueries({
            queryKey: getListCafeteriaRedemptionsQueryKey(),
          });
          qc.invalidateQueries({ queryKey: getListCaregiverMealsQueryKey() });
        },
      },
    );
  };

  const rows = data ?? [];

  const totalCodes = rows.length;
  const caregiverCount = rows.filter(
    (r) => r.recipientType === "caregiver",
  ).length;
  const poolRows = rows.filter(isPoolVoucher);
  const poolWaiting = poolRows.filter(
    (r) => !r.nurseIssuedCode && r.remainingMeals > 0,
  ).length;
  const nurseIssuedCount = poolRows.filter((r) => !!r.nurseIssuedCode).length;
  const redeemedCount = rows.filter((r) => r.status === "redeemed").length;

  const filtered = rows.filter((row) => {
    if (filter === "caregiver") return row.recipientType === "caregiver";
    if (filter === "hospital_pool") return isPoolVoucher(row);
    if (filter === "nurse_issued") return !!row.nurseIssuedCode;
    if (filter === "redeemed")
      return row.status === "redeemed" || row.status === "partially_redeemed";
    return true;
  });

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-20 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs">
              Testing codes data
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl leading-[0.98] tracking-tight">
              Testing codes{" "}
              <span className="italic text-primary">data.</span>
            </h1>
            <p className="text-muted-foreground text-base">
              Inspect every FTN-XXXXX code created by a donor — whether sent
              directly to a caregiver or placed in the hospital pool — verify
              that nurses hand out the exact same code, and delete test vouchers
              anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="button-refresh-ledger"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold hover:border-primary hover:text-primary transition disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-4 w-4", isFetching && "animate-spin")}
            />
            Refresh
          </button>
        </div>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-secondary text-secondary-foreground p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-secondary-foreground/70">
              Total codes created
            </p>
            <p
              className="font-serif text-4xl text-accent mt-1"
              data-testid="stat-ledger-total"
            >
              {totalCodes}
            </p>
          </div>
          <div className="rounded-2xl bg-card border border-card-border p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Direct to caregiver
            </p>
            <p
              className="font-serif text-4xl mt-1"
              data-testid="stat-ledger-caregiver"
            >
              {caregiverCount}
            </p>
          </div>
          <div className="rounded-2xl bg-card border border-card-border p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Hospital pool
            </p>
            <p
              className="font-serif text-4xl mt-1"
              data-testid="stat-ledger-pool"
            >
              {poolRows.length}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {poolWaiting} waiting · {nurseIssuedCount} given by nurse
            </p>
          </div>
          <div className="rounded-2xl bg-card border border-card-border p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Fully redeemed
            </p>
            <p
              className="font-serif text-4xl mt-1"
              data-testid="stat-ledger-redeemed"
            >
              {redeemedCount}
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                data-testid={`filter-${f.key}`}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium border transition",
                  filter === f.key
                    ? "bg-secondary text-secondary-foreground border-secondary"
                    : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-secondary/40",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="rounded-[24px] bg-card border border-card-border overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-destructive font-medium">
                  Could not load the voucher ledger right now.
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold"
                >
                  <RefreshCw className="h-4 w-4" /> Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Ticket className="h-7 w-7 mx-auto text-muted-foreground" />
                <p className="font-serif text-2xl">No codes found.</p>
                <p className="text-sm text-muted-foreground">
                  Create a donation on the Donor page to see codes tracked here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table
                  className="w-full text-left border-collapse"
                  data-testid="table-voucher-ledger"
                >
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      <th className="py-3.5 pl-5 pr-2 font-semibold w-12">#</th>
                      <th className="py-3.5 px-4 font-semibold">Donor code</th>
                      <th className="py-3.5 px-4 font-semibold">Destination</th>
                      <th className="py-3.5 px-4 font-semibold">Meals</th>
                      <th className="py-3.5 px-4 font-semibold">
                        Hospital pool / Nurse
                      </th>
                      <th className="py-3.5 px-4 font-semibold">Cafeteria</th>
                      <th className="py-3.5 px-5 font-semibold text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {filtered.map((item, idx) => {
                      const pool = isPoolVoucher(item);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-muted/20 transition"
                          data-testid={`ledger-row-${item.code}`}
                        >
                          <td className="py-4 pl-5 pr-2 align-top font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                            {idx + 1}
                          </td>
                          <td className="py-4 px-4 align-top">
                            <div className="space-y-1">
                              <CopyCodePill code={item.code} />
                              <p className="text-xs text-muted-foreground">
                                Donation #{item.donationId} ·{" "}
                                {formatDistanceToNow(new Date(item.createdAt), {
                                  addSuffix: true,
                                })}
                              </p>
                            </div>
                          </td>

                          <td className="py-4 px-4 align-top">
                            {pool ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/55 px-3 py-1 text-xs font-semibold text-accent-foreground">
                                <Building2 className="h-3.5 w-3.5" />
                                Hospital pool
                              </span>
                            ) : (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary">
                                  <HandHeart className="h-3.5 w-3.5" />
                                  Caregiver
                                </span>
                                {item.caregiverPhone && (
                                  <p className="font-mono text-xs text-muted-foreground">
                                    {item.caregiverPhone}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <p className="font-semibold">
                              {item.remainingMeals} / {item.mealsCount}{" "}
                              <span className="font-normal text-muted-foreground">
                                left
                              </span>
                            </p>
                          </td>

                          <td className="py-4 px-4 align-top">
                            {!pool ? (
                              <span className="text-xs text-muted-foreground">
                                Sent straight to caregiver
                              </span>
                            ) : item.nurseIssuedCode ? (
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-bold bg-secondary/10 text-secondary px-2 py-0.5 rounded">
                                    {item.nurseIssuedCode}
                                  </span>
                                  {item.codesMatch && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 text-emerald-800 px-2.5 py-0.5 text-xs font-semibold"
                                      data-testid={`badge-match-${item.code}`}
                                    >
                                      <CheckCircle2 className="h-3 w-3" />
                                      Same code
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Reason:{" "}
                                  <span className="font-semibold text-foreground">
                                    {formatNurseReason(item.nurseReason)}
                                  </span>
                                  {item.nurseIssuedAt
                                    ? ` · ${formatDistanceToNow(new Date(item.nurseIssuedAt), { addSuffix: true })}`
                                    : ""}
                                </p>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Clock className="h-3.5 w-3.5" />
                                Waiting in hospital pool
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            {item.status === "redeemed" ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-600/12 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                                  Redeemed
                                </span>
                                {item.lastRedeemedAt && (
                                  <p className="text-xs text-muted-foreground">
                                    {formatDistanceToNow(
                                      new Date(item.lastRedeemedAt),
                                      { addSuffix: true },
                                    )}
                                  </p>
                                )}
                              </div>
                            ) : item.status === "partially_redeemed" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-800 px-2.5 py-1 text-xs font-semibold">
                                {item.redemptionsCount} of {item.mealsCount}{" "}
                                redeemed
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Not redeemed yet
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-5 align-top whitespace-nowrap text-right">
                            {confirmDeleteId === item.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={deleteVoucherMutation.isPending}
                                  onClick={() => handleDelete(item.id)}
                                  data-testid={`button-confirm-delete-${item.code}`}
                                  className="inline-flex items-center gap-1 rounded-full bg-destructive text-destructive-foreground px-3 py-1 text-xs font-semibold hover:opacity-90 transition disabled:opacity-50"
                                >
                                  {deleteVoucherMutation.isPending ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    "Delete"
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={deleteVoucherMutation.isPending}
                                  onClick={() => setConfirmDeleteId(null)}
                                  data-testid={`button-cancel-delete-${item.code}`}
                                  className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                data-testid={`button-delete-voucher-${item.code}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground hover:border-destructive hover:text-destructive transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
