import React, { useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { useOnboarding } from "../../../contexts/OnboardingContext";
import { StepNavigation } from "../ui/StepNavigation";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { db } from "../../../lib/firestore";
import { collection, addDoc, query, orderBy, limit, getDocs } from "firebase/firestore";

export function SemesterStep() {
  const { user, profile } = useAuth();
  const firstName = (profile.displayName || user?.displayName || "").trim().split(/\s+/)[0];
  const { state, updateSemesterData, setCreatedSemesterId, setError, nextStep } = useOnboarding();
  const [formData, setFormData] = useState({
    name: state.semesterData.name || "",
    startDate: state.semesterData.startDate || "",
    endDate: state.semesterData.endDate || "",
  });
  const [isCreating, setIsCreating] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);
    updateSemesterData(newFormData);

    if (field === "name" && state.error) {
      setError(null);
    }
  };

  const createSemester = async () => {
    if (!user || !formData.name.trim()) return;

    try {
      setIsCreating(true);
      setError(null);

      const semesterName = formData.name.trim();
      const semColRef = collection(db, "users", user.uid, "semesters");

      const existingQuery = query(semColRef, orderBy("name"));
      const existingSnapshot = await getDocs(existingQuery);
      const exists = existingSnapshot.docs.some(
        (doc) => doc.data().name.toLowerCase() === semesterName.toLowerCase(),
      );

      if (exists) {
        setError(`Semester "${semesterName}" already exists. Please choose a different name.`);
        setIsCreating(false);
        return;
      }

      const orderQuery = query(semColRef, orderBy("order", "desc"), limit(1));
      const orderSnapshot = await getDocs(orderQuery);
      const currentHighestOrder = orderSnapshot.docs[0]?.data()?.order ?? -1;

      const semesterData = {
        name: semesterName,
        createdAt: new Date(),
        order: currentHighestOrder + 1,
        ...(formData.startDate && { startDate: formData.startDate }),
        ...(formData.endDate && { endDate: formData.endDate }),
      };

      const docRef = await addDoc(semColRef, semesterData);
      setCreatedSemesterId(docRef.id);

      setIsCreating(false);
      nextStep();
    } catch (error) {
      console.error("Error creating semester:", error);
      setError("Failed to create semester. Please try again.");
      setIsCreating(false);
    }
  };

  const canContinue = formData.name.trim() !== "";

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-title text-foreground">
          {firstName ? `Welcome, ${firstName}` : "Welcome to Asetta"}
        </h1>
        <p className="text-muted-foreground">Start with the semester you&apos;re in.</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-1.5">
          <Label htmlFor="semesterName">Semester name</Label>
          <Input
            id="semesterName"
            type="text"
            value={formData.name}
            onChange={(e) => handleInputChange("name", e.target.value)}
            placeholder="Fall 2026"
            required
          />
        </div>
      </div>

      <StepNavigation
        canGoNext={canContinue}
        nextLabel={state.createdSemesterId ? "Continue" : "Create semester"}
        onNext={state.createdSemesterId ? undefined : createSemester}
        isLoading={isCreating}
      />
    </div>
  );
}
