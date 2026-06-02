// Types for Account-related API responses

export interface MutuelleAccount {
    id: string;
    solde: number;
    registrationAmount: number;
    solidarityAmount: number;
    borrowAmount: number;
    savingAmount: number;
    date_creation: string;
    date_modification: string;
}

export interface MemberAccount {
    id: number;
    memberId: number;
    savingAmount: number;
    unpaidRegistrationAmount: number;
    solidarityAmount: number;
    borrowAmount: number;
    unpaidRenfoulement: number;
    lastInterestDate: string | null;
    unpaidSolidarityAmount: number;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}
