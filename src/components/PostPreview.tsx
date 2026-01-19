import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface PostPreviewProps {
  image: File | null;
  content: string;
  businessName?: string;
}

const CONTENT_PREVIEW_LIMIT = 200;

export function PostPreview({ image, content, businessName }: PostPreviewProps) {
  const [showFullContent, setShowFullContent] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  const imagePreviewUrl = useMemo(() => {
    if (!image) return null;
    return URL.createObjectURL(image);
  }, [image]);

  // Cleanup object URL on unmount
  useMemo(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const shouldTruncateContent = content.length > CONTENT_PREVIEW_LIMIT;
  const displayedContent = shouldTruncateContent && !showFullContent
    ? content.substring(0, CONTENT_PREVIEW_LIMIT) + "..."
    : content;

  if (!image && !content) {
    return (
      <div className="flex items-center justify-center h-full text-center p-8">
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
    <div className="h-full flex flex-col">
      <h3 className="text-lg font-semibold mb-4 text-foreground">Post Preview</h3>
      
      <div className="flex-1 bg-card rounded-lg overflow-hidden border border-border">
        <ScrollArea className="h-full max-h-[500px]">
          {/* Preview Card */}
          <div className="p-4">
            {businessName && (
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-xs font-semibold text-primary">
                    {businessName.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-medium text-foreground truncate">
                  {businessName}
                </span>
              </div>
            )}

            {imagePreviewUrl && (
              <div className="relative mb-3 rounded-lg overflow-hidden">
                {showFullImage ? (
                  <ScrollArea className="max-h-[400px]">
                    <img
                      src={imagePreviewUrl}
                      alt="Post preview"
                      className="w-full h-auto"
                    />
                  </ScrollArea>
                ) : (
                  <img
                    src={imagePreviewUrl}
                    alt="Post preview"
                    className="w-full h-auto max-h-[200px] object-cover"
                  />
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowFullImage(!showFullImage)}
                  className="absolute bottom-2 right-2 gap-1 text-xs h-7 px-2"
                >
                  {showFullImage ? (
                    <>
                      <ChevronUp className="h-3 w-3" />
                      Collapse
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3 w-3" />
                      View Full
                    </>
                  )}
                </Button>
              </div>
            )}

            {content && (
              <div className="space-y-2">
                <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                  {displayedContent}
                </p>
                {shouldTruncateContent && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={() => setShowFullContent(!showFullContent)}
                    className="h-auto p-0 text-primary"
                  >
                    {showFullContent ? "Show Less" : "Read More"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      <p className="text-xs text-muted-foreground mt-4 text-center">
        Social media platforms often update their formatting, which may cause
        your posts to appear slightly different once published.
      </p>
    </div>
  );
}
