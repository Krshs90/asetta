import React, { useEffect, useMemo, useState } from "react";
import { updateDoc, deleteDoc, deleteField, serverTimestamp } from "firebase/firestore";
import { ChevronsUpDown, FileText, ListFilter } from "lucide-react";
import { getAssessmentDocRef } from "../../lib/firebaseUtils";
import { useAuth } from "../../contexts/AuthContext";
import { useTab } from "../../contexts/TabContext";
import { useNow } from "../../hooks/useNow";
import { getDaysUntil } from "../../utils/dateUtils";
import { Assessment, AssessmentStatus, AssessmentsTableProps } from "../../types/assessment";
import { validateCourseName } from "../../utils/courseName";
import { coursesForEdit, matchingCourse } from "../../utils/courseSuggestions";
import { groupByProgress, matchesAssessmentFilter } from "../../utils/semesterAssessments";
import { resolveCourseColor } from "../../constants/courseColors";
import ConfirmationModal from "../common/ConfirmationModal";
import { Button } from "../ui/button";
import EmptyState from "../ui/EmptyState";
import PanelHeader from "../ui/PanelHeader";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useTableSettings } from "./assessments/useTableSettings";
import BulkActionsBar from "./assessments/BulkActionsBar";
import GroupHeader from "./assessments/GroupHeader";
import AssessmentRow from "./assessments/AssessmentRow";
import AssessmentEditRow from "./assessments/AssessmentEditRow";

// Done holds Missed too, so it isn't called Submitted. The keys are older than the labels
// and stay, so a filter stored by useTableSettings carries over.
const filterOptions = [
  { value: "all", label: "All tasks" },
  { value: "not_submitted", label: "To do" },
  { value: "submitted", label: "Done" },
];

const AssessmentsTable: React.FC<AssessmentsTableProps> = ({
  assessments,
  semesterId,
  courses,
  title = "Assessments",
  isOneCourse = false,
  courseColors,
}) => {
  const { user, displayPreferences } = useAuth();
  const { setActiveTab } = useTab();
  const [localAssessments, setLocalAssessments] = useState<Assessment[]>(assessments);

  useEffect(() => {
    setLocalAssessments(assessments);
  }, [assessments]);
  const { filter, setFilter } = useTableSettings();
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [courseError, setCourseError] = useState<string | null>(null);
  const { showDaysTillDue, showWeight, showNotes } = displayPreferences;
  const now = useNow();
  const [editFormData, setEditFormData] = useState<Assessment>({
    id: "",
    courseName: "",
    assignmentName: "",
    dueDate: "",
    dueTime: "23:59",
    status: "Not started",
    notes: "",
    weight: 0,
  });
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

  const groups = useMemo(() => {
    const { open, done } = groupByProgress(
      localAssessments.filter(({ status }) => matchesAssessmentFilter(status, filter)),
    );
    return [
      { title: "To do", assessments: open },
      { title: "Done", assessments: done },
    ].filter(({ assessments: rows }) => rows.length > 0);
  }, [localAssessments, filter]);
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
    setCourseError(null);
    setEditFormData({
      ...assessment,
      notes: assessment.notes || "",
    });
  };

  const handleCancelEdit = () => setEditingId(null);

  const handleEditFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]: name === "weight" ? parseFloat(value) || 0 : value,
    }));
  };

  const editingAssessment = assessments.find((a) => a.id === editingId);
  const editCourses = editingAssessment
    ? coursesForEdit(courses, assessments, editingAssessment)
    : courses;

  const handleSaveEdit = async (assessmentId: string) => {
    if (!user) return;
    const nameError = validateCourseName(editFormData.courseName);
    setCourseError(nameError);
    if (nameError) return;
    try {
      const assessmentRef = getAssessmentDocRef(user.uid, semesterId, assessmentId);
      const { assignmentName, dueDate, dueTime, weight, status } = editFormData;
      // An untouched name is saved as it is, even when another course is spelled almost the same
      const courseName =
        editFormData.courseName === editingAssessment?.courseName
          ? editFormData.courseName
          : (matchingCourse(editCourses, editFormData.courseName) ??
            editFormData.courseName.trim());
      // Only the fields the row edits: the rules refuse the rest of the row's data (its `id`).
      // Saving the edit row is the student's check of the date, so it clears the review flag.
      await updateDoc(assessmentRef, {
        courseName,
        assignmentName,
        dueDate,
        dueTime,
        weight,
        status,
        needsReview: deleteField(),
        updatedAt: new Date(),
      });
      setEditingId(null);
    } catch (error) {
      console.error("Error updating assessment:", error);
    }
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
    <div className="p-4 sm:p-6">
      <PanelHeader
        title={title}
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                className="w-full justify-between sm:w-auto sm:min-w-44"
                aria-label="Filter assessments"
              >
                <span className="min-w-0 truncate">
                  {filterOptions.find((option) => option.value === filter)?.label ?? "All tasks"}
                </span>
                <ChevronsUpDown className="text-muted-foreground" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {filterOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  data-selected={filter === option.value}
                  onSelect={() => setFilter(option.value)}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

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
            <section key={groupTitle} className="space-y-2">
              <GroupHeader
                title={groupTitle}
                count={rows.length}
                showWeight={showWeight}
                selectAll={
                  groupIndex === 0 ? { checked: allSelected, onToggle: toggleSelectAll } : undefined
                }
              />
              {rows.map((assessment) => {
                const daysTillDue = getDaysTillDue(
                  assessment.dueDate,
                  assessment.dueTime,
                  assessment.status,
                );
                return editingId === assessment.id ? (
                  <AssessmentEditRow
                    key={`editing-${assessment.id}`}
                    isSelected={selectedRows.includes(assessment.id || "")}
                    onToggleSelect={() => toggleRowSelection(assessment.id || "")}
                    editFormData={editFormData}
                    onFieldChange={handleEditFormChange}
                    onCourseChange={(courseName) =>
                      setEditFormData((prev) => ({ ...prev, courseName }))
                    }
                    courses={editCourses}
                    courseColors={courseColors}
                    courseError={courseError}
                    onStatusChange={(value) =>
                      setEditFormData((prev) => ({ ...prev, status: value }))
                    }
                    onSave={() => assessment.id && handleSaveEdit(assessment.id)}
                    onCancel={handleCancelEdit}
                    showWeight={showWeight}
                  />
                ) : (
                  <AssessmentRow
                    key={assessment.id}
                    assessment={assessment}
                    semesterId={semesterId}
                    courseColor={
                      isOneCourse
                        ? null
                        : resolveCourseColor(
                            courseColors[assessment.courseName],
                            assessment.courseName,
                          )
                    }
                    now={now}
                    daysTillDue={daysTillDue}
                    isSelected={selectedRows.includes(assessment.id || "")}
                    onToggleSelect={() => toggleRowSelection(assessment.id || "")}
                    showWeight={showWeight}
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
