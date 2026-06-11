import { ScheduledPost } from "@/contexts/ScheduledPostsContext";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Clock, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface ViewAllPostsDialogProps {
    date: Date | null;
    posts: ScheduledPost[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onPostClick: (post: ScheduledPost) => void;
    getStatusStyle: (status: string) => string;
}

export function ViewAllPostsDialog({
    date,
    posts,
    open,
    onOpenChange,
    onPostClick,
    getStatusStyle,
}: ViewAllPostsDialogProps) {
    if (!date) return null;

    // Sort posts by time
    const sortedPosts = [...posts].sort((a, b) =>
        a.postingTime.localeCompare(b.postingTime)
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-orange-500" />
                        Posts for {format(date, "MMMM d, yyyy")}
                    </DialogTitle>
                    <DialogDescription>
                        {posts.length} post{posts.length !== 1 ? 's' : ''} scheduled for this day
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto space-y-2 py-2">
                    {sortedPosts.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">
                            No posts scheduled for this day.
                        </div>
                    ) : (
                        sortedPosts.map((post) => (
                            <button
                                key={post.id}
                                onClick={() => onPostClick(post)}
                                className="w-full text-left p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors border border-transparent hover:border-border"
                            >
                                <div className="flex items-start gap-3">
                                    <span className={cn(
                                        "w-2 h-2 rounded-full mt-1.5 shrink-0",
                                        getStatusStyle(post.status)
                                    )} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-medium text-foreground">
                                                {post.businessLabel}
                                            </span>
                                            <div className="flex items-center gap-1 text-muted-foreground text-xs">
                                                <Clock className="h-3 w-3" />
                                                {post.postingTime}
                                            </div>
                                            <span className={cn(
                                                "text-xs px-2 py-0.5 rounded ml-auto",
                                                post.status.toLowerCase() === "posted"
                                                    ? "bg-green-500/20 text-green-600 dark:text-green-400"
                                                    : post.status.toLowerCase() === "pending"
                                                        ? "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                                                        : "bg-blue-500/20 text-blue-600 dark:text-blue-400"
                                            )}>
                                                {post.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                            {post.postText}
                                        </p>
                                    </div>
                                </div>
                            </button>
                        ))
                    )}
                </div>

                <div className="border-t pt-4">
                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => onOpenChange(false)}
                    >
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
