import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import fortuneTechLogo from "@/assets/fortune-tech-logo.png";
import {
  PenLine,
  Building2,
  Users,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  activeTab: "publish" | "business" | "users";
  onTabChange: (tab: "publish" | "business" | "users") => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export function Sidebar({
  activeTab,
  onTabChange,
  isDarkMode,
  onToggleDarkMode,
}: SidebarProps) {
  const { logout, userRole, userData } = useAuth();
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);

  const username = userData?.username || "User";

  const menuItems = [
    {
      id: "publish" as const,
      label: "Publish Content",
      icon: PenLine,
      showForAll: true,
    },
    {
      id: "business" as const,
      label: "Manage Businesses",
      icon: Building2,
      showForAll: false, // Master only
    },
    {
      id: "users" as const,
      label: "Manage Users",
      icon: Users,
      showForAll: false, // Master only
    },
  ];

  return (
    <div className="w-64 h-screen bg-sidebar-background border-r border-sidebar-border flex flex-col">
      {/* Logo and Dark Mode Toggle */}
      <div className="p-4 flex items-center justify-between border-b border-sidebar-border">
        <img
          src={fortuneTechLogo}
          alt="Fortune Tech Soft"
          className="h-8 w-auto"
        />
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleDarkMode}
          className="h-8 w-8 text-sidebar-foreground hover:text-foreground"
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* User Workspace */}
      <div
        className="p-4 border-b border-sidebar-border cursor-pointer hover:bg-sidebar-accent transition-colors"
        onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-lg">
            {username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {username}'s Workspace
            </p>
            <p className="text-xs text-muted-foreground">
              {userRole === "master" ? "Master Admin" : "User"}
            </p>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              isWorkspaceOpen && "rotate-180"
            )}
          />
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          // Only show master-only items if user is master
          if (!item.showForAll && userRole !== "master") {
            return null;
          }

          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={logout}
        >
          <LogOut className="h-5 w-5" />
          Logout
        </Button>
      </div>
    </div>
  );
}
