import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useAuth } from "./AuthContext.tsx";
import { Idea, User, ActivityItem } from "../../shared/types.ts";
import { dataService } from "../services/dataService.ts";
import { updateIdeaAPI } from "../services/ideaService.ts";
import { toast } from "../hooks/use-toast.ts";

interface DashboardData {
  ideasInConceptualization: Idea[];
  approachNotesAwaited: Idea[];
  approvalPending: Idea[];
  conceptualizationCompleted: Idea[];
}

interface DataContextType {
  ideas: Idea[];
  users: User[];
  activities: ActivityItem[];
  dashboardData: DashboardData | null;
  isLoading: boolean;
  lastUpdated: Date | null;
  autoRefreshEnabled: boolean;
  refreshData: (userId?: string, userRole?: string) => void;
  createIdea: (
    ideaData: Partial<Idea>,
    createdBy: string,
    submitForReview?: boolean,
  ) => Promise<Idea>;
  updateIdeaStatus: (ideaId: string, newStatus: any, newStage?: any) => boolean;
  addComment: (ideaId: string, text: string, createdBy: string) => Promise<boolean>;
  addApprovalAction: (
    ideaId: string,
    action: any,
    comment: string,
    createdBy: string,
    version?: number,
  ) => Promise<boolean>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};

interface DataProviderProps {
  children: ReactNode;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  // Disable auto-refresh by default to improve stability; can be enabled via setAutoRefresh if needed
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>();
  const [currentUserId, setCurrentUserId] = useState<string | undefined>(undefined);

