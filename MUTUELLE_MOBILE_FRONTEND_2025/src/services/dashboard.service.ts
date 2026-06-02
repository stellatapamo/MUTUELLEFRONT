// dashboard.service.ts - Version avec gestion pagination
import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { DashboardData } from "../types/dashboard.types";
import { Member } from "../types/member.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";

// ✅ Variable pour stocker la liste des membres en cache
let cachedMembersList: Member[] = [];

// ✅ Fonction pour obtenir la liste des membres en cache
export const getCachedMembers = (): Member[] => cachedMembersList;

/**
 * Récupère TOUS les membres (toutes pages)
 */
const fetchAllMembers = async (): Promise<Member[]> => {
  const allMembers: Member[] = [];

  try {
    // Récupérer la première page
    const firstPageResponse = await api.get(API_ENDPOINTS.membersList) as any;

    console.log("📡 PREMIERE PAGE:", firstPageResponse);

    if (!firstPageResponse.success) {
      console.warn('⚠️ Échec récupération première page');
      return [];
    }

    // Ajouter la première page
    allMembers.push(...firstPageResponse.data);
    const totalPages = firstPageResponse.totalPages;

    console.log(`📄 Page 1/${totalPages} récupérée (${firstPageResponse.data.length} membres)`);

    // Récupérer les pages suivantes si nécessaire
    if (totalPages > 1) {
      const pagePromises = [];

      for (let page = 1; page < totalPages; page++) {
        pagePromises.push(
          api.get(API_ENDPOINTS.membersList)
        );
      }

      const results = await Promise.all(pagePromises) as [any];

      results.forEach((res, index) => {
        if (res.success && res.data) {
          allMembers.push(...res.data);
          console.log(`📄 Page ${index + 2}/${totalPages} récupérée (${res.data.length} membres)`);
        }
      });
    }

    console.log(`✅ TOTAL CHARGÉ: ${allMembers.length} membres`);
    return allMembers;

  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer la liste des membres");
    return [];
  }
};

export const fetchAdminDashboard = async (): Promise<DashboardData> => {
  try {
    // Récupérer le context
    const contextResponse = await api.get(API_ENDPOINTS.context);
    const context = contextResponse.data || contextResponse;

    // ✅ STRATÉGIE HYBRIDE: totalElements + chargement complet en arrière-plan
    let membersCount = 0;

    try {
      // 1️⃣ D'abord: récupérer juste la première page pour avoir totalElements (RAPIDE)
      const quickResponse = await api.get(API_ENDPOINTS.membersList) as any;

      if (quickResponse.success) {
        // ✅ NOMBRE TOTAL immédiatement disponible
        membersCount = quickResponse.totalElements;
        console.log(`✅ ${membersCount} membres au total (${quickResponse.totalPages} pages)`);

        // 2️⃣ Ensuite: charger TOUTES les pages pour le cache (en arrière-plan si >1 page)
        if (quickResponse.totalPages === 1) {
          // Une seule page: déjà tout chargé
          cachedMembersList = quickResponse.data;
        } else {
          // Plusieurs pages: charger tout
          const allMembers = await fetchAllMembers();
          cachedMembersList = allMembers;
          console.log(`✅ Cache complet: ${allMembers.length} membres`);
        }
      }
    } catch (e) {
      console.warn('⚠️ Erreur récupération membres:', e);
    }

    // Compte mutuelle
    let mutuelleAccount = null;
    try {
      const accountResponse = await api.get(API_ENDPOINTS.mutuelleAccount);
      mutuelleAccount = accountResponse.data || accountResponse;
    } catch (e) {
      console.warn('⚠️ Erreur mutuelleAccount');
    }

    const dashboardData: DashboardData = {
      tresor: {
        nombre_membres: membersCount,
        cumul_total_epargnes: mutuelleAccount?.savingAmount || 0,
      },
      fonds_social: {
        montant_total: mutuelleAccount?.solidarityAmount || 0,
      },
      emprunts_en_cours: {
        nombre: 0, // Could be calculated but let's prioritize montant
        montant_total: mutuelleAccount?.borrowAmount || 0,
      },
      session_courante: context?.currentSession,
      exercice_courant: context?.currentExercice,
      configuration: context?.config,
      types_assistance: context?.typeAssistance || [],
      alertes: membersCount === 0 ? [
        {
          message: "⚠️ Aucun membre trouvé",
          priorite: "MOYENNE",
          type: "INFO"
        }
      ] : [],
    };

    return dashboardData;
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de charger le tableau de bord");
    return {
      tresor: { nombre_membres: 0, cumul_total_epargnes: 0 },
      fonds_social: { montant_total: 0 },
      emprunts_en_cours: { nombre: 0 },
      alertes: [
        {
          message: "Impossible de charger les données. Vérifiez votre connexion.",
          priorite: "HAUTE",
          type: "ERROR"
        }
      ],
    };
  }
};