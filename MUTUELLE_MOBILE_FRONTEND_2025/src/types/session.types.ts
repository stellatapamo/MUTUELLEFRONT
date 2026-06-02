export type SessionStatus = 'EN_COURS' | 'TERMINEE';

export interface Session {
  id: string;
  exercice: string | number;
  exerciceId?: string | number;
  exercice_nom?: string;
  nom: string; // Legacy
  name?: string; // New
  date_session?: string; // Legacy
  startDate?: string; // New
  endDate?: string; // New
  montant_collation?: number; // Legacy
  solidarityAmount?: number; // New
  agapeAmountPerMember?: number; // New
  statut?: SessionStatus;
  status?: string;
  description?: string;
  is_en_cours?: boolean;
  inProgress?: boolean;
  nombre_membres_inscrits?: number;
  total_solidarite_collectee?: number;
  membersCount?: number;
  totalSolidarityCollected?: number;
  renflouements_generes?: number;
  date_creation?: string;
  date_modification?: string;
  detectedStatus?: string;
}