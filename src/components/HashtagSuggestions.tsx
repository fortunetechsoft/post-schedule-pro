import { useState, useMemo } from "react";
import { Hash, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

interface HashtagSuggestionsProps {
  onHashtagSelect: (hashtag: string) => void;
  customHashtags?: string[]; // Custom hashtags from selected business
  businessName?: string; // Name of the selected business
  onAddHashtag?: (hashtag: string) => Promise<void>; // Callback to add new hashtag to business
  disabled?: boolean;
}

export function HashtagSuggestions({ onHashtagSelect, customHashtags, businessName, onAddHashtag, disabled }: HashtagSuggestionsProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [newHashtag, setNewHashtag] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // New State for Multi-select
  const [selectedHashtags, setSelectedHashtags] = useState<string[]>([]);

  // If custom hashtags exist, ONLY show those
  const hasCustomHashtags = customHashtags && customHashtags.length > 0;

  const displayHashtags = useMemo(() => {
    if (hasCustomHashtags) {
      if (search) {
        const searchLower = search.toLowerCase();
        return customHashtags!.filter((tag) =>
          tag.toLowerCase().includes(searchLower)
        );
      }
      return customHashtags!;
    }
    return [];
  }, [search, customHashtags, hasCustomHashtags]);

  const toggleSelection = (hashtag: string) => {
    setSelectedHashtags(prev => {
      if (prev.includes(hashtag)) {
        return prev.filter(h => h !== hashtag);
      } else {
        return [...prev, hashtag];
      }
    });
  };

  const handleDone = () => {
    if (selectedHashtags.length > 0) {
      // Add all selected hashtags with spaces
      onHashtagSelect(selectedHashtags.join(" ") + " ");
      setSelectedHashtags([]); // Reset selection
      setOpen(false); // Close popover
    }
  };

  const handleAddNewHashtag = async () => {
    if (!newHashtag.trim() || !onAddHashtag) return;

    let hashtag = newHashtag.trim();
    if (!hashtag.startsWith('#')) {
      hashtag = '#' + hashtag;
    }

    setIsAdding(true);
    try {
      await onAddHashtag(hashtag);
      setNewHashtag("");
    } catch (error) {
      console.error("Failed to add hashtag:", error);
    } finally {
      setIsAdding(false);
    }
  };

  // Close logic: Reset selection when closing
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setSelectedHashtags([]);
      setSearch("");
    }
  };

  if (!hasCustomHashtags) {
    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            title="Add hashtags"
            disabled={disabled}
          >
            <Hash className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-3" align="start">
          <p className="text-sm text-muted-foreground text-center py-4">
            Select a business first to see its hashtags
          </p>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          title="Add hashtags"
          disabled={disabled}
        >
          <Hash className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-3" align="start">
        <div className="space-y-3">
          <Input
            placeholder="Search hashtags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9"
          />

          <div className="flex items-center justify-between px-2 py-1 bg-primary/10 rounded-md">
            <p className="text-xs font-semibold text-primary truncate max-w-[200px]">
              {businessName || "Business Hashtags"}
            </p>
            {selectedHashtags.length > 0 && (
              <span className="text-xs font-medium text-primary">
                {selectedHashtags.length} selected
              </span>
            )}
          </div>

          {onAddHashtag && (
            <div className="flex gap-2">
              <Input
                placeholder="Add new hashtag..."
                value={newHashtag}
                onChange={(e) => setNewHashtag(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddNewHashtag()}
                className="h-9 flex-1"
              />
              <Button
                size="sm"
                onClick={handleAddNewHashtag}
                disabled={!newHashtag.trim() || isAdding}
                className="gap-1 px-2"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="max-h-[200px] overflow-y-auto">
            <div className="flex flex-wrap gap-1.5">
              {displayHashtags.map((hashtag) => {
                const isSelected = selectedHashtags.includes(hashtag);
                return (
                  <button
                    key={hashtag}
                    type="button"
                    onClick={() => toggleSelection(hashtag)}
                    className={`px-3 py-1.5 text-sm rounded-md transition-colors font-medium border ${isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-input hover:bg-accent hover:text-accent-foreground"
                      }`}
                  >
                    {hashtag}
                  </button>
                );
              })}
              {displayHashtags.length === 0 && (
                <p className="text-xs text-muted-foreground p-2">
                  {search ? "No hashtags found" : "No hashtags added for this business"}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border flex justify-end">
            <Button
              size="sm"
              onClick={handleDone}
              disabled={selectedHashtags.length === 0}
              className="gap-1"
            >
              <Check className="h-4 w-4" />
              Done ({selectedHashtags.length})
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}