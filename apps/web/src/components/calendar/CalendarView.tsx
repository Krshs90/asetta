import { useState, useEffect, useRef, KeyboardEvent, useCallback } from "react";
import { ChevronLeft, ChevronRight, ChevronsUpDown, Download } from "lucide-react";
import { useNow } from "../../hooks/useNow";
import { isSameLocalDay, parseLocalDateTime } from "../../utils/dateUtils";
import { generateICSFile } from "../../utils/icsGenerator";
import { Assessment } from "../../types/assessment";
import { Day, CalendarViewProps } from "../../types/calendar";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import PanelHeader from "../ui/PanelHeader";
import CalendarGrid from "./CalendarGrid";
import DayDetailModal from "./DayDetailModal";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const statusFilterOptions: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "Not started", label: "Not started" },
  { value: "In progress", label: "In progress" },
  { value: "Submitted", label: "Submitted" },
  { value: "Missed", label: "Missed" },
];

const formatDateForComparison = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDateTime = (date: Date, time: string): string => {
  const [hours, minutes] = time.split(":").map((num) => parseInt(num, 10));
  date.setHours(hours, minutes);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CalendarView = ({ selectedSemester, assessments }: CalendarViewProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState<Day[]>([]);
  // The open day is kept as its date, so its modal follows the live data
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const calendarRef = useRef<HTMLDivElement>(null);
  // Today's mark follows the clock past midnight; keyed by the day, so the grid is
  // rebuilt once a day, not on each of useNow's minute ticks
  const todayKey = formatDateForComparison(useNow());

  const getAssessmentsForDate = useCallback(
    (date: Date): Assessment[] => {
      const dateStr = formatDateForComparison(date);
      return assessments.filter((assessment) => {
        const matchesDate = assessment.dueDate === dateStr;
        const matchesSearch =
          searchTerm === "" ||
          assessment.assignmentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          assessment.courseName.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "all" || assessment.status === statusFilter;
        return matchesDate && matchesSearch && matchesStatus;
      });
    },
    [assessments, searchTerm, statusFilter],
  );

  useEffect(() => {
    const generateCalendarDays = () => {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth();
      const firstDayOfMonth = new Date(year, month, 1);
      const lastDayOfMonth = new Date(year, month + 1, 0);
      const daysFromPrevMonth = firstDayOfMonth.getDay();
      const daysFromNextMonth = 6 - lastDayOfMonth.getDay();
      const today = parseLocalDateTime(todayKey, "00:00");
      const days: Day[] = [];

      const prevMonth = new Date(year, month, 0);
      const prevMonthDays = prevMonth.getDate();
      for (let i = daysFromPrevMonth - 1; i >= 0; i--) {
        const date = new Date(year, month - 1, prevMonthDays - i);
        days.push({
          date,
          isCurrentMonth: false,
          isToday: isSameLocalDay(date, today),
          assessments: getAssessmentsForDate(date),
        });
      }

      for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
        const date = new Date(year, month, i);
        days.push({
          date,
          isCurrentMonth: true,
          isToday: isSameLocalDay(date, today),
          assessments: getAssessmentsForDate(date),
        });
      }

      for (let i = 1; i <= daysFromNextMonth; i++) {
        const date = new Date(year, month + 1, i);
        days.push({
          date,
          isCurrentMonth: false,
          isToday: isSameLocalDay(date, today),
          assessments: getAssessmentsForDate(date),
        });
      }

      setCalendarDays(days);
    };

    generateCalendarDays();
  }, [currentMonth, getAssessmentsForDate, todayKey]);

  const selectedDay = selectedDate
    ? (calendarDays.find((day) => isSameLocalDay(day.date, selectedDate)) ?? null)
    : null;

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    setSelectedDate(null);
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    // Opened by date, not found in the grid on screen: from another month, today's cell only
    // exists once this month's grid is built. As with a click, only a day with assessments opens.
    setSelectedDate(getAssessmentsForDate(today).length > 0 ? today : null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!calendarRef.current) return;

    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        previousMonth();
        break;
      case "ArrowRight":
        e.preventDefault();
        nextMonth();
        break;
      case "Home":
        e.preventDefault();
        goToToday();
        break;
    }
  };

  // The button is disabled when there is nothing to export
  const handleExportCalendar = () => {
    const icsContent = generateICSFile(assessments, selectedSemester);
    const blob = new Blob([icsContent], { type: "text/calendar" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedSemester}_assessments.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const activeFilter =
    statusFilterOptions.find((option) => option.value === statusFilter) ?? statusFilterOptions[0];

  return (
    <div className="p-4 sm:p-6">
      <PanelHeader
        title={
          <span className="flex flex-1 items-center gap-1 sm:flex-none">
            <span className="flex-1 text-heading sm:min-w-52 sm:text-title">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={previousMonth}
              aria-label="Previous month"
              className="text-muted-foreground"
            >
              <ChevronLeft aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={nextMonth}
              aria-label="Next month"
              className="text-muted-foreground"
            >
              <ChevronRight aria-hidden />
            </Button>
          </span>
        }
        actions={
          <>
            <Button type="button" variant="secondary" onClick={goToToday}>
              Today
            </Button>
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search assessments"
              aria-label="Search assessments"
              className="order-first h-10 w-full sm:order-none sm:w-48"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  className="min-w-28 flex-1 basis-0 justify-between sm:min-w-40 sm:flex-none sm:basis-auto"
                  aria-label="Filter by status"
                >
                  <span className="min-w-0 truncate">{activeFilter.label}</span>
                  <ChevronsUpDown className="text-muted-foreground" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44">
                {statusFilterOptions.map(({ value, label }) => (
                  <DropdownMenuItem
                    key={value}
                    data-selected={statusFilter === value}
                    onSelect={() => setStatusFilter(value)}
                  >
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              variant="secondary"
              onClick={handleExportCalendar}
              disabled={assessments.length === 0}
            >
              <Download aria-hidden />
              <span className="sr-only sm:not-sr-only">Export</span>
            </Button>
          </>
        }
      />

      <div
        ref={calendarRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        aria-label="Calendar. Use the arrow keys to change month"
        className="rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <CalendarGrid
          calendarDays={calendarDays}
          onSelectDay={(day) => setSelectedDate(day.date)}
        />
      </div>

      {selectedDay && (
        <DayDetailModal
          day={selectedDay}
          onClose={() => setSelectedDate(null)}
          formatDateTime={formatDateTime}
        />
      )}
    </div>
  );
};

export default CalendarView;
