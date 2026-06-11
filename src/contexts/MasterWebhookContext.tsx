import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export interface MasterWebhook {
    id: string;
    name: string;
    url: string;
}

interface MasterWebhookContextType {
    masterWebhooks: MasterWebhook[];
    loading: boolean;
    addMasterWebhook: (name: string, url: string) => Promise<void>;
    updateMasterWebhook: (id: string, name: string, url: string) => Promise<void>;
    deleteMasterWebhook: (id: string) => Promise<void>;
    refreshMasterWebhooks: () => Promise<void>;
}

const MasterWebhookContext = createContext<MasterWebhookContextType | null>(null);

import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";

// const SHEETS_FUNCTION_URL = "https://nzcrjsgsogpswcfarveq.supabase.co/functions/v1/google-sheets-sync";


export function MasterWebhookProvider({ children }: { children: ReactNode }) {
    const [masterWebhooks, setMasterWebhooks] = useState<MasterWebhook[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchMasterWebhooks = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "getMasterWebhooks" }),
            });

            const data = await response.json();
            if (data.masterWebhooks) {
                setMasterWebhooks(data.masterWebhooks);
            }
        } catch (error) {
            console.error("Failed to fetch master webhooks:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const saveMasterWebhooks = async (updatedWebhooks: MasterWebhook[]) => {
        try {
            await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "saveMasterWebhooks",
                    data: { masterWebhooks: updatedWebhooks },
                }),
            });
        } catch (error) {
            console.error("Failed to save master webhooks:", error);
            throw error;
        }
    };

    useEffect(() => {
        fetchMasterWebhooks();
    }, [fetchMasterWebhooks]);

    const addMasterWebhook = async (name: string, url: string) => {
        const id = `mw_${Date.now()}`;
        const newWebhooks = [...masterWebhooks, { id, name, url }];
        setMasterWebhooks(newWebhooks);
        await saveMasterWebhooks(newWebhooks);
    };

    const updateMasterWebhook = async (id: string, name: string, url: string) => {
        const newWebhooks = masterWebhooks.map((mw) =>
            mw.id === id ? { ...mw, name, url } : mw
        );
        setMasterWebhooks(newWebhooks);
        await saveMasterWebhooks(newWebhooks);
    };

    const deleteMasterWebhook = async (id: string) => {
        const newWebhooks = masterWebhooks.filter((mw) => mw.id !== id);
        setMasterWebhooks(newWebhooks);
        await saveMasterWebhooks(newWebhooks);
    };

    return (
        <MasterWebhookContext.Provider
            value={{
                masterWebhooks,
                loading,
                addMasterWebhook,
                updateMasterWebhook,
                deleteMasterWebhook,
                refreshMasterWebhooks: fetchMasterWebhooks,
            }}
        >
            {children}
        </MasterWebhookContext.Provider>
    );
}

export function useMasterWebhooks() {
    const context = useContext(MasterWebhookContext);
    if (!context) {
        throw new Error("useMasterWebhooks must be used within a MasterWebhookProvider");
    }
    return context;
}
