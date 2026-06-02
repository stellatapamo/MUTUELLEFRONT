import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAssistances, createAssistance, updateAssistance, fetchAssistanceTypes, createAssistanceType } from "../services/assistance.service";
import { Assistance } from "../types/assistance.types";

export function useAssistances(params?: Record<string, any>) {
  return useQuery<Assistance[]>({
    queryKey: ["assistances", params],
    queryFn: () => fetchAssistances(params),
  });
}

export function useCreateAssistance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createAssistance(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assistances"] });
    },
  });
}

export function useUpdateAssistance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Assistance> }) =>
      updateAssistance(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assistances"] });
    },
  });
}

export function useAssistanceTypes() {
  return useQuery<any[]>({
    queryKey: ["assistance-types"],
    queryFn: () => fetchAssistanceTypes(),
    staleTime: 20 * 60 * 1000,
  });
}

export function useCreateAssistanceType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; amount: number; description?: string; active?: boolean }) =>
      createAssistanceType(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assistance-types"] });
    },
  });
}