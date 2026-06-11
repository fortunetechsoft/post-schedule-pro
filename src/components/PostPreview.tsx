import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

interface PostPreviewProps {
  image: File | null;
  imageUrl?: string | null;
  content: string;
  businessName?: string;
  logoUrl?: string; // New prop for business logo
}

const CONTENT_PREVIEW_LIMIT = 100;

export function PostPreview({ image, imageUrl, content, businessName, logoUrl }: PostPreviewProps) {
  const [showFullContent, setShowFullContent] = useState(false);

  // Generate URL for File object if no string URL is provided
  const objectUrl = useMemo(() => {
    if (imageUrl) return null;
    if (!image) return null;
    return URL.createObjectURL(image);
  }, [image, imageUrl]);

  // Use either the provided URL or the generated object URL
  const displayUrl = imageUrl || objectUrl;

  // Cleanup object URL on unmount
  useMemo(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  const shouldTruncateContent = content.length > CONTENT_PREVIEW_LIMIT;
  const displayedContent = shouldTruncateContent && !showFullContent
    ? content.substring(0, CONTENT_PREVIEW_LIMIT) + "..."
    : content;

  if (!image && !imageUrl && !content) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-muted rounded-xl bg-muted/30 min-h-[300px]">
        <div className="text-muted-foreground">
          <p className="text-lg font-medium mb-2">Post Preview</p>
          <p className="text-sm">
            Add an image and content to see a preview of your post
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg font-semibold text-foreground">Post Preview</h3>

      {/* Fixed size preview card */}
      <div className="bg-card rounded-lg overflow-hidden border border-border shadow-sm">
        {/* Profile Header */}
        <div className="p-4 border-b border-border/50 bg-accent/5">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt={businessName} className="w-10 h-10 rounded-full object-cover border border-border" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-semibold uppercase">
                {businessName ? businessName.charAt(0) : "B"}
              </div>
            )}
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-sm">{businessName || "Your Business"}</span>
              <div className="h-2 w-20 bg-muted rounded-full opacity-50" />
            </div>
          </div>
        </div>

        {/* Fixed-size Image Container */}
        {displayUrl && (
          <div className="w-full h-72 flex items-center justify-center border-y border-border/20">
            <img
              src={displayUrl}
              alt="Post preview"
              className="max-w-full max-h-full object-contain"
              style={{ width: 'auto', height: 'auto' }}
            />
          </div>
        )}

        {/* Content Section */}
        {content && (
          <div className="px-4 pt-2 pb-4">
            <p className="text-sm text-foreground whitespace-pre-wrap break-words leading-relaxed text-left">
              {displayedContent}
            </p>
            {shouldTruncateContent && (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => setShowFullContent(!showFullContent)}
                className="h-auto p-0 text-primary font-semibold mt-1"
              >
                {showFullContent ? "Show Less" : "See more"}
              </Button>
            )}
          </div>
        )}

        {/* Social Actions */}
        <div className="px-4 py-3 border-t border-border/50 flex items-center justify-between text-muted-foreground">
          <div className="flex gap-6 text-sm font-medium">
            <span className="flex items-center gap-1 cursor-not-allowed opacity-70">
              Like
            </span>
            <span className="flex items-center gap-1 cursor-not-allowed opacity-70">
              Comment
            </span>
            <span className="flex items-center gap-1 cursor-not-allowed opacity-70">
              Share
            </span>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground text-center px-4">
        Social media preview. Actual appearance may vary by platform.
      </p>
    </div>
  );
}
