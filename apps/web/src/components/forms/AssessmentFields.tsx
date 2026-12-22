import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MAX_YEAR, MIN_YEAR } from "../../lib/upload/normalize";
import type { EditErrors, EditValues } from "../../utils/assessmentEdit";
import StatusSelect from "../tables/assessments/StatusSelect";
import CourseCombobox from "../ui/CourseCombobox";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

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

export const fieldId = (idPrefix: string, name: string) => `${idPrefix}-${name}`;

interface AssessmentFieldsProps {
  idPrefix: string;
  values: EditValues;
  errors: EditErrors;
  onChange: (edit: Partial<EditValues>) => void;
  /** The courses to offer. */
  courses: string[];
  courseColors: Record<string, string>;
  /** The fields left out, because the form's place already says them or the student hides them. */
  hidden?: ("dueDate" | "weight" | "status")[];
  /** Shows an example in each empty field of a new assessment. */
  isNew?: boolean;
  autoFocus?: boolean;
}

/**
 * An assessment's fields, the same ones in the same order wherever one is added or edited. Their
 * columns follow the width of the `@container/list` around the form (`list-*`, globals.css): one
 * field a line on a phone, two lines on a laptop, a single line on a wide screen.
 */
const AssessmentFields = ({
  idPrefix,
  values,
  errors,
  onChange,
  courses,
  courseColors,
  hidden = [],
  isNew = false,
  autoFocus = false,
}: AssessmentFieldsProps) => {
  const showWeight = !hidden.includes("weight");

  const field = (name: TextField) => ({
    id: fieldId(idPrefix, name),
    name,
    value: values[name],
    "aria-invalid": errors[name] !== undefined,
    "aria-describedby": errors[name] ? `${fieldId(idPrefix, name)}-error` : undefined,
  });
  const input = (name: TextField) => ({
    ...field(name),
    onChange: (e: { target: { value: string } }) => onChange({ [name]: e.target.value }),
  });

  return (
    <div className="grid grid-cols-1 items-start gap-4 list-sm:grid-cols-2 list-md:grid-cols-12 list-xl:flex">
      <Field
        label="Name"
        htmlFor={fieldId(idPrefix, "assignmentName")}
        error={errors.assignmentName}
        className="list-sm:col-span-2 list-md:col-span-7 list-xl:flex-[1.6]"
      >
        <Input
          {...input("assignmentName")}
          type="text"
          autoFocus={autoFocus}
          placeholder={isNew ? "Midterm exam" : undefined}
        />
      </Field>
      <Field
        label="Course"
        htmlFor={fieldId(idPrefix, "courseName")}
        error={errors.courseName}
        className="list-sm:col-span-2 list-md:col-span-5 list-xl:flex-1"
      >
        <CourseCombobox
          {...field("courseName")}
          onValueChange={(courseName) => onChange({ courseName })}
          courses={courses}
          courseColors={courseColors}
          placeholder={
            isNew ? (courses.length > 0 ? "Choose or type a course" : "CIS 3760") : undefined
          }
        />
      </Field>
      {!hidden.includes("dueDate") && (
        <Field
          label="Due date"
          htmlFor={fieldId(idPrefix, "dueDate")}
          error={errors.dueDate}
          className={cn(
            "list-sm:col-span-2 list-xl:w-40",
            showWeight ? "list-md:col-span-3" : "list-md:col-span-4",
          )}
        >
          <Input
            {...input("dueDate")}
            type="date"
            min={`${MIN_YEAR}-01-01`}
            max={`${MAX_YEAR}-12-31`}
          />
        </Field>
      )}
      <Field
        label="Due time"
        htmlFor={fieldId(idPrefix, "dueTime")}
        error={errors.dueTime}
        className={cn(
          "list-xl:w-36",
          showWeight ? "list-md:col-span-3" : "list-sm:col-span-2 list-md:col-span-4",
        )}
      >
        <Input {...input("dueTime")} type="time" />
      </Field>
      {showWeight && (
        <Field
          label="Weight (%)"
          htmlFor={fieldId(idPrefix, "weight")}
          error={errors.weight}
          className="list-md:col-span-2 list-xl:w-28"
        >
          <Input
            {...input("weight")}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={isNew ? "Optional" : undefined}
          />
        </Field>
      )}
      {!hidden.includes("status") && (
        <Field label="Status" className="list-sm:col-span-2 list-md:col-span-4 list-xl:w-44">
          <StatusSelect
            value={values.status}
            onChange={(status) => onChange({ status })}
            className="w-full"
          />
        </Field>
      )}
    </div>
  );
};

export default AssessmentFields;
