import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppContext } from "../context/AppContext";

/**
 * Custom hook to handle global data refreshing across the application.
 * It triggers both general AppContext refresh (for financial totals) 
 * and invalidates all React Query queries to force a refetch of lists.
 */
export const useGlobalRefresh = () => {
    const [refreshing, setRefreshing] = useState(false);
    const queryClient = useQueryClient();
    const { refreshFinancialData } = useAppContext();

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        console.log("🔄 Global Refresh started...");
        try {
            // 1. Refresh Context Data (Direct API calls for accountMutuelle, etc.)
            await refreshFinancialData();

            // 2. Invalidate all React Query caches to trigger refetch of all lists (members, loans, etc.)
            await queryClient.invalidateQueries();

            console.log("✅ Global Refresh completed successfully");
        } catch (error) {
            console.error("❌ Global Refresh failed:", error);
        } finally {
            setRefreshing(false);
        }
    }, [refreshFinancialData, queryClient]);

    return {
        refreshing,
        handleRefresh
    };
};
