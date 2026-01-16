import { useState, useEffect } from "react";
import { ScheduleForm } from "@/components/ScheduleForm";
import { BusinessManagement } from "@/components/BusinessManagement";
import { UserManagement } from "@/components/UserManagement";
import { Sidebar } from "@/components/layout/Sidebar";

const Index = () => {
  const [activeTab, setActiveTab] = useState<"publish" | "business" | "users">("publish");
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : true;
  });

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

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {activeTab === "publish" && (
            <div>
              <h1 className="text-2xl font-semibold text-foreground mb-2">
                Publish Content
              </h1>
              <p className="text-muted-foreground mb-8">
                Schedule and manage your Google Business Profile posts.
              </p>
              <ScheduleForm />
            </div>
          )}

          {activeTab === "business" && (
            <div>
              <h1 className="text-2xl font-semibold text-foreground mb-2">
                Manage Businesses
              </h1>
              <p className="text-muted-foreground mb-8">
                Add, edit, and manage your business profiles.
              </p>
              <BusinessManagement />
            </div>
          )}

          {activeTab === "users" && (
            <div>
              <h1 className="text-2xl font-semibold text-foreground mb-2">
                Manage Users
              </h1>
              <p className="text-muted-foreground mb-8">
                Add, edit, and manage user accounts and permissions.
              </p>
              <UserManagement />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Index;
