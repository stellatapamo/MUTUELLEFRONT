export interface ExerciceHistory {
  id: number;
  exerciceId: number;
  exerciceName: string;
  exerciceStartDate: string;
  exerciceEndDate: string;
  exerciceStatus: string;
  totalAssistanceAmount: number;
  totalAssistanceCount: number;
  totalAgapeAmount: number;
  mutuelleCash: number;
  mutuellesSavingAmount: number;
  mutuelleBorrowAmount: number;
  totalTransactions: number;
}