  const refreshData = useCallback(async (userId?: string, userRole?: string) => {
    setIsLoading(true);
    setCurrentUserRole(userRole);
    if (userId) setCurrentUserId(userId);
    try {
      // Fetch ideas from backend, passing userId for filtering
  const fetchedIdeasRaw = await import("../services/ideaService.ts").then(({ fetchIdeasAPI }) => fetchIdeasAPI(userId));
      // Map backend snake_case fields to frontend camelCase
      const fetchedIdeas = fetchedIdeasRaw.map((idea: any) => ({
        ...idea,
        id: idea.id?.toString?.() ?? idea.id,
        interactionId: idea.interaction_id,
        title: idea.title,
        category: idea.category,
        partnerName: idea.partner_name,
        roi: idea.roi,
        roiOfIdea: idea.roi_of_idea,
        specialNotes: idea.special_notes,
        freezePoint: idea.freeze_point,
        expectedDateOfDelivery: idea.expected_date_of_delivery,
        expectedEndDate: idea.expected_end_date,
        status: idea.status,
        currentStage: idea.current_stage,
        createdBy: idea.created_by,
        assignedToPMO: idea.assigned_to_pmo,
        approachNote: idea.approach_note ? JSON.parse(idea.approach_note) : undefined,
        stageHistory: idea.stage_history ? (typeof idea.stage_history === 'string' ? JSON.parse(idea.stage_history) : idea.stage_history) : {},
        // Add more mappings as needed
      }));
      // For SAM, show ideas created by or assigned to them, and those in conceptualization
      let relevantIdeas = fetchedIdeas;
      if (user) {
        if (user.role === "Sales Account Manager") {
          relevantIdeas = fetchedIdeas.filter((idea: any) =>
            idea.createdBy === user.id || idea.assignedToSAM === user.id || idea.status === "Ideas in Conceptualization"
          );
        } else if (user.role === "Business PMO") {
          relevantIdeas = fetchedIdeas.filter((idea: any) =>
            idea.assignedToPMO === user.id || idea.status === "Approach Notes Awaited" || idea.status === "Approval Pending"
          );
        } // System Admin and others see all
      }
      setIdeas(relevantIdeas);
      // Optionally, fetch users/activities from backend if available, else keep demo
      setUsers([]); // Placeholder: replace with backend call if available
      setActivities([]); // Placeholder: replace with backend call if available
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Error refreshing data:", error);
      toast({
        title: "Data Refresh Failed",
        description: "Unable to refresh data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Internal helper to toggle auto-refresh; not exposed to consumers to prevent re-enabling
  const setAutoRefresh = (enabled: boolean) => {
    setAutoRefreshEnabled(enabled);
  };

  // Initial data load only (no subscription) — updates occur only via explicit refresh
  useEffect(() => {
    // If we have a logged-in user, initialize with their id and role so dashboardData is populated correctly
    if (user) {
      refreshData(user.id, user.role);
    } else {
      // Fallback to a generic refresh (no dashboardData)
      refreshData();
    }
    // Subscribe to dataService notifications so UI components receive immediate updates
    // (for example: when attachments or stageAttachments are added by another flow).
    // We still keep background auto-refresh disabled; this subscription only reacts to
    // explicit mutations that call dataService.refreshData() or dataService.notify().
  const unsubscribe = dataService.subscribe(() => {
      try {
        const fetchedIdeas = dataService.getIdeas(currentUserRole);
        const fetchedUsers = dataService.getAllUsers();
        const fetchedActivities = dataService.getAllActivities();

        setIdeas(fetchedIdeas);
        setUsers(fetchedUsers);
        setActivities(fetchedActivities);
        setLastUpdated(new Date());

        // If we know the logged-in user, also refresh the dashboardData so counts stay in sync
        if (currentUserId) {
          try {
            const data = dataService.getDashboardData(currentUserId, currentUserRole);
            setDashboardData(data);
          } catch (err) {
            console.error("Failed to update dashboardData in subscription:", err);
          }
        }
      } catch (e) {
        console.error("DataContext subscription handler failed:", e);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => {
      try {
        unsubscribe();
      } catch {}
    };
  }, [refreshData, currentUserRole]);

  // Auto-refresh every 30 seconds when enabled
  useEffect(() => {
    if (!autoRefreshEnabled) return;

    const interval = setInterval(() => {
      refreshData(undefined, currentUserRole);
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [autoRefreshEnabled, currentUserRole]);

  return (
    <DataContext.Provider
      value={{
        ideas,
        users,
        activities,
        dashboardData,
        isLoading,
        lastUpdated,
        autoRefreshEnabled,
        refreshData,
        // Ensure mutations update the DataContext by calling refreshData after mutating the in-memory store
        createIdea: async (
          ideaData: Partial<Idea>,
          createdBy: string,
          submitForReview?: boolean,
        ) => {
          // Prepare payload for backend
          // Always generate a unique interaction_id if not provided
          const uniqueInteractionId = ideaData.interactionId && ideaData.interactionId.trim() !== ""
            ? ideaData.interactionId
            : `INT-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
          const payload = {
            title: ideaData.title || "",
            benefit_description: ideaData.benefitDescription || ideaData.roi || "",
            roi: ideaData.roi || "",
            roi_of_idea: ideaData.roiOfIdea || "",
            special_notes: ideaData.specialNotes || "",
            freeze_point: ideaData.freezePoint || "",
            interaction_id: uniqueInteractionId,
            partner_name: ideaData.partnerName || "",
            created_by: createdBy,
            expected_date_of_delivery: ideaData.expectedDateOfDelivery || new Date(),
            expected_end_date: ideaData.expectedEndDate || ideaData.expectedDateOfDelivery || new Date(),
            category: ideaData.category || "",
            status: submitForReview ? "Approach Notes Awaited" : "Ideas in Conceptualization",
            current_stage: submitForReview ? "Review & Approach Note Creation" : "Idea Creation",
            assigned_to_pmo: ideaData.assignedToPMO || null,
            approach_note: ideaData.approachNote ? JSON.stringify(ideaData.approachNote) : null,
          };
          await import("../services/ideaService.ts").then(({ createIdeaAPI }) => createIdeaAPI(payload));
          await refreshData();
          return payload as unknown as Idea;
        },
        updateIdeaStatus: (ideaId: string, newStatus: any, newStage?: any) => {
          const result = dataService.updateIdeaStatus(
            ideaId,
            newStatus,
            newStage,
          );
          void refreshData();
          return result;
        },
        addComment: async (ideaId: string, text: string, createdBy: string) => {
          // Use real API
          await import("../services/commentService.ts").then(({ addCommentAPI }) =>
            addCommentAPI({ idea_id: ideaId, text, created_by: createdBy, type: "comment" })
          );
          await refreshData();
          return true;
        },
        addApprovalAction: async (
          ideaId: string,
          action: any,
          comment: string,
          createdBy: string,
          version?: number,
        ) => {
          // Use real API
          await import("../services/approvalHistoryService.ts").then(({ addApprovalHistoryAPI }) =>
            addApprovalHistoryAPI({
              idea_id: ideaId,
              action,
              comment,
              created_by: createdBy,
              approach_note_version: version || 1,
            })
          );
          await refreshData();
          return true;
        },
      }}
    >
      {children}
    </DataContext.Provider>
  );
};
