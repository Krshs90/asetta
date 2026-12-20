import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/button";

interface MonthStepperProps {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
}

/** Which month the calendar shows: one control, as the course menu is on the Grades tab. */
const MonthStepper = ({ label, onPrevious, onNext }: MonthStepperProps) => (
  <div
    role="group"
    aria-label="Month"
    className="flex items-center rounded-control bg-secondary max-sm:w-full"
  >
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onPrevious}
      aria-label="Previous month"
      className="text-muted-foreground"
    >
      <ChevronLeft aria-hidden />
    </Button>
    <span aria-live="polite" className="min-w-34 flex-1 text-center font-medium text-foreground">
      {label}
    </span>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onNext}
      aria-label="Next month"
      className="text-muted-foreground"
    >
      <ChevronRight aria-hidden />
    </Button>
  </div>
);

export default MonthStepper;
