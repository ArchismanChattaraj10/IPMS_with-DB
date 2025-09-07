import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { Button } from "../components/ui/button.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card.tsx";
import {
  Lightbulb,
  ArrowLeft,
  Calendar,
  Building2,
  Target,
  Zap,
  FileText,
  Clock,
  User,
  Edit,
  CheckCircle,
  AlertCircle,
  Timer,
  Activity,
  History,
  MapPin,
} from "lucide-react";
import { cn, formatDate, formatDateDetailed } from "../lib/utils.ts";
import DocumentUpload from "../components/DocumentUpload.tsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog.tsx";
import { Textarea } from "../components/ui/textarea.tsx";
import { Label } from "../components/ui/label.tsx";
import { toast } from "../hooks/use-toast.ts";
import { updateIdeaAPI } from "../services/ideaService.ts";
import { DocumentFile, IdeaStatus } from "../../shared/types.ts";

const IdeaDetails: React.FC = () => {
  const { user } = useAuth();
  const { ideas, refreshData } = useData();
  const navigate = useNavigate();
  const params = useParams();

  const ideaId = params.id;
  // Use interactionId for lookup to match dashboard navigation
  const currentIdea = ideas.find((i) => i.interactionId === ideaId || i.id === ideaId);
  // Local UI state for approach note dialog/actions — keep hooks unconditionally
  const [isApproachDialogOpen, setIsApproachDialogOpen] = useState(false);
  const [approachNoteContentLocal, setApproachNoteContentLocal] = useState<string>("");
  const [attachments, setAttachments] = useState<DocumentFile[]>([]);
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);
  // Map of created blob URLs for in-memory files so we can revoke them on unmount
  const createdBlobUrlsRef = useRef<Record<string, string>>({});

  // Small helpers used by the UI below
  const getPMOUser = () => {
    if (!currentIdea?.assignedToPMO) return null;
    return null; // Replace with real user lookup if needed
  };

  const getCreatorUser = () => {
    if (!currentIdea) return null;
    return null; // Replace with real user lookup if needed
  };

  const getDaysAgo = (date: any) => {
    if (!date) return 0;
    const now = new Date();
    const dateObj = date instanceof Date ? date : new Date(date);
    const diffTime = now.getTime() - dateObj.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const getStatusColor = (status: IdeaStatus) => {
    switch (status) {
      case "Ideas in Conceptualization":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "Approach Notes Awaited":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "Approval Pending":
        return "bg-orange-100 text-orange-800 border-orange-300";
      case "Conceptualization Completed":
        return "bg-green-100 text-green-800 border-green-300";
      case "Rework Required":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getStatusIcon = (status: IdeaStatus) => {
    switch (status) {
      case "Ideas in Conceptualization":
        return <Lightbulb className="w-4 h-4" />;
      case "Approach Notes Awaited":
        return <Clock className="w-4 h-4" />;
      case "Approval Pending":
        return <Timer className="w-4 h-4" />;
      case "Conceptualization Completed":
        return <CheckCircle className="w-4 h-4" />;
      case "Rework Required":
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const formatFileSize = (bytes: number | undefined) => {
    if (!bytes && bytes !== 0) return "-";
    const b = bytes || 0;
    if (b === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return parseFloat((b / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const downloadFile = (f: DocumentFile) => {
    try {
      // If a hosted URL exists, open it directly
      if (f.url) {
        const a = document.createElement("a");
        a.href = f.url;
        a.download = f.name || "download";
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }

      // If an in-memory File object exists, create a blob URL and open it
      if (f.file instanceof File) {
        // Reuse existing URL if already created
        let url = createdBlobUrlsRef.current[f.id];
        if (!url) {
          url = URL.createObjectURL(f.file);
          createdBlobUrlsRef.current[f.id] = url;
        }
        const a = document.createElement("a");
        a.href = url;
        a.download = f.name || "download";
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }

      // Fallback: if we only have metadata, try opening the url or show toast
      toast({ title: "Download unavailable", description: "File content is not available for download.", variant: "destructive" });
    } catch (e) {
      console.error("Download failed", e);
      toast({ title: "Download failed", description: "Unable to download file.", variant: "destructive" });
    }
  };

  // Update local approach note content when currentIdea changes
  useEffect(() => {
    setApproachNoteContentLocal(currentIdea?.approachNote?.content || "");
  }, [currentIdea]);

  // Cleanup created blob URLs when component unmounts
  useEffect(() => {
    return () => {
      Object.values(createdBlobUrlsRef.current).forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {}
      });
      createdBlobUrlsRef.current = {};
    };
  }, []);

  if (!currentIdea) {
    return null;
  }

  const pmoUser = getPMOUser();
  const creatorUser = getCreatorUser();
  const daysAgo = getDaysAgo(
    currentIdea.stageHistory?.["Idea Creation"]?.startDate,
  );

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
              <FileText className="w-8 h-8 text-indigo-600" />
              Idea Details
            </h1>
            <p className="text-muted-foreground">
              Comprehensive view of your innovation concept
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-300"
          >
            ID: {currentIdea.interactionId}
          </Badge>

          {currentIdea.status === "Ideas in Conceptualization" &&
            currentIdea.createdBy === user.id && (
              <Button size="sm" variant="outline" asChild>
                <Link to={`/ideas/edit/${currentIdea.id}`}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Idea
                </Link>
              </Button>
            )}

          {/* Role-specific actions */}
          {user.role === "Business PMO" && currentIdea.status !== "Conceptualization Completed" && (
            <Button
              size="sm"
              variant="default"
              asChild
            >
              <Link to={`/approach-notes?openId=${currentIdea.id}`}>
                <FileText className="w-4 h-4 mr-2" />
                Create / Edit Approach Note
              </Link>
            </Button>
          )}

          {user.role === "Sales Account Manager" && currentIdea.approachNote?.sentForSignoffAt && currentIdea.status !== "Conceptualization Completed" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                setIsActionSubmitting(true);
                try {
                  // Approve and create JIRA (simulated)
                  const updatedIdea = {
                    ...currentIdea,
                    status: "Conceptualization Completed" as any,
                    currentStage: ("JIRA CR Creation" as any),
                    jiraTicketId: `PROJ-${Math.floor(Math.random() * 9000) + 1000}`,
                    jiraCreateDate: new Date(),
                    jiraStatus: "BRD Walkthrough",
                    stageHistory: {
                      ...currentIdea.stageHistory,
                      Signoff: {
                        startDate: currentIdea.stageHistory["Signoff"]?.startDate || new Date(),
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
                      ...(currentIdea.approvalHistory || []),
                      {
                        id: `approval-${Date.now()}`,
                        action: "approved",
                        createdBy: user.id,
                        createdAt: new Date(),
                        approachNoteVersion: currentIdea.approachNote?.version || 1,
                      },
                    ],
                  };

                  await updateIdeaAPI(currentIdea.id, updatedIdea as any);
                  await refreshData();
                  toast({
                    title: "Idea Approved",
                    description: `Idea "${currentIdea.title}" approved and JIRA ${updatedIdea.jiraTicketId} created.`,
                  });
                } catch (e) {
                  console.error(e);
                  toast({ title: "Error", description: "Failed to approve idea.", variant: "destructive" });
                } finally {
                  setIsActionSubmitting(false);
                }
              }}
              disabled={isActionSubmitting}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Approve
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title and Status */}
          <Card>
            <CardHeader>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                      {currentIdea.title}
                    </h2>
                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge
                        className={cn(
                          "text-sm font-medium",
                          getStatusColor(currentIdea.status),
                        )}
                      >
                        {getStatusIcon(currentIdea.status)}
                        <span className="ml-2">{currentIdea.status}</span>
                      </Badge>
                      <Badge variant="outline" className="text-sm">
                        {currentIdea.category}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                    <Building2 className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-xs text-blue-600 font-medium">
                        Partner
                      </p>
                      <p className="font-semibold text-blue-900">
                        {currentIdea.partnerName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="text-xs text-green-600 font-medium">
                        Expected Delivery
                      </p>
                      <p className="font-semibold text-green-900">
                        {formatDateDetailed(currentIdea.expectedDateOfDelivery)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-purple-50 rounded-lg">
                    <Target className="w-5 h-5 text-purple-600" />
                    <div>
                      <p className="text-xs text-purple-600 font-medium">
                        Category
                      </p>
                      <p className="font-semibold text-purple-900 text-xs">
                        {currentIdea.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg">
                    <Clock className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="text-xs text-amber-600 font-medium">
                        Created
                      </p>
                      <p className="font-semibold text-amber-900">
                        {daysAgo} days ago
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* ROI and Description */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-emerald-600" />
                Return on Investment (ROI)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-4">
                <p className="text-emerald-800 leading-relaxed">
                  {currentIdea.roi}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Detailed Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4">
                <p className="text-indigo-800 leading-relaxed whitespace-pre-wrap">
                  {currentIdea.roiOfIdea}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Special Notes */}
          {currentIdea.specialNotes && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-orange-600" />
                  Special Notes & Considerations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-200 rounded-lg p-4">
                  <p className="text-orange-800 leading-relaxed whitespace-pre-wrap">
                    {currentIdea.specialNotes}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

                {/* Show attachments uploaded with approach note */}
        {currentIdea.approachNote?.attachments && currentIdea.approachNote.attachments.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium">Attachments</h4>
                    <ul className="mt-2 space-y-2">
          {currentIdea.approachNote!.attachments.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="text-sm font-medium">{f.name}</div>
                              <div className="text-xs text-muted-foreground">{formatFileSize(f.size)} • {f.uploadedBy}</div>
                            </div>
                          </div>
                          <div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => (f.url || f.file instanceof File) && downloadFile(f)}
                              disabled={!f.url && !(f.file instanceof File)}
                              title={!f.url && !(f.file instanceof File) ? "File content not available" : "Download"}
                            >
                              Download
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {/* If the idea has stageAttachments from other stages, show an aggregated list when completed */}
                {currentIdea.stageAttachments && currentIdea.stageAttachments.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium">Stage Attachments</h4>
                    <div className="mt-2 space-y-3">
                      {currentIdea.stageAttachments
                        // show all stage attachments to all users (aggregated)
                        .map((stage) => (
                        <div key={stage.stage} className="p-3 border rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-medium">{stage.stage}</div>
                            <div className="text-xs text-muted-foreground">Added: {formatDate(stage.addedAt)}</div>
                          </div>
                          <ul className="mt-2 space-y-2">
                            {stage.files.map((f) => (
                              <li key={f.id} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <FileText className="w-4 h-4 text-muted-foreground" />
                                  <div>
                                    <div className="text-sm">{f.name}</div>
                                    <div className="text-xs text-muted-foreground">{f.uploadedBy} • {formatDate(f.uploadedAt)} • {f.ownerRole}</div>
                                  </div>
                                </div>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => (f.url || f.file instanceof File) && downloadFile(f)}
                                  disabled={!f.url && !(f.file instanceof File)}
                                  title={!f.url && !(f.file instanceof File) ? "File content not available" : "Download"}
                                >
                                  Download
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
          {/* Approach Note */}
          {currentIdea.approachNote && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-600" />
                  PMO Approach Note
                </CardTitle>
                <CardDescription>
                  Version {currentIdea.approachNote.version} • Created:{" "}
                  {formatDateDetailed(currentIdea.approachNote.createdAt)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-purple-800 leading-relaxed whitespace-pre-wrap">
                    {currentIdea.approachNote.content}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Stage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-500" />
                Current Stage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Badge
                  className={cn(
                    "text-sm font-medium",
                    getStatusColor(currentIdea.status),
                  )}
                >
                  {getStatusIcon(currentIdea.status)}
                  <span className="ml-2">{currentIdea.status}</span>
                </Badge>
                <p className="text-sm text-muted-foreground">
                  {currentIdea.currentStage}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Team Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-500" />
                Team Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Creator */}
              {creatorUser && (
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <Avatar className="w-8 h-8">
                    <AvatarImage
                      src={creatorUser.avatar}
                      alt={creatorUser.name}
                    />
                    <AvatarFallback className="text-xs bg-blue-200 text-blue-800">
                      {creatorUser.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-xs text-blue-600 font-medium">
                      Idea Creator
                    </p>
                    <p className="font-semibold text-blue-900 text-sm">
                      {creatorUser.name}
                    </p>
                    <p className="text-xs text-blue-700">{creatorUser.role}</p>
                  </div>
                </div>
              )}

              {/* PMO Assignment */}
              {pmoUser && (
                <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-lg">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={pmoUser.avatar} alt={pmoUser.name} />
                    <AvatarFallback className="text-xs bg-indigo-200 text-indigo-800">
                      {pmoUser.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-xs text-indigo-600 font-medium">
                      Assigned PMO
                    </p>
                    <p className="font-semibold text-indigo-900 text-sm">
                      {pmoUser.name}
                    </p>
                    <p className="text-xs text-indigo-700">{pmoUser.role}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5 text-green-500" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(currentIdea.stageHistory || {}).map(
                ([stage, dates]) => (
                  <div
                    key={stage}
                    className="flex items-start gap-3 p-2 bg-gray-50 rounded-lg"
                  >
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {stage}
                      </p>
                      <p className="text-xs text-gray-600">
                        Started: {formatDate(dates.startDate)}
                      </p>
                      {dates.endDate && (
                        <p className="text-xs text-gray-600">
                          Completed: {formatDate(dates.endDate)}
                        </p>
                      )}
                    </div>
                  </div>
                ),
              )}
            </CardContent>
          </Card>

          {/* JIRA Information */}
          {currentIdea.jiraTicketId && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-purple-500" />
                  JIRA Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Badge
                    variant="outline"
                    className="bg-purple-50 text-purple-700 border-purple-300"
                  >
                    {currentIdea.jiraTicketId}
                  </Badge>
                  <p className="text-sm text-muted-foreground">
                    Status: {currentIdea.jiraStatus}
                  </p>
                  {currentIdea.jiraCreateDate && (
                    <p className="text-xs text-gray-600">
                      Created: {formatDate(currentIdea.jiraCreateDate)}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default IdeaDetails;
