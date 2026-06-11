import { useState, useRef } from "react";
import { useUserManagement, User } from "@/contexts/UserManagementContext";
import { useBusinesses } from "@/contexts/BusinessContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, X, Check, Users, Camera, User as UserIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { API_BASE_URL } from "@/lib/api-config";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

// import { supabase } from "@/integrations/supabase/client";

export function UserManagement() {
  const { userRole } = useAuth();
  const { users, loading, addUser, updateUser, deleteUser } = useUserManagement();
  const { toast } = useToast();
  const { businesses } = useBusinesses();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Add form state
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"master" | "user">("user");
  const [newBusinessAccess, setNewBusinessAccess] = useState<string[]>([]);
  const [newHashtagAccess, setNewHashtagAccess] = useState(false);
  const [newProfilePicture, setNewProfilePicture] = useState<string | undefined>(undefined);

  // Edit form state
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editRole, setEditRole] = useState<"master" | "user">("user");
  const [editBusinessAccess, setEditBusinessAccess] = useState<string[]>([]);
  const [editHashtagAccess, setEditHashtagAccess] = useState(false);
  const [editProfilePicture, setEditProfilePicture] = useState<string | undefined>(undefined);

  // File input refs
  const newProfileInputRef = useRef<HTMLInputElement>(null);
  const editProfileInputRef = useRef<HTMLInputElement>(null);

  const handleProfilePictureChange = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      try {
        const formData = new FormData();
        formData.append('file', file);

        // Upload to local server
        const response = await fetch(`${API_BASE_URL}/api/upload`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();
        const fileUrl = data.url;

        if (isEdit) {
          setEditProfilePicture(fileUrl);
        } else {
          setNewProfilePicture(fileUrl);
        }
      } catch (error) {
        console.error('Error uploading image:', error);
        toast({
          title: "Upload Failed",
          description: "Could not upload image to server.",
          variant: "destructive"
        });
      }
    }
  };

  const handleAdd = async () => {
    if (newUsername.trim() && newEmail.trim() && newPassword.trim()) {
      await addUser(newUsername.trim(), newEmail.trim(), newPassword.trim(), newRole, newBusinessAccess, newHashtagAccess, newProfilePicture);
      setNewUsername("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("user");
      setNewBusinessAccess([]);
      setNewHashtagAccess(false);
      setNewProfilePicture(undefined);
      setIsAddOpen(false);
    }
  };

  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setEditUsername(user.username);
    setEditEmail(user.email || "");
    setEditPassword(user.password);
    setEditRole(user.role);
    setEditBusinessAccess(user.businessAccess);
    setEditHashtagAccess(user.hashtagAccess || false);
    setEditProfilePicture(user.profilePicture);
  };

  const handleSaveEdit = async () => {
    if (editingId && editUsername.trim() && editEmail.trim() && editPassword.trim()) {
      await updateUser(editingId, editUsername.trim(), editEmail.trim(), editPassword.trim(), editRole, editBusinessAccess, editHashtagAccess, editProfilePicture);
      setEditingId(null);
      setEditProfilePicture(undefined);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditProfilePicture(undefined);
  };

  const toggleBusinessAccess = (businessId: string, isEdit: boolean) => {
    if (isEdit) {
      setEditBusinessAccess((prev) =>
        prev.includes(businessId)
          ? prev.filter((id) => id !== businessId)
          : [...prev, businessId]
      );
    } else {
      setNewBusinessAccess((prev) =>
        prev.includes(businessId)
          ? prev.filter((id) => id !== businessId)
          : [...prev, businessId]
      );
    }
  };

  if (loading) {
    return (
      <div className="bg-card rounded-xl card-shadow p-6 mb-6">
        <p className="text-muted-foreground text-center">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl card-shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Manage Users</h2>
        </div>
        {userRole === 'master' && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
                <DialogDescription>
                  Create a new user and assign permissions.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                {/* Profile Picture Upload */}
                <div className="space-y-2">
                  <Label>Profile Picture</Label>
                  <div className="flex items-center gap-4">
                    <div
                      className="h-16 w-16 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors"
                      onClick={() => newProfileInputRef.current?.click()}
                    >
                      {newProfilePicture ? (
                        <img src={newProfilePicture} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <UserIcon className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => newProfileInputRef.current?.click()}
                        className="gap-2"
                      >
                        <Camera className="h-4 w-4" />
                        Upload Photo
                      </Button>
                      {newProfilePicture && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setNewProfilePicture(undefined)}
                          className="text-destructive hover:text-destructive"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <input
                      ref={newProfileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleProfilePictureChange(e, false)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-username">Username</Label>
                  <Input
                    id="new-username"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Enter username"
                    className="h-11 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-email">Email</Label>
                  <Input
                    id="new-email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Enter email"
                    className="h-11 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-11 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={newRole} onValueChange={(v) => setNewRole(v as "master" | "user")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="master">Master Admin</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="new-hashtag-access">Hashtag Access</Label>
                  <Switch
                    id="new-hashtag-access"
                    checked={newHashtagAccess}
                    onCheckedChange={setNewHashtagAccess}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Business Access</Label>
                  <div className="max-h-[150px] overflow-y-auto border rounded-md p-2 space-y-1">
                    {businesses.map((business) => (
                      <label
                        key={business.id}
                        className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          checked={newBusinessAccess.includes(business.id)}
                          onChange={() => toggleBusinessAccess(business.id, false)}
                          className="h-4 w-4 rounded"
                        />
                        <span className="text-sm">{business.label}</span>
                      </label>
                    ))}
                    {businesses.length === 0 && (
                      <p className="text-xs text-muted-foreground">No businesses available</p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAdd} disabled={!newUsername.trim() || !newEmail.trim() || !newPassword.trim()}>
                    Add User
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No users found. Add users to manage access.
          </p>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
            >
              {editingId === user.id ? (
                <div className="flex-1 space-y-2">
                  {/* Edit Profile Picture */}
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border cursor-pointer hover:border-primary transition-colors"
                      onClick={() => editProfileInputRef.current?.click()}
                    >
                      {editProfilePicture ? (
                        <img src={editProfilePicture} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <UserIcon className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => editProfileInputRef.current?.click()}
                      className="gap-1 h-7 text-xs"
                    >
                      <Camera className="h-3 w-3" />
                      Change
                    </Button>
                    {editProfilePicture && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditProfilePicture(undefined)}
                        className="text-destructive hover:text-destructive h-7 text-xs"
                      >
                        Remove
                      </Button>
                    )}
                    <input
                      ref={editProfileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleProfilePictureChange(e, true)}
                    />
                  </div>
                  <Input
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    placeholder="Username"
                    className="h-8"
                  />
                  <Input
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="Email"
                    type="email"
                    className="h-8"
                  />
                  <Input
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Password"
                    type="password"
                    className="h-8"
                  />
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Role</Label>
                    <Select value={editRole} onValueChange={(v) => setEditRole(v as "master" | "user")}>
                      <SelectTrigger className="h-8 w-[120px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="master">Master</SelectItem>
                        <SelectItem value="user">User</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="edit-hashtag-access" className="text-xs">Hashtag Access</Label>
                    <Switch
                      id="edit-hashtag-access"
                      checked={editHashtagAccess}
                      onCheckedChange={setEditHashtagAccess}
                      className="scale-75"
                    />
                  </div>

                  <div className="max-h-[100px] overflow-y-auto border rounded-md p-2 space-y-1">
                    {businesses.map((business) => (
                      <label
                        key={business.id}
                        className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          checked={editBusinessAccess.includes(business.id)}
                          onChange={() => toggleBusinessAccess(business.id, true)}
                          className="h-4 w-4 rounded"
                        />
                        <span className="text-xs">{business.label}</span>
                      </label>
                    ))}
                  </div>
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
                  {/* User Profile Picture */}
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border shrink-0">
                    {user.profilePicture ? (
                      <img src={user.profilePicture} alt={user.username} className="h-full w-full object-cover" />
                    ) : (
                      <UserIcon className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {user.username}
                      </p>
                      <span className={`text-xs px-2 py-0.5 rounded ${user.role === "master"
                        ? "bg-primary/20 text-primary"
                        : "bg-muted text-muted-foreground"
                        }`}>
                        {user.role === "master" ? "Master" : "User"}
                      </span>
                      {user.hashtagAccess && (
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">Hashtags</span>
                      )}
                    </div>
                    {user.email && (
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Access: {user.businessAccess.length === 0
                        ? "No businesses"
                        : `${user.businessAccess.length} business(es)`}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {userRole === 'master' && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handleEdit(user)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {userRole === 'master' && (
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
                            <AlertDialogTitle>Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{user.username}"? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteUser(user.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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
