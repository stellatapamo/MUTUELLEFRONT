import { useQuery } from "@tanstack/react-query";
import { fetchTransactions, fetchTransactionById } from "../services/transaction.service";
import { Transaction } from "../types/transaction.types";

/**
 * Hook to fetch all transactions with optional filters
 */
export function useTransactions(params?: Record<string, any>) {
    return useQuery<Transaction[]>({
        queryKey: ["transactions", params],
        queryFn: () => fetchTransactions(params),
    });
}

/**
 * Hook to fetch a specific transaction by ID
 */
export function useTransaction(id: string) {
    return useQuery<Transaction>({
        queryKey: ["transaction", id],
        queryFn: () => fetchTransactionById(id),
        enabled: !!id,
    });
}
