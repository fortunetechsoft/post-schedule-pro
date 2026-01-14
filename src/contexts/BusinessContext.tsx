import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export interface Business {
  id: string;
  label: string;
  url: string;
}

interface BusinessContextType {
  businesses: Business[];
  loading: boolean;
  addBusiness: (label: string, url: string) => Promise<void>;
  updateBusiness: (id: string, label: string, url: string) => Promise<void>;
  deleteBusiness: (id: string) => Promise<void>;
  refreshBusinesses: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextType | null>(null);

const SHEETS_FUNCTION_URL = "https://nzcrjsgsogpswcfarveq.supabase.co/functions/v1/google-sheets-sync";

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBusinesses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(SHEETS_FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getBusinesses" }),
      });
      
      const data = await response.json();
      if (data.businesses) {
        setBusinesses(data.businesses);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveBusinesses = async (updatedBusinesses: Business[]) => {
    try {
      await fetch(SHEETS_FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveBusinesses",
          data: { businesses: updatedBusinesses },
        }),
      });
    } catch (error) {
      console.error("Failed to save businesses:", error);
      throw error;
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  const addBusiness = async (label: string, url: string) => {
    const id = `business_${Date.now()}`;
    const newBusinesses = [...businesses, { id, label, url }];
    setBusinesses(newBusinesses);
    await saveBusinesses(newBusinesses);
  };

  const updateBusiness = async (id: string, label: string, url: string) => {
    const newBusinesses = businesses.map((b) =>
      b.id === id ? { ...b, label, url } : b
    );
    setBusinesses(newBusinesses);
    await saveBusinesses(newBusinesses);
  };

  const deleteBusiness = async (id: string) => {
    const newBusinesses = businesses.filter((b) => b.id !== id);
    setBusinesses(newBusinesses);
    await saveBusinesses(newBusinesses);
  };

  return (
    <BusinessContext.Provider
      value={{
        businesses,
        loading,
        addBusiness,
        updateBusiness,
        deleteBusiness,
        refreshBusinesses: fetchBusinesses,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusinesses() {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error("useBusinesses must be used within a BusinessProvider");
  }
  return context;
}
