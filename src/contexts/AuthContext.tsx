import { createContext, useContext, useState, ReactNode } from "react";

export type UserRole = "master" | "user" | null;

export interface UserData {
  id: string;
  username: string;
  role: UserRole;
  businessAccess: string[];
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
      const response = await fetch(
        `https://nzcrjsgsogpswcfarveq.supabase.co/functions/v1/google-sheets-sync`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "validateLogin",
            data: { username, password },
          }),
        }
      );

      const result = await response.json();
      
      if (result.valid && result.user) {
        const user: UserData = {
          id: result.user.id,
          username: result.user.username,
          role: result.user.role,
          businessAccess: result.user.businessAccess,
        };
        
        setIsAuthenticated(true);
        setUserRole(user.role);
        setUserData(user);
        sessionStorage.setItem("auth", "true");
        sessionStorage.setItem("userRole", user.role || "");
        sessionStorage.setItem("userData", JSON.stringify(user));
        return true;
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
