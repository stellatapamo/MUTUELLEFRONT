import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";
import { MutuelleAccount, MemberAccount } from "../types/account.types";
import { handleApiErrorWithToast } from "../utils/errorHandler";

/**
 * Fetch the main mutuelle account (central fund)
 */
export const fetchMutuelleAccount = async (): Promise<MutuelleAccount> => {
    return await api.get(API_ENDPOINTS.mutuelleAccount);
};

/**
 * Fetch all member accounts (handling pagination)
 */
export const fetchMembersAccounts = async (): Promise<MemberAccount[]> => {
    try {
        console.log(`📡 Fetching from: ${API_ENDPOINTS.membersAccounts}`);
        const firstPageResponse = await api.get(API_ENDPOINTS.membersAccounts) as any;
        const allAccounts: MemberAccount[] = [];

        console.log("📥 Account data received (raw first page):", firstPageResponse ? (Array.isArray(firstPageResponse) ? `Array[${firstPageResponse.length}]` : Object.keys(firstPageResponse)) : "null");

        // Support for non-paginated or simple data wrapper
        const firstPageData = firstPageResponse?.results || firstPageResponse?.data || (Array.isArray(firstPageResponse) ? firstPageResponse : []);

        console.log(`📊 Parsed first page: ${Array.isArray(firstPageData) ? firstPageData.length : "Not an array"} items`);

        if (Array.isArray(firstPageData)) {
            allAccounts.push(...firstPageData);
        }

        const totalPages = firstPageResponse?.totalPages || 1;

        if (totalPages > 1) {
            const pagePromises = [];
            for (let page = 2; page <= totalPages; page++) {
                pagePromises.push(api.get(`${API_ENDPOINTS.membersAccounts}?page=${page}`));
            }

            const results = await Promise.all(pagePromises);
            results.forEach((res: any) => {
                const pageData = res?.results || res?.data || (Array.isArray(res) ? res : []);
                if (Array.isArray(pageData)) {
                    allAccounts.push(...pageData);
                }
            });
        }

        console.log(`✅ Total accounts finalized: ${allAccounts.length}`);
        return allAccounts;
    } catch (error) {
        handleApiErrorWithToast(error, "Impossible de récupérer les comptes membres");
        return [];
    }
};

/**
 * Fetch a specific member account by account ID
 */
export const fetchMemberAccountById = async (id: string): Promise<MemberAccount> => {
    return api.get(API_ENDPOINTS.memberAccountById(id));
};

/**
 * Fetch a member account by member ID (not account ID)
 */
export const fetchMemberAccountByMemberId = async (memberId: string): Promise<MemberAccount> => {
    return api.get(API_ENDPOINTS.memberAccountByMemberId(memberId));
};
