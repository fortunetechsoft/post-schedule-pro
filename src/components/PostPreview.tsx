import { useMemo } from "react";

interface PostPreviewProps {
  image: File | null;
  content: string;
  businessName?: string;
}

export function PostPreview({ image, content, businessName }: PostPreviewProps) {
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
              <img
                src={imagePreviewUrl}
                alt="Post preview"
                className="w-full h-auto max-h-[300px] object-cover"
              />
            </div>
          )}

          {content && (
            <p className="text-sm text-foreground whitespace-pre-wrap break-words">
              {content}
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-4 text-center">
        Social media platforms often update their formatting, which may cause
        your posts to appear slightly different once published.
      </p>
    </div>
  );
}
