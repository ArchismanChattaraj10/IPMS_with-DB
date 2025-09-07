import "./global.css";

import { Toaster } from "./components/ui/toaster.tsx";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "./components/ui/sonner.tsx";
import { TooltipProvider } from "./components/ui/tooltip.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext.tsx";
import { DataProvider } from "./contexts/DataContext.tsx";
import Login from "./pages/Login.tsx";
import Layout from "./components/Layout.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import CreateIdea from "./pages/CreateIdea.tsx";
import EditIdea from "./pages/EditIdea.tsx";
import IdeaDetails from "./pages/IdeaDetails.tsx";
import JiraTracking from "./pages/JiraTracking.tsx";
import Profile from "./pages/Profile.tsx";
import ApprovalsPending from "./pages/ApprovalsPending.tsx";
import SystemAdminDashboard from "./pages/SystemAdminDashboard.tsx";
import MyIdeas from "./pages/MyIdeas.tsx";
import ApproachNotes from "./pages/ApproachNotes.tsx";
import NotFound from "./pages/NotFound.tsx";
import ErrorBoundary from "./components/ErrorBoundary.tsx";
import LoadingSpinner from "./components/LoadingSpinner.tsx";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
    children,
  }) => {
    const { user, isLoading } = useAuth();

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
          <LoadingSpinner size="lg" text="Loading IPMS..." />
        </div>
      );
    }

    return user ? <>{children}</> : <Navigate to="/login" replace />;
  };

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* OTP login route removed */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="ideas/create" element={<CreateIdea />} />
        <Route path="ideas/edit/:ideaId" element={<EditIdea />} />
        <Route path="ideas" element={<MyIdeas />} />
        <Route path="my-ideas" element={<MyIdeas />} />
        <Route path="ideas/:id" element={<IdeaDetails />} />
        <Route path="jira" element={<JiraTracking />} />
        <Route path="approvals" element={<ApprovalsPending />} />
        <Route path="approach-notes" element={<ApproachNotes />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin/dashboard" element={<SystemAdminDashboard />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
            // ...existing code...
const App = () => {
  // Only render AppRoutes once, inside providers
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider key="auth-provider">
              <DataProvider key="data-provider">
                <AppRoutes />
              </DataProvider>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

const container = document.getElementById("root")!;

// Check if root already exists to prevent React 18 createRoot warning
let root: any;
if (!(container as any)._reactRoot) {
  root = createRoot(container);
  (container as any)._reactRoot = root;
} else {
  root = (container as any)._reactRoot;
}

root.render(<App />);

export default App;
