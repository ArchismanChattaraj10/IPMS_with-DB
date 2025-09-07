import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { validateForm, commonRules } from "../lib/validation.ts";
import LoadingSpinner from "../components/LoadingSpinner.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Label } from "../components/ui/label.tsx";
import { Textarea } from "../components/ui/textarea.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card.tsx";
import { Alert, AlertDescription } from "../components/ui/alert.tsx";
import { Badge } from "../components/ui/badge.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.tsx";
import {
  Lightbulb,
  Save,
  Send,
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  Clock,
  Calendar,
  Building2,
  FileText,
} from "lucide-react";
import { cn, formatDate } from "../lib/utils.ts";
import { IdeaCategory, PartnerName } from "../../shared/types.ts";
// import { getIdeasByUser, partnerNames } from "../../shared/demo-data.ts";
import DocumentUpload from "../components/DocumentUpload.tsx";

// Define partnerNames array (replace with actual partner names as needed)
const partnerNames: PartnerName[] = [
  "Partner A",
  "Partner B",
  "Partner C",
  "Partner D",
  "Partner E",
];
import { DocumentFile } from "../../shared/types.ts";
import { updateIdeaAPI, CreateIdeaRequest } from "../services/ideaService.ts";
import { toast } from "../hooks/use-toast.ts";

