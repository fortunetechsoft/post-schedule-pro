import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { GOOGLE_SHEETS_SYNC_URL } from "@/lib/api-config";

export interface Account {
    id: string;
    name: string;
    customId: string;
}

interface AccountContextType {
    accounts: Account[];
    loading: boolean;
    addAccount: (name: string, customId: string) => Promise<void>;
    updateAccount: (id: string, name: string, customId: string) => Promise<void>;
    deleteAccount: (id: string) => Promise<void>;
    refreshAccounts: () => Promise<void>;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

export function AccountProvider({ children }: { children: ReactNode }) {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [loading, setLoading] = useState(true);
    // Remove unused auth hook if not needed, or use userData if needed for permissions later
    // const { userData } = useAuth();

    const syncToSheet = async (updatedAccounts: Account[]) => {
        try {
            await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'saveAccounts',
                    data: { accounts: updatedAccounts }
                }),
            });
        } catch (error) {
            console.error("Failed to sync accounts to sheet:", error);
        }
    };

    const refreshAccounts = async () => {
        try {
            const response = await fetch(GOOGLE_SHEETS_SYNC_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'getAccounts',
                }),
            });
            const data = await response.json();
            if (data.accounts) {
                setAccounts(data.accounts);
            }
        } catch (error) {
            console.error("Failed to fetch accounts:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshAccounts();
    }, []);

    const addAccount = async (name: string, customId: string) => {
        const newAccount: Account = {
            id: window.crypto.randomUUID(),
            name,
            customId,
        };
        const updatedAccounts = [...accounts, newAccount];
        setAccounts(updatedAccounts);
        await syncToSheet(updatedAccounts);
    };

    const updateAccount = async (id: string, name: string, customId: string) => {
        const updatedAccounts = accounts.map(account =>
            account.id === id ? { ...account, name, customId } : account
        );
        setAccounts(updatedAccounts);
        await syncToSheet(updatedAccounts);
    };

    const deleteAccount = async (id: string) => {
        const updatedAccounts = accounts.filter(account => account.id !== id);
        setAccounts(updatedAccounts);
        await syncToSheet(updatedAccounts);
    };

    return (
        <AccountContext.Provider value={{ accounts, loading, addAccount, updateAccount, deleteAccount, refreshAccounts }}>
            {children}
        </AccountContext.Provider>
    );
}

export function useAccounts() {
    const context = useContext(AccountContext);
    if (context === undefined) {
        throw new Error("useAccounts must be used within an AccountProvider");
    }
    return context;
}
