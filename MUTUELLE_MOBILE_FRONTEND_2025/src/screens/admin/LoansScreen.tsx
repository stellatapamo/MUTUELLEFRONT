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
  StatusBar,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useLoans, useCreateLoan, useCreateRepayment, useRepayments } from "../../hooks/useLoan";
import { useAllMembers, useMemberFinance } from "../../hooks/useMember";
import { useCurrentSession } from "../../hooks/useSession";
import { useMutuelleConfig } from "../../hooks/useConfig";
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import { usePinContext } from "../../context/PinContext";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS, GOLDEN_THEME } from "../../constants/config";
import { Loan, Repayment, LoanStatus } from "../../types/loan.types";
import { Member } from "../../types/member.types";
import { useNavigation } from "@react-navigation/native";
import { useAdminDashboard } from "../../hooks/useDashboard";
import { handleApiErrorWithToast } from "../../utils/errorHandler";
import { formatCurrency } from "../../utils/formatters";
import { BorrowingCeilingIntervals } from "../../components/BorrowingCeilingIntervals";
import RefreshButton from "../../components/RefreshButton";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";
import { ScreenHeader, OperationResultModal } from "../../components/ui";

// Composants partagés
import { StatCard, SearchBar, EmptyState } from "../../components/ui";
import { LoanCard, LoanWithStats, RepaymentCard } from "../../components/loans";

const { width, height } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────

interface LoansStats {
  total_loans: number;
  active_loans: number;
  completed_loans: number;
  total_amount_lent: number;
  total_amount_repaid: number;
  total_amount_outstanding: number;
  average_repayment_rate: number;
}

interface TabConfig {
  key: "overview" | "active" | "completed" | "repayments";
  title: string;
  icon: string;
  color: string;
}

const TABS: TabConfig[] = [
  { key: "active", title: "En cours", icon: "hourglass", color: GOLDEN_THEME.secondary },
  { key: "overview", title: "Stats", icon: "stats-chart", color: GOLDEN_THEME.primary },
  { key: "completed", title: "Finis", icon: "checkmark-circle", color: COLORS.success },
];

// ─── Composant principal ───────────────────────────────────────────────────────

