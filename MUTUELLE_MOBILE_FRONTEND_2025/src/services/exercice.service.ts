import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Exercise } from "../types/exercise.types";

/**
 * Fetch all exercices
 */
export const fetchExercices = async (): Promise<Exercise[]> => {
  const response = await api.get(API_ENDPOINTS.exercices) as any;
  const data = response.data || response;
  if (Array.isArray(data)) return data;
  if (data?.results && Array.isArray(data.results)) return data.results;
  return [];
};

/**
 * Fetch a specific exercice by ID
 */
export const fetchExerciceById = async (id: string): Promise<Exercise> => {
  return api.get(API_ENDPOINTS.exerciceById(id));
};

/**
 * Fetch the current active exercice
 */
export const fetchCurrentExercise = async (): Promise<Exercise | null> => {
  const exercices = await fetchExercices();
  const current = exercices.find(
    (ex) => ex.status === "IN_PROGRESS" || ex.statut === "EN_COURS" || ex.is_en_cours === true
  );
  return current || null;
};

/**
 * Create a new exercice (Admin only)
 */
export const createExercice = async (exerciceData: {
  name: string;
}): Promise<Exercise> => {
  return api.post(API_ENDPOINTS.exercices, exerciceData);
};

/**
 * Update an existing exercice (Admin only)
 */
export const updateExercice = async (
  id: string,
  updates: Partial<Exercise>
): Promise<Exercise> => {
  return api.put(API_ENDPOINTS.exerciceById(id), updates);
};

/**
 * Update exercice status only — ouvrir (IN_PROGRESS) ou fermer (CLOSED)
 * Envoie un payload minimal pour ne pas écraser d'autres champs
 */
export const updateExerciceStatus = async (
  id: string,
  newStatus: "IN_PROGRESS" | "CLOSED"
): Promise<Exercise> => {
  return api.put(API_ENDPOINTS.exerciceById(id), {
    status: newStatus,
  });
};

/**
 * Delete an exercice (Admin only)
 */
export const deleteExercice = async (id: string): Promise<void> => {
  return api.delete(API_ENDPOINTS.exerciceById(id));
};