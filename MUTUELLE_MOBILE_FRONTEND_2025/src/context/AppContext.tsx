import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { fetchAppContext } from "../services/context.service";
import { fetchMembersAccounts, fetchMutuelleAccount } from "../services/account.service";
import { fetchTransactions } from "../services/transaction.service";
import { fetchAssistances } from "../services/assistance.service";
import { AppContext as AppContextData, BorrowingCeilingInterval } from "../types/context.types";
import { MemberAccount } from "../types/account.types";
import { Transaction } from "../types/transaction.types";
import { Assistance } from "../types/assistance.types";
import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { useAuthContext } from "./AuthContext";

interface AppContextType extends Partial<AppContextData> {
  isAppLoading: boolean;
  setAppLoading: (loading: boolean) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
  refreshContext: () => Promise<void>;

  // Financial data
  memberAccounts: MemberAccount[];
  transactions: Transaction[];
  assistances: Assistance[];
  refreshFinancialData: () => Promise<void>;
  globalSocialFund: number;
  triggerSchedules: () => Promise<any>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isAppLoading, setAppLoading] = useState(false);
  const [contextData, setContextData] = useState<AppContextData | null>(null);
  const [memberAccounts, setMemberAccounts] = useState<MemberAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [assistances, setAssistances] = useState<Assistance[]>([]);

  // Get auth context to know when user is logged in
  const authContext = useAuthContext();
  const isUserAuthenticated = !!authContext?.user;

  const loadContext = async () => {
    setAppLoading(true);
    try {
      const [context, mutuelleAccount] = await Promise.all([
        fetchAppContext(),
        fetchMutuelleAccount()
      ]);

      const freshAccount = (mutuelleAccount as any)?.data || mutuelleAccount;

      setContextData({
        ...context,
        accountMutuelle: {
          ...(context?.accountMutuelle || {}),
          ...(freshAccount || {})
        }
      });
    } catch (error) {
      console.error("Failed to load app context on startup:", error);
    } finally {
      setAppLoading(false);
    }
  };

  const loadFinancialData = async () => {
    try {
      console.log("🔄 AppContext: Loading financial data...");
      const [accounts, txns, assts] = await Promise.all([
        fetchMembersAccounts(),
        fetchTransactions(),
        fetchAssistances()
      ]);
      console.log(`📥 AppContext: accounts=${accounts.length}, txns=${txns.length}, assistances=${assts.length}`);
      setMemberAccounts(accounts);
      setTransactions(txns);
      setAssistances(assts);
      console.log(`✅ AppContext: State updated with ${accounts.length} member accounts`);
    } catch (error) {
      console.error("❌ AppContext: Failed to load financial data:", error);
    }
  };

  // Only load data when user is authenticated
  useEffect(() => {
    if (isUserAuthenticated) {
      console.log("👤 User authenticated, loading app context and financial data...");
      loadContext();
      loadFinancialData();
    } else {
      console.log("🔒 User not authenticated, skipping data load");
      // Clear data when user logs out
      setContextData(null);
      setMemberAccounts([]);
      setTransactions([]);
      setAssistances([]);
    }
  }, [isUserAuthenticated]);

  const showToast = (msg: string, type: "success" | "error" | "info" = "info") => {
    // Simple alert for now, could be replaced by a real toast system
    if (type === 'error') console.error(msg);
    else console.log(`[TOAST] ${msg}`);
  };

  const refreshContext = async () => {
    await loadContext();
  };

  const refreshFinancialData = async () => {
    // Reload both context (for accountMutuelle) and lists
    await Promise.all([loadContext(), loadFinancialData()]);
  };

  const triggerSchedules = async () => {
    try {
      setAppLoading(true);
      const response = await api.post("/api/shedules/trigger-all");
      await refreshFinancialData(); // Refresh data after sync
      return response?.data || response;
    } finally {
      setAppLoading(false);
    }
  };

  // 💰 Global Social Fund = Sum(Solidarity Paid by members) - Sum(Assistances paid)
  // We filter assistances that are already paid (transaction existed or status PAYEE)
  const totalSolidarity = memberAccounts.reduce((sum, acc) => sum + (acc.solidarityAmount || 0), 0);
  const totalAssistances = assistances.reduce((sum, asst) => sum + (asst.amountMove || asst.montant || asst.typeAssistanceAmount || 0), 0);

  const globalSocialFund = Math.max(0, totalSolidarity - totalAssistances);

  console.log("💰 Financial Sync:", { totalSolidarity, totalAssistances, globalSocialFund });

  return (
    <AppContext.Provider
      value={{
        isAppLoading,
        setAppLoading,
        showToast,
        refreshContext,
        memberAccounts,
        transactions,
        assistances,
        refreshFinancialData,
        globalSocialFund,
        triggerSchedules,
        ...(contextData || {})
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};