export default function LoansScreen() {
  const [activeTab, setActiveTab] = useState<"overview" | "active" | "completed" | "repayments">("active");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRepaymentModal, setShowRepaymentModal] = useState(false);
  const [showLoanDetailModal, setShowLoanDetailModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanWithStats | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [loanAmount, setLoanAmount] = useState("");
  const [loanNotes, setLoanNotes] = useState("");
  const [repaymentAmount, setRepaymentAmount] = useState("");
  const [repaymentNotes, setRepaymentNotes] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [confirmAction, setConfirmAction] = useState<"loan" | "repayment">("loan");
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const navigation = useNavigation();
  const { lockCount } = usePinContext();

  // ─── Hooks data ──────────────────────────────────────────────────────────────
  const { data: loansData, isLoading: loadingLoans, isError: errorLoans, refetch: refetchLoans } = useLoans();
  const { data: repaymentsData, isLoading: loadingRepayments, refetch: refetchRepayments } = useRepayments();
  const { data: allMembersData, isLoading: loadingMembers, isError: errorMembers } = useAllMembers();
  const { data: currentSession, isLoading: loadingSession, isError: errorSession } = useCurrentSession();
  const { data: dashboardData } = useAdminDashboard();
  const { data: currentConfig } = useMutuelleConfig();
  const appContextData = useAppContext();
  const { memberAccounts, borrowingCeilingIntervals, accountMutuelle, typeAssistance, refreshFinancialData } = appContextData;
  const { user } = useAuthContext();
  const adminRole = (appContextData as any)?.adminProfile?.role || user?.role || 'MEMBRE';
  const isReadOnly = adminRole === 'PRESIDENT';
  const createLoan = useCreateLoan();
  const createRepayment = useCreateRepayment();
  const { data: memberFinance, isLoading: loadingFinance } = useMemberFinance(selectedMember?.id?.toString() || "");

  // Fermer les modals si verrouillement
  React.useEffect(() => {
    setShowCreateModal(false);
    setShowRepaymentModal(false);
    setShowLoanDetailModal(false);
  }, [lockCount]);

  // ─── Data normalization ───────────────────────────────────────────────────────
  const loans: Loan[] = useMemo(() => (Array.isArray(loansData) ? loansData : []), [loansData]);

  const members: Member[] = useMemo(() => {
    if (!allMembersData) return [];
    return allMembersData.filter((m) => {
      if (!m.isActive) return false;
      const acc = memberAccounts?.find((a) => Number(a.memberId) === Number(m.id));
      const savingBalance = acc ? Number(acc.savingAmount || 0) : Number(m.savingAmount || 0);
      const borrowBalance = acc ? Number(acc.borrowAmount || 0) : Number(m.borrowAmount || 0);
      return savingBalance > 0 && borrowBalance === 0;
    });
  }, [allMembersData, memberAccounts]);

  const calculateMaxLoanAmount = (memberSavings: number) => {
    if (!borrowingCeilingIntervals || borrowingCeilingIntervals.length === 0) {
      return { maxAmount: memberSavings * 3, multiplier: 3, reason: "Fallback (3x)" };
    }
    const interval = borrowingCeilingIntervals.find(
      (i) => memberSavings >= i.minEpargne && (i.maxEpargne === null || memberSavings <= i.maxEpargne)
    );
    if (!interval) return { maxAmount: 0, multiplier: 0, reason: "Aucun intervalle correspondant" };
    let calculatedMax = memberSavings * interval.multiplier;
    if (interval.maxPlafond !== null && calculatedMax > interval.maxPlafond) {
      calculatedMax = interval.maxPlafond;
    }
    return {
      maxAmount: calculatedMax,
      multiplier: interval.multiplier,
      reason: `${interval.multiplier}x (Max: ${interval.maxPlafond ? formatCurrency(interval.maxPlafond) : "Illimité"})`,
    };
  };

  const loansWithStats: LoanWithStats[] = useMemo(() => {
    const loansByMember = new Map<number, Loan[]>();
    loans.forEach((loan) => {
      const memberId = Number(loan.membre_info?.id || loan.membre_numero || 0);
      if (memberId > 0) {
        if (!loansByMember.has(memberId)) loansByMember.set(memberId, []);
        loansByMember.get(memberId)!.push(loan);
      }
    });

    const activeLoans: Loan[] = [];
    loansByMember.forEach((memberLoans, memberId) => {
      const memberAccount = memberAccounts?.find((acc) => acc.memberId === memberId);
      if (memberAccount && memberAccount.borrowAmount > 0) {
        const sorted = memberLoans.sort(
          (a, b) =>
            new Date(b.date_emprunt || b.date || 0).getTime() -
            new Date(a.date_emprunt || a.date || 0).getTime()
        );
        activeLoans.push(sorted[0]);
      }
    });

    return activeLoans
      .map((loan) => {
        const daysAgo = Math.floor((Date.now() - new Date(loan.date_emprunt || new Date()).getTime()) / 86400000);
        const loanRepayments = Array.isArray(repaymentsData)
          ? repaymentsData.filter((r) => r.emprunt?.toString() === loan.id?.toString())
          : [];
        const memberAccount = memberAccounts?.find(
          (acc) => acc.memberId === Number(loan.membre_numero) || acc.memberId === loan.membre_info?.id
        );
        const realRestant = memberAccount ? memberAccount.borrowAmount : 0;
        const initial = loan.montant_emprunte || loan.amount || 0;
        const tauxInteret = loan.taux_interet || currentConfig?.loanInterestRatePercent || currentConfig?.taux_interet || 0;
        const realPourcentage = initial > 0 ? Math.max(0, Math.min(100, ((initial - realRestant) / initial) * 100)) : 0;

        return {
          id: loan.id,
          membre_numero: loan.membre_info?.id?.toString() || loan.membre_numero || "N/A",
          membre_nom: `${loan.membre_info?.firstname || ""} ${loan.membre_info?.lastname || ""}`.trim() || loan.membre_nom || "Membre inconnu",
          membre_email: loan.membre_info?.email || "",
          montant_emprunte: initial,
          montant_total_a_rembourser: loan.montant_total_a_rembourser || initial,
          montant_rembourse: initial - realRestant,
          montant_restant: realRestant,
          pourcentage_rembourse: realPourcentage,
          taux_interet: tauxInteret,
          statut: "EN_COURS" as LoanStatus,
          statut_display: "En cours",
          session_nom: loan.session_nom || "",
          date_emprunt: loan.date_emprunt || loan.date || new Date().toISOString(),
          notes: loan.notes || "",
          remboursements: loanRepayments,
          days_since_loan: daysAgo,
        };
      })
      .sort((a, b) => new Date(b.date_emprunt).getTime() - new Date(a.date_emprunt).getTime());
  }, [loans, memberAccounts, repaymentsData, currentConfig]);

  const filteredLoans = useMemo(() => {
    let filtered = loansWithStats;
    if (activeTab === "active") filtered = filtered.filter((l) => l.statut === "EN_COURS");
    if (activeTab === "completed") filtered = filtered.filter((l) => l.statut === "REMBOURSE");
    if (search.trim()) {
      filtered = filtered.filter((l) =>
        [l.membre_nom, l.membre_numero, l.session_nom, l.notes]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    }
    return filtered;
  }, [loansWithStats, activeTab, search]);

  const allRepayments: Repayment[] = useMemo(
    () =>
      loansWithStats
        .flatMap((l) => l.remboursements)
        .sort((a, b) => new Date(b.date_remboursement).getTime() - new Date(a.date_remboursement).getTime()),
    [loansWithStats]
  );

  const stats: LoansStats = useMemo(() => {
    const totalLoans = loansWithStats.length;
    return {
      total_loans: totalLoans,
      active_loans: loansWithStats.filter((l) => l.statut === "EN_COURS").length,
      completed_loans: loansWithStats.filter((l) => l.statut === "REMBOURSE").length,
      total_amount_lent: loansWithStats.reduce((s, l) => s + l.montant_emprunte, 0),
      total_amount_repaid: loansWithStats.reduce((s, l) => s + l.montant_rembourse, 0),
      total_amount_outstanding: loansWithStats.reduce((s, l) => s + l.montant_restant, 0),
      average_repayment_rate: totalLoans > 0 ? loansWithStats.reduce((s, l) => s + l.pourcentage_rembourse, 0) / totalLoans : 0,
    };
  }, [loansWithStats]);

  const filteredMembers = useMemo(() => {
    if (!search.trim()) return members;
    return members.filter((m) =>
      [`${m.firstname} ${m.lastname}`, m.id.toString(), m.email].join(" ").toLowerCase().includes(search.toLowerCase())
    );
  }, [members, search]);

  // Auto-select member if search matches exactly
  React.useEffect(() => {
    if (!search.trim()) return;
    const exactMatch = filteredMembers.find(
      (m) => `${m.firstname} ${m.lastname}`.toLowerCase() === search.toLowerCase()
    );
    if (exactMatch) {
      setSelectedMember(exactMatch);
    }
  }, [search, filteredMembers]);

  // ─── Actions ──────────────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchLoans(), refetchRepayments()]);
    } catch { }
    setRefreshing(false);
  };

  const handleOpenCreateModal = () => {
    refreshFinancialData().catch(() => { });
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setSelectedMember(null);
    setLoanAmount("");
    setLoanNotes("");
  };

  const closeRepaymentModal = () => {
    setShowRepaymentModal(false);
    setSelectedLoan(null);
    setRepaymentAmount("");
    setRepaymentNotes("");
  };

  const handleAddRepayment = (loan: LoanWithStats) => {
    setSelectedLoan(loan);
    setRepaymentAmount(loan.montant_restant > 0 ? loan.montant_restant.toString() : "");
    setRepaymentNotes("");
    setShowRepaymentModal(true);
  };

  const handleCreateLoan = () => {
    if (!selectedMember) return Alert.alert("Erreur", "Aucun membre sélectionné.");
    if (loadingFinance) return Alert.alert("Chargement", "Veuillez patienter...");
    if (!loanAmount.trim() || isNaN(Number(loanAmount)) || Number(loanAmount) <= 0)
      return Alert.alert("Erreur", "Veuillez saisir un montant valide.");

    const montant = Number(loanAmount);
    const memberAccount = memberAccounts?.find((acc) => Number(acc.memberId) === Number(selectedMember.id));
    const memberSavings = memberAccount?.savingAmount ?? selectedMember.savingAmount ?? 0;
    const { maxAmount, multiplier } = calculateMaxLoanAmount(memberSavings);
    let liquiditesDisponibles = accountMutuelle?.savingAmount ?? dashboardData?.tresor?.total_epargne ?? 0;

    if (memberSavings <= 0) return Alert.alert("Épargne insuffisante", "Le membre doit avoir une épargne pour emprunter.");
    if (montant > maxAmount) {
      return Alert.alert("Montant trop élevé (Plafond Membre)", `Max autorisé: ${formatCurrency(maxAmount)}\nMultiplicateur: x${multiplier}`);
    }
    if (montant > liquiditesDisponibles) {
      return Alert.alert("Liquidités insuffisantes", `Trésor disponible: ${formatCurrency(liquiditesDisponibles)}`);
    }
    if (!currentSession?.id) return Alert.alert("Erreur", "Aucune session courante.");

    setConfirmationData({
      type: "EMPRUNT",
      amount: montant,
      memberName: `${selectedMember.firstname} ${selectedMember.lastname}`,
      memberId: selectedMember.id?.toString(),
      sessionName: currentSession.name || currentSession.nom,
      date: new Date(),
      warning: montant > maxAmount * 0.8 ? "Ce montant est proche du plafond autorisé." : undefined,
      details: [
        { label: "Montant demandé", value: formatCurrency(montant), isImportant: true },
        { label: "Épargne actuelle", value: formatCurrency(memberSavings) },
        { label: "Note", value: loanNotes || "Aucune" },
      ],
    });
    setConfirmAction("loan");
    setShowConfirmationModal(true);
  };

  const handleCreateRepayment = () => {
    if (!selectedLoan) return Alert.alert("Erreur", "Aucun emprunt sélectionné.");
    if (!repaymentAmount.trim() || isNaN(Number(repaymentAmount)) || Number(repaymentAmount) <= 0)
      return Alert.alert("Erreur", "Veuillez saisir un montant valide.");

    const montant = Number(repaymentAmount);
    const nouveauReste = Math.max(0, selectedLoan.montant_restant - montant);

    setConfirmationData({
      type: "REMBOURSEMENT",
      amount: montant,
      memberName: selectedLoan.membre_nom,
      memberId: selectedLoan.membre_numero,
      sessionName: currentSession?.name || currentSession?.nom,
      date: new Date(),
      warning: montant > selectedLoan.montant_restant ? "Le montant dépasse le reste à payer." : undefined,
      details: [
        { label: "Montant versé", value: formatCurrency(montant), isImportant: true },
        { label: "Total dû initial", value: formatCurrency(selectedLoan.montant_total_a_rembourser) },
        { label: "Reste à payer", value: formatCurrency(nouveauReste) },
        { label: "Note", value: repaymentNotes || "Aucune" },
      ],
    });
    setConfirmAction("repayment");
    setShowConfirmationModal(true);
  };

  const handleConfirm = async () => {
    if (confirmAction === "loan") {
      const montant = Number(loanAmount);
      const memberName = selectedMember ? `${selectedMember.firstname} ${selectedMember.lastname}` : '';
      try {
        await createLoan.mutateAsync({
          membre: selectedMember?.id,
          session: currentSession?.id || 0,
          montant_emprunte: montant,
          notes: loanNotes.trim(),
        });
        await Promise.all([refetchLoans(), refetchRepayments(), refreshFinancialData()]);
        closeCreateModal();
        setShowConfirmationModal(false);
        setResultModal({
          visible: true,
          type: 'success',
          title: 'Emprunt accordé !',
          message: `L'emprunt de ${formatCurrency(montant)} a été accordé à ${memberName}.`,
        });
      } catch (error: any) {
        setShowConfirmationModal(false);
        setResultModal({
          visible: true,
          type: 'error',
          title: 'Création impossible',
          message: error?.userFriendlyMessage || "Impossible de créer l'emprunt.",
        });
      }
    } else {
      const montant = Number(repaymentAmount);
      try {
        await createRepayment.mutateAsync({
          emprunt: selectedLoan!.id,
          membre: selectedLoan!.membre_numero,
          montant,
          session: currentSession?.id || 0,
          notes: repaymentNotes.trim(),
        });
        await Promise.all([refetchLoans(), refetchRepayments(), refreshFinancialData()]);
        closeRepaymentModal();
        setShowConfirmationModal(false);
        setResultModal({
          visible: true,
          type: 'success',
          title: 'Remboursement enregistré !',
          message: `Le versement de ${formatCurrency(montant)} a bien été enregistré pour ${selectedLoan?.membre_nom}.`,
        });
      } catch (error: any) {
        setShowConfirmationModal(false);
        setResultModal({
          visible: true,
          type: 'error',
          title: 'Remboursement impossible',
          message: error?.userFriendlyMessage || "Impossible d'effectuer le remboursement.",
        });
      }
    }
  };

  const isLoading = loadingLoans || loadingMembers || loadingSession || loadingRepayments;
  const hasError = errorLoans || errorMembers || errorSession;

  // ─── Render helpers ───────────────────────────────────────────────────────────
  const renderTabContent = () => {
    if (isLoading) return <EmptyState type="loading" title="Chargement des données..." accentColor={GOLDEN_THEME.primary} />;
    if (hasError)
      return (
        <EmptyState
          type="error"
          title="Erreur de chargement"
          message="Impossible de charger les données d'emprunts."
          onRetry={handleRefresh}
          accentColor={GOLDEN_THEME.primary}
        />
      );

    if (activeTab === "overview") {
      return (
        <View style={{ paddingHorizontal: SPACING.md, paddingTop: SPACING.md }}>
          <Text style={styles.sectionTitle}>Statistiques globales</Text>
          <StatCard title="Total emprunts" value={stats.total_loans.toString()} icon="library" color={GOLDEN_THEME.primary} subtitle="Depuis le début" />
          <StatCard title="Emprunts actifs" value={stats.active_loans.toString()} icon="hourglass" color={GOLDEN_THEME.accent} subtitle="En cours de remb." />
          <StatCard title="Remboursés" value={stats.completed_loans.toString()} icon="checkmark-circle" color={COLORS.success} subtitle="Complètement" />
          <StatCard title="Montant prêté" value={formatCurrency(stats.total_amount_lent)} icon="cash" color={GOLDEN_THEME.secondary} />
          <StatCard title="Montant remboursé" value={formatCurrency(stats.total_amount_repaid)} icon="trending-up" color={COLORS.success} />
          <StatCard title="En attente" value={formatCurrency(stats.total_amount_outstanding)} icon="time" color={COLORS.warning} />
          <StatCard title="Taux moyen" value={`${Math.round(stats.average_repayment_rate)}%`} icon="analytics" color={GOLDEN_THEME.primary} subtitle="De remboursement" />

          <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>Grille des Tranches d&apos;Emprunt</Text>
          <BorrowingCeilingIntervals isEmpruntPage={true} />
        </View>
      );
    }

    return (
      <View style={{ paddingHorizontal: SPACING.md }}>
        <View style={styles.searchRow}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher un emprunt..." style={{ flex: 1 }} />
          {!isReadOnly && (
            <TouchableOpacity style={styles.addButton} onPress={handleOpenCreateModal}>
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.addButtonText}>Nouvel emprunt</Text>
            </TouchableOpacity>
          )}
        </View>

        {filteredLoans.length === 0 ? (
          <EmptyState
            icon="library-outline"
            title="Aucun emprunt trouvé"
            message={search ? "Aucun résultat pour votre recherche." : "Aucun emprunt dans cette catégorie."}
            accentColor={GOLDEN_THEME.primary}
          />
        ) : (
          <View>
            <Text style={styles.sectionTitle}>
              {TABS.find((t) => t.key === activeTab)?.title} ({filteredLoans.length})
            </Text>
            {filteredLoans.map((loan) => (
              <LoanCard
                key={loan.id}
                loan={loan}
                onPress={() => {
                  setSelectedLoan(loan);
                  setShowLoanDetailModal(true);
                }}
                onAddRepayment={() => handleAddRepayment(loan)}
                isReadOnly={isReadOnly}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderHeader = () => (
    <>
      <ScreenHeader
        title="Prêts & Crédits"
        subtitle={currentSession?.name || "Session en cours"}
        colors={[GOLDEN_THEME.primary, GOLDEN_THEME.secondary]}
      >
        <View style={styles.quickStats}>
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{stats.active_loans}</Text>
            <Text style={styles.quickStatLabel}>Actifs</Text>
          </View>
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{formatCurrency(stats.total_amount_outstanding).split(" ")[0]}</Text>
            <Text style={styles.quickStatLabel}>Restant</Text>
          </View>
        </View>
      </ScreenHeader>

      <View style={styles.tabsWrapper}>
        <View style={styles.tabsContainer}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Ionicons name={tab.icon as any} size={15} color={activeTab === tab.key ? "white" : COLORS.textSecondary} />
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <FlatList
        data={[{ key: "content" }]}
        keyExtractor={(i) => i.key}
        ListHeaderComponent={renderHeader}
        renderItem={() => renderTabContent()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={GOLDEN_THEME.primary} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      />

      {/* Modal Création Emprunt */}
      <Modal visible={showCreateModal} animationType="slide" transparent statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalContent, { maxHeight: height * 0.9 }]}>
            <LinearGradient colors={[GOLDEN_THEME.primary, GOLDEN_THEME.secondary]} style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nouvel Emprunt</Text>
              <TouchableOpacity onPress={closeCreateModal} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Sélectionner un membre</Text>
              <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher..." style={{ marginBottom: SPACING.sm }} />

              <ScrollView style={{ maxHeight: 220, marginBottom: SPACING.sm }} nestedScrollEnabled showsVerticalScrollIndicator>
                {filteredMembers.map((member) => {
                  const memberAcc = memberAccounts?.find((a) => Number(a.memberId) === Number(member.id));
                  const actualSavings = memberAcc ? memberAcc.savingAmount || 0 : member.savingAmount || 0;
                  const { maxAmount } = calculateMaxLoanAmount(actualSavings);
                  const isSelected = selectedMember?.id === member.id;
                  return (
                    <TouchableOpacity
                      key={member.id}
                      style={[styles.memberSelectItem, isSelected && styles.memberSelectItemActive]}
                      onPress={() => setSelectedMember(member)}
                    >
                      <View style={[styles.memberSelectAvatar, { backgroundColor: isSelected ? "white" : GOLDEN_THEME.background }]}>
                        <Text style={[styles.memberSelectAvatarText, { color: isSelected ? GOLDEN_THEME.primary : GOLDEN_THEME.text }]}>
                          {member.firstname[0]}{member.lastname[0]}
                        </Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: SPACING.sm }}>
                        <Text style={[styles.memberSelectName, isSelected && { color: "white" }]}>
                          {member.firstname} {member.lastname}
                        </Text>
                        <Text style={[{ fontSize: 11, color: COLORS.textLight }, isSelected && { color: "rgba(255,255,255,0.8)" }]}>
                          Épargne: {formatCurrency(actualSavings)} • Plafond Max: {formatCurrency(maxAmount)}
                        </Text>
                      </View>
                      {isSelected && <Ionicons name="checkmark-circle" size={20} color="white" />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Montant de l'emprunt</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="cash-outline" size={20} color={GOLDEN_THEME.primary} style={{ marginRight: SPACING.sm }} />
                <TextInput
                  style={styles.input}
                  value={loanAmount}
                  onChangeText={setLoanAmount}
                  placeholder="0 FCFA"
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>

              {selectedMember && (() => {
                const memberAcc = memberAccounts?.find((a) => Number(a.memberId) === Number(selectedMember.id));
                const actualSavings = memberAcc ? memberAcc.savingAmount || 0 : selectedMember.savingAmount || 0;
                const globalLiquidity = accountMutuelle?.savingAmount || 0;
                const requested = Number(loanAmount) || 0;
                const isOverGlobal = requested > globalLiquidity;
                return (
                  <View style={[styles.limitBox, isOverGlobal && styles.limitBoxError]}>
                    <Ionicons name={isOverGlobal ? "alert-circle" : "business"} size={18} color={isOverGlobal ? COLORS.error : GOLDEN_THEME.primary} />
                    <View style={{ flex: 1, marginLeft: SPACING.sm }}>
                      <Text style={[styles.limitLabel, isOverGlobal && { color: COLORS.error }]}>Montant maximal disponible</Text>
                      <Text style={[styles.limitValue, isOverGlobal && { color: COLORS.error }]}>{formatCurrency(globalLiquidity)}</Text>
                    </View>
                  </View>
                );
              })()}

              <Text style={styles.inputLabel}>Notes / Motif</Text>
              <View style={[styles.inputContainer, { alignItems: "flex-start", paddingTop: SPACING.sm }]}>
                <TextInput
                  style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
                  value={loanNotes}
                  onChangeText={setLoanNotes}
                  placeholder="Précisez le motif du prêt..."
                  multiline
                  numberOfLines={3}
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeCreateModal}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, (!selectedMember || !loanAmount) && { opacity: 0.5 }]}
                onPress={handleCreateLoan}
                disabled={!selectedMember || !loanAmount || createLoan.isPending}
              >
                {createLoan.isPending ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirmer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Remboursement */}
      <Modal visible={showRepaymentModal} animationType="slide" transparent statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalContent, { maxHeight: height * 0.7 }]}>
            <LinearGradient colors={[GOLDEN_THEME.primary, GOLDEN_THEME.secondary]} style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Remboursement</Text>
              <TouchableOpacity onPress={closeRepaymentModal} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>
            <ScrollView style={styles.modalBody}>
              {selectedLoan && (
                <View style={styles.selectedLoanInfo}>
                  <Text style={styles.selectedLoanName}>{selectedLoan.membre_nom}</Text>
                  <Text style={styles.selectedLoanMeta}>Restant: {formatCurrency(selectedLoan.montant_restant)}</Text>
                </View>
              )}
              <Text style={styles.inputLabel}>Montant du remboursement</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="cash-outline" size={20} color={GOLDEN_THEME.primary} style={{ marginRight: SPACING.sm }} />
                <TextInput
                  style={styles.input}
                  value={repaymentAmount}
                  onChangeText={setRepaymentAmount}
                  placeholder="0 FCFA"
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
              <Text style={styles.inputLabel}>Notes</Text>
              <View style={[styles.inputContainer, { alignItems: "flex-start", paddingTop: SPACING.sm }]}>
                <TextInput
                  style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
                  value={repaymentNotes}
                  onChangeText={setRepaymentNotes}
                  placeholder="Notes optionnelles..."
                  multiline
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeRepaymentModal}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, !repaymentAmount && { opacity: 0.5 }]}
                onPress={handleCreateRepayment}
                disabled={!repaymentAmount || createRepayment.isPending}
              >
                {createRepayment.isPending ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirmer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Détail Prêt */}
      <Modal visible={showLoanDetailModal} animationType="slide" transparent statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalContent, { maxHeight: height * 0.9 }]}>
            <LinearGradient colors={[GOLDEN_THEME.primary, GOLDEN_THEME.secondary]} style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Détails du Prêt</Text>
              <TouchableOpacity onPress={() => setShowLoanDetailModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>
            <ScrollView style={styles.modalBody}>
              {selectedLoan && (
                <>
                  <View style={styles.detailHeader}>
                    <View style={[styles.detailAvatar, { backgroundColor: GOLDEN_THEME.background }]}>
                      <Text style={[styles.detailAvatarText, { color: GOLDEN_THEME.primary }]}>
                        {selectedLoan.membre_nom.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.detailName}>{selectedLoan.membre_nom}</Text>
                    <Text style={styles.detailMeta}>ID: {selectedLoan.membre_numero}</Text>
                  </View>

                  <View style={styles.detailGrid}>
                    {[
                      { label: "Emprunté", value: formatCurrency(selectedLoan.montant_emprunte), color: COLORS.text },
                      { label: "Total dû", value: formatCurrency(selectedLoan.montant_total_a_rembourser), color: GOLDEN_THEME.secondary },
                      { label: "Remboursé", value: formatCurrency(selectedLoan.montant_rembourse), color: COLORS.success },
                      { label: "Restant", value: formatCurrency(selectedLoan.montant_restant), color: COLORS.error },
                    ].map((item) => (
                      <View key={item.label} style={styles.detailGridItem}>
                        <Text style={styles.detailGridLabel}>{item.label}</Text>
                        <Text style={[styles.detailGridValue, { color: item.color }]}>{item.value}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.historyTitle}>Historique des Remboursements</Text>
                  {selectedLoan.remboursements.length === 0 ? (
                    <Text style={styles.historyEmpty}>Aucun remboursement effectué</Text>
                  ) : (
                    selectedLoan.remboursements.map((rep) => (
                      <RepaymentCard key={rep.id} repayment={rep} />
                    ))
                  )}
                </>
              )}
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={[styles.confirmBtn, { flex: 1 }]} onPress={() => setShowLoanDetailModal(false)}>
                <Text style={styles.confirmBtnText}>Fermer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={handleConfirm}
        onCancel={() => setShowConfirmationModal(false)}
        loading={createLoan.isPending || createRepayment.isPending}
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
  container: { flex: 1, backgroundColor: GOLDEN_THEME.background },

  // Header
  header: { paddingTop: Platform.OS === "ios" ? 10 : 30, paddingBottom: 30, paddingHorizontal: SPACING.md, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 10 },
  headerTop: { flexDirection: "row", alignItems: "center", marginBottom: SPACING.md + 4, gap: SPACING.sm + 4 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: FONT_SIZES.xl + 4, fontWeight: FONT_WEIGHTS.heavy, color: "white" },
  headerSubtitle: { fontSize: FONT_SIZES.sm, color: "rgba(255,255,255,0.8)" },
  quickStats: { flexDirection: "row", justifyContent: "space-around", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 20, padding: SPACING.md },
  quickStat: { alignItems: "center" },
  quickStatValue: { fontSize: FONT_SIZES.lg + 2, fontWeight: FONT_WEIGHTS.bold, color: "white" },
  quickStatLabel: { fontSize: FONT_SIZES.xs, color: "rgba(255,255,255,0.7)", marginTop: 2 },

  // Tabs
  tabsWrapper: { marginTop: -20, paddingHorizontal: SPACING.md, marginBottom: SPACING.sm },
  tabsContainer: { flexDirection: "row", backgroundColor: "white", borderRadius: 20, padding: 5, elevation: 4, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 15, gap: 6 },
  tabActive: { backgroundColor: GOLDEN_THEME.primary },
  tabText: { fontSize: FONT_SIZES.sm - 1, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.textSecondary },
  tabTextActive: { color: "white" },

  // Content
  sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: GOLDEN_THEME.text, marginBottom: SPACING.sm, marginTop: SPACING.sm },
  searchRow: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.sm, marginBottom: SPACING.md },
  addButton: { flexDirection: "row", alignItems: "center", backgroundColor: GOLDEN_THEME.primary, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2, borderRadius: BORDER_RADIUS.md, gap: 4 },
  addButtonText: { color: "white", fontWeight: FONT_WEIGHTS.bold, fontSize: FONT_SIZES.xs + 1 },

  // Modal
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  modalContent: { backgroundColor: "white", borderTopLeftRadius: 32, borderTopRightRadius: 32, height: "92%", overflow: "hidden" },
  modalHeader: { padding: SPACING.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.heavy, color: "white" },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.2)", justifyContent: "center", alignItems: "center" },
  modalBody: { padding: SPACING.md },
  modalFooter: { padding: SPACING.md, flexDirection: "row", backgroundColor: "white", borderTopWidth: 1, borderTopColor: "#F3F4F6", gap: SPACING.sm },
  cancelBtn: { flex: 1, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: "#F3F4F6", alignItems: "center" },
  cancelBtnText: { fontSize: FONT_SIZES.sm + 1, fontWeight: FONT_WEIGHTS.bold, color: COLORS.textSecondary },
  confirmBtn: { flex: 2, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: GOLDEN_THEME.primary, alignItems: "center", justifyContent: "center" },
  confirmBtnText: { fontSize: FONT_SIZES.sm + 1, fontWeight: FONT_WEIGHTS.bold, color: "white" },

  // Form
  inputLabel: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold, color: GOLDEN_THEME.text, marginBottom: SPACING.sm, marginTop: SPACING.md },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#F9FAFB", borderRadius: BORDER_RADIUS.md + 4, paddingHorizontal: SPACING.md, borderWidth: 1, borderColor: "#E5E7EB" },
  input: { flex: 1, paddingVertical: SPACING.sm + 4, fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.textDark },
  limitBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#F3F4F6", padding: SPACING.sm, borderRadius: BORDER_RADIUS.sm + 4, gap: SPACING.sm, borderWidth: 1, borderColor: "#E5E7EB", marginTop: SPACING.sm, marginBottom: SPACING.sm },
  limitBoxError: { backgroundColor: `${COLORS.error}10`, borderColor: COLORS.error },
  limitLabel: { fontSize: 10, color: COLORS.textSecondary, textTransform: "uppercase", fontWeight: FONT_WEIGHTS.bold },
  limitValue: { fontSize: FONT_SIZES.sm + 1, fontWeight: FONT_WEIGHTS.heavy, color: GOLDEN_THEME.primary, marginTop: 2 },

  // Member select
  memberSelectItem: { flexDirection: "row", alignItems: "center", padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: "#F3F4F6", marginBottom: SPACING.xs },
  memberSelectItemActive: { backgroundColor: GOLDEN_THEME.primary, borderColor: GOLDEN_THEME.primary },
  memberSelectAvatar: { width: 40, height: 40, borderRadius: BORDER_RADIUS.sm + 4, justifyContent: "center", alignItems: "center" },
  memberSelectAvatarText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold },
  memberSelectName: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold, color: COLORS.textDark },

  // Selected loan info
  selectedLoanInfo: { backgroundColor: GOLDEN_THEME.background, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: GOLDEN_THEME.border },
  selectedLoanName: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: GOLDEN_THEME.text },
  selectedLoanMeta: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },

  // Detail modal
  detailHeader: { alignItems: "center", marginBottom: SPACING.lg },
  detailAvatar: { width: 80, height: 80, borderRadius: 24, justifyContent: "center", alignItems: "center", marginBottom: SPACING.sm },
  detailAvatarText: { fontSize: FONT_SIZES.xxl + 4, fontWeight: FONT_WEIGHTS.heavy },
  detailName: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.heavy, color: GOLDEN_THEME.text },
  detailMeta: { fontSize: FONT_SIZES.sm, color: COLORS.textLight, marginTop: 2 },
  detailGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm, marginBottom: SPACING.lg },
  detailGridItem: { width: (width - 52) / 2, backgroundColor: "#F9FAFB", borderRadius: BORDER_RADIUS.lg, padding: SPACING.md },
  detailGridLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textLight, marginBottom: 4 },
  detailGridValue: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold },
  historyTitle: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: GOLDEN_THEME.text, marginBottom: SPACING.sm },
  historyEmpty: { fontSize: FONT_SIZES.sm, color: COLORS.textLight, textAlign: "center", fontStyle: "italic", marginTop: SPACING.sm },
});
