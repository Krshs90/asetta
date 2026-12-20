import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { resolveCourseColor } from "../../constants/courseColors";
import { MAX_COURSE_NAME_LENGTH } from "../../utils/courseName";
import { courseSuggestions, matchingCourse } from "../../utils/courseSuggestions";
import CourseColorDot from "./CourseColorDot";
import { Input } from "./input";

interface CourseComboboxProps extends Omit<
  ComponentProps<typeof Input>,
  "value" | "onChange" | "type"
> {
  value: string;
  onValueChange: (courseName: string) => void;
  /** The courses to offer. With none, this is a plain text field. */
  courses: string[];
  courseColors: Record<string, string>;
}

/**
 * The course field: pick one of the semester's courses, or type a new one. Leaving the field
 * with another spelling of an existing course ("cis3760") turns it into that course, so the
 * field always shows the name that will be saved.
 */
const CourseCombobox = ({
  value,
  onValueChange,
  courses,
  courseColors,
  className,
  ...inputProps
}: CourseComboboxProps) => {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  // Until the student types, the list shows every course, whatever the field already holds
  const [hasTyped, setHasTyped] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const valueAtFocus = useRef(value);

  const suggestions = courseSuggestions(courses, hasTyped ? value : "");
  const options = [
    ...suggestions.courses.map((name) => ({ name, isNew: false })),
    ...(suggestions.newCourse ? [{ name: suggestions.newCourse, isNew: true }] : []),
  ];
  const showList = isOpen && courses.length > 0 && options.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  const open = () => {
    if (isOpen) return;
    setHasTyped(false);
    setActiveIndex(-1);
    setIsOpen(true);
  };

  const choose = (name: string) => {
    onValueChange(name);
    setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!showList) {
        open();
        return;
      }
      const step = e.key === "ArrowDown" ? 1 : -1;
      const from = activeIndex === -1 && step === -1 ? 0 : activeIndex;
      const next = (from + step + options.length) % options.length;
      setActiveIndex(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && showList && options[activeIndex]) {
      // Picks the option; the next Enter submits the form
      e.preventDefault();
      choose(options[activeIndex].name);
    } else if (e.key === "Escape" && showList) {
      e.stopPropagation();
      setIsOpen(false);
    }
  };

  return (
    <div className="relative min-w-0">
      <Input
        {...inputProps}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        autoComplete="off"
        maxLength={MAX_COURSE_NAME_LENGTH}
        value={value}
        onChange={(e) => {
          onValueChange(e.target.value);
          setHasTyped(true);
          setActiveIndex(e.target.value.trim() ? 0 : -1);
          setIsOpen(true);
        }}
        onFocus={() => {
          valueAtFocus.current = value;
          open();
        }}
        onClick={open}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setIsOpen(false);
          if (value === valueAtFocus.current) return;
          const existing = matchingCourse(courses, value);
          if (existing && existing !== value) onValueChange(existing);
        }}
        className={className}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Courses"
          className="absolute left-0 top-full z-50 mt-1.5 max-h-64 w-full min-w-56 space-y-1 overflow-y-auto surface-14 surface-p-1.5 bg-popover text-popover-foreground shadow-lg"
        >
          {options.map(({ name, isNew }, index) => (
            <li
              key={isNew ? "new-course" : name}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps focus in the field, whose blur would close the list before the click lands
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setActiveIndex(index)}
              onClick={() => choose(name)}
              className={cn(
                "flex min-h-11 cursor-pointer select-none items-center gap-2.5 rounded-control px-3 py-2 text-body text-foreground transition-colors",
                index === activeIndex && "bg-accent text-accent-foreground",
                !isNew && name === value && "bg-primary/10 text-primary",
                !isNew && name === value && index === activeIndex && "bg-primary/15",
              )}
            >
              {isNew ? (
                <span className="min-w-0 break-words">Add &quot;{name}&quot; as a new course</span>
              ) : (
                <>
                  <CourseColorDot color={resolveCourseColor(courseColors[name], name)} />
                  <span className="min-w-0 truncate">{name}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CourseCombobox;
