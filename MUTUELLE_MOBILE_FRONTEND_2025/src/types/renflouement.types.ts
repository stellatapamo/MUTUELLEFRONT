import { AccountMembers } from ".";
import { ExerciceHistory } from "./exerciceHistory.types";

export interface PastRenflouement {
  id: number;
  exerciceName: string;
  calculatedAt: string;
  unitAmount: number;
  baseMembersCount: number;
  distributedMembersCount: number;
  totalToDistributeAmount: number;
  expectedTotalAmount: number;
  exerciceHistory: ExerciceHistory;
}

export interface CurrentSimulation {
  exerciceName: string;
  estimatedTotalToDistributeAmount: number | null;
  estimatedBaseMembersCount: number;
  estimatedUnitAmount: number | null;
  estimatedDistributedMembersCount: number;
  estimatedExpectedTotalAmount: number | null;
  isPossible: boolean;
  message: string;
}

export interface PaymentTransaction {
  id: number;
  memberId: number;
  memberName: string;
  memberEmail: string;
  amount: number;
  transactionDate: string;
  exerciceName: string;
  status: 'completed' | 'pending' | 'failed';
  notes?: string;
}

export interface Member {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
}

export interface RenflouementData {
  pastRenfoulements: PastRenflouement[];
  currentSimulation: CurrentSimulation;
  accountMembers:AccountMembers[];
  paymentTransactions: PaymentTransaction[];
}