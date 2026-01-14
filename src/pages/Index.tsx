import { ScheduleForm } from "@/components/ScheduleForm";
import { BusinessManagement } from "@/components/BusinessManagement";
import { UserManagement } from "@/components/UserManagement";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import fortuneTechLogo from "@/assets/fortune-tech-logo.png";

const Index = () => {
  const { logout, userRole } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-[560px] flex justify-between items-center mb-8">
        <img 
          src={fortuneTechLogo} 
          alt="Fortune Tech Soft" 
          className="h-12 w-auto"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={logout}
          className="gap-2"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
      <div className="w-full max-w-[560px]">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            Google Business Profile Post Scheduler
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Schedule and manage your Google Business Profile posts.
          </p>
        </div>
        
        {/* Show Management sections only for master admin */}
        {userRole === "master" && (
          <>
            <BusinessManagement />
            <UserManagement />
          </>
        )}
        
        <div className="bg-card rounded-xl card-shadow p-6 sm:p-8">
          <ScheduleForm />
        </div>
      </div>
    </div>
  );
};

export default Index;
