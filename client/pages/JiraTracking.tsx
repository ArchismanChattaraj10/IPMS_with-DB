import React, { useState } from "react";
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
  CheckSquare,
  Search,
  Filter,
  ExternalLink,
  Calendar,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  PlayCircle,
  Rocket,
  Building2,
  Timer,
  Target,
  GitBranch,
} from "lucide-react";
import { cn } from "../lib/utils.ts";
// import { getJiraIdeas, getUserById, partnerNames } from "../../shared/demo-data.ts";
import { IdeaCategory, JiraStatus, PartnerName } from "../../shared/types.ts";

const partnerNames: PartnerName[] = [
  "Partner A",
  "Partner B",
  "Partner C",
  "Partner D",
  "Partner E",
];

const JiraTracking: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<JiraStatus | "all">("all");
  const [partnerFilter, setPartnerFilter] = useState<PartnerName | "all">(
    "all",
  );
  const [sortBy, setSortBy] = useState<"ageing" | "created" | "updated">(
    "created",
  );

  // Get ideas that have JIRA tickets
  // const jiraIdeas = getJiraIdeas(); // Remove or replace with real data
  const jiraIdeas = []; // Replace with real data source

  const calculateAgeing = (createDate: Date): number => {
    const now = new Date();
    const diffTime = now.getTime() - createDate.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const getAgeingColor = (days: number): string => {
    if (days > 30) return "text-red-600 bg-red-50 border-red-200";
    if (days > 14) return "text-orange-600 bg-orange-50 border-orange-200";
    return "text-green-600 bg-green-50 border-green-200";
  };

  const getStatusIcon = (status: JiraStatus) => {
    switch (status) {
      case "BRD Walkthrough":
        return <GitBranch className="w-4 h-4" />;
      case "SIT in Progress":
        return <PlayCircle className="w-4 h-4" />;
      case "Ready for Deployment":
        return <Target className="w-4 h-4" />;
      case "Production Deployment Complete":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: JiraStatus): string => {
    switch (status) {
      case "BRD Walkthrough":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "SIT in Progress":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "Ready for Deployment":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "Production Deployment Complete":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  // Filter and sort ideas
  const filteredIdeas = jiraIdeas
    .filter((idea) => {
      const matchesSearch =
        idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        idea.interactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (idea.jiraTicketId &&
          idea.jiraTicketId.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === "all" || idea.jiraStatus === statusFilter;

      const matchesPartner =
        partnerFilter === "all" || idea.partnerName === partnerFilter;

      return matchesSearch && matchesStatus && matchesPartner;
    })
    .sort((a, b) => {
      if (sortBy === "ageing") {
        const ageA = calculateAgeing(a.jiraCreateDate || new Date());
        const ageB = calculateAgeing(b.jiraCreateDate || new Date());
        return ageB - ageA;
      } else if (sortBy === "created") {
        // Sort by newest first (most recent creation date first)
        return (
          (b.jiraCreateDate?.getTime() || 0) -
          (a.jiraCreateDate?.getTime() || 0)
        );
      } else {
        // Sort by updated (using jiraCreateDate as proxy) - newest first
        return (
          (b.jiraCreateDate?.getTime() || 0) -
          (a.jiraCreateDate?.getTime() || 0)
        );
      }
    });

  const statusCounts = {
    "BRD Walkthrough": jiraIdeas.filter(
      (i) => i.jiraStatus === "BRD Walkthrough",
    ).length,
    "SIT in Progress": jiraIdeas.filter(
      (i) => i.jiraStatus === "SIT in Progress",
    ).length,
    "Ready for Deployment": jiraIdeas.filter(
      (i) => i.jiraStatus === "Ready for Deployment",
    ).length,
    "Production Deployment Complete": jiraIdeas.filter(
      (i) => i.jiraStatus === "Production Deployment Complete",
    ).length,
  };

  return (
    <div className="space-y-6">
      {/* Classic Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 text-white rounded-lg p-8 shadow-2xl border border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <CheckSquare className="w-8 h-8" />
              JIRA Change Request Tracking
            </h1>
            <p className="text-slate-300 mt-2 text-lg">
              Monitor development progress and deployment status
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold">{filteredIdeas.length}</div>
            <div className="text-slate-300 text-sm">Active Tickets</div>
          </div>
        </div>
      </div>

      {/* Status Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(statusCounts).map(([status, count]) => (
          <Card
            key={status}
            className="border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {status}
                  </p>
                  <p className="text-2xl font-bold">{count}</p>
                </div>
                <div
                  className={cn(
                    "p-2 rounded-full",
                    getStatusColor(status as JiraStatus),
                  )}
                >
                  {getStatusIcon(status as JiraStatus)}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Classic Filters Section */}
      <Card className="border-2 border-dashed border-slate-200">
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tickets, IDs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as JiraStatus | "all")
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="BRD Walkthrough">
                    BRD Walkthrough
                  </SelectItem>
                  <SelectItem value="SIT in Progress">
                    SIT in Progress
                  </SelectItem>
                  <SelectItem value="Ready for Deployment">
                    Ready for Deployment
                  </SelectItem>
                  <SelectItem value="Production Deployment Complete">
                    Production Deployment Complete
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Partner</label>
              <Select
                value={partnerFilter}
                onValueChange={(value) =>
                  setPartnerFilter(value as PartnerName | "all")
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Partners" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Partners</SelectItem>
                  {partnerNames.map((partner) => (
                    <SelectItem key={partner} value={partner}>
                      {partner}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort By</label>
              <Select
                value={sortBy}
                onValueChange={(value) =>
                  setSortBy(value as "ageing" | "created" | "updated")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ageing">Ageing (Oldest First)</SelectItem>
                  <SelectItem value="created">Date Created</SelectItem>
                  <SelectItem value="updated">Last Updated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Old School Table Design */}
      <Card className="border-2 border-slate-300 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-slate-100 to-slate-200 border-b-2 border-slate-300">
          <CardTitle className="text-xl font-bold text-slate-800">
            Development Tracking Board
          </CardTitle>
          <CardDescription className="text-slate-600">
            Complete visibility into JIRA change requests and development
            progress
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {filteredIdeas.length === 0 ? (
            <div className="text-center py-12">
              <CheckSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">
                No JIRA tickets found
              </h3>
              <p className="text-muted-foreground">
                Try adjusting your filters or search terms.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredIdeas.map((idea, index) => {
                const ageing = calculateAgeing(
                  idea.jiraCreateDate || new Date(),
                );
                const creator = null; // Replace with real user lookup if needed

                return (
                  <div
                    key={idea.id}
                    className={cn(
                      "p-6 hover:bg-slate-50 transition-colors",
                      index % 2 === 0 && "bg-white",
                      index % 2 === 1 && "bg-slate-25",
                    )}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge
                            variant="outline"
                            className="font-mono text-xs px-2 py-1"
                          >
                            {idea.jiraTicketId}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-xs px-2 py-1"
                          >
                            {idea.interactionId}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            title="Open in JIRA"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2 leading-tight">
                          {idea.title}
                        </h3>
                        <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                          {idea.roi || idea.benefitDescription}
                        </p>
                      </div>
                      <div className="text-right space-y-2 ml-6">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs px-3 py-1",
                            getStatusColor(idea.jiraStatus!),
                          )}
                        >
                          {getStatusIcon(idea.jiraStatus!)}
                          <span className="ml-1">{idea.jiraStatus}</span>
                        </Badge>
                        <div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs px-2 py-1",
                              getAgeingColor(ageing),
                            )}
                          >
                            <Timer className="w-3 h-3 mr-1" />
                            {ageing} days
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-500" />
                        <span className="font-medium text-slate-700">
                          {idea.partnerName}
                        </span>
                      </div>

                      {creator && (
                        <div className="flex items-center gap-2">
                          <Avatar className="w-4 h-4">
                            <AvatarImage
                              src={creator.avatar}
                              alt={creator.name}
                            />
                            <AvatarFallback className="text-xs">
                              {creator.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-slate-600">{creator.name}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-600">
                          {idea.jiraAssignee}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-600">
                          {idea.jiraCreateDate
                            ? formatDate(idea.jiraCreateDate)
                            : "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default JiraTracking;
