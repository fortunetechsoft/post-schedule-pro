import { useState, useMemo } from "react";
import { Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

interface HashtagSuggestionsProps {
  onHashtagSelect: (hashtag: string) => void;
}

// Popular hashtag suggestions organized by category
const HASHTAG_CATEGORIES = {
  "General": [
    "#trending", "#viral", "#explorepage", "#fyp", "#instagood",
    "#photooftheday", "#love", "#beautiful", "#happy", "#follow"
  ],
  "Business": [
    "#business", "#entrepreneur", "#marketing", "#success", "#motivation",
    "#startup", "#smallbusiness", "#businessowner", "#branding", "#growth"
  ],
  "Health & Wellness": [
    "#health", "#wellness", "#fitness", "#healthy", "#selfcare",
    "#workout", "#healthylifestyle", "#nutrition", "#mindfulness", "#yoga"
  ],
  "Food": [
    "#food", "#foodie", "#delicious", "#yummy", "#instafood",
    "#foodporn", "#foodlover", "#homemade", "#cooking", "#recipe"
  ],
  "Travel": [
    "#travel", "#wanderlust", "#vacation", "#adventure", "#explore",
    "#travelgram", "#travelphotography", "#trip", "#holiday", "#nature"
  ],
  "Technology": [
    "#tech", "#technology", "#innovation", "#ai", "#digital",
    "#software", "#coding", "#programming", "#developer", "#techlife"
  ],
  "Social Media": [
    "#socialmedia", "#digitalmarketing", "#contentcreator", "#influencer",
    "#instagram", "#facebook", "#twitter", "#linkedin", "#tiktok", "#youtube"
  ],
};

export function HashtagSuggestions({ onHashtagSelect }: HashtagSuggestionsProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("General");

  const allHashtags = useMemo(() => {
    return Object.values(HASHTAG_CATEGORIES).flat();
  }, []);

  const filteredHashtags = useMemo(() => {
    if (!search) {
      return HASHTAG_CATEGORIES[selectedCategory as keyof typeof HASHTAG_CATEGORIES] || [];
    }
    const searchLower = search.toLowerCase();
    return allHashtags.filter((tag) =>
      tag.toLowerCase().includes(searchLower)
    );
  }, [search, selectedCategory, allHashtags]);

  const handleSelect = (hashtag: string) => {
    onHashtagSelect(hashtag + " ");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          title="Add hashtags"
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
          
          {!search && (
            <div className="flex flex-wrap gap-1">
              {Object.keys(HASHTAG_CATEGORIES).map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-2 py-1 text-xs rounded-full transition-colors ${
                    selectedCategory === category
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
          
          <div className="max-h-[200px] overflow-y-auto">
            <div className="flex flex-wrap gap-1.5">
              {filteredHashtags.map((hashtag) => (
                <button
                  key={hashtag}
                  type="button"
                  onClick={() => handleSelect(hashtag)}
                  className="px-2 py-1 text-xs bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
                >
                  {hashtag}
                </button>
              ))}
              {filteredHashtags.length === 0 && (
                <p className="text-xs text-muted-foreground p-2">
                  No hashtags found
                </p>
              )}
            </div>
          </div>
          
          <p className="text-xs text-muted-foreground pt-2 border-t border-border">
            Click a hashtag to add it to your post
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}