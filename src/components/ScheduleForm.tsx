import { useState, useMemo } from "react";
import { format } from "date-fns";
import { CalendarIcon, Check, ChevronDown } from "lucide-react";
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

const MAX_CONTENT_LENGTH = 750;

// Webhook options with display names and URLs
const WEBHOOK_OPTIONS = [
  { id: "dr_rohits", label: "Dr Rohits Vijaya Dental", url: "https://flow.ftsoft.in/webhook-test/drrohitsgmbpost" },
  { id: "deeksha", label: "Deeksha Hospital", url: "https://flow.ftsoft.in/webhook-test/deekshahospital" },
  { id: "sai_sri_ivf", label: "Sai Sri IVF", url: "https://flow.ftsoft.in/webhook-test/gmb-post-sai-sri-ivf" },
  { id: "krishh", label: "Krishh Clinics", url: "https://flow.ftsoft.in/webhook-test/gmb-post-krishh-clinics" },
  { id: "star_dental", label: "Star Dental Tirupati", url: "https://flow.ftsoft.in/webhook-test/gmb-post-star-dental-tir" },
  { id: "sai_sri_ortho", label: "Sai Sri Ortho", url: "https://flow.ftsoft.in/webhook-test/gmb-post-sai-sri-ortho" },
  { id: "others", label: "Others", url: "https://flow.ftsoft.in/webhook-test/gmb-post-others" },
] as const;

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
  selectedWebhooks: string[];
}

interface FormErrors {
  image?: string;
  content?: string;
  ctaType?: string;
  websiteUrl?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  webhooks?: string;
}

export function ScheduleForm() {
  const [formData, setFormData] = useState<FormData>({
    image: null,
    content: "",
    ctaType: null,
    websiteUrl: "",
    scheduledDate: undefined,
    scheduledTime: "",
    selectedWebhooks: [],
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
    if (!formData.scheduledDate) return false;
    if (!formData.scheduledTime) return false;
    if (formData.selectedWebhooks.length === 0) return false;
    return true;
  }, [formData]);

  const handleWebhookToggle = (webhookId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedWebhooks: prev.selectedWebhooks.includes(webhookId)
        ? prev.selectedWebhooks.filter((id) => id !== webhookId)
        : [...prev.selectedWebhooks, webhookId],
    }));
  };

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
      // Get selected webhook URLs
      const selectedUrls = WEBHOOK_OPTIONS
        .filter((webhook) => formData.selectedWebhooks.includes(webhook.id))
        .map((webhook) => webhook.url);

      // Send to each selected webhook independently
      const requests = selectedUrls.map(async (url) => {
        const formDataToSend = new FormData();
        
        if (formData.image) {
          formDataToSend.append("Upload_Image", formData.image);
        }
        
        formDataToSend.append("content", formData.content);

        // Send date as MM/DD/YYYY and time as hh:mm:ss AM/PM
        formDataToSend.append("schedule_date", format(formData.scheduledDate!, "MM/dd/yyyy"));
        formDataToSend.append("schedule_time", formData.scheduledTime);

        // Use no-cors mode to handle CORS restrictions on webhook endpoints
        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          body: formDataToSend,
        });

        return true;
      });

      await Promise.all(requests);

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
              selectedWebhooks: [],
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

      {/* Select Business */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-foreground">
          Select Business <span className="text-destructive">*</span>
        </Label>
      <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-between text-left font-normal",
                formData.selectedWebhooks.length === 0 && "text-muted-foreground"
              )}
            >
              <span className="truncate">
                {formData.selectedWebhooks.length === 0
                  ? "Select business..."
                  : (() => {
                      const selectedLabels = WEBHOOK_OPTIONS
                        .filter((w) => formData.selectedWebhooks.includes(w.id))
                        .map((w) => w.label);
                      if (selectedLabels.length === 1) {
                        return selectedLabels[0];
                      }
                      return `${selectedLabels[0]}, +${selectedLabels.length - 1} more`;
                    })()}
              </span>
              <ChevronDown className="ml-2 h-4 w-4 opacity-50 shrink-0" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-50 bg-popover border border-border shadow-lg" align="start">
            <div className="max-h-[250px] overflow-y-auto p-2">
              {WEBHOOK_OPTIONS.map((webhook) => (
                <label
                  key={webhook.id}
                  className="flex items-center gap-3 cursor-pointer px-2 py-2 rounded-md hover:bg-muted transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={formData.selectedWebhooks.includes(webhook.id)}
                    onChange={() => handleWebhookToggle(webhook.id)}
                    className="h-4 w-4 rounded border-border text-foreground focus:ring-foreground"
                  />
                  <span className="text-sm text-foreground">{webhook.label}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        {formData.selectedWebhooks.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Please select at least one business
          </p>
        )}
      </div>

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
