export type ExerciseStatus = 'EN_COURS' | 'TERMINEE';

export interface Exercise {
  id: string | number;
  name?: string; // New
  nom?: string; // Legacy
  startDate?: string; // New
  date_debut?: string; // Legacy
  endDate?: string; // New
  date_fin?: string; // Legacy
  status?: string; // New
  statut?: ExerciseStatus; // Legacy
  agapeAmount?: number; // New
  description?: string;
  is_en_cours?: boolean;
  nombre_sessions?: number;
  fonds_social_info?: {
    montant_total: number;
    derniere_modification: string;
  };
  date_creation?: string;
  date_modification?: string;
}