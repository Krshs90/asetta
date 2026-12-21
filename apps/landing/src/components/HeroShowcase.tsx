import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import ProductShot, { type ShotName } from "./ProductShot";

const VIEWS: { question: string; short: string; shot: ShotName; phone: ShotName; alt: string }[] = [
  {
    question: "What's due this week?",
    short: "This week",
    shot: "overview",
    phone: "phoneOverview",
    alt: "The Overview: one overdue assignment, the week ahead with a midterm on Tuesday, and each course's grade against its target.",
  },
  {
    question: "Where do I stand in biology?",
    short: "My grade",
    shot: "course",
    phone: "phoneCourse",
    alt: "A course page: the current grade, the average needed on what's left, the points earned, and every assessment with its weight and mark.",
  },
  {
    question: "What does October look like?",
    short: "October",
    shot: "calendar",
    phone: "phoneCalendar",
    alt: "The calendar for October, with each assessment on its due day, tinted by its status.",
  },
];

/**
 * The hero's product frame: three questions a student asks, each answered by the screen that
 * answers it. A tab list with the arrow keys, Home and End, as the pattern expects.
 */
export default function HeroShowcase() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const select = (index: number) => {
    const next = (index + VIEWS.length) % VIEWS.length;
    setSelected(next);
    tabs.current[next]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: VIEWS.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key]);
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="See Asetta answer"
        onKeyDown={handleKeyDown}
        className="mx-auto flex max-w-full gap-1 overflow-x-auto rounded-[calc(14px*var(--corner-scale))] bg-fill p-1 [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden"
      >
        {VIEWS.map((view, index) => (
          <button
            key={view.shot}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${index}`}
            aria-selected={selected === index}
            aria-controls={`${baseId}-panel`}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}
            className={cn(
              "flex-1 shrink-0 rounded-control px-4 py-2.5 sm:flex-none text-[15px] font-medium whitespace-nowrap transition-colors duration-150",
              selected === index
                ? "bg-page text-ink shadow-soft"
                : "text-muted hover:bg-hover/60 hover:text-ink",
            )}
          >
            {/* The questions don't fit a phone's width side by side, so it reads their short form */}
            <span className="sm:hidden">{view.short}</span>
            <span className="max-sm:hidden">{view.question}</span>
          </button>
        ))}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${selected}`}
        className="mt-6 grid md:mt-8"
      >
        {VIEWS.map((view, index) => (
          <div
            key={view.shot}
            aria-hidden={selected !== index}
            inert={selected !== index}
            className={cn(
              "col-start-1 row-start-1 transition-opacity duration-300 ease-out",
              selected === index ? "opacity-100" : "opacity-0",
            )}
          >
            {/* A phone gets the phone's own screen: the desktop one would be too small to read */}
            <div className="flex justify-center overflow-hidden rounded-panel bg-amber-tint px-6 pt-8 sm:hidden">
              <ProductShot
                shot={view.phone}
                alt={view.alt}
                sizes="80vw"
                crop="390 / 560"
                className="w-full max-w-[19rem] rounded-b-none"
              />
            </div>
            <ProductShot
              shot={view.shot}
              alt={view.alt}
              priority={index === 0}
              sizes="(min-width: 1280px) 1200px, calc(100vw - 48px)"
              className="hidden sm:block"
            />
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        Screens from the app, with a sample term.
      </p>
    </div>
  );
}
