// useCachedMembers.ts - Hook pour accéder aux membres
import { useQuery } from "@tanstack/react-query";
import { fetchAllMembers } from "../services/member.service";
import { Member } from "../types/member.types";

/**
 * Hook pour accéder à la liste des membres
 * Récupère tous les membres directement depuis l'API
 */
export const useCachedMembers = () => {
  return useQuery<Member[]>({
    queryKey: ["cached-members"],
    queryFn: () => fetchAllMembers(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (anciennement cacheTime)
  });
};