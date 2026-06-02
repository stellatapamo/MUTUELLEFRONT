import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Member, MembersApiResponse } from "../types/member.types";
import * as FileSystem from 'expo-file-system';
import { formatPhoneForAPI } from "../utils/formatters";
import { handleApiErrorWithToast } from "../utils/errorHandler";

// ✅ Fonction pour récupérer UNE page de membres
export const fetchMembers = async (
  params?: { page?: number; size?: number; statut?: string }
): Promise<MembersApiResponse> => {
  const queryParams = {
    page: params?.page || 0,
    size: params?.size || 20,
    ...(params?.statut ? { statut: params.statut } : {}),
  };

  const response = await api.get(API_ENDPOINTS.membersList, { params: queryParams }) as any;

  return response;
};

// ✅ Fonction pour récupérer TOUS les membres (toutes pages)
export const fetchAllMembers = async (): Promise<Member[]> => {
  const allMembers: Member[] = [];
  let currentPage = 0;
  let totalPages = 1;

  // Boucle pour récupérer toutes les pages
  while (currentPage < totalPages) {
    const response = await fetchMembers({ page: currentPage, size: 20 });

    if (response.success && response.data) {
      allMembers.push(...response.data);
      totalPages = response.totalPages;
      currentPage++;

      console.log(`📄 Page ${currentPage}/${totalPages} récupérée`);
    } else {
      console.error('❌ Erreur lors de la récupération de la page', currentPage);
      break;
    }
  }

  console.log(`✅ Total récupéré: ${allMembers.length} membres`);
  return allMembers;
};

export const fetchMemberById = async (id: string): Promise<Member> => {
  return api.get(API_ENDPOINTS.memberById(id));
};

export const fetchMemberByUserId = async (id: string): Promise<Member> => {
  // Currently the API for /me returns the MemberResponseDTO directly as 'data' or root
  const response: any = await api.get(API_ENDPOINTS.memberMe);

  console.log("📡 Réponse API complète:", response);

  // 🔧 The interceptor usually returns the full object or throws
  // The structure seems to be Direct Member Object or Wrapped in Data
  const memberData = response.data || response;

  if (!memberData) {
    throw new Error("Aucun membre trouvé pour cet utilisateur");
  }

  // Map to Member interface if needed (ensure fields align)
  const member: Member = {
    ...memberData,
    // Map legacy fields if they are missing but required by UI (though we made them optional in types)
    first_name: memberData.firstname,
    last_name: memberData.lastname,
    telephone: memberData.phone,
  };

  console.log("✅ Membre extrait:", member);
  // Financial data usually needs a separate fetch now, or check if it's included
  // create a placeholder or warn if financial data is missing

  return member;
};

export const fetchMemberFullData = async (id: string) => {
  return api.get(API_ENDPOINTS.memberById(id));
};

export const createFullMember = async (
  data: {
    username: string;
    email: string;
    firstname: string;
    lastname: string;
    phone: string;
    password?: string;
    photo_profil?: string | null;
    date_inscription?: string;
    registrationAmount?: number;
  },
  accessToken: string
): Promise<any> => {
  console.log("************* UTILISATION DU SERVICE DE CREATION DE MEMEBRE *****************")
  console.log(data)
  console.log("**********************************************************************************")

  // Convertir l'image en Base64 si elle existe
  let photoBase64 = null;
  if (data.photo_profil && data.photo_profil.startsWith('file://')) {
    try {
      console.log("📸 Conversion de l'image en Base64...");
      photoBase64 = await FileSystem.readAsStringAsync(data.photo_profil, {
        encoding: FileSystem.EncodingType.Base64,
      });
      console.log("✅ Image convertie en Base64");
    } catch (error) {
      handleApiErrorWithToast(error, "Impossible de convertir l'image");
      // Continuer sans l'image si la conversion échoue
      photoBase64 = null;
    }
  }

  // Formater le numéro de téléphone avec +237
  const formattedPhone = formatPhoneForAPI(data.phone);
  console.log("📱 Téléphone formaté:", data.phone, "→", formattedPhone);

  // Préparer les données à envoyer
  const payloadToSend = {
    ...data,
    phone: formattedPhone, // Téléphone formaté avec +237
    photo_profil: photoBase64 // Envoyer en Base64 ou null
  };

  console.log("📤 Payload final à envoyer:", payloadToSend);

  // Using the interceptor managed api instance instead of raw apiRequest
  const resp = await api.post(API_ENDPOINTS.membersRegister, payloadToSend);
  console.log("************************** REPONSE A LA CREATION DE MEMBRE **********************")
  console.log(resp)
  console.log("**********************************************************************************")
  return resp;
};

export const addInscriptionPayment = async (
  memberId: number,
  sessionId: number,
  amount: number,
  accessToken: string
): Promise<any> => {
  // Authorization header is handled by interceptor if token is in storage, 
  // but if created freshly, we might need to rely on the interceptor reading storage.
  const payload = {
    memberId,
    sessionId,
    amount,
    contributionType: "INSCRIPTION"
  };
  return api.post(API_ENDPOINTS.contribution, payload);
};

// --- UPDATE METHODS (Based on Swagger) ---

/**
 * Update current member's basic info (firstname, lastname, phone)
 */
export const updateMemberBasicInfo = async (
  data: { firstname: string; lastname: string; phone: string; id?: number | string }
): Promise<any> => {
  const payload = {
    firstname: data.firstname,
    lastname: data.lastname,
    phone: data.phone
  };
  // If ID is provided, use the specific endpoint, otherwise use /me
  const endpoint = data.id ? API_ENDPOINTS.memberById(data.id.toString()) : API_ENDPOINTS.updateMemberMe;
  return api.patch(endpoint, payload);
};

/**
 * Update current member's password
 */
export const updateMemberPassword = async (
  data: { currentPassword: string; newPassword: string; confirmNewPassword: string }): Promise<any> => {
  return api.patch(API_ENDPOINTS.updatePassword, data);
};

/**
 * Update current member's email
 */
export const updateMemberEmail = async (
  data: { newEmail: string; password: string }
): Promise<any> => {
  const payload = {
    newEmail: data.newEmail,
    email: data.newEmail, // Fallback alias
    password: data.password,
    currentPassword: data.password // Try both common names
  };
  return api.patch(API_ENDPOINTS.updateEmail, payload);
};

/**
 * Update current member's PIN
 */
export const updateMemberPin = async (
  data: { oldPin: string; newPin: string },
): Promise<any> => {
  return api.patch(API_ENDPOINTS.updatePin, data);
};