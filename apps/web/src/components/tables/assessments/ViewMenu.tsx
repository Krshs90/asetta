import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";

// Done holds Missed too, so it isn't called Submitted. The keys are older than the labels
// and stay, so a filter stored by useTableSettings carries over.
const FILTERS = [
  { value: "all", label: "All assessments" },
  { value: "not_submitted", label: "To do" },
  { value: "overdue", label: "Overdue" },
  { value: "due_week", label: "Due this week" },
  { value: "submitted", label: "Done" },
];

const SORTS = [
  { value: "due", label: "Due date" },
  { value: "course", label: "Course" },
  { value: "weight", label: "Weight" },
];

interface ViewMenuProps {
  filter: string;
  onFilterChange: (filter: string) => void;
  /** Left out where the view has its own order, as the calendar does. */
  sorting?: {
    sort: string;
    onSortChange: (sort: string) => void;
    /** The sorts this list can't use, because its rows don't show what they sort by. */
    hidden: string[];
  };
  className?: string;
}

/** Which assessments a tab shows, and in what order: one menu, the same on every tab. */
const ViewMenu = ({ filter, onFilterChange, sorting, className }: ViewMenuProps) => {
  // A stored choice the list doesn't offer reads as the first one, which is what it shows
  const shown = FILTERS.find(({ value }) => value === filter) ?? FILTERS[0];
  const sorts = SORTS.filter(({ value }) => !sorting?.hidden.includes(value));
  const order = sorts.find(({ value }) => value === sorting?.sort) ?? sorts[0];
  const label =
    order === SORTS[0] ? shown.label : `${shown.label}, by ${order.label.toLowerCase()}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          className={cn("w-full justify-between sm:w-auto sm:min-w-40", className)}
          aria-label={`${sorting ? "Filter and sort" : "Filter"}: ${label}`}
        >
          <span className="min-w-0 truncate">{label}</span>
          <ChevronDown className="text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Show</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={shown.value}
          onValueChange={onFilterChange}
          className="space-y-1"
        >
          {FILTERS.map(({ value, label: name }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {sorting && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={order.value}
              onValueChange={sorting.onSortChange}
              className="space-y-1"
            >
              {sorts.map(({ value, label: name }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ViewMenu;
