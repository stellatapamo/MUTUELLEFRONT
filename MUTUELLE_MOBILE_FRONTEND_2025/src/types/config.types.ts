export interface MutuelleConfig {
  id: number | string;
  registrationFeeAmount: number;
  loanInterestRatePercent: number;
  solidarityFeeAmount: number;
  agapeAmountPerMember: number;
  loanPenaltyFixedAmount?: number;
  loanPenaltySessionThreshold?: number;
  updatedAt?: string;
  updatedBy?: string;
  // Legacy aliases (keep for compatibility if needed)
  montant_inscription?: number;
  taux_interet?: number;
  coefficient_emprunt_max?: number;
  duree_exercice_mois?: number;
}