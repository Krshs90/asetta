import { cn } from "@/lib/utils";

interface ContainerProps {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section";
}

/**
 * The standard page frame: max-w-7xl with the site's gutters, the same as the header's, so
 * every left edge on the page lines up with the logo. Text inside sets its own narrower measure.
 */
export default function Container({ children, className, as: Tag = "div" }: ContainerProps) {
  return <Tag className={cn("mx-auto max-w-7xl px-6 lg:px-10", className)}>{children}</Tag>;
}
