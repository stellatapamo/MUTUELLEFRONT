import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSavings, createSaving } from "../services/saving.service";
import { SavingTransaction } from "../types/saving.types";

export function useSavings(params?: Record<string, any>) {
  return useQuery<SavingTransaction[]>({
    queryKey: ["savings", params],
    queryFn: () => fetchSavings(params),
    select: (data) => {
      // Normalization: Map API response to UI expected format
      return data.map((t: any) => ({
        ...t,
        id: t.id,
        // Map Amount
        montant: t.amount ?? t.montant ?? 0,
        // Map Date
        date_transaction: t.createdAt ?? t.date_transaction ?? new Date().toISOString(),
        // Map Member ID
        membre: t.accountMemberId ?? t.memberId ?? t.membre,
        // Map Transaction Type
        type_transaction: t.transactionDirection === 'CREDIT' ? 'DEPOT' :
          t.transactionDirection === 'DEBIT' ? 'RETRAIT_PRET' :
            t.type_transaction ?? 'DEPOT',
        // Map Transaction Display Type or derive it
        type_transaction_display: t.transactionType ?? t.type_transaction_display ?? (t.transactionDirection === 'CREDIT' ? 'Dépôt' : 'Retrait'),
        // Map Session
        session: t.sessionId ?? t.session,
        // Map Member Info if flattened
        membre_info: t.memberFullName ? {
          id: t.accountMemberId ?? t.memberId,
          firstname: t.memberFullName.split(' ')[0],
          lastname: t.memberFullName.split(' ').slice(1).join(' ')
        } : t.membre_info
      }));
    }
  });
}

export function useCreateSaving() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createSaving(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings"] });
      // Invalidate members to update the "total_epargne" shown in the list
      queryClient.invalidateQueries({ queryKey: ["all-members"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}