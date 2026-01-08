import { ScheduleForm } from "@/components/ScheduleForm";

const Index = () => {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[560px]">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            Schedule a Post
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Create and schedule your post with a call to action.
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
