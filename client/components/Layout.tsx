import React, { useState } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";

import React, { useState, useEffect } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";
import { Button } from "./ui/button.tsx";
import { Badge } from "./ui/badge.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu.tsx";
import { Building2, Users, Shield, Home, Lightbulb, CheckSquare, Bell, User, LogOut, Menu, FileText } from "lucide-react";
import { cn } from "../lib/utils.ts";
import { toast } from "../hooks/use-toast.ts";

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.95) {
        const newNotification = {
          id: Date.now().toString(),
          title: "New Notification",
          message: "You have a new notification.",
          createdAt: new Date(),
          read: false,
        };
        setNotifications(prev => [newNotification, ...prev]);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home, roles: ["System Admin", "Business PMO", "Sales Account Manager"] },
    { name: "My Ideas", href: "/my-ideas", icon: Lightbulb, roles: ["Sales Account Manager"] },
    { name: "Pending Approvals", href: "/pending-approvals", icon: CheckSquare, roles: ["Sales Account Manager"] },
    { name: "Approach Notes", href: "/approach-notes", icon: FileText, roles: ["Business PMO"] },
    { name: "Admin Dashboard", href: "/admin/dashboard", icon: Shield, roles: ["System Admin"] },
    { name: "User Management", href: "/admin/users", icon: Users, roles: ["System Admin"] },
  ];

  const userNavigation = navigation.filter((item) => item.roles.includes(user?.role));

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard" || location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  function getRoleBadgeColor(role: string) {
    switch (role) {
      case "System Admin": return "bg-red-100 text-red-800";
      case "Business PMO": return "bg-blue-100 text-blue-800";
      case "Sales Account Manager": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  }

  function getRoleIcon(role: string) {
    switch (role) {
      case "System Admin": return <Shield className="w-4 h-4" />;
      case "Business PMO": return <Building2 className="w-4 h-4" />;
      case "Sales Account Manager": return <User className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  }

  const markAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
    toast({
      title: "Marked as read",
      description: "Notification marked as read",
    });
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(notif => ({ ...notif, read: true })));
    toast({
      title: "All notifications marked as read",
      description: `${unreadCount} notifications marked as read`,
    });
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    toast({
      title: "Notifications cleared",
      description: "All notifications have been cleared",
    });
  };

  if (!user) return null;

  return (
    <div className="bg-background min-h-screen flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 h-screen bg-white border-r border-gray-200 shadow-lg z-30">
        {/* User info */}
        <div className="p-6 border-b">
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <Badge
                variant="secondary"
                className={cn("text-xs", getRoleBadgeColor(user.role))}
              >
                {getRoleIcon(user.role)}
                <span className="ml-1">{user.role}</span>
              </Badge>
            </div>
          </div>
        </div>
        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 space-y-1">
          {userNavigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name + '-' + item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                  active
                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50",
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        {/* Sidebar footer: Add logout button here */}
        <div className="p-4 border-t border-gray-200">
          <Button
            variant="outline"
            className="w-full text-red-600 border-red-300 hover:bg-red-50"
            onClick={logout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>
      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </Button>
            <h1 className="text-xl font-semibold text-amber-800">
              {userNavigation.find((item) => isActive(item.href))?.name ||
                "Integrated Partner Management System"}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="relative">
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-2 -right-2 w-5 h-5 flex items-center justify-center p-0 text-xs"
                    >
                      {unreadCount}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-96">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs px-2"
                        onClick={markAllAsRead}
                      >
                        Mark all read
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs px-2 text-red-600 hover:text-red-700"
                        onClick={clearAllNotifications}
                      >
                        Clear all
                      </Button>
                    </div>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length > 0 ? (
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.slice(0, 10).map((notification) => (
                      <DropdownMenuItem
                        key={notification.id}
                        className={`flex flex-col items-start p-3 cursor-pointer border-l-2 ${
                          notification.read
                            ? "border-l-transparent bg-gray-50/50"
                            : "border-l-blue-500 bg-blue-50/30"
                        } hover:bg-gray-100 transition-colors`}
                        onClick={() => markAsRead(notification.id)}
                      >
                        <div className="flex items-start justify-between w-full">
                          <div className="flex-1 min-w-0">
                            <div className={`font-medium ${!notification.read ? "text-blue-900" : "text-gray-700"}`}>
                              {notification.title}
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {notification.message}
                            </div>
                            <div className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                              <span>{notification.createdAt.toLocaleDateString()}</span>
                              {!notification.read && (
                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                                  New
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </div>
                ) : (
                  <DropdownMenuItem disabled className="text-center py-8">
                    <div className="flex flex-col items-center gap-2">
                      <Bell className="h-8 w-8 text-gray-300" />
                      <span>No notifications</span>
                    </div>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback>
                      {user.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      logout();
                    }}
                    className="flex items-center gap-2 text-destructive"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {/* Page content */}
        <main className="p-4 mt-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
