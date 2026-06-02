import * as SecureStore from "expo-secure-store";
import { API_ENDPOINTS } from "../constants/api";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import { User } from "../types/user.types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../api/axiosInstance";
import { ApiResponse } from "../types";
import { useAuthContext } from "../context/AuthContext";

interface AuthTokens {
  access: string;
  refresh: string;
}

export const login = async (email: string, password: string): Promise<{ tokens: AuthTokens; user: User }> => {

  const response: any = await api.post(API_ENDPOINTS.login, { email, password });


  // Extraire tokens
  const tokens = {
    access: response.data?.accessToken || response.data?.access || response.access || response.token,
    refresh: response.data?.refreshToken || response.data?.refresh || response.refresh || ''
  };

  if (!tokens.access) {
    throw new Error('Token non reçu');
  }


  // Stocker tokens
  await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.accessToken, tokens.access);
  if (tokens.refresh) {
    await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.refreshToken, tokens.refresh);
  }

  // CORRECTION: Utiliser le profil retourné directement par l'API login ou créer un profil par défaut si absent (ex: pour Président/Administrateurs)
  let profile = response.data?.profile || response.profile;

  if (!profile) {
    console.log('⚠️ Aucun profil dans la réponse de login, création d\'un profil par défaut');
    const dataObj = response.data || response || {};
    profile = {
      id: dataObj.userRefId || dataObj.id || dataObj.idAccount || 9999,
      firstname: dataObj.firstname || dataObj.first_name || 'Admin',
      lastname: dataObj.lastname || dataObj.last_name || 'Mutuelle',
      email: dataObj.email || email,
      phone: dataObj.phone || dataObj.telephone || '',
      avatar: dataObj.avatar || dataObj.photo_profil || '',
      isActive: dataObj.isActive !== undefined ? dataObj.isActive : (dataObj.is_active !== undefined ? dataObj.is_active : true),
      idAccount: dataObj.idAccount || null,
      createdAt: dataObj.createdAt || dataObj.date_creation || new Date().toISOString(),
      updatedAt: dataObj.updatedAt || dataObj.date_modification || new Date().toISOString(),
    };
  }

  const role = response.data?.role || response.role || 'MEMBER';
  const roleUpper = role.toUpperCase();
  const is_admin = ['ADMIN', 'SUPER_ADMIN', 'PRESIDENT', 'TRESORIER', 'ADMINISTRATEUR'].includes(roleUpper);
  const is_member = ['MEMBER', 'MEMBRE'].includes(roleUpper);

  // Construire l'objet user avec les infos disponibles
  const user = {
    id: profile.id,
    email: email, // Email from login input or response
    username: profile.email || email, // Use email as username if not provided
    first_name: profile.firstname || '',
    last_name: profile.lastname || '',
    nom_complet: profile.firstname && profile.lastname
      ? `${profile.firstname} ${profile.lastname}`
      : profile.avatar || 'Utilisateur',
    telephone: profile.phone || '',
    role: role,
    is_active: profile.isActive !== undefined ? profile.isActive : true,
    is_administrateur: is_admin,
    is_membre: is_member,
    is_staff: is_admin,

    // Infos supplémentaires
    firstname: profile.firstname || '',
    lastname: profile.lastname || '',
    phone: profile.phone || '',
    avatar: profile.avatar || '',
    userRefId: response.data?.userRefId || response.userRefId || '',
    idAccount: profile.idAccount,

    // Missing fields required by validation
    photo_profil: profile.avatar || null,
    photo_profil_url: profile.avatar || null,
    date_creation: profile.createdAt || new Date().toISOString(),
    date_modification: profile.updatedAt || new Date().toISOString(),
  };

  console.log('✅ Utilisateur créé:', user);

  await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.currentUser, JSON.stringify(user));

  return { tokens, user };
};

export const refreshToken = async (refresh: string): Promise<AuthTokens> => {
  const response: any = await api.post(API_ENDPOINTS.refresh, { refresh });
  const data = response.data || response;
  await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.accessToken, data.access);
  return data;
};

export const logout = async () => {
  await AsyncStorage.multiRemove([
    ASYNC_STORAGE_KEYS.accessToken,
    ASYNC_STORAGE_KEYS.refreshToken,
    ASYNC_STORAGE_KEYS.currentUser,
  ]);
  // await SecureStore.deleteItemAsync(ASYNC_STORAGE_KEYS.pin);
};

// ---- Récupération de l'utilisateur stocké ----
export const getStoredUser = async (): Promise<User | null> => {
  try {
    const userStr = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.currentUser);
    if (!userStr) {
      console.log('⚠️ Aucun utilisateur stocké trouvé');
      return null;
    }
    const user = JSON.parse(userStr);
    console.log('✅ Utilisateur récupéré depuis le stockage:', { id: user.id, nom: user.nom_complet, role: user.role });
    return user;
  } catch (error) {
    console.error('❌ Erreur lors de la récupération de l\'utilisateur stocké:', error);
    return null;
  }
};

// ---- Récupération du refresh token ----
export const getStoredRefreshToken = async (): Promise<string | null> => {
  try {
    const refreshToken = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.refreshToken);
    return refreshToken;
  } catch (error) {
    console.error('❌ Erreur lors de la récupération du refresh token:', error);
    return null;
  }
};

// ---- Mise à jour du profil ----
export const updateProfile = async (updates: Partial<User>): Promise<User> => {
  const response: ApiResponse<User> = await api.put(API_ENDPOINTS.updateMemberMe, updates);
  const updatedUser = response.data;

  // Mettre à jour le stockage local
  await AsyncStorage.setItem(ASYNC_STORAGE_KEYS.currentUser, JSON.stringify(updatedUser));

  return updatedUser;
};

// ---- Changement de mot de passe ----
export const changePassword = async (
  old_password: string,
  new_password: string,
  new_password_confirm: string
): Promise<void> => {
  await api.post(API_ENDPOINTS.updatePassword, {
    old_password,
    new_password,
    new_password_confirm,
  });
};