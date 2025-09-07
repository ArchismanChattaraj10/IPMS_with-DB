import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield,
  User,
  Lock,
  Smartphone,
  CheckCircle,
  AlertCircle,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
// import { demoUsers } from "@shared/demo-data";
import { otpService } from "@/services/otpService";
import OTPVerification from "@/components/OTPVerification";

const LoginWithOTP: React.FC = () => {
  const { user, login, loginWithOTP, isLoading, requiresOTP, setRequiresOTP } =
    useAuth();
  const [activeTab, setActiveTab] = useState("password");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showOTPVerification, setShowOTPVerification] = useState(false);

  // Redirect if already logged in
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !password) return;

    setError("");
    const success = await login(selectedUserId, password);

    if (!success) {
      setError("Invalid credentials. Please try again.");
    }
  };

  const handleOTPLogin = async () => {
    if (!selectedUserId) {
      setError("Please select a user first");
      return;
    }

    setError("");
    // Show OTP verification component
    setShowOTPVerification(true);
  };

  const handleOTPVerificationSuccess = async () => {
    // Complete login after OTP verification
    const success = await loginWithOTP(selectedUserId);
    if (!success) {
      setError("Login failed after OTP verification");
      setShowOTPVerification(false);
    }
  };

  const handleBackFromOTP = () => {
    setShowOTPVerification(false);
    setRequiresOTP(false);
  };

  if (showOTPVerification) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <OTPVerification
          phoneNumber={otpService.getConfiguredPhoneNumber()}
          onVerificationSuccess={handleOTPVerificationSuccess}
          onBack={handleBackFromOTP}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <Card className="w-full max-w-md shadow-2xl border-0">
        <CardHeader className="text-center space-y-4">
          <div className="flex items-center justify-center">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
              <Building2 className="w-8 h-8 text-white" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Welcome to IPMS
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Integrated Partner Management System
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="password" className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Password
              </TabsTrigger>
              <TabsTrigger value="otp" className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                OTP
              </TabsTrigger>
            </TabsList>

            {/* User Selection (common for both tabs) */}
            <div className="space-y-3">
              <Label className="text-base font-medium">
                Select User Account
              </Label>
              <div className="space-y-2">
                {demoUsers.map((demoUser) => (
                  <button
                    key={demoUser.id}
                    onClick={() => setSelectedUserId(demoUser.userId)}
                    className={cn(
                      "w-full p-3 text-left border rounded-lg transition-all duration-200 hover:shadow-md",
                      selectedUserId === demoUser.userId
                        ? "border-blue-500 bg-blue-50 shadow-md"
                        : "border-gray-200 hover:border-gray-300",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="font-medium text-sm">
                          {demoUser.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {demoUser.department}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {demoUser.role}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <TabsContent value="password" className="space-y-4 mt-6">
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-base font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 h-12"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Demo password: <span className="font-mono">company123</span>
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={!selectedUserId || !password || isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Signing In...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Sign In with Password
                    </div>
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="otp" className="space-y-4 mt-6">
              <div className="space-y-4">
                {/* OTP Info */}
                <Alert className="border-blue-200 bg-blue-50">
                  <Smartphone className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    <div className="space-y-1">
                      <p>
                        <strong>OTP Authentication Available</strong>
                      </p>
                      <p className="text-sm">
                        Configured for:{" "}
                        <span className="font-mono">
                          {otpService.getConfiguredPhoneNumber()}
                        </span>
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>

                <Button
                  onClick={handleOTPLogin}
                  className="w-full h-12"
                  disabled={!selectedUserId || isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      Sign In with OTP
                    </div>
                  )}
                </Button>

                <div className="text-xs text-gray-500 space-y-1">
                  <p>• OTP will be sent to the registered phone number</p>
                  <p>• Valid for 5 minutes</p>
                  <p>• No password required</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Error Message */}
          {error && (
            <Alert className="mt-4 border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {/* Additional Info */}
          // OTP login feature removed
          const LoginWithOTP: React.FC = () => null;

          export default LoginWithOTP;
              <p>
