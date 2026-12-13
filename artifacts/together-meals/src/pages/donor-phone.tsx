import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  Plus,
  Video,
} from "lucide-react";
import {
  getListDonationsQueryKey,
  useListDonations,
} from "@workspace/api-client-react";
import type { Donation } from "@workspace/api-client-react";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const SAMPLE_DONATION: Donation = {
  id: 0,
  mode: "hospital_pool",
  caregiverName: null,
  caregiverPhone: null,
  donorName: "Nancy",
  donorPhone: "(555) 204-7731",
  hospitalId: 1,
  hospitalName: "Windsor Regional Hospital",
  message: null,
  mealsCount: 3,
  addNoOneMeal: false,
  totalMeals: 3,
  pricePerMealCents: 800,
  totalAmountCents: 2400,
  paymentStatus: "paid",
  vouchers: [],
  createdAt: new Date().toISOString(),
};

function IosSignalIcon() {
  return (
    <svg width="17" height="11" viewBox="0 0 17 11" fill="none" aria-hidden="true">
      <rect x="0" y="7" width="3" height="4" rx="0.8" fill="currentColor" />
      <rect x="4.5" y="5" width="3" height="6" rx="0.8" fill="currentColor" />
      <rect x="9" y="2.5" width="3" height="8.5" rx="0.8" fill="currentColor" />
      <rect x="13.5" y="0" width="3" height="11" rx="0.8" fill="currentColor" />
    </svg>
  );
}

