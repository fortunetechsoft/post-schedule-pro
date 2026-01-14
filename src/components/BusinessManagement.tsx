import { useState } from "react";
import { useBusinesses, Business } from "@/contexts/BusinessContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, X, Check, Building2, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function BusinessManagement() {
  const { businesses, loading, addBusiness, updateBusiness, deleteBusiness, refreshBusinesses } = useBusinesses();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleAdd = async () => {
    if (newLabel.trim() && newUrl.trim()) {
      await addBusiness(newLabel.trim(), newUrl.trim());
      setNewLabel("");
      setNewUrl("");
      setIsAddOpen(false);
    }
  };

  const handleEdit = (business: Business) => {
    setEditingId(business.id);
    setEditLabel(business.label);
    setEditUrl(business.url);
  };

  const handleSaveEdit = async () => {
    if (editingId && editLabel.trim() && editUrl.trim()) {
      await updateBusiness(editingId, editLabel.trim(), editUrl.trim());
      setEditingId(null);
      setEditLabel("");
      setEditUrl("");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditLabel("");
    setEditUrl("");
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshBusinesses();
    setIsRefreshing(false);
  };

  if (loading) {
    return (
      <div className="bg-card rounded-xl card-shadow p-6 mb-6">
        <p className="text-muted-foreground text-center">Loading businesses...</p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl card-shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Manage Businesses</h2>
        </div>
        <div className="flex gap-2">
          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Business
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Business</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="new-label">Business Name</Label>
                  <Input
                    id="new-label"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Enter business name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-url">Webhook URL</Label>
                  <Input
                    id="new-url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAdd} disabled={!newLabel.trim() || !newUrl.trim()}>
                    Add Business
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {businesses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No businesses found. Add businesses or sync from Google Sheets.
          </p>
        ) : (
          businesses.map((business) => (
            <div
              key={business.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
            >
              {editingId === business.id ? (
                <div className="flex-1 space-y-2">
                  <Input
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    placeholder="Business name"
                    className="h-8"
                  />
                  <Input
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    placeholder="Webhook URL"
                    className="h-8 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                      <X className="h-3 w-3" />
                    </Button>
                    <Button size="sm" onClick={handleSaveEdit}>
                      <Check className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {business.label}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {business.url}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => handleEdit(business)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Business</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{business.label}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteBusiness(business.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
      
      <p className="text-xs text-muted-foreground mt-3">
        Data synced with Google Sheets. Changes here will update the spreadsheet.
      </p>
    </div>
  );
}
