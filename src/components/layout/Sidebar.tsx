import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Settings,
  Users,
  LogOut,
  Building2,
  Share2,
  Moon,
  Sun,
  ChevronDown,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserProfileDialog } from "../UserProfileDialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { useState } from "react";
import fortuneTechLogo from "@/assets/fortune-tech-logo.png";

interface SidebarProps {
  activeTab: "publish" | "calendar" | "business" | "users" | "masterWebhooks" | "accounts";
  onTabChange: (tab: "publish" | "calendar" | "business" | "users" | "masterWebhooks" | "accounts") => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  activeTab,
  onTabChange,
  isDarkMode,
  onToggleDarkMode,
  isCollapsed,
  onToggleCollapse
}: SidebarProps) {
  const { userRole, logout, userData } = useAuth();
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);

  const menuItems = [
    { id: "publish" as const, label: "Publish", icon: LayoutDashboard, showForAll: true },
    { id: "calendar" as const, label: "Calendar", icon: CalendarIcon, showForAll: true },
    { id: "business" as const, label: "Businesses", icon: Building2, showForAll: true },
    { id: "accounts" as const, label: "Accounts", icon: CreditCard, showForAll: true },
    { id: "users" as const, label: "User Management", icon: Users, showForAll: false },
    { id: "masterWebhooks" as const, label: "Master Webhooks", icon: Share2, showForAll: false }, // Only for Master Admin
  ];

  return (
    <div className={cn(
      "h-screen bg-sidebar-background border-r border-sidebar-border flex flex-col transition-all duration-300 ease-in-out relative group",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Header - Logo and Dark Mode Toggle */}
      <div className={cn(
        "p-4 border-b border-sidebar-border",
        isCollapsed ? "flex flex-col items-center gap-4" : "flex items-center justify-between gap-2"
      )}>
        {/* Logo */}
        {isCollapsed ? (
          <img
            src={fortuneTechLogo}
            alt="FT"
            className="h-8 w-8 object-contain"
          />
        ) : (
          <img
            src={fortuneTechLogo}
            alt="Fortune Tech Soft"
            className="h-8 w-auto"
          />
        )}

        {/* Buttons container */}
        <div className={cn(
          "flex gap-2",
          isCollapsed && "flex-col items-center"
        )}>
          {!isCollapsed && (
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
          )}
        </div>
      </div>

      {/* Floating Collapse Button */}
      <Button
        variant="outline"
        size="icon"
        onClick={onToggleCollapse}
        className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-sidebar-border bg-sidebar-background text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground shadow-sm z-50 hidden md:flex"
      >
        {isCollapsed ? (
          <ChevronRight className="h-3 w-3" />
        ) : (
          <ChevronLeft className="h-3 w-3" />
        )}
      </Button>

      {/* User Workspace - REMOVED (Moved to Header) */}
      {/* {!isCollapsed && (
        <DropdownMenu open={isWorkspaceOpen} onOpenChange={setIsWorkspaceOpen}>
          <DropdownMenuTrigger asChild>
            <div
              className="p-4 border-b border-sidebar-border cursor-pointer hover:bg-sidebar-accent transition-colors outline-none"
            >
              <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sidebar-accent/10 cursor-pointer transition-colors group">
                <Avatar className="h-10 w-10 border-2 border-white/20 shadow-sm bg-white shrink-0">
                  <AvatarImage
                    src={userData?.profilePicture}
                    className="object-cover bg-white"
                  />
                  <AvatarFallback className="bg-white text-orange-600 font-bold text-lg">
                    {userData?.username?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-sm font-semibold truncate text-sidebar-foreground group-hover:text-primary transition-colors">
                    {userData?.username || "User Workspace"}
                  </span>
                  <span className="text-xs text-sidebar-foreground/60 truncate">
                    {userRole === "master" ? "Master Admin" : "User"}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 text-sidebar-foreground/40 ml-auto group-hover:text-primary transition-colors" />
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="start" sideOffset={0}>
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
      )} */}

      {/* Navigation Menu */}
      <TooltipProvider>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            // Only show master-only items if user is master
            if (!item.showForAll && userRole !== "master") {
              return null;
            }

            const Icon = item.icon;
            const isActive = activeTab === item.id;

            const buttonContent = (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isCollapsed ? "px-2 justify-center" : "px-3",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );

            // Wrap with tooltip when collapsed
            if (isCollapsed) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    {buttonContent}
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return buttonContent;
          })}
        </nav>
      </TooltipProvider>
    </div>
  );
}
