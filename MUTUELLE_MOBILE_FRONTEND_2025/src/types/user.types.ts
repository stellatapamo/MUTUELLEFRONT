export type UserRole = 'MEMBRE' | 'ADMINISTRATEUR' | 'PRESIDENT' | 'TRESORIER' | 'SUPER_ADMIN';

export interface User {
  id: string | number; // ID can be number in new API
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  telephone: string;
  role: string; // "SUPER_ADMIN" | "ADMIN" | "MEMBER" (Broadened for safety)
  photo_profil: string | null;
  photo_profil_url: string | null;
  nom_complet: string;
  is_membre: boolean;
  is_administrateur: boolean;
  date_creation: string;
  date_modification: string;
  is_active: boolean;

  // New fields
  idAccount?: number;
  userRefId?: string | number;

  // Aliases for compatibility
  firstname?: string;
  lastname?: string;
  phone?: string;
  avatar?: string;
}