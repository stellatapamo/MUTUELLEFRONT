
import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { Loan, Repayment } from "../types/loan.types";
import { fetchTransactions } from "./transaction.service";

// Mapped helper to convert Transaction, but for now we might return raw data or simplified Loan
// Since we changed Loan type to be simpler.

export const fetchLoans = async (params?: Record<string, any>): Promise<Loan[]> => {
  // Use existing transaction retrieval to get EMPRUNT type
  // Add direction parameter to filter correctly and avoid duplicates
  const transactions = await fetchTransactions({
    ...params,
    type: 'EMPRUNT',
    direction: 'DEBIT' // Filter only DEBIT transactions for loans
  });

  console.log(`📊 Emprunts récupérés de l'API: ${transactions.length}`);

  // Map generic transaction to Loan interface if necessary
  const loans = transactions.map((t: any) => ({
    id: t.id,
    amount: t.amount,
    date: t.createdAt,
    membre_numero: t.accountMemberId?.toString() || '',
    membre_nom: t.memberFullName || 'Membre inconnu',
    membre_info: {
      id: t.accountMemberId,
      firstname: t.memberFullName?.split(' ')[0] || '',
      lastname: t.memberFullName?.split(' ').slice(1).join(' ') || '',
      email: '', // Not available in transaction
      isActive: true, // Default to true
      phone: '', // Not available
    },
    status: t.statut || 'EN_COURS',
    session_nom: t.session?.nom || t.sessionName || t.session_nom || 'Session courante',
    notes: t.description || '',
    remboursements_details: [],
    taux_interet: t.taux_interet || t.interestRate || t.interest_rate || 0,
    montant_emprunte: t.amount,
    montant_total_a_rembourser: t.montant_a_rembourser || t.totalToRepay || t.montant_total_a_rembourser || t.amount,
    montant_rembourse: t.montant_deja_rembourse || t.montant_rembourse || 0,
    remainingAmount: t.remainingAmount || t.montant_restant || t.amount,
    montant_restant_a_rembourser: t.montant_restant || t.remainingAmount || t.montant_restant_a_rembourser || t.amount,
    pourcentage_rembourse: t.pourcentage_rembourse || 0,
    statut: t.statut || 'EN_COURS',
    statut_display: t.statut_display || 'En cours',
  }));

  // Deduplication: Keep only unique loans by transaction ID
  // This ensures each loan appears only once even if API returns duplicates
  const uniqueLoans = Array.from(
    new Map(loans.map(loan => [loan.id, loan])).values()
  );

  console.log(`📊 Emprunts uniques après déduplication: ${uniqueLoans.length}`);

  return uniqueLoans;
};

export const fetchLoanById = async (id: string): Promise<Loan> => {
  // If specific endpoint missing, use transaction by id
  // Note: API_ENDPOINTS.loanEmprunt was POST only
  return api.get(API_ENDPOINTS.transactionById(id));
};

export const createLoan = async (payload: any): Promise<Loan> => {
  const normalizedPayload = {
    membre: payload.membre || payload.membreId || payload.memberId,
    membreId: payload.membre || payload.membreId || payload.memberId,
    memberId: payload.membre || payload.membreId || payload.memberId,

    session: payload.session || payload.sessionId,
    sessionId: payload.session || payload.sessionId,

    montant_emprunte: Number(payload.montant_emprunte || payload.amount || payload.montant),
    amount: Number(payload.montant_emprunte || payload.amount || payload.montant),
    montant: Number(payload.montant_emprunte || payload.amount || payload.montant),

    notes: payload.notes || payload.description || "",
    description: payload.notes || payload.description || ""
  };

  console.log("📤 Sending Loan Creation Payload:", normalizedPayload);
  return api.post(API_ENDPOINTS.loanEmprunt, normalizedPayload);
};

export const fetchRepayments = async (params?: Record<string, any>): Promise<Repayment[]> => {
  // Fetch transactions of type REMBOURSSEMENT (note spelling)
  const transactions = await fetchTransactions({ ...params, type: 'REMBOURSSEMENT' });

  return transactions.map((t: any) => {
    // 🔍 Important: Try to find the linked loan ID
    const loanLink = t.loanId || t.empruntId || t.emprunt || t.idEmprunt || t.linkedTransactionId || t.loan_id || '';
    const interest = Number(t.montant_interet || t.interest || t.interet || t.interest_amount || 0);
    const capital = Number(t.montant_capital || t.capital || t.capital_amount || (t.amount - interest));

    return {
      id: t.id,
      amount: t.amount,
      date_remboursement: t.createdAt,
      montant: t.amount,
      emprunt: loanLink?.toString() || '',
      emprunt_info: {
        id: loanLink,
        membre_id: t.accountMemberId || t.member_id,
        membre_nom: t.memberFullName || t.member_name || 'Membre inconnu',
        montant_emprunte: t.montant_emprunte || t.loanAmount || t.initialAmount || t.loan_amount || 0,
      } as any,
      montant_capital: capital,
      montant_interet: interest,
      session: t.sessionId?.toString() || t.session_id?.toString() || '',
      session_nom: t.session?.nom || t.sessionName || t.session_nom || 'Session courante',
      notes: t.description || t.notes || ''
    };
  });
};

export const createRepayment = async (payload: any): Promise<any> => {
  // Logic updated to include redundant IDs for backend compatibility
  // Sending multiple variations because the backend sometimes expects one or the other
  const normalizedPayload = {
    emprunt: payload.emprunt || payload.empruntId,
    empruntId: payload.emprunt || payload.empruntId,
    loanId: payload.emprunt || payload.empruntId,

    membre: payload.membre || payload.membreId || payload.memberId,
    membreId: payload.membre || payload.membreId || payload.memberId,
    memberId: payload.membre || payload.membreId || payload.memberId,
    member: payload.membre || payload.membreId || payload.memberId,

    montant: Number(payload.montant),
    amount: Number(payload.montant),

    session: payload.session || payload.sessionId,
    sessionId: payload.session || payload.sessionId,

    notes: payload.notes || "",
    description: payload.notes || ""
  };

  console.log("📤 Sending Repayment Payload:", normalizedPayload);
  return api.post(API_ENDPOINTS.loanRepayment, normalizedPayload);
};