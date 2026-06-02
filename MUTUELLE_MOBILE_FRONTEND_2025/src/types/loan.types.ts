import { MemberSummary } from './member.types';

export type LoanStatus = 'EN_COURS' | 'REMBOURSE';

export interface Loan {
  id: string | number; // ID of the transaction or loan record
  amount: number;      // Initial borrowed amount
  remainingAmount: number; // Calculated or from account
  interestAmount?: number;
  status: LoanStatus;
  date: string;

  // Legacy fields kept optional for potential mapping
  membre?: string;
  membre_numero?: string;
  membre_nom?: string;
  membre_info?: MemberSummary;
  montant_emprunte?: number;
  montant_total_a_rembourser?: number;
  montant_rembourse?: number;
  montant_restant_a_rembourser?: number;
  pourcentage_rembourse?: number;

  // More legacy
  date_emprunt?: string;
  statut?: LoanStatus | string;
  statut_display?: string;
  session_nom?: string;
  notes?: string;
  remboursements_details?: Repayment[];
  taux_interet?: number;
}

export interface Repayment {
  id: string;
  emprunt: string;
  emprunt_info: {
    id: string;
    membre_id: string | number;
    membre_nom: string;
    montant_emprunte: number;
    montant_total_a_rembourser: number;
  };
  montant: number;
  montant_capital: number;
  montant_interet: number;
  session: string;
  session_nom: string;
  date_remboursement: string;
  notes: string;
}