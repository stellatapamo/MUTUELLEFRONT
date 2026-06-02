import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Transaction, TransactionPage } from "../types";

/**
 * Fetch all transactions with optional filters
 * @param params - Optional query parameters for filtering (type, membre, session, etc.)
 */
export const fetchTransactions = async (
    params?: Record<string, any>
): Promise<Transaction[]> => {
    const response = await api.get(API_ENDPOINTS.transactions, { params }) as any;
    console.log("💰 [SERVICE] fetchTransactions RAW response:", JSON.stringify(response, null, 2));

    const data = response.data || response;

    if (Array.isArray(data)) {
        return data;
    }
    // Fix: Check for data.data which is common in this API
    if (data?.data && Array.isArray(data.data)) {
        return data.data;
    }
    if (data?.results && Array.isArray(data.results)) {
        return data.results;
    }
    return [];
};



/**
 * Fetch all transactions with optional filters
 * @param params - Optional query parameters for filtering (type, membre, session, etc.)
 */
export const fetchTransactionsPaginate = async (
    params?: Record<string, any>
): Promise<TransactionPage> => {
    const response = await api.get(API_ENDPOINTS.transactions, { params }) as any;

    return response;
};

/**
 * Fetch a specific transaction by ID
 * @param id - Transaction ID
 */
export const fetchTransactionById = async (
    id: string
): Promise<Transaction> => {
    return api.get(API_ENDPOINTS.transactionById(id));
};
