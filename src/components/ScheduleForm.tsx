import { useState, useMemo, useRef, useEffect } from "react";
import { format, startOfToday } from "date-fns";
import { CalendarIcon, Check, ChevronDown, ChevronsUpDown, X, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./ImageUpload";
import { EmojiPicker } from "./EmojiPicker";
import { HashtagSuggestions } from "./HashtagSuggestions";
import { VoiceInput } from "./VoiceInput";
import { PostPreview } from "./PostPreview";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { useBusinesses } from "@/contexts/BusinessContext";
import { useMasterWebhooks } from "@/contexts/MasterWebhookContext";
import { useAccounts } from "@/contexts/AccountContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { UnifiedDateTimePicker } from "./UnifiedDateTimePicker";
import { API_BASE_URL } from "@/lib/api-config";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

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





type CTAType = "CALL_NOW" | "LEARN_MORE" | null;

interface FormData {
  image: File | null;
  imageUrl?: string;
  content: string;
  ctaType: CTAType;
  websiteUrl: string;
  scheduledDate: Date | undefined;
  scheduledTime: string;
  selectedBusiness: string;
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
  const { businesses, loading, updateBusiness } = useBusinesses();
  const { masterWebhooks } = useMasterWebhooks();
  const { accounts } = useAccounts();
  const { userRole, userData } = useAuth();
  const { toast } = useToast();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    selectedBusiness: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Image Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const processImageUpload = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress for UX
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return 99;
        }
        return prev + 5;
      });
    }, 100);

    try {
      const formDataPayload = new FormData();
      formDataPayload.append('file', file);

      // Add header for business name folder organization
      const headers: HeadersInit = {};
      const businessName = accessibleBusinesses.find(b => b.id === formData.selectedBusiness)?.label;
      if (businessName) {
        headers['X-Business-Name'] = businessName;
      }

      // Actual upload to server
      const response = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: headers,
        body: formDataPayload,
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();

      // Complete
      clearInterval(interval);
      setUploadProgress(100);

      // Update form with URL
      setFormData(prev => ({ ...prev, imageUrl: data.url }));

      toast({
        title: "Image uploaded",
        description: "Image successfully saved to server",
      });

    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Could not upload image to server. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  useEffect(() => {
    if (formData.image) {
      const url = URL.createObjectURL(formData.image);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [formData.image]);

  const isFormValid = useMemo(() => {
    if (!formData.image) return false;
    if (!formData.content.trim() || formData.content.length > MAX_CONTENT_LENGTH) return false;
    if (!formData.scheduledDate) return false;
    if (!formData.scheduledTime) return false;
    if (!formData.selectedBusiness) return false;
    return true;
  }, [formData]);

  const selectedBusinessName = useMemo(() => {
    if (!formData.selectedBusiness) return undefined;
    const business = accessibleBusinesses.find(
      (b) => b.id === formData.selectedBusiness
    );
    return business?.label;
  }, [formData.selectedBusiness, accessibleBusinesses]);

  // Get hashtags from the selected business
  const businessHashtags = useMemo(() => {
    if (!formData.selectedBusiness) return [];
    const business = businesses.find(
      (b) => b.id === formData.selectedBusiness
    );
    if (!business || !business.hashtags) return [];
    // Parse comma-separated hashtags
    return business.hashtags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .map(tag => tag.startsWith('#') ? tag : `#${tag}`);
  }, [formData.selectedBusiness, businesses]);

  const handleBusinessChange = (businessId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedBusiness: businessId,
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

  const handleAddHashtag = async (newHashtag: string) => {
    if (!formData.selectedBusiness) return;

    const business = businesses.find(b => b.id === formData.selectedBusiness);
    if (!business) return;

    // Add new hashtag to existing hashtags
    const currentHashtags = business.hashtags || '';
    const hashtagsArray = currentHashtags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    // Don't add if it already exists
    const normalizedNew = newHashtag.toLowerCase();
    if (hashtagsArray.some(tag => tag.toLowerCase() === normalizedNew)) {
      toast({
        title: "Hashtag already exists",
        description: `${newHashtag} is already added to this business.`,
        variant: "destructive",
      });
      return;
    }

    // Add the new hashtag
    hashtagsArray.push(newHashtag);
    const updatedHashtags = hashtagsArray.join(',');

    // Update the business
    await updateBusiness(business.id, business.label, business.masterWebhookId, updatedHashtags, business.locationId || '', business.accountId || '', business.logo);

    toast({
      title: "Hashtag added!",
      description: `${newHashtag} has been added to ${business.label}`,
    });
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
      const businessId = formData.selectedBusiness;
      if (!businessId) {
        throw new Error("Please select a business");
      }

      const business = businesses.find(b => b.id === businessId);
      if (!business) {
        throw new Error(`Business with ID ${businessId} not found`);
      }

      const masterWebhook = masterWebhooks.find(mw => mw.id === business.masterWebhookId);
      if (!masterWebhook) {
        throw new Error(`No Master Webhook found for business: ${business.label}`);
      }

      const payload = new FormData();
      payload.append("master_webhook_id", masterWebhook.id);
      payload.append("business_id", business.id);
      payload.append("business_name", business.label);
      payload.append("user_id", userData?.id || "unknown");
      payload.append("content", formData.content);

      // Add new business fields to webhook payload
      payload.append("location_id", business.locationId || "");

      // Handle Account ID and Name
      const businessAccountId = business.accountId || "";
      payload.append("account_id", businessAccountId); // Keep existing behavior for ID

      // Lookup Account Name
      let accountName = "";
      if (businessAccountId) {
        // First try to find by customId (the user facing ID e.g. ACC-123)
        // because that is what we stored in business.accountId
        const account = accounts.find(a => a.customId === businessAccountId);
        if (account) {
          accountName = account.name;
        }
      }
      payload.append("account_name", accountName);

      if (formData.scheduledDate && formData.scheduledTime) {
        // Combine date and time into a single Date object
        const [timePart, period] = formData.scheduledTime.split(' ');
        let [hours, minutes] = timePart.split(':').map(Number);
        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        const scheduledDateTime = new Date(formData.scheduledDate);
        scheduledDateTime.setHours(hours, minutes, 0, 0);

        // Format DATE as: M/D/YYYY (e.g., 1/19/2026)
        const month = scheduledDateTime.getMonth() + 1;
        const day = scheduledDateTime.getDate();
        const year = scheduledDateTime.getFullYear();
        let hour12 = scheduledDateTime.getHours();
        const minute = scheduledDateTime.getMinutes();
        const second = scheduledDateTime.getSeconds();
        const ampm = hour12 >= 12 ? 'PM' : 'AM';
        hour12 = hour12 % 12;
        hour12 = hour12 ? hour12 : 12; // the hour '0' should be '12'

        // Format DATE as: M/D/YYYY (e.g., 1/19/2026)
        const formattedDate = `${month}/${day}/${year}`;

        // Format TIME as: h:mm:ss AM/PM (e.g., 3:05:00 PM)
        const formattedTime = `${hour12}:${minute.toString().padStart(2, '0')}:${second.toString().padStart(2, '0')} ${ampm}`;

        // Send as SEPARATE fields
        payload.append("scheduled_date", formattedDate);
        payload.append("scheduled_time", formattedTime);
      }
      payload.append("is_scheduled", String(!!formData.scheduledDate));

      if (formData.image) {
        payload.append("image", formData.image);
        // Ensure image_url is sent, with a fallback if missing (though the UI forces upload)
        if (formData.imageUrl) {
          payload.append("image_url", formData.imageUrl);
        } else {
          // Fallback if somehow upload didn't finish or failed but they clicked submit (which shouldn't happen ideally)
          // or if they are testing without a real backend response yet.
          // However, to satisfy the user request "send any Demi URL":
          payload.append("image_url", "https://add-your-image-url-here.com/placeholder.jpg");
        }
      }

      const response = await fetch(masterWebhook.url, {
        method: "POST",
        body: payload,
      });

      if (!response.ok) {
        throw new Error(`Webhook responded with status: ${response.status}`);
      }

      toast({
        title: "Post Scheduled",
        description: "Your post has been scheduled successfully.",
        variant: "default",
      });

      // Partial reset: Clear content/image but keep Business/Date/Time
      setFormData((prev) => ({
        ...prev,
        image: null,
        imageUrl: undefined,
        content: "",
        ctaType: null,
        websiteUrl: "",
        // Keep selectedBusiness, scheduledDate, scheduledTime
      }));

    } catch (error) {
      console.error("Submission error:", error);
      toast({
        title: "Submission Failed",
        description: (error as Error).message || "An unexpected error occurred.",
        variant: "destructive",
      });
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

  // Success screen removed as requested - form stays visible


  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_30%] gap-6">
      {/* Form Section - 70% on desktop, full width on mobile */}
      <div className="bg-card rounded-xl border border-border p-6 order-1 lg:order-1">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Select Business */}
          <div className="space-y-3">
            <Label className="text-base font-semibold text-foreground">
              Select Business <span className="text-destructive">*</span>
            </Label>
            {accessibleBusinesses.length === 0 ? (
              <p className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                No businesses available. Contact your administrator for access.
              </p>
            ) : (
              <Select
                value={formData.selectedBusiness}
                onValueChange={handleBusinessChange}
              >
                <SelectTrigger className="w-full h-11 text-base">
                  <SelectValue placeholder="Select a business" />
                </SelectTrigger>
                <SelectContent>
                  {accessibleBusinesses.map((business) => (
                    <SelectItem key={business.id} value={business.id}>
                      {business.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <HashtagSuggestions
                onHashtagSelect={handleHashtagSelect}
                customHashtags={businessHashtags}
                businessName={selectedBusinessName}
                onAddHashtag={handleAddHashtag}
                disabled={userRole !== 'master' && !userData?.hashtagAccess}
              />

              {/* Camera/Image Upload Button */}
              <div>
                <ImageUpload
                  value={formData.image}
                  onChange={(file) => {
                    if (file) {
                      setFormData(prev => ({ ...prev, image: file, imageUrl: undefined }));
                      if (errors.image) {
                        setErrors(prev => ({ ...prev, image: undefined }));
                      }
                      // Trigger upload process immediately
                      processImageUpload(file);
                    }
                  }}
                  trigger={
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
                  }
                />
              </div>

              {/* Upload Progress or Selected Image */}
              {(isUploading || formData.image) && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
                  {/* Progress Circle or Preview Image */}
                  {isUploading ? (
                    <div className="relative h-10 w-10 flex items-center justify-center">
                      <svg className="transform -rotate-90 w-10 h-10">
                        <circle
                          className="text-muted/50 stroke-current"
                          strokeWidth="3"
                          stroke="currentColor"
                          fill="transparent"
                          r="16"
                          cx="20"
                          cy="20"
                        />
                        <circle
                          className="text-primary stroke-current transition-all duration-300 ease-in-out"
                          strokeWidth="3"
                          strokeDasharray={2 * Math.PI * 16}
                          strokeDashoffset={(2 * Math.PI * 16) - ((uploadProgress / 100) * (2 * Math.PI * 16))}
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="transparent"
                          r="16"
                          cx="20"
                          cy="20"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-bold">{uploadProgress}%</span>
                    </div>
                  ) : (
                    previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="h-10 w-10 object-cover rounded-md border"
                      />
                    )
                  )}

                  {/* Status Text or File Name */}
                  <div className="flex-1 min-w-0">
                    {isUploading ? (
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">Uploading image...</span>
                        <span className="text-xs">Please wait for completion</span>
                      </div>
                    ) : (
                      <span className="truncate block font-medium text-foreground">
                        {(() => {
                          if (!formData.image?.name) return "";
                          // Truncate to first 2 words as requested
                          const nameParts = formData.image.name.split(' ');
                          if (nameParts.length <= 2) return formData.image.name;
                          return nameParts.slice(0, 2).join(' ') + '...';
                        })()}
                      </span>
                    )}
                  </div>

                  {/* Delete Button (disabled during upload) */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    disabled={isUploading}
                    onClick={() => setFormData((prev) => ({ ...prev, image: null, imageUrl: undefined }))}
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

          {/* Schedule Date & Time - Sticky */}
          <div className="sticky top-4 z-10 bg-card border border-border rounded-lg p-4 shadow-sm">
            <UnifiedDateTimePicker
              date={formData.scheduledDate}
              time={formData.scheduledTime}
              onDateChange={(date) => setFormData((prev) => ({ ...prev, scheduledDate: date }))}
              onTimeChange={(time) => setFormData((prev) => ({ ...prev, scheduledTime: time }))}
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

      {/* Preview Section - Fixed height to prevent image resizing */}
      <div className="bg-card rounded-xl border border-border p-6 lg:sticky lg:top-6 order-2 lg:order-2 lg:max-h-[calc(100vh-3rem)] overflow-y-auto">
        <PostPreview
          image={formData.image}
          imageUrl={previewUrl}
          content={formData.content}
          businessName={selectedBusinessName}
          logoUrl={businesses.find(b => b.id === formData.selectedBusiness)?.logo}
        />
      </div>
    </div>
  );
}
