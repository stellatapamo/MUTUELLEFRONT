import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { API_BASE_URL } from "../constants/api";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import { logout } from "../services/auth.service";

import type { ApiResponse } from "../types";
import { showToast } from "../utils/toast";
import { emitLogout } from "../events/events";
import { sanitizeBackendMessage, getFriendlyMessageByStatus } from "../utils/errorHandler";

// ──────────────────────────────────────────────
// Instance unique
// ──────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

// ──────────────────────────────────────────────
// Headers par défaut
// ──────────────────────────────────────────────
api.defaults.headers.common["Accept"] = "application/json";
api.defaults.headers.post["Content-Type"] = "application/json";
api.defaults.headers.put["Content-Type"] = "application/json";
api.defaults.headers.patch["Content-Type"] = "application/json";

// ──────────────────────────────────────────────
// Interceptor REQUEST
// ──────────────────────────────────────────────
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.accessToken);
      if (token) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }
      return config;
    } catch (err) {
      console.warn("Erreur lors de la lecture du token", err);
      return Promise.reject(err);
    }
  },
  (error) => Promise.reject(error)
);

// ──────────────────────────────────────────────
// Interceptor RESPONSE
// ──────────────────────────────────────────────
api.interceptors.response.use(
  // ─── Réponse HTTP réussie ───
  (response: AxiosResponse<any>) => {
    const apiData = response.data as any;

    // Pas de body ou structure invalide → retourner la réponse telle quelle
    if (!apiData || typeof apiData !== "object") {
      return response;
    }

    // ✅ FIX: success === true → retourner directement apiData (le service lira apiData.data, etc.)
    if (apiData.success === true) {
      return apiData;
    }

    // ✅ FIX: success === false → toast UNE SEULE FOIS + reject propre
    if (apiData.success === false) {
      const message =
        apiData.message ||
        (Array.isArray(apiData.errors) && apiData.errors.length > 0
          ? apiData.errors[0]
          : null) ||
        apiData.error ||
        "Opération refusée par le serveur";

      showToast({
        type: "error",
        text1: "Erreur",
        visibilityTime: 3000,
        text2: message,
      });

      return Promise.reject({
        status: response.status,
        userFriendlyMessage: message,
        originalError: message,
        data: apiData,
        isBusinessError: true,
        businessCode: apiData.code,
        businessErrors: apiData.errors ?? [],
      });
    }

    // Aucun flag success → retourner la réponse brute (certains backends n'utilisent pas ce flag)
    return response;
  },

  // ─── Erreurs HTTP réelles (401, 403, 500, timeout, réseau…) ───
  async (err: AxiosError<ApiResponse<any>>) => {
    const status = err.response?.status;
    const apiData = err.response?.data as any;

    // 🔍 Logging concis au lieu du dump JSON complet
    // Ne pas logger les erreurs 400 "Exercice/Session non trouvé" (erreurs normales lors du refetch)
    if (status !== 400 || !apiData?.message?.includes("non trouvé")) {
      console.log(`❌ API Error [${status || "Network"}]: ${err.message}`);
      if (err.response) {
        console.log(
          `   Server Message: ${apiData?.message || JSON.stringify(apiData)}`
        );
      }
    }

    // 401 → session expirée, logout
    if (status === 401) {
      showToast({
        type: "error",
        text1: "Session expirée",
        text2: "Veuillez vous reconnecter",
      });
      await logout();
      emitLogout();
      return Promise.reject({
        status,
        userFriendlyMessage: "Session expirée",
        originalError: err.message,
        data: apiData,
      });
    }

    // Construire le message d'erreur lisible (sanitisé pour l'utilisateur)
    let rawMessage = "Une erreur est survenue";

    if (apiData && typeof apiData === "object") {
      rawMessage =
        apiData.message ||
        (apiData.errors?.[0]) ||
        apiData.error ||
        rawMessage;
    } else if (err.message) {
      rawMessage = err.message.includes("timeout")
        ? "Délai d'attente dépassé"
        : err.message;
    }

    // 🔒 Journalisation technique complète (TOUJOURS en console, jamais affichée à l'user)
    if (status && status >= 500) {
      console.warn(`[🔴 SERVER ERROR ${status}] Message brut du serveur:`, rawMessage);
    }

    // ✅ UN SEUL toast selon le type d'erreur, avec message sanitisé
    if (!err.response) {
      // Erreur réseau pure (pas de réponse du serveur)
      showToast({
        type: "error",
        text1: "Problème de connexion",
        text2: "Vérifiez votre connexion internet et réessayez.",
      });
    } else if (status && status >= 500) {
      // 🔴 5xx : JAMAIS le message brut — toujours générique
      showToast({
        type: "error",
        text1: "Erreur côté serveur",
        text2: "Une erreur est survenue sur le serveur. Veuillez réessayer plus tard.",
      });
    } else {
      // 4xx : message sanitisé (filtrage des termes techniques)
      const userMessage = sanitizeBackendMessage(rawMessage, status);
      showToast({
        type: "error",
        text1: status === 403 ? "Accès refusé" : status === 404 ? "Introuvable" : "Opération refusée",
        text2: userMessage,
      });
    }

    // ✅ Rejet avec message sanitisé (pour que les écrans puissent lire e.userFriendlyMessage)
    const userFriendlyMessage = !err.response
      ? "Vérifiez votre connexion internet et réessayez."
      : status && status >= 500
        ? "Une erreur est survenue sur le serveur. Veuillez réessayer plus tard."
        : sanitizeBackendMessage(rawMessage, status);

    return Promise.reject({
      status,
      userFriendlyMessage,
      originalError: err.message,
      rawServerMessage: rawMessage, // conservé pour les logs internes
      data: apiData,
    });
  }
);

export default api;