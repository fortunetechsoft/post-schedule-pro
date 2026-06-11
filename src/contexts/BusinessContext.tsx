import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export interface Business {
  id: string;
  label: string;
  masterWebhookId: string;
  hashtags: string; // Comma-separated hashtags (e.g., "#dental,#health,#smile")
  locationId?: string;
  accountId?: string;
  sheetName?: string; // Sheet name in Scheduled Posts spreadsheet for calendar
  logo?: string; // URL to the business logo
}

interface BusinessContextType {
  businesses: Business[];
  loading: boolean;
  addBusiness: (label: string, masterWebhookId: string, hashtags: string, locationId: string, accountId: string, sheetName?: string, logo?: string) => Promise<void>;
  updateBusiness: (id: string, label: string, masterWebhookId: string, hashtags: string, locationId: string, accountId: string, sheetName?: string, logo?: string) => Promise<void>;
  deleteBusiness: (id: string) => Promise<void>;
  refreshBusinesses: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextType | null>(null);

import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";

// const SHEETS_FUNCTION_URL = "https://nzcrjsgsogpswcfarveq.supabase.co/functions/v1/google-sheets-sync";
// Replaced by import


export function BusinessProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBusinesses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "getBusinesses" }),
      });

      const data = await response.json();
      if (data.businesses) {
        // Ensure all businesses have all fields (backward compatibility)
        const businessesWithAllFields = data.businesses.map((b: Business) => ({
          ...b,
          hashtags: b.hashtags || '', // Default to empty string if missing
          locationId: b.locationId || '',
          accountId: b.accountId || '',
          sheetName: b.sheetName || '',
          logo: b.logo || undefined
        }));
        setBusinesses(businessesWithAllFields);
        console.log('✅ Fetched businesses:', businessesWithAllFields.map((b: Business) => ({ id: b.id, label: b.label, hashtags: b.hashtags, sheetName: b.sheetName })));
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveBusinesses = async (updatedBusinesses: Business[]) => {
    try {
      console.log('🚀 Frontend sending businesses:', updatedBusinesses.map(b => ({ id: b.id, label: b.label, hashtags: b.hashtags, logo: b.logo })));
      await fetch(GOOGLE_SHEETS_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveBusinesses",
          data: { businesses: updatedBusinesses },
        }),
      });
      console.log('✅ Frontend: Successfully sent to backend');
    } catch (error) {
      console.error("Failed to save businesses:", error);
      throw error;
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  const addBusiness = async (label: string, masterWebhookId: string, hashtags: string, locationId: string, accountId: string, sheetName?: string, logo?: string) => {
    const id = `business_${Date.now()}`;
    const newBusinesses = [...businesses, { id, label, masterWebhookId, hashtags, locationId, accountId, sheetName, logo }];
    setBusinesses(newBusinesses);
    await saveBusinesses(newBusinesses);
  };

  const updateBusiness = async (id: string, label: string, masterWebhookId: string, hashtags: string, locationId: string, accountId: string, sheetName?: string, logo?: string) => {
    const newBusinesses = businesses.map((b) =>
      b.id === id ? { ...b, label, masterWebhookId, hashtags, locationId, accountId, sheetName, logo } : b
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
