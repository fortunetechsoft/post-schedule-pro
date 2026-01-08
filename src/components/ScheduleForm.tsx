import { useState, useMemo } from "react";
import { format } from "date-fns";
import { CalendarIcon, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./ImageUpload";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const MAX_CONTENT_LENGTH = 500;

// Time options for 12-hour format with AM/PM
const TIME_OPTIONS = (() => {
  const options: { value: string; label: string }[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      const ampm = h < 12 ? "AM" : "PM";
      const hourStr = hour12.toString().padStart(2, "0");
      const minStr = m.toString().padStart(2, "0");
      const value = `${hourStr}:${minStr}:00 ${ampm}`;
      const label = `${hourStr}:${minStr} ${ampm}`;
      options.push({ value, label });
    }
  }
  return options;
})();

// DatePicker with auto-close
function DatePickerField({
  value,
  onChange,
}: {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-foreground">
        Schedule Date <span className="text-destructive">*</span>
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !value && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? format(value, "MMM d, yyyy") : <span>Pick a date</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={(date) => {
              onChange(date);
              setOpen(false);
            }}
            disabled={(date) => date < new Date()}
            initialFocus
            className="pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

// TimePicker with auto-close using dropdown
function TimePickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (time: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-foreground">
        Schedule Time <span className="text-destructive">*</span>
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !value && "text-muted-foreground"
            )}
          >
            {value || <span>Pick a time</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0" align="start">
          <div className="max-h-[200px] overflow-y-auto">
            {TIME_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  "w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors",
                  value === option.value && "bg-muted font-medium"
                )}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

type CTAType = "CALL_NOW" | "LEARN_MORE" | null;

interface FormData {
  image: File | null;
  content: string;
  ctaType: CTAType;
  websiteUrl: string;
  scheduledDate: Date | undefined;
  scheduledTime: string;
}

interface FormErrors {
  image?: string;
  content?: string;
  ctaType?: string;
  websiteUrl?: string;
  scheduledDate?: string;
  scheduledTime?: string;
}

export function ScheduleForm() {
  const [formData, setFormData] = useState<FormData>({
    image: null,
    content: "",
    ctaType: null,
    websiteUrl: "",
    scheduledDate: undefined,
    scheduledTime: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validateUrl = (url: string): boolean => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  const isFormValid = useMemo(() => {
    if (!formData.image) return false;
    if (!formData.content.trim() || formData.content.length > MAX_CONTENT_LENGTH) return false;
    if (!formData.ctaType) return false;
    if (formData.ctaType === "LEARN_MORE" && !validateUrl(formData.websiteUrl)) return false;
    if (!formData.scheduledDate) return false;
    if (!formData.scheduledTime) return false;
    return true;
  }, [formData]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= MAX_CONTENT_LENGTH) {
      setFormData((prev) => ({ ...prev, content: value }));
      if (errors.content) {
        setErrors((prev) => ({ ...prev, content: undefined }));
      }
    }
  };

  const handleCtaChange = (type: CTAType) => {
    setFormData((prev) => ({
      ...prev,
      ctaType: type,
      websiteUrl: type === "CALL_NOW" ? "" : prev.websiteUrl,
    }));
    if (errors.ctaType) {
      setErrors((prev) => ({ ...prev, ctaType: undefined }));
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, websiteUrl: value }));
    if (value && !validateUrl(value)) {
      setErrors((prev) => ({ ...prev, websiteUrl: "Please enter a valid HTTPS URL" }));
    } else {
      setErrors((prev) => ({ ...prev, websiteUrl: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid) return;

    setIsSubmitting(true);

    try {
      const formDataToSend = new FormData();
      
      if (formData.image) {
        formDataToSend.append("Upload_Image", formData.image);
      }
      
      formDataToSend.append("content", formData.content);
      formDataToSend.append("cta_type", formData.ctaType!);
      
      if (formData.ctaType === "LEARN_MORE") {
        formDataToSend.append("website_url", formData.websiteUrl);
      }

      // Send date as MM/DD/YYYY and time as hh:mm:ss AM/PM
      formDataToSend.append("schedule_date", format(formData.scheduledDate!, "MM/dd/yyyy"));
      formDataToSend.append("schedule_time", formData.scheduledTime);

      const response = await fetch(
        "https://n8n.srv1225457.hstgr.cloud/webhook-test/gmbpostshedule",
        {
          method: "POST",
          body: formDataToSend,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to submit");
      }

      setIsSuccess(true);
    } catch (error) {
      console.error("Submission error:", error);
      setErrors({ content: "Failed to submit. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mb-4">
          <Check className="w-6 h-6 text-success" />
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Post Scheduled
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          Your post has been scheduled successfully and will be published at the specified time.
        </p>
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            setIsSuccess(false);
            setFormData({
              image: null,
              content: "",
              ctaType: null,
              websiteUrl: "",
              scheduledDate: undefined,
              scheduledTime: "",
            });
          }}
        >
          Schedule Another Post
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Image Upload */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-foreground">
          Post Image <span className="text-destructive">*</span>
        </Label>
        <ImageUpload
          value={formData.image}
          onChange={(file) => {
            setFormData((prev) => ({ ...prev, image: file }));
            if (errors.image) {
              setErrors((prev) => ({ ...prev, image: undefined }));
            }
          }}
          error={errors.image}
        />
        {errors.image && (
          <p className="text-xs text-destructive">{errors.image}</p>
        )}
      </div>

      {/* Post Content */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium text-foreground">
            Post Content <span className="text-destructive">*</span>
          </Label>
          <span
            className={cn(
              "text-xs tabular-nums",
              formData.content.length > MAX_CONTENT_LENGTH * 0.9
                ? "text-destructive"
                : "text-muted-foreground"
            )}
          >
            {formData.content.length} / {MAX_CONTENT_LENGTH}
          </span>
        </div>
        <Textarea
          value={formData.content}
          onChange={handleContentChange}
          placeholder="Write your post content here..."
          className="min-h-[120px] resize-none"
        />
        {errors.content && (
          <p className="text-xs text-destructive">{errors.content}</p>
        )}
      </div>

      {/* Call To Action */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-foreground">
          Call To Action <span className="text-destructive">*</span>
        </Label>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => handleCtaChange("CALL_NOW")}
            className={cn(
              "flex-1 py-2.5 px-4 rounded-lg text-sm font-medium border transition-all",
              formData.ctaType === "CALL_NOW"
                ? "bg-foreground text-background border-foreground"
                : "bg-card text-foreground border-border hover:border-foreground/30"
            )}
          >
            Call Now
          </button>
          <button
            type="button"
            onClick={() => handleCtaChange("LEARN_MORE")}
            className={cn(
              "flex-1 py-2.5 px-4 rounded-lg text-sm font-medium border transition-all",
              formData.ctaType === "LEARN_MORE"
                ? "bg-foreground text-background border-foreground"
                : "bg-card text-foreground border-border hover:border-foreground/30"
            )}
          >
            Learn More
          </button>
        </div>
      </div>

      {/* Website URL (Conditional) */}
      {formData.ctaType === "LEARN_MORE" && (
        <div className="space-y-2 animate-fade-in">
          <Label className="text-sm font-medium text-foreground">
            Website URL <span className="text-destructive">*</span>
          </Label>
          <Input
            type="url"
            value={formData.websiteUrl}
            onChange={handleUrlChange}
            placeholder="https://example.com"
            className={cn(errors.websiteUrl && "border-destructive")}
          />
          {errors.websiteUrl && (
            <p className="text-xs text-destructive">{errors.websiteUrl}</p>
          )}
        </div>
      )}

      {/* Schedule Date */}
      <DatePickerField
        value={formData.scheduledDate}
        onChange={(date) => setFormData((prev) => ({ ...prev, scheduledDate: date }))}
      />

      {/* Schedule Time */}
      <TimePickerField
        value={formData.scheduledTime}
        onChange={(time) => setFormData((prev) => ({ ...prev, scheduledTime: time }))}
      />

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full"
        disabled={!isFormValid || isSubmitting}
      >
        {isSubmitting ? "Submitting..." : "Submit Post"}
      </Button>
    </form>
  );
}
