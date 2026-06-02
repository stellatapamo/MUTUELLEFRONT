import { MemberSummary } from './member.types';

export type AssistanceStatus = 'DEMANDEE' | 'APPROUVEE' | 'PAYEE' | 'REJETEE';

export interface TypeAssistance {
  id: number;
  name: string;
  amount: number;
  description: string;
}

export interface CreateAssistancePayload {
  typeAssistanceId: number;
  sessionId: number;
  memberId: number;
  description: string;
}

export interface Assistance {
  id: string | number;
  description: string;
  typeAssistanceId: number;
  typeAssistanceName: string;
  typeAssistanceAmount: number;
  memberId: number;
  memberFullName: string;
  sessionId: number;
  sessionName: string;
  amountMove: number;
  createdAt: string;
  updatedAt: string;

  // Safety fields for legacy code compatibility
  membre?: string | number;
  membre_info?: MemberSummary;
  type_assistance?: string | number;
  type_assistance_info?: {
    id: number | string;
    nom?: string;
    name?: string;
    montant: number;
    amount?: number;
    description: string;
  };
  montant?: number;
  session?: string | number;
  session_nom?: string;
  date_demande?: string;
  date_paiement?: string | null;
  statut?: AssistanceStatus;
  statut_display?: string;
  justification?: string;
  notes?: string;
}