const CreateIdea: React.FC = () => {
  const { user } = useAuth();
  const { createIdea, isLoading: dataLoading, refreshData } = useData();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    category: "" as IdeaCategory | "",
    partnerName: "" as PartnerName | "",
    roi: "", // Changed from benefitDescription
    roiOfIdea: "", // Changed from detailedDescription
    specialNotes: "", // Changed from additionalRequirements
    freezePoint: "", // New field
    expectedDateOfDelivery: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // New field
    expectedEndDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // 90 days from now - keeping for compatibility
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState<"save" | "submit" | null>(null);
  // DocumentUpload returns Shared DocumentFile wrapper objects
  const [uploadedFiles, setUploadedFiles] = useState<DocumentFile[]>([]);

  if (!user) return null;

  const categories: IdeaCategory[] = [
    "Process Integration with Partner",
    "Configuration Changes",
    "Product Configuration",
    "Compliance & KYC Requirements",
    "Policy Issuance & Claims",
    "Payments & Finance",
    "Customer Service & CRM (BALIC & Partner)",
    "MIS, Data Requirement & Reporting Parameters",
    "Document Handling",
    "UI / UX / Wireframe / VD",
    "UAT, SIT & Prod Deployment",
    "Issues & Bugs",
  ];

  const validateForm = (isSubmit: boolean = false) => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Idea title is required";
    } else if (formData.title.length < 5) {
      newErrors.title = "Title must be at least 5 characters long";
    }

    if (isSubmit && !formData.category) {
      newErrors.category = "Category is required for submission";
    }

    if (isSubmit && !formData.partnerName) {
      newErrors.partnerName = "Partner name is required for submission";
    }

    if (!formData.roi.trim()) {
      newErrors.roi = "ROI is required";
    } else if (formData.roi.length < 20) {
      newErrors.roi = "ROI must be at least 20 characters long";
    }

    if (!formData.roiOfIdea.trim()) {
      newErrors.roiOfIdea = "ROI of the idea is required";
    } else if (formData.roiOfIdea.length < 50) {
      newErrors.roiOfIdea =
        "ROI of the idea must be at least 50 characters long";
    }

    if (!formData.expectedDateOfDelivery) {
      newErrors.expectedDateOfDelivery =
        "Expected date of delivery is required";
    } else {
      const selectedDate = new Date(formData.expectedDateOfDelivery);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate <= today) {
        newErrors.expectedDateOfDelivery =
          "Expected date of delivery must be in the future";
      }
    }

    // Validate document upload - now mandatory
    if (uploadedFiles.length === 0) {
      newErrors.documents = "At least one supporting document is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (mode: "save" | "submit") => {
    console.log("handleSubmit called with mode:", mode);
    console.log("Current form data:", formData);

    const isValid = validateForm(mode === "submit");
    console.log("Form validation result:", isValid);

    if (!isValid) {
      console.log("Form validation failed, errors:", errors);

      // Show validation error toast
      const errorMessages = Object.values(errors);
      toast({
        title: "Validation Error",
        description: `Please fix the following issues: ${errorMessages.join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitMode(mode);

    try {
      // Create the idea using the live data service
      const ideaData = {
        title: formData.title,
        // cast to any to satisfy strict shared types; validated above
        category: formData.category as any,
        partnerName: formData.partnerName as any,
        roi: formData.roi,
        roiOfIdea: formData.roiOfIdea,
        benefitDescription: formData.roi,
        detailedDescription: formData.roiOfIdea,
        specialNotes: formData.specialNotes,
        additionalRequirements: formData.specialNotes,
        freezePoint: formData.freezePoint || "Development Complete",
        expectedDateOfDelivery: new Date(formData.expectedDateOfDelivery),
        expectedEndDate: new Date(formData.expectedDateOfDelivery),
      };

  const newIdea = await createIdea(ideaData, user.id, mode === "submit");

      // If files were uploaded, persist them as stageAttachments so Idea Details shows them
      if (uploadedFiles && uploadedFiles.length > 0) {
        try {
          const stamped = uploadedFiles.map((f) => ({
            ...f,
            uploadedAt: f.uploadedAt || new Date(),
            uploadedBy: f.uploadedBy || user.id,
            ownerRole: f.ownerRole || user.role,
          }));

          await updateIdeaAPI(newIdea.id, {
            stageAttachments: [
              {
                stage: "Review & Approach Note Creation",
                files: stamped,
                addedAt: new Date(),
                addedBy: user.id,
                ownerLabel: "PMO",
              },
            ],
          } as any);

          // Ensure UI refresh
          await refreshData();
        } catch (e) {
          console.error("Failed to persist uploaded files on idea creation", e);
        }
      }

      // Show success message
      toast({
        title: mode === "save" ? "Draft Saved" : "Idea Submitted",
        description:
          mode === "save"
            ? `Idea "${formData.title}" saved as draft! ID: ${newIdea.interactionId}`
            : `Idea "${formData.title}" submitted for PMO review! ID: ${newIdea.interactionId}`,
      });

      setIsSubmitting(false);
      setSubmitMode(null);

      // Navigate back to dashboard
      navigate("/dashboard");
    } catch (error) {
      console.error("Error creating idea:", error);
      setIsSubmitting(false);
      setSubmitMode(null);

      toast({
        title: "Error",
        description: "Failed to save idea. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              <Lightbulb className="w-8 h-8 text-indigo-600" />
              Create New Idea
            </h1>
            <p className="text-muted-foreground">
              Submit your innovative concepts for Business PMO review and
              potential implementation.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Idea Details</CardTitle>
              <CardDescription>
                Provide comprehensive information about your idea for Business
                PMO review.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">
                  Idea Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  placeholder="Enter a clear, descriptive title for your idea"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className={cn(errors.title && "border-destructive")}
                />
                {errors.title && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.title}
                  </p>
                )}
              </div>

              {/* Category and Partner Name */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="category">
                    Category <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: IdeaCategory) =>
                      setFormData((prev) => ({ ...prev, category: value }))
                    }
                  >
                    <SelectTrigger
                      className={cn(errors.category && "border-destructive")}
                    >
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="partner">
                    Partner Name <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.partnerName}
                    onValueChange={(value: PartnerName) =>
                      setFormData((prev) => ({ ...prev, partnerName: value }))
                    }
                  >
                    <SelectTrigger
                      className={cn(errors.partnerName && "border-destructive")}
                    >
                      <SelectValue placeholder="Select partner organization" />
                    </SelectTrigger>
                    <SelectContent>
                      {partnerNames.map((partner) => (
                        <SelectItem key={partner} value={partner}>
                          {partner}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.partnerName && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.partnerName}
                    </p>
                  )}
                </div>
              </div>

              {/* ROI */}
              <div className="space-y-2">
                <Label htmlFor="roi">
                  ROI <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="roi"
                  placeholder="Describe the return on investment and value this idea will provide to the business or customers"
                  value={formData.roi}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      roi: e.target.value,
                    }))
                  }
                  className={cn(
                    "min-h-[100px]",
                    errors.roi && "border-destructive",
                  )}
                />
                {errors.roi && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.roi}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formData.roi.length}/200 characters recommended (Min 20 characters)
                </p>
              </div>

              {/* Detailed Description */}
              <div className="space-y-2">
                <Label htmlFor="roiOfIdea">
                  Detailed Description{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="roiOfIdea"
                  placeholder="Provide a comprehensive explanation of your idea, including technical details, implementation approach, and expected outcomes"
                  value={formData.roiOfIdea}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      roiOfIdea: e.target.value,
                    }))
                  }
                  className={cn(
                    "min-h-[150px]",
                    errors.roiOfIdea && "border-destructive",
                  )}
                />
                {errors.roiOfIdea && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.roiOfIdea}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formData.roiOfIdea.length}/500 characters recommended (Min 50 characters)
                </p>
              </div>

              {/* Special Notes */}
              <div className="space-y-2">
                <Label htmlFor="specialNotes">Special Notes</Label>
                <Textarea
                  id="specialNotes"
                  placeholder="Any special notes, dependencies, or considerations (optional)"
                  value={formData.specialNotes}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      specialNotes: e.target.value,
                    }))
                  }
                  className="min-h-[100px]"
                />
              </div>

              {/* Expected Date of Delivery */}
              <div className="space-y-2">
                <Label htmlFor="expectedDateOfDelivery">
                  Expected Date of Delivery{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="expectedDateOfDelivery"
                  type="date"
                  value={formData.expectedDateOfDelivery}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      expectedDateOfDelivery: e.target.value,
                    }))
                  }
                  className={cn(
                    errors.expectedDateOfDelivery && "border-destructive",
                  )}
                  min={new Date().toISOString().split("T")[0]} // Prevent backdated entries
                />
                {errors.expectedDateOfDelivery && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.expectedDateOfDelivery}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Final delivery date for the complete implementation
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Document Upload - MVP1 Feature */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Supporting Documents
                <span className="text-destructive ml-1">*</span>
              </CardTitle>
              <CardDescription>
                Upload relevant documents to support your idea proposal
                (required)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DocumentUpload
                maxFiles={5}
                maxSizePerFile={10 * 1024 * 1024} // 10MB
                onFilesChange={(files: DocumentFile[]) => {
                  setUploadedFiles(files);
                }}
              />
              {errors.documents && (
                <p className="text-sm text-destructive flex items-center gap-1 mt-2">
                  <AlertCircle className="w-3 h-3" />
                  {errors.documents}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  onClick={() => {
                    console.log("Save as Draft button clicked");
                    handleSubmit("save");
                  }}
                  variant="outline"
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting && submitMode === "save" ? (
                    <>
                      <Clock className="mr-2 h-4 w-4 animate-pulse" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save as Draft
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    console.log("Submit for PMO Review button clicked");
                    handleSubmit("submit");
                  }}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting && submitMode === "submit" ? (
                    <>
                      <Clock className="mr-2 h-4 w-4 animate-pulse" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Submit for PMO Review
                    </>
                  )}
                </Button>
              </div>

              <Alert className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Save as Draft:</strong> Your idea will be saved in
                  "Ideas in Conceptualization" stage.
                  <br />
                  <strong>Submit for Review:</strong> Your idea will be sent to
                  Business PMO for approach note creation.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Sidebar content removed per user request */}
        </div>
      </div>
    </div>
  );
};

export default CreateIdea;
