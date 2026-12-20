import type { ReactNode } from "react";

/**
 * The name of an icon in the collapsed sidebar, beside it while it is hovered or focused. It is
 * always in the markup, so it is also the control's name to a screen reader. Its control is
 * `group relative`.
 */
const RailLabel = ({ children }: { children: ReactNode }) => (
  <span className="pointer-events-none absolute left-full z-10 ml-3 rounded-part bg-foreground px-2.5 py-1.5 text-body font-medium whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[state=open]:opacity-0">
    {children}
  </span>
);

export default RailLabel;
