import { useCallback, useState, useEffect } from "react";
import { Upload, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ImageUploadProps {
  value: File | null;
  onChange: (file: File | null, url?: string) => void;
  error?: string;
  trigger?: React.ReactNode;
}

export function ImageUpload({ value, onChange, error, trigger }: ImageUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null);
      setPreview(null);
    }
  }, [isOpen]);

  const handleFileSelect = useCallback((file: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) return;

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  }, [handleFileSelect]);

  const handleConfirm = () => {
    if (selectedFile) {
      onChange(selectedFile);
      setIsOpen(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <div className={cn(
            "relative flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-lg border-2 border-dashed transition-colors cursor-pointer",
            "border-border hover:border-foreground/20 hover:bg-muted/30",
            error && "border-destructive/50"
          )}>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground font-medium">Click to upload image</p>
          </div>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] min-h-[400px] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between mr-8">
            <DialogTitle>Upload Media</DialogTitle>
          </div>
        </DialogHeader>

        <div className="flex-1 flex flex-col justify-center items-center p-4">
          {!selectedFile ? (
            <div
              onDrop={onDrop}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              className={cn(
                "w-full h-72 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-4 transition-colors",
                isDragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 bg-muted/5"
              )}
            >
              <div className="bg-muted p-6 rounded-full">
                <Upload className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="text-center space-y-2">
                <p className="text-lg font-medium">Drag Photos/Videos Here</p>
                <p className="text-sm text-muted-foreground">OR</p>
              </div>
              <div className="relative mt-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Button size="lg" className="px-8">Browse From PC</Button>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col">
              {/* File List / Preview */}
              <div className="grid grid-cols-2 gap-6 p-4">
                <div className="relative group w-full h-full max-w-sm mx-auto aspect-square rounded-xl border bg-muted overflow-hidden shadow-sm">
                  <img src={preview!} alt="Preview" className="w-full h-full object-contain" />
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2">
                    <p className="text-xs text-white truncate px-1 text-center">{selectedFile.name}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-6 border-t mt-4">
          {selectedFile ? (
            <>
              <Button variant="outline" onClick={() => setSelectedFile(null)}>Clear All</Button>
              <Button onClick={handleConfirm} size="lg" className="px-8 bg-primary text-primary-foreground hover:bg-primary/90">
                Upload
              </Button>
            </>
          ) : (
            null
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
