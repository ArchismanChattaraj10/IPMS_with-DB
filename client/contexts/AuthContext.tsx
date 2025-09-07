import React, { createContext, useContext, useState, useEffect } from "react";
import { User, LoginRequest, LoginResponse } from "../../shared/types.ts";

// Placeholder for getUserByUserId. Replace with real service/context logic as needed.
async function getUserByUserId(userId: string) {
  try {
    const res = await fetch(`/api/users/${userId}`);
    if (!res.ok) return null;
    const user = await res.json();
    return user;
  } catch {
    return null;
  }
}

interface AuthContextType {
  user: User | null;
  login: (userId: string, password: string) => Promise<boolean>;
  loginWithOTP: (userId: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  sessionTimeout: number;
  requiresOTP: boolean;
  setRequiresOTP: (required: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Export the context for debugging
export { AuthContext };

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    console.error(
      "AuthContext is undefined. Make sure useAuth is called within an AuthProvider.",
    );
    console.error("Current context:", context);
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requiresOTP, setRequiresOTP] = useState(false);
  const [sessionTimeout] = useState(30 * 60 * 1000); // 30 minutes

  useEffect(() => {
    // Check for saved user and session validity
    const savedUser = localStorage.getItem("currentUser");
    const sessionTimestamp = localStorage.getItem("sessionTimestamp");

    if (savedUser && sessionTimestamp) {
      const sessionAge = Date.now() - parseInt(sessionTimestamp);
      if (sessionAge < sessionTimeout) {
        setUser(JSON.parse(savedUser));
      } else {
        // Session expired
        localStorage.removeItem("currentUser");
        localStorage.removeItem("sessionTimestamp");
      }
    }
    setIsLoading(false);
  }, [sessionTimeout]);

  // Auto-logout on session timeout
  useEffect(() => {
    if (!user) return;

    const timeoutId = setTimeout(() => {
      logout();
    }, sessionTimeout);

    return () => clearTimeout(timeoutId);
  }, [user, sessionTimeout]);

  const login = async (userId: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, password }),
      });
      if (!res.ok) {
        setIsLoading(false);
        return false;
      }
      const foundUser = await res.json();
      setUser(foundUser);
      localStorage.setItem("currentUser", JSON.stringify(foundUser));
      localStorage.setItem("sessionTimestamp", Date.now().toString());
      setIsLoading(false);
      return true;
    } catch (error) {
      setIsLoading(false);
      return false;
    }
  };

  const loginWithOTP = async (userId: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Find user by userId
      const foundUser = await getUserByUserId(userId);
      if (foundUser && foundUser.isActive) {
        // Set user and session
        setUser(foundUser);
        localStorage.setItem("currentUser", JSON.stringify(foundUser));
        localStorage.setItem("sessionTimestamp", Date.now().toString());
        setRequiresOTP(false);
        setIsLoading(false);
        return true;
      } else {
        setIsLoading(false);
        return false;
      }
    } catch (error) {
      console.error("Login error:", error);
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
  setUser(null);
  setRequiresOTP(false);
  localStorage.removeItem("currentUser");
  localStorage.removeItem("sessionTimestamp");
  window.location.href = "/login";
  };

  const value = {
    user,
    login,
    loginWithOTP,
    logout,
    isLoading,
    sessionTimeout,
    requiresOTP,
    setRequiresOTP,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
