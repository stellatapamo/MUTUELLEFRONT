import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSolidarityPayments, createSolidarityPayment, fetchSocialFundCurrent, fetchAllSolidarityPayments } from "../services/solidarity.service";
import { SolidarityPayment, SocialFund } from "../types/solidarity.types";
import { Session } from "../types/session.types";

export function useSolidarityPayments(params?: Record<string, any>) {
  return useQuery<SolidarityPayment[]>({
    queryKey: ["solidarity-payments", params],
    queryFn: () => fetchSolidarityPayments(params),
  });
}

/**
 * Fetch ALL solidarity payments (not just for a specific member)
 */
export function useAllSolidarityPayments() {
  return useQuery<SolidarityPayment[]>({
    queryKey: ["all-solidarity-payments"],
    queryFn: () => fetchAllSolidarityPayments(),
    staleTime: 30 * 1000, // 30 secondes - court pour voir les paiements en temps réel
  });
}

export function useCreateSolidarityPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createSolidarityPayment(payload),
    onSuccess: () => {
      // Invalider les caches pour forcer la récupération des nouvelles données
      queryClient.invalidateQueries({ queryKey: ["solidarity-payments"] });
      queryClient.invalidateQueries({ queryKey: ["all-solidarity-payments"] }); // 🎯 Les paiements augmentent ici
      queryClient.invalidateQueries({ queryKey: ["social-fund-current"] }); // 🎯 Le fonds social augmente ici !
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
      
      // Refetch immédiat pour une mise à jour instantanée
      queryClient.refetchQueries({ queryKey: ["all-solidarity-payments"] });
      queryClient.refetchQueries({ queryKey: ["social-fund-current"] });
    },
  });
}

export function useSocialFundCurrent(currentSession?: Session, allPayments?: any[]) {
  return useQuery<SocialFund>({
    queryKey: ["social-fund-current", currentSession?.id, allPayments?.length],
    queryFn: () => fetchSocialFundCurrent(currentSession, allPayments),
    staleTime: 1 * 60 * 1000, // 1 minute (plus court pour que les paiements apparaissent vite)
    enabled: !!currentSession, // Ne pas faire la requête si pas de session
  });
}