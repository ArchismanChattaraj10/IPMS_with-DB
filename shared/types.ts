export type UserRole =
  | "Sales Account Manager"
  | "Business PMO"
  | "System Admin"
  | "SAM Team Lead"
  | "Business PMO Team Lead";

export type IdeaCategory =
  | "Process Integration with Partner"
  | "Configuration Changes"
  | "Product Configuration"
  | "Compliance & KYC Requirements"
  | "Policy Issuance & Claims"
  | "Payments & Finance"
  | "Customer Service & CRM (BALIC & Partner)"
  | "MIS, Data Requirement & Reporting Parameters"
  | "Document Handling"
  | "UI / UX / Wireframe / VD"
  | "UAT, SIT & Prod Deployment"
  | "Issues & Bugs";

export type WorkflowStage =
  | "Idea Creation"
  | "SAM TL Review"
  | "Review & Approach Note Creation"
  | "Signoff"
  | "JIRA CR Creation"
  | "CR Tracking";

export type IdeaStatus =
  | "Ideas in Conceptualization" // Created but not moved to approach note stage
  | "Pending SAM TL Approval" // Waiting for SAM TL approval
  | "Approach Notes Awaited" // Submitted to PMO, approach note pending
  | "Approval Pending" // Waiting for SAM signoff
  | "Conceptualization Completed" // Has JIRA CR raised
  | "Rework Required"; // SAM requested rework

export type JiraStatus =
  | "BRD Walkthrough"
  | "SIT in Progress"
  | "Ready for Deployment"
  | "Production Deployment Complete";

export type PartnerName = string;

// Stage date tracking with proper iteration rules
export interface StageDate {
  startDate: Date; // Never overwritten, captures first initiation
  endDate?: Date; // Overwritten each time stage is re-completed
}

export interface User {
  id: string;
  name: string;
  email: string;
  userId: string; // AD-based user ID
  role: UserRole;
  department?: string;
  avatar?: string;
  isActive: boolean;
  teamLeadId?: string; // Reference to team lead
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Idea {
  id: string;
  interactionId: string; // System-generated unique ID
  title: string;
  category: IdeaCategory;
  partnerName: PartnerName;
  roi: string; // Changed from benefitDescription
  roiOfIdea: string; // Changed from detailedDescription
  specialNotes?: string; // Changed from additionalRequirements
  freezePoint?: string; // New field
  expectedDateOfDelivery: Date; // Changed from expectedEndDate
  expectedEndDate: Date; // Keeping for backward compatibility

  // Workflow tracking with hierarchical support
  status: IdeaStatus;
  currentStage: WorkflowStage;
  createdBy: string; // SAM who created it
  samTlId?: string; // SAM Team Lead
  assignedToPMOTL?: string; // Business PMO Team Lead
  assignedToPMO?: string; // Business PMO assigned
  assignedBy?: string; // Who assigned the idea
  
  // Time tracking for workflow stages
  samTlApprovedAt?: Date;
  pmoTlAssignedAt?: Date;
  pmoAssignedAt?: Date;
  approachNoteStartedAt?: Date;
  approachNoteCompletedAt?: Date;
  signoffRequestedAt?: Date;
  signoffCompletedAt?: Date;
  jiraCrCreatedAt?: Date;

  // Date tracking per stage (start date never changes, end date can be overwritten)
  stageHistory: {
    [K in WorkflowStage]?: StageDate;
  };

  // JIRA integration
  jiraTicketId?: string;
  jiraStatus?: JiraStatus;
  jiraAssignee?: string;
  jiraCreateDate?: Date;

  // Approach note details
  approachNote?: {
    content: string;
    version: number;
    createdBy: string;
    createdAt: Date;
    sentForSignoffAt?: Date;
  attachments?: DocumentFile[];
  };

  // Backwards compatibility fields used in some demo data
  benefitDescription?: string;
  detailedDescription?: string;
  additionalRequirements?: string;

  // Workflow actions
  comments: Comment[];
  approvalHistory: ApprovalAction[];
  // Per-stage attachments (optional)
  stageAttachments?: StageAttachment[];
}

export interface Comment {
  id: string;
  text: string;
  createdBy: string;
  createdAt: Date;
  type: "comment" | "system_update" | "stage_change";
}

export type ReworkReason =
  | "Missing Details"
  | "Incorrect Data"
  | "Scope Clarification Needed"
  | "Others";

export interface ApprovalAction {
  id: string;
  action: "approved" | "rework_requested";
  comment?: string;
  reworkReason?: ReworkReason;
  reworkDetails?: string;
  createdBy: string;
  createdAt: Date;
  approachNoteVersion: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
  | "idea_submitted"
  | "approach_note_prepared"
  | "signoff_request"
  | "jira_cr_creation"
  | "status_update"
  | "info";
  read: boolean;
  createdAt: Date;
  interactionId?: string;
  actionUrl?: string;
}

// Dashboard data structure - user-specific
export interface DashboardData {
  userId: string;
  ideasInConceptualization: Idea[]; // Created but not moved to approach note stage
  approachNotesAwaited: Idea[]; // Submitted to PMO, approach note pending
  approvalPending: Idea[]; // Items where logged-in user needs to take action
  conceptualizationCompleted: Idea[]; // All ideas with JIRA CR raised
  recentActivity: ActivityItem[]; // Latest 5 items in descending order
}

export interface ActivityItem {
  id: string;
  interactionId: string;
  title: string;
  action: string;
  timestamp: Date;
  stage: WorkflowStage;
  status: IdeaStatus;
}

// Shared document wrapper used by the upload component and parents
export interface DocumentFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadProgress: number;
  status: "uploading" | "completed" | "error";
  // optional original File when running in browser
  file?: File;
  // Optional metadata recorded when the file is persisted
  uploadedAt?: Date;
  uploadedBy?: string;
  url?: string;
  // Role of the uploader for role-scoped visibility
  ownerRole?: UserRole;
}

// Per-stage attachments so each workflow stage can store its own files
export interface StageAttachment {
  stage: WorkflowStage;
  files: DocumentFile[];
  addedAt: Date;
  addedBy?: string;
  // optional label to make it easier to show PMO vs SAM attachments
  ownerLabel?: "PMO" | "SAM" | string;
}

// API interfaces
export interface LoginRequest {
  userId: string; // AD-based user ID
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  sessionTimeout: number;
}

// Search and filter interfaces for JIRA tracking
export interface JiraSearchFilters {
  interactionId?: string;
  partnerName?: PartnerName;
  status?: JiraStatus;
  assignee?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export interface JiraTrackingItem {
  interactionId: string;
  jiraId: string;
  header: string; // Summary
  partnerName: PartnerName;
  status: JiraStatus;
  assignee: string;
  createDate: Date;
  lastUpdated: Date;
}

// Performance analytics
export interface StageAnalytics {
  stage: WorkflowStage;
  averageDuration: number; // in days
  iterationCount: number;
}

export interface CategoryPerformance {
  category: IdeaCategory;
  totalIdeas: number;
  completedCRs: number;
  averageCompletionTime: number;
}

export interface PartnerPerformance {
  partnerName: PartnerName;
  totalIdeas: number;
  completedCRs: number;
  averageCompletionTime: number;
}

// Team assignment for PMO team member assignments
export interface TeamAssignment {
  id: number;
  ideaId: number;
  assignedTo: string;
  assignedBy: string;
  assignmentType: 'approach_note' | 'review' | 'follow_up';
  status: 'assigned' | 'accepted' | 'in_progress' | 'completed' | 'rejected';
  assignedAt: Date;
  acceptedAt?: Date;
  completedAt?: Date;
  notes?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}
