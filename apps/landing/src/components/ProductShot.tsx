import Image from "next/image";
import { cn } from "@/lib/utils";

/** The captures in `public/images/product/`, at their pixel sizes (2x desktop, 3x phone). */
export const SHOTS = {
  overview: { src: "/images/product/overview.png", width: 2880, height: 2000 },
  overviewDark: { src: "/images/product/overview-dark.png", width: 2880, height: 2000 },
  course: { src: "/images/product/course.png", width: 2880, height: 2000 },
  courseDark: { src: "/images/product/course-dark.png", width: 2880, height: 2000 },
  calendar: { src: "/images/product/calendar.png", width: 2880, height: 2000 },
  assessments: { src: "/images/product/assessments.png", width: 2880, height: 2000 },
  courses: { src: "/images/product/courses.png", width: 2880, height: 2000 },
  add: { src: "/images/product/add.png", width: 2880, height: 2000 },
  phoneOverview: { src: "/images/product/phone-overview.png", width: 1170, height: 2532 },
  phoneCourse: { src: "/images/product/phone-course.png", width: 1170, height: 2532 },
  phoneCalendar: { src: "/images/product/phone-calendar.png", width: 1170, height: 2532 },
} as const;

export type ShotName = keyof typeof SHOTS;

interface ProductShotProps {
  shot: ShotName;
  alt: string;
  /** The `sizes` hint: how wide the frame is at each breakpoint. */
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Shows only the top of a capture, cut to this aspect ratio ("16 / 9"). */
  crop?: string;
}

/**
 * A screenshot of the platform as it is, in a frame: a faint ring and one long, soft shadow, so
 * the white app reads against a white page. The captures are of a sample term.
 */
export default function ProductShot({
  shot,
  alt,
  sizes,
  priority = false,
  className,
  crop,
}: ProductShotProps) {
  const { src, width, height } = SHOTS[shot];
  const phone = shot.startsWith("phone");

  return (
    <div
      className={cn(
        "overflow-hidden bg-surface shadow-frame ring-1 ring-black/[0.06]",
        phone ? "rounded-[calc(32px*var(--corner-scale))]" : "rounded-panel",
        className,
      )}
      style={crop ? { aspectRatio: crop } : undefined}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        className={cn("block h-auto w-full", crop && "h-full object-cover object-top")}
      />
    </div>
  );
}
