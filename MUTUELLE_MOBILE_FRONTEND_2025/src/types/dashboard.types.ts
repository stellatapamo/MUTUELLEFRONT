// dashboard.types.ts - Mise à jour avec les vraies données

export interface DashboardData {
  tresor: {
    nombre_membres: number;
   total_epargne: number;
  };
  
  fonds_social: {
    montant_total: number;
  };
  
  emprunts_en_cours: {
    nombre: number;
    montant_total?: number;
  };
  
  // Session courante
  session_courante?: {
    id: number;
    name: string;
    solidarityAmount: number;
    startDate: string;
    endDate: string;
    inProgress: boolean;
  };
  
  // Exercice courant
  exercice_courant?: {
    id: number;
    name: string;
    amount: number;
    startDate: string;
    endDate: string;
  };
  
  // Configuration
  configuration?: {
    id: number;
    registrationFeeAmount: number;
    loanInterestRatePercent: number;
  };
  
  // Types d'assistance
  types_assistance?: Array<{
    id: number;
    name: string;
    amount: number;
  }>;
  
  // Alertes
  alertes?: Array<{
    message: string;
    priorite: 'HAUTE' | 'MOYENNE' | 'BASSE';
    type?: string;
  }>;
  
  // Statistiques supplémentaires
  statistiques?: {
    nouveaux_membres_mois?: number;
    total_transactions_mois?: number;
    taux_recouvrement?: number;
  };
}