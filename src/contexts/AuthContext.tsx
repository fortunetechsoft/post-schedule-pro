import { createContext, useContext, useState, ReactNode } from "react";
import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";

export type UserRole = "master" | "user" | null;

export interface UserData {
  id: string;
  username: string;
  role: UserRole;
  businessAccess: string[];
  hashtagAccess?: boolean;
  profilePicture?: string;
  email?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  userRole: UserRole;
  userData: UserData | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem("auth") === "true";
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    return sessionStorage.getItem("userRole") as UserRole;
  });

  const [userData, setUserData] = useState<UserData | null>(() => {
    const stored = sessionStorage.getItem("userData");
    return stored ? JSON.parse(stored) : null;
  });

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      // We fetch all users to validate against username OR email
      // This is required because we cannot modify the deployed Edge Function easily
      const response = await fetch(
        GOOGLE_SHEETS_SYNC_URL,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "getUsers",
          }),
        }
      );

      const result = await response.json();

      if (result.users) {
        const users: any[] = result.users;
        const userFound = users.find(u =>
          (u.username === username || u.email === username) && u.password === password
        );

        if (userFound) {
          const user: UserData = {
            id: userFound.id,
            username: userFound.username,
            role: userFound.role,
            businessAccess: userFound.businessAccess,
            hashtagAccess: userFound.hashtagAccess,
            profilePicture: userFound.profilePicture,
            email: userFound.email,
          };

          setIsAuthenticated(true);
          setUserRole(user.role);
          setUserData(user);
          sessionStorage.setItem("auth", "true");
          sessionStorage.setItem("userRole", user.role || "");
          sessionStorage.setItem("userData", JSON.stringify(user));
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    setUserData(null);
    sessionStorage.removeItem("auth");
    sessionStorage.removeItem("userRole");
    sessionStorage.removeItem("userData");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, userRole, userData, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
