import { ScheduleForm } from "@/components/ScheduleForm";
import fortuneTechLogo from "@/assets/fortune-tech-logo.png";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8">
      <div className="mb-8">
        <img 
          src={fortuneTechLogo} 
          alt="Fortune Tech Soft" 
          className="h-16 w-auto"
        />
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
        <div className="bg-card rounded-xl card-shadow p-6 sm:p-8">
          <ScheduleForm />
        </div>
      </div>
    </div>
  );
};

export default Index;
