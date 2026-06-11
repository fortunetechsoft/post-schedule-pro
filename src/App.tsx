import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { BusinessProvider } from "@/contexts/BusinessContext";
import { MasterWebhookProvider } from "@/contexts/MasterWebhookContext";
import { UserManagementProvider } from "@/contexts/UserManagementContext";
import { ScheduledPostsProvider } from "@/contexts/ScheduledPostsContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useDevToolsProtection } from "@/hooks/useDevToolsProtection";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppContent() {
  const { isAuthenticated } = useAuth();
  useDevToolsProtection();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? <Navigate to="/" replace /> : <Login />
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Index />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

import { AccountProvider } from "@/contexts/AccountContext";

// ... existing imports

// ... existing code

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <MasterWebhookProvider>
            <AccountProvider>
              <BusinessProvider>
                <ScheduledPostsProvider>
                  <UserManagementProvider>
                    <AppContent />
                  </UserManagementProvider>
                </ScheduledPostsProvider>
              </BusinessProvider>
            </AccountProvider>
          </MasterWebhookProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
