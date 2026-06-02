import React, { useState, useMemo } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    TextInput,
    ActivityIndicator,
} from "react-native";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAllMembers } from "../../hooks/useMember";
import { useMembersAccounts } from "../../hooks/useAccount";
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Member } from "../../types/member.types";
import { MemberAccount } from "../../types/account.types";
import { ScreenHeader } from "../../components/ui";

interface FinancialRowData {
    member: Member;
    account: MemberAccount | undefined;
}

const FinancialCard = ({ item }: { item: FinancialRowData }) => {
    const { member, account } = item;

    const formatMoney = (amount: number | undefined) => {
        return (amount || 0).toLocaleString('fr-FR') + ' FCFA';
    };

    const hasDebt = (account?.borrowAmount || 0) > 0 || (account?.unpaidRegistrationAmount || 0) > 0 || (account?.unpaidRenfoulement || 0) > 0;

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.userInfo}>
                    <View style={[styles.avatar, { backgroundColor: member.isActive ? COLORS.primary : COLORS.textLight }]}>
                        <Text style={styles.avatarText}>
                            {member.firstname?.[0]?.toUpperCase() || "?"}{member.lastname?.[0]?.toUpperCase() || "?"}
                        </Text>
                    </View>
                    <View>
                        <Text style={styles.userName}>{member.firstname} {member.lastname}</Text>
                        <Text style={styles.userPhone}>{member.phone}</Text>
                    </View>
                </View>
                {hasDebt && (
                    <View style={styles.debtBadge}>
                        <Text style={styles.debtText}>En dette</Text>
                    </View>
                )}
            </View>

            <View style={styles.divider} />

            <View style={styles.financialGrid}>
                <View style={styles.financialItem}>
                    <Text style={styles.financialLabel}>Épargne</Text>
                    <Text style={[styles.financialValue, { color: COLORS.success }]}>
                        {formatMoney(account?.savingAmount)}
                    </Text>
                </View>

                <View style={styles.financialItem}>
                    <Text style={styles.financialLabel}>Emprunt</Text>
                    <Text style={[styles.financialValue, { color: (account?.borrowAmount || 0) > 0 ? COLORS.error : COLORS.text }]}>
                        {formatMoney(account?.borrowAmount)}
                    </Text>
                </View>

                <View style={styles.financialItem}>
                    <Text style={styles.financialLabel}>Dette Inscr.</Text>
                    <Text style={[styles.financialValue, { color: (account?.unpaidRegistrationAmount || 0) > 0 ? COLORS.warning : COLORS.text }]}>
                        {formatMoney(account?.unpaidRegistrationAmount)}
                    </Text>
                </View>

                <View style={styles.financialItem}>
                    <Text style={styles.financialLabel}>Solidarité</Text>
                    <Text style={styles.financialValue}>
                        {formatMoney(account?.solidarityAmount)}
                    </Text>
                </View>
            </View>
        </View>
    );
};

export default function MemberAccountsScreen() {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    const { data: members, isLoading: loadingMembers } = useAllMembers();
    const { data: accounts, isLoading: loadingAccounts } = useMembersAccounts();

    const [searchText, setSearchText] = useState("");

    const combinedData: FinancialRowData[] = useMemo(() => {
        if (!members) return [];

        // Create a map of accounts for faster lookup
        // Assuming matching by idAccount from member or some heuristic if needed
        // The robust way is relying on backend linking, but here we can try to match logic
        // NOTE: MemberAccount doesn't explicitly have memberId in type but backend likely provides it.
        // If not, we rely on Member having 'idAccount'

        const accountMap = new Map<number, MemberAccount>();
        if (accounts) {
            accounts.forEach(acc => accountMap.set(acc.id, acc));
        }

        return members.map(member => ({
            member,
            account: accountMap.get(member.idAccount)
        }));

    }, [members, accounts]);

    const filteredData = useMemo(() => {
        if (!searchText) return combinedData;
        const lower = searchText.toLowerCase();
        return combinedData.filter(item =>
            item.member.firstname.toLowerCase().includes(lower) ||
            item.member.lastname.toLowerCase().includes(lower) ||
            item.member.phone.includes(lower)
        );
    }, [combinedData, searchText]);

    const isLoading = loadingMembers || loadingAccounts;

    return (
        <View style={styles.container}>
            <ScreenHeader
                title="Comptes Membres"
                colors={[COLORS.primary, "#3A86FF"]}
            />

            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={20} color={COLORS.textSecondary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Rechercher un membre..."
                        value={searchText}
                        onChangeText={setSearchText}
                    />
                </View>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Chargement des comptes...</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredData}
                    keyExtractor={(item) => item.member.id.toString()}
                    renderItem={({ item }) => <FinancialCard item={item} />}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Ionicons name="wallet-outline" size={48} color={COLORS.textLight} />
                            <Text style={styles.emptyText}>Aucun compte trouvé</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    searchContainer: {
        padding: SPACING.md,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.full,
        paddingHorizontal: SPACING.md,
        height: 44,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        marginLeft: SPACING.sm,
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
    },
    listContent: {
        padding: SPACING.md,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        marginTop: SPACING.md,
        color: COLORS.textSecondary,
    },
    emptyState: {
        alignItems: "center",
        padding: 40,
    },
    emptyText: {
        marginTop: SPACING.md,
        color: COLORS.textLight,
    },

    // Card Styles
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        marginBottom: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.sm,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: SPACING.sm,
    },
    avatarText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: FONT_SIZES.md,
    },
    userName: {
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        color: COLORS.text,
    },
    userPhone: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
    },
    debtBadge: {
        backgroundColor: '#FEF2F2',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#FAC7C7',
    },
    debtText: {
        color: COLORS.error,
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginBottom: SPACING.md,
    },
    financialGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    financialItem: {
        width: '48%',
        marginBottom: 4,
    },
    financialLabel: {
        fontSize: 11,
        color: COLORS.textSecondary,
        marginBottom: 2,
        textTransform: 'uppercase',
    },
    financialValue: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.text,
    },
});
