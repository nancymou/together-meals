import { Link, useLocation } from "wouter";
import { APP_VERSION, UPDATE_COUNT } from "@/lib/version";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "1. Donor", id: "donor", matchPrefixes: ["/"] },
  {
    href: "/admin",
    label: "2. Admin",
    id: "admin",
    matchPrefixes: ["/admin", "/nurse", "/cafeteria"],
  },
  {
    href: "/codes",
    label: "3. Testing codes data",
    id: "codes",
    matchPrefixes: ["/codes"],
  },
  {
    href: "/caregiver",
    label: "4. Caregiver",
    id: "caregiver",
    matchPrefixes: ["/caregiver"],
  },
];

const DEMO_NAV_ITEMS = [
  { href: "/", label: "Donor", id: "demo-donor", matchPrefixes: ["/"] },
  { href: "/admin", label: "Admin", id: "demo-admin", matchPrefixes: ["/admin"] },
  {
    href: "/donor-phone",
    label: "Donor preview screen",
    id: "demo-donor-phone",
    matchPrefixes: ["/donor-phone"],
  },
  {
    href: "/caregiver",
    label: "Caregiver preview screen",
    id: "demo-caregiver",
    matchPrefixes: ["/caregiver"],
  },
];

export function SiteHeader({
  hideNav = false,
  showDemoNav = false,
  omitAdminInDemoNav = false,
}: {
  hideNav?: boolean;
  showDemoNav?: boolean;
  omitAdminInDemoNav?: boolean;
}) {
  const [location] = useLocation();
  const isDonorPage = location === "/";
  const renderDemoNav = showDemoNav || (!hideNav && isDonorPage);
  const showNav = !hideNav && !renderDemoNav;
  const demoItems = omitAdminInDemoNav
    ? DEMO_NAV_ITEMS.filter((item) => item.href !== "/admin")
    : DEMO_NAV_ITEMS;

  return (
    <header className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="inline-flex flex-col">
          <Link
            href="/"
            className="font-serif text-xl hover:opacity-80 transition leading-tight"
            data-testid="link-brand"
          >
            <span className="italic">Together,</span> meals for Caregiver
          </Link>
          <span className="text-right text-[11px] uppercase tracking-[0.14em] text-muted-foreground mt-1">
            $8 feeds one person, one meal
          </span>
        </div>
        <span
          className="mt-0.5 shrink-0 whitespace-nowrap rounded-full border border-border bg-card/85 px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground"
          data-testid="badge-version"
        >
          v{APP_VERSION} · #{UPDATE_COUNT}
        </span>
      </div>

      {renderDemoNav && (
        <div className="flex flex-col items-end gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground pr-2">
            Demo purpose
          </span>
          <nav
            aria-label="Demo screens"
            className="flex flex-wrap items-center gap-1 rounded-full bg-card/85 border border-card-border p-1 shadow-xs"
          >
            {demoItems.map((item) => {
              const active = item.matchPrefixes.some((prefix) =>
                prefix === "/"
                  ? location === "/"
                  : location === prefix || location.startsWith(`${prefix}/`),
              );
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={`nav-${item.id}`}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                    active
                      ? "bg-secondary text-secondary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/8",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {showNav && (
        <nav
          aria-label="Site pages"
          className="flex items-center gap-1.5 rounded-full bg-card/85 border border-card-border p-1 shadow-xs"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.matchPrefixes.some((prefix) =>
              prefix === "/"
                ? location === "/"
                : location === prefix || location.startsWith(`${prefix}/`),
            );
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`nav-${item.id}`}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition",
                  active
                    ? "bg-secondary text-secondary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
