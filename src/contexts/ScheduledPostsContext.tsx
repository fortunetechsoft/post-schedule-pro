import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";
import { useBusinesses } from "./BusinessContext";
import { useAuth } from "./AuthContext";

export interface ScheduledPost {
    id: string;
    sno: string;
    postText: string;
    imageUrl: string;
    postingDate: string;
    postingTime: string;
    status: string;
    postedUrl: string;
    sheetName: string;
    businessLabel?: string; // For display purposes
}

interface ScheduledPostsContextType {
    posts: ScheduledPost[];
    loading: boolean;
    error: string | null;
    fetchPosts: () => Promise<void>;
    updatePost: (post: ScheduledPost) => Promise<boolean>;
    deletePost: (sheetName: string, sno: string) => Promise<boolean>;
}

const ScheduledPostsContext = createContext<ScheduledPostsContextType | null>(null);

export function ScheduledPostsProvider({ children }: { children: ReactNode }) {
    const [posts, setPosts] = useState<ScheduledPost[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { businesses } = useBusinesses();
    const { userData } = useAuth();

    const fetchPosts = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // Get sheet names from businesses that the user has access to
            let accessibleBusinesses = businesses;

            // If not master admin, filter by business access
            if (userData?.role !== "master" && userData?.businessAccess) {
                accessibleBusinesses = businesses.filter(b =>
                    userData.businessAccess.includes(b.id)
                );
            }

            if (accessibleBusinesses.length === 0) {
                setPosts([]);
                console.log('No accessible businesses found');
                return;
            }

            // Use sheetName if configured, otherwise use business label as the sheet name
            // This allows matching Google Sheets tabs by business name directly
            const sheetNames = accessibleBusinesses.map(b => b.sheetName || b.label);

            console.log('Fetching scheduled posts from sheets:', sheetNames);

            const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "getScheduledPosts",
                    data: { sheetNames },
                }),
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            if (data.posts) {
                // Map sheet names to business labels for display
                const sheetToLabel = new Map<string, string>();
                businesses.forEach(b => {
                    const sheetName = b.sheetName || b.label;
                    sheetToLabel.set(sheetName, b.label);
                });

                const postsWithLabels = data.posts.map((p: ScheduledPost) => ({
                    ...p,
                    businessLabel: sheetToLabel.get(p.sheetName) || p.sheetName,
                }));

                setPosts(postsWithLabels);
                console.log('✅ Fetched scheduled posts:', postsWithLabels.length);
            }
        } catch (err: any) {
            console.error("Failed to fetch scheduled posts:", err);
            setError(err.message || "Failed to fetch scheduled posts");
        } finally {
            setLoading(false);
        }
    }, [businesses, userData]);

    const updatePost = async (post: ScheduledPost): Promise<boolean> => {
        try {
            const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "updateScheduledPost",
                    data: {
                        sheetName: post.sheetName,
                        sno: post.sno,
                        postText: post.postText,
                        imageUrl: post.imageUrl,
                        postingDate: post.postingDate,
                        postingTime: post.postingTime,
                    },
                }),
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            // Update local state
            setPosts(prev => prev.map(p =>
                p.id === post.id ? { ...post } : p
            ));

            console.log('✅ Updated post:', post.sno);
            return true;
        } catch (err: any) {
            console.error("Failed to update post:", err);
            setError(err.message || "Failed to update post");
            return false;
        }
    };

    const deletePost = async (sheetName: string, sno: string): Promise<boolean> => {
        try {
            const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "deleteScheduledPost",
                    data: { sheetName, sno },
                }),
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            // Remove from local state
            setPosts(prev => prev.filter(p =>
                !(p.sheetName === sheetName && p.sno === sno)
            ));

            console.log('✅ Deleted post:', sno);
            return true;
        } catch (err: any) {
            console.error("Failed to delete post:", err);
            setError(err.message || "Failed to delete post");
            return false;
        }
    };

    return (
        <ScheduledPostsContext.Provider
            value={{
                posts,
                loading,
                error,
                fetchPosts,
                updatePost,
                deletePost,
            }}
        >
            {children}
        </ScheduledPostsContext.Provider>
    );
}

export function useScheduledPosts() {
    const context = useContext(ScheduledPostsContext);
    if (!context) {
        throw new Error("useScheduledPosts must be used within a ScheduledPostsProvider");
    }
    return context;
}
