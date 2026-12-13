import { Link } from "wouter";
import { ArrowLeft, HeartHandshake, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminSubnav({ active }: { active: "nurse" | "cafeteria" }) {
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-card-border bg-card/80 px-4 py-2.5 shadow-xs">
        <Link
          href="/admin"
          data-testid="link-back-to-admin"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Admin
        </Link>

        <div className="inline-flex items-center gap-1 rounded-full bg-muted/60 p-1">
          <Link
            href="/nurse"
            data-testid="subnav-nurse-screen"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition",
              active === "nurse"
                ? "bg-secondary text-secondary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            Nurse screen
          </Link>
          <Link
            href="/cafeteria"
            data-testid="subnav-cafeteria-screen"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition",
              active === "cafeteria"
                ? "bg-secondary text-secondary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Utensils className="h-3.5 w-3.5" />
            Cafeteria screen
          </Link>
        </div>
      </div>
    </div>
  );
}
