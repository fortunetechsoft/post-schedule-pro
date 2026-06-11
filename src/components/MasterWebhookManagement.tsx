import { useState } from "react";
import { useMasterWebhooks, MasterWebhook } from "@/contexts/MasterWebhookContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, X, Check, Network, RefreshCw } from "lucide-react";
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

import { useAuth } from "@/contexts/AuthContext";

export function MasterWebhookManagement() {
    const { userRole } = useAuth();
    const { masterWebhooks, loading, addMasterWebhook, updateMasterWebhook, deleteMasterWebhook, refreshMasterWebhooks } = useMasterWebhooks();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [newName, setNewName] = useState("");
    const [newUrl, setNewUrl] = useState("");
    const [editName, setEditName] = useState("");
    const [editUrl, setEditUrl] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleAdd = async () => {
        if (newName.trim() && newUrl.trim()) {
            await addMasterWebhook(newName.trim(), newUrl.trim());
            setNewName("");
            setNewUrl("");
            setIsAddOpen(false);
        }
    };

    const handleEdit = (webhook: MasterWebhook) => {
        setEditingId(webhook.id);
        setEditName(webhook.name);
        setEditUrl(webhook.url);
    };

    const handleSaveEdit = async () => {
        if (editingId && editName.trim() && editUrl.trim()) {
            await updateMasterWebhook(editingId, editName.trim(), editUrl.trim());
            setEditingId(null);
            setEditName("");
            setEditUrl("");
        }
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditName("");
        setEditUrl("");
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await refreshMasterWebhooks();
        setIsRefreshing(false);
    };

    if (loading) {
        return (
            <div className="bg-card rounded-xl card-shadow p-6 mb-6">
                <p className="text-muted-foreground text-center">Loading master webhooks...</p>
            </div>
        );
    }

    return (
        <div className="bg-card rounded-xl card-shadow p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Network className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-semibold text-foreground">Manage Master Webhooks</h2>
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
                                    Add Webhook
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Master Webhook</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 pt-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="new-name">Webhook Name</Label>
                                        <Input
                                            id="new-name"
                                            value={newName}
                                            onChange={(e) => setNewName(e.target.value)}
                                            placeholder="e.g. Primary Webhook"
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
                                        <Button onClick={handleAdd} disabled={!newName.trim() || !newUrl.trim()}>
                                            Add Webhook
                                        </Button>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {masterWebhooks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                        No master webhooks found.
                    </p>
                ) : (
                    masterWebhooks.map((webhook) => (
                        <div
                            key={webhook.id}
                            className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
                        >
                            {editingId === webhook.id ? (
                                <div className="flex-1 space-y-2">
                                    <Input
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        placeholder="Webhook name"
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
                                            {webhook.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {webhook.url}
                                        </p>
                                    </div>
                                    <div className="flex gap-1 shrink-0">
                                        {userRole === 'master' && (
                                            <>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="h-8 w-8"
                                                    onClick={() => handleEdit(webhook)}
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
                                                            <AlertDialogTitle>Delete Webhook</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Are you sure you want to delete "{webhook.name}"? This action cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                onClick={() => deleteMasterWebhook(webhook.id)}
                                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                            >
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
