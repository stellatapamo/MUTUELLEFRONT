import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchRenflouements, fetchRenflouementStats, createRenflouementPayment } from "../services/renflouement.service";
import { RenflouementData } from "../types/renflouement.types";
import { showToast } from "../utils/toast";
import { fetchTransactions, fetchTransactionsPaginate } from "../services/transaction.service";
import { Transaction, TransactionPage } from "../types";

export function useRenflouements(params?: Record<string, any>) {
  return useQuery<RenflouementData>({
    queryKey: ["renflouements", params],
    queryFn: () => fetchRenflouements(),
  });
}

export function useRenflouementTrans(params?: {
  direction?: 'CREDIT' | 'DEBIT', size?: number, page?: number
}) {
  return useQuery<TransactionPage>({
    queryKey: ["renflouement-trans", params],
    queryFn: () => fetchTransactionsPaginate({ ...params, type: 'RENFOULEMENT' }),
  });
}

export function useCreateRenflouementPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { memberId: number; amount: number }) =>
      createRenflouementPayment(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["renflouements"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
      queryClient.invalidateQueries({ queryKey: ["renflouement-trans"] });
    },
  });
}