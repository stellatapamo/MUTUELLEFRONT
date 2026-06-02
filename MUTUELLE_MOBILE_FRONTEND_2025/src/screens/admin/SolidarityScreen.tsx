import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import {
  useSolidarityPayments,
  useCreateSolidarityPayment,
  useSocialFundCurrent,
  useAllSolidarityPayments,
} from "../../hooks/useSolidarity";
import { useAllMembers, useMemberFinance } from "../../hooks/useMember";
import { useCurrentSession } from "../../hooks/useSession";
import { useMutuelleConfig } from "../../hooks/useConfig";
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";
import { SolidarityPayment } from "../../types/solidarity.types";
import { Member } from "../../types/member.types";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { usePinContext } from "../../context/PinContext";
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import { handleApiError } from "../../utils/errorHandler";
import { formatCurrency } from "../../utils/formatters";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";

// Composants partagés
import { StatCard, SearchBar, EmptyState, ScreenHeader, OperationResultModal } from "../../components/ui";
import { SolidarityMemberCard, MemberWithProgress } from "../../components/solidarity";

const { height } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────

interface SolidarityStats {
  total_members: number;
  members_complete: number;
  members_partial: number;
  members_none: number;
  total_collected: number;
  total_expected: number;
  completion_rate: number;
}

// ─── Composant principal ───────────────────────────────────────────────────────

