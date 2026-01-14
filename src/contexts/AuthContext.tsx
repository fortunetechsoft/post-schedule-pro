import { createContext, useContext, useState, ReactNode } from "react";

export type UserRole = "master" | "user" | null;

interface AuthContextType {
  isAuthenticated: boolean;
  userRole: UserRole;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Static credentials (obfuscated)
// Master: Ftsoft / Btsweb@347
const MASTER_USER = atob("RnRzb2Z0");
const MASTER_PASS = atob("QnRzd2ViQDM0Nw==");
// User: Btsweb20 / Btsweb@347
const USER_USER = atob("QnRzd2ViMjA=");
const USER_PASS = atob("QnRzd2ViQDM0Nw==");

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem("auth") === "true";
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    return sessionStorage.getItem("userRole") as UserRole;
  });

  const login = (username: string, password: string): boolean => {
    if (username === MASTER_USER && password === MASTER_PASS) {
      setIsAuthenticated(true);
      setUserRole("master");
      sessionStorage.setItem("auth", "true");
      sessionStorage.setItem("userRole", "master");
      return true;
    }
    if (username === USER_USER && password === USER_PASS) {
      setIsAuthenticated(true);
      setUserRole("user");
      sessionStorage.setItem("auth", "true");
      sessionStorage.setItem("userRole", "user");
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    sessionStorage.removeItem("auth");
    sessionStorage.removeItem("userRole");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, userRole, login, logout }}>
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
