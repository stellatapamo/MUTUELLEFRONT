import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Session } from "../types/session.types";

/**
 * Fetch all sessions
 */
export const fetchSessions = async (): Promise<Session[]> => {
  const response = await api.get(API_ENDPOINTS.sessions) as any;
  const data = response.data || response;
  if (Array.isArray(data)) return data;
  if (data?.results && Array.isArray(data.results)) return data.results;
  return [];
};

/**
 * Fetch a specific session by ID
 */
export const fetchSessionById = async (id: string): Promise<Session> => {
  return api.get(API_ENDPOINTS.sessionById(id));
};

/**
 * Create a new session (Admin only)
 */
export const createSession = async (sessionData: {
  name: string;
  agapeAmountPerMember: number;
  exerciceId: number;
}): Promise<Session> => {
  return api.post(API_ENDPOINTS.sessions, sessionData);
};

/**
 * Update an existing session (Admin only)
 */
export const updateSession = async (
  id: string,
  updates: Partial<Session>
): Promise<Session> => {
  return api.put(API_ENDPOINTS.sessionById(id), updates);
};

/**
 * Update session status only — ouvrir (IN_PROGRESS) ou fermer (CLOSED)
 * Envoie un payload minimal pour éviter d'écraser d'autres champs
 */
export const updateSessionStatus = async (
  id: string,
  newStatus: "IN_PROGRESS" | "CLOSED"
): Promise<Session> => {
  const inProgress = newStatus === "IN_PROGRESS";
  return api.put(API_ENDPOINTS.sessionById(id), {
    status: newStatus,
    inProgress,
  });
};

/**
 * Delete a session (Admin only)
 */
export const deleteSession = async (id: string): Promise<void> => {
  return api.delete(API_ENDPOINTS.sessionById(id));
};