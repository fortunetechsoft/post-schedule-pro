import { useState, useEffect, lazy, Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LogOut,
  Menu,
  LayoutDashboard,
  Calendar as CalendarIcon,
  Building2,
  CreditCard,
  Users,
  Share2,
  Sun,
  Moon
} from "lucide-react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from "@/components/ui/dropdown-menu";
import { UserProfileDialog } from "@/components/UserProfileDialog";
import { cn } from "@/lib/utils";
import fortuneTechLogo from "@/assets/fortune-tech-logo.png";

// Lazy load heavy components for better performance
const ScheduleForm = lazy(() => import("@/components/ScheduleForm").then(m => ({ default: m.ScheduleForm })));
const ScheduledPostsCalendar = lazy(() => import("@/components/ScheduledPostsCalendar").then(m => ({ default: m.ScheduledPostsCalendar })));
const BusinessManagement = lazy(() => import("@/components/BusinessManagement").then(m => ({ default: m.BusinessManagement })));
const UserManagement = lazy(() => import("@/components/UserManagement").then(m => ({ default: m.UserManagement })));
const MasterWebhookManagement = lazy(() => import("@/components/MasterWebhookManagement").then(m => ({ default: m.MasterWebhookManagement })));
const AccountManagement = lazy(() => import("@/components/AccountManagement").then(m => ({ default: m.AccountManagement })));


const Index = () => {
  const { logout, userData, userRole } = useAuth();

  // Initialize activeTab from URL parameter
  const [activeTab, setActiveTab] = useState<"publish" | "calendar" | "business" | "users" | "masterWebhooks" | "accounts">(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const validTabs = ["publish", "calendar", "business", "users", "masterWebhooks", "accounts"];
    return (tab && validTabs.includes(tab) ? tab : "publish") as any;
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : true;
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Update URL when tab changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", activeTab);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({ path: newUrl }, "", newUrl);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem("darkMode", JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  const handleToggleDarkMode = () => {
    setIsDarkMode((prev: boolean) => !prev);
  };

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  const menuItems = [
    { id: "publish" as const, label: "Publish", icon: LayoutDashboard, showForAll: true },
    { id: "calendar" as const, label: "Calendar", icon: CalendarIcon, showForAll: true },
    { id: "business" as const, label: "Businesses", icon: Building2, showForAll: true },
    { id: "accounts" as const, label: "Accounts", icon: CreditCard, showForAll: true },
    { id: "users" as const, label: "User Management", icon: Users, showForAll: false },
    { id: "masterWebhooks" as const, label: "Master Webhooks", icon: Share2, showForAll: false },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar - hidden on mobile by default */}
      <div className="hidden md:block">
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
        />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col h-screen">
        {/* Header with Logout/Menu */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border shrink-0">
          <div className="flex items-center justify-between px-4 md:px-8 py-3">

            {/* Mobile Menu Trigger (Left) */}
            <div className="md:hidden flex items-center">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="flex flex-col w-[80%] sm:w-[300px] p-0">
                  <div className="p-6 border-b">
                    <img
                      src={fortuneTechLogo}
                      alt="Fortune Tech Soft"
                      className="h-8 w-auto mb-4"
                    />
                    <div className="text-sm text-muted-foreground">
                      Navigation
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto py-4">
                    <nav className="space-y-1 px-4">
                      {menuItems.map((item) => {
                        if (!item.showForAll && userRole !== "master") return null;
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className={cn(
                              "w-full flex items-center gap-3 py-3 px-3 rounded-lg text-sm font-medium transition-colors",
                              activeTab === item.id
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            <Icon className="h-5 w-5" />
                            {item.label}
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                  <div className="p-4 border-t border-border mt-auto">
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-3"
                      onClick={handleToggleDarkMode}
                    >
                      {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                      {isDarkMode ? "Light Mode" : "Dark Mode"}
                    </Button>
                  </div>

                </SheetContent>
              </Sheet>
            </div>

            <div className="text-sm text-muted-foreground truncate max-w-[200px] md:max-w-none hidden md:block">
              Welcome back, <span className="font-medium text-foreground">{userData?.username}</span>
            </div>

            {/* Desktop Logout - REMOVED, replaced by Avatar Dropdown */}
            {/* <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 hidden md:flex"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button> */}

            {/* User Avatar Dropdown (Right) - Visible on Both Mobile and Desktop */}
            <div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={userData?.profilePicture} className="object-cover" />
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                        {userData?.username?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <UserProfileDialog>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
                      <Users className="mr-2 h-4 w-4" />
                      <span>Edit Details</span>
                    </DropdownMenuItem>
                  </UserProfileDialog>
                  <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <Suspense fallback={<div className="flex items-center justify-center py-12"><p className="text-muted-foreground">Loading...</p></div>}>
            {activeTab === "publish" && (
              <ErrorBoundary>
                <div>
                  <ScheduleForm />

                </div>
              </ErrorBoundary>
            )}

            {activeTab === "business" && (
              <ErrorBoundary>
                <div>
                  <BusinessManagement />

                </div>
              </ErrorBoundary>
            )}

            {activeTab === "calendar" && (
              <ErrorBoundary>
                <div>
                  <ScheduledPostsCalendar />

                </div>
              </ErrorBoundary>
            )}

            {activeTab === "accounts" && (
              <ErrorBoundary>
                <div>
                  <AccountManagement />

                </div>
              </ErrorBoundary>
            )}

            {activeTab === "users" && (
              <ErrorBoundary>
                <div>
                  <UserManagement />

                </div>
              </ErrorBoundary>
            )}

            {activeTab === "masterWebhooks" && (
              <ErrorBoundary>
                <div>
                  <MasterWebhookManagement />

                </div>
              </ErrorBoundary>
            )}
          </Suspense>
        </div>

        {/* Footer */}
        <footer className="border-t border-border py-4 px-8 mt-auto hidden md:block">
          <p className="text-sm text-center text-muted-foreground">
            © {new Date().getFullYear()} <span className="font-semibold text-foreground">FTSoft</span>. All rights reserved.
          </p>
        </footer>
      </main>
    </div>
  );
};

export default Index;
