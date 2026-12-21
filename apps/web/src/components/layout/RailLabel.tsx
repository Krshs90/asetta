import type { ReactNode } from "react";

/**
 * The name of an icon in the collapsed sidebar, beside it while it is hovered or focused, on the
 * theme's own popover surface like the app's other tooltips (the workload chart's). It is
 * always in the markup, so it is also the control's name to a screen reader. Its control is
 * `group relative`.
 */
const RailLabel = ({ children }: { children: ReactNode }) => (
  <span className="pointer-events-none absolute left-full z-10 ml-3 surface-14 surface-p-2 bg-popover px-3 text-body font-medium whitespace-nowrap text-popover-foreground shadow-lg ring-1 ring-foreground/10 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[state=open]:opacity-0">
    {children}
  </span>
);

export default RailLabel;
