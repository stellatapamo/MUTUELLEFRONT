import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchConfigCurrent,
  updateMutuelleConfig,
  updateCurrentMutuelleConfig,
  createNewExercise
} from "../services/config.service";
import { MutuelleConfig } from "../types/config.types";

// 📖 Query pour récupérer la config actuelle
export function useMutuelleConfig() {
  return useQuery<MutuelleConfig>({
    queryKey: ["mutuelle-config"],
    queryFn: () => fetchConfigCurrent(),
    staleTime: 15 * 60 * 1000, // 15 min
  });
}

// ✏️ CORRECTION : Mutation avec objet en paramètre
export function useUpdateMutuelleConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    // ✅ Un seul paramètre : un objet contenant tout
    mutationFn: ({
      configUpdates,
      idconf
    }: {
      configUpdates: Partial<MutuelleConfig>;
      idconf: string;
    }) => updateMutuelleConfig(configUpdates, idconf),
    onSuccess: (data) => {
      // Mettre à jour le cache avec les nouvelles données
      queryClient.setQueryData(["mutuelle-config"], data);
      // Ou forcer un refetch
      queryClient.invalidateQueries({ queryKey: ["mutuelle-config"] });
    },
    onError: (error) => {
      console.error("Erreur mise à jour config:", error);
    },
  });
}

// 🆕 Mutation pour mise à jour partielle (PATCH /api/config/current/update)
export function useUpdateMutuelleConfigCurrent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (configUpdates: Partial<MutuelleConfig>) => updateCurrentMutuelleConfig(configUpdates),
    onSuccess: (data) => {
      queryClient.setQueryData(["mutuelle-config"], data);
      queryClient.invalidateQueries({ queryKey: ["mutuelle-config"] });
      // On peut aussi invalider le dashboard si nécessaire
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (error) => {
      console.error("Erreur mise à jour config (PATCH):", error);
    },
  });
}

// 🆕 Mutation pour créer un nouvel exercice
// ✅ CORRECTION : Mutation avec les bons champs
export function useCreateNewExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exerciseData: {
      nom: string;
      date_debut: string;
      date_fin?: string;
      description?: string;
      statut?: string;
    }) => createNewExercise(exerciseData),
    onSuccess: () => {
      // Invalider le cache pour recharger les données
      queryClient.invalidateQueries({ queryKey: ["mutuelle-config"] });
      queryClient.invalidateQueries({ queryKey: ["exercices"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }); // ✅ Refresh le dashboard
      queryClient.invalidateQueries({ queryKey: ["app-context"] }); // ✅ Refresh le context global
    },
    onError: (error) => {
      console.error("Erreur création exercice:", error);
    },
  });
}