import { useState, useEffect } from "react";
import { ScheduledPost, useScheduledPosts } from "@/contexts/ScheduledPostsContext";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, Clock, Trash2, Loader2, ExternalLink, Lock } from "lucide-react";
import { format, parse } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface EditScheduledPostDialogProps {
    post: ScheduledPost | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditScheduledPostDialog({ post, open, onOpenChange }: EditScheduledPostDialogProps) {
    const { updatePost, deletePost } = useScheduledPosts();

    const [postText, setPostText] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [postingDate, setPostingDate] = useState<Date | undefined>();
    const [postingTime, setPostingTime] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Check if the post is already posted (read-only mode)
    const isPosted = post?.status?.toLowerCase() === "posted";

    // Reset form when post changes
    useEffect(() => {
        if (post) {
            setPostText(post.postText);
            setImageUrl(post.imageUrl);
            setPostingTime(post.postingTime);

            // Parse date string (format: "M/D/YYYY")
            if (post.postingDate) {
                try {
                    const parsed = parse(post.postingDate, "M/d/yyyy", new Date());
                    if (!isNaN(parsed.getTime())) {
                        setPostingDate(parsed);
                    }
                } catch (e) {
                    console.error("Failed to parse date:", post.postingDate);
                }
            }
        }
    }, [post]);

    const handleSave = async () => {
        if (!post || isPosted) return;

        setIsLoading(true);
        try {
            const updatedPost: ScheduledPost = {
                ...post,
                postText,
                imageUrl,
                postingDate: postingDate ? format(postingDate, "M/d/yyyy") : post.postingDate,
                postingTime,
            };

            const success = await updatePost(updatedPost);
            if (success) {
                toast.success("Post updated successfully");
                onOpenChange(false);
            } else {
                toast.error("Failed to update post");
            }
        } catch (err) {
            toast.error("An error occurred while updating");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!post || isPosted) return;

        if (!confirm("Are you sure you want to delete this scheduled post? This action cannot be undone.")) {
            return;
        }

        setIsDeleting(true);
        try {
            const success = await deletePost(post.sheetName, post.sno);
            if (success) {
                toast.success("Post deleted successfully");
                onOpenChange(false);
            } else {
                toast.error("Failed to delete post");
            }
        } catch (err) {
            toast.error("An error occurred while deleting");
        } finally {
            setIsDeleting(false);
        }
    };

    if (!post) return null;

    // Status badge colors
    const getStatusColor = (status: string): string => {
        const s = status.toLowerCase();
        if (s === "posted") return "bg-green-500/20 text-green-600 dark:text-green-400";
        if (s === "pending") return "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400";
        if (s === "scheduled") return "bg-blue-500/20 text-blue-600 dark:text-blue-400";
        if (s === "failed") return "bg-red-500/20 text-red-600 dark:text-red-400";
        return "bg-gray-500/20 text-gray-600 dark:text-gray-400";
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {isPosted ? "View Scheduled Post" : "Edit Scheduled Post"}
                        <span className={cn("px-2 py-0.5 rounded text-xs font-normal", getStatusColor(post.status))}>
                            {post.status}
                        </span>
                        {isPosted && (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {post.businessLabel} • S.No: {post.sno}
                        {isPosted && (
                            <span className="block mt-1 text-yellow-600 dark:text-yellow-400">
                                This post has already been posted and cannot be edited.
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Post Content */}
                    <div className="space-y-2">
                        <Label htmlFor="postText">Post Content</Label>
                        <Textarea
                            id="postText"
                            value={postText}
                            onChange={(e) => !isPosted && setPostText(e.target.value)}
                            rows={6}
                            className={cn("resize-none", isPosted && "bg-muted cursor-not-allowed")}
                            placeholder="Enter post content..."
                            readOnly={isPosted}
                            disabled={isPosted}
                        />
                    </div>

                    {/* Image URL */}
                    <div className="space-y-2">
                        <Label htmlFor="imageUrl">Image URL</Label>
                        <div className="flex gap-2">
                            <Input
                                id="imageUrl"
                                value={imageUrl}
                                onChange={(e) => !isPosted && setImageUrl(e.target.value)}
                                placeholder="https://..."
                                readOnly={isPosted}
                                disabled={isPosted}
                                className={isPosted ? "bg-muted cursor-not-allowed" : ""}
                            />
                            {imageUrl && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => window.open(imageUrl, '_blank')}
                                >
                                    <ExternalLink className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                        {/* Image Preview - Full size without cropping */}
                        {imageUrl && (
                            <div className="mt-2 relative rounded-lg overflow-hidden border border-border bg-muted/30">
                                <img
                                    src={imageUrl}
                                    alt="Post preview"
                                    className="w-full h-auto max-h-[300px] object-contain"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Date and Time */}
                    <div className="grid grid-cols-2 gap-4">
                        {/* Posting Date */}
                        <div className="space-y-2">
                            <Label>Posting Date</Label>
                            {isPosted ? (
                                <div className="flex items-center gap-2 h-10 px-3 rounded-md border border-input bg-muted text-sm">
                                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                    {postingDate ? format(postingDate, "PPP") : post.postingDate}
                                </div>
                            ) : (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !postingDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {postingDate ? format(postingDate, "PPP") : "Pick a date"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={postingDate}
                                            onSelect={setPostingDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>

                        {/* Posting Time */}
                        <div className="space-y-2">
                            <Label htmlFor="postingTime">Posting Time</Label>
                            <div className="relative">
                                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="postingTime"
                                    value={postingTime}
                                    onChange={(e) => !isPosted && setPostingTime(e.target.value)}
                                    placeholder="12:00:00 PM"
                                    className={cn("pl-10", isPosted && "bg-muted cursor-not-allowed")}
                                    readOnly={isPosted}
                                    disabled={isPosted}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Posted URL (if available) */}
                    {post.postedUrl && (
                        <div className="space-y-2">
                            <Label>Posted URL</Label>
                            <div className="flex gap-2">
                                <Input
                                    value={post.postedUrl}
                                    readOnly
                                    className="bg-muted text-muted-foreground"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => window.open(post.postedUrl, '_blank')}
                                >
                                    <ExternalLink className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Status Note */}
                    {isPosted ? (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                            <Lock className="h-4 w-4 text-green-600 dark:text-green-400" />
                            <p className="text-sm text-green-600 dark:text-green-400">
                                This post has been published. Editing and deletion are disabled.
                            </p>
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Note: The status field is managed automatically by the posting system and cannot be changed manually.
                        </p>
                    )}
                </div>

                <DialogFooter className="flex-col sm:flex-row gap-2">
                    {/* Only show delete button if not posted */}
                    {!isPosted && (
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={isLoading || isDeleting}
                            className="w-full sm:w-auto"
                        >
                            {isDeleting ? (
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                                <Trash2 className="h-4 w-4 mr-2" />
                            )}
                            Delete
                        </Button>
                    )}
                    <div className="flex gap-2 w-full sm:w-auto sm:ml-auto">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isLoading || isDeleting}
                            className="flex-1 sm:flex-none"
                        >
                            {isPosted ? "Close" : "Cancel"}
                        </Button>
                        {/* Only show save button if not posted */}
                        {!isPosted && (
                            <Button
                                type="button"
                                onClick={handleSave}
                                disabled={isLoading || isDeleting}
                                className="flex-1 sm:flex-none"
                            >
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : null}
                                Save Changes
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

