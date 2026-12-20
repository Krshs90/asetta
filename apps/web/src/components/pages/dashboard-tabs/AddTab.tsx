import { memo } from "react";
import { GraduationCap } from "lucide-react";
import { TabComponentProps } from "../../../types/dashboard";
import AddAssessmentForm from "../../forms/AddAssessmentForm";
import UploadForm from "../../forms/UploadForm";
import EmptyState from "../../ui/EmptyState";
import PanelHeader from "../../ui/PanelHeader";

const AddTab = memo(function AddTab({ data, urlSemesterId }: TabComponentProps) {
  const { selectedSemesterId, availableCourses, courseColors } = data;

  return (
    <div>
      {selectedSemesterId ? (
        <div className="p-4 sm:p-6">
          <PanelHeader title="Add assessments" />

          <section aria-labelledby="upload-heading">
            <h3 id="upload-heading" className="text-heading text-foreground">
              From a course outline
            </h3>
            <p className="mt-1 mb-4 text-muted-foreground">
              Upload the PDF and every assessment in it is added for you to check.
            </p>
            <UploadForm semesterId={selectedSemesterId} />
          </section>

          <section aria-labelledby="manual-heading" className="mt-10 border-t border-border pt-8">
            <h3 id="manual-heading" className="mb-4 text-heading text-foreground">
              One at a time
            </h3>
            <AddAssessmentForm
              semesterId={selectedSemesterId}
              courses={availableCourses}
              courseColors={courseColors}
            />
          </section>
        </div>
      ) : (
        <EmptyState
          icon={GraduationCap}
          title={urlSemesterId ? "Semester not found" : "No semester selected"}
          description={
            urlSemesterId
              ? "Check the URL or head back to your dashboard."
              : "Select a semester above to add assessments."
          }
        />
      )}
    </div>
  );
});

export default AddTab;
