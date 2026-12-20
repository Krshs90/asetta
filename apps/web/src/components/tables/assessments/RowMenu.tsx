import { Copy, Ellipsis, Pencil, Trash2 } from "lucide-react";
import { Assessment } from "@/types/assessment";
import { assessmentDetails } from "../../../utils/notes";
import { Button } from "../../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";

interface RowMenuProps {
  assessment: Assessment;
  /** `icon-sm` for desktop rows; `icon-lg` is the 44px target for mobile cards. */
  size: "icon-sm" | "icon-lg";
  onEdit: () => void;
  onDelete: () => void;
}

/** The actions that change or remove an assessment, kept out of the row itself. */
const RowMenu = ({ assessment, size, onEdit, onDelete }: RowMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size={size}
        className="text-muted-foreground"
        data-row-menu={assessment.id}
        aria-label={`More actions for ${assessment.assignmentName}`}
      >
        <Ellipsis aria-hidden />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={onEdit}>
        <Pencil aria-hidden />
        Edit
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={() => {
          navigator.clipboard
            .writeText(assessmentDetails(assessment))
            .catch((error) => console.error("Error copying the assessment:", error));
        }}
      >
        <Copy aria-hidden />
        Copy details
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onSelect={onDelete}>
        <Trash2 aria-hidden />
        Delete
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

export default RowMenu;
