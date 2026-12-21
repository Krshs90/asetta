import { useId, useState, type ComponentProps } from "react";
import { CircleAlert, Loader2 } from "lucide-react";
import type { Assessment } from "@/types/assessment";
import {
  checkEdit,
  editValues,
  withoutErrors,
  type EditErrors,
  type EditFields,
  type EditValues,
} from "../../../utils/assessmentEdit";
import AssessmentFields, { fieldId } from "../../forms/AssessmentFields";
import { Alert, AlertDescription } from "../../ui/alert";
import { Button } from "../../ui/button";

interface AssessmentEditFormProps {
  assessment: Assessment;
  /** The courses to offer (`coursesForEdit`). */
  courses: string[];
  courseColors: Record<string, string>;
  showWeight: boolean;
  /** Writes the edit; a rejection keeps the form open with what was typed. */
  onSave: (fields: EditFields) => Promise<void>;
  onClose: () => void;
}

/**
 * Editing an assessment, in its place in the list: the row opens into a labeled form on a raised
 * card, so it reads as the one thing being worked on. Enter saves, Escape cancels.
 */
const AssessmentEditForm = ({
  assessment,
  courses,
  courseColors,
  showWeight,
  onSave,
  onClose,
}: AssessmentEditFormProps) => {
  const id = useId();
  const [values, setValues] = useState(() => editValues(assessment));
  const [errors, setErrors] = useState<EditErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const handleChange = (edit: Partial<EditValues>) => {
    setValues((prev) => ({ ...prev, ...edit }));
    setErrors((prev) => withoutErrors(prev, edit));
  };

  const handleSubmit: ComponentProps<"form">["onSubmit"] = async (e) => {
    e.preventDefault();
    const result = checkEdit(values, assessment, courses);
    if ("errors" in result) {
      setErrors(result.errors);
      document.getElementById(fieldId(id, Object.keys(result.errors)[0]))?.focus();
      return;
    }
    setIsSaving(true);
    setSaveFailed(false);
    try {
      await onSave(result.fields);
      onClose();
    } catch (error) {
      console.error("Error updating assessment:", error);
      setSaveFailed(true);
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
      noValidate
      aria-label={`Edit ${assessment.assignmentName}`}
      className="rounded-card card-p-5 bg-card shadow-lg ring-1 ring-foreground/10 motion-safe:animate-fade-in"
    >
      <AssessmentFields
        idPrefix={id}
        values={values}
        errors={errors}
        onChange={handleChange}
        courses={courses}
        courseColors={courseColors}
        hidden={showWeight ? [] : ["weight"]}
        autoFocus
      />

      {saveFailed && (
        <Alert variant="destructive" className="mt-4">
          <CircleAlert aria-hidden />
          <AlertDescription>Your changes weren&apos;t saved. Try again.</AlertDescription>
        </Alert>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default AssessmentEditForm;
