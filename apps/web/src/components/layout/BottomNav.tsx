import { cn } from "@/lib/utils";
import { NAV_ITEMS, type NavigationProps } from "./navigation";

/** The sidebar's places on a phone or tablet: a fixed bar under the thumb, below the overlays. */
const BottomNav = ({ activeTab, onSelectTab }: NavigationProps) => (
  <nav
    aria-label="Primary"
    className="pb-safe fixed right-[var(--scroll-lock-strip,0px)] bottom-0 left-0 z-40 bg-card shadow-soft lg:hidden"
  >
    <div className="mx-auto flex max-w-xl">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onSelectTab(id)}
            className={cn(
              "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              isActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            <span className="text-meta leading-none font-medium">{label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);

export default BottomNav;
