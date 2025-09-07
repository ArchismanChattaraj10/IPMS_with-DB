import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card.tsx";
import { Button } from "../components/ui/button.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar.tsx";
import { Input } from "../components/ui/input.tsx";
import { cn } from "../lib/utils.ts";
import { toast } from "../hooks/use-toast.ts";
import ApprovalDialog from "../components/ApprovalDialog.tsx";
import { updateIdeaAPI } from "../services/ideaService.ts";
import { Idea, ReworkReason, IdeaStatus } from "../../shared/types.ts";
import {
  Clock,
  FileText,
  Calendar,
  User,
  Building2,
  AlertCircle,
  CheckCircle,
  RotateCcw,
  RefreshCw,
  Search,
  Filter,
  TrendingUp,
  Eye,
  Zap,
  Target,
  ChevronRight,
  History,
  Bell,
  Star,
} from "lucide-react";
// Removed duplicate/broken icon import block
// Removed duplicate/incorrect imports

const ApprovalsPending: React.FC = () => {
  const { user } = useAuth();
  const { ideas, refreshData, isLoading } = useData();
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPriority, setFilterPriority] = useState<
    "all" | "high" | "normal"
  >("all");

  if (!user) return null;

  // Utility functions
  const formatDate = (date: any) => {
    if (!date) return "N/A";
    try {
      const dateObj = date instanceof Date ? date : new Date(date);
      return dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Invalid Date";
    }
  };

  const getExpectedEndDate = (idea: Idea) => {
    return idea.expectedEndDate;
  };

  const getAgingDays = (idea: Idea) => {
    const submissionDate = idea.stageHistory["Signoff"]?.startDate;
    if (!submissionDate) return 0;

    const now = new Date();
    const diffTime = now.getTime() - new Date(submissionDate).getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const getPMOUser = (idea: Idea) => {
    if (!idea.assignedToPMO) return null;
  // Use context/service to get user by ID if needed
  return null;
  };

  const getPriorityBadge = (agingDays: number) => {
    if (agingDays > 5) {
      return {
        text: "Critical",
        color: "bg-red-100 text-red-800 border-red-300",
        icon: "🚨",
      };
    } else if (agingDays > 3) {
      return {
        text: "High",
        color: "bg-yellow-100 text-yellow-800 border-yellow-300",
        icon: "⚠️",
      };
    } else {
      return {
        text: "Normal",
        color: "bg-blue-100 text-blue-800 border-blue-300",
        icon: "📋",
      };
    }
  };

  // Get ideas with approach notes awaiting SAM approval
  const allPendingApprovals = ideas.filter(
    (idea) =>
      idea.status === "Approval Pending" &&
      (idea.createdBy === user.id ||
        ((user.role === "Sales Account Manager" || user.role === "Business PMO") && idea.approachNote)),
  );

  // Apply search and filter
  const pendingApprovals = allPendingApprovals.filter((idea) => {
    const matchesSearch =
      idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      idea.interactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      idea.partnerName.toLowerCase().includes(searchTerm.toLowerCase());

    if (filterPriority === "all") return matchesSearch;

    const agingDays = getAgingDays(idea);
    const isHighPriority = agingDays > 3;

    return (
      matchesSearch &&
      ((filterPriority === "high" && isHighPriority) ||
        (filterPriority === "normal" && !isHighPriority))
    );
  });

  const handleApprove = async (comment?: string, attachments?: File[]) => {
    if (!selectedIdea) return;

    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Update idea status to Approved and create approval history
      // If attachments provided, stamp them with uploader metadata and add as a SAM stageAttachment
      const samStageAttachment = attachments && attachments.length > 0
        ? {
            stage: "Signoff",
            files: (attachments as any[]).map((f) => ({
              ...f,
              uploadedAt: f.uploadedAt || new Date(),
              uploadedBy: user.id,
              ownerRole: "Sales Account Manager",
            })),
            addedAt: new Date(),
            addedBy: user.id,
            ownerLabel: "SAM",
          }
        : null;

      const updatedIdea = {
        ...selectedIdea,
        status: "Conceptualization Completed" as IdeaStatus,
  currentStage: ("JIRA CR Creation" as any),
        jiraTicketId: `PROJ-${Math.floor(Math.random() * 9000) + 1000}`,
        jiraCreateDate: new Date(),
        jiraStatus: "BRD Walkthrough" as const,
        stageHistory: {
          ...selectedIdea.stageHistory,
          Signoff: {
            startDate:
              selectedIdea.stageHistory["Signoff"]?.startDate || new Date(),
            endDate: new Date(),
          },
          "JIRA CR Creation": {
            startDate: new Date(),
            endDate: new Date(),
          },
          "CR Tracking": {
            startDate: new Date(),
          },
        },
        approvalHistory: [
          ...(selectedIdea.approvalHistory || []),
          {
            id: `approval-${Date.now()}`,
            action: "approved" as const,
            createdBy: user.id,
            createdAt: new Date(),
            comment,
            approachNoteVersion: selectedIdea.approachNote?.version || 1,
          },
        ],
        // Merge any new stage attachments (SAM) with existing ones
        stageAttachments: [
          ...(selectedIdea.stageAttachments || []),
          ...(samStageAttachment ? [samStageAttachment] : []),
        ],
      };

  await updateIdeaAPI(selectedIdea.id, updatedIdea);
      await refreshData(user.id);

      toast({
        title: "🎉 Idea Approved Successfully!",
        description: `JIRA CR ${updatedIdea.jiraTicketId} has been created for "${selectedIdea.title}". The implementation team has been notified.`,
      });

      setIsSubmitting(false);
      setSelectedIdea(null);
    } catch (error) {
      console.error("Error approving idea:", error);
      toast({
        title: "Error",
        description: "Failed to approve idea. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  const handleRework = async (
    reason: ReworkReason,
    details: string,
    comment?: string,
    attachments?: File[],
  ) => {
    if (!selectedIdea) return;

    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Update idea status to Rework Required and send back to PMO
      // Stamp SAM-provided rework attachments similar to approval attachments
      const samStageAttachment = attachments && attachments.length > 0
        ? {
            stage: "Signoff",
            files: (attachments as any[]).map((f) => ({
              ...f,
              uploadedAt: f.uploadedAt || new Date(),
              uploadedBy: user.id,
              ownerRole: "Sales Account Manager",
            })),
            addedAt: new Date(),
            addedBy: user.id,
            ownerLabel: "SAM",
          }
        : null;

      const updatedIdea = {
        ...selectedIdea,
        status: "Approach Notes Awaited" as IdeaStatus,
  currentStage: ("Review & Approach Note Creation" as any),
        stageHistory: {
          ...selectedIdea.stageHistory,
          Signoff: {
            startDate:
              selectedIdea.stageHistory["Signoff"]?.startDate || new Date(),
            endDate: new Date(),
          },
          "Review & Approach Note Creation": {
            startDate: new Date(), // Reset to start rework
          },
        },
        approvalHistory: [
          ...(selectedIdea.approvalHistory || []),
          {
            id: `approval-${Date.now()}`,
            action: "rework_requested" as const,
            createdBy: user.id,
            createdAt: new Date(),
            comment: `${reason}: ${details}${comment ? ` - ${comment}` : ""}`,
            approachNoteVersion: selectedIdea.approachNote?.version || 1,
          },
        ],
        // Attach any SAM files as stage attachments for PMO to review
        stageAttachments: [
          ...(selectedIdea.stageAttachments || []),
          ...(samStageAttachment ? [samStageAttachment] : []),
        ],
      };

  await updateIdeaAPI(selectedIdea.id, updatedIdea);
      await refreshData(user.id);

      toast({
        title: "🔄 Rework Requested",
        description: `Rework feedback has been sent to the PMO team for "${selectedIdea.title}". They will revise the approach note based on your comments.`,
      });

      setIsSubmitting(false);
      setSelectedIdea(null);
    } catch (error) {
      console.error("Error requesting rework:", error);
      toast({
        title: "Error",
        description: "Failed to request rework. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  const highPriorityCount = allPendingApprovals.filter(
    (idea) => getAgingDays(idea) > 3,
  ).length;
  const thisWeekCount = allPendingApprovals.filter((idea) => {
    const submissionDate = idea.stageHistory["Signoff"]?.startDate;
    if (!submissionDate) return false;
    const daysDiff = getAgingDays(idea);
    return daysDiff <= 7;
  }).length;

  return (
    <div className="space-y-8">
      {/* Header with Enhanced Design */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 p-8 text-white shadow-2xl">
        <div className="relative z-10 flex items-center justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight">
                  Approvals Pending
                </h1>
                <p className="text-white/90 text-lg">
                  Review and approve approach notes from the Business PMO team
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg backdrop-blur-sm">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold">
                  {allPendingApprovals.length} Total Pending
                </span>
              </div>

              {highPriorityCount > 0 && (
                <div className="flex items-center gap-2 bg-red-500/30 px-4 py-2 rounded-lg backdrop-blur-sm border border-red-300/30">
                  <Clock className="w-5 h-5" />
                  <span className="font-semibold">
                    {highPriorityCount} High Priority
                  </span>
                </div>
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            size="lg"
            onClick={() => refreshData(user.id)}
            disabled={isLoading}
            className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm"
          >
            <RefreshCw
              className={cn("w-5 h-5 mr-2", isLoading && "animate-spin")}
            />
            Refresh
          </Button>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24" />
      </div>

      {/* Enhanced Summary Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700">
              Total Pending
            </CardTitle>
            <div className="p-2 bg-orange-100 rounded-lg">
              <AlertCircle className="h-5 w-5 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-900 mb-1">
              {allPendingApprovals.length}
            </div>
            <p className="text-sm text-orange-600">
              Ideas awaiting your approval
            </p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-orange-500" />
              <span className="text-xs text-orange-500 font-medium">
                Action required
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-700">
              High Priority
            </CardTitle>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="h-5 w-5 text-yellow-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-900 mb-1">
              {highPriorityCount}
            </div>
            <p className="text-sm text-yellow-600">Aging more than 3 days</p>
            <div className="flex items-center gap-1 mt-2">
              <Bell className="w-3 h-3 text-yellow-500" />
              <span className="text-xs text-yellow-500 font-medium">
                Urgent attention
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700">
              This Week
            </CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900 mb-1">
              {thisWeekCount}
            </div>
            <p className="text-sm text-blue-600">Submitted this week</p>
            <div className="flex items-center gap-1 mt-2">
              <Star className="w-3 h-3 text-blue-500" />
              <span className="text-xs text-blue-500 font-medium">
                Recent submissions
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="border-0 shadow-lg">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <CardTitle>Approach Notes Awaiting Review</CardTitle>
                <CardDescription>
                  Review, approve, or request rework on approach notes created
                  by the PMO team
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Search and Filter Bar */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by idea title, interaction ID, or partner name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                aria-label="Filter by priority"
                value={filterPriority}
                onChange={(e) =>
                  setFilterPriority(e.target.value as "all" | "high" | "normal")
                }
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority Only</option>
                <option value="normal">Normal Priority Only</option>
              </select>
            </div>
          </div>

          {/* Results */}
          {pendingApprovals.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-12 h-12 text-green-500" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                {searchTerm || filterPriority !== "all"
                  ? "No matching results"
                  : "All caught up!"}
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                {searchTerm || filterPriority !== "all"
                  ? "Try adjusting your search terms or filters to find what you're looking for."
                  : "No approach notes are currently waiting for your approval. Great work staying on top of things!"}
              </p>
              {(searchTerm || filterPriority !== "all") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterPriority("all");
                  }}
                  className="mt-4"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {pendingApprovals.map((idea) => {
                const pmoUser = getPMOUser(idea);
                const agingDays = getAgingDays(idea);
                const priority = getPriorityBadge(agingDays);

                return (
                  <Card
                    key={idea.id}
                    className={cn(
                      "border-l-4 transition-all duration-300 hover:shadow-lg cursor-pointer",
                      agingDays > 5
                        ? "border-l-red-500 bg-gradient-to-r from-red-50/50 to-transparent hover:from-red-50 hover:to-red-25"
                        : agingDays > 3
                          ? "border-l-yellow-500 bg-gradient-to-r from-yellow-50/50 to-transparent hover:from-yellow-50 hover:to-yellow-25"
                          : "border-l-blue-500 bg-gradient-to-r from-blue-50/50 to-transparent hover:from-blue-50 hover:to-blue-25",
                    )}
                  >
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-3 flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {idea.title}
                            </h3>
                            <Badge
                              variant="outline"
                              className="font-mono text-xs bg-white"
                            >
                              {idea.interactionId}
                            </Badge>
                            <Badge
                              className={cn(
                                "text-xs font-medium",
                                priority.color,
                              )}
                            >
                              {priority.icon} {priority.text} Priority
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {agingDays} day{agingDays !== 1 ? "s" : ""}{" "}
                              pending
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-blue-500" />
                              <span>{idea.partnerName}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-green-500" />
                              <span>
                                Due: {formatDate(getExpectedEndDate(idea))}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Target className="w-4 h-4 text-purple-500" />
                              <span>{idea.category}</span>
                            </div>
                            {pmoUser && (
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-orange-500" />
                                <span>PMO: {pmoUser.name}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0 space-y-6">
                      {/* ROI Summary */}
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-amber-500" />
                            <h4 className="font-semibold text-sm">
                              ROI Summary
                            </h4>
                          </div>
                          <p className="text-sm text-gray-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                            {idea.roi}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Target className="w-4 h-4 text-green-500" />
                            <h4 className="font-semibold text-sm">
                              Detailed Benefits
                            </h4>
                          </div>
                          <p className="text-sm text-gray-700 bg-green-50 p-3 rounded-lg border border-green-200">
                            {idea.roiOfIdea}
                          </p>
                        </div>
                      </div>

                      {/* Approach Note Preview */}
                      {idea.approachNote && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-indigo-500" />
                              <h4 className="font-semibold text-sm">
                                PMO Approach Note
                              </h4>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              <span>Version {idea.approachNote.version}</span>
                              <span>•</span>
                              <span>
                                Created:{" "}
                                {formatDate(idea.approachNote.createdAt)}
                              </span>
                            </div>
                          </div>
                          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4">
                            <p className="text-sm text-gray-700 line-clamp-3">
                              {idea.approachNote.content}
                            </p>
                            {idea.approachNote.content.length > 200 && (
                              <button
                                onClick={() => setSelectedIdea(idea)}
                                className="text-indigo-600 hover:text-indigo-800 text-xs font-medium mt-2 flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                Read full approach note
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <History className="w-3 h-3" />
                          <span>
                            Submitted:{" "}
                            {idea.approachNote?.sentForSignoffAt
                              ? formatDate(idea.approachNote.sentForSignoffAt)
                              : formatDate(
                                  idea.stageHistory["Signoff"]?.startDate,
                                )}
                          </span>
                        </div>

                        <div className="flex gap-3">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedIdea(idea);
                              setDialogOpen(true);
                            }}
                            className="border-blue-300 text-blue-700 hover:bg-blue-50"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Review Details
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedIdea(idea);
                              setDialogOpen(true);
                            }}
                            className="border-orange-300 text-orange-700 hover:bg-orange-50"
                          >
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Request Rework
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Approval Dialog */}
      {selectedIdea && (
        <ApprovalDialog
          idea={selectedIdea}
          isOpen={dialogOpen}
          isSubmitting={isSubmitting}
          onApprove={handleApprove}
          onRework={handleRework}
          onCancel={() => setDialogOpen(false)}
        />
      )}
    </div>
  );
};

export default ApprovalsPending;
