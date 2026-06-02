import { useQuery } from "@tanstack/react-query";
import { fetchAppContext } from "../services/context.service";
import { AppContext } from "../types/context.types";

/**
 * Hook to fetch the current application context
 * Returns current exercise, session, config, and user info
 */
export function useAppContext() {
    return useQuery<AppContext>({
        queryKey: ["app-context"],
        queryFn: () => fetchAppContext(),
        // Refresh context every 5 minutes
        staleTime: 5 * 60 * 1000,
    });
}
