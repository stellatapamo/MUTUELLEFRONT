import { API_ENDPOINTS } from "../constants/api";
import { AppContext } from "../types/context.types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import api from "../api/axiosInstance";

/**
 * Fetch the current application context
 * Returns current exercise, session, config, and user info
 */
export const fetchAppContext = async (): Promise<AppContext> => {
    try {
        const response = await api.get(API_ENDPOINTS.context) as any;

        // Sauvegarder dans le cache local pour le mode hors-ligne ou fallback
        if (response && response.data) {
            await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.appContext, JSON.stringify(response.data));
            return response.data;
        }

        return response;
    } catch (error) {
        console.warn("⚠️ Erreur lors de la récupération du contexte, tentative de chargement depuis le cache...");

        try {
            const cachedContext = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.appContext);
            if (cachedContext) {
                console.log("✅ Contexte chargé depuis le cache local");
                return JSON.parse(cachedContext);
            }
        } catch (cacheError) {
            console.error("❌ Erreur lors de la lecture du cache du contexte:", cacheError);
        }

        throw error;
    }
};
