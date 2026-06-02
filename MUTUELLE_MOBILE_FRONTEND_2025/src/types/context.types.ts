// Types for Application Context API responses

import { Exercise } from "./exercise.types";
import { Session } from "./session.types";
import { MutuelleConfig } from "./config.types";

export interface BorrowingCeilingInterval {
    id: number;
    minEpargne: number;
    maxEpargne: number | null;
    multiplier: number;
    maxPlafond: number | null;
}

export interface AppContext {
    currentExercice: Exercise | null;
    currentSession: Session | null;
    config: MutuelleConfig;
    typeAssistance: any[];
    borrowingCeilingIntervals: BorrowingCeilingInterval[];
    authenticated: boolean;
    email: string;
    authUserId: number;
    role: string;
    userRefId: number;
    memberProfile: any | null;
    adminProfile: {
        id: number;
        firstname: string;
        lastname: string;
        phone: string | null;
        avatar: string | null;
        pin: string;
        active: boolean;
    } | null;
    accountMutuelle: {
        id: number;
        savingAmount: number;
        solidarityAmount: number;
        borrowAmount: number;
        registrationAmount: number;
        totalRegistrationAmount: number;
        totalRenfoulement: number;
        active: boolean;
    } | null;
    member: boolean;
    admin: boolean;
    globalTotalAssistances: number;
    globalTotalTransactions: number;
    globalTotalAssistanceAmount: number;
}
