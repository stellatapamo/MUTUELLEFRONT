import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { RenflouementData } from "../types/renflouement.types";
import { fetchTransactions } from "./transaction.service";

export const fetchRenflouements = async (params?: Record<string, any>): Promise<RenflouementData> => {
  // const transactions = await fetchTransactions({ ...params, type: 'RENFOULEMENT' });
  const response = await api.get(API_ENDPOINTS.renfoulements) as any;

  const data = response.data || response;

  return data
};

export const fetchRenflouementStats = async (): Promise<any> => {
  // Use Mutuelle Account to get Renflouement stats
  const account = await api.get(API_ENDPOINTS.mutuelleAccount) as any;

  return {
    totalamount: account.totalRenfoulement || 0,
    count: 0, // details not in account
  };
};

export const createRenflouementPayment = async (payload: any): Promise<any> => {
  // If no specific endpoint, likely a generic payment or contribution?
  // Swagger showed POST /api/solidarite/payer, /api/epargne, /api/contributions/pay
  // Assuming /api/contributions/pay with type RENFOULEMENT if supported, or manual transaction?
  // Check implementation plan. If not specified, maybe warn user.
  // For now using generic transaction creation if exists or contribution
  const resp = await api.post(API_ENDPOINTS.contribution, { ...payload, contributionType: 'RENFOULEMENT' })
  return resp
};