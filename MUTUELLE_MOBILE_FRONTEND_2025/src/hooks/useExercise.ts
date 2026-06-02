import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchExercices,
  fetchExerciceById,
  fetchCurrentExercise,
  createExercice,
  updateExercice,
  deleteExercice
} from "../services/exercice.service";
import { Exercise } from "../types/exercise.types";
import { useAppContext } from "./useContext";

/**
 * Hook to fetch all exercices
 */
export function useExercices() {
  return useQuery<Exercise[]>({
    queryKey: ["exercices"],
    queryFn: () => fetchExercices(),
  });
}

/**
 * Hook to fetch a specific exercice by ID
 */
export function useExercice(id: string) {
  return useQuery<Exercise>({
    queryKey: ["exercice", id],
    queryFn: () => fetchExerciceById(id),
    enabled: !!id,
  });
}

/**
 * Hook to fetch the current active exercice
 * ✅ Robust: Checks context first, then fallbacks to service detection
 */
export function useCurrentExercise() {
  const { data: appContext, isLoading: contextLoading, refetch: refetchContext } = useAppContext();

  const { data: exercice, isLoading: exerciceLoading } = useQuery<Exercise | null>({
    queryKey: ["exercice-current"],
    queryFn: () => fetchCurrentExercise(),
    enabled: !appContext?.currentExercice,
  });

  const refetch = async () => {
    await Promise.all([refetchContext()]);
  };

  return {
    data: appContext?.currentExercice || exercice || null,
    isLoading: contextLoading || (appContext?.currentExercice ? false : exerciceLoading),
    isError: false,
    refetch,
  };
}

/**
 * Hook to create a new exercice (Admin only)
 */
export function useCreateExercice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
    }) => createExercice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exercices"] });
      queryClient.invalidateQueries({ queryKey: ["exercice-current"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}

/**
 * Hook to update an exercice (Admin only)
 */
export function useUpdateExercice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Exercise> }) =>
      updateExercice(id, updates),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["exercices"] });
      queryClient.invalidateQueries({ queryKey: ["exercice", id] });
      queryClient.invalidateQueries({ queryKey: ["exercice-current"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}

/**
 * Hook to delete an exercice (Admin only)
 */
export function useDeleteExercice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteExercice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exercices"] });
      queryClient.invalidateQueries({ queryKey: ["exercice-current"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}