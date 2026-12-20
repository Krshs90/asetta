import { ChartColumn, Ellipsis, Pencil } from "lucide-react";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

interface CourseMenuProps {
  courseName: string;
  disabled: boolean;
  onEdit: () => void;
  onViewGrades: () => void;
}

/** A course card's actions, in the same menu an assessment's row has. */
const CourseMenu = ({ courseName, disabled, onEdit, onViewGrades }: CourseMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground"
        disabled={disabled}
        aria-label={`More actions for ${courseName}`}
      >
        <Ellipsis aria-hidden />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={onViewGrades}>
        <ChartColumn aria-hidden />
        View grades
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onEdit}>
        <Pencil aria-hidden />
        Edit name and color
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

export default CourseMenu;
