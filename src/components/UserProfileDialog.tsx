import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserManagement } from "@/contexts/UserManagementContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Camera, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/api-config";

export function UserProfileDialog({ children }: { children: React.ReactNode }) {
    const { userData } = useAuth();
    const { users, updateUser } = useUserManagement();
    const { toast } = useToast();

    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [profilePicture, setProfilePicture] = useState<string | undefined>(userData?.profilePicture);

    useEffect(() => {
        if (open && userData) {
            setProfilePicture(userData.profilePicture);
            setPassword("");
            setConfirmPassword("");
        }
    }, [open, userData]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] max-h-[90vh] flex flex-col p-0 gap-0">
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle>Edit Profile</DialogTitle>
                    <DialogDescription>
                        Update your profile picture and password.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-2 px-6 overflow-y-auto flex-1">
                    <div className="flex flex-col items-center gap-2">
                        <div className="relative group cursor-pointer">
                            <div className="h-20 w-20 rounded-full overflow-hidden bg-muted flex items-center justify-center border-2 border-border">
                                {profilePicture ? (
                                    <img src={profilePicture} alt="Profile" className="h-full w-full object-cover" />
                                ) : (
                                    <UserIcon className="h-10 w-10 text-muted-foreground" />
                                )}
                            </div>
                            <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Camera className="h-6 w-6 text-white" />
                            </div>
                            <input
                                type="file"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                accept="image/*"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        try {
                                            const formData = new FormData();
                                            formData.append('file', file);

                                            // Add header for user profile folder
                                            const headers: HeadersInit = {
                                                'X-Upload-Type': 'user'
                                            };

                                            const response = await fetch(`${API_BASE_URL}/api/upload`, {
                                                method: 'POST',
                                                headers: headers,
                                                body: formData,
                                            });

                                            if (response.ok) {
                                                const data = await response.json();
                                                setProfilePicture(data.url);
                                                toast({ title: "Image uploaded", description: "Profile picture ready to save." });
                                            }
                                        } catch (error) {
                                            console.error("Upload failed", error);
                                            toast({ title: "Upload failed", variant: "destructive" });
                                        }
                                    }
                                }}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">Click to upload new picture</p>
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Username (Read-only)</Label>
                        <Input value={userData?.username || ""} disabled className="h-9" />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Email (Read-only)</Label>
                        <Input value={userData?.email || ""} disabled className="h-9" />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="password">New Password</Label>
                        <Input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Leave empty to keep current"
                            className="h-9"
                        />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <Input
                            id="confirm-password"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="h-9"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 p-6 pt-2 p-6 pt-2">
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button onClick={async () => {
                        if (password && password !== confirmPassword) {
                            toast({ title: "Passwords match", description: "New passwords do not match.", variant: "destructive" });
                            return;
                        }
                        if (!userData) return;

                        // Find full user object to get current password
                        const currentUser = users.find(u => u.id === userData.id);
                        if (!currentUser) {
                            toast({ title: "Error", description: "User not found", variant: "destructive" });
                            return;
                        }

                        try {
                            await updateUser(
                                userData.id,
                                userData.username, // Keep username
                                currentUser.email, // Keep email
                                password ? password : currentUser.password, // Update password only if provided
                                currentUser.role, // Keep role
                                currentUser.businessAccess, // Keep access
                                currentUser.hashtagAccess, // Keep hashtag access
                                profilePicture // Update profile picture
                            );

                            toast({ title: "Profile updated", description: "Your changes have been saved." });
                            setOpen(false);
                            // Force reload logic if needed, but context should update automatically
                            window.location.reload(); // Reload to refresh AuthContext from session/new data
                        } catch (e) {
                            console.error(e);
                            toast({ title: "Update failed", description: "Could not save changes.", variant: "destructive" });
                        }
                    }}>Save Changes</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