export default function SolidarityScreen() {
  const [search, setSearch] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberWithProgress | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "complete" | "partial" | "none">("all");
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const { refreshing, handleRefresh } = useGlobalRefresh();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { lockCount } = usePinContext();

  // ─── Hooks data ──────────────────────────────────────────────────────────────
  const { data: solidarityPaymentsData, isLoading: loadingSolidarity, isError: errorSolidarity } = useAllSolidarityPayments();
  const { data: currentSession, isLoading: loadingSession, isError: errorSession } = useCurrentSession();
  const { isLoading: loadingFund, isError: errorFund } = useSocialFundCurrent(currentSession || undefined);
  const { data: membersData, isLoading: loadingMembers, isError: errorMembers } = useAllMembers();
  const { data: currentConfig, isLoading: loadingConfig, isError: errorConfig } = useMutuelleConfig();
  const createSolidarityPayment = useCreateSolidarityPayment();
  const appContext = useAppContext();
  const { user } = useAuthContext();
  const adminProfile = appContext?.adminProfile;
  const adminRole = adminProfile?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  const isReadOnly = adminRole === 'PRESIDENT';
  const { memberAccounts, refreshFinancialData, accountMutuelle, globalSocialFund } = appContext;
  const { data: memberFinance } = useMemberFinance(selectedMember?.id || "");

  React.useEffect(() => {
    setShowPaymentModal(false);
    setSelectedMember(null);
  }, [lockCount]);

  // ─── Data ────────────────────────────────────────────────────────────────────
  const solidarityPayments: SolidarityPayment[] = useMemo(
    () => (Array.isArray(solidarityPaymentsData) ? solidarityPaymentsData : []),
    [solidarityPaymentsData]
  );

  const members: Member[] = useMemo(() => (Array.isArray(membersData) ? membersData : []), [membersData]);

  const montantAttendu = currentSession?.solidarityAmount || currentConfig?.solidarityFeeAmount || appContext.config?.solidarityFeeAmount || 0;

  const membersWithProgress: (MemberWithProgress & { isExempt: boolean })[] = useMemo(
    () =>
      members.map((member) => {
        let isExempt = false;
        if (member.createdAt && currentSession?.date_creation) {
          isExempt = new Date(member.createdAt).getTime() > new Date(currentSession.date_creation).getTime();
        }
        const montantPaye = member.solidarityAmount || 0;
        const effectiveMontantAttendu = isExempt ? 0 : montantAttendu;
        const montantRestant = Math.max(0, effectiveMontantAttendu - montantPaye);
        const pourcentageComplete = isExempt
          ? 100
          : effectiveMontantAttendu > 0
          ? (montantPaye / effectiveMontantAttendu) * 100
          : 0;
        const isComplete = isExempt || (montantPaye >= effectiveMontantAttendu && effectiveMontantAttendu > 0);
        return {
          id: member.id.toString(),
          firstname: member.firstname,
          lastname: member.lastname,
          email: member.email || "",
          phone: member.phone,
          isActive: member.isActive,
          montant_paye: montantPaye,
          pourcentage_complete: pourcentageComplete,
          is_complete: isComplete,
          montant_restant: montantRestant,
          isExempt,
        };
      }),
    [members, montantAttendu, currentSession?.date_creation]
  );

  const filteredMembers = useMemo(() => {
    let filtered = membersWithProgress;
    if (search.trim()) {
      filtered = filtered.filter((m) =>
        [`${m.firstname} ${m.lastname}`, m.id, m.email, m.phone].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase())
      );
    }
    switch (filterStatus) {
      case "complete": filtered = filtered.filter((m) => m.is_complete); break;
      case "partial": filtered = filtered.filter((m) => !m.is_complete && m.montant_paye > 0); break;
      case "none": filtered = filtered.filter((m) => m.montant_paye === 0); break;
    }
    return filtered.sort((a, b) => {
      if (a.is_complete !== b.is_complete) return a.is_complete ? 1 : -1;
      return `${a.firstname} ${a.lastname}`.localeCompare(`${b.firstname} ${b.lastname}`);
    });
  }, [membersWithProgress, search, filterStatus]);

  const stats: SolidarityStats = useMemo(() => {
    const totalCollected = membersWithProgress.reduce((s, m) => s + m.montant_paye, 0);
    const totalExpected = membersWithProgress.length * montantAttendu;
    return {
      total_members: membersWithProgress.length,
      members_complete: membersWithProgress.filter((m) => m.is_complete).length,
      members_partial: membersWithProgress.filter((m) => !m.is_complete && m.montant_paye > 0).length,
      members_none: membersWithProgress.filter((m) => m.montant_paye === 0).length,
      total_collected: totalCollected,
      total_expected: totalExpected,
      completion_rate: totalExpected > 0 ? (totalCollected / totalExpected) * 100 : 0,
    };
  }, [membersWithProgress, montantAttendu]);

  const totalSocialFund = accountMutuelle?.solidarityAmount ?? globalSocialFund ?? 0;

  // ─── Actions ──────────────────────────────────────────────────────────────────
  const handleMemberPress = (member: MemberWithProgress) => {
    if (isReadOnly) {
      Alert.alert("Mode Consultation", "En tant que Président, vous avez uniquement un accès en lecture seule.");
      return;
    }
    if ((member as any).isExempt) {
      Alert.alert("Membre Exempté", "Ce membre s'est inscrit après le début de la session.\nIl est exempté de payer la solidarité pour cette session.", [{ text: "Compris" }]);
      return;
    }
    if (member.is_complete) return;
    setSelectedMember(member);
    setPaymentAmount(member.montant_restant > 0 ? member.montant_restant.toString() : "");
    setPaymentNotes("");
    setShowPaymentModal(true);
  };

  const handleCreatePayment = () => {
    if (!selectedMember) return Alert.alert("Erreur", "Aucun membre sélectionné.");
    if (!paymentAmount.trim() || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0)
      return Alert.alert("Erreur", "Veuillez saisir un montant valide.");
    if (!currentSession?.id) return Alert.alert("Erreur", "Aucune session courante.");
    const montant = Number(paymentAmount);
    if (montant > montantAttendu) {
      return Alert.alert("Montant trop élevé", `Maximum autorisé: ${formatCurrency(montantAttendu)}`);
    }
    const nouveauReste = Math.max(0, selectedMember.montant_restant - montant);
    setConfirmationData({
      type: "SOLIDARITE",
      amount: montant,
      memberName: `${selectedMember.firstname} ${selectedMember.lastname}`,
      memberId: selectedMember.id,
      sessionName: currentSession.name || currentSession.nom,
      date: new Date(),
      details: [
        { label: "Montant à verser", value: formatCurrency(montant), isImportant: true },
        { label: "Attendu par membre", value: formatCurrency(montantAttendu) },
        { label: "Reste à payer", value: formatCurrency(nouveauReste) },
        { label: "Note", value: paymentNotes || "Aucune" },
      ],
    });
    setShowConfirmationModal(true);
  };

  const createPayment = async () => {
    if (!selectedMember || !currentSession?.id) return;
    const montant = Number(paymentAmount);
    const memberName = `${selectedMember.firstname} ${selectedMember.lastname}`;
    try {
      await createSolidarityPayment.mutateAsync({
        membre: selectedMember.id,
        session: currentSession.id,
        montant,
        notes: paymentNotes.trim(),
      });
      queryClient.invalidateQueries({ queryKey: ["all-members"] });
      await refreshFinancialData();
      setShowConfirmationModal(false);
      setShowPaymentModal(false);
      setSelectedMember(null);
      setPaymentAmount("");
      setPaymentNotes("");
      setResultModal({
        visible: true,
        type: 'success',
        title: 'Solidarité enregistrée !',
        message: `Le paiement de solidarité de ${formatCurrency(montant)} a bien été effectué pour ${memberName}.`,
      });
    } catch (error: any) {
      setShowConfirmationModal(false);
      setResultModal({
        visible: true,
        type: 'error',
        title: 'Paiement impossible',
        message: error?.userFriendlyMessage || "Impossible d'effectuer ce paiement de solidarité.",
      });
    }
  };

  const closeModal = () => {
    setShowPaymentModal(false);
    setSelectedMember(null);
    setPaymentAmount("");
    setPaymentNotes("");
  };

  const isLoading = loadingSolidarity || loadingMembers || loadingSession || loadingFund;
  const hasError = errorSolidarity || errorMembers || errorSession || errorFund;

  const FILTER_OPTS = [
    { key: "all", label: "Tous", count: stats.total_members },
    { key: "complete", label: "Complets", count: stats.members_complete },
    { key: "partial", label: "Partiels", count: stats.members_partial },
    { key: "none", label: "Aucun", count: stats.members_none },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={[{ key: "content" }]}
        keyExtractor={(i) => i.key}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        showsVerticalScrollIndicator={false}
        renderItem={() => (
          <View>
            {/* Header */}
            <ScreenHeader
              title="Gestion des Solidarités"
              subtitle={`Session: ${currentSession?.name || currentSession?.nom || "—"}`}
              colors={["#064E3B", "#059669"]}
            >
              <View style={styles.statsRow}>
                <View style={styles.statInfoItem}>
                  <Text style={styles.statInfoValue}>{stats.total_members}</Text>
                  <Text style={styles.statInfoLabel}>Membres</Text>
                </View>
                <View style={styles.statInfoItem}>
                  <Text style={styles.statInfoValue}>{Math.round(stats.completion_rate)}%</Text>
                  <Text style={styles.statInfoLabel}>Collecte</Text>
                </View>
              </View>
            </ScreenHeader>

            {isReadOnly && (
              <View style={styles.readOnlyBanner}>
                <Ionicons name="eye" size={16} color="#E63946" />
                <Text style={styles.readOnlyBannerText}>Mode Consultation (Lecture seule)</Text>
              </View>
            )}

            {/* Cards fonds social */}
            <View style={styles.fundSection}>
              <View style={styles.fundCard}>
                <LinearGradient colors={["#10B981", "#059669"]} style={styles.fundBadge}>
                  <Ionicons name="heart" size={24} color="white" />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fundLabel}>Fonds Social Disponible</Text>
                  <Text style={styles.fundAmount}>{formatCurrency(totalSocialFund)}</Text>
                  <Text style={styles.fundSubtitle}>Somme de toutes les solidarités payées</Text>
                </View>
              </View>
              <View style={styles.miniStatsRow}>
                <View style={{ flex: 1 }}>
                  <StatCard title="Soldés" value={stats.members_complete.toString()} icon="checkmark-done-circle" color={COLORS.success} subtitle="Paiement complet" />
                </View>
                <View style={{ flex: 1 }}>
                  <StatCard title="En attente" value={(stats.members_partial + stats.members_none).toString()} icon="alert-circle" color={COLORS.warning} subtitle="Partiels / Aucun" />
                </View>
              </View>
            </View>

            {/* Search + Filtres */}
            <View style={styles.searchSection}>
              <Text style={styles.sectionTitle}>Membres ({filteredMembers.length})</Text>
              <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher un membre..." style={{ marginVertical: SPACING.sm }} />
              <View style={styles.filtersRow}>
                {FILTER_OPTS.map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.filterBtn, filterStatus === f.key && styles.filterBtnActive]}
                    onPress={() => setFilterStatus(f.key as any)}
                  >
                    <Text style={[styles.filterText, filterStatus === f.key && { color: "white" }]}>
                      {f.label} ({f.count})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Liste membres */}
            {isLoading ? (
              <EmptyState type="loading" title="Chargement..." />
            ) : hasError ? (
              <EmptyState type="error" title="Erreur de chargement" message="Impossible de charger les données." onRetry={handleRefresh} />
            ) : filteredMembers.length === 0 ? (
              <EmptyState icon="people-outline" title="Aucun membre trouvé" message={search ? "Aucun résultat." : "Aucun membre disponible."} />
            ) : (
              <View style={styles.listContainer}>
                {filteredMembers.map((member) => (
                  <View key={member.id} style={{ marginBottom: SPACING.sm }}>
                    <SolidarityMemberCard member={member} montantAttendu={montantAttendu} onPress={() => handleMemberPress(member)} />
                  </View>
                ))}
                <View style={{ height: SPACING.xxl }} />
              </View>
            )}
          </View>
        )}
      />

      {/* Modal paiement */}
      <Modal visible={showPaymentModal} animationType="slide" transparent statusBarTranslucent>
        <BlurView intensity={30} style={StyleSheet.absoluteFillObject} tint="dark" />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { maxHeight: height * 0.9 }]}>
            <LinearGradient colors={["#064E3B", "#059669"]} style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Ionicons name="card" size={24} color="white" />
                <Text style={styles.modalTitle}>Paiement Solidarité</Text>
              </View>
              <TouchableOpacity onPress={closeModal} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView style={{ padding: SPACING.lg }} keyboardShouldPersistTaps="handled">
              {selectedMember && (
                <>
                  {/* Info membre */}
                  <View style={styles.memberInfoCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.memberInfoName}>{selectedMember.firstname} {selectedMember.lastname}</Text>
                      <Text style={styles.memberInfoMeta}>ID: {selectedMember.id} • Restant: {formatCurrency(selectedMember.montant_restant)}</Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusBadgeText}>{selectedMember.montant_paye > 0 ? "PARTIEL" : "À PAYER"}</Text>
                    </View>
                  </View>

                  {/* Montant attendu */}
                  <View style={styles.expectedAmount}>
                    <Text style={styles.expectedLabel}>Montant de solidarité attendu</Text>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: SPACING.sm }}>
                      <Text style={styles.expectedValue}>{formatCurrency(montantAttendu)}</Text>
                      {selectedMember.montant_paye > 0 && (
                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.textSecondary }}>Déjà payé</Text>
                          <Text style={{ fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.warning }}>{formatCurrency(selectedMember.montant_paye)}</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Saisie */}
                  <Text style={styles.inputLabel}>Montant à verser (FCFA) *</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="wallet" size={20} color={COLORS.textSecondary} style={{ marginRight: SPACING.sm }} />
                    <TextInput
                      style={styles.textInput}
                      value={paymentAmount}
                      onChangeText={setPaymentAmount}
                      placeholder={`Max: ${formatCurrency(montantAttendu)}`}
                      keyboardType="numeric"
                      editable={!createSolidarityPayment.isPending}
                    />
                  </View>
                  {paymentAmount && Number(paymentAmount) > montantAttendu ? (
                    <Text style={{ fontSize: 11, color: COLORS.error, marginTop: 4, fontWeight: FONT_WEIGHTS.semibold }}>
                      ❌ Le montant dépasse le maximum ({formatCurrency(montantAttendu)})
                    </Text>
                  ) : (
                    <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 4 }}>Maximum autorisé: {formatCurrency(montantAttendu)}</Text>
                  )}

                  <Text style={[styles.inputLabel, { marginTop: SPACING.md }]}>Notes (optionnel)</Text>
                  <View style={[styles.inputWrapper, { height: 100, alignItems: "flex-start", paddingTop: SPACING.sm }]}>
                    <TextInput
                      style={[styles.textInput, { height: "100%" }]}
                      value={paymentNotes}
                      onChangeText={setPaymentNotes}
                      placeholder="Mode de paiement, référence, etc."
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      editable={!createSolidarityPayment.isPending}
                    />
                  </View>
                </>
              )}

              <TouchableOpacity
                style={[styles.submitBtn, (createSolidarityPayment.isPending || !paymentAmount || Number(paymentAmount) > montantAttendu) && { opacity: 0.6 }]}
                onPress={handleCreatePayment}
                disabled={createSolidarityPayment.isPending || !paymentAmount || Number(paymentAmount) > montantAttendu}
              >
                <LinearGradient colors={createSolidarityPayment.isPending ? [COLORS.textLight, COLORS.textLight] : ["#064E3B", "#059669"]} style={styles.submitBtnGradient}>
                  {createSolidarityPayment.isPending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done" size={22} color="white" />
                      <Text style={styles.submitBtnText}>Confirmer le Paiement</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={closeModal} disabled={createSolidarityPayment.isPending}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={createPayment}
        onCancel={() => setShowConfirmationModal(false)}
        loading={createSolidarityPayment.isPending}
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

  // Header
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xxl, paddingBottom: SPACING.xl, borderBottomLeftRadius: BORDER_RADIUS.xxl, borderBottomRightRadius: BORDER_RADIUS.xxl },
  headerTop: { flexDirection: "row", alignItems: "center", marginBottom: SPACING.xl },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  headerTitle: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.bold, color: "white" },
  headerSubtitle: { fontSize: FONT_SIZES.sm, color: "rgba(255,255,255,0.8)" },
  statsRow: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  statInfoItem: { alignItems: "center", flex: 1 },
  statInfoValue: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold, color: "white" },
  statInfoLabel: { fontSize: FONT_SIZES.xs, color: "rgba(255,255,255,0.7)", textTransform: "uppercase", marginTop: 2 },

  // Fund
  fundSection: { paddingHorizontal: SPACING.lg, marginTop: -SPACING.xl },
  fundCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.md, flexDirection: "row", alignItems: "center", elevation: 5, borderWidth: 1, borderColor: COLORS.border },
  fundBadge: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  fundLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: FONT_WEIGHTS.semibold, textTransform: "uppercase" },
  fundAmount: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text, marginVertical: 2 },
  fundSubtitle: { fontSize: 10, color: COLORS.textLight },
  miniStatsRow: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.sm },

  // Search
  searchSection: { paddingHorizontal: SPACING.lg, marginTop: SPACING.xl },
  sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text },
  filtersRow: { flexDirection: "row", gap: SPACING.sm, flexWrap: "wrap", marginTop: SPACING.xs },
  filterBtn: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: BORDER_RADIUS.full, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  filterBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: FONT_SIZES.xs + 1, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.text },

  // List
  listContainer: { paddingHorizontal: SPACING.lg, marginTop: SPACING.lg },

  // Modal
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContainer: { backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.xxl, height: "85%", width: "94%", overflow: "hidden" },
  modalHeader: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xl, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold, color: "white" },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },

  // Form
  memberInfoCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#10B98105", padding: SPACING.md, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: "#10B981", marginBottom: SPACING.md },
  memberInfoName: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text },
  memberInfoMeta: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  statusBadge: { backgroundColor: "#05966930", paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: BORDER_RADIUS.md },
  statusBadgeText: { fontSize: 11, fontWeight: FONT_WEIGHTS.bold, color: "#059669" },
  expectedAmount: { backgroundColor: "#10B98110", borderRadius: BORDER_RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: "#10B981", marginBottom: SPACING.md },
  expectedLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: FONT_WEIGHTS.semibold },
  expectedValue: { fontSize: FONT_SIZES.xl + 4, fontWeight: FONT_WEIGHTS.bold, color: "#059669" },
  inputLabel: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.text, marginBottom: SPACING.xs },
  inputWrapper: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.lg, paddingHorizontal: SPACING.md, height: 56 },
  textInput: { flex: 1, fontSize: FONT_SIZES.md, color: COLORS.text },

  // Buttons
  submitBtn: { marginTop: SPACING.md, borderRadius: BORDER_RADIUS.lg, overflow: "hidden", elevation: 4 },
  submitBtnGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: SPACING.md, gap: 10 },
  submitBtnText: { color: "white", fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold },
  cancelBtn: { alignItems: "center", paddingVertical: SPACING.md, marginTop: SPACING.xs },
  cancelBtnText: { color: COLORS.textSecondary, fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold },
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