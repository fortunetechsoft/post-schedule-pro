import { useState } from "react";
import { useAccounts, Account } from "@/contexts/AccountContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, UserCircle, Check, X } from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { useAuth } from "@/contexts/AuthContext";

export function AccountManagement() {
    const { userRole } = useAuth();
    const { accounts, addAccount, updateAccount, deleteAccount } = useAccounts();
    const [isAddOpen, setIsAddOpen] = useState(false);

    // Edit Dialog State
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [editName, setEditName] = useState("");
    const [editCustomId, setEditCustomId] = useState("");

    // Add State
    const [newName, setNewName] = useState("");
    const [newCustomId, setNewCustomId] = useState("");

    const handleAdd = async () => {
        if (newName.trim() && newCustomId.trim()) {
            await addAccount(newName.trim(), newCustomId.trim());
            setNewName("");
            setNewCustomId("");
            setIsAddOpen(false);
        }
    };

    const openEditDialog = (account: Account) => {
        setSelectedAccount(account);
        setEditName(account.name);
        setEditCustomId(account.customId);
        setIsEditOpen(true);
    };

    const handleSaveEdit = async () => {
        if (selectedAccount && editName.trim() && editCustomId.trim()) {
            await updateAccount(selectedAccount.id, editName.trim(), editCustomId.trim());
            setIsEditOpen(false);
            setSelectedAccount(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Account Management</h2>
                    <p className="text-muted-foreground">
                        Manage linked accounts for your businesses.
                    </p>
                </div>
                {userRole === 'master' && (
                    <>
                        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                            <DialogTrigger asChild>
                                <Button className="flex items-center gap-2">
                                    <Plus className="h-4 w-4" /> Add Account
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add New Account</DialogTitle>
                                    <DialogDescription>
                                        Link a new client account.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Account Name</Label>
                                        <Input
                                            id="name"
                                            value={newName}
                                            onChange={(e) => setNewName(e.target.value)}
                                            placeholder="e.g. Client A"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="customId">Account ID</Label>
                                        <Input
                                            id="customId"
                                            value={newCustomId}
                                            onChange={(e) => setNewCustomId(e.target.value)}
                                            placeholder="e.g. ACC-123"
                                        />
                                    </div>
                                    <Button onClick={handleAdd} className="w-full">Add Account</Button>
                                </div>
                            </DialogContent>
                        </Dialog>

                        {/* Edit Dialog */}
                        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Edit Account</DialogTitle>
                                    <DialogDescription>
                                        Update account details.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="edit-name">Account Name</Label>
                                        <Input
                                            id="edit-name"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            placeholder="e.g. Client A"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="edit-customId">Account ID</Label>
                                        <Input
                                            id="edit-customId"
                                            value={editCustomId}
                                            onChange={(e) => setEditCustomId(e.target.value)}
                                            placeholder="e.g. ACC-123"
                                        />
                                    </div>
                                    <Button onClick={handleSaveEdit} className="w-full">Save Changes</Button>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {accounts.map((account) => (
                    <Card key={account.id} className="relative">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg font-medium flex items-center gap-2">
                                <UserCircle className="h-5 w-5 text-muted-foreground" />
                                {account.name}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-muted-foreground">Account ID:</p>
                                <p className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block">
                                    {account.customId}
                                </p>
                            </div>

                            <div className="absolute top-4 right-4 flex items-center gap-2">
                                {userRole === 'master' && (
                                    <>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                            onClick={() => openEditDialog(account)}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="h-8 w-8 text-destructive/70 hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete the account
                                                        and remove it from any linked businesses.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => deleteAccount(account.id)}>
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {accounts.length === 0 && (
                    <div className="col-span-full text-center py-10 text-muted-foreground border-2 border-dashed rounded-lg">
                        No accounts found. Create one to get started.
                    </div>
                )}
            </div>
        </div>
    );
}
