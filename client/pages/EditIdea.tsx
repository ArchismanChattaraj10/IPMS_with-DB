import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Label } from "../components/ui/label.tsx";
import { cn } from "../lib/utils.ts";
import { IdeaCategory, PartnerName, Idea } from "../../shared/types.ts";
// import { partnerNames } from "../../shared/demo-data.ts";
import DocumentUpload from "../components/DocumentUpload.tsx";
import { DocumentFile } from "../../shared/types.ts";
import { updateIdeaAPI } from "../services/ideaService.ts";
import { toast } from "../hooks/use-toast.ts";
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
  Edit,
} from "lucide-react";
import { Textarea } from "../components/ui/textarea.tsx";

const partnerNames: PartnerName[] = [
  "Partner A",
  "Partner B",
  "Partner C",
  "Partner D",
  "Partner E",
];

const EditIdea: React.FC = () => {
  const { user } = useAuth();
  const { ideas, refreshData } = useData();
  const navigate = useNavigate();
  const { ideaId } = useParams<{ ideaId: string }>();

  const [formData, setFormData] = useState({
    title: "",
    category: "" as IdeaCategory | "",
    partnerName: "" as PartnerName | "",
    roi: "",
    roiOfIdea: "",
    specialNotes: "",
    expectedDateOfDelivery: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState<"save" | "submit" | null>(null);
  // DocumentUpload returns Shared DocumentFile wrapper objects
  const [uploadedFiles, setUploadedFiles] = useState<DocumentFile[]>([]);
  const [currentIdea, setCurrentIdea] = useState<Idea | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

  // Load the idea for editing
  useEffect(() => {
    const loadIdea = () => {
      if (!ideaId) {
        navigate("/ideas");
        return;
      }

      const idea = ideas.find((i) => i.id === ideaId);
      if (!idea) {
        toast({
          title: "Idea not found",
          description: "The idea you're trying to edit could not be found.",
          variant: "destructive",
        });
        navigate("/ideas");
        return;
      }

      // Check if user owns this idea
      if (idea.createdBy !== user.id) {
        toast({
          title: "Access denied",
          description: "You can only edit your own ideas.",
          variant: "destructive",
        });
        navigate("/ideas");
        return;
      }

      // Check if idea can be edited (only in conceptualization stage)
      if (idea.status !== "Ideas in Conceptualization") {
        toast({
          title: "Cannot edit idea",
          description:
            "Ideas can only be edited while in conceptualization stage.",
          variant: "destructive",
        });
        navigate("/ideas");
        return;
      }

      setCurrentIdea(idea);
      setFormData({
        title: idea.title,
        category: idea.category,
        partnerName: idea.partnerName,
        roi: idea.roi,
        roiOfIdea: idea.roiOfIdea,
        specialNotes: idea.specialNotes || "",
        expectedDateOfDelivery: idea.expectedDateOfDelivery
          ? new Date(idea.expectedDateOfDelivery).toISOString().split("T")[0]
          : "",
      });
      setIsLoading(false);
    };

    loadIdea();
  }, [ideaId, ideas, user.id, navigate]);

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

    if (!currentIdea) return;

    setIsSubmitting(true);
    setSubmitMode(mode);

    try {
      const updatedIdea: Partial<Idea> = {
        title: formData.title,
        // cast to any to satisfy strict shared types; validated above
        category: formData.category as any,
        partnerName: formData.partnerName as any,
        roi: formData.roi,
        roiOfIdea: formData.roiOfIdea,
        specialNotes: formData.specialNotes,
        expectedDateOfDelivery: new Date(formData.expectedDateOfDelivery),
        expectedEndDate: new Date(formData.expectedDateOfDelivery), // For backward compatibility
        benefitDescription: formData.roi, // For backward compatibility
        detailedDescription: formData.roiOfIdea, // For backward compatibility
        additionalRequirements: formData.specialNotes, // For backward compatibility
      };

      // If submitting, change status
      if (mode === "submit") {
        updatedIdea.status = "Approach Notes Awaited";
        updatedIdea.currentStage = "Review & Approach Note Creation";
        updatedIdea.stageHistory = {
          ...currentIdea.stageHistory,
          "Idea Creation": {
            startDate:
              currentIdea.stageHistory["Idea Creation"]?.startDate ||
              new Date(),
            endDate: new Date(),
          },
          "Review & Approach Note Creation": {
            startDate: new Date(),
          },
        };

        // Auto-assign to PMO if submitting
        const pmoUsers = ideas
          .map((i) => i.assignedToPMO)
          .filter((id): id is string => !!id);
        if (pmoUsers.length > 0) {
          const randomIndex = Math.floor(Math.random() * pmoUsers.length);
          updatedIdea.assignedToPMO = pmoUsers[randomIndex];
        }
      }

  await updateIdeaAPI(currentIdea.id, updatedIdea);
      await refreshData(user.id);

      setIsSubmitting(false);
      setSubmitMode(null);

      // Show success message
      toast({
        title: mode === "save" ? "Changes Saved" : "Idea Updated & Submitted",
        description:
          mode === "save"
            ? `Your changes to "${formData.title}" have been saved successfully.`
            : `"${formData.title}" has been updated and submitted for PMO review!`,
      });

      // Navigate back to My Ideas
      navigate("/ideas");
    } catch (error) {
      console.error("Error updating idea:", error);
      setIsSubmitting(false);
      setSubmitMode(null);

      toast({
        title: "Error",
        description: "Failed to update idea. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-16">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 animate-pulse" />
            <span className="text-lg">Loading idea for editing...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!currentIdea) {
    return null; // Already handled in useEffect
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/ideas")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to My Ideas
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              <Edit className="w-8 h-8 text-indigo-600" />
              Edit Idea
            </h1>
            <p className="text-muted-foreground">
              Update your idea details and resubmit for review
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="bg-blue-50 text-blue-700 border-blue-300"
        >
          ID: {currentIdea.interactionId}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Idea Details</CardTitle>
              <CardDescription>
                Update the comprehensive information about your idea.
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
                  {formData.roi.length}/200 characters recommended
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
                  {formData.roiOfIdea.length}/500 characters recommended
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

          {/* Action Buttons */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  onClick={() => {
                    console.log("Save Changes button clicked");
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
                      Save Changes
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    console.log("Update & Submit button clicked");
                    handleSubmit("submit");
                  }}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting && submitMode === "submit" ? (
                    <>
                      <Clock className="mr-2 h-4 w-4 animate-pulse" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Update & Submit for Review
                    </>
                  )}
                </Button>
              </div>

              <Alert className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Save Changes:</strong> Your updates will be saved as a
                  draft in "Ideas in Conceptualization" stage.
                  <br />
                  <strong>Update & Submit:</strong> Your updated idea will be
                  sent to Business PMO for approach note creation.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                Current Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                  <Lightbulb className="w-3 h-3 mr-1" />
                  Ideas in Conceptualization
                </Badge>
                <p className="text-sm text-muted-foreground">
                  This idea is in draft mode and can be edited.
                </p>
              </div>

              <div className="pt-4 border-t space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  <span className="font-medium">Created:</span>
                  <span>
                    {new Date(
                      currentIdea.stageHistory["Idea Creation"]?.startDate ||
                        new Date(),
                    ).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-4 h-4 text-purple-500" />
                  <span className="font-medium">Current Partner:</span>
                  <span>{currentIdea.partnerName}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Guidelines */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                Edit Guidelines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                <span>Only ideas in conceptualization stage can be edited</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                <span>Save changes to keep the idea as draft</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                <span>Submit to move to PMO review stage</span>
              </div>
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <span>Once submitted, the idea cannot be edited again</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EditIdea;
