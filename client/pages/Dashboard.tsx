import React, { useState } from "react";
import { Link } from "react-router-dom";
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
import {
  Lightbulb,
  Clock,
  CheckCircle,
  Activity,
  Plus,
  ArrowRight,
  FileText,
  Calendar,
  User,
  Building2,
  AlertCircle,
  Timer,
  Edit,
} from "lucide-react";
import { cn } from "../lib/utils.ts";
// import { getDashboardDataForUser, getUserById } from "../../shared/demo-data.ts";
import { Idea, ActivityItem, WorkflowStage, IdeaStatus } from "../../shared/types.ts";
import ActivityTable from "../components/ActivityTable.tsx";

type DashboardSection =
  | "totalOpenCases"
  | "ideasInConceptualization"
  | "approachNotesAwaited"
  | "approvalPending"
  | "conceptualizationCompleted";

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    ideas,
    dashboardData: liveDashboardData,
    refreshData,
    isLoading,
    lastUpdated,
  } = useData();
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("totalOpenCases");

  if (!user) return null;

  const isPMO = user.role === "Business PMO";
  const isSysAdmin = user.role === "System Admin";

  // Initialize data with user role
  React.useEffect(() => {
    refreshData(user.id, user.role);
  }, [user.id, user.role, refreshData]);

  // Use live data or fallback to static data
  const dashboardData = liveDashboardData;

  // Calculate total open cases (only active statuses)
  // PMO users should not see Ideas in Conceptualization (private drafts)
  const totalOpenCases = ideas.filter((idea) => {
    if (isPMO || isSysAdmin) {
      return (
        idea.status === "Approach Notes Awaited" ||
        idea.status === "Approval Pending"
      );
    }
    return (
      idea.status === "Ideas in Conceptualization" ||
      idea.status === "Approach Notes Awaited" ||
      idea.status === "Approval Pending"
    );
  }).length;

  // Section configuration
  // Build `sections` differently for PMO vs other users so PMO dashboard mirrors
  // the Approach Notes nomenclature and datasets (assigned + awaiting ideas).
  let sections: any[];
  if (user.role === "Business PMO") {
    const assignedIdeas = ideas.filter((idea) => idea.assignedToPMO === user.id);
    const awaitingIdeas = ideas.filter(
      (idea) => idea.status === "Approach Notes Awaited" && !idea.assignedToPMO,
    );
    const allRelevant = [...assignedIdeas, ...awaitingIdeas];

    const pmoSections = [
      // compute segmented lists for clearer totals
      (() => {
        const awaiting = allRelevant.filter((i) => i.status === "Approach Notes Awaited");
        const inProgress = allRelevant.filter((i) => i.approachNote && !i.approachNote.sentForSignoffAt);
        const pending = allRelevant.filter((i) => i.status === "Approval Pending");

        return {
          key: "totalOpenCases" as DashboardSection,
          title: "Total Assigned",
          description: "Awaiting + In Progress + Pending SAM Approval",
          // total should exclude any already-completed items
          count: awaiting.length + inProgress.length + pending.length,
          icon: <FileText className="h-6 w-6 text-white" />,
          bgColor: "from-purple-50 to-purple-100/50",
          iconBg: "bg-purple-500",
          textColor: "text-purple-700",
          countColor: "text-purple-900",
          subTextColor: "text-purple-600",
          // data should include only the non-completed actionable items
          data: [...awaiting, ...inProgress, ...pending],
        };
      })(),
      {
        key: "approachNotesAwaited" as DashboardSection,
        title: "Awaiting Notes",
        description: "Submitted to PMO, approach note pending",
        count: allRelevant.filter((i) => i.status === "Approach Notes Awaited").length,
        icon: <Clock className="h-6 w-6 text-white" />,
        bgColor: "from-amber-50 to-orange-100",
        iconBg: "bg-amber-500",
        textColor: "text-yellow-700",
        countColor: "text-yellow-900",
        subTextColor: "text-yellow-600",
        data: allRelevant.filter((i) => i.status === "Approach Notes Awaited"),
      },
      {
        key: "inProgress" as DashboardSection,
        title: "In Progress",
        description: "Approach note being prepared",
        count: allRelevant.filter((i) => i.approachNote && !i.approachNote.sentForSignoffAt).length,
        icon: <Edit className="h-6 w-6 text-white" />,
        bgColor: "from-blue-50 to-blue-100",
        iconBg: "bg-blue-500",
        textColor: "text-blue-700",
        countColor: "text-blue-900",
        subTextColor: "text-blue-600",
        data: allRelevant.filter((i) => i.approachNote && !i.approachNote.sentForSignoffAt),
      },
      {
        key: "approvalPending" as DashboardSection,
        title: "Pending SAM Approval",
        description: "Approach notes sent to SAM for signoff",
        count: allRelevant.filter((i) => i.status === "Approval Pending").length,
        icon: <Clock className="h-6 w-6 text-white" />,
        bgColor: "from-orange-50 to-pink-100",
        iconBg: "bg-orange-500",
        textColor: "text-orange-700",
        countColor: "text-orange-900",
        subTextColor: "text-orange-600",
        data: allRelevant.filter((i) => i.status === "Approval Pending"),
      },
      {
        key: "conceptualizationCompleted" as DashboardSection,
        title: "Completed",
        description: "Approach notes completed and signed off",
        count: allRelevant.filter((i) => i.approachNote && i.approachNote.sentForSignoffAt && i.status !== "Approval Pending").length,
        icon: <CheckCircle className="h-6 w-6 text-white" />,
        bgColor: "from-emerald-50 to-teal-100",
        iconBg: "bg-emerald-500",
        textColor: "text-green-700",
        countColor: "text-green-900",
        subTextColor: "text-green-600",
        data: allRelevant.filter((i) => i.approachNote && i.approachNote.sentForSignoffAt && i.status !== "Approval Pending"),
      },
    ];

    // Use PMO-focused sections
    sections = pmoSections;
  } else {
    const defaultSections = [
      {
        key: "totalOpenCases" as DashboardSection,
        title: "Total Open Cases",
        description: "All ideas that are not yet completed",
        count: totalOpenCases,
        icon: <AlertCircle className="h-6 w-6 text-white" />,
        bgColor:
          "from-purple-50 to-purple-100/50 dark:from-purple-950 dark:to-purple-900/50",
        iconBg: "bg-purple-500",
        textColor: "text-purple-700 dark:text-purple-300",
        countColor: "text-purple-900 dark:text-purple-100",
        subTextColor: "text-purple-600 dark:text-purple-400",
        data: ideas.filter((idea) => {
          if (isPMO || isSysAdmin) {
            return (
              idea.status === "Approach Notes Awaited" ||
              idea.status === "Approval Pending"
            );
          }
          return (
            idea.status === "Ideas in Conceptualization" ||
            idea.status === "Approach Notes Awaited" ||
            idea.status === "Approval Pending"
          );
        }),
      },
      {
        key: "ideasInConceptualization" as DashboardSection,
        title: "Ideas in Conceptualization",
        description: "Created but not moved to approach note stage",
  count: isPMO || isSysAdmin ? 0 : ideas.filter((i) => i.status === "Ideas in Conceptualization").length,
        icon: <Lightbulb className="h-6 w-6 text-white" />,
        bgColor:
          "from-blue-50 via-indigo-50 to-blue-100 dark:from-blue-950 dark:to-blue-900/50",
        iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg",
        textColor: "text-blue-700 dark:text-blue-300",
        countColor: "text-blue-900 dark:text-blue-100",
        subTextColor: "text-blue-600 dark:text-blue-400",
  data: isPMO || isSysAdmin ? [] : ideas.filter((i) => i.status === "Ideas in Conceptualization"),
      },
      {
        key: "approachNotesAwaited" as DashboardSection,
        title: "Approach Notes Awaited",
        description: "Submitted to PMO, approach note pending",
        count: ideas.filter((i) => i.status === "Approach Notes Awaited").length,
        icon: <FileText className="h-6 w-6 text-white" />,
        bgColor:
          "from-amber-50 via-yellow-50 to-orange-100 dark:from-yellow-950 dark:to-yellow-900/50",
        iconBg: "bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg",
        textColor: "text-yellow-700 dark:text-yellow-300",
        countColor: "text-yellow-900 dark:text-yellow-100",
        subTextColor: "text-yellow-600 dark:text-yellow-400",
        data: ideas.filter((i) => i.status === "Approach Notes Awaited"),
      },
      {
        key: "approvalPending" as DashboardSection,
        title: "Approval Pending",
        description: "Items requiring your action",
        count: ideas.filter((i) => i.status === "Approval Pending").length,
        icon: <Clock className="h-6 w-6 text-white" />,
        bgColor:
          "from-orange-50 via-red-50 to-pink-100 dark:from-orange-950 dark:to-orange-900/50",
        iconBg: "bg-gradient-to-br from-orange-500 to-red-500 shadow-lg",
        textColor: "text-orange-700 dark:text-orange-300",
        countColor: "text-orange-900 dark:text-orange-100",
        subTextColor: "text-orange-600 dark:text-orange-400",
        data: ideas.filter((i) => i.status === "Approval Pending"),
      },
      {
        key: "conceptualizationCompleted" as DashboardSection,
        title: "Conceptualization Completed",
        description: "Ideas with JIRA CR raised",
        count: ideas.filter((i) => i.status === "Conceptualization Completed")
          .length,
        icon: <CheckCircle className="h-6 w-6 text-white" />,
        bgColor:
          "from-emerald-50 via-green-50 to-teal-100 dark:from-green-950 dark:to-green-900/50",
        iconBg: "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg",
        textColor: "text-green-700 dark:text-green-300",
        countColor: "text-green-900 dark:text-green-100",
        subTextColor: "text-green-600 dark:text-green-400",
        data: ideas.filter((i) => i.status === "Conceptualization Completed"),
      },
  ];
  sections = defaultSections;
  }

  const getActiveSection = () => {
    return sections.find((section) => section.key === activeSection);
  };

  const getStatusColor = (status: IdeaStatus) => {
    switch (status) {
      case "Ideas in Conceptualization":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-300";
      case "Approach Notes Awaited":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-300";
      case "Approval Pending":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900 dark:text-orange-300";
      case "Conceptualization Completed":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300";
      case "Rework Required":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStageIcon = (stage: WorkflowStage) => {
    switch (stage) {
      case "Idea Creation":
        return <Lightbulb className="w-4 h-4" />;
      case "Review & Approach Note Creation":
        return <FileText className="w-4 h-4" />;
      case "Signoff":
        return <CheckCircle className="w-4 h-4" />;
      case "JIRA CR Creation":
        return <Building2 className="w-4 h-4" />;
      case "CR Tracking":
        return <Activity className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const IdeaCard: React.FC<{ idea: Idea; showCreator?: boolean }> = ({
    idea,
    showCreator = false,
  }) => {
  const creator = null; // Replace with real user lookup if needed

    return (
      <Card className="border-0 shadow-md hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 space-y-3">
              <CardTitle className="text-base leading-tight line-clamp-2 font-semibold">
                {idea.title}
              </CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs border px-2 py-1",
                    getStatusColor(idea.status),
                  )}
                >
                  {getStageIcon(idea.currentStage)}
                  <span className="ml-1 font-medium">{idea.status}</span>
                </Badge>
                <Badge
                  variant="secondary"
                  className="text-xs px-2 py-1 bg-primary/10 text-primary font-medium"
                >
                  {idea.interactionId}
                </Badge>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Building2 className="w-3 h-3" />
                <span className="font-medium">{idea.partnerName}</span>
              </div>
            </div>
          </div>
          {showCreator && creator && (
            <div className="flex items-center gap-2 mt-2">
              <Avatar className="w-6 h-6">
                <AvatarImage src={creator.avatar} alt={creator.name} />
                <AvatarFallback className="text-xs">
                  {creator.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">
                {creator.name}
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {idea.benefitDescription}
          </p>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Expected: {formatDate(idea.expectedEndDate)}
            </span>
            <span className="capitalize">{idea.category.split(" ")[0]}...</span>
          </div>
        </CardContent>
      </Card>
    );
  };

  const ActivityCard: React.FC<{ activity: ActivityItem }> = ({ activity }) => (
    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl hover:bg-gradient-to-r hover:from-gray-50 hover:to-white dark:border-gray-800 dark:hover:from-gray-800 dark:hover:to-gray-900 transition-all duration-200 group">
      <div className="flex-shrink-0">
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
          {getStageIcon(activity.stage)}
        </div>
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        <p className="font-semibold text-sm line-clamp-1 text-gray-900 dark:text-gray-100">
          {activity.title}
        </p>
        <p className="text-xs text-muted-foreground font-medium">
          {activity.action}
        </p>
        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="text-xs px-2 py-1 bg-primary/5 border-primary/20 text-primary font-medium"
          >
            {activity.interactionId}
          </Badge>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(activity.timestamp)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Hero Welcome Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-teal-600 p-8 text-white shadow-2xl">
        <div className="relative z-10 flex items-center justify-between">
          <div className="space-y-4">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">
                Welcome back, {user.name.split(" ")[0]}! 👋
              </h1>
              <p className="text-primary-foreground/90 text-lg max-w-2xl">
                Your comprehensive partner management dashboard. Streamline
                workflows and drive innovation together.
              </p>
              <div className="flex items-center gap-2 mt-2">
                <Badge
                  variant="secondary"
                  className={cn(
                    "bg-white/20 text-white border-white/30 text-lg px-4 py-2 cursor-pointer hover:bg-white/30 transition-all duration-200 backdrop-blur-sm",
                    activeSection === "totalOpenCases" &&
                      "ring-2 ring-white ring-offset-2 ring-offset-transparent",
                  )}
                  onClick={() => setActiveSection("totalOpenCases")}
                >
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Total Open Cases: {totalOpenCases}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant="secondary"
                className="bg-white/20 text-white border-white/30 text-sm px-3 py-1"
              >
                <User className="w-3 h-3 mr-1" />
                {user.role}
              </Badge>
              <Badge
                variant="outline"
                className="border-white/30 text-white text-sm px-3 py-1"
              >
                <Building2 className="w-3 h-3 mr-1" />
                {user.department}
              </Badge>
              {lastUpdated && (
                <Badge
                  variant="outline"
                  className="border-white/30 text-white text-xs px-2 py-1"
                >
                  <Timer className="w-3 h-3 mr-1" />
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </Badge>
              )}
            </div>
          </div>
          {user.role === "Sales Account Manager" && (
            <Button
              asChild
              className="bg-white text-primary hover:bg-white/90 shadow-lg gap-2 px-6 py-3"
            >
              <Link to="/ideas/create">
                <Plus className="w-5 h-5" />
                New Idea
              </Link>
            </Button>
          )}
        </div>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24" />
      </div>

      {/* Clickable Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {sections
          .filter((section) => {
            // Hide totalOpenCases and Ideas in Conceptualization for PMO users
            if (section.key === "totalOpenCases") return false;
            if (
              (user.role === "Business PMO" || user.role === "System Admin") &&
              section.key === "ideasInConceptualization"
            )
              return false;
            return true;
          })
          .map((section) => (
            <Button
              key={section.key + '-' + section.title}
              variant={activeSection === section.key ? "default" : "outline"}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200",
                activeSection === section.key
                  ? section.iconBg + " text-white shadow-lg"
                  : section.textColor + " bg-white hover:bg-gray-50",
              )}
              onClick={() => setActiveSection(section.key)}
            >
              {section.icon}
              <span>{section.title}</span>
              <Badge
                variant="secondary"
                className={cn(
                  "ml-2 text-xs px-2 py-1 rounded-full",
                  section.countColor,
                )}
              >
                {section.count}
              </Badge>
            </Button>
          ))}
      </div>

      {/* Unified Tabular Activity Details */}
      <div className="space-y-6">
        {/* Dynamic Activity Table */}
        <ActivityTable
          ideas={getActiveSection()?.data || []}
          title={getActiveSection()?.title || ""}
          icon={
            <div
              className={cn(
                "h-8 w-8 rounded-full flex items-center justify-center",
                getActiveSection()?.iconBg,
              )}
            >
              {getActiveSection()?.icon}
            </div>
          }
        />
      </div>
    </div>
  );
};

export default Dashboard;
