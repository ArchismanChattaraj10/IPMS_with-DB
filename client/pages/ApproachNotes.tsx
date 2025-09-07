import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Textarea } from "../components/ui/textarea.tsx";
import { Label } from "../components/ui/label.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card.tsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.tsx";
import {
  FileText,
  Plus,
  Search,
  RefreshCw,
  Clock,
  User,
  Building2,
  Calendar,
  Edit,
  Send,
  Eye,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Idea, IdeaStatus, DocumentFile } from "../../shared/types.ts";
import { updateIdeaAPI } from "../services/ideaService.ts";
import { cn } from "../lib/utils.ts";
import { toast } from "../hooks/use-toast.ts";
import DocumentUpload from "../components/DocumentUpload.tsx";

const ApproachNotes: React.FC = () => {
  const { user } = useAuth();
  const { ideas, refreshData, isLoading, lastUpdated } = useData();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [approachNoteContent, setApproachNoteContent] = useState("");
  // attachments come from DocumentUpload as Shared DocumentFile[]
  const [attachments, setAttachments] = useState<DocumentFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionType, setActionType] = useState<
    "save_draft" | "send_for_approval" | null
  >(null);

  if (!user) return null;

  const location = useLocation();
  const navigate = useNavigate();

  // support opening a specific idea from other pages like IdeaDetails
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const openId = params.get("openId");
    if (openId) {
      const ideaToOpen = allRelevantIdeas.find((i) => i.id === openId);
      if (ideaToOpen) {
        setSelectedIdea(ideaToOpen);
        setApproachNoteContent(ideaToOpen.approachNote?.content || "");
        setIsViewOnly(ideaToOpen.status === "Conceptualization Completed");
        setIsDialogOpen(true);
        // remove param from URL to keep it clean
        params.delete("openId");
        navigate({ search: params.toString() }, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // Get ideas assigned to current PMO user from live data
  const assignedIdeas = ideas.filter((idea) => idea.assignedToPMO === user.id);

  // Also get ideas that are awaiting approach notes but not yet assigned
  const awaitingIdeas = ideas.filter(
    (idea) => idea.status === "Approach Notes Awaited" && !idea.assignedToPMO,
  );

  // Combine assigned and awaiting ideas
  const allRelevantIdeas = [...assignedIdeas, ...awaitingIdeas];

  // Apply filters
  const filteredIdeas = allRelevantIdeas.filter((idea) => {
    const matchesSearch =
      idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      idea.interactionId.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesStatus = true;
    if (statusFilter === "awaiting") {
      matchesStatus = idea.status === "Approach Notes Awaited";
    } else if (statusFilter === "in-progress") {
      matchesStatus = idea.approachNote && !idea.approachNote.sentForSignoffAt;
    } else if (statusFilter === "pending-approval") {
      matchesStatus = idea.status === "Approval Pending";
    } else if (statusFilter === "completed") {
      matchesStatus =
        idea.approachNote &&
        !!idea.approachNote.sentForSignoffAt &&
        idea.status !== "Approval Pending";
    }

    return matchesSearch && matchesStatus;
  });

  // Sort primarily by creation date (newest first)
  const sortedIdeas = [...filteredIdeas].sort((a, b) => {
    const dateA = a.stageHistory?.["Idea Creation"]?.startDate || new Date(0);
    const dateB = b.stageHistory?.["Idea Creation"]?.startDate || new Date(0);
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  const handleCreateApproachNote = (idea: Idea) => {
    setSelectedIdea(idea);
    setApproachNoteContent(idea.approachNote?.content || "");
  setIsViewOnly(idea.status === "Conceptualization Completed" || idea.status === "Approval Pending");
  setIsDialogOpen(true);
  };

  const handleOpenDetails = (idea: Idea) => {
    setSelectedIdea(idea);
    setApproachNoteContent(idea.approachNote?.content || "");
  setIsViewOnly(idea.status === "Conceptualization Completed" || idea.status === "Approval Pending");
  setIsDialogOpen(true);
  };

  const handleApproveFromPMO = async (ideaToApprove: Idea) => {
  console.log('handleApproveFromPMO selectedIdea:', ideaToApprove);
  console.log('handleApproveFromPMO interactionId:', ideaToApprove?.interactionId);
    if (!ideaToApprove) return;

    setIsSubmitting(true);
    setActionType("send_for_approval");

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const updatedIdea = {
        ...ideaToApprove,
        status: "Conceptualization Completed" as IdeaStatus,
        currentStage: ("JIRA CR Creation" as any),
        jiraTicketId: `PROJ-${Math.floor(Math.random() * 9000) + 1000}`,
        jiraCreateDate: new Date(),
        jiraStatus: "BRD Walkthrough" as const,
        stageHistory: {
          ...ideaToApprove.stageHistory,
          Signoff: {
            startDate: ideaToApprove.stageHistory["Signoff"]?.startDate || new Date(),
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
          ...(ideaToApprove.approvalHistory || []),
          {
            id: `approval-${Date.now()}`,
            action: "approved" as const,
            createdBy: user.id,
            createdAt: new Date(),
            approachNoteVersion: ideaToApprove.approachNote?.version || 1,
          },
        ],
      };

      await updateIdeaAPI(ideaToApprove.interactionId, {
        ...updatedIdea,
        approach_note: updatedIdea.approachNote ? JSON.stringify(updatedIdea.approachNote) : null,
      });
      await refreshData(user.id);

      toast({
        title: "Idea Approved",
        description: `"${ideaToApprove.title}" approved and JIRA CR ${updatedIdea.jiraTicketId} created.`,
      });
  // Close detail dialog if open
  setIsDialogOpen(false);
  setSelectedIdea(null);
  setApproachNoteContent("");
  setAttachments([]);
    } catch (error) {
      console.error("Error approving idea from PMO:", error);
      toast({
        title: "Error",
        description: "Failed to approve idea. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setActionType(null);
    }
  };

  const handleSubmitApproachNote = async (action: "save_draft" | "send_for_approval") => {
  console.log('handleSubmitApproachNote selectedIdea:', selectedIdea);
  console.log('handleSubmitApproachNote interactionId:', selectedIdea?.interactionId);
    if (!selectedIdea || !approachNoteContent.trim()) return;

    setIsSubmitting(true);
    setActionType(action);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const isDraft = action === "save_draft";

      // Prepare attachments: ensure uploadedBy/uploadedAt are set before persisting
      const stampedAttachments = attachments.map((a) => ({
        ...a,
        uploadedAt: a.uploadedAt || new Date(),
        uploadedBy: a.uploadedBy || user.id,
  ownerRole: user.role,
      }));

      // Update the idea with approach note and add a stageAttachments entry for this stage
      const updatedIdea = {
        ...selectedIdea,
        approachNote: {
          content: approachNoteContent,
          version: (selectedIdea.approachNote?.version || 0) + 1,
          createdBy: user.id,
          createdAt: new Date(),
          sentForSignoffAt: isDraft ? undefined : new Date(), // Only set if sending for approval
          attachments: stampedAttachments,
        },
        assignedToPMO: user.id,
        status: isDraft
          ? selectedIdea.status
          : ("Approval Pending" as IdeaStatus),
        currentStage: isDraft ? selectedIdea.currentStage : "Signoff",
        stageHistory: {
          ...selectedIdea.stageHistory,
          "Review & Approach Note Creation": {
            startDate:
              (selectedIdea.stageHistory && selectedIdea.stageHistory["Review & Approach Note Creation"]
                ? selectedIdea.stageHistory["Review & Approach Note Creation"].startDate
                : new Date()),
            endDate: isDraft ? undefined : new Date(),
          },
          ...(isDraft
            ? {}
            : {
                Signoff: {
                  startDate: new Date(),
                },
              }),
        },
        // Add or replace stageAttachments for this stage
        stageAttachments: [
          ...(selectedIdea.stageAttachments || []),
          {
            stage: "Review & Approach Note Creation",
            files: stampedAttachments,
            addedAt: new Date(),
            addedBy: user.id,
            ownerLabel: "PMO",
          },
        ],
      };

      await updateIdeaAPI(selectedIdea.interactionId, {
        ...updatedIdea,
        approach_note: updatedIdea.approachNote ? JSON.stringify(updatedIdea.approachNote) : null,
      });
      await refreshData(user.id);

      toast({
        title: isDraft ? "Draft Saved" : "Approach Note Submitted",
        description: isDraft
          ? `Approach note draft for "${selectedIdea.title}" has been saved.`
          : `Approach note for "${selectedIdea.title}" has been sent to Sales Account Manager for approval.`,
      });

      setIsDialogOpen(false);
      setSelectedIdea(null);
      setApproachNoteContent("");
      setAttachments([]);
    } catch (error) {
      console.error("Error submitting approach note:", error);
      toast({
        title: "Error",
        description: "Failed to submit approach note. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setActionType(null);
    }
  };

  const getStatusColor = (status: IdeaStatus) => {
    switch (status) {
      case "Approach Notes Awaited":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "Approval Pending":
          return "bg-purple-100 text-purple-800 border-purple-300";
        case "Conceptualization Completed":
          return "bg-green-100 text-green-800 border-green-300";
      case "Rework Required":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const formatDate = (date: any) => {
    if (!date) return "N/A";
    try {
      const dateObj = date instanceof Date ? date : new Date(date);
      return dateObj.toLocaleDateString();
    } catch {
      return "Invalid Date";
    }
  };

  const getIdeaCreator = (idea: Idea) => {
  // const creator = getUserById(idea.createdBy); // Replace with context/service if needed
  return "Unknown User";
  };

  const calculateAging = (idea: Idea) => {
    const submissionDate =
      (idea.stageHistory && idea.stageHistory["Review & Approach Note Creation"]
        ? idea.stageHistory["Review & Approach Note Creation"].startDate
        : undefined);
    if (!submissionDate) return 0;

    const now = new Date();
    const diffTime = now.getTime() - new Date(submissionDate).getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            <FileText className="w-8 h-8 text-indigo-600" />
            Approach Notes
          </h1>
          <p className="text-muted-foreground">
            Create and manage approach notes for ideas assigned to you for
            review.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshData(user.id)}
            disabled={isLoading}
          >
            <RefreshCw
              className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer" onClick={() => setStatusFilter("all")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Assigned
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allRelevantIdeas.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Awaiting Notes
            </CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{
                allRelevantIdeas.filter((i) => i.status === "Approach Notes Awaited").length
            }</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Edit className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{
                allRelevantIdeas.filter((i) => i.approachNote && !i.approachNote.sentForSignoffAt).length
            }</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Send className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{
                allRelevantIdeas.filter((i) => i.approachNote && i.approachNote.sentForSignoffAt).length
            }</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter & Search</CardTitle>
          <CardDescription>
            Find specific ideas by title, ID, or status
            {lastUpdated && (
              <span className="text-xs text-muted-foreground ml-2">
                • Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search by title or interaction ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Items</SelectItem>
                <SelectItem value="awaiting">Awaiting Notes</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="pending-approval">
                  Pending SAM Approval
                </SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Ideas Table */}
      <Card>
        <CardHeader>
          <CardTitle>Ideas Assigned to You</CardTitle>
          <CardDescription>
            Showing {sortedIdeas.length} of {allRelevantIdeas.length} ideas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sortedIdeas.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground">
                {allRelevantIdeas.length === 0
                  ? "No ideas assigned"
                  : "No ideas match your filters"}
              </h3>
              <p className="text-muted-foreground">
                {allRelevantIdeas.length === 0
                  ? "Ideas will appear here when they are submitted for PMO review"
                  : "Try adjusting your search or filter criteria"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Partner</TableHead>
                  <TableHead>Aging (Days)</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedIdeas.map((idea) => (
                  <TableRow
                    key={idea.id}
                    onClick={() => handleOpenDetails(idea)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {idea.title}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {idea.interactionId}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn("text-xs", getStatusColor(idea.status))}
                      >
                        {idea.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {getIdeaCreator(idea)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {idea.partnerName}
                    </TableCell>
                    <TableCell className="text-sm font-semibold">
                      {calculateAging(idea)} days
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(
                        idea.stageHistory && idea.stageHistory["Review & Approach Note Creation"]
                          ? idea.stageHistory["Review & Approach Note Creation"].startDate
                          : undefined
                      )}
                    </TableCell>
          <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleOpenDetails(idea); }}>
                          <Eye className="w-4 h-4" />
                        </Button>
            {idea.status !== "Conceptualization Completed" && idea.status !== "Approval Pending" && (
                          <>
                            {idea.status === "Approach Notes Awaited" && (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleCreateApproachNote(idea); }}
                              >
                                <Edit className="w-4 h-4 mr-1" />
                                Create Note
                              </Button>
                            )}
                            {idea.approachNote && !idea.approachNote.sentForSignoffAt && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleCreateApproachNote(idea); }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                          </>
                        )}
                        {/* Approve action intentionally not shown to PMO in Approach Notes view */}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Approach Note Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        {/* Center dialog, constrain height and make content scrollable on small screens */}
        <DialogContent className="max-w-4xl mx-auto my-8 w-full max-h-[calc(100vh-120px)] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedIdea?.approachNote
                ? "Edit Approach Note"
                : "Create Approach Note"}
            </DialogTitle>
            <DialogDescription>
              {selectedIdea && (
                <>
                  <strong>{selectedIdea.title}</strong> (
                  {selectedIdea.interactionId})
                  <br />
                  Partner: {selectedIdea.partnerName} • Category:{" "}
                  {selectedIdea.category}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {selectedIdea && (
            <div className="space-y-4 px-2 sm:px-6">
              {/* Idea Details */}
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">ROI Description</Label>
                  <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                    {selectedIdea.roi}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Detailed Description
                  </Label>
                  <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                    {selectedIdea.roiOfIdea}
                  </div>
                </div>
                {selectedIdea.specialNotes && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Special Notes</Label>
                    <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                      {selectedIdea.specialNotes}
                    </div>
                  </div>
                )}
              </div>

              {/* Approach Note Content */}
              <div className="space-y-2">
                <Label htmlFor="approach-note">
                  Approach Note Content{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="approach-note"
                  placeholder="Provide a comprehensive technical approach, implementation strategy, timeline, and resource requirements for this idea..."
                  value={approachNoteContent}
                  onChange={(e) => setApproachNoteContent(e.target.value)}
                  className="min-h-[200px]"
                  disabled={isViewOnly}
                />
                <p className="text-xs text-muted-foreground">
                  {approachNoteContent.length}/500 characters recommended
                </p>
              </div>

              {/* Supporting Documents - Mandatory for submission */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  Supporting Documents{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground mb-3">
                  Technical documents, diagrams, and specifications are required for approach note submission
                </p>
                <DocumentUpload
                  maxFiles={5}
                  maxSizePerFile={10 * 1024 * 1024} // 10MB
                  onFilesChange={(files: DocumentFile[]) => setAttachments(files)}
                  disabled={isViewOnly}
                />
                {attachments.length === 0 && (
                  <p className="text-xs text-orange-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    At least one document is required for submission to SAM
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); setIsViewOnly(false); }}>
              Close
            </Button>
            {!isViewOnly && (
              <>
                <Button
                  variant="outline"
                  onClick={() => handleSubmitApproachNote("save_draft")}
                  disabled={!approachNoteContent.trim() || isSubmitting}
                >
                  {isSubmitting && actionType === "save_draft" ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-pulse" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4 mr-2" />
                      Save Draft
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => handleSubmitApproachNote("send_for_approval")}
                  disabled={!approachNoteContent.trim() || attachments.length === 0 || isSubmitting}
                >
                  {isSubmitting && actionType === "send_for_approval" ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-pulse" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send for SAM Approval
                    </>
                  )}
                </Button>
              </>
            )}
            {isViewOnly && (
              <div className="text-sm text-muted-foreground ml-2">
                This idea is completed — approach notes are read-only.
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApproachNotes;
