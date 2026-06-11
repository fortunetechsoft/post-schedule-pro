import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: "master" | "user";
  businessAccess: string[];
  hashtagAccess?: boolean;
  profilePicture?: string;
}

interface UserManagementContextType {
  users: User[];
  loading: boolean;
  addUser: (username: string, email: string, password: string, role: "master" | "user", businessAccess: string[], hashtagAccess: boolean, profilePicture?: string) => Promise<void>;
  updateUser: (id: string, username: string, email: string, password: string, role: "master" | "user", businessAccess: string[], hashtagAccess: boolean, profilePicture?: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  refreshUsers: () => Promise<void>;
}

const UserManagementContext = createContext<UserManagementContextType | null>(null);

import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";

// const SHEETS_FUNCTION_URL = "https://nzcrjsgsogpswcfarveq.supabase.co/functions/v1/google-sheets-sync";


export function UserManagementProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getUsers" }),
      });

      const data = await response.json();
      if (data.users) {
        setUsers(data.users);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveUsers = async (updatedUsers: User[]) => {
    try {
      await fetch(GOOGLE_SHEETS_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveUsers",
          data: { users: updatedUsers },
        }),
      });
    } catch (error) {
      console.error("Failed to save users:", error);
      throw error;
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const addUser = async (username: string, email: string, password: string, role: "master" | "user", businessAccess: string[], hashtagAccess: boolean, profilePicture?: string) => {
    const id = `user_${Date.now()}`;
    const newUsers = [...users, { id, username, email, password, role, businessAccess, hashtagAccess, profilePicture }];
    setUsers(newUsers);
    await saveUsers(newUsers);
  };

  const updateUser = async (id: string, username: string, email: string, password: string, role: "master" | "user", businessAccess: string[], hashtagAccess: boolean, profilePicture?: string) => {
    const newUsers = users.map((u) =>
      u.id === id ? { ...u, username, email, password, role, businessAccess, hashtagAccess, profilePicture } : u
    );
    setUsers(newUsers);
    await saveUsers(newUsers);
  };

  const deleteUser = async (id: string) => {
    const newUsers = users.filter((u) => u.id !== id);
    setUsers(newUsers);
    await saveUsers(newUsers);
  };

  return (
    <UserManagementContext.Provider
      value={{
        users,
        loading,
        addUser,
        updateUser,
        deleteUser,
        refreshUsers: fetchUsers,
      }}
    >
      {children}
    </UserManagementContext.Provider>
  );
}

export function useUserManagement() {
  const context = useContext(UserManagementContext);
  if (!context) {
    throw new Error("useUserManagement must be used within a UserManagementProvider");
  }
  return context;
}
