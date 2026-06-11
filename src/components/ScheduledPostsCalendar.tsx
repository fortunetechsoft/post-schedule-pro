import { useState, useEffect, useMemo } from "react";
import { useScheduledPosts, ScheduledPost } from "@/contexts/ScheduledPostsContext";
import { useBusinesses, Business } from "@/contexts/BusinessContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
    ChevronLeft,
    ChevronRight,
    Calendar as CalendarIcon,
    Loader2,
    RefreshCw,
    Clock,
    List,
    Grid3X3,
    LayoutGrid,
    Filter,
    Plus,
    X,
    Search,
    ChevronDown,
    Check,
    HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EditScheduledPostDialog } from "./EditScheduledPostDialog";
import { ViewAllPostsDialog } from "./ViewAllPostsDialog";
import { SchedulePostDialog } from "./SchedulePostDialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuCheckboxItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

// Helper to parse date string (format: "M/D/YYYY" or "MM/DD/YYYY")
const parsePostDate = (dateStr: string): Date | null => {
    if (!dateStr) return null;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    const month = parseInt(parts[0], 10) - 1;
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (isNaN(month) || isNaN(day) || isNaN(year)) return null;
    return new Date(year, month, day);
};

// Get days in month
const getDaysInMonth = (year: number, month: number): number => {
    return new Date(year, month + 1, 0).getDate();
};

// Get first day of month (0 = Sunday, 6 = Saturday)
const getFirstDayOfMonth = (year: number, month: number): number => {
    return new Date(year, month, 1).getDay();
};

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const SHORT_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type ViewMode = "calendar" | "list" | "grid";
type StatusFilter = "all" | "pending" | "posted" | "scheduled";

// Business chip colors
const BUSINESS_COLORS = [
    "bg-orange-500",
    "bg-blue-500",
    "bg-green-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-yellow-500",
    "bg-teal-500",
    "bg-red-500",
];

const MAX_VISIBLE_CHIPS = 2;

