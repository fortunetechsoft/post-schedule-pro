import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface Business {
  id: string;
  label: string;
  url: string;
}

interface BusinessContextType {
  businesses: Business[];
  addBusiness: (label: string, url: string) => void;
  updateBusiness: (id: string, label: string, url: string) => void;
  deleteBusiness: (id: string) => void;
}

const BusinessContext = createContext<BusinessContextType | null>(null);

const DEFAULT_BUSINESSES: Business[] = [
  { id: "dr_rohits", label: "Dr Rohits Vijaya Dental", url: "https://flow.ftsoft.in/webhook-test/drrohitsgmbpost" },
  { id: "deeksha", label: "Deeksha Hospital", url: "https://flow.ftsoft.in/webhook-test/deekshahospital" },
  { id: "sai_sri_ivf", label: "Sai Sri IVF", url: "https://flow.ftsoft.in/webhook-test/gmb-post-sai-sri-ivf" },
  { id: "krishh", label: "Krishh Clinics", url: "https://flow.ftsoft.in/webhook-test/gmb-post-krishh-clinics" },
  { id: "star_dental", label: "Star Dental Tirupati", url: "https://flow.ftsoft.in/webhook-test/gmb-post-star-dental-tir" },
  { id: "sai_sri_ortho", label: "Sai Sri Ortho", url: "https://flow.ftsoft.in/webhook-test/gmb-post-sai-sri-ortho" },
  { id: "others", label: "Others", url: "https://flow.ftsoft.in/webhook-test/gmb-post-others" },
];

const STORAGE_KEY = "gbp_businesses";

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return DEFAULT_BUSINESSES;
      }
    }
    return DEFAULT_BUSINESSES;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(businesses));
  }, [businesses]);

  const addBusiness = (label: string, url: string) => {
    const id = `business_${Date.now()}`;
    setBusinesses((prev) => [...prev, { id, label, url }]);
  };

  const updateBusiness = (id: string, label: string, url: string) => {
    setBusinesses((prev) =>
      prev.map((b) => (b.id === id ? { ...b, label, url } : b))
    );
  };

  const deleteBusiness = (id: string) => {
    setBusinesses((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <BusinessContext.Provider value={{ businesses, addBusiness, updateBusiness, deleteBusiness }}>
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
