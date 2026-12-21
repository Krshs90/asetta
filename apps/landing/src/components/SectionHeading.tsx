import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: React.ReactNode;
  /** One line at most: the heading carries the section, the visual under it proves it. */
  lead?: React.ReactNode;
  id?: string;
  align?: "left" | "center";
  className?: string;
}

/** A section's heading and its short lead. Centered over a visual, left beside one. */
export default function SectionHeading({
  title,
  lead,
  id,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <h2
        id={id}
        className="text-[clamp(2rem,1.45rem+2.1vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-balance text-ink"
      >
        {title}
      </h2>
      {lead && (
        <p className="mt-5 text-lg leading-relaxed text-balance text-muted md:text-xl">{lead}</p>
      )}
    </div>
  );
}
