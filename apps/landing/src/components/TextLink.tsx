import Link from "next/link";
import { cn } from "@/lib/utils";

interface TextLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

/** Standard inline text link: an underline that warms to amber on hover. */
export default function TextLink({ href, children, className }: TextLinkProps) {
  const classes = cn(
    "font-medium text-ink underline decoration-line decoration-2 underline-offset-4 transition-colors duration-150 hover:text-amber-text hover:decoration-amber",
    className,
  );

  if (href.startsWith("/")) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
      className={classes}
    >
      {children}
    </a>
  );
}
