import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.tsx";
import {
  Lightbulb,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Calendar,
  Clock,
  Eye,
  Edit,
  Building2,
  Target,
  Zap,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Timer,
  Activity,
  Sparkles,
  ArrowRight,
  BarChart3,
  Star,
  Layers,
  Globe,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Idea, IdeaStatus } from "../../shared/types.ts";
import { cn, formatDate } from "../lib/utils.ts";
import { toast } from "../hooks/use-toast.ts";

const MyIdeas: React.FC = () => {
  const { user } = useAuth();
  const { ideas, refreshData, isLoading, lastUpdated } = useData();
  const navigate = useNavigate();

  // Refresh data when component mounts and when user changes
  React.useEffect(() => {
    if (user) {
      refreshData(user.id, user.role);
    }
  }, [user?.id, user?.role, refreshData]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<IdeaStatus | "all">("all");
  const [viewMode, setViewMode] = useState<"cards" | "grid">("cards");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  // Redirect PMO users - they shouldn't access My Ideas
  if (user?.role === "Business PMO") {
    return (
      <div className="max-w-4xl mx-auto py-16">
        <Card>
          <CardContent className="py-16">
            <div className="text-center space-y-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto">
                <Building2 className="w-12 h-12 text-blue-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-gray-900">
                  Access Not Available
                </h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  As a Business PMO, you can view and manage all ideas through
                  the "All Ideas" section in your dashboard.
                </p>
              </div>
              <Button
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                asChild
              >
                <Link to="/admin/ideas">
                  <Building2 className="w-5 h-5 mr-2" />
                  Go to All Ideas
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Filter ideas by current user
  const userIdeas = ideas.filter((idea) => idea.createdBy === user?.id);

  // Apply filters
  const filteredIdeas = userIdeas.filter((idea) => {
    const matchesSearch =
      idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      idea.interactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      idea.partnerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || idea.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Sort by creation date (newest first)
  const sortedIdeas = [...filteredIdeas].sort((a, b) => {
    const dateA = a.stageHistory?.["Idea Creation"]?.startDate || new Date(0);
    const dateB = b.stageHistory?.["Idea Creation"]?.startDate || new Date(0);
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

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

  const getPriorityLevel = (idea: Idea) => {
    const now = new Date();
    const expected = new Date(idea.expectedDateOfDelivery);
    const daysLeft = Math.ceil(
      (expected.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysLeft < 30)
      return { level: "High", color: "text-red-600", bg: "bg-red-50" };
    if (daysLeft < 60)
      return { level: "Medium", color: "text-yellow-600", bg: "bg-yellow-50" };
    return { level: "Normal", color: "text-green-600", bg: "bg-green-50" };
  };

  const getDaysAgo = (date: any) => {
    if (!date) return 0;
    const now = new Date();
    const dateObj = date instanceof Date ? date : new Date(date);
    const diffTime = now.getTime() - dateObj.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const statusOptions: IdeaStatus[] = [
    "Ideas in Conceptualization",
    "Approach Notes Awaited",
    "Approval Pending",
    "Conceptualization Completed",
    "Rework Required",
  ];

  // Calculate stats - matching dashboard nomenclature
  const stats = {
    totalOpenCases: userIdeas.filter((i) =>
      [
        "Ideas in Conceptualization",
        "Approach Notes Awaited",
        "Approval Pending",
      ].includes(i.status),
    ).length,
    ideasInConceptualization: userIdeas.filter(
      (i) => i.status === "Ideas in Conceptualization",
    ).length,
    approachNotesAwaited: userIdeas.filter(
      (i) => i.status === "Approach Notes Awaited",
    ).length,
    approvalPending: userIdeas.filter((i) => i.status === "Approval Pending")
      .length,
    conceptualizationCompleted: userIdeas.filter(
      (i) => i.status === "Conceptualization Completed",
    ).length,
    reworkRequired: userIdeas.filter((i) => i.status === "Rework Required")
      .length,
  };

  // Click handlers for stat cards
  const handleCardClick = (filterType: string) => {
    // If clicking the same filter, clear it
    if (activeFilter === filterType) {
      clearFilters();
      toast({
        title: "Filters cleared",
        description: "Showing all your ideas",
      });
      return;
    }

    setActiveFilter(filterType);
    setSearchTerm(""); // Clear search when using quick filter

    let filterDescription = "";
    switch (filterType) {
      case "totalOpenCases":
        setStatusFilter("all");
        filterDescription = "Showing all open cases";
        break;
      case "ideasInConceptualization":
        setStatusFilter("Ideas in Conceptualization");
        filterDescription = "Showing ideas in conceptualization";
        break;
      case "conceptualizationCompleted":
        setStatusFilter("Conceptualization Completed");
        filterDescription = "Showing completed ideas";
        break;
      case "approvalPending":
        setStatusFilter("Approval Pending");
        filterDescription = "Showing ideas pending approval";
        break;
      default:
        setStatusFilter("all");
        filterDescription = "Filter applied";
    }

    toast({
      title: "Filter applied",
      description: filterDescription,
    });
  };

  const clearFilters = () => {
    setActiveFilter(null);
    setStatusFilter("all");
    setSearchTerm("");
  };

  if (!user) return null;

  const IdeaCard = ({ idea }: { idea: Idea }) => {
    const priority = getPriorityLevel(idea);
    const daysAgo = getDaysAgo(idea.stageHistory?.["Idea Creation"]?.startDate);
  // TODO: Replace with real PMO user lookup from context/service
  const pmoUser = null;

    // Enhanced status-based visual differentiation
    const getCardStyle = (status: string) => {
      switch (status) {
        case "Ideas in Conceptualization":
          return {
            gradient: "from-blue-50 via-indigo-50 to-blue-100",
            hoverGradient: "hover:from-blue-100 hover:to-indigo-100",
            border: "border-l-blue-500",
            topBar: "from-blue-400 via-indigo-500 to-blue-600",
            iconBg: "from-blue-500 to-indigo-600",
            shadow: "hover:shadow-blue-200/50",
          };
        case "Approach Notes Awaited":
          return {
            gradient: "from-yellow-50 via-amber-50 to-orange-100",
            hoverGradient: "hover:from-yellow-100 hover:to-orange-100",
            border: "border-l-yellow-500",
            topBar: "from-yellow-400 via-amber-500 to-orange-500",
            iconBg: "from-amber-500 to-orange-600",
            shadow: "hover:shadow-yellow-200/50",
          };
        case "Approval Pending":
          return {
            gradient: "from-orange-50 via-red-50 to-pink-100",
            hoverGradient: "hover:from-orange-100 hover:to-red-100",
            border: "border-l-orange-500",
            topBar: "from-orange-400 via-red-500 to-pink-500",
            iconBg: "from-orange-500 to-red-600",
            shadow: "hover:shadow-orange-200/50",
          };
        case "Conceptualization Completed":
          return {
            gradient: "from-green-50 via-emerald-50 to-teal-100",
            hoverGradient: "hover:from-green-100 hover:to-emerald-100",
            border: "border-l-green-500",
            topBar: "from-green-400 via-emerald-500 to-teal-500",
            iconBg: "from-emerald-500 to-teal-600",
            shadow: "hover:shadow-green-200/50",
          };
        case "Rework Required":
          return {
            gradient: "from-red-50 via-rose-50 to-red-100",
            hoverGradient: "hover:from-red-100 hover:to-rose-100",
            border: "border-l-red-500",
            topBar: "from-red-400 via-rose-500 to-red-600",
            iconBg: "from-red-500 to-rose-600",
            shadow: "hover:shadow-red-200/50",
          };
        default:
          return {
            gradient: "from-gray-50 via-slate-50 to-gray-100",
            hoverGradient: "hover:from-gray-100 hover:to-slate-100",
            border: "border-l-gray-500",
            topBar: "from-gray-400 via-slate-500 to-gray-600",
            iconBg: "from-gray-500 to-slate-600",
            shadow: "hover:shadow-gray-200/50",
          };
      }
    };

    const cardStyle = getCardStyle(idea.status);

    return (
      <Card
        className={cn(
          "group transition-all duration-500 border-0 border-l-4 overflow-hidden transform hover:scale-105 cursor-pointer",
          "bg-gradient-to-br",
          cardStyle.gradient,
          cardStyle.hoverGradient,
          cardStyle.border,
          cardStyle.shadow,
          "hover:shadow-2xl hover:-translate-y-1",
        )}
        onClick={() => navigate(`/ideas/${idea.id}`)}
      >
        <div
          className={cn(
            "absolute top-0 left-0 w-full h-2 bg-gradient-to-r",
            cardStyle.topBar,
            "opacity-80",
          )}
        ></div>

        {/* Status indicator dot */}
        <div className="absolute top-4 right-4">
          <div
            className={cn(
              "w-3 h-3 rounded-full bg-gradient-to-r",
              cardStyle.topBar,
              "animate-pulse",
            )}
          ></div>
        </div>

        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "p-3 bg-gradient-to-br rounded-xl text-white shadow-lg group-hover:shadow-xl transition-shadow",
                    cardStyle.iconBg,
                  )}
                >
                  {getStatusIcon(idea.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lg text-gray-900 line-clamp-2 group-hover:text-blue-700 transition-colors">
                    {idea.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="outline"
                      className="font-mono text-xs bg-white"
                    >
                      {idea.interactionId}
                    </Badge>
                    <Badge
                      className={cn(
                        "text-xs font-medium",
                        priority.bg,
                        priority.color,
                      )}
                    >
                      {priority.level} Priority
                    </Badge>
                  </div>
                </div>
              </div>

              <Badge
                className={cn("text-xs w-fit", getStatusColor(idea.status))}
              >
                {getStatusIcon(idea.status)}
                <span className="ml-1">{idea.status}</span>
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Enhanced Quick Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-3 p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Building2 className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-blue-600 font-medium">Partner</p>
                <p className="font-semibold text-blue-900 truncate text-sm">
                  {idea.partnerName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Target className="w-4 h-4 text-purple-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-purple-600 font-medium">Category</p>
                <p className="font-semibold text-purple-900 text-xs truncate">
                  {idea.category}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-2 bg-green-100 rounded-lg">
                <Calendar className="w-4 h-4 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-green-600 font-medium">Expected</p>
                <p className="font-semibold text-green-900 text-sm">
                  {formatDate(idea.expectedDateOfDelivery)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-amber-600 font-medium">Created</p>
                <p className="font-semibold text-amber-900 text-sm">
                  {daysAgo} days ago
                </p>
              </div>
            </div>
          </div>

          {/* Enhanced ROI Preview */}
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 border border-emerald-200/50 rounded-xl p-4 backdrop-blur-sm shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 bg-emerald-100 rounded-lg">
                <Zap className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="text-sm font-semibold text-emerald-800">
                ROI Impact
              </span>
            </div>
            <p className="text-sm text-emerald-700 line-clamp-3 leading-relaxed">
              {idea.roi}
            </p>
          </div>

          {/* Enhanced PMO Assignment */}
          {pmoUser && (
            <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/50 rounded-xl backdrop-blur-sm shadow-sm">
              <Avatar className="w-8 h-8 ring-2 ring-indigo-200">
                <AvatarImage src={pmoUser.avatar} alt={pmoUser.name} />
                <AvatarFallback className="text-xs bg-indigo-200 text-indigo-800 font-medium">
                  {pmoUser.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-xs text-indigo-600 font-medium">
                  Assigned PMO
                </p>
                <p className="font-semibold text-indigo-900 text-sm">
                  {pmoUser.name}
                </p>
              </div>
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/ideas/${idea.id}`);
                }}
              >
                <Eye className="w-3 h-3 mr-1" />
                View Details
              </Button>
              {idea.status === "Ideas in Conceptualization" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/ideas/edit/${idea.id}`);
                  }}
                >
                  <Edit className="w-3 h-3 mr-1" />
                  Edit
                </Button>
              )}
            </div>

            <div className="text-xs text-gray-500 flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-500" />
              <span>ID: {idea.interactionId}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      {/* Subtle Header */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6 border border-slate-200/50 shadow-sm">
        <div className="relative z-10 flex items-center justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-100/60 rounded-lg border border-blue-200/30">
                <Lightbulb className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-800">
                  My Ideas Portfolio
                </h1>
                <p className="text-slate-600 text-sm mt-1">
                  Track, manage, and watch your innovations come to life
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-100/60 px-3 py-1.5 rounded-md border border-slate-200/50">
                <Sparkles className="w-4 h-4 text-slate-600" />
                <span className="font-medium text-slate-700 text-sm">
                  {userIdeas.length} Total Ideas
                </span>
              </div>

              <div className="flex items-center gap-2 bg-blue-100/60 px-3 py-1.5 rounded-md border border-blue-200/50">
                <Activity className="w-4 h-4 text-blue-600" />
                <span className="font-medium text-blue-700 text-sm">
                  {stats.totalOpenCases} Open Cases
                </span>
              </div>

              <div className="flex items-center gap-2 bg-green-100/60 px-3 py-1.5 rounded-md border border-green-200/50">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="font-medium text-green-700 text-sm">
                  {stats.conceptualizationCompleted} Completed
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshData(user.id, user.role)}
              disabled={isLoading}
              className="bg-white/60 hover:bg-white/80 text-slate-700 border-slate-300/50"
            >
              <RefreshCw
                className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")}
              />
              Refresh
            </Button>

            <Button
              size="sm"
              className="bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
              asChild
            >
              <Link to="/ideas/create">
                <Plus className="w-4 h-4 mr-2" />
                New Idea
              </Link>
            </Button>
          </div>
        </div>

        {/* Subtle decorative elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/30 rounded-full -translate-y-16 translate-x-16" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-100/20 rounded-full translate-y-12 -translate-x-12" />
      </div>

      {/* Subtle Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card
          className={cn(
            "border border-slate-200/50 shadow-sm bg-gradient-to-br from-blue-50/60 to-indigo-50/60 hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-[1.02]",
            activeFilter === "totalOpenCases" &&
              "ring-1 ring-blue-400 shadow-lg",
          )}
          onClick={() => handleCardClick("totalOpenCases")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700">
              Total Open Cases
            </CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Globe className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900 mb-1">
              {stats.totalOpenCases}
            </div>
            <p className="text-sm text-blue-600">
              Active cases requiring attention
            </p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-blue-500" />
              <span className="text-xs text-blue-500 font-medium">
                Click to view all
              </span>
            </div>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border border-slate-200/50 shadow-sm bg-gradient-to-br from-yellow-50/60 to-orange-50/60 hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-[1.02]",
            activeFilter === "ideasInConceptualization" &&
              "ring-1 ring-yellow-400 shadow-lg",
          )}
          onClick={() => handleCardClick("ideasInConceptualization")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-700">
              Ideas in Conceptualization
            </CardTitle>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Lightbulb className="h-5 w-5 text-yellow-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-900 mb-1">
              {stats.ideasInConceptualization}
            </div>
            <p className="text-sm text-yellow-600">
              Drafts and early stage ideas
            </p>
            <div className="flex items-center gap-1 mt-2">
              <Activity className="w-3 h-3 text-yellow-500" />
              <span className="text-xs text-yellow-500 font-medium">
                Click to filter
              </span>
            </div>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border border-slate-200/50 shadow-sm bg-gradient-to-br from-green-50/60 to-emerald-50/60 hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-[1.02]",
            activeFilter === "conceptualizationCompleted" &&
              "ring-1 ring-green-400 shadow-lg",
          )}
          onClick={() => handleCardClick("conceptualizationCompleted")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700">
              Conceptualization Completed
            </CardTitle>
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900 mb-1">
              {stats.conceptualizationCompleted}
            </div>
            <p className="text-sm text-green-600">
              Successfully completed ideas
            </p>
            <div className="flex items-center gap-1 mt-2">
              <Star className="w-3 h-3 text-green-500" />
              <span className="text-xs text-green-500 font-medium">
                Click to view
              </span>
            </div>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "border border-slate-200/50 shadow-sm bg-gradient-to-br from-red-50/60 to-pink-50/60 hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-[1.02]",
            activeFilter === "approvalPending" &&
              "ring-1 ring-red-400 shadow-lg",
          )}
          onClick={() => handleCardClick("approvalPending")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-700">
              Approval Pending
            </CardTitle>
            <div className="p-2 bg-red-100 rounded-lg">
              <Timer className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-900 mb-1">
              {stats.approvalPending}
            </div>
            <p className="text-sm text-red-600">Awaiting SAM approval</p>
            <div className="flex items-center gap-1 mt-2">
              <Timer className="w-3 h-3 text-red-500" />
              <span className="text-xs text-red-500 font-medium">
                Click to review
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subtle Filters */}
      <Card className="border border-slate-200/50 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Search className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <CardTitle>Search & Filter</CardTitle>
                <CardDescription>
                  Find and organize your ideas efficiently
                  {activeFilter && (
                    <span className="text-xs text-blue-600 font-medium ml-2">
                      • Filtered by:{" "}
                      {activeFilter === "totalOpenCases"
                        ? "Total Open Cases"
                        : activeFilter === "ideasInConceptualization"
                          ? "Ideas in Conceptualization"
                          : activeFilter === "conceptualizationCompleted"
                            ? "Conceptualization Completed"
                            : activeFilter === "approvalPending"
                              ? "Approval Pending"
                              : ""}
                    </span>
                  )}
                  {lastUpdated && (
                    <span className="text-xs text-muted-foreground ml-2">
                      • Last synced: {lastUpdated.toLocaleTimeString()}
                    </span>
                  )}
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-sm">
                {filteredIdeas.length} of {userIdeas.length} ideas
              </Badge>
              {activeFilter && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="text-xs"
                >
                  <ArrowRight className="w-3 h-3 mr-1 rotate-45" />
                  Clear Filter
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by title, ID, partner, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter(value as IdeaStatus | "all")
              }
            >
              <SelectTrigger className="w-[220px] h-11">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statusOptions.map((status) => (
                  <SelectItem key={status} value={status}>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(status)}
                      {status}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Ideas Display */}
      <div className="space-y-6">
        {sortedIdeas.length === 0 ? (
          <Card className="border-0 shadow-lg">
            <CardContent className="py-16">
              <div className="text-center space-y-6">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto">
                  <Lightbulb className="w-12 h-12 text-blue-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {userIdeas.length === 0
                      ? "Start Your Innovation Journey"
                      : "No ideas match your filters"}
                  </h3>
                  <p className="text-gray-600 max-w-md mx-auto">
                    {userIdeas.length === 0
                      ? "Transform your brilliant ideas into reality. Create your first idea and begin making an impact."
                      : "Try adjusting your search terms or filters to find what you're looking for."}
                  </p>
                </div>
                {userIdeas.length === 0 && (
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    asChild
                  >
                    <Link to="/ideas/create">
                      <Plus className="w-5 h-5 mr-2" />
                      Create Your First Idea
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
            {sortedIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyIdeas;
