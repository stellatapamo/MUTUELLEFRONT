// @ts-ignore
// import { API_URL } from "@env"; 

export const API_BASE_URL = "https://mutuelle-mobile-api-2025.onrender.com";
// export const API_BASE_URL = "http://192.168.137.1:8080";

export const IS_MOCK_MODE = false; // Connecté au backend réel

export const API_ENDPOINTS = {
  // Auth
  login: "/auth/login",
  refresh: "/auth/refresh",
  logout: "/auth/logout",

  // Members
  memberMe: "/api/members/me",
  updateMemberMe: "/api/members/me",
  updatePin: "/api/members/me/pin",
  updatePassword: "/api/members/me/password",
  updateEmail: "/api/members/me/email",
  membersList: "/api/members",
  membersRegister: "/api/members/register",
  memberAvatar: "/api/members/me/avatar",
  memberById: (id: string) => `/api/members/${id}`,

  // Accounts
  mutuelleAccount: "/api/accounts/mutuelle",
  membersAccounts: "/api/accounts/members",
  memberAccountById: (id: string) => `/api/accounts/members/${id}`,
  memberAccountByMemberId: (memberId: string) => `/api/accounts/members/by-member/${memberId}`,

  // Transactions
  transactions: "/api/transactions",
  transactionById: (id: string) => `/api/transactions/${id}`,

  // Sessions — CRUD + actions dédiées
  sessions: "/api/sessions",
  sessionById: (id: string) => `/api/sessions/${id}`,
  sessionStart: (id: string) => `/api/sessions/${id}/start`,   // POST — Démarrer
  sessionClose: (id: string) => `/api/sessions/${id}/close`,   // POST — Clôturer
  sessionCurrent: "/api/sessions/current",

  // Exercices — CRUD + actions dédiées
  exercices: "/api/exercices",
  exerciceById: (id: string) => `/api/exercices/${id}`,
  exerciceStart: (id: string) => `/api/exercices/${id}/start`, // POST — Démarrer
  exerciceClose: (id: string) => `/api/exercices/${id}/close`, // POST — Clôturer
  exerciceCurrent: "/api/exercices/current",

  // Config
  configCurrent: "/api/config/current",
  configUpdate: "/api/config/update",
  configUpdateCurrent: "/api/config/current/update",

  // Épargne
  savings: "/api/epargne",
  contribution: "/api/contributions/pay",

  // Emprunts
  loanEmprunt: "/api/emprunts/emprunt",
  loanRepayment: "/api/emprunts/remboursement",

  // Solidarité
  solidarityPayer: "/api/solidarite/payer",
  solidarityMemberTotal: (id: string) => `/api/solidarite/membre/${id}/total`,
  solidarityMemberHistory: (id: string) => `/api/solidarite/membre/${id}/historique`,

  // Assistances
  assistances: "/api/assistances",
  assistanceTypes: "/api/assistances/types",
  assistanceTypeById: (id: string) => `/api/assistances/types/${id}`,

  // Bilans financiers
  bilanSessionMembers: (sessionId: string) => `/api/bilan/session/${sessionId}/membres`,
  bilanMutuelleSession: (sessionId: string) => `/api/bilan/mutuelle/session/${sessionId}`,
  bilanMutuelleSessionPdf: (sessionId: string) => `/api/bilan/mutuelle/session/${sessionId}/pdf`,
  bilanMutuelleExercice: (exerciceId: string) => `/api/bilan/mutuelle/exercice/${exerciceId}`,
  bilanMutuelleExercicePdf: (exerciceId: string) => `/api/bilan/mutuelle/exercice/${exerciceId}/pdf`,
  bilanExerciceMembers: (exerciceId: string) => `/api/bilan/exercice/${exerciceId}/membres`,
  bilanExerciceMembersPdf: (exerciceId: string) => `/api/bilan/exercice/${exerciceId}/membres/pdf`,
  bilanMembreSession: (memberId: string, sessionId: string) => `/api/bilan/membre/${memberId}/session/${sessionId}`,
  bilanMembreSessionPdf: (memberId: string, sessionId: string) => `/api/bilan/membre/${memberId}/session/${sessionId}/pdf`,
  bilanMembreExercice: (memberId: string, exerciceId: string) => `/api/bilan/membre/${memberId}/exercice/${exerciceId}`,
  bilanMembreExercicePdf: (memberId: string, exerciceId: string) => `/api/bilan/membre/${memberId}/exercice/${exerciceId}/pdf`,

  // Context
  context: "/api/context",
  sendTokenPush: "/api/notifications/push/token",

  renfoulements: "/api/renfoulements",
};