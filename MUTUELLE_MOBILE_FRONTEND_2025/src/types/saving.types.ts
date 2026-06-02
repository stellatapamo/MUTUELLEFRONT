import { MemberSummary } from './member.types';

export type SavingTransactionType = 'DEPOT' | 'RETRAIT' | 'RETRAIT_PRET' | 'INTERET';

export interface SavingTransaction {
  id: string | number;
  membre: string | number;
  membre_info?: MemberSummary;
  type_transaction: SavingTransactionType;
  type_transaction_display?: string;
  montant: number;
  session: string | number;
  session_nom?: string;
  date_transaction: string;
  notes: string;

  // New API fields (TransactionResponseDTO)
  amount?: number;
  transactionType?: string;
  transactionDirection?: 'CREDIT' | 'DEBIT';
  accountMemberId?: number;
  memberFullName?: string;
  sessionId?: number;
  createdAt?: string;
}