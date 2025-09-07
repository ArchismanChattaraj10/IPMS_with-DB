import React, { useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Button } from "../components/ui/button.tsx";
import { Input } from "../components/ui/input.tsx";
import { Label } from "../components/ui/label.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card.tsx";
import { Alert, AlertDescription } from "../components/ui/alert.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { useAuth } from "../contexts/AuthContext.tsx";
import {
  Loader2,
  Building2,
  Users,
  Shield,
  Settings,
  Lock,
  User,
  Eye,
  EyeOff,
} from "lucide-react";
// Demo users now fetched from API

const Login: React.FC = () => {
  const { user, login, isLoading, sessionTimeout } = useAuth();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showDemoCredentials, setShowDemoCredentials] = useState(false);
  const [demoUsers, setDemoUsers] = useState<any[]>([]);
  // Fetch demo users from API when demo credentials are shown
  React.useEffect(() => {
    if (showDemoCredentials) {
      fetch("/api/users?is_active=true")
        .then((res) => res.json())
        .then((data) => setDemoUsers(data))
        .catch(() => setDemoUsers([]));
    }
  }, [showDemoCredentials]);
  const [showPassword, setShowPassword] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Always use userId as user_id for backend lookup
    if (!userId || !password) {
      setError("Please enter both User ID and password");
      return;
    }

    // Patch: If demo user, ensure userId is user.user_id
    const loginUserId = userId;
    const success = await login(loginUserId, password);
    if (!success) {
      setError(
        "Invalid credentials or user account is not active. Please check your User ID and password."
      );
    }
  };

  const handleDemoLogin = (demoUserId: string, userObj?: any) => {
  // Always use user.user_id for autofill, fallback to userId or id
  const autoUserId = userObj?.user_id || userObj?.userId || userObj?.id || demoUserId;
  setUserId(autoUserId);
  setPassword("company123");
  setError("");
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "Sales Account Manager":
        return <Users className="w-4 h-4" />;
      case "Business PMO":
        return <Building2 className="w-4 h-4" />;
      case "System Admin":
        return <Settings className="w-4 h-4" />;
      default:
        return <Users className="w-4 h-4" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "Sales Account Manager":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "Business PMO":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "System Admin":
        return "bg-purple-100 text-purple-800 border-purple-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-teal-100 flex items-center justify-center p-4">
      {/* Floating background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-teal-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
      </div>

      <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-white/90 backdrop-blur-md relative z-10">
        <CardHeader className="space-y-4 text-center pb-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Welcome Back
            </CardTitle>
            <CardDescription className="text-lg text-gray-600 mt-2">
              Sign in to your account
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="userId" className="text-gray-700 font-medium">
                User ID
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  id="userId"
                  type="text"
                  placeholder="Enter your User ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  disabled={isLoading}
                  className="pl-12 h-12 border-gray-200 focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700 font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="pl-12 pr-12 h-12 border-gray-200 focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50/50"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-10 w-10 p-0 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <Alert variant="destructive" className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-700">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-lg transition-all duration-200"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          {/* Demo Credentials Section */}
          <div className="pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowDemoCredentials(!showDemoCredentials)}
              className="w-full border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              {showDemoCredentials ? "Hide" : "Show"} Demo Accounts
            </Button>

            {showDemoCredentials && (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-gray-600 text-center">
                  Click any user to auto-fill credentials (password: company123)
                </p>
                <div className="grid gap-2 max-h-48 overflow-y-auto">
                  {demoUsers.map((user) => (
                    <Button
                      key={user.id}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDemoLogin(user.user_id || user.userId || user.id, user)}
                      className="justify-start text-left h-auto p-3 hover:bg-indigo-50 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-center gap-3 w-full">
                        {getRoleIcon(user.role)}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-gray-900">
                            {user.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            ID: {user.userId} • {user.department}
                          </div>
                          <Badge
                            variant="secondary"
                            className={`text-xs mt-1 ${getRoleBadgeColor(user.role)}`}
                          >
                            {user.role}
                          </Badge>
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-200 space-y-3">
            <div className="text-center">
              {/* OTP login removed */}
            </div>
            <p className="text-xs text-gray-500 text-center">
              Integrated Partner Management System
              <br />
              Session timeout: {Math.floor(sessionTimeout / (1000 * 60))}{" "}
              minutes
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