export function ScheduledPostsCalendar() {
    const { posts, loading, error, fetchPosts } = useScheduledPosts();
    const { businesses } = useBusinesses();
    const { userData } = useAuth();

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedBusinessIds, setSelectedBusinessIds] = useState<Set<string>>(new Set());
    const [viewMode, setViewMode] = useState<ViewMode>("calendar");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selectedPost, setSelectedPost] = useState<ScheduledPost | null>(null);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [viewAllDate, setViewAllDate] = useState<Date | null>(null);
    const [isViewAllOpen, setIsViewAllOpen] = useState(false);
    const [isBusinessDropdownOpen, setIsBusinessDropdownOpen] = useState(false);
    const [createPostDate, setCreatePostDate] = useState<Date | null>(null);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    // Get accessible businesses
    const accessibleBusinesses = useMemo(() => {
        if (userData?.role === "master") {
            return businesses;
        }
        return businesses.filter(b =>
            userData?.businessAccess?.includes(b.id)
        );
    }, [businesses, userData]);

    // Map business to color
    const businessColorMap = useMemo(() => {
        const map = new Map<string, string>();
        accessibleBusinesses.forEach((b, i) => {
            map.set(b.id, BUSINESS_COLORS[i % BUSINESS_COLORS.length]);
        });
        return map;
    }, [accessibleBusinesses]);

    // Initialize selected businesses to empty (User must select)
    // useEffect(() => {
    //     if (accessibleBusinesses.length > 0 && selectedBusinessIds.size === 0) {
    //         setSelectedBusinessIds(new Set(accessibleBusinesses.map(b => b.id)));
    //     }
    // }, [accessibleBusinesses]);

    // Fetch posts when component mounts
    useEffect(() => {
        if (businesses.length > 0) {
            fetchPosts();
        }
    }, [businesses.length]);

    // Filter posts by selected businesses and status
    const filteredPosts = useMemo(() => {
        // If no business selected, return empty (show empty calendar)
        if (selectedBusinessIds.size === 0) {
            return [];
        }

        let filtered = posts;

        // Filter by selected businesses
        if (selectedBusinessIds.size > 0 && selectedBusinessIds.size < accessibleBusinesses.length) {
            const selectedSheetNames = accessibleBusinesses
                .filter(b => selectedBusinessIds.has(b.id))
                .map(b => b.sheetName || b.label);
            filtered = filtered.filter(p => selectedSheetNames.includes(p.sheetName));
        }

        // Filter by status
        if (statusFilter !== "all") {
            filtered = filtered.filter(p => p.status.toLowerCase() === statusFilter);
        }

        return filtered;
    }, [posts, selectedBusinessIds, accessibleBusinesses, statusFilter]);

    // Group posts by date
    const postsByDate = useMemo(() => {
        const map = new Map<string, ScheduledPost[]>();
        filteredPosts.forEach(post => {
            const date = parsePostDate(post.postingDate);
            if (date) {
                const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
                if (!map.has(key)) {
                    map.set(key, []);
                }
                map.get(key)!.push(post);
            }
        });
        // Sort posts by time within each day
        map.forEach((dayPosts) => {
            dayPosts.sort((a, b) => a.postingTime.localeCompare(b.postingTime));
        });
        return map;
    }, [filteredPosts]);

    // Get selected businesses for display
    const selectedBusinesses = useMemo(() => {
        return accessibleBusinesses.filter(b => selectedBusinessIds.has(b.id));
    }, [accessibleBusinesses, selectedBusinessIds]);

    // Navigation handlers
    const goToPreviousMonth = () => {
        setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
    };

    const goToNextMonth = () => {
        setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    // Calendar grid generation
    const calendarDays = useMemo(() => {
        const daysInMonth = getDaysInMonth(currentYear, currentMonth);
        const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
        const days: (number | null)[] = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }

        for (let i = 1; i <= daysInMonth; i++) {
            days.push(i);
        }

        return days;
    }, [currentYear, currentMonth]);

    // Toggle business selection
    const toggleBusiness = (businessId: string) => {
        const newSet = new Set(selectedBusinessIds);
        if (newSet.has(businessId)) {
            newSet.delete(businessId);
        } else {
            newSet.add(businessId);
        }
        setSelectedBusinessIds(newSet);
    };

    // Select all businesses
    const selectAllBusinesses = () => {
        setSelectedBusinessIds(new Set(accessibleBusinesses.map(b => b.id)));
    };

    // Clear all businesses
    const clearAllBusinesses = () => {
        setSelectedBusinessIds(new Set());
    };

    // Handle post click
    const handlePostClick = (post: ScheduledPost, e: React.MouseEvent) => {
        e.stopPropagation();
        setSelectedPost(post);
        setIsEditDialogOpen(true);
    };

    // Handle view all click
    const handleViewAllClick = (day: number) => {
        setViewAllDate(new Date(currentYear, currentMonth, day));
        setIsViewAllOpen(true);
    };

    // Handle plus click (create new post)
    const handlePlusClick = (day: number, e: React.MouseEvent) => {
        e.stopPropagation();
        const date = new Date(currentYear, currentMonth, day);
        setCreatePostDate(date);
        setIsCreateDialogOpen(true);
    };

    // Get business color for a post
    const getPostColor = (post: ScheduledPost): string => {
        const business = accessibleBusinesses.find(b =>
            (b.sheetName || b.label) === post.sheetName
        );
        if (business) {
            return businessColorMap.get(business.id) || "bg-gray-500";
        }
        return "bg-gray-500";
    };

    // Status indicator style
    const getStatusStyle = (status: string): string => {
        const s = status.toLowerCase();
        if (s === "posted") return "bg-green-500";
        if (s === "scheduled" || s === "pending") return "bg-orange-500";
        return "bg-red-500"; // Default/Failed
    };

    if (businesses.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <CalendarIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No Businesses Found</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                    Add businesses in Business Management to view scheduled posts.
                </p>
            </div>
        );
    }

    // Visible chips (first 2)
    const visibleChips = selectedBusinesses.slice(0, MAX_VISIBLE_CHIPS);
    const hiddenCount = selectedBusinesses.length - MAX_VISIBLE_CHIPS;

    return (
        <div className="space-y-4">
            {/* Top Control Bar */}
            <div className="flex flex-col space-y-4 mb-4">
                {/* Clean Header Row */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-foreground">Calendar</h2>
                        <button className="text-muted-foreground hover:text-foreground">
                            <HelpCircle className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Buttons removed as per user request */}
                    </div>
                </div>

                {/* Filters and Navigation Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Left: Month Nav & View Toggles */}
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToPreviousMonth}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-sm font-medium min-w-[80px] text-center">
                                {SHORT_MONTHS[currentMonth]} {currentYear}
                            </span>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToNextMonth}>
                                <CalendarIcon className="h-4 w-4" />
                            </Button>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => {
                            goToToday();
                            setViewMode("calendar");
                        }}>
                            Today
                        </Button>
                    </div>


                    {/* Center: Business Selector */}


                    {/* Center: Business Selector */}
                    <div className="flex-1 flex justify-center">
                        <Popover open={isBusinessDropdownOpen} onOpenChange={setIsBusinessDropdownOpen}>
                            <PopoverTrigger asChild>
                                <div className="flex items-center gap-2 cursor-pointer">
                                    {visibleChips.map((business) => {
                                        const color = businessColorMap.get(business.id) || "bg-gray-500";
                                        return (
                                            <div
                                                key={business.id}
                                                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-orange-500 text-white border-2 border-orange-500"
                                            >
                                                <span className={cn("w-2.5 h-2.5 rounded-full", color)} />
                                                <span className="truncate max-w-[100px]">{business.label}</span>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleBusiness(business.id);
                                                    }}
                                                    className="hover:bg-orange-600 rounded-full p-0.5"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </div>
                                        );
                                    })}

                                    {hiddenCount > 0 && (
                                        <button
                                            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-orange-500 text-white border-2 border-orange-500 hover:bg-orange-600"
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                            {hiddenCount}
                                        </button>
                                    )}

                                    <button className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors ml-1">
                                        <span className={cn(visibleChips.length === 0 ? "text-foreground" : "text-muted-foreground")}>
                                            {visibleChips.length === 0 ? "Select Businesses" : "Edit Selection"}
                                        </span>
                                        <ChevronDown className="h-4 w-4 text-muted-foreground ml-auto" />
                                    </button>
                                </div>
                            </PopoverTrigger>
                            <PopoverContent className="w-80 p-0" align="start">
                                {/* ... Content stays same, re-using existing logic ... */}
                                <div className="p-2 border-b">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Select Businesses</span>
                                        <div className="flex gap-2 text-xs">
                                            <button onClick={selectAllBusinesses} className="text-orange-500 hover:text-orange-600">All</button>
                                            <span className="text-muted-foreground">|</span>
                                            <button onClick={clearAllBusinesses} className="text-muted-foreground hover:text-foreground">Clear</button>
                                        </div>
                                    </div>
                                </div>
                                <div className="h-72 overflow-y-auto p-1">
                                    {accessibleBusinesses.map((business) => {
                                        const isSelected = selectedBusinessIds.has(business.id);
                                        const color = businessColorMap.get(business.id) || "bg-gray-500";
                                        return (
                                            <button
                                                key={business.id}
                                                onClick={() => toggleBusiness(business.id)}
                                                className={cn(
                                                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                                                    isSelected ? "bg-orange-50 dark:bg-orange-950/30" : "hover:bg-muted"
                                                )}
                                            >
                                                <span className={cn("w-3 h-3 rounded-full shrink-0", color)} />
                                                <span className="flex-1 text-left truncate">{business.label}</span>
                                                {isSelected && <Check className="h-4 w-4 text-orange-500 shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    {/* Right: View Modes & Filters */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5 bg-muted/50 rounded-lg p-1">
                            <Button
                                variant={viewMode === "list" ? "secondary" : "ghost"}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setViewMode("list")}
                                title="List View"
                            >
                                <List className="h-4 w-4" />
                            </Button>
                            <Button
                                variant={viewMode === "calendar" ? "secondary" : "ghost"}
                                size="icon"
                                className={cn("h-7 w-7", viewMode === "calendar" && "bg-orange-500 text-white hover:bg-orange-600")}
                                onClick={() => setViewMode("calendar")}
                                title="Calendar View"
                            >
                                <CalendarIcon className="h-4 w-4" />
                            </Button>
                            <Button
                                variant={viewMode === "grid" ? "secondary" : "ghost"}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setViewMode("grid")}
                                title="Grid View"
                            >
                                <Grid3X3 className="h-4 w-4" />
                            </Button>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-2 h-9">
                                    <Filter className="h-4 w-4" />
                                    Filter
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel>Status</DropdownMenuLabel>
                                <DropdownMenuCheckboxItem checked={statusFilter === "all"} onCheckedChange={() => setStatusFilter("all")}>All Posts</DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem checked={statusFilter === "pending"} onCheckedChange={() => setStatusFilter("pending")}>Pending</DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem checked={statusFilter === "posted"} onCheckedChange={() => setStatusFilter("posted")}>Posted</DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem checked={statusFilter === "scheduled"} onCheckedChange={() => setStatusFilter("scheduled")}>Scheduled</DropdownMenuCheckboxItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9"
                            onClick={fetchPosts}
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        </Button>
                    </div>
                </div>
            </div >

            {/* Error display */}
            {
                error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                        {error}
                    </div>
                )
            }

            {/* Loading state */}
            {
                loading && posts.length === 0 && (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                )
            }

            {/* Empty Selection State removed - showing Grid instead */
            /* {!loading && selectedBusinessIds.size === 0 && (
                <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-lg bg-muted/20">
                    <div className="bg-primary/10 p-4 rounded-full mb-4">
                        <Filter className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Select a Business</h3>
                    <p className="text-muted-foreground max-w-sm mb-6">
                        Please select one or more businesses from the dropdown above to view their scheduled posts.
                    </p>
                    <Button
                        onClick={() => setIsBusinessDropdownOpen(true)}
                        className="gap-2"
                    >
                        Select Businesses
                        <ChevronDown className="h-4 w-4" />
                    </Button>
                </div>
            )} */}

            {/* Calendar View */}
            {
                viewMode === "calendar" && (
                    <div className="border border-border rounded-lg overflow-hidden bg-card">
                        {/* Day Headers */}
                        <div className="grid grid-cols-7 bg-muted/30">
                            {DAYS.map((day) => (
                                <div key={day} className="py-3 text-center text-sm font-medium text-muted-foreground border-b border-border">
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Calendar Cells */}
                        <div className="grid grid-cols-7">
                            {calendarDays.map((day, index) => {
                                const isToday = day !== null &&
                                    currentYear === new Date().getFullYear() &&
                                    currentMonth === new Date().getMonth() &&
                                    day === new Date().getDate();

                                const dateKey = day ? `${currentYear}-${currentMonth}-${day}` : null;
                                const dayPosts = dateKey ? (postsByDate.get(dateKey) || []) : [];
                                const hasMorePosts = dayPosts.length > 3;

                                // Check if this date is today or in the future (for showing + button)
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                const cellDate = day ? new Date(currentYear, currentMonth, day) : null;
                                const isFutureOrToday = cellDate ? cellDate >= today : false;

                                return (
                                    <div
                                        key={index}
                                        className={cn(
                                            "min-h-[130px] border-b border-r border-border p-2 relative group",
                                            day === null && "bg-muted/20",
                                            isToday && "bg-orange-50 dark:bg-orange-950/20"
                                        )}
                                    >
                                        {day !== null && (
                                            <>
                                                {/* Day Number */}
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={cn(
                                                        "text-sm font-medium",
                                                        isToday ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground"
                                                    )}>
                                                        {day}
                                                    </span>
                                                    {/* Plus Icon (visible on hover) - only for today and future dates */}
                                                    {isFutureOrToday && (
                                                        <button
                                                            onClick={(e) => handlePlusClick(day, e)}
                                                            className="h-5 w-5 flex items-center justify-center rounded bg-muted/50 hover:bg-orange-100 dark:hover:bg-orange-900/30 text-muted-foreground hover:text-orange-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                            title="Create new post"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Posts for this day */}
                                                <div className="space-y-1">
                                                    {dayPosts.slice(0, 3).map((post) => (
                                                        <button
                                                            key={post.id}
                                                            onClick={(e) => handlePostClick(post, e)}
                                                            className="w-full text-left p-1.5 rounded text-xs bg-muted/30 hover:bg-muted transition-colors border-l-2"
                                                            style={{ borderLeftColor: getPostColor(post).replace('bg-', '') === 'orange-500' ? '#f97316' : getPostColor(post).includes('blue') ? '#3b82f6' : getPostColor(post).includes('green') ? '#22c55e' : '#6b7280' }}
                                                        >
                                                            <div className="flex items-center gap-1.5">
                                                                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", getStatusStyle(post.status))} />
                                                                <span className="font-medium text-foreground truncate">
                                                                    {post.businessLabel?.split(' ')[0] || 'Unknown'}
                                                                </span>
                                                                <span className="text-muted-foreground ml-auto text-[10px]">
                                                                    {post.postingTime?.split(':').slice(0, 2).join(':')}
                                                                </span>
                                                            </div>
                                                            <p className="text-muted-foreground truncate mt-0.5 text-[10px]">
                                                                {post.postText?.substring(0, 30)}...
                                                            </p>
                                                        </button>
                                                    ))}

                                                    {/* +X more link */}
                                                    {hasMorePosts && (
                                                        <button
                                                            onClick={() => handleViewAllClick(day)}
                                                            className="text-[10px] text-orange-500 hover:text-orange-600 font-medium pl-1.5"
                                                        >
                                                            +{dayPosts.length - 3} more
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Bottom Plus Icon (only for today and future dates) */}
                                                {isFutureOrToday && (
                                                    <button
                                                        onClick={(e) => handlePlusClick(day, e)}
                                                        className="absolute bottom-2 right-2 h-5 w-5 flex items-center justify-center text-muted-foreground/50 hover:text-orange-500 transition-colors"
                                                        title="Create new post"
                                                    >
                                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                            <rect x="4" y="4" width="16" height="16" rx="2" />
                                                            <path d="M12 8v8M8 12h8" />
                                                        </svg>
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )
            }

            {/* List View */}
            {
                viewMode === "list" && (
                    <div className="border border-border rounded-lg overflow-hidden bg-card">
                        <div className="divide-y divide-border">
                            {filteredPosts.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground">
                                    No posts match your current filters.
                                </div>
                            ) : (
                                filteredPosts.map((post) => (
                                    <button
                                        key={post.id}
                                        onClick={(e) => handlePostClick(post, e)}
                                        className="w-full text-left p-4 hover:bg-muted/50 transition-colors flex items-start gap-4"
                                    >
                                        <span className={cn("w-2 h-2 rounded-full mt-2 shrink-0", getStatusStyle(post.status))} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">{post.businessLabel}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {post.postingDate} at {post.postingTime}
                                                </span>
                                                <span className={cn(
                                                    "text-xs px-2 py-0.5 rounded",
                                                    post.status.toLowerCase() === "posted" ? "bg-green-500/20 text-green-600" :
                                                        post.status.toLowerCase() === "pending" ? "bg-yellow-500/20 text-yellow-600" :
                                                            "bg-blue-500/20 text-blue-600"
                                                )}>
                                                    {post.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground truncate mt-1">
                                                {post.postText}
                                            </p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )
            }

            {/* Grid View */}
            {
                viewMode === "grid" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredPosts.length === 0 ? (
                            <div className="col-span-full p-8 text-center text-muted-foreground border border-border rounded-lg bg-card">
                                No posts match your current filters.
                            </div>
                        ) : (
                            filteredPosts.map((post) => (
                                <button
                                    key={post.id}
                                    onClick={(e) => handlePostClick(post, e)}
                                    className="text-left p-4 border border-border rounded-lg bg-card hover:bg-muted/50 transition-colors"
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className={cn("w-2 h-2 rounded-full shrink-0", getStatusStyle(post.status))} />
                                        <span className="font-medium truncate">{post.businessLabel}</span>
                                    </div>
                                    <div className="text-xs text-muted-foreground mb-2">
                                        {post.postingDate} at {post.postingTime}
                                    </div>
                                    <p className="text-sm text-muted-foreground line-clamp-3">
                                        {post.postText}
                                    </p>
                                    <div className="mt-3">
                                        <span className={cn(
                                            "text-xs px-2 py-0.5 rounded",
                                            post.status.toLowerCase() === "posted" ? "bg-green-500/20 text-green-600" :
                                                post.status.toLowerCase() === "pending" ? "bg-yellow-500/20 text-yellow-600" :
                                                    "bg-blue-500/20 text-blue-600"
                                        )}>
                                            {post.status}
                                        </span>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )
            }

            {/* Edit Dialog */}
            <EditScheduledPostDialog
                post={selectedPost}
                open={isEditDialogOpen}
                onOpenChange={setIsEditDialogOpen}
            />

            {/* View All Posts Dialog */}
            <ViewAllPostsDialog
                date={viewAllDate}
                posts={viewAllDate ? (postsByDate.get(`${viewAllDate.getFullYear()}-${viewAllDate.getMonth()}-${viewAllDate.getDate()}`) || []) : []}
                open={isViewAllOpen}
                onOpenChange={setIsViewAllOpen}
                onPostClick={(post) => {
                    setSelectedPost(post);
                    setIsEditDialogOpen(true);
                    setIsViewAllOpen(false);
                }}
                getStatusStyle={getStatusStyle}
            />

            {/* Schedule Post Dialog (for creating new posts from calendar) */}
            <SchedulePostDialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                prefilledDate={createPostDate || undefined}
            />
        </div >
    );
}
