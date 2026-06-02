import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  RefreshControl,
  ScrollView,
  FlatList,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSavings, useCreateSaving } from "../../hooks/useSaving";
import { useAllMembers, useMemberFinance } from "../../hooks/useMember";
import { useCurrentSession } from "../../hooks/useSession";
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";
import { SavingTransaction } from "../../types/saving.types";
import { useNavigation } from "@react-navigation/native";
import { usePinContext } from "../../context/PinContext";
import { formatCurrency } from "../../utils/formatters";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";
import RefreshButton from "../../components/RefreshButton";
import { OperationResultModal } from "../../components/ui";

// Composants partagés
import { StatCard, SearchBar, EmptyState } from "../../components/ui";
import { MemberSavingsCard, MemberSavings, MemberDetailModal, SavingsOperationModal } from "../../components/savings";

const { height } = Dimensions.get("window");

// ─── Config ────────────────────────────────────────────────────────────────────

const PRIMARY_COLOR = "#B5179E";
const PRIMARY_GRADIENT: [string, string] = [PRIMARY_COLOR, "#F72585"];

const TABS = [
  { key: "members", title: "Membres", icon: "people" },
  { key: "transactions", title: "Transactions", icon: "receipt" },
  { key: "stats", title: "Stats", icon: "stats-chart" },
] as const;

type TabKey = typeof TABS[number]["key"];
type SavingType = "DEPOT" | "RETRAIT";

// ─── Composant principal ───────────────────────────────────────────────────────

