import React, { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { updateDoc, deleteDoc, deleteField, serverTimestamp } from "firebase/firestore";
import { FileText, ListFilter } from "lucide-react";
import { getAssessmentDocRef } from "../../lib/firebaseUtils";
import { useAuth } from "../../contexts/AuthContext";
import { useTab } from "../../contexts/TabContext";
import { useNow } from "../../hooks/useNow";
import { getDaysUntil } from "../../utils/dateUtils";
import { Assessment, AssessmentStatus, AssessmentsTableProps } from "../../types/assessment";
import type { EditFields } from "../../utils/assessmentEdit";
import { coursesForEdit } from "../../utils/courseSuggestions";
import { arrangeAssessments, matchesAssessmentFilter } from "../../utils/semesterAssessments";
import { resolveCourseColor } from "../../constants/courseColors";
import ConfirmationModal from "../common/ConfirmationModal";
import { Button } from "../ui/button";
import EmptyState from "../ui/EmptyState";
import PanelHeader from "../ui/PanelHeader";
import { useTableSettings } from "./assessments/useTableSettings";
import BulkActionsBar from "./assessments/BulkActionsBar";
import GroupHeader from "./assessments/GroupHeader";
import ViewMenu from "./assessments/ViewMenu";
import AssessmentRow from "./assessments/AssessmentRow";
import AssessmentEditForm from "./assessments/AssessmentEditForm";

const AssessmentsTable: React.FC<AssessmentsTableProps> = ({
  assessments,
  semesterId,
  courses,
  title = "Assessments",
  summary,
  isOneCourse = false,
  courseColors,
}) => {
  const { user, displayPreferences } = useAuth();
  const { setActiveTab } = useTab();
  const [localAssessments, setLocalAssessments] = useState<Assessment[]>(assessments);

  useEffect(() => {
    setLocalAssessments(assessments);
  }, [assessments]);
  const { filter, setFilter, sort, setSort } = useTableSettings();
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { showDaysTillDue, showWeight, showNotes } = displayPreferences;
  const now = useNow();
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [assessmentToDelete, setAssessmentToDelete] = useState<Assessment | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [showBulkStatusUpdate, setShowBulkStatusUpdate] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  const getDaysTillDue = (dueDate: string, dueTime: string, status: string): number | null => {
    // Includes legacy status values that may still exist on old Firestore documents
    const completedStatuses = ["Submitted", "Under Review", "Completed", "Missed"];
    if (completedStatuses.includes(status)) return null;

    return getDaysUntil(dueDate, dueTime, now);
  };

  // No sort by what the rows don't show
  const hiddenSorts = [...(isOneCourse ? ["course"] : []), ...(showWeight ? [] : ["weight"])];
  const activeSort = hiddenSorts.includes(sort) ? "due" : sort;

  // Under a heading that names the course, or in one course's view, the rows don't repeat it
  const columns = { showCourse: !isOneCourse && activeSort !== "course", showWeight };
  const colorOf = (courseName: string) => resolveCourseColor(courseColors[courseName], courseName);

  const groups = useMemo(
    () =>
      arrangeAssessments(
        localAssessments.filter((assessment) => matchesAssessmentFilter(assessment, filter, now)),
        activeSort,
      ),
    [localAssessments, filter, now, activeSort],
  );
  const visibleIds = groups.flatMap(({ assessments: rows }) =>
    rows.map(({ id }) => id ?? "").filter(Boolean),
  );
  const allSelected = visibleIds.length > 0 && selectedRows.length === visibleIds.length;

  const handleStatusChange = async (assessmentId: string, newStatus: AssessmentStatus) => {
    if (!user || !assessmentId) return;

    setLocalAssessments((prev) =>
      prev.map((assessment) =>
        assessment.id === assessmentId ? { ...assessment, status: newStatus } : assessment,
      ),
    );

    try {
      const assessmentRef = getAssessmentDocRef(user.uid, semesterId, assessmentId);
      await updateDoc(assessmentRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating assessment status:", error);
      setLocalAssessments(assessments);
    }
  };

  const handleDeleteAssessment = async (assessment: Assessment) => {
    if (!user || !assessment.id) return;

    try {
      const assessmentRef = getAssessmentDocRef(user.uid, semesterId, assessment.id);
      await deleteDoc(assessmentRef);
      setLocalAssessments((prev) => prev.filter((a) => a.id !== assessment.id));
      setShowDeleteModal(false);
      setAssessmentToDelete(null);
    } catch (error) {
      console.error("Error deleting assessment:", error);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!user || selectedRows.length === 0) return;

    try {
      for (const id of selectedRows) {
        const assessmentRef = getAssessmentDocRef(user.uid, semesterId, id);
        await deleteDoc(assessmentRef);
      }
      setLocalAssessments((prev) => prev.filter((a) => !selectedRows.includes(a.id || "")));
      setSelectedRows([]);
      setShowBulkDeleteModal(false);
    } catch (error) {
      console.error("Error performing bulk delete:", error);
    }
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

  const handleSaveEdit = async (assessmentId: string, fields: EditFields) => {
    if (!user) return;
    // Saving the form is the student's check of the date, so it clears the review flag
    await updateDoc(getAssessmentDocRef(user.uid, semesterId, assessmentId), {
      ...fields,
      needsReview: deleteField(),
      updatedAt: new Date(),
    });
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

  const handleDeleteClick = (assessment: Assessment) => {
    setAssessmentToDelete(assessment);
    setShowDeleteModal(true);
  };

  const handleBulkStatusUpdate = async (newStatus: AssessmentStatus) => {
    if (!user || selectedRows.length === 0) return;

    try {
      for (const id of selectedRows) {
        const assessmentRef = getAssessmentDocRef(user.uid, semesterId, id);
        await updateDoc(assessmentRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      }
      setLocalAssessments((prev) =>
        prev.map((assessment) =>
          selectedRows.includes(assessment.id || "")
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

  return (
    <div className="panel-body">
      <PanelHeader
        title={title}
        summary={summary}
        actions={
          <ViewMenu
            filter={filter}
            onFilterChange={setFilter}
            sort={sort}
            onSortChange={setSort}
            hiddenSorts={hiddenSorts}
          />
        }
      />

      {/* Its own width, not the window's, decides between cards and columns (globals.css). The
          dialogs stay outside: a container would trap them. */}
      <div className="@container/list">
        {selectedRows.length > 0 && (
          <BulkActionsBar
            selectedCount={selectedRows.length}
            showBulkStatusUpdate={showBulkStatusUpdate}
            selectedStatus={selectedStatus}
            onStatusSelect={handleStatusSelect}
            onConfirmStatusUpdate={() => handleBulkStatusUpdate(selectedStatus as AssessmentStatus)}
            onCancelStatusUpdate={handleCancelStatusUpdate}
            onDeleteSelected={() => setShowBulkDeleteModal(true)}
            onClearSelection={() => setSelectedRows([])}
          />
        )}

        {groups.length === 0 ? (
          localAssessments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No assessments yet"
              description="Upload a course outline or add assessments manually to get started."
              action={
                <Button type="button" onClick={() => setActiveTab("add")}>
                  Add assessment
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ListFilter}
              title="No assessments found"
              description="Nothing matches the current filter."
            />
          )
        ) : (
          <div className="space-y-8">
            {groups.map(({ title: groupTitle, assessments: rows }, groupIndex) => (
              <section key={groupTitle ?? "all"} className="space-y-2">
                <GroupHeader
                  title={groupTitle}
                  courseColor={activeSort === "course" && groupTitle ? colorOf(groupTitle) : null}
                  count={rows.length}
                  columns={columns}
                  selectAll={
                    groupIndex === 0
                      ? { checked: allSelected, onToggle: toggleSelectAll }
                      : undefined
                  }
                />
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
                      onSave={(fields) => handleSaveEdit(assessment.id ?? "", fields)}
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
                      isSelected={selectedRows.includes(assessment.id || "")}
                      onToggleSelect={() => toggleRowSelection(assessment.id || "")}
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
                      onDeleteClick={() => handleDeleteClick(assessment)}
                    />
                  );
                })}
              </section>
            ))}
          </div>
        )}
      </div>
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setAssessmentToDelete(null);
        }}
        onConfirm={() => assessmentToDelete && handleDeleteAssessment(assessmentToDelete)}
        title="Delete assessment"
        message={`Are you sure you want to delete "${assessmentToDelete?.assignmentName}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
      <ConfirmationModal
        isOpen={showBulkDeleteModal}
        onClose={() => setShowBulkDeleteModal(false)}
        onConfirm={handleConfirmBulkDelete}
        title="Delete assessments"
        message={`Are you sure you want to delete ${selectedRows.length} selected assessment${
          selectedRows.length === 1 ? "" : "s"
        }? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default AssessmentsTable;
