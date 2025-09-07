import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.tsx';
import { Badge } from '../components/ui/badge.tsx';
import { Button } from '../components/ui/button.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table.tsx';
import { Progress } from '../components/ui/progress.tsx';
import { Users, TrendingUp, Clock, CheckCircle, AlertCircle, BarChart3 } from 'lucide-react';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
  total_ideas: number;
  conceptualization_count: number;
  approach_notes_count: number;
  approval_pending_count: number;
  completed_count: number;
}

interface IdeasByStatus {
  status: string;
  count: number;
  percentage: number;
}

interface RecentAssignment {
  id: number;
  interaction_id: string;
  title: string;
  assigned_to_name: string;
  assigned_by_name: string;
  status: string;
  priority: string;
  assigned_at: string;
  due_date: string | null;
}

interface TeamDashboardData {
  team_members: TeamMember[];
  total_ideas: number;
  ideas_by_status: IdeasByStatus[];
  recent_assignments: RecentAssignment[];
}

const TLDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<TeamDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useAuth();

  useEffect(() => {
    if (user && user.id) {
      fetchTeamDashboardData(user.id);
    }
  }, [user]);

  const fetchTeamDashboardData = async (userId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/ideas/team-dashboard/${userId}`);
      if (!response.ok) throw new Error('API error');
      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      setError('Failed to fetch team dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading team dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600">{error}</p>
          <Button onClick={() => user && fetchTeamDashboardData(user.id)} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Dashboard</h1>
          <p className="text-gray-600">Manage your team's ideas and assignments</p>
        </div>
  <Button onClick={() => user && fetchTeamDashboardData(user.id)} variant="outline">
          Refresh
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Ideas</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.total_ideas}</div>
            <p className="text-xs text-muted-foreground">
              Across all team members
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.team_members.length}</div>
            <p className="text-xs text-muted-foreground">
              Active team members
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData.team_members.reduce((sum, member) => 
                sum + member.conceptualization_count + member.approach_notes_count, 0
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Ideas being worked on
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData.team_members.reduce((sum, member) => sum + member.completed_count, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Successfully completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Team Members Table */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Ideas</TableHead>
                <TableHead>In Conceptualization</TableHead>
                <TableHead>Approach Notes</TableHead>
                <TableHead>Approval Pending</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Last Login</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dashboardData.team_members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell>
                    <Badge variant={member.is_active ? "default" : "secondary"}>
                      {member.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>{member.total_ideas}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{member.conceptualization_count}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{member.approach_notes_count}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{member.approval_pending_count}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-green-100 text-green-800">
                      {member.completed_count}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {member.last_login_at 
                      ? new Date(member.last_login_at).toLocaleDateString()
                      : 'Never'
                    }
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Ideas by Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Ideas by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.ideas_by_status.map((status) => (
                <div key={status.status} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{status.status}</span>
                    <span>{status.count} ({status.percentage}%)</span>
                  </div>
                  <Progress value={status.percentage} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Assignments */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardData.recent_assignments.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.recent_assignments.map((assignment) => (
                  <div key={assignment.id} className="border rounded-lg p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-sm">{assignment.title}</p>
                        <p className="text-xs text-gray-600">
                          Assigned to {assignment.assigned_to_name}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={getPriorityColor(assignment.priority)}>
                          {assignment.priority}
                        </Badge>
                        <Badge className={getStatusColor(assignment.status)}>
                          {assignment.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(assignment.assigned_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No recent assignments</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TLDashboard;
