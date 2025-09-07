import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext.tsx";
import { useData } from "../contexts/DataContext.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table.tsx";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../components/ui/alert-dialog.tsx";
import {
  Settings,
  Users,
  Building2,
  Activity,
  Shield,
  Database,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle,
  Clock,
  Server,
  Monitor,
  UserCheck,
  UserX,
  Globe,
  Lock,
  Unlock,
} from "lucide-react";
import { cn } from "../lib/utils.ts";
import { toast } from "../hooks/use-toast.ts";
import { User } from "../../shared/types.ts";

const SystemAdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { users, refreshData, isLoading, lastUpdated } = useData();
  const [activeTab, setActiveTab] = useState<
    "overview" | "users" | "partners" | "system"
  >("overview");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newPartner, setNewPartner] = useState("");
  // Partners state replaces partnerNames demo-data
  const [partners, setPartners] = useState<string[]>([]);

  // System metrics (simulated)
  const [systemMetrics, setSystemMetrics] = useState({
    uptime: "99.9%",
    activeUsers: users.filter((u) => u.isActive).length,
    totalUsers: users.length,
    dataIntegrity: "Healthy",
    lastBackup: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    apiCalls: "1,234",
    errors: "0",
  });

  useEffect(() => {
    if (user) {
      refreshData(user.id, user.role);
    }
  }, [user?.id, user?.role, refreshData]);

  if (!user || user.role !== "System Admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              System Administrator access required.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleToggleUserStatus = (userId: string) => {
    // Simulate user status toggle
    toast({
      title: "User Status Updated",
      description: "User access has been modified successfully.",
    });
  };

  const handleDeleteUser = (userId: string) => {
    toast({
      title: "User Removed",
      description: "User has been removed from the system.",
      variant: "destructive",
    });
  };

  const handleAddPartner = () => {
    if (newPartner.trim()) {
      setPartners((prev) => [...prev, newPartner.trim()]);
      toast({
        title: "Partner Added",
        description: `${newPartner} has been added to the system.`,
      });
      setNewPartner("");
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* System Health Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-green-700">
                  System Uptime
                </p>
                <div className="text-3xl font-bold text-green-900">
                  {systemMetrics.uptime}
                </div>
                <p className="text-xs text-green-600">Last 30 days</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-500 flex items-center justify-center">
                <Server className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-blue-700">
                  Active Users
                </p>
                <div className="text-3xl font-bold text-blue-900">
                  {systemMetrics.activeUsers}/{systemMetrics.totalUsers}
                </div>
                <p className="text-xs text-blue-600">Currently online</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-500 flex items-center justify-center">
                <Users className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-violet-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-purple-700">API Calls</p>
                <div className="text-3xl font-bold text-purple-900">
                  {systemMetrics.apiCalls}
                </div>
                <p className="text-xs text-purple-600">Today</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-500 flex items-center justify-center">
                <Activity className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-red-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-orange-700">
                  System Errors
                </p>
                <div className="text-3xl font-bold text-orange-900">
                  {systemMetrics.errors}
                </div>
                <p className="text-xs text-orange-600">Last 24 hours</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-500 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Monitor className="h-6 w-6" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Database</span>
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Healthy
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">API Services</span>
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Online
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Authentication</span>
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Active
                </Badge>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Last Backup</span>
                <span className="text-sm text-muted-foreground">
                  {systemMetrics.lastBackup.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Data Integrity</span>
                <Badge className="bg-green-100 text-green-800">
                  {systemMetrics.dataIntegrity}
                </Badge>
              </div>
              {lastUpdated && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Last Updated</span>
                  <span className="text-sm text-muted-foreground">
                    {lastUpdated.toLocaleTimeString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderUsers = () => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-3">
              <Users className="h-6 w-6" />
              User Management
            </CardTitle>
            <CardDescription>
              Manage system users and their access levels
            </CardDescription>
          </div>
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Add User
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      {user.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div>
                      <div className="font-medium">{user.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {user.email}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{user.role}</Badge>
                </TableCell>
                <TableCell>{user.department}</TableCell>
                <TableCell>
                  <Badge
                    className={
                      user.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }
                  >
                    {user.isActive ? (
                      <>
                        <UserCheck className="w-3 h-3 mr-1" />
                        Active
                      </>
                    ) : (
                      <>
                        <UserX className="w-3 h-3 mr-1" />
                        Inactive
                      </>
                    )}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date().toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleUserStatus(user.id)}
                    >
                      {user.isActive ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <Unlock className="w-4 h-4" />
                      )}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove User</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove {user.name}? This
                            action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderPartners = () => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-3">
              <Building2 className="h-6 w-6" />
              Partner Management
            </CardTitle>
            <CardDescription>
              Manage system partners and integrations
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-3">
          <Input
            placeholder="Enter partner name..."
            value={newPartner}
            onChange={(e) => setNewPartner(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleAddPartner} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Partner
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {partners.map((partner, index) => (
            <Card key={index} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium">{partner}</h4>
                    <p className="text-sm text-muted-foreground">
                      Active Integration
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-800">
                    <Globe className="w-3 h-3 mr-1" />
                    Connected
                  </Badge>
                  <Button variant="ghost" size="sm">
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderSystem = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Settings className="h-6 w-6" />
            System Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <h4 className="font-medium">Security Settings</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Two-Factor Authentication</span>
                  <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Session Timeout</span>
                  <span className="text-sm text-muted-foreground">
                    30 minutes
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Password Policy</span>
                  <Badge className="bg-blue-100 text-blue-800">Strong</Badge>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Data Management</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Auto Backup</span>
                  <Badge className="bg-green-100 text-green-800">Daily</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Data Retention</span>
                  <span className="text-sm text-muted-foreground">7 years</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Audit Logging</span>
                  <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Database className="h-6 w-6" />
            System Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Button variant="outline" className="h-16 flex-col gap-2">
              <RefreshCw className="w-5 h-5" />
              Refresh Cache
            </Button>
            <Button variant="outline" className="h-16 flex-col gap-2">
              <Database className="w-5 h-5" />
              Backup Now
            </Button>
            <Button variant="outline" className="h-16 flex-col gap-2">
              <Activity className="w-5 h-5" />
              View Logs
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-gray-800 to-black p-8 text-white shadow-2xl">
        <div className="relative z-10 flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">
              System Administration
            </h1>
            <p className="text-white/90 text-lg">
              Complete system management and configuration
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant="secondary"
              className="bg-white/20 text-white border-white/30"
            >
              <Shield className="w-4 h-4 mr-2" />
              Admin Access
            </Badge>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => refreshData(user.id, user.role)}
              disabled={isLoading}
              className="bg-white/20 hover:bg-white/30 text-white border-white/30"
            >
              <RefreshCw
                className={cn("w-5 h-5 mr-2", isLoading && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b">
        <nav className="flex space-x-8">
          {[
            { id: "overview", label: "Overview", icon: Monitor },
            { id: "users", label: "Users", icon: Users },
            { id: "partners", label: "Partners", icon: Building2 },
            { id: "system", label: "System", icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && renderOverview()}
      {activeTab === "users" && renderUsers()}
      {activeTab === "partners" && renderPartners()}
      {activeTab === "system" && renderSystem()}
    </div>
  );
};

export default SystemAdminDashboard;
