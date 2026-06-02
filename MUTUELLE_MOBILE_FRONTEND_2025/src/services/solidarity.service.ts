import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { SolidarityPayment, SocialFund } from "../types/solidarity.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";

export const fetchSolidarityPayments = async (params?: Record<string, any>): Promise<SolidarityPayment[]> => {
  const memberId = params?.membre;

  if (!memberId) {
    return [];
  }

  const response = await api.get(API_ENDPOINTS.solidarityMemberHistory(memberId), { params }) as any;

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
 * Fetch all solidarity payments using the transactions API
 * Gets all transactions of type SOLIDARITE
 */
export const fetchAllSolidarityPayments = async (): Promise<SolidarityPayment[]> => {
  try {
    // Récupérer toutes les transactions
    const response = await api.get(API_ENDPOINTS.transactions, { params: { limit: 5000 } }) as any;

    // Gestion robuste de la réponse (Tableau direct ou Pagination DRF avec 'results')
    let data: any[] = [];

    if (Array.isArray(response)) {
      data = response;
    } else if (Array.isArray(response.data)) {
      data = response.data;
    } else if (response.data?.results && Array.isArray(response.data.results)) {
      data = response.data.results;
    } else if (response.results && Array.isArray(response.results)) {
      data = response.results;
    }

    console.log("📲 Total transactions reçues:", data.length);

    // Filtrer les transactions de type SOLIDARITE
    const solidarityTransactions = data.filter((transaction: any) =>
      transaction.transactionType === 'SOLIDARITE' || transaction.type === 'SOLIDARITE'
    );

    console.log("📊 Transactions SOLIDARITE récupérées:", solidarityTransactions.length);
    console.log("📋 Détail transactions:", solidarityTransactions.map((t: any) => ({
      id: t.id,
      sessionId: t.sessionId,
      amount: t.amount,
      type: t.transactionType
    })));

    // Mapper les transactions en SolidarityPayments
    return solidarityTransactions.map((transaction: any) => ({
      id: transaction.id?.toString() || '',
      membre: transaction.accountMemberId?.toString() || '',
      // ✅ CORRECTION : Ajout des champs requis par l'interface SolidarityPayment
      membre_info: {
        id: transaction.accountMemberId || '',
        firstname: transaction.memberFullName ? transaction.memberFullName.split(' ')[0] : 'Membre',
        lastname: transaction.memberFullName ? transaction.memberFullName.split(' ').slice(1).join(' ') : 'Inconnu',
        email: '',
        isActive: true,
        phone: ''
      },
      session: transaction.sessionId?.toString() || '',
      session_nom: transaction.sessionName || 'Session',
      montant: transaction.amount || transaction.montant || 0,
      date_paiement: transaction.createdAt || new Date().toISOString(),
      notes: transaction.description || '',
    }));
  } catch (error) {
    console.warn("⚠️ Erreur fetch all solidarity payments via transactions:", error);
    return [];
  }
};

export const createSolidarityPayment = async (payload: any): Promise<SolidarityPayment> => {
  const correctedPayload = {
    membreId: Number(payload.membre || payload.membreId),   // accepte les deux noms
    sessionId: Number(payload.session || payload.sessionId), // accepte "session" ou "sessionId"
    montant: Number(payload.montant),
    notes: payload.notes || ""
  };

  console.log("Payload CORRIGÉ pour /payer :", correctedPayload);

  return api.post(API_ENDPOINTS.solidarityPayer, correctedPayload);
};

/**
 * Fetch social fund - calcule le total COLLECTÉ (pas l'attendu)
 * @param currentSession - Current session
 *
 */
export const fetchSocialFundCurrent = async (currentSession?: any, _allPayments?: any[]): Promise<SocialFund> => {
  try {
    // ✅ CORRECTION : On récupère le solde réel du compte mutuelle depuis le backend
    const response = await api.get(API_ENDPOINTS.mutuelleAccount) as any;

    // Gestion de la réponse API (format standard { success: true, data: { ... } })
    const responseBody = response.data || response;
    const accountData = responseBody.data || responseBody;

    // Le montant total est le solde de solidarité du compte mutuelle
    const totalCollected = accountData?.solidarityAmount || 0;

    console.log("🎯 Fonds social (Backend):", { totalCollected, source: "API Mutuelle Account" });

    return {
      id: currentSession?.id ? currentSession.id.toString() : '0',
      exercice: 'current',
      exercice_nom: currentSession?.nom || 'Exercice Courant',
      montant_total: totalCollected, // 🎯 Total COLLECTÉ, pas attendu
      mouvements_recents: [],
      date_creation: currentSession?.createdAt || new Date().toISOString(),
      date_modification: currentSession?.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    handleApiErrorWithToast(error, "Impossible de récupérer le fonds social");
    // En cas d'erreur, retourner un fonds vide
    return {
      id: '0',
      exercice: 'current',
      exercice_nom: 'Exercice Courant',
      montant_total: 0,
      mouvements_recents: [],
      date_creation: new Date().toISOString(),
      date_modification: new Date().toISOString(),
    };
  }
};

/**
 * Fetch total solidarity amount paid by a member
 * @param memberId - Member ID
 */
export const fetchMemberSolidarityTotal = async (
  memberId: string,
): Promise<{ total: number }> => {
  return api.get(API_ENDPOINTS.solidarityMemberTotal(memberId));
};