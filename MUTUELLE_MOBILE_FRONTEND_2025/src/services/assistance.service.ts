import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Assistance } from "../types/assistance.types";

export const fetchAssistances = async (
  params?: Record<string, any>
): Promise<Assistance[]> => {
  const response = await api.get(API_ENDPOINTS.assistances, { params }) as any;

  // Handle various response formats
  const data = response.data || response;

  if (Array.isArray(data)) {
    return data;
  }
  if (data?.results && Array.isArray(data.results)) {
    return data.results;
  }

  return [];
};

export const createAssistance = async (
  payload: any,
): Promise<Assistance> => {
  return api.post(API_ENDPOINTS.assistances, payload);
};

export const updateAssistance = async (
  id: string,
  payload: Partial<Assistance>,
): Promise<Assistance> => {
  return api.patch(`${API_ENDPOINTS.assistances}/${id}`, payload);
};

export const fetchAssistanceTypes = async (): Promise<any[]> => {
  const response = await api.get(API_ENDPOINTS.assistanceTypes) as any;

  // Handle various response formats
  const data = response.data || response;

  if (Array.isArray(data)) {
    return data;
  }
  if (data?.results && Array.isArray(data.results)) {
    return data.results;
  }

  return [];
};

/**
 * Create a new assistance type (Admin only)
 */
export const createAssistanceType = async (
  payload: {
    name: string;
    amount: number;
    description?: string;
    active?: boolean;
  },
): Promise<any> => {
  return api.post(API_ENDPOINTS.assistanceTypes, payload);
};

/**
 * Update an assistance type (Admin only)
 */
export const updateAssistanceType = async (
  id: string,
  updates: {
    nom?: string;
    montant?: number;
    description?: string;
    actif?: boolean;
  },
): Promise<any> => {
  return api.put(API_ENDPOINTS.assistanceTypeById(id), updates);
};