import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Wraps the logo in a link when provided. */
  href?: string;
  className?: string;
}

export default function Logo({ href, className }: LogoProps) {
  const logo = (
    <span className={cn("flex items-center gap-2", className)}>
      <Image
        src="/images/Asetta_Logo.svg"
        alt=""
        width={28}
        height={28}
        className="filter-amber size-7 shrink-0"
        priority
      />
      <span className="text-[19px] font-semibold tracking-tight text-ink">Asetta</span>
    </span>
  );

  if (!href) return logo;

  return (
    <Link href={href} aria-label="Asetta home" className="-m-1 inline-flex rounded-control p-1">
      {logo}
    </Link>
  );
}
