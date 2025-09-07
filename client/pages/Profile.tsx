import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card.tsx";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Label } from "../components/ui/label.tsx";
import { Switch } from "../components/ui/switch.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar.tsx";
import { Separator } from "../components/ui/separator.tsx";
import {
  User,
  Bell,
  Mail,
  Building2,
  Shield,
  Save,
  Camera,
  Settings,
  CheckCircle,
} from "lucide-react";
import { cn } from "../lib/utils.ts";
// ...existing code...
import { useData } from "../contexts/DataContext.tsx";

const Profile: React.FC = () => {
  const { user } = useAuth();
  const { ideas } = useData();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    department: user?.department || "",
  });

  const [notificationSettings, setNotificationSettings] = useState({
    ideaSubmitted: true,
    approachCreated: true,
    signoffPending: true,
    jiraRaised: true,
    statusUpdates: true,
    emailNotifications: true,
    pushNotifications: false,
  });

  // Redirect to login if user is not present
  if (!user) {
    window.location.href = "/login";
    return null;
  }

  // Replace demo-data with API/service data
  // For notifications, you may need to fetch from an API or use context if available
  // Here, we assume notifications are not yet in context, so set as empty array
  const notifications: any[] = [];
  // For user ideas, filter from context
  const userIdeas = ideas.filter((idea) => idea.createdBy === user.id);
  const unreadNotifications = notifications.filter((n) => !n.read);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "Sales Account Manager":
        return <User className="w-4 h-4" />;
      case "Business PMO":
        return <Building2 className="w-4 h-4" />;
      case "Partner Manager":
        return <Shield className="w-4 h-4" />;
      case "System Admin":
        return <Settings className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "Sales Account Manager":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Business PMO":
        return "bg-green-100 text-green-800 border-green-200";
      case "Partner Manager":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "System Admin":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleSave = async () => {
    setIsSaving(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // In a real app, this would update the user data via API
    console.log("Saving profile:", profileData);
    console.log("Saving notification settings:", notificationSettings);

    setIsSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <User className="w-8 h-8 text-primary" />
            Profile Settings
          </h1>
          <p className="text-muted-foreground">
            Manage your account settings and notification preferences.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Update your personal details and contact information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Section */}
              <div className="flex items-center gap-6">
                <div className="relative">
                  <Avatar className="w-20 h-20">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="text-xl">
                      {user.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0"
                    disabled={!isEditing}
                  >
                    <Camera className="w-3 h-3" />
                  </Button>
                </div>

                <div>
                  <h3 className="text-lg font-medium">{user.name}</h3>
                  <Badge
                    variant="outline"
                    className={cn("mb-2", getRoleBadgeColor(user.role))}
                  >
                    {getRoleIcon(user.role)}
                    <span className="ml-1">{user.role}</span>
                  </Badge>
                  <p className="text-sm text-muted-foreground">
                    Member since {new Date(2024, 0, 1).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Form Fields */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={profileData.name}
                    onChange={(e) =>
                      setProfileData((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    disabled={!isEditing}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) =>
                      setProfileData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    disabled={!isEditing}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input
                    id="role"
                    value={user.role}
                    disabled
                    className="bg-muted"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={profileData.department}
                    onChange={(e) =>
                      setProfileData((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    disabled={!isEditing}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                {!isEditing ? (
                  <Button onClick={() => setIsEditing(true)}>
                    Edit Profile
                  </Button>
                ) : (
                  <>
                    <Button onClick={handleSave} disabled={isSaving}>
                      {isSaving ? (
                        <>
                          <Save className="mr-2 h-4 w-4 animate-pulse" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsEditing(false);
                        setProfileData({
                          name: user.name,
                          email: user.email,
                          department: user.department || "",
                        });
                      }}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Choose what notifications you want to receive and how.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Workflow Notifications</h4>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Idea Submitted</p>
                      <p className="text-xs text-muted-foreground">
                        When you submit an idea for review
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.ideaSubmitted}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          ideaSubmitted: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Approach Created</p>
                      <p className="text-xs text-muted-foreground">
                        When an approach document is created
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.approachCreated}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          approachCreated: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Signoff Pending</p>
                      <p className="text-xs text-muted-foreground">
                        When your approval is required
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.signoffPending}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          signoffPending: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">JIRA CR Raised</p>
                      <p className="text-xs text-muted-foreground">
                        When a JIRA ticket is created
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.jiraRaised}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          jiraRaised: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Status Updates</p>
                      <p className="text-xs text-muted-foreground">
                        Development progress updates
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.statusUpdates}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          statusUpdates: checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Delivery Preferences</h4>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <div>
                        <p className="font-medium text-sm">
                          Email Notifications
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Receive notifications via email
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationSettings.emailNotifications}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          emailNotifications: checked,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4" />
                      <div>
                        <p className="font-medium text-sm">
                          Push Notifications
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Receive browser push notifications
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={notificationSettings.pushNotifications}
                      onCheckedChange={(checked) =>
                        setNotificationSettings((prev) => ({
                          ...prev,
                          pushNotifications: checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          {/* Activity Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Activity Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Ideas Submitted
                </span>
                <span className="font-medium">{userIdeas.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Active Ideas
                </span>
                <span className="font-medium">
                  {
                    userIdeas.filter((idea) =>
                      [
                        "Draft",
                        "Submitted for Refinement",
                        "Under Review",
                      ].includes(idea.status),
                    ).length
                  }
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Approved Ideas
                </span>
                <span className="font-medium">
                  {
                    userIdeas.filter((idea) =>
                      ["Approved", "JIRA CR Raised"].includes(idea.status),
                    ).length
                  }
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  JIRA Tickets
                </span>
                <span className="font-medium">
                  {userIdeas.filter((idea) => idea.jiraTicketId).length}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Recent Notifications */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Recent Notifications</CardTitle>
                {unreadNotifications.length > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {unreadNotifications.length} unread
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {notifications.length > 0 ? (
                notifications.slice(0, 5).map((notification) => (
                  <div key={notification.id} className="p-3 border rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm line-clamp-1">
                          {notification.title}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {notification.createdAt.toLocaleDateString()}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-primary rounded-full mt-2 ml-2 flex-shrink-0" />
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No notifications yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;
