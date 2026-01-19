import { useState, useMemo, useRef } from "react";
import { format, startOfToday } from "date-fns";
import { CalendarIcon, Check, ChevronDown, X, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./ImageUpload";
import { EmojiPicker } from "./EmojiPicker";
import { HashtagSuggestions } from "./HashtagSuggestions";
import { PostPreview } from "./PostPreview";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBusinesses } from "@/contexts/BusinessContext";
import { useAuth } from "@/contexts/AuthContext";

const MAX_CONTENT_LENGTH = 1500;

// Generate time options for every minute in 12-hour format
const generateTimeOptions = () => {
  const options: { value: string; label: string }[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m++) {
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
};

const TIME_OPTIONS = generateTimeOptions();

// DatePicker with auto-close and today highlighting
function DatePickerField({
  value,
  onChange,
}: {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const today = startOfToday();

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
            disabled={(date) => date < today}
            defaultMonth={today}
            today={today}
            initialFocus
            className="pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

// TimePicker with minute intervals and search
function TimePickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (time: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filteredOptions = useMemo(() => {
    if (!search) return TIME_OPTIONS;
    return TIME_OPTIONS.filter((opt) =>
      opt.label.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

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
        <PopoverContent className="w-[200px] p-2" align="start">
          <Input
            placeholder="Search time..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-2"
          />
          <div className="max-h-[200px] overflow-y-auto">
            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  "w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors rounded",
                  value === option.value && "bg-muted font-medium"
                )}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setSearch("");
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
  const { businesses, loading } = useBusinesses();
  const { userData, userRole } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Filter businesses based on user access
  const accessibleBusinesses = useMemo(() => {
    if (userRole === "master") {
      return businesses;
    }
    if (userData?.businessAccess && userData.businessAccess.length > 0) {
      return businesses.filter((b) => userData.businessAccess.includes(b.id));
    }
    return [];
  }, [businesses, userData, userRole]);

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

  const isFormValid = useMemo(() => {
    if (!formData.image) return false;
    if (!formData.content.trim() || formData.content.length > MAX_CONTENT_LENGTH) return false;
    if (!formData.scheduledDate) return false;
    if (!formData.scheduledTime) return false;
    if (formData.selectedWebhooks.length === 0) return false;
    return true;
  }, [formData]);

  const selectedBusinessName = useMemo(() => {
    if (formData.selectedWebhooks.length === 0) return undefined;
    const business = accessibleBusinesses.find(
      (b) => b.id === formData.selectedWebhooks[0]
    );
    return business?.label;
  }, [formData.selectedWebhooks, accessibleBusinesses]);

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

  const handleEmojiSelect = (emoji: string) => {
    insertAtCursor(emoji);
  };

  const handleHashtagSelect = (hashtag: string) => {
    insertAtCursor(hashtag);
  };

  const insertAtCursor = (text: string) => {
    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newContent =
        formData.content.substring(0, start) +
        text +
        formData.content.substring(end);

      if (newContent.length <= MAX_CONTENT_LENGTH) {
        setFormData((prev) => ({ ...prev, content: newContent }));
        // Set cursor position after inserted text
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + text.length, start + text.length);
        }, 0);
      }
    } else {
      // Fallback: append to end
      const newContent = formData.content + text;
      if (newContent.length <= MAX_CONTENT_LENGTH) {
        setFormData((prev) => ({ ...prev, content: newContent }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid) return;

    setIsSubmitting(true);

    try {
      // Get selected webhook URLs from accessible businesses
      const selectedUrls = accessibleBusinesses
        .filter((business) => formData.selectedWebhooks.includes(business.id))
        .map((business) => business.url);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Loading businesses...</p>
      </div>
    );
  }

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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Form Section */}
      <div className="bg-card rounded-xl border border-border p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Select Business */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">
              Select Business <span className="text-destructive">*</span>
            </Label>
            {accessibleBusinesses.length === 0 ? (
              <p className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                No businesses available. Contact your administrator for access.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {accessibleBusinesses.map((business) => {
                  const isSelected = formData.selectedWebhooks.includes(business.id);
                  return (
                    <button
                      key={business.id}
                      type="button"
                      onClick={() => handleWebhookToggle(business.id)}
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-colors border",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-foreground border-border hover:border-primary"
                      )}
                    >
                      <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                        <span className="text-xs font-semibold">
                          {business.label.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="truncate max-w-[150px]">{business.label}</span>
                      {isSelected && <X className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Post Content with Emoji Picker and Image Upload */}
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
              ref={textareaRef}
              value={formData.content}
              onChange={handleContentChange}
              placeholder="Write your post content here..."
              className="min-h-[150px] resize-none"
            />
            <div className="flex items-center gap-2 border-t border-border pt-2">
              <EmojiPicker onEmojiSelect={handleEmojiSelect} />
              <HashtagSuggestions onHashtagSelect={handleHashtagSelect} />
              
              {/* Camera/Image Upload Button */}
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setFormData((prev) => ({ ...prev, image: file }));
                    if (errors.image) {
                      setErrors((prev) => ({ ...prev, image: undefined }));
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="image-upload-input"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-9 w-9",
                    formData.image && "text-primary"
                  )}
                >
                  <Camera className="h-5 w-5" />
                </Button>
              </div>
              
              {/* Show selected image name */}
              {formData.image && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="truncate max-w-[150px]">{formData.image.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => setFormData((prev) => ({ ...prev, image: null }))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            {errors.content && (
              <p className="text-xs text-destructive">{errors.content}</p>
            )}
            {errors.image && (
              <p className="text-xs text-destructive">{errors.image}</p>
            )}
          </div>

          {/* Schedule Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <DatePickerField
              value={formData.scheduledDate}
              onChange={(date) => setFormData((prev) => ({ ...prev, scheduledDate: date }))}
            />
            <TimePickerField
              value={formData.scheduledTime}
              onChange={(time) => setFormData((prev) => ({ ...prev, scheduledTime: time }))}
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full"
            disabled={!isFormValid || isSubmitting}
          >
            {isSubmitting ? "Scheduling..." : "Schedule Post"}
          </Button>
        </form>
      </div>

      {/* Preview Section */}
      <div className="bg-card rounded-xl border border-border p-6">
        <PostPreview
          image={formData.image}
          content={formData.content}
          businessName={selectedBusinessName}
        />
      </div>
    </div>
  );
}
