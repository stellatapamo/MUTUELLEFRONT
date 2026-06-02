import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchMembers,
  fetchAllMembers,
  fetchMemberById,
  fetchMemberFullData,
  addInscriptionPayment,
  createFullMember,
  fetchMemberByUserId,
  updateMemberBasicInfo,
  updateMemberPassword,
  updateMemberEmail,
  updateMemberPin
} from "../services/member.service";
import { Member, MembersApiResponse } from "../types/member.types";
import { responseAccountMember } from "../types";

// Hook pour récupérer UNE page de membres (retourne MembersApiResponse avec pagination)
export function useMembers(params?: { page?: number; size?: number; statut?: string }) {
  return useQuery<MembersApiResponse>({
    queryKey: ["members", params],
    queryFn: async () => {
      const response = await fetchMembers(params);
      console.log("🔍 Réponse API membres:", response);
      return response;
    },
  });
}

// Hook pour récupérer TOUS les membres (toutes pages - retourne Member[])
export function useAllMembers(enabled: boolean = true) {
  return useQuery<Member[]>({
    queryKey: ["all-members"],
    queryFn: () => fetchAllMembers(),
    enabled,
    staleTime: 5 * 60 * 1000, // Cache pendant 5 minutes
  });
}

export function useMemberDetail(id: string) {
  return useQuery<Member>({
    queryKey: ["member", id],
    queryFn: () => fetchMemberById(id),
    enabled: !!id,
  });
}
export function useMemberDetailByUser(id: string, role?: string) {
  return useQuery<Member>({
    queryKey: ["member", id],
    queryFn: () => fetchMemberByUserId(id),
    enabled: !!id && role !== 'ADMIN' && role !== 'SUPER_ADMIN',
    retry: false, // Ne pas réessayer si ça échoue (ex: admin qui n'a pas de compte membre)
    refetchOnMount: 'always',
  });
}

export function useMemberFinance(id: string) {
  return useQuery<responseAccountMember>({
    queryKey: ["member-full", id],
    queryFn: () => fetchMemberFullData(id),
    enabled: !!id,
    refetchOnMount: 'always',
  });
}


export function useCreateFullMember() {
  const queryClient = useQueryClient();
  console.log("*************** UTILISATION DU HOOK DE CREATION DE MEMEBRE ***********")
  return useMutation({
    mutationFn: (payload: any) => createFullMember(payload, ""), // Passing empty string as placeholder if still needed by service signature or refactoring service further
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
}

export function useAddInscriptionPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      memberId,
      sessionId,
      amount,
    }: {
      memberId: number;
      sessionId: number;
      amount: number;
    }) => addInscriptionPayment(memberId, sessionId, amount, ""),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["all-members"] });
      // Invalider les données financières du membre pour mettre à jour l'aperçu
      queryClient.invalidateQueries({ queryKey: ["member-full", variables.memberId.toString()] });
      queryClient.invalidateQueries({ queryKey: ["member", variables.memberId.toString()] });
      // Refetch immédiat pour une mise à jour instantanée
      queryClient.refetchQueries({ queryKey: ["member-full", variables.memberId.toString()] });
      queryClient.refetchQueries({ queryKey: ["all-members"] });
    }
  });
}

// --- UPDATE HOOKS ---

export function useUpdateMemberBasicInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { firstname: string; lastname: string; phone: string; id?: number | string }) =>
      updateMemberBasicInfo(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["member"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
    },
  });
}

export function useUpdateMemberPassword() {
  return useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string; confirmNewPassword: string }) =>
      updateMemberPassword(data),
  });
}

export function useUpdateMemberEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { newEmail: string; password: string }) =>
      updateMemberEmail(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["member"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
    },
  });
}

export function useUpdateMemberPin() {
  return useMutation({
    mutationFn: (data: { oldPin: string; newPin: string }) =>
      updateMemberPin(data),
  });
}