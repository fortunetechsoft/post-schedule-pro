import { useState, useEffect, useMemo, useRef } from "react";
import { useBusinesses, Business } from "@/contexts/BusinessContext";
import { useMasterWebhooks } from "@/contexts/MasterWebhookContext";
import { useAccounts } from "@/contexts/AccountContext";
import { useAuth } from "@/contexts/AuthContext";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Calendar as CalendarIcon,
    Clock,
    Loader2,
    X,
    Check,
    ChevronDown,
    Tag,
    Camera
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useToast } from "@/hooks/use-toast";
import { EmojiPicker } from "./EmojiPicker";
import { HashtagSuggestions } from "./HashtagSuggestions";
import { ImageUpload } from "./ImageUpload";
import { UnifiedDateTimePicker } from "./UnifiedDateTimePicker";
import { PostPreview } from "./PostPreview";
import { API_BASE_URL } from "@/lib/api-config";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

interface SchedulePostDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    prefilledDate?: Date;
    prefilledBusinessId?: string;
}

const MAX_CONTENT_LENGTH = 1500;

export function SchedulePostDialog({
    open,
    onOpenChange,
    prefilledDate,
    prefilledBusinessId
}: SchedulePostDialogProps) {
    const { businesses, updateBusiness } = useBusinesses();
    const { masterWebhooks } = useMasterWebhooks();
    const { accounts } = useAccounts();
    const { userRole, userData } = useAuth();
    const { toast: toastHook } = useToast();
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Form state
    const [selectedBusiness, setSelectedBusiness] = useState<string>("");
    const [content, setContent] = useState("");
    const [image, setImage] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
    const [scheduledDate, setScheduledDate] = useState<Date | undefined>(prefilledDate);
    const [scheduledTime, setScheduledTime] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isBusinessDropdownOpen, setIsBusinessDropdownOpen] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    // Upload state
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    // Get accessible businesses
    const accessibleBusinesses = useMemo(() => {
        if (userRole === "master") {
            return businesses;
        }
        if (userData?.businessAccess && userData.businessAccess.length > 0) {
            return businesses.filter((b) => userData.businessAccess.includes(b.id));
        }
        return [];
    }, [businesses, userData, userRole]);

    // Reset form when dialog opens
    useEffect(() => {
        if (open) {
            setScheduledDate(prefilledDate || new Date());
            setSelectedBusiness(prefilledBusinessId || accessibleBusinesses[0]?.id || "");
            setContent("");
            setImage(null);
            setImageUrl(undefined);
            setScheduledTime("");
            setPreviewUrl(null);
        }
    }, [open, prefilledDate, prefilledBusinessId]);

    // Update preview URL when image changes
    useEffect(() => {
        if (image) {
            const url = URL.createObjectURL(image);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        } else {
            setPreviewUrl(null);
        }
    }, [image]);

    const selectedBusinessData = accessibleBusinesses.find(b => b.id === selectedBusiness);

    // Get hashtags from the selected business
    const businessHashtags = useMemo(() => {
        if (!selectedBusiness) return [];
        const business = businesses.find(b => b.id === selectedBusiness);
        if (!business || !business.hashtags) return [];
        return business.hashtags
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0)
            .map(tag => tag.startsWith('#') ? tag : `#${tag}`);
    }, [selectedBusiness, businesses]);

    // Check if form is valid
    const isFormValid = useMemo(() => {
        if (!image) return false;
        if (!content.trim() || content.length > MAX_CONTENT_LENGTH) return false;
        if (!scheduledDate) return false;
        if (!scheduledTime) return false;
        if (!selectedBusiness) return false;
        return true;
    }, [image, content, scheduledDate, scheduledTime, selectedBusiness]);

    // Process image upload
    const processImageUpload = async (file: File) => {
        setIsUploading(true);
        setUploadProgress(0);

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

            const headers: HeadersInit = {};
            const businessName = selectedBusinessData?.label;
            if (businessName) {
                headers['X-Business-Name'] = businessName;
            }

            const response = await fetch(`${API_BASE_URL}/api/upload`, {
                method: 'POST',
                headers: headers,
                body: formDataPayload,
            });

            if (!response.ok) throw new Error('Upload failed');

            const data = await response.json();
            clearInterval(interval);
            setUploadProgress(100);
            setImageUrl(data.url);

            toastHook({
                title: "Image uploaded",
                description: "Image successfully saved to server",
            });

        } catch (error) {
            console.error("Upload error:", error);
            toastHook({
                title: "Upload Failed",
                description: "Could not upload image to server. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    // Insert text at cursor
    const insertAtCursor = (text: string) => {
        const textarea = textareaRef.current;
        if (textarea) {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const newContent = content.substring(0, start) + text + content.substring(end);

            if (newContent.length <= MAX_CONTENT_LENGTH) {
                setContent(newContent);
                setTimeout(() => {
                    textarea.focus();
                    textarea.setSelectionRange(start + text.length, start + text.length);
                }, 0);
            }
        } else {
            const newContent = content + text;
            if (newContent.length <= MAX_CONTENT_LENGTH) {
                setContent(newContent);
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
        if (!selectedBusiness) return;

        const business = businesses.find(b => b.id === selectedBusiness);
        if (!business) return;

        const currentHashtags = business.hashtags || '';
        const hashtagsArray = currentHashtags
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);

        const normalizedNew = newHashtag.toLowerCase();
        if (hashtagsArray.some(tag => tag.toLowerCase() === normalizedNew)) {
            toastHook({
                title: "Hashtag already exists",
                description: `${newHashtag} is already added to this business.`,
                variant: "destructive",
            });
            return;
        }

        hashtagsArray.push(newHashtag);
        const updatedHashtags = hashtagsArray.join(',');

        await updateBusiness(business.id, business.label, business.masterWebhookId, updatedHashtags, business.locationId || '', business.accountId || '', business.logo);

        toastHook({
            title: "Hashtag added!",
            description: `${newHashtag} has been added to ${business.label}`,
        });
    };

    const handleSubmit = async () => {
        if (!isFormValid) return;

        setIsSubmitting(true);

        try {
            const business = businesses.find(b => b.id === selectedBusiness);
            if (!business) throw new Error("Please select a business");

            const masterWebhook = masterWebhooks.find(mw => mw.id === business.masterWebhookId);
            if (!masterWebhook) throw new Error(`No Master Webhook found for business: ${business.label}`);

            const payload = new FormData();
            payload.append("master_webhook_id", masterWebhook.id);
            payload.append("business_id", business.id);
            payload.append("business_name", business.label);
            payload.append("user_id", userData?.id || "unknown");
            payload.append("content", content);
            payload.append("location_id", business.locationId || "");

            // Handle Account
            const businessAccountId = business.accountId || "";
            payload.append("account_id", businessAccountId);
            let accountName = "";
            if (businessAccountId) {
                const account = accounts.find(a => a.customId === businessAccountId);
                if (account) accountName = account.name;
            }
            payload.append("account_name", accountName);

            // Format date and time
            if (scheduledDate && scheduledTime) {
                // Combine date and time into a single Date object
                const [timePart, period] = scheduledTime.split(' ');
                let [hours, minutes] = timePart.split(':').map(Number);
                if (period === 'PM' && hours !== 12) hours += 12;
                if (period === 'AM' && hours === 12) hours = 0;

                const scheduledDateTime = new Date(scheduledDate);
                scheduledDateTime.setHours(hours, minutes, 0, 0);

                const month = scheduledDateTime.getMonth() + 1;
                const day = scheduledDateTime.getDate();
                const year = scheduledDateTime.getFullYear();
                let hour12 = scheduledDateTime.getHours();
                const minute = scheduledDateTime.getMinutes();
                const second = scheduledDateTime.getSeconds();
                const ampm = hour12 >= 12 ? 'PM' : 'AM';
                hour12 = hour12 % 12;
                hour12 = hour12 ? hour12 : 12;

                const formattedDate = `${month}/${day}/${year}`;
                const formattedTime = `${hour12}:${minute.toString().padStart(2, '0')}:${second.toString().padStart(2, '0')} ${ampm}`;

                payload.append("scheduled_date", formattedDate);
                payload.append("scheduled_time", formattedTime);
            }
            payload.append("is_scheduled", "true");

            if (image) {
                payload.append("image", image);
                if (imageUrl) {
                    payload.append("image_url", imageUrl);
                } else {
                    payload.append("image_url", "https://placeholder.com/image.jpg");
                }
            }

            const response = await fetch(masterWebhook.url, {
                method: "POST",
                body: payload,
            });

            if (!response.ok) {
                throw new Error(`Webhook responded with status: ${response.status}`);
            }

            toastHook({
                title: "Post Scheduled",
                description: "Your post has been scheduled successfully.",
            });

            onOpenChange(false);

        } catch (error) {
            console.error("Submission error:", error);
            toastHook({
                title: "Submission Failed",
                description: (error as Error).message || "An unexpected error occurred.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto p-0">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] h-full max-h-[90vh]">
                    {/* Left Side - Form */}
                    <div className="flex flex-col overflow-y-auto">
                        {/* Header */}
                        <DialogHeader className="p-4 pr-16 border-b shrink-0 relative">
                            <div className="flex items-center gap-2">
                                <DialogTitle>Post Details</DialogTitle>
                            </div>
                            <DialogDescription>
                                Create and schedule your new post.
                            </DialogDescription>
                        </DialogHeader>

                        {/* Scrollable Content */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {/* Business Selector */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    Select Business <span className="text-destructive">*</span>
                                </Label>
                                <Popover modal={true} open={isBusinessDropdownOpen} onOpenChange={setIsBusinessDropdownOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={isBusinessDropdownOpen}
                                            className="w-full justify-between"
                                        >
                                            {selectedBusiness ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center text-white text-[10px] font-bold">
                                                        {accessibleBusinesses.find((b) => b.id === selectedBusiness)?.label.charAt(0)}
                                                    </div>
                                                    <span className="truncate">
                                                        {accessibleBusinesses.find((b) => b.id === selectedBusiness)?.label}
                                                    </span>
                                                </div>
                                            ) : (
                                                "Select business..."
                                            )}
                                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent
                                        className="w-[300px] p-0"
                                        align="start"
                                        onOpenAutoFocus={(e) => e.preventDefault()}
                                    >
                                        <div className="p-2 border-b flex items-center justify-between bg-muted/20">
                                            <span className="text-sm font-medium">Quick Select</span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 text-xs hover:text-destructive"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedBusiness("");
                                                    setIsBusinessDropdownOpen(false);
                                                }}
                                            >
                                                Clear
                                            </Button>
                                        </div>
                                        <div
                                            className="h-[300px] overflow-y-auto p-1"
                                            onWheel={(e) => e.stopPropagation()}
                                            onTouchMove={(e) => e.stopPropagation()}
                                        >
                                            {accessibleBusinesses.map((business) => (
                                                <button
                                                    key={business.id}
                                                    onClick={() => {
                                                        setSelectedBusiness(business.id);
                                                        setIsBusinessDropdownOpen(false);
                                                    }}
                                                    className={cn(
                                                        "w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-sm transition-colors",
                                                        selectedBusiness === business.id
                                                            ? "bg-orange-50 dark:bg-orange-950/30"
                                                            : "hover:bg-muted"
                                                    )}
                                                >
                                                    <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                                        {business.label.charAt(0)}
                                                    </div>
                                                    <span className="flex-1 text-left truncate">{business.label}</span>
                                                    {selectedBusiness === business.id && (
                                                        <Check className="h-4 w-4 text-orange-500 shrink-0" />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Content Area with Toolbar */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium">
                                        Post Content <span className="text-destructive">*</span>
                                    </Label>
                                    <span className={cn(
                                        "text-xs tabular-nums",
                                        content.length > MAX_CONTENT_LENGTH * 0.9
                                            ? "text-destructive"
                                            : "text-muted-foreground"
                                    )}>
                                        {content.length} / {MAX_CONTENT_LENGTH}
                                    </span>
                                </div>
                                <Textarea
                                    ref={textareaRef}
                                    value={content}
                                    onChange={(e) => {
                                        if (e.target.value.length <= MAX_CONTENT_LENGTH) {
                                            setContent(e.target.value);
                                        }
                                    }}
                                    placeholder="What's on your mind? Let the world know your story."
                                    className="min-h-[120px] resize-none"
                                />

                                {/* Toolbar */}
                                <div className="flex items-center gap-2 border-t border-border pt-2">
                                    <EmojiPicker onEmojiSelect={handleEmojiSelect} />
                                    <HashtagSuggestions
                                        onHashtagSelect={handleHashtagSelect}
                                        customHashtags={businessHashtags}
                                        businessName={selectedBusinessData?.label}
                                        onAddHashtag={handleAddHashtag}
                                        disabled={userRole !== 'master' && !userData?.hashtagAccess}
                                    />

                                    {/* Image Upload Button */}
                                    <ImageUpload
                                        value={image}
                                        onChange={(file) => {
                                            if (file) {
                                                setImage(file);
                                                setImageUrl(undefined);
                                                processImageUpload(file);
                                            }
                                        }}
                                        trigger={
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className={cn("h-9 w-9", image && "text-primary")}
                                            >
                                                <Camera className="h-5 w-5" />
                                            </Button>
                                        }
                                    />
                                </div>

                                {/* Upload Progress or Image Preview */}
                                {(isUploading || image) && (
                                    <div className="flex items-center gap-3 text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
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
                                                        className="text-primary stroke-current transition-all duration-300"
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
                                        <div className="flex-1 min-w-0">
                                            {isUploading ? (
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-foreground">Uploading image...</span>
                                                    <span className="text-xs">Please wait for completion</span>
                                                </div>
                                            ) : (
                                                <span className="truncate block font-medium text-foreground">
                                                    {image?.name ? (image.name.length > 20 ? image.name.substring(0, 20) + '...' : image.name) : ''}
                                                </span>
                                            )}
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            disabled={isUploading}
                                            onClick={() => {
                                                setImage(null);
                                                setImageUrl(undefined);
                                            }}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>

                            {/* Date & Time Picker */}
                            <div className="border border-border rounded-lg p-4">
                                <UnifiedDateTimePicker
                                    date={scheduledDate}
                                    time={scheduledTime}
                                    onDateChange={setScheduledDate}
                                    onTimeChange={setScheduledTime}
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t p-4 flex items-center justify-end gap-3 shrink-0 bg-card">
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                Save Draft
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                disabled={!isFormValid || isSubmitting || isUploading}
                                className="bg-orange-500 hover:bg-orange-600 text-white"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Scheduling...
                                    </>
                                ) : (
                                    "Schedule"
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Right Side - Preview */}
                    <div className="hidden lg:block border-l bg-muted/30 p-4 overflow-y-auto">
                        <PostPreview
                            image={image}
                            imageUrl={previewUrl}
                            content={content}
                            businessName={selectedBusinessData?.label}
                            logoUrl={selectedBusinessData?.logo}
                        />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
