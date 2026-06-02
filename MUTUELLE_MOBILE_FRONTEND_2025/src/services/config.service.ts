import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { MutuelleConfig } from "../types/config.types";

export const fetchConfigCurrent = async (): Promise<MutuelleConfig> => {
  const response: any = await api.get(API_ENDPOINTS.configCurrent);
  return response?.data || response;
};

// ✅ CORRECTION : Utilisation de l'endpoint configUpdate et méthode POST
export const updateMutuelleConfig = async (
  configUpdates: Partial<MutuelleConfig>,
  idconf: string
): Promise<MutuelleConfig> => {
  // Le backend semble s'attendre à une requête POST sur /api/config/update/{id}
  const response: any = await api.post(`${API_ENDPOINTS.configUpdate}/${idconf}`, configUpdates);
  return response?.data || response;
};

// ✅ NOUVEAU : Mise à jour partielle du profil current
export const updateCurrentMutuelleConfig = async (
  configUpdates: Partial<MutuelleConfig>
): Promise<MutuelleConfig> => {
  const response: any = await api.patch(API_ENDPOINTS.configUpdateCurrent, configUpdates);
  return response?.data || response;
};

// 🆕 FONCTION : Créer un nouvel exercice (nouvelle session)
// ✅ CORRECTION : Bons champs selon ta doc API
export const createNewExercise = async (
  exerciseData: {
    nom: string;                    // ✅ Requis selon la doc
    date_debut: string;            // ✅ Requis selon la doc  
    date_fin?: string;       // ✅ Requis selon la doc
    description?: string;          // ✅ Optionnel
    statut?: string;
  },

): Promise<any> => {
  return api.post(API_ENDPOINTS.exercices, exerciseData,);
};