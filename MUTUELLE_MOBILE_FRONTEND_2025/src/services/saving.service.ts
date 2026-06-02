import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { SavingTransaction } from "../types/saving.types";

export const fetchSavings = async (params?: Record<string, any>): Promise<SavingTransaction[]> => {
  // Use the transactions endpoint with EPARGNE type filter
  const response = await api.get(API_ENDPOINTS.transactions, {
    params: { ...params, type: 'EPARGNE' }
  }) as any;

  // Normalization handled in screen, but ensure we return the array
  if (response?.data && Array.isArray(response.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
};

export const createSaving = async (payload: {
  membre: string | number;
  session: string | number;
  montant: number;
  type_transaction: string;
  notes?: string;
}): Promise<SavingTransaction> => {
  // Swagger indicates parameters are in query for POST /api/epargne
  // memberId: integer($int64)
  // sessionId: integer($int64)
  // Swagger indicates parameters are in query for POST /api/epargne
  // memberId: integer($int64)
  // sessionId: integer($int64)
  // amount: number
  // transactionDirection: string (CREDIT | DEBIT)

  const body = {
    memberId: Number(payload.membre),
    membreId: Number(payload.membre),
    sessionId: Number(payload.session),
    amount: Number(payload.montant),
    montant: Number(payload.montant),
    transactionDirection: payload.type_transaction === 'DEPOT' ? 'CREDIT' : 'DEBIT'
  };

  console.log("📤 Sending Saving Payload:", body);
  return api.post(API_ENDPOINTS.savings, body);
};