import {
  Idea,
  User,
  ActivityItem,
  IdeaStatus,
  WorkflowStage,
} from "@shared/types";

// Clean data service without demo data - ready for IDAM integration
class DataService {
  private ideas: Idea[] = [];
  private users: User[] = [];
  private activities: ActivityItem[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    // Initialize with empty data - ready for API integration
    this.initializeData();
  }

  private initializeData() {
    // Initialize with empty arrays - no demo data
    this.users = [];
    this.ideas = [];
    this.activities = [];
  }

  private getRecentDate(daysOffset: number = 0): Date {
    const now = new Date();
    return new Date(now.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  }

  private getCurrentTimestamp(): Date {
    return new Date();
  }

  private generateActivities() {
    this.activities = this.ideas
      .flatMap((idea) => {
        const activities: ActivityItem[] = [];
        Object.entries(idea.stageHistory).forEach(([stage, dates]) => {
          if (dates?.endDate) {
            activities.push({
              id: `activity-${idea.id}-${stage}-${Date.now()}`,
              interactionId: idea.interactionId,
              title: idea.title,
              action: `Completed ${stage}`,
              timestamp: dates.endDate,
              stage: stage as WorkflowStage,
              status: idea.status,
            });
          }
        });
        return activities;
      })
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  // Subscribe to data changes
  subscribe(callback: () => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(
        (listener) => listener !== callback,
      );
    };
  }

  private notify() {
    this.listeners.forEach((callback) => callback());
  }

  // Get all ideas with live filtering for PMO users
  getIdeas(userRole?: string): Idea[] {
    let filteredIdeas = [...this.ideas];

    // PMO users should not see Ideas in Conceptualization (private drafts)
    if (userRole === "Business PMO" || userRole === "System Admin") {
      filteredIdeas = filteredIdeas.filter(
        (idea) => idea.status !== "Ideas in Conceptualization",
      );
    }

    return filteredIdeas;
  }

  getAllUsers(): User[] {
    return [...this.users];
  }

  getAllActivities(): ActivityItem[] {
    return [...this.activities];
  }

  // Set users from API
  setUsers(users: User[]) {
    this.users = [...users];
    this.notify();
  }

  // Set ideas from API
  setIdeas(ideas: Idea[]) {
    this.ideas = [...ideas];
    this.generateActivities();
    this.notify();
  }

  // Add a single idea
  addIdea(idea: Idea) {
    this.ideas.push(idea);
    this.generateActivities();
    this.notify();
  }

  // Create new idea with live timestamp and proper status
  createIdea(
    ideaData: Partial<Idea>,
    createdBy: string,
    submitForReview: boolean = false,
  ): Idea {
    const newIdea: Idea = {
      id: `idea-${Date.now()}`,
      interactionId: `INT-${new Date().getFullYear()}-${String(this.ideas.length + 1).padStart(3, "0")}`,
      title: ideaData.title || "",
  category: (ideaData.category as any) || "Process Integration with Partner",
  partnerName: (ideaData.partnerName as any) || "",
      roi: ideaData.roi || "",
      roiOfIdea: ideaData.roiOfIdea || ideaData.roi || "",
      benefitDescription: ideaData.benefitDescription || ideaData.roi || "",
      detailedDescription:
        ideaData.detailedDescription || ideaData.roiOfIdea || "",
      expectedEndDate: ideaData.expectedEndDate || this.getRecentDate(90),
      expectedDateOfDelivery:
        ideaData.expectedDateOfDelivery ||
        ideaData.expectedEndDate ||
        this.getRecentDate(90),
      status: submitForReview
        ? "Approach Notes Awaited"
        : "Ideas in Conceptualization",
      currentStage: submitForReview
        ? "Review & Approach Note Creation"
        : "Idea Creation",
      createdBy,
      stageHistory: submitForReview
        ? {
            "Idea Creation": {
              startDate: this.getCurrentTimestamp(),
              endDate: this.getCurrentTimestamp(),
            },
            "Review & Approach Note Creation": {
              startDate: this.getCurrentTimestamp(),
            },
          }
        : {
            "Idea Creation": {
              startDate: this.getCurrentTimestamp(),
              endDate: this.getCurrentTimestamp(),
            },
          },
      comments: [],
      approvalHistory: [],
      specialNotes: ideaData.specialNotes,
      additionalRequirements: ideaData.additionalRequirements,
      freezePoint: ideaData.freezePoint,
      assignedToPMO: submitForReview ? "user-pmo-1" : undefined, // Auto-assign to PMO when submitted
    };

    this.ideas.push(newIdea);
    this.generateActivities();
    this.notify();
    return newIdea;
  }

  // Update idea status with live timestamp
  updateIdeaStatus(
    ideaId: string,
    newStatus: IdeaStatus,
    newStage?: WorkflowStage,
  ): boolean {
    const ideaIndex = this.ideas.findIndex((idea) => idea.id === ideaId);
    if (ideaIndex === -1) return false;

    const idea = this.ideas[ideaIndex];
    const currentTime = this.getCurrentTimestamp();

    // Close current stage
    if (
      idea.stageHistory[idea.currentStage] &&
      !idea.stageHistory[idea.currentStage].endDate
    ) {
      idea.stageHistory[idea.currentStage].endDate = currentTime;
    }

    // Update status and stage
    idea.status = newStatus;
    if (newStage) {
      idea.currentStage = newStage;

      // Start new stage if not exists
      if (!idea.stageHistory[newStage]) {
        idea.stageHistory[newStage] = {
          startDate: currentTime,
        };
      }
    }

    this.ideas[ideaIndex] = idea;
    this.generateActivities();
    this.notify();
    return true;
  }

  // Add comment with live timestamp
  addComment(ideaId: string, text: string, createdBy: string): boolean {
    const ideaIndex = this.ideas.findIndex((idea) => idea.id === ideaId);
    if (ideaIndex === -1) return false;

    const comment = {
      id: `comment-${Date.now()}`,
      text,
      createdBy,
      createdAt: this.getCurrentTimestamp(),
      type: "comment" as const,
    };

    this.ideas[ideaIndex].comments = this.ideas[ideaIndex].comments || [];
    this.ideas[ideaIndex].comments.push(comment);
    this.notify();
    return true;
  }

  // Add approval action with live timestamp
  addApprovalAction(
    ideaId: string,
    action: "approved" | "rework_requested",
    comment: string,
    createdBy: string,
    approachNoteVersion: number = 1,
  ): boolean {
    const ideaIndex = this.ideas.findIndex((idea) => idea.id === ideaId);
    if (ideaIndex === -1) return false;

    const approval = {
      id: `approval-${Date.now()}`,
      action,
      comment,
      createdBy,
      createdAt: this.getCurrentTimestamp(),
      approachNoteVersion,
    };

    this.ideas[ideaIndex].approvalHistory =
      this.ideas[ideaIndex].approvalHistory || [];
    this.ideas[ideaIndex].approvalHistory.push(approval);

    // Update status based on action
    if (action === "approved") {
      this.updateIdeaStatus(
        ideaId,
        "Conceptualization Completed",
        "JIRA CR Creation",
      );
    } else {
      this.updateIdeaStatus(
        ideaId,
        "Rework Required",
        "Review & Approach Note Creation",
      );
    }

    this.notify();
    return true;
  }

  // Get ideas by user with real-time filtering
  getIdeasByUser(userId: string, userRole?: string): Idea[] {
    return this.getIdeas(userRole).filter((idea) => idea.createdBy === userId);
  }

  // Get ideas assigned to PMO with filtering
  getIdeasAssignedToPMO(pmoUserId: string): Idea[] {
    return this.getIdeas("Business PMO").filter(
      (idea) => idea.assignedToPMO === pmoUserId,
    );
  }

  // Get dashboard data with live filtering
  getDashboardData(userId: string, userRole?: string) {
    const userIdeas = this.getIdeasByUser(userId, userRole);
    const assignedIdeas = this.getIdeasAssignedToPMO(userId);
    const allUserIdeas = [...userIdeas, ...assignedIdeas];

    // Filter based on user role
    let filteredIdeas = allUserIdeas;
    if (userRole === "Business PMO" || userRole === "System Admin") {
      filteredIdeas = allUserIdeas.filter(
        (idea) => idea.status !== "Ideas in Conceptualization",
      );
    }

    return {
      userId,
      ideasInConceptualization: filteredIdeas.filter(
        (idea) => idea.status === "Ideas in Conceptualization",
      ),
      approachNotesAwaited: filteredIdeas.filter(
        (idea) => idea.status === "Approach Notes Awaited",
      ),
      // Align approval pending logic with the ApprovalsPending page:
      // - include ideas in 'Approval Pending' status
      // - visible if the user created the idea
      // - OR if the user is SAM or PMO and the idea has an approach note (ready for review)
      approvalPending: filteredIdeas.filter((idea) =>
        idea.status === "Approval Pending" &&
        (
          idea.createdBy === userId ||
          ((userRole === "Sales Account Manager" || userRole === "Business PMO") && idea.approachNote)
        ),
      ),
      conceptualizationCompleted: filteredIdeas.filter(
        (idea) => idea.status === "Conceptualization Completed",
      ),
      recentActivity: this.activities.slice(0, 10),
    };
  }

  // Refresh data from API
  async refreshData(): Promise<void> {
    // This will be replaced with actual API calls
    // For now, just notify listeners
    this.notify();
  }

  // Get idea by ID
  getIdeaById(ideaId: string): Idea | undefined {
    return this.ideas.find((idea) => idea.id === ideaId);
  }

  // Update idea
  updateIdea(ideaId: string, updates: Partial<Idea>): boolean {
    const ideaIndex = this.ideas.findIndex((idea) => idea.id === ideaId);
    if (ideaIndex === -1) return false;

    this.ideas[ideaIndex] = {
      ...this.ideas[ideaIndex],
      ...updates,
    };

    this.notify();
    return true;
  }
}

// Export singleton instance
export const dataService = new DataService();
export default dataService;
