import React, { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { updateDoc, serverTimestamp } from "firebase/firestore";
import { ChevronDown, CloudUpload } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAssessmentDocRef } from "../../lib/firebaseUtils";
import { useAuth } from "../../contexts/AuthContext";
import { useTab } from "../../contexts/TabContext";
import { useAssessmentWrites } from "../../hooks/useAssessmentWrites";
import { useNow } from "../../hooks/useNow";
import { getDaysUntil } from "../../utils/dateUtils";
import { Assessment, AssessmentStatus, AssessmentsTableProps } from "../../types/assessment";
import { coursesForEdit } from "../../utils/courseSuggestions";
import {
  arrangeAssessments,
  matchesAssessmentFilter,
  matchesSearch,
  isFinishedEarlier,
} from "../../utils/semesterAssessments";
import { resolveCourseColor } from "../../constants/courseColors";
import UndoNotice from "../ui/UndoNotice";
import { useUndoableDelete } from "../../hooks/useUndoableDelete";
import { Button } from "../ui/button";
import EmptyState from "../ui/EmptyState";
import PanelHeader from "../ui/PanelHeader";
import SearchField from "../ui/SearchField";
import { useTableSettings } from "./assessments/useTableSettings";
import BulkActionsBar from "./assessments/BulkActionsBar";
import GroupHeader from "./assessments/GroupHeader";
import ViewMenu from "./assessments/ViewMenu";
import AssessmentRow from "./assessments/AssessmentRow";
import AssessmentEditForm from "./assessments/AssessmentEditForm";

// Fewer finished assessments than this stay in the list
const FOLD_AT = 3;

const AssessmentsTable: React.FC<AssessmentsTableProps> = ({
  assessments,
  semesterId,
  courses,
  summary,
  courseColors,
}) => {
  const { user, displayPreferences } = useAuth();
  const { setActiveTab } = useTab();
  const [localAssessments, setLocalAssessments] = useState<Assessment[]>(assessments);

  useEffect(() => {
    setLocalAssessments(assessments);
  }, [assessments]);
  const { saveEdit, saveStatus } = useAssessmentWrites(semesterId);
  const { filter, setFilter, sort, setSort } = useTableSettings();
  const [search, setSearch] = useState("");
  // Phones show a checkbox on each card only once the student asks to select
  const [isSelecting, setIsSelecting] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { showDaysTillDue, showWeight, showNotes } = displayPreferences;
  const now = useNow();
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const { notice: deleteNotice, remove, undo, dismiss } = useUndoableDelete(semesterId);
  const [showBulkStatusUpdate, setShowBulkStatusUpdate] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  const getDaysTillDue = (dueDate: string, dueTime: string, status: string): number | null => {
    // Includes legacy status values that may still exist on old Firestore documents
    const completedStatuses = ["Submitted", "Under Review", "Completed", "Missed"];
    if (completedStatuses.includes(status)) return null;

    return getDaysUntil(dueDate, dueTime, now);
  };

  // No sort by what the rows don't show
  const hiddenSorts = showWeight ? [] : ["weight"];
  const activeSort = hiddenSorts.includes(sort) ? "due" : sort;

  // Under a heading that names the course, or in one course's view, the rows don't repeat it
  const columns = { showCourse: activeSort !== "course", showWeight };
  const colorOf = (courseName: string) => resolveCourseColor(courseColors[courseName], courseName);

  const groups = useMemo(
    () =>
      arrangeAssessments(
        localAssessments.filter(
          (assessment) =>
            matchesAssessmentFilter(assessment, filter, now) && matchesSearch(assessment, search),
        ),
        activeSort,
      ),
    [localAssessments, filter, search, now, activeSort],
  );
  // Chronological order puts finished work on top as the term goes on, so it folds there
  const earlier =
    activeSort === "due" && filter === "all" && !search.trim()
      ? groups.flatMap((group) => group.assessments).filter((a) => isFinishedEarlier(a, now))
      : [];
  const folds = earlier.length >= FOLD_AT;
  const shownGroups =
    folds && !showEarlier
      ? groups.map((group) => ({
          ...group,
          assessments: group.assessments.filter((a) => !earlier.includes(a)),
        }))
      : groups;
  const visibleIds = shownGroups.flatMap(({ assessments: rows }) =>
    rows.map(({ id }) => id ?? "").filter(Boolean),
  );
  // Only what is on screen: a row a search or filter hides must not be deleted along
  const selected = selectedRows.filter((id) => visibleIds.includes(id));
  const showCheckboxes = isSelecting || selected.length > 0;
  const allSelected = visibleIds.length > 0 && selected.length === visibleIds.length;

  const handleStatusChange = async (assessmentId: string, newStatus: AssessmentStatus) => {
    if (!user || !assessmentId) return;

    setLocalAssessments((prev) =>
      prev.map((assessment) =>
        assessment.id === assessmentId ? { ...assessment, status: newStatus } : assessment,
      ),
    );

    try {
      await saveStatus(assessmentId, newStatus);
    } catch (error) {
      console.error("Error updating assessment status:", error);
      setLocalAssessments(assessments);
    }
  };

  // Gone at once, with an undo in place of "Are you sure"
  const handleDelete = async (toDelete: Assessment[]) => {
    const ids = toDelete.map((assessment) => assessment.id);
    setLocalAssessments((prev) => prev.filter((a) => !ids.includes(a.id)));
    setSelectedRows((rows) => rows.filter((id) => !ids.includes(id)));
    await remove(toDelete);
  };

  const toggleSelectAll = () => setSelectedRows(allSelected ? [] : visibleIds);

  const toggleRowSelection = (id: string) => {
    setSelectedRows(
      selectedRows.includes(id)
        ? selectedRows.filter((rowId) => rowId !== id)
        : [...selectedRows, id],
    );
  };

  const handleEditClick = (assessment: Assessment) => {
    if (!assessment.id) return;
    setEditingId(assessment.id);
    setOpenNoteId(null);
  };

  // Back to the row's menu, where the edit began. A new date can move the row, so focus also
  // brings it into the window.
  const handleEditClose = () => {
    const closedId = editingId;
    flushSync(() => setEditingId(null));
    const menus = document.querySelectorAll<HTMLElement>(`[data-row-menu="${closedId}"]`);
    Array.from(menus)
      .find((menu) => menu.offsetParent !== null)
      ?.focus();
  };

  // The listener shows the saved note a moment later; until then the row keeps what was typed
  const handleNoteClose = (assessmentId: string | undefined, notes: string) => {
    setLocalAssessments((prev) => prev.map((a) => (a.id === assessmentId ? { ...a, notes } : a)));
    setOpenNoteId(null);
  };

  const handleBulkStatusUpdate = async (newStatus: AssessmentStatus) => {
    if (!user || selected.length === 0) return;

    try {
      for (const id of selected) {
        const assessmentRef = getAssessmentDocRef(user.uid, semesterId, id);
        await updateDoc(assessmentRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      }
      setLocalAssessments((prev) =>
        prev.map((assessment) =>
          selected.includes(assessment.id || "")
            ? { ...assessment, status: newStatus }
            : assessment,
        ),
      );
      setSelectedRows([]);
      setShowBulkStatusUpdate(false);
      setSelectedStatus("");
    } catch (error) {
      console.error("Error performing bulk status update:", error);
    }
  };

  const handleStatusSelect = (status: string) => {
    setSelectedStatus(status);
    setShowBulkStatusUpdate(true);
  };

  const handleCancelStatusUpdate = () => {
    setShowBulkStatusUpdate(false);
    setSelectedStatus("");
  };

  // A semester with nothing in it has nothing to search or filter, and its empty state leads to
  // the Add tab
  const isEmpty = localAssessments.length === 0;

  return (
    <div className="panel-body">
      <PanelHeader
        title="Assessments"
        summary={summary}
        withAdd={!isEmpty}
        actions={
          !isEmpty && (
            <>
              <SearchField
                value={search}
                onValueChange={setSearch}
                label="Search assessments"
                className="w-full sm:w-56"
              />
              <ViewMenu
                filter={filter}
                onFilterChange={setFilter}
                sorting={{ sort, onSortChange: setSort, hidden: hiddenSorts }}
              />
            </>
          )
        }
      />

      {/* Its own width, not the window's, decides between cards and columns (globals.css). The
          dialogs stay outside: a container would trap them. */}
      <div className="@container/list">
        {selected.length > 0 && (
          <BulkActionsBar
            selectedCount={selected.length}
            showBulkStatusUpdate={showBulkStatusUpdate}
            selectedStatus={selectedStatus}
            onStatusSelect={handleStatusSelect}
            onConfirmStatusUpdate={() => handleBulkStatusUpdate(selectedStatus as AssessmentStatus)}
            onCancelStatusUpdate={handleCancelStatusUpdate}
            onDeleteSelected={() =>
              handleDelete(localAssessments.filter((a) => selected.includes(a.id ?? "")))
            }
            onClearSelection={() => {
              setSelectedRows([]);
              setIsSelecting(false);
            }}
          />
        )}

        {groups.length === 0 ? (
          isEmpty ? (
            <EmptyState
              title="No assessments yet"
              description="Upload a course outline and every assessment in it is added for you."
              action={
                <Button type="button" onClick={() => setActiveTab("add")}>
                  <CloudUpload aria-hidden />
                  Upload an outline
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="No assessments found"
              description={
                search.trim()
                  ? `Nothing here matches "${search.trim()}".`
                  : "Nothing matches the current filter."
              }
              action={
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Show all
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-8">
            {shownGroups.map(({ title: groupTitle, assessments: rows }, groupIndex) => (
              <section key={groupTitle ?? "all"} className="space-y-2">
                <GroupHeader
                  title={groupTitle}
                  courseColor={activeSort === "course" && groupTitle ? colorOf(groupTitle) : null}
                  count={rows.length}
                  columns={columns}
                  selectAll={
                    groupIndex === 0
                      ? {
                          checked: allSelected,
                          onToggle: toggleSelectAll,
                          isSelecting: showCheckboxes,
                          onSelecting: setIsSelecting,
                          onClear: () => setSelectedRows([]),
                        }
                      : undefined
                  }
                />
                {groupIndex === 0 && folds && (
                  <button
                    type="button"
                    aria-expanded={showEarlier}
                    onClick={() => setShowEarlier(!showEarlier)}
                    className="flex w-full items-center justify-between gap-3 rounded-card card-p-4 py-3 text-left text-muted-foreground outline-hidden transition-colors hover:bg-secondary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {showEarlier
                      ? "Hide the work finished before today"
                      : `${earlier.length} finished before today`}
                    <ChevronDown
                      className={cn("size-4 shrink-0", showEarlier && "rotate-180")}
                      aria-hidden
                    />
                  </button>
                )}
                {rows.map((assessment) => {
                  const daysTillDue = getDaysTillDue(
                    assessment.dueDate,
                    assessment.dueTime,
                    assessment.status,
                  );
                  return editingId === assessment.id ? (
                    <AssessmentEditForm
                      key={`editing-${assessment.id}`}
                      assessment={assessment}
                      courses={coursesForEdit(courses, assessments, assessment)}
                      courseColors={courseColors}
                      showWeight={showWeight}
                      onSave={(fields) => saveEdit(assessment.id ?? "", fields)}
                      onClose={handleEditClose}
                    />
                  ) : (
                    <AssessmentRow
                      key={assessment.id}
                      assessment={assessment}
                      semesterId={semesterId}
                      courseColor={columns.showCourse ? colorOf(assessment.courseName) : null}
                      now={now}
                      daysTillDue={daysTillDue}
                      isSelected={selected.includes(assessment.id || "")}
                      onToggleSelect={() => toggleRowSelection(assessment.id || "")}
                      showPhoneCheckbox={showCheckboxes}
                      columns={columns}
                      showDaysTillDue={showDaysTillDue}
                      showNotes={showNotes}
                      onStatusChange={(value) =>
                        assessment.id && handleStatusChange(assessment.id, value)
                      }
                      isNoteOpen={openNoteId === assessment.id}
                      onNoteOpen={() => setOpenNoteId(assessment.id ?? null)}
                      onNoteClose={(notes) => handleNoteClose(assessment.id, notes)}
                      onEditClick={() => handleEditClick(assessment)}
                      onDeleteClick={() => handleDelete([assessment])}
                    />
                  );
                })}
              </section>
            ))}
          </div>
        )}
      </div>
      <UndoNotice notice={deleteNotice} onUndo={undo} onDismiss={dismiss} />
    </div>
  );
};

export default AssessmentsTable;