function IosWifiIcon() {
  return (
    <svg width="15" height="11" viewBox="0 0 16 12" fill="none" aria-hidden="true">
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
    <svg width="25" height="12" viewBox="0 0 25 12" fill="none" aria-hidden="true">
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

function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^(of|the|at|and|&)$/i.test(w));
  if (words.length === 0) return "TM";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function buildDonorThankYouText(donation: Donation) {
  const donorName = donation.donorName?.trim() || "";
  const caregiverName = donation.caregiverName?.trim() || "";
  const caregiverPhone = donation.caregiverPhone?.trim() || "";
  const hospitalName = donation.hospitalName?.trim() || "the hospital";
  const totalMeals = donation.totalMeals;
  const voucherLabel =
    totalMeals === 1 ? "1 meal voucher code" : `${totalMeals} meal voucher codes`;
  const amountDollars = `$${(donation.totalAmountCents / 100).toFixed(2)}`;

  const greeting = donorName
    ? `Thank you, ${donorName}! ❤️`
    : "Thank you for your generous gift! ❤️";

  const recipient = caregiverName || caregiverPhone || "your caregiver";

  let body: string;
  let closing: string;

  if (donation.mode === "hospital_pool") {
    body = `On behalf of everyone at ${hospitalName}, thank you for donating ${voucherLabel} (${amountDollars}) to our caregiver meal pool. Our nurses will share ${totalMeals === 1 ? "this warm meal" : "these warm meals"} with families sitting bedside who need support most.`;
    closing = `With gratitude,\nThe Care Team at ${hospitalName}`;
  } else if (donation.addNoOneMeal) {
    const directLabel =
      donation.mealsCount === 1 ? "1 meal" : `${donation.mealsCount} meals`;
    body = `Your donation of ${voucherLabel} (${amountDollars}) is confirmed — ${directLabel} sent to ${recipient} plus 1 meal added to the hospital pool for a caregiver who has no one.`;
    closing = donorName
      ? `Because of your kindness, ${donorName}, someone sitting bedside can take a quiet moment for a warm meal.`
      : "Because of your kindness, someone sitting bedside can take a quiet moment for a warm meal.";
  } else {
    body = `Your donation of ${voucherLabel} (${amountDollars}) has been sent to ${recipient}.`;
    closing = donorName
      ? `Because of your kindness, ${donorName}, someone sitting bedside can take a quiet moment for a warm meal.`
      : "Because of your kindness, someone sitting bedside can take a quiet moment for a warm meal.";
  }

  return { greeting, body, closing, amountDollars, voucherLabel };
}

function DonorIPhoneMockup({
  donation,
  isSample,
}: {
  donation: Donation;
  isSample: boolean;
}) {
  const hasDonorPhone = Boolean(donation.donorPhone?.trim());
  const { greeting, body, closing, amountDollars } =
    buildDonorThankYouText(donation);

  const timeLabel = (() => {
    try {
      return `Today ${format(new Date(donation.createdAt), "h:mm a")}`;
    } catch {
      return "Today 9:41 AM";
    }
  })();

  const isHospitalGift = donation.mode === "hospital_pool";
  const senderName =
    isHospitalGift && donation.hospitalName?.trim()
      ? donation.hospitalName.trim()
      : "Together Meals";
  const senderInitials = isHospitalGift ? getInitials(senderName) : "TM";

  const recipientSummary = isHospitalGift
    ? donation.hospitalName?.trim() || "Hospital meal pool"
    : donation.caregiverName?.trim() ||
      donation.caregiverPhone?.trim() ||
      "Caregiver";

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
        data-testid="donor-phone-sms-preview"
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
                {hasDonorPhone && (
                  <span className="rounded-full bg-[#007aff] text-white text-[11px] font-semibold px-1.5 py-[1px] leading-tight">
                    1
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center max-w-[210px]">
                <div
                  className={cn(
                    "h-10 w-10 rounded-full text-white grid place-items-center text-[15px] font-semibold shadow-xs",
                    isHospitalGift
                      ? "bg-gradient-to-b from-[#4a2033] to-[#2e1220]"
                      : "bg-gradient-to-b from-[#d95f43] to-[#b5442c]",
                  )}
                >
                  {senderInitials}
                </div>
                <div className="flex items-center gap-0.5 mt-1 max-w-full">
                  <span
                    className="text-[12px] font-medium text-black leading-none truncate"
                    data-testid="text-donor-sms-sender"
                  >
                    {senderName}
                  </span>
                  <ChevronRight className="h-3 w-3 text-[#8e8e93] shrink-0" />
                </div>
                <span className="text-[10px] text-[#8e8e93] mt-0.5">
                  {donation.donorPhone?.trim() || "No phone number"}
                </span>
              </div>

              <div className="min-w-[54px] flex justify-end pr-1.5 text-[#007aff]">
                <Video className="h-5 w-5" strokeWidth={1.8} />
              </div>
            </div>

            {/* Messages conversation body */}
            <div className="flex-1 bg-white px-4 pt-5 pb-4 flex flex-col justify-between">
              {!hasDonorPhone ? (
                <div
                  className="flex-1 flex flex-col items-center justify-center text-center px-6 space-y-2"
                  data-testid="donor-sms-no-phone"
                >
                  <p className="text-[14px] font-semibold text-[#1c1c1e]">
                    No text message sent
                  </p>
                  <p className="text-[12px] leading-[1.45] text-[#8e8e93]">
                    The donor did not enter a phone number for Gift #{donation.id}, so no SMS thank-you receipt was sent.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-center leading-tight">
                    <p className="text-[11px] font-medium text-[#8e8e93]">
                      Text Message · SMS
                    </p>
                    <p className="text-[11px] text-[#8e8e93] mt-0.5">
                      {timeLabel}
                    </p>
                  </div>

                  {/* Incoming gray iOS SMS bubble */}
                  <motion.div
                    key={donation.id}
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.22 }}
                    className="relative max-w-[92%] pl-1"
                    data-testid="donor-sms-message-bubble"
                  >
                    <div className="relative rounded-[18px] bg-[#e9e9eb] text-[#000000] px-3.5 py-3 text-[15px] leading-[1.4] space-y-2.5">
                      <p
                        className="font-semibold"
                        data-testid="text-donor-thankyou-greeting"
                      >
                        {greeting}
                      </p>

                      <p data-testid="text-donor-thankyou-body">{body}</p>

                      {/* Clean donation receipt card inside the SMS bubble */}
                      <div className="rounded-xl bg-white/95 border border-black/5 px-3 py-2.5 space-y-1.5 text-[13px] shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#636366]">Meal vouchers donated</span>
                          <span
                            className="font-semibold text-black"
                            data-testid="text-donor-receipt-count"
                          >
                            {donation.totalMeals}{" "}
                            {donation.totalMeals === 1 ? "meal" : "meals"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#636366]">Total gift</span>
                          <span className="font-semibold text-black">
                            {amountDollars}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3 pt-1 border-t border-black/5">
                          <span className="text-[#636366] shrink-0">
                            {isHospitalGift ? "Hospital" : "Sent to"}
                          </span>
                          <span className="font-medium text-black text-right">
                            {recipientSummary}
                          </span>
                        </div>
                      </div>

                      <p className="text-[14px] text-[#1c1c1e] whitespace-pre-line">
                        {closing}
                      </p>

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

                    {/* Subtle receipt caption below bubble */}
                    <div className="mt-1.5 pl-1 flex items-center gap-2 text-[11px] text-[#8e8e93]">
                      <span className="font-medium text-[#34c759]">
                        {isSample ? "Sample receipt" : `Gift #${donation.id} · Delivered`}
                      </span>
                      {donation.donorName?.trim() && (
                        <span>· Personalized for {donation.donorName.trim()}</span>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}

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

export default function DonorPhonePage() {
  const donationsQuery = useListDonations({
    query: {
      queryKey: getListDonationsQueryKey(),
      refetchInterval: 2000,
      refetchIntervalInBackground: true,
      refetchOnWindowFocus: true,
    },
  });

  const latestDonation = donationsQuery.data?.[0] ?? null;
  const isSample = !donationsQuery.isLoading && !latestDonation;
  const displayDonation = latestDonation ?? SAMPLE_DONATION;

  return (
    <div className="min-h-[100dvh] lamp">
      <SiteHeader showDemoNav />

      <main className="max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-20 space-y-7">
        <div className="text-center space-y-2">
          <p className="text-primary font-semibold uppercase tracking-[0.2em] text-xs">
            Donor iPhone preview
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[0.98] tracking-tight">
            What the donor{" "}
            <span className="italic text-primary">receives.</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
            {isSample
              ? "Showing a sample iPhone thank-you text. Make a donation on the Donor page to preview your live thank-you receipt here."
              : "Exact iPhone text message view with how many meal voucher codes were donated and a personalized thank-you note."}
          </p>
        </div>

        {donationsQuery.isLoading ? (
          <div className="mx-auto w-full max-w-[366px]">
            <Skeleton className="h-[690px] w-full rounded-[54px]" />
          </div>
        ) : (
          <DonorIPhoneMockup donation={displayDonation} isSample={isSample} />
        )}
      </main>
    </div>
  );
}
