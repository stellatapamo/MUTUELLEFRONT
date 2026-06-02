import { useQuery } from "@tanstack/react-query";
import {
    fetchMutuelleAccount,
    fetchMembersAccounts,
    fetchMemberAccountById,
    fetchMemberAccountByMemberId
} from "../services/account.service";
import { MutuelleAccount, MemberAccount } from "../types/account.types";

/**
 * Hook to fetch the main mutuelle account (central fund)
 */
export function useMutuelleAccount() {
    return useQuery<MutuelleAccount>({
        queryKey: ["mutuelle-account"],
        queryFn: () => fetchMutuelleAccount(),
    });
}

/**
 * Hook to fetch all member accounts
 */
export function useMembersAccounts() {
    return useQuery<MemberAccount[]>({
        queryKey: ["members-accounts"],
        queryFn: () => fetchMembersAccounts(),
    });
}

/**
 * Hook to fetch a specific member account by account ID
 */
export function useMemberAccount(id: string) {
    return useQuery<MemberAccount>({
        queryKey: ["member-account", id],
        queryFn: () => fetchMemberAccountById(id),
        enabled: !!id,
    });
}

/**
 * Hook to fetch a member account by member ID (not account ID)
 */
export function useMemberAccountByMemberId(memberId: string) {
    return useQuery<MemberAccount>({
        queryKey: ["member-account-by-member", memberId],
        queryFn: () => fetchMemberAccountByMemberId(memberId),
        enabled: !!memberId,
        refetchOnMount: 'always',
    });
}
