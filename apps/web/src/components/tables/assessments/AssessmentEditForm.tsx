import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { CircleAlert, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Assessment } from "@/types/assessment";
import {
  checkEdit,
  editValues,
  type EditErrors,
  type EditFields,
  type EditValues,
} from "../../../utils/assessmentEdit";
import { Alert, AlertDescription } from "../../ui/alert";
import { Button } from "../../ui/button";
import CourseCombobox from "../../ui/CourseCombobox";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import StatusSelect from "./StatusSelect";

type TextField = Exclude<keyof EditValues, "status">;

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

const Field = ({ label, htmlFor, error, className, children }: FieldProps) => (
  <div className={cn("min-w-0 space-y-1.5", className)}>
    <Label htmlFor={htmlFor}>{label}</Label>
    {children}
    {error && (
      <p id={`${htmlFor}-error`} role="alert" className="text-body text-destructive">
        {error}
      </p>
    )}
  </div>
);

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
 * card, so it reads as the one thing being worked on. Enter saves, Escape cancels. Its columns
 * follow the list's width (`list-*`, globals.css): one field a line on a phone, two lines on a
 * laptop, a single line on a wide screen.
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

  const change = (edit: Partial<EditValues>) => {
    setValues((prev) => ({ ...prev, ...edit }));
    // An error goes as soon as its field is being fixed
    setErrors((prev) => {
      const next = { ...prev };
      for (const name of Object.keys(edit) as (keyof EditValues)[]) delete next[name];
      return next;
    });
  };

  const field = (name: TextField) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    "aria-invalid": errors[name] !== undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  const input = (name: TextField): ComponentProps<typeof Input> => ({
    ...field(name),
    onChange: (e) => change({ [name]: e.target.value }),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = checkEdit(values, assessment, courses);
    if ("errors" in result) {
      setErrors(result.errors);
      document.getElementById(`${id}-${Object.keys(result.errors)[0]}`)?.focus();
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
        if (e.key === "Escape") onClose();
      }}
      noValidate
      aria-label={`Edit ${assessment.assignmentName}`}
      className="rounded-card card-p-5 bg-card shadow-lg ring-1 ring-foreground/10 motion-safe:animate-fade-in"
    >
      <div
        className={cn(
          "grid grid-cols-1 items-start gap-4 list-sm:grid-cols-2 list-md:grid-cols-12",
          showWeight
            ? "list-xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_10rem_9rem_7rem_11rem]"
            : "list-xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_10rem_9rem_11rem]",
        )}
      >
        <Field
          label="Name"
          htmlFor={`${id}-assignmentName`}
          error={errors.assignmentName}
          className="list-sm:col-span-2 list-md:col-span-7 list-xl:col-span-1"
        >
          <Input {...input("assignmentName")} type="text" autoFocus />
        </Field>
        <Field
          label="Course"
          htmlFor={`${id}-courseName`}
          error={errors.courseName}
          className="list-sm:col-span-2 list-md:col-span-5 list-xl:col-span-1"
        >
          <CourseCombobox
            {...field("courseName")}
            onValueChange={(courseName) => change({ courseName })}
            courses={courses}
            courseColors={courseColors}
          />
        </Field>
        <Field
          label="Due date"
          htmlFor={`${id}-dueDate`}
          error={errors.dueDate}
          className={cn(
            "list-sm:col-span-2 list-xl:col-span-1",
            showWeight ? "list-md:col-span-3" : "list-md:col-span-4",
          )}
        >
          <Input {...input("dueDate")} type="date" />
        </Field>
        <Field
          label="Due time"
          htmlFor={`${id}-dueTime`}
          error={errors.dueTime}
          className={cn(
            "list-xl:col-span-1",
            showWeight ? "list-md:col-span-3" : "list-sm:col-span-2 list-md:col-span-4",
          )}
        >
          <Input {...input("dueTime")} type="time" />
        </Field>
        {showWeight && (
          <Field
            label="Weight (%)"
            htmlFor={`${id}-weight`}
            error={errors.weight}
            className="list-md:col-span-2 list-xl:col-span-1"
          >
            <Input {...input("weight")} type="text" inputMode="decimal" autoComplete="off" />
          </Field>
        )}
        <Field label="Status" className="list-sm:col-span-2 list-md:col-span-4 list-xl:col-span-1">
          <StatusSelect
            value={values.status}
            onChange={(status) => change({ status })}
            className="w-full"
          />
        </Field>
      </div>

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
