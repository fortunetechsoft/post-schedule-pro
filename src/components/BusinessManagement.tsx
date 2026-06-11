import { useState } from "react";
import { useBusinesses, Business } from "@/contexts/BusinessContext";
import { useMasterWebhooks } from "@/contexts/MasterWebhookContext";
import { useAccounts } from "@/contexts/AccountContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, X, Check, Building2, RefreshCw, Upload, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function BusinessManagement() {
  const { userRole } = useAuth();
  const { businesses, loading, addBusiness, updateBusiness, deleteBusiness, refreshBusinesses } = useBusinesses();
  const { masterWebhooks } = useMasterWebhooks();
  const { accounts } = useAccounts();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [newMasterWebhookId, setNewMasterWebhookId] = useState("");
  const [newLocationId, setNewLocationId] = useState("");
  const [newAccountId, setNewAccountId] = useState("");
  const [newHashtags, setNewHashtags] = useState("");
  const [newSheetName, setNewSheetName] = useState("");
  const [newLogo, setNewLogo] = useState<File | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editMasterWebhookId, setEditMasterWebhookId] = useState("");
  const [editHashtags, setEditHashtags] = useState("");
  const [editLocationId, setEditLocationId] = useState("");
  const [editAccountId, setEditAccountId] = useState("");
  const [editSheetName, setEditSheetName] = useState("");
  const [editLogo, setEditLogo] = useState<File | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleFileUpload = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    // Assuming backend is running on default port 3000
    const response = await fetch('http://localhost:3000/api/upload', {
      method: 'POST',
      body: formData,
      headers: {
        'X-Upload-Type': 'business'
      }
    });
    if (!response.ok) throw new Error('Upload failed');
    const data = await response.json();
    return data.url;
  };

  const handleAdd = async () => {
    if (newLabel.trim() && newMasterWebhookId) {
      let logoUrl = undefined;
      if (newLogo) {
        try {
          logoUrl = await handleFileUpload(newLogo);
        } catch (error) {
          console.error("Failed to upload logo:", error);
        }
      }
      await addBusiness(newLabel.trim(), newMasterWebhookId, newHashtags, newLocationId, newAccountId, newSheetName, logoUrl);
      setNewLabel("");
      setNewMasterWebhookId("");
      setNewHashtags("");
      setNewLocationId("");
      setNewAccountId("");
      setNewSheetName("");
      setNewLogo(null);
      setIsAddOpen(false);
    }
  };

  const handleEdit = (business: Business) => {
    setEditingId(business.id);
    setEditLabel(business.label);
    setEditMasterWebhookId(business.masterWebhookId);
    setEditHashtags(business.hashtags || "");
    setEditLocationId(business.locationId || "");
    setEditAccountId(business.accountId || "");
    setEditSheetName(business.sheetName || "");
    setEditLogo(null);
  };

  const handleSaveEdit = async () => {
    if (editingId && editLabel.trim() && editMasterWebhookId) {
      let logoUrl = businesses.find(b => b.id === editingId)?.logo;
      if (editLogo) {
        try {
          logoUrl = await handleFileUpload(editLogo);
        } catch (error) {
          console.error("Failed to upload logo:", error);
        }
      }
      await updateBusiness(editingId, editLabel.trim(), editMasterWebhookId, editHashtags, editLocationId, editAccountId, editSheetName, logoUrl);
      setEditingId(null);
      setEditLabel("");
      setEditMasterWebhookId("");
      setEditHashtags("");
      setEditLocationId("");
      setEditAccountId("");
      setEditSheetName("");
      setEditLogo(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditLabel("");
    setEditMasterWebhookId("");
    setEditHashtags("");
    setEditLocationId("");
    setEditAccountId("");
    setEditSheetName("");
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
          {userRole === 'master' && (
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Business
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Business</DialogTitle>
                  <DialogDescription>
                    Enter the details for the new business.
                  </DialogDescription>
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
                    <Label htmlFor="master-webhook">Master Reboot URL</Label>
                    <Select value={newMasterWebhookId} onValueChange={setNewMasterWebhookId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Master Reboot URL" />
                      </SelectTrigger>
                      <SelectContent>
                        {masterWebhooks.map((webhook) => (
                          <SelectItem key={webhook.id} value={webhook.id}>
                            {webhook.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-location-id">Location ID</Label>
                    <Input
                      id="new-location-id"
                      value={newLocationId}
                      onChange={(e) => setNewLocationId(e.target.value)}
                      placeholder="Enter Location ID"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-account-id">Account ID</Label>
                    <Select value={newAccountId} onValueChange={setNewAccountId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((account) => (
                          <SelectItem key={account.id} value={account.customId}>
                            {account.name} ({account.customId})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-hashtags">Default Hashtags (Optional)</Label>
                    <Input
                      id="new-hashtags"
                      value={newHashtags}
                      onChange={(e) => setNewHashtags(e.target.value)}
                      placeholder="#business #marketing"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-sheet-name">Calendar Sheet Name (Optional)</Label>
                    <Input
                      id="new-sheet-name"
                      value={newSheetName}
                      onChange={(e) => setNewSheetName(e.target.value)}
                      placeholder="e.g., Star Dental"
                    />
                    <p className="text-xs text-muted-foreground">
                      Exact sheet tab name from Scheduled Posts spreadsheet for calendar view.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-logo">Logo (Optional)</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="new-logo"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setNewLogo(e.target.files?.[0] || null)}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAdd}>Add Business</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {businesses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No businesses found. Add businesses or sync from Google Sheets.
          </p>
        ) : (
          businesses.map((business) => {
            const linkedWebhook = masterWebhooks.find(mw => mw.id === business.masterWebhookId);
            const webhookName = linkedWebhook ? linkedWebhook.name : "Unknown Webhook";

            return (
              <div
                key={business.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
              >
                {editingId === business.id ? (
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      {/* Logo Preview/Edit (Master Only) */}
                      {userRole === 'master' && (
                        <div className="relative shrink-0">
                          <Input
                            type="file"
                            accept="image/*"
                            id={`edit-logo-${business.id}`}
                            className="hidden"
                            onChange={(e) => setEditLogo(e.target.files?.[0] || null)}
                          />
                          <Label
                            htmlFor={`edit-logo-${business.id}`}
                            className="flex items-center justify-center w-8 h-8 rounded border border-dashed border-muted-foreground/50 cursor-pointer hover:bg-accent"
                            title="Change Logo"
                          >
                            <Upload className="h-4 w-4 text-muted-foreground" />
                          </Label>
                        </div>
                      )}

                      <Input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        placeholder="Business name"
                        className="h-8"
                        disabled={userRole !== 'master'}
                      />
                    </div>

                    <Select
                      value={editMasterWebhookId}
                      onValueChange={setEditMasterWebhookId}
                      disabled={userRole !== 'master'}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Select Master Reboot URL" />
                      </SelectTrigger>
                      <SelectContent>
                        {masterWebhooks.map((mw) => (
                          <SelectItem key={mw.id} value={mw.id}>
                            {mw.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={editLocationId}
                        onChange={(e) => setEditLocationId(e.target.value)}
                        placeholder="Location ID"
                        className="h-8 text-xs"
                      />
                      <Select value={editAccountId} onValueChange={setEditAccountId}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Account" />
                        </SelectTrigger>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.customId}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Input
                      value={editHashtags}
                      onChange={(e) => setEditHashtags(e.target.value)}
                      placeholder="#dental,#health"
                      className="h-8 text-xs"
                    />
                    <Input
                      value={editSheetName}
                      onChange={(e) => setEditSheetName(e.target.value)}
                      placeholder="Calendar Sheet Name"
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
                    <div className="flex-1 min-w-0 flex items-center gap-3">
                      {business.logo ? (
                        <img
                          src={business.logo}
                          alt={business.label}
                          className="h-8 w-8 rounded-md object-contain bg-white border border-border"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {business.label}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Linked: {webhookName}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {userRole === 'master' && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => handleEdit(business)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <AlertDialog>
                        {userRole === 'master' && (
                          <AlertDialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                        )}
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
            );
          })
        )}
      </div>

      <p className="text-xs text-muted-foreground mt-3">
        Data synced with Google Sheets. Changes here will update the spreadsheet.
      </p>
    </div >
  );
}
