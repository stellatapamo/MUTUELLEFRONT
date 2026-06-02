import { useQuery } from "@tanstack/react-query";
import { fetchAdminDashboard } from "../services/dashboard.service";
import { DashboardData } from "../types/dashboard.types";

export function useAdminDashboard(enabled: boolean = true) {
  return useQuery<DashboardData>({
    queryKey: ["admin-dashboard"],
    queryFn: fetchAdminDashboard,
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}