export default function SavingsScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>("members");
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMemberDetail, setShowMemberDetail] = useState(false);
  const [savingType, setSavingType] = useState<SavingType>("DEPOT");
  const [selectedMember, setSelectedMember] = useState<MemberSavings | null>(null);
  const [selectedMemberDetail, setSelectedMemberDetail] = useState<MemberSavings | null>(null);
  const [savingAmount, setSavingAmount] = useState("");
  const [savingNotes, setSavingNotes] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const navigation = useNavigation();
  const { lockCount } = usePinContext();

  // ─── Hooks data ──────────────────────────────────────────────────────────────
  const { data: savingsData, isLoading: loadingSavings, isError: errorSavings, refetch: refetchSavings } = useSavings();
  const { data: membersData, isLoading: loadingMembers, isError: errorMembers, refetch: refetchMembers } = useAllMembers();
  const { data: currentSession } = useCurrentSession();

  // ─── Un seul appel useAppContext ─────────────────────────────────────────────
  const appContext = useAppContext();
  const { accountMutuelle, memberAccounts, refreshFinancialData } = appContext;

  const { user } = useAuthContext();
  const adminProfile = (appContext as any)?.adminProfile;
  const adminRole = adminProfile?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  const isReadOnly = adminRole === 'PRESIDENT';

  const createSaving = useCreateSaving();
  const { data: memberFinance, isLoading: loadingFinance } = useMemberFinance(
    selectedMember?.id?.toString() || selectedMemberDetail?.id?.toString() || ""
  );

  React.useEffect(() => {
    setShowAddModal(false);
    setShowMemberDetail(false);
  }, [lockCount]);

  // ─── Data ────────────────────────────────────────────────────────────────────
  const savings: SavingTransaction[] = useMemo(() => (Array.isArray(savingsData) ? savingsData : []), [savingsData]);

  const memberSavings: MemberSavings[] = useMemo(() => {
    const rawMembers = Array.isArray(membersData) ? membersData : (membersData as any)?.data || (membersData as any)?.content || [];

    return rawMembers.map((m: any) => {
      const acc = memberAccounts?.find((a) => Number(a.memberId) === Number(m.id));
      const totalEpargne = acc ? Number(acc.savingAmount || 0) : Number(m.savingAmount || 0);

      const memberTransactions = savings.filter(s =>
        s.membre === m.id ||
        (s.membre_info && s.membre_info.id === m.id)
      );

      const totalDepots = memberTransactions
        .filter(s => s.type_transaction === "DEPOT")
        .reduce((sum, s) => sum + Number(s.montant), 0);

      const totalRetraits = memberTransactions
        .filter(s => s.type_transaction === "RETRAIT" || s.type_transaction === "RETRAIT_PRET")
        .reduce((sum, s) => sum + Number(s.montant), 0);

      const latestTransaction = memberTransactions.length > 0
        ? memberTransactions.sort((a, b) =>
          new Date(b.date_transaction || 0).getTime() - new Date(a.date_transaction || 0).getTime()
        )[0]
        : null;

      return {
        id: m.id?.toString(),
        numero_membre: m.id?.toString(),
        nom_complet: `${m.firstname} ${m.lastname}`,
        email: m.email || "",
        statut: m.isActive ? "ACTIF" : "INACTIF",
        total_epargne: totalEpargne,
        total_depots: totalDepots > 0 ? totalDepots : totalEpargne,
        total_retraits: totalRetraits,
        nombre_transactions: memberTransactions.length,
        derniere_transaction: latestTransaction?.date_transaction,
      };
    });
  }, [membersData, memberAccounts, savings]);

  const filteredMembers: MemberSavings[] = useMemo(() => {
    const list = !search.trim()
      ? memberSavings
      : memberSavings.filter((m) =>
        [m.nom_complet, m.numero_membre, m.email].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase())
      );
    return [...list].sort((a, b) => a.nom_complet.toLowerCase().localeCompare(b.nom_complet.toLowerCase()));
  }, [memberSavings, search]);

  const filteredTransactions: SavingTransaction[] = useMemo(() => {
    if (!search.trim()) return savings;
    return savings.filter((s) => {
      const nom = s.membre_info ? `${s.membre_info.firstname} ${s.membre_info.lastname}` : s.memberFullName || "";
      return [nom, s.notes, s.session_nom].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase());
    });
  }, [savings, search]);

  const totalEpargne = useMemo(() => memberSavings.reduce((s, m) => s + m.total_epargne, 0), [memberSavings]);
  const totalDepots = useMemo(() => memberSavings.reduce((s, m) => s + m.total_depots, 0), [memberSavings]);
  const totalRetraits = useMemo(() => memberSavings.reduce((s, m) => s + m.total_retraits, 0), [memberSavings]);

  // ─── Actions ──────────────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchSavings(), refetchMembers()]);
    } catch { }
    setRefreshing(false);
  };

  const handleAddSaving = (member: MemberSavings, type: SavingType) => {
    if (isReadOnly) {
      Alert.alert("Mode Consultation", "En tant que Président, vous avez uniquement un accès en lecture seule.");
      return;
    }
    setSelectedMember(member);
    setSavingType(type);
    setSavingAmount("");
    setSavingNotes("");
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setSelectedMember(null);
    setSavingAmount("");
    setSavingNotes("");
  };

  const handleCreateSaving = (amount: number, notes: string) => {
    if (!selectedMember) return Alert.alert("Erreur", "Aucun membre sélectionné.");
    const montant = amount;
    if (savingType === "RETRAIT") {
      if (montant > selectedMember.total_epargne) return Alert.alert("Épargne insuffisante", "Vous ne pouvez pas retirer plus que votre épargne.");
      const tresor = accountMutuelle?.savingAmount ?? 0;
      if (montant > tresor) return Alert.alert("Trésor insuffisant", `Liquidités: ${formatCurrency(tresor)}`);
    }
    const nouveauTotal = savingType === "DEPOT"
      ? selectedMember.total_epargne + montant
      : selectedMember.total_epargne - montant;
    setSavingAmount(amount.toString());
    setSavingNotes(notes);
    setConfirmationData({
      type: savingType,
      amount: montant,
      memberName: selectedMember.nom_complet,
      memberId: selectedMember.id,
      sessionName: currentSession?.name || currentSession?.nom,
      date: new Date(),
      details: [
        { label: savingType === "DEPOT" ? "Montant du dépôt" : "Montant du retrait", value: formatCurrency(montant), isImportant: true },
        { label: "Épargne actuelle", value: formatCurrency(selectedMember.total_epargne) },
        { label: "Épargne après", value: formatCurrency(nouveauTotal) },
        { label: "Note", value: notes || "Aucune" },
      ],
    });
    setShowConfirmationModal(true);
  };

  const handleConfirmSaving = async () => {
    if (!selectedMember || !currentSession?.id) return;
    const montant = Number(savingAmount);
    const isDepot = savingType === "DEPOT";
    try {
      await createSaving.mutateAsync({
        membre: selectedMember.id,
        session: currentSession.id,
        type_transaction: savingType as "DEPOT" | "RETRAIT",
        montant,
        notes: savingNotes.trim(),
      });
      await Promise.all([refetchSavings(), refetchMembers(), refreshFinancialData()]);
      closeAddModal();
      setShowConfirmationModal(false);
      setResultModal({
        visible: true,
        type: 'success',
        title: isDepot ? 'Dépôt enregistré !' : 'Retrait effectué !',
        message: `Le ${isDepot ? 'dépôt' : 'retrait'} de ${formatCurrency(montant)} a bien été enregistré pour ${selectedMember.nom_complet}.`,
      });
    } catch (error: any) {
      setShowConfirmationModal(false);
      const msg = error?.userFriendlyMessage || "Impossible d'effectuer cette opération.";
      setResultModal({
        visible: true,
        type: 'error',
        title: isDepot ? 'Dépôt impossible' : 'Retrait impossible',
        message: msg,
      });
    }
  };

  const isLoading = loadingSavings || loadingMembers;
  const hasError = errorSavings || errorMembers;

  // ─── Tab Content ──────────────────────────────────────────────────────────────
  const renderTabContent = () => {
    if (isLoading) return <EmptyState type="loading" title="Chargement..." accentColor={PRIMARY_COLOR} />;
    if (hasError) return <EmptyState type="error" title="Erreur de chargement" message="Impossible de charger les données." onRetry={handleRefresh} accentColor={PRIMARY_COLOR} />;

    switch (activeTab) {
      case "members":
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Opérations sur les Membres</Text>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher un membre..." style={{ marginBottom: SPACING.md }} />
            {filteredMembers.length === 0 ? (
              <EmptyState icon="people-outline" title="Aucun membre trouvé" message="Aucun résultat." accentColor={PRIMARY_COLOR} />
            ) : (
              <View>
                {filteredMembers.map((member) => (
                  <View key={member.id} style={{ marginBottom: SPACING.sm }}>
                    <MemberSavingsCard
                      member={member}
                      onPress={() => {
                        setSelectedMemberDetail(member);
                        setShowMemberDetail(true);
                      }}
                      onAddSaving={() => handleAddSaving(member, "DEPOT")}
                      onRemoveSaving={() => handleAddSaving(member, "RETRAIT")}
                      isReadOnly={isReadOnly}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        );

      case "transactions":
        return (
          <View style={styles.tabContent}>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher une transaction..." style={{ marginBottom: SPACING.md }} />
            {filteredTransactions.length === 0 ? (
              <EmptyState icon="receipt-outline" title="Aucune transaction" message="Aucune transaction d'épargne enregistrée." accentColor={PRIMARY_COLOR} />
            ) : (
              <View>
                <Text style={styles.sectionTitle}>Historique des Transactions ({filteredTransactions.length})</Text>
                {filteredTransactions.map((t) => (
                  <View
                    key={t.id}
                    style={[
                      styles.transactionCard,
                      { borderLeftColor: t.type_transaction === "RETRAIT_PRET" ? COLORS.error : COLORS.success },
                    ]}
                  >
                    <View
                      style={[
                        styles.transactionIcon,
                        { backgroundColor: t.type_transaction === "RETRAIT_PRET" ? `${COLORS.error}14` : `${COLORS.success}14` },
                      ]}
                    >
                      <Ionicons
                        name={t.type_transaction === "RETRAIT_PRET" ? "arrow-down" : "arrow-up"}
                        size={18}
                        color={t.type_transaction === "RETRAIT_PRET" ? COLORS.error : COLORS.success}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={styles.transactionName}>
                          {t.membre_info ? `${t.membre_info.firstname} ${t.membre_info.lastname}` : t.memberFullName || "Membre"}
                        </Text>
                        <Text style={[styles.transactionAmount, { color: t.type_transaction === "RETRAIT_PRET" ? COLORS.error : COLORS.success }]}>
                          {formatCurrency(t.montant)}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={styles.transactionMeta}>{t.session_nom || "Session"}</Text>
                        <Text style={styles.transactionDate}>
                          {t.date_transaction ? new Date(t.date_transaction).toLocaleDateString("fr-FR") : "—"}
                        </Text>
                      </View>
                      {t.notes && <Text style={styles.transactionNotes} numberOfLines={1}>{t.notes}</Text>}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        );

      case "stats":
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Résumé et Statistiques</Text>
            <StatCard title="Total membres avec épargne" value={memberSavings.length.toString()} icon="people" color={PRIMARY_COLOR} />
            <StatCard title="Total épargne" value={formatCurrency(totalEpargne)} icon="wallet" color={COLORS.primary} />
            <StatCard title="Total dépôts" value={formatCurrency(totalDepots)} icon="arrow-up-circle" color={COLORS.success} />
            <StatCard title="Total retraits" value={formatCurrency(totalRetraits)} icon="arrow-down-circle" color={COLORS.error} />
            <StatCard title="Total transactions" value={savings.length.toString()} icon="receipt" color={COLORS.warning} subtitle="Toutes sessions confondues" />
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#B5179E" />
      <View style={styles.dashboardHeader}>
        <LinearGradient
          colors={['#B5179E', '#A855F7']}
          style={styles.headerGradientBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="wallet-outline" size={28} color="#FFF" />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Gestion des Épargnes</Text>
              <Text style={styles.headerSubtitle}>Session: {currentSession?.name || currentSession?.nom || "—"}</Text>
            </View>
            <RefreshButton onRefresh={handleRefresh} refreshing={refreshing} />
          </View>
        </LinearGradient>
      </View>

      {isReadOnly && (
        <View style={styles.readOnlyBanner}>
          <Ionicons name="eye" size={16} color="#E63946" />
          <Text style={styles.readOnlyBannerText}>Mode Consultation (Lecture seule)</Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, activeTab === tab.key && styles.tabButtonActive]}
              onPress={() => { setActiveTab(tab.key); setSearch(""); }}
            >
              <Ionicons name={tab.icon as any} size={18} color={activeTab === tab.key ? PRIMARY_COLOR : COLORS.textSecondary} />
              <Text style={[styles.tabButtonText, activeTab === tab.key && styles.tabButtonTextActive]}>{tab.title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab content */}
      <FlatList
        data={[{ key: "content" }]}
        keyExtractor={(i) => i.key}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        renderItem={() => renderTabContent()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      />

      <SavingsOperationModal
        visible={showAddModal}
        savingType={savingType}
        member={selectedMember}
        tresor={accountMutuelle?.savingAmount ?? 0}
        loadingData={loadingFinance}
        onClose={closeAddModal}
        onSubmit={handleCreateSaving}
      />

      <MemberDetailModal
        visible={showMemberDetail}
        member={selectedMemberDetail}
        memberFinance={memberFinance}
        onClose={() => setShowMemberDetail(false)}
        onAddDeposit={(m) => handleAddSaving(m, "DEPOT")}
        onAddWithdrawal={(m) => handleAddSaving(m, "RETRAIT")}
        isReadOnly={isReadOnly}
      />

      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={handleConfirmSaving}
        onCancel={() => setShowConfirmationModal(false)}
        loading={createSaving.isPending}
      />

      <OperationResultModal
        visible={resultModal.visible}
        type={resultModal.type}
        title={resultModal.title}
        message={resultModal.message}
        onClose={() => setResultModal(prev => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  dashboardHeader: {
    width: '100%',
    backgroundColor: COLORS.background,
  },
  headerGradientBg: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 5 : 25,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    shadowColor: '#B5179E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },

  tabContainer: {
    backgroundColor: COLORS.background,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    zIndex: 10,
  },
  tabScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabButtonActive: {
    backgroundColor: PRIMARY_COLOR + "15",
    borderColor: PRIMARY_COLOR,
  },
  tabButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabButtonTextActive: {
    color: PRIMARY_COLOR,
  },

  tabContent: { padding: SPACING.md },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },

  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    elevation: 2,
  },
  transactionIcon: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.sm + 2,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
  },
  transactionName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text,
    flex: 1,
  },
  transactionAmount: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold },
  transactionMeta: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  transactionDate: { fontSize: FONT_SIZES.xs, color: COLORS.textLight },
  transactionNotes: { fontSize: 10, color: COLORS.textLight, marginTop: 2, fontStyle: "italic" },

  readOnlyBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(230, 57, 70, 0.1)",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(230, 57, 70, 0.2)",
    gap: 8,
  },
  readOnlyBannerText: {
    color: "#E63946",
    fontSize: 13,
    fontWeight: "600",
  },
});