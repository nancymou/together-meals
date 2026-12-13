import { useMemo, useState } from "react";
import { useParams } from "wouter";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mic,
  Plus,
  Video,
} from "lucide-react";
import {
  getListCaregiverMealsQueryKey,
  useListCaregiverMeals,
} from "@workspace/api-client-react";
import type { CaregiverMealPass } from "@workspace/api-client-react";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type CaregiverTextGroup = {
  key: string;
  caregiverPhone: string | null;
  message: string | null;
  createdAt: string;
  vouchers: CaregiverMealPass[];
};

const SAMPLE_GROUP: CaregiverTextGroup = {
  key: "sample",
  caregiverPhone: "(555) 234-8910",
  message:
    "Someone who cares about you sent you 1 hospital meal ❤️.\nThank you for being there. Caring is hard work, so please take a moment for yourself too.",
  createdAt: new Date().toISOString(),
  vouchers: [
    {
      id: -1,
      code: "FTN-8K4P2",
      mealsCount: 1,
      remainingMeals: 1,
      status: "active",
      caregiverPhone: "(555) 234-8910",
      message:
        "Someone who cares about you sent you 1 hospital meal ❤️.\nThank you for being there. Caring is hard work, so please take a moment for yourself too.",
      createdAt: new Date().toISOString(),
    },
  ],
};

function groupCaregiverPasses(passes: CaregiverMealPass[]): CaregiverTextGroup[] {
  const groups: CaregiverTextGroup[] = [];
  const byKey = new Map<string, CaregiverTextGroup>();

  for (const pass of passes) {
    const bucket = Math.floor(new Date(pass.createdAt).getTime() / 2000);
    const key = `${pass.caregiverPhone ?? ""}|${pass.message ?? ""}|${bucket}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.vouchers.push(pass);
    } else {
      const created: CaregiverTextGroup = {
        key,
        caregiverPhone: pass.caregiverPhone ?? null,
        message: pass.message ?? null,
        createdAt: pass.createdAt,
        vouchers: [pass],
      };
      byKey.set(key, created);
      groups.push(created);
    }
  }

  for (const g of groups) {
    g.vouchers.sort((a, b) => a.id - b.id);
  }

  return groups;
}

function IosSignalIcon() {
  return (
    <svg
      width="17"
      height="11"
      viewBox="0 0 17 11"
      fill="none"
      aria-hidden="true"
    >
      <rect x="0" y="7" width="3" height="4" rx="0.8" fill="currentColor" />
      <rect x="4.5" y="5" width="3" height="6" rx="0.8" fill="currentColor" />
      <rect x="9" y="2.5" width="3" height="8.5" rx="0.8" fill="currentColor" />
      <rect x="13.5" y="0" width="3" height="11" rx="0.8" fill="currentColor" />
    </svg>
  );
}

function IosWifiIcon() {
  return (
    <svg
      width="15"
      height="11"
      viewBox="0 0 16 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 9.6C8.72 9.6 9.3 10.18 9.3 10.9C9.3 11.62 8.72 12 8 12C7.28 12 6.7 11.62 6.7 10.9C6.7 10.18 7.28 9.6 8 9.6Z"
        fill="currentColor"
      />
      <path
        d="M4.9 7.6C5.75 6.8 6.82 6.35 8 6.35C9.18 6.35 10.25 6.8 11.1 7.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M2.6 5.2C4.05 3.85 5.93 3.1 8 3.1C10.07 3.1 11.95 3.85 13.4 5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M0.8 3C2.75 1.15 5.25 0.2 8 0.2C10.75 0.2 13.25 1.15 15.2 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IosBatteryIcon() {
  return (
    <svg
      width="25"
      height="12"
      viewBox="0 0 25 12"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="21"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeOpacity="0.45"
      />
      <rect x="2" y="2" width="18" height="8" rx="1.6" fill="currentColor" />
      <path
        d="M23 4.2V7.8C23.8 7.5 24.3 6.8 24.3 6C24.3 5.2 23.8 4.5 23 4.2Z"
        fill="currentColor"
        fillOpacity="0.45"
      />
    </svg>
  );
}

function IPhoneMessagesMockup({
  group,
  isSample,
}: {
  group: CaregiverTextGroup;
  isSample: boolean;
}) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const totalMeals = group.vouchers.reduce((sum, v) => sum + v.mealsCount, 0);
  const remainingMeals = group.vouchers.reduce(
    (sum, v) => sum + v.remainingMeals,
    0,
  );
  const allRedeemed = remainingMeals <= 0;
  const mealsText =
    totalMeals === 1 ? "a warm meal" : `${totalMeals} warm meals`;

  const timeLabel = (() => {
    try {
      return `Today ${format(new Date(group.createdAt), "h:mm a")}`;
    } catch {
      return "Today 9:41 AM";
    }
  })();

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* ignore */
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1600);
  };

  return (
    <div className="relative mx-auto w-full max-w-[366px] select-none">
      {/* Hardware side buttons */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -left-[3px] top-[106px] h-7 w-[3px] rounded-l-sm bg-[#2c2c2e]"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -left-[3px] top-[154px] h-12 w-[3px] rounded-l-sm bg-[#2c2c2e]"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -left-[3px] top-[214px] h-12 w-[3px] rounded-l-sm bg-[#2c2c2e]"
      />
      <div
        aria-hidden="true"
        className="hidden sm:block absolute -right-[3px] top-[174px] h-16 w-[3px] rounded-r-sm bg-[#2c2c2e]"
      />

      {/* iPhone outer chassis */}
      <div
        className="rounded-[54px] bg-gradient-to-b from-[#3a3a3d] via-[#1c1c1e] to-[#2c2c2f] p-[3px] shadow-[0_38px_80px_-24px_rgba(15,12,16,0.55)]"
        data-testid="phone-sms-preview"
      >
        <div className="rounded-[51px] bg-[#09090b] p-[11px]">
          {/* iPhone screen */}
          <div
            className="rounded-[41px] bg-white text-[#000000] overflow-hidden flex flex-col min-h-[670px]"
            style={{
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", sans-serif',
            }}
          >
            {/* iOS Status bar + Dynamic Island */}
            <div className="bg-[#f6f6f7]/95 backdrop-blur-md px-6 pt-3 pb-1.5 flex items-center justify-between text-[13px] font-semibold tracking-tight text-black">
              <span className="w-14 pl-1">9:41</span>
              <div className="h-[26px] w-[102px] rounded-full bg-black flex items-center justify-end pr-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#151522] ring-1 ring-white/10" />
              </div>
              <div className="w-16 flex items-center justify-end gap-1.5 text-black">
                <IosSignalIcon />
                <IosWifiIcon />
                <IosBatteryIcon />
              </div>
            </div>

            {/* iOS Messages Nav Header */}
            <div className="bg-[#f6f6f7]/95 backdrop-blur-md px-3 pt-1 pb-2.5 border-b border-[#d9d9de] flex items-center justify-between">
              <div className="flex items-center text-[#007aff] min-w-[54px]">
                <ChevronLeft className="h-6 w-6 -ml-1" strokeWidth={2.3} />
                <span className="rounded-full bg-[#007aff] text-white text-[11px] font-semibold px-1.5 py-[1px] leading-tight">
                  1
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="h-10 w-10 rounded-full bg-gradient-to-b from-[#d95f43] to-[#b5442c] text-white grid place-items-center text-[15px] font-semibold shadow-xs">
                  TM
                </div>
                <div className="flex items-center gap-0.5 mt-1">
                  <span className="text-[12px] font-medium text-black leading-none">
                    Together Meals
                  </span>
                  <ChevronRight className="h-3 w-3 text-[#8e8e93]" />
                </div>
                <span className="text-[10px] text-[#8e8e93] mt-0.5">
                  {group.caregiverPhone || "Caregiver phone"}
                </span>
              </div>

              <div className="min-w-[54px] flex justify-end pr-1.5 text-[#007aff]">
                <Video className="h-5 w-5" strokeWidth={1.8} />
              </div>
            </div>

            {/* Messages conversation body */}
            <div className="flex-1 bg-white px-4 pt-5 pb-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="text-center leading-tight">
                  <p className="text-[11px] font-medium text-[#8e8e93]">
                    Text Message · SMS
                  </p>
                  <p className="text-[11px] text-[#8e8e93] mt-0.5">
                    {timeLabel}
                  </p>
                </div>

                {/* Incoming gray iOS SMS bubble with bottom-left tail */}
                <motion.div
                  key={group.key}
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.22 }}
                  className="relative max-w-[90%] pl-1"
                  data-testid="sms-message-bubble"
                >
                  <div className="relative rounded-[18px] bg-[#e9e9eb] text-[#000000] px-3.5 py-2.5 text-[15px] leading-[1.38] space-y-2.5">
                    <p
                      data-testid="text-caregiver-message"
                      className="whitespace-pre-line"
                    >
                      {group.message ||
                        `Someone who cares about you sent you ${mealsText} ❤️.\nThank you for being there. Caring is hard work, so please take a moment for yourself too.`}
                    </p>

                    <p className="font-medium">
                      {group.vouchers.length > 1
                        ? "Your meal codes:"
                        : "Your meal code:"}
                    </p>

                    <div className="space-y-1.5 pt-0.5">
                      {group.vouchers.map((v, idx) => {
                        const isRedeemed =
                          v.remainingMeals <= 0 || v.status === "redeemed";
                        const isCopied = copiedCode === v.code;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => copyCode(v.code)}
                            data-testid={`button-copy-caregiver-code-${v.code}`}
                            className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/95 hover:bg-white px-3 py-1.5 border border-black/5 shadow-2xs transition active:scale-[0.98]"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {group.vouchers.length > 1 && (
                                <span className="text-[11px] font-semibold text-[#8e8e93] shrink-0">
                                  Meal {idx + 1}
                                </span>
                              )}
                              <span
                                className={cn(
                                  "font-mono text-[16px] font-bold tracking-[0.06em] text-[#007aff] underline decoration-[#007aff]/40 underline-offset-2",
                                  isRedeemed && "line-through opacity-50",
                                )}
                                data-testid={`text-caregiver-pass-code-${v.code}`}
                              >
                                {v.code}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#636366] shrink-0">
                              {isRedeemed ? (
                                <span className="text-[#8e8e93]">Used</span>
                              ) : isCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-[#34c759]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Classic iOS incoming bubble tail */}
                    <svg
                      width="14"
                      height="16"
                      viewBox="0 0 14 16"
                      fill="none"
                      aria-hidden="true"
                      className="absolute -left-[5px] bottom-0 text-[#e9e9eb]"
                    >
                      <path
                        d="M14 16C9.5 16 5.8 14.4 0 15.6C3.5 13 5.2 9.2 5.4 4.2L14 10V16Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>

                  {/* Subtle status caption below bubble */}
                  <div className="mt-1.5 pl-1 flex items-center gap-2 text-[11px] text-[#8e8e93]">
                    <span
                      data-testid="badge-caregiver-pass-status"
                      className={cn(
                        "font-medium",
                        allRedeemed ? "text-[#8e8e93]" : "text-[#34c759]",
                      )}
                    >
                      {allRedeemed
                        ? "All meals redeemed"
                        : `${remainingMeals} of ${totalMeals} ${totalMeals === 1 ? "meal" : "meals"} ready`}
                    </span>
                    {isSample && <span>· Sample preview</span>}
                  </div>
                </motion.div>
              </div>

              {/* iOS Messages bottom composer bar */}
              <div className="pt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-[#e9e9eb] text-[#8e8e93] grid place-items-center shrink-0">
                    <Plus className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <div className="flex-1 rounded-full border border-[#c7c7cc] bg-white px-3.5 py-1.5 flex items-center justify-between text-[14px] text-[#aeaeb2]">
                    <span>Text Message · SMS</span>
                    <Mic className="h-4 w-4 text-[#8e8e93]" />
                  </div>
                </div>

                {/* iPhone Home Indicator */}
                <div className="mx-auto h-[5px] w-[124px] rounded-full bg-black/85" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CaregiverPage() {
  const params = useParams<{ code?: string }>();
  const routeCode = params.code?.trim().toUpperCase() || "";

  const searchParams = routeCode ? { code: routeCode } : {};
  const mealsQuery = useListCaregiverMeals(searchParams, {
    query: {
      queryKey: getListCaregiverMealsQueryKey(searchParams),
      refetchInterval: 2000,
      refetchIntervalInBackground: true,
      refetchOnWindowFocus: true,
    },
  });

  const groups = useMemo(
    () => groupCaregiverPasses(mealsQuery.data ?? []),
    [mealsQuery.data],
  );

  const activeGroup = groups[0] ?? null;
  const isSample = !mealsQuery.isLoading && !activeGroup;
  const displayGroup = activeGroup ?? SAMPLE_GROUP;

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader showDemoNav />

      <main className="max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-20 space-y-7">
        <div className="text-center space-y-2">
          <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs">
            Caregiver iPhone preview
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[0.98] tracking-tight">
            What the caregiver{" "}
            <span className="italic text-primary">receives.</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
            {isSample
              ? "Showing a sample iPhone text. Send a meal to a caregiver on the Donor page to preview your live message here."
              : "Exact iPhone text message view with the donor's note and individual cafeteria meal codes."}
          </p>
        </div>

        {mealsQuery.isLoading ? (
          <div className="mx-auto w-full max-w-[366px]">
            <Skeleton className="h-[690px] w-full rounded-[54px]" />
          </div>
        ) : (
          <IPhoneMessagesMockup group={displayGroup} isSample={isSample} />
        )}
      </main>
    </div>
  );
}
