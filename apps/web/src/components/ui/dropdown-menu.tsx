import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * Asetta dropdown menu (Radix). Customized from shadcn/ui: borderless popover
 * surface with shadow-lg (surface language), 44px-friendly items. An item is the same text as the
 * control that opens it (`text-body font-medium`), so the value never changes size between the two.
 *
 * It sits above the overlays' z-150, because a dialog can hold one: the menu is portaled to the body,
 * so it doesn't take the dialog's place in the stack.
 *
 * Never modal: Radix's modal mode hides the page's scrollbar and pads the body by its width, but
 * the page already keeps that strip (`scrollbar-gutter` in globals.css), so every open menu
 * squeezed the whole page by 10px.
 */
const DropdownMenu = (
  props: Omit<React.ComponentProps<typeof DropdownMenuPrimitive.Root>, "modal">,
) => <DropdownMenuPrimitive.Root modal={false} {...props} />;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 6, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        "z-200 min-w-[max(11rem,var(--radix-dropdown-menu-trigger-width))] max-h-(--radix-dropdown-menu-content-available-height) space-y-1 overflow-y-auto surface-14 surface-p-1.5 bg-popover text-popover-foreground shadow-lg",
        "data-[state=open]:motion-safe:animate-scale-in origin-[var(--radix-dropdown-menu-content-transform-origin)]",
        className,
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

const itemClass = cn(
  "relative flex cursor-pointer select-none items-center gap-2.5 rounded-control px-3 py-2.5 text-body font-medium text-foreground outline-hidden transition-colors",
  "focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
);

const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    /** `destructive` for an item that deletes. */
    variant?: "default" | "destructive";
  }
>(({ className, variant = "default", ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      itemClass,
      "data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary data-[selected=true]:focus:bg-primary/15",
      variant === "destructive" &&
        "text-destructive focus:bg-destructive/10 focus:text-destructive [&_svg]:text-destructive",
      className,
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

/** A set where one item is always picked (which rows, in what order). */
const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    ref={ref}
    className={cn(
      itemClass,
      "data-[state=checked]:bg-primary/10 data-[state=checked]:text-primary data-[state=checked]:focus:bg-primary/15",
      className,
    )}
    {...props}
  />
));
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;

const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn("px-3 py-2 text-meta text-muted-foreground", className)}
    {...props}
  />
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn("-mx-1.5 my-1.5 h-px bg-border", className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
};
