import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  FlatList,
  Alert,
  Dimensions,
  ListRenderItem,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../../constants/config";
import { useCreateRenflouementPayment, useRenflouements, useRenflouementTrans } from "../../hooks/useRenflouement";
import { AccountMembers, Transaction } from "../../types";
import { OperationResultModal } from "../../components/ui";
import { useCurrentSession } from "../../hooks/useSession";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";
import { useAuthContext } from "../../context/AuthContext";
import { useAppContext } from "../../context/AppContext";

const { width } = Dimensions.get("window");

const formatCurrency = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || isNaN(amount)) return "0 FCFA";
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XAF',
    minimumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatTime = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const StatCard = ({ title, value, icon, color, bg }: any) => (
  <View style={[styles.statCard, { backgroundColor: bg || COLORS.surface }]}>
    <View style={styles.statHeader}>
      <View style={[styles.statIcon, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={styles.statTextContainer}>
        <Text style={styles.statTitle}>{title}</Text>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
      </View>
    </View>
  </View>
);

export default function RenflouementScreen() {
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<AccountMembers | null>(null);
  const [amount, setAmount] = useState("");
  const [searchMember, setSearchMember] = useState("");
  const [searchTransaction, setSearchTransaction] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  // Pagination locale - membres en dette
  const [debtPage, setDebtPage] = useState(0);
  const DEBT_PAGE_SIZE = 8;
  // Pagination locale - membres à jour
  const [paidPage, setPaidPage] = useState(0);
  const PAID_PAGE_SIZE = 8;
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [pendingPaymentData, setPendingPaymentData] = useState<any>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const { user } = useAuthContext();
  const appContext = useAppContext();
  const adminProfile = appContext?.adminProfile;
  const adminRole = adminProfile?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  // Président ET Trésorier : accès lecture seule, aucun paiement
  const isReadOnly = adminRole === 'PRESIDENT' || adminRole === 'TRESORIER';

  type TabType = 'DEBTS' | 'HISTORY' | 'TRANSACTIONS';
  const [activeTab, setActiveTab] = useState<TabType>('DEBTS');

  const { data: sessionData } = useCurrentSession();
  const { data, isLoading, isError, error } = useRenflouements();
  const { mutate: createPayment, isPending: isSubmitting } = useCreateRenflouementPayment();
  // Transactions : toujours en mode CREDIT (entrées d'argent uniquement)
  const { data: transData, isLoading: transLoading, isError: transError } = useRenflouementTrans({
    direction: 'CREDIT',
    page: currentPage,
    size: pageSize
  });

  const accountMembers = data?.accountMembers;

  const filteredMembers = data?.accountMembers.filter(acc =>
    `${acc?.profile.firstname} ${acc.profile.lastname} `
      .toLowerCase()
      .includes(searchMember.toLowerCase())
  );

  const filteredTransactions = transData?.data ? transData?.data.filter(t =>
    searchTransaction === "" ||
    t.memberFullName?.toLowerCase().includes(searchTransaction.toLowerCase())
  ) : [];

  const unitAmount = useMemo(() => {
    return data?.pastRenfoulements?.[0]?.unitAmount || 0;
  }, [data]);

  const totalUnpaidRenflouement = useMemo(() => {
    return accountMembers?.reduce((sum: number, member: any) => sum + (member.unpaidRenfoulement || 0), 0) || 0;
  }, [accountMembers]);

  const totalPaidRenflouement = useMemo(() => {
    return accountMembers?.reduce((sum: number, member: any) => {
      const paid = Math.max(0, unitAmount - (member.unpaidRenfoulement || 0));
      return sum + paid;
    }, 0) || 0;
  }, [accountMembers, unitAmount]);

  const membersInDebt = useMemo(() => {
    return accountMembers?.filter((m: any) => (m.unpaidRenfoulement || 0) > 0) || [];
  }, [accountMembers]);

  const membersPaid = useMemo(() => {
    return accountMembers?.filter((m: any) => (m.unpaidRenfoulement || 0) <= 0) || [];
  }, [accountMembers]);

  if (isLoading) {
    return (
      <View style={styles.fullCenterContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des renflouements...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.fullCenterContainer}>
        <Ionicons name="alert-circle" size={64} color={COLORS.error} />
        <Text style={styles.errorText}>Erreur de chargement</Text>
        <Text style={styles.errorText}>{(error as any)?.message || "Erreur inconnue"}</Text>
      </View>
    );
  }

  const handlePayForMember = (member: any) => {
    setSelectedMember(member);
    setAmount(member.unpaidRenfoulement.toString());
    setShowPaymentModal(true);
  };

  const handleDirectionFilterChange = (direction: 'ALL' | 'CREDIT' | 'DEBIT') => {
    setDirectionFilter(direction);
    setCurrentPage(0);
  };

  const handleNextPage = () => {
    if (transData && currentPage < transData.totalPages - 1) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
    }
  };

  // Pagination membres en dette
  const debtTotalPages = Math.ceil(membersInDebt.length / DEBT_PAGE_SIZE);
  const pagedDebtMembers = membersInDebt.slice(debtPage * DEBT_PAGE_SIZE, (debtPage + 1) * DEBT_PAGE_SIZE);

  // Pagination membres à jour
  const paidTotalPages = Math.ceil(membersPaid.length / PAID_PAGE_SIZE);
  const pagedPaidMembers = membersPaid.slice(paidPage * PAID_PAGE_SIZE, (paidPage + 1) * PAID_PAGE_SIZE);

  const handlePayment = () => {
    const montant = Number(amount);

    if (!selectedMember) {
      Alert.alert('Veuillez sélectionner un membre');
      return;
    }

    if (!amount || isNaN(montant) || montant <= 0) {
      Alert.alert('Montant invalide');
      return;
    }

    const payload = {
      memberId: selectedMember.profile.id,
      amount: montant
    };

    setPendingPaymentData(payload);

    setConfirmationData({
      type: 'RENFOULEMENT' as any,
      amount: montant,
      memberName: `${selectedMember.profile.firstname} ${selectedMember.profile.lastname}`,
      memberId: selectedMember.profile.id?.toString(),
      sessionName: sessionData?.name || "Session Courante",
      date: new Date(),
      details: [
        { label: 'Dette avant', value: formatCurrency(selectedMember.unpaidRenfoulement) },
        { label: 'Montant versé', value: formatCurrency(montant), isImportant: true },
        { label: 'Reste à payer', value: formatCurrency(Math.max(0, selectedMember.unpaidRenfoulement - montant)), isImportant: true },
        { label: 'Note', value: 'Le renflouement peut être payé en 3 sessions max.', isImportant: true }
      ]
    });

    setShowPaymentModal(false);
    setShowConfirmationModal(true);
  };

  const handleConfirmPayment = () => {
    if (!pendingPaymentData) return;
    const montant = pendingPaymentData.amount;
    const memberName = selectedMember
      ? `${selectedMember.profile.firstname} ${selectedMember.profile.lastname}`
      : '';

    createPayment(pendingPaymentData, {
      onSuccess: () => {
        setPendingPaymentData(null);
        setShowConfirmationModal(false);
        closePaymentModal();
        setResultModal({
          visible: true,
          type: 'success',
          title: 'Renflouement enregistré',
          message: `Le versement de ${formatCurrency(montant)} a bien été enregistré${memberName ? ` pour ${memberName}` : ''}.`,
        });
      },
      onError: (error: any) => {
        setShowConfirmationModal(false);
        setResultModal({
          visible: true,
          type: 'error',
          title: 'Renflouement impossible',
          message: error?.userFriendlyMessage || "Impossible d'enregistrer ce paiement.",
        });
      }
    });
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedMember(null);
    setAmount("");
    setSearchMember("");
  };

  const renderTransactionItem: ListRenderItem<Transaction> = ({ item }) => (
    <View style={styles.transactionCard}>
      <View style={styles.transactionRow}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberAvatarText}>
            {item.memberFullName?.split(' ').map(n => n[0]).join('') || "??"}
          </Text>
        </View>

        <View style={styles.transactionInfo}>
          <Text style={styles.transactionMemberName}>
            {item.memberFullName || "Membre inconnu"}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{formatDate(item.createdAt)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={12} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{formatTime(item.createdAt)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.amountContainer}>
          <Text style={[
            styles.transactionAmount,
            item.transactionDirection === 'CREDIT' ? { color: COLORS.success } : { color: COLORS.error }
          ]}>
            {item.transactionDirection === 'CREDIT' ? '+' : '-'}
            {formatCurrency(item.amount || 0)}
          </Text>
          <Text style={styles.idText}>#{item.id}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#4361EE" />
      <View style={styles.dashboardHeader}>
        <LinearGradient
          colors={['#4361EE', '#3A86FF']}
          style={styles.headerGradientBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="wallet" size={24} color="#FFF" />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Gestion des Renflouements</Text>
              <Text style={styles.headerSubtitle}>Historique et simulation</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'DEBTS' && styles.tabButtonActive]} 
            onPress={() => setActiveTab('DEBTS')}
          >
            <Ionicons name="alert-circle" size={18} color={activeTab === 'DEBTS' ? "#FFF" : COLORS.textSecondary} />
            <Text style={[styles.tabButtonText, activeTab === 'DEBTS' && styles.tabButtonTextActive]}>Paiements ({membersInDebt.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'HISTORY' && styles.tabButtonActive]} 
            onPress={() => setActiveTab('HISTORY')}
          >
            <Ionicons name="time" size={18} color={activeTab === 'HISTORY' ? "#FFF" : COLORS.textSecondary} />
            <Text style={[styles.tabButtonText, activeTab === 'HISTORY' && styles.tabButtonTextActive]}>Historique</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'TRANSACTIONS' && styles.tabButtonActive]} 
            onPress={() => setActiveTab('TRANSACTIONS')}
          >
            <Ionicons name="receipt" size={18} color={activeTab === 'TRANSACTIONS' ? "#FFF" : COLORS.textSecondary} />
            <Text style={[styles.tabButtonText, activeTab === 'TRANSACTIONS' && styles.tabButtonTextActive]}>Transactions</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>
        {activeTab === 'DEBTS' && (
          <>
            {!isReadOnly && (
              <View style={styles.actionButtonContainer}>
                <TouchableOpacity style={styles.newPaymentButton} onPress={() => setShowPaymentModal(true)}>
                  <Ionicons name="add-circle" size={24} color="white" />
                  <Text style={styles.newPaymentButtonText}>Saisir un Paiement Libre</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.section}>
              <View style={styles.statsRow}>
                <View style={[styles.statBox, { backgroundColor: `${COLORS.primary}10`, borderColor: `${COLORS.primary}30` }]}>
                  <Text style={[styles.statBoxLabel, { color: COLORS.primary }]}>À payer/membre</Text>
                  <Text style={[styles.statBoxValue, { color: COLORS.primary }]}>{formatCurrency(unitAmount)}</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: `${COLORS.success}10`, borderColor: `${COLORS.success}30` }]}>
                  <Text style={[styles.statBoxLabel, { color: COLORS.success }]}>Total Payé</Text>
                  <Text style={[styles.statBoxValue, { color: COLORS.success }]}>{formatCurrency(totalPaidRenflouement)}</Text>
                </View>
              </View>
              
              <View style={styles.cardContainer}>
                <StatCard 
                  title="Total impayés renflouement" 
                  value={formatCurrency(totalUnpaidRenflouement)} 
                  icon="warning" 
                  color={COLORS.error} 
                  bg={`${COLORS.error}08`}
                />
              </View>

              <View style={styles.sectionHeader}>
                <View style={styles.sectionIconBg}>
                  <Ionicons name="alert-circle" size={20} color={COLORS.error} />
                </View>
                <Text style={styles.sectionTitle}>Membres en dette ({membersInDebt.length})</Text>
              </View>

              {membersInDebt.length > 0 ? (
                <>
                  <View style={styles.listContainer}>
                    {pagedDebtMembers.map((m: any) => (
                      <View key={m.id} style={styles.debtCard}>
                        <View style={styles.debtHeader}>
                          <View style={styles.memberAvatarSmall}>
                            <Text style={styles.memberAvatarTextSmall}>
                              {m?.profile?.firstname?.[0]}{m?.profile?.lastname?.[0]}
                            </Text>
                          </View>
                          <View style={styles.debtInfo}>
                            <Text style={styles.debtMemberName} numberOfLines={1}>
                              {m?.profile?.firstname} {m?.profile?.lastname}
                            </Text>
                            <Text style={styles.debtAmount}>{formatCurrency(m.unpaidRenfoulement)}</Text>
                          </View>
                          {!isReadOnly && (
                            <TouchableOpacity 
                              style={styles.payDirectBtn} 
                              onPress={() => handlePayForMember(m)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.payDirectBtnText}>Payer</Text>
                              <Ionicons name="chevron-forward" size={16} color="#FFF" />
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                  {debtTotalPages > 1 && (
                    <View style={styles.paginationContainer}>
                      <TouchableOpacity
                        style={[styles.paginationBtn, debtPage === 0 && styles.paginationBtnDisabled]}
                        onPress={() => setDebtPage(Math.max(0, debtPage - 1))}
                        disabled={debtPage === 0}
                      >
                        <Ionicons name="chevron-back" size={20} color={debtPage === 0 ? COLORS.textLight : COLORS.primary} />
                      </TouchableOpacity>
                      <Text style={styles.paginationText}>
                        Page {debtPage + 1} sur {debtTotalPages}
                      </Text>
                      <TouchableOpacity
                        style={[styles.paginationBtn, debtPage >= debtTotalPages - 1 && styles.paginationBtnDisabled]}
                        onPress={() => setDebtPage(Math.min(debtTotalPages - 1, debtPage + 1))}
                        disabled={debtPage >= debtTotalPages - 1}
                      >
                        <Ionicons name="chevron-forward" size={20} color={debtPage >= debtTotalPages - 1 ? COLORS.textLight : COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.emptyStateContainer}>
                  <View style={[styles.emptyIconBg, { backgroundColor: `${COLORS.success}15` }]}>
                    <Ionicons name="checkmark-circle" size={40} color={COLORS.success} />
                  </View>
                  <Text style={[styles.emptyStateText, { color: COLORS.success, fontWeight: '600' }]}>Aucune dette de renflouement</Text>
                </View>
              )}

              <View style={[styles.sectionHeader, { marginTop: SPACING.xl }]}>
                <View style={[styles.sectionIconBg, { backgroundColor: `${COLORS.success}15` }]}>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                </View>
                <Text style={styles.sectionTitle}>Membres à jour ({membersPaid.length})</Text>
              </View>
              
              {membersPaid.length > 0 ? (
                <>
                  <View style={styles.listContainer}>
                    {pagedPaidMembers.map((m: any) => (
                      <View key={m.id} style={[styles.debtCard, { borderLeftColor: COLORS.success }]}>
                        <View style={styles.debtHeader}>
                          <View style={[styles.memberAvatarSmall, { backgroundColor: `${COLORS.success}15` }]}>
                            <Text style={[styles.memberAvatarTextSmall, { color: COLORS.success }]}>
                              {m?.profile?.firstname?.[0]}{m?.profile?.lastname?.[0]}
                            </Text>
                          </View>
                          <View style={styles.debtInfo}>
                            <Text style={styles.debtMemberName} numberOfLines={1}>
                              {m?.profile?.firstname} {m?.profile?.lastname}
                            </Text>
                            <View style={styles.statusRow}>
                              <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
                              <Text style={[styles.debtAmount, { color: COLORS.success, fontSize: FONT_SIZES.sm, marginLeft: 4 }]}>À jour</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                  {paidTotalPages > 1 && (
                    <View style={styles.paginationContainer}>
                      <TouchableOpacity
                        style={[styles.paginationBtn, paidPage === 0 && styles.paginationBtnDisabled]}
                        onPress={() => setPaidPage(Math.max(0, paidPage - 1))}
                        disabled={paidPage === 0}
                      >
                        <Ionicons name="chevron-back" size={20} color={paidPage === 0 ? COLORS.textLight : COLORS.primary} />
                      </TouchableOpacity>
                      <Text style={styles.paginationText}>
                        Page {paidPage + 1} sur {paidTotalPages}
                      </Text>
                      <TouchableOpacity
                        style={[styles.paginationBtn, paidPage >= paidTotalPages - 1 && styles.paginationBtnDisabled]}
                        onPress={() => setPaidPage(Math.min(paidTotalPages - 1, paidPage + 1))}
                        disabled={paidPage >= paidTotalPages - 1}
                      >
                        <Ionicons name="chevron-forward" size={20} color={paidPage >= paidTotalPages - 1 ? COLORS.textLight : COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.emptyStateContainer}>
                  <View style={styles.emptyIconBg}>
                    <Ionicons name="time-outline" size={40} color={COLORS.textLight} />
                  </View>
                  <Text style={styles.emptyStateText}>Aucun membre n'est à jour</Text>
                </View>
              )}

            </View>
          </>
        )}

        {activeTab === 'HISTORY' && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconBg, { backgroundColor: `${COLORS.primary}15` }]}>
              <Ionicons name="time" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.sectionTitle}>Renflouements passés</Text>
          </View>
          {
            data?.pastRenfoulements && data.pastRenfoulements.length > 0 ? (
              data.pastRenfoulements.map((r) => (
                <View key={r.id} style={styles.historyCard}>
                  <View style={styles.historyCardHeader}>
                    <View>
                      <Text style={styles.historyCardTitle}>{r.exerciceName}</Text>
                      <View style={styles.historyCardDateRow}>
                        <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                        <Text style={styles.historyCardDate}>Calculé le {formatDate(r.calculatedAt)}</Text>
                      </View>
                    </View>
                    <View style={styles.historyCardBadge}>
                      <Ionicons name="checkmark-done" size={16} color={COLORS.success} />
                    </View>
                  </View>

                  <View style={styles.historyStatsGrid}>
                    <StatCard title="Montant unitaire" value={formatCurrency(r.unitAmount)} icon="wallet" color={COLORS.primary} />
                    <StatCard title="Total distribué" value={formatCurrency(r.totalToDistributeAmount)} icon="cash" color={COLORS.success} />
                    <StatCard title="Total attendu" value={formatCurrency(r.expectedTotalAmount)} icon="trending-up" color={COLORS.primaryDark} />
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsTitle}>Détails de l'exercice</Text>
                    <View style={styles.detailsGrid}>
                      <View style={styles.detailBox}>
                        <Text style={styles.detailLabel}>Assistance</Text>
                        <Text style={styles.detailValue}>{formatCurrency(r.exerciceHistory.totalAssistanceAmount)}</Text>
                      </View>
                      <View style={styles.detailBox}>
                        <Text style={styles.detailLabel}>Agape</Text>
                        <Text style={styles.detailValue}>{formatCurrency(r.exerciceHistory.totalAgapeAmount)}</Text>
                      </View>
                      <View style={[styles.detailBox, { backgroundColor: `${COLORS.primary}08` }]}>
                        <Text style={styles.detailLabel}>Membres à jour</Text>
                        <Text style={[styles.detailValue, { color: COLORS.primary }]}>{r.baseMembersCount} / {r.distributedMembersCount} </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyStateContainer}>
                <View style={styles.emptyIconBg}>
                  <Ionicons name="archive-outline" size={40} color={COLORS.textLight} />
                </View>
                <Text style={styles.emptyStateText}>Aucun refoulement effectué</Text>
              </View>
            )
          }
        </View>
        )}

        {activeTab === 'TRANSACTIONS' && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconBg, { backgroundColor: '#9333EA15' }]}>
              <Ionicons name="receipt" size={20} color="#9333EA" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Transactions</Text>
              <Text style={styles.sectionSubtitle}>
                {transData?.totalElements || 0} transaction(s) trouvée(s)
              </Text>
            </View>
          </View>

          {transLoading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 40 }} />
          ) : transError ? (
            <View style={styles.emptyStateContainer}>
              <View style={[styles.emptyIconBg, { backgroundColor: `${COLORS.error}15` }]}>
                <Ionicons name="alert-circle" size={40} color={COLORS.error} />
              </View>
              <Text style={[styles.emptyStateText, { color: COLORS.error }]}>Impossible de charger les transactions</Text>
            </View>
          ) : !transData || !(transData.data.length > 0) ? (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="receipt-outline" size={40} color={COLORS.textLight} />
              </View>
              <Text style={styles.emptyStateText}>Aucune transaction de renflouement</Text>
            </View>
          ) : (
            <>
              <View style={styles.transStatsRow}>
                <View style={styles.transStatBox}>
                  <Text style={styles.transStatBoxLabel}>Total</Text>
                  <Text style={styles.transStatBoxValue}>{transData.totalElements}</Text>
                </View>
                <View style={styles.transStatBox}>
                  <Text style={styles.transStatBoxLabel}>Page</Text>
                  <Text style={styles.transStatBoxValue}>{currentPage + 1} / {transData.totalPages}</Text>
                </View>
                <View style={styles.transStatBox}>
                  <Text style={styles.transStatBoxLabel}>Montant (page)</Text>
                  <Text style={[styles.transStatBoxValue, { fontSize: 14 }]}>
                    {formatCurrency(filteredTransactions.reduce((sum, t) => sum + (t.amount || 0), 0))}
                  </Text>
                </View>
              </View>

              <View style={styles.filterCard}>
                <View style={styles.searchContainer}>
                  <Ionicons name="search" size={20} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.searchInput}
                    value={searchTransaction}
                    onChangeText={setSearchTransaction}
                    placeholder="Rechercher un membre..."
                    placeholderTextColor={COLORS.textLight}
                  />
                </View>

              </View>

              <FlatList
                data={filteredTransactions}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderTransactionItem}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
              />

              <View style={styles.paginationContainer}>
                <TouchableOpacity
                  style={[styles.paginationBtn, currentPage === 0 && styles.paginationBtnDisabled]}
                  onPress={handlePrevPage}
                  disabled={currentPage === 0}
                >
                  <Ionicons name="chevron-back" size={20} color={currentPage === 0 ? COLORS.textLight : COLORS.primary} />
                </TouchableOpacity>

                <Text style={styles.paginationText}>
                  Page {currentPage + 1} sur {transData.totalPages}
                </Text>

                <TouchableOpacity
                  style={[styles.paginationBtn, currentPage >= transData.totalPages - 1 && styles.paginationBtnDisabled]}
                  onPress={handleNextPage}
                  disabled={currentPage >= transData.totalPages - 1}
                >
                  <Ionicons name="chevron-forward" size={20} color={currentPage >= transData.totalPages - 1 ? COLORS.textLight : COLORS.primary} />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
        )}
      </ScrollView>

      {/* Modern Payment Modal */}
      <Modal visible={showPaymentModal} animationType="fade" transparent>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderDecor} />
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.sectionIconBg, { backgroundColor: `${COLORS.primary}15`, marginBottom: 0 }]}>
                  <Ionicons name="card" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.modalTitle}>Nouveau Paiement</Text>
              </View>
              <TouchableOpacity onPress={closePaymentModal} style={styles.closeModalBtn}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Rechercher un membre</Text>
                <View style={styles.searchModalContainer}>
                  <Ionicons name="search" size={20} color={COLORS.textSecondary} />
                  <TextInput
                    style={styles.searchModalInput}
                    value={searchMember}
                    onChangeText={setSearchMember}
                    placeholder="Entrez un nom..."
                    placeholderTextColor={COLORS.textLight}
                  />
                </View>

                {selectedMember ? (
                  <View style={styles.selectedMemberCard}>
                    <View style={styles.selectedMemberHeader}>
                      <View style={styles.memberAvatarMedium}>
                        <Text style={styles.memberAvatarTextMedium}>
                          {selectedMember?.profile?.firstname[0]}{selectedMember?.profile?.lastname[0]}
                        </Text>
                      </View>
                      <View style={styles.selectedMemberInfo}>
                        <Text style={styles.selectedMemberName} numberOfLines={1}>
                          {selectedMember?.profile?.firstname} {selectedMember?.profile?.lastname}
                        </Text>
                        <Text style={styles.selectedMemberDebt}>
                          Dette: <Text style={{ fontWeight: 'bold', color: COLORS.error }}>{formatCurrency(selectedMember?.unpaidRenfoulement)}</Text>
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => setSelectedMember(null)} style={styles.changeMemberBtn}>
                        <Ionicons name="sync" size={18} color={COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : searchMember.trim().length > 0 ? (
                  <View style={[styles.membersListContainer, { maxHeight: 300 }]}>
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={true}>
                      {filteredMembers?.map((m) => (
                        <TouchableOpacity key={m.id} style={styles.memberListItem} onPress={() => setSelectedMember(m)}>
                          <View style={styles.memberAvatarSmall}>
                            <Text style={styles.memberAvatarTextSmall}>{m?.profile?.firstname[0]}</Text>
                          </View>
                          <View style={styles.memberListInfo}>
                            <Text style={styles.memberListName} numberOfLines={1}>
                              {m?.profile?.firstname} {m?.profile?.lastname}
                            </Text>
                            <Text style={styles.memberListDebt}>{formatCurrency(m?.unpaidRenfoulement)}</Text>
                          </View>
                          <Ionicons name="add-circle-outline" size={24} color={COLORS.primary} />
                        </TouchableOpacity>
                      ))}
                      {(!filteredMembers || filteredMembers.length === 0) && (
                        <Text style={styles.noResultText}>Aucun membre trouvé</Text>
                      )}
                    </ScrollView>
                  </View>
                ) : null}
              </View>

              <View style={[styles.inputGroup, { marginTop: SPACING.lg }]}>
                <Text style={styles.inputLabel}>Montant à régler (FCFA)</Text>
                <View style={styles.amountInputWrapper}>
                  <TextInput
                    style={styles.amountLargeInput}
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0"
                    keyboardType="numeric"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={10}
                  />
                  <Text style={styles.currencySuffix}>FCFA</Text>
                </View>
                
                {selectedMember && parseFloat(selectedMember?.unpaidRenfoulement?.toString()) > 0 && (
                  <TouchableOpacity 
                    style={styles.payAllBtn} 
                    onPress={() => setAmount(selectedMember.unpaidRenfoulement.toString())}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="flash" size={16} color="#FFF" />
                    <Text style={styles.payAllBtnText}>Régler la totalité</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.btnCancel} onPress={closePaymentModal}>
                <Text style={styles.btnCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnSubmit, (!selectedMember || !amount) && styles.btnSubmitDisabled]}
                onPress={handlePayment}
                disabled={!selectedMember || !amount || isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.btnSubmitText}>Valider</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={handleConfirmPayment}
        onCancel={() => { setShowConfirmationModal(false); setShowPaymentModal(true); }}
        loading={isSubmitting}
      />

      <OperationResultModal
        visible={resultModal.visible}
        type={resultModal.type}
        title={resultModal.title}
        message={resultModal.message}
        onClose={() => setResultModal(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  fullCenterContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F8FAFC" },
  
  // Header
  dashboardHeader: { width: '100%' },
  headerGradientBg: {
    paddingTop: Platform.OS === 'ios' ? 60 : StatusBar.currentHeight ? StatusBar.currentHeight + 20 : 50,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl * 1.5,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center' },
  headerIconContainer: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: SPACING.md,
  },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFF', marginBottom: 2 },
  headerSubtitle: { fontSize: 13, color: 'rgba(255, 255, 255, 0.85)', fontWeight: '500' },

  // Tabs
  tabContainer: {
    marginTop: -25,
    zIndex: 10,
  },
  tabScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  tabButton: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 20,
    borderRadius: 25,
    backgroundColor: COLORS.surface,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    gap: 8,
    borderWidth: 1, borderColor: COLORS.borderLight,
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabButtonText: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.textSecondary },
  tabButtonTextActive: { color: "#FFF" },

  scrollView: { flex: 1 },
  scrollPadding: { paddingBottom: 100 },

  actionButtonContainer: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl },
  newPaymentButton: {
    backgroundColor: COLORS.primary,
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 16, borderRadius: BORDER_RADIUS.lg, gap: SPACING.sm,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
  },
  newPaymentButtonText: { color: "white", fontSize: FONT_SIZES.md, fontWeight: "bold" },

  section: { paddingHorizontal: SPACING.lg, marginTop: SPACING.xl },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginBottom: SPACING.md },
  sectionIconBg: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: `${COLORS.error}15`,
    justifyContent: 'center', alignItems: 'center',
  },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: "bold", color: COLORS.textDark },
  sectionSubtitle: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },

  // Stats
  statsRow: { flexDirection: "row", gap: SPACING.sm, marginBottom: SPACING.md },
  statBox: {
    flex: 1, padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  statBoxLabel: { fontSize: FONT_SIZES.xs, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase' },
  statBoxValue: { fontSize: FONT_SIZES.lg, fontWeight: "bold" },
  
  cardContainer: { marginBottom: SPACING.xl },
  statCard: {
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.md,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: COLORS.borderLight,
  },
  statHeader: { flexDirection: "row", alignItems: "center" },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginRight: SPACING.sm },
  statTextContainer: { flex: 1 },
  statTitle: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: 2, fontWeight: '500' },
  statValue: { fontSize: FONT_SIZES.xl, fontWeight: "bold" },

  // Lists
  listContainer: { gap: SPACING.sm },
  debtCard: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    borderLeftWidth: 4, borderLeftColor: COLORS.error,
  },
  debtHeader: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  memberAvatarSmall: { width: 44, height: 44, borderRadius: 22, backgroundColor: `${COLORS.error}15`, alignItems: "center", justifyContent: "center" },
  memberAvatarTextSmall: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: COLORS.error },
  debtInfo: { flex: 1 },
  debtMemberName: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: COLORS.textDark, marginBottom: 2 },
  debtAmount: { fontSize: FONT_SIZES.sm, fontWeight: "bold", color: COLORS.error },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  payDirectBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, gap: 4,
  },
  payDirectBtnText: { color: "white", fontSize: FONT_SIZES.sm, fontWeight: "bold" },

  seeAllBtn: {
    flexDirection: 'row', alignItems: "center", justifyContent: 'center',
    paddingVertical: SPACING.md, marginTop: SPACING.sm,
    backgroundColor: `${COLORS.primary}10`, borderRadius: BORDER_RADIUS.md, gap: 6,
  },
  seeAllBtnText: { color: COLORS.primary, fontSize: FONT_SIZES.sm, fontWeight: "bold" },

  emptyStateContainer: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.xl,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.borderLight, borderStyle: 'dashed',
  },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: `${COLORS.textLight}15`, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  emptyStateText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, fontWeight: '500', textAlign: 'center' },

  // History
  historyCard: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.lg,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: COLORS.borderLight,
  },
  historyCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: SPACING.md },
  historyCardTitle: { fontSize: FONT_SIZES.lg, fontWeight: "bold", color: COLORS.textDark, marginBottom: 4 },
  historyCardDateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  historyCardDate: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  historyCardBadge: { backgroundColor: `${COLORS.success}15`, padding: 8, borderRadius: 20 },
  
  historyStatsGrid: { gap: SPACING.sm, marginBottom: SPACING.lg },
  detailsSection: { paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  detailsTitle: { fontSize: FONT_SIZES.sm, fontWeight: "bold", color: COLORS.textSecondary, marginBottom: SPACING.sm, textTransform: 'uppercase' },
  detailsGrid: { flexDirection: "row", gap: SPACING.sm },
  detailBox: { flex: 1, backgroundColor: COLORS.surfaceSecondary, borderRadius: BORDER_RADIUS.md, padding: SPACING.sm, alignItems: 'center' },
  detailLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 4, textTransform: 'uppercase', fontWeight: '600' },
  detailValue: { fontSize: FONT_SIZES.sm, fontWeight: "bold", color: COLORS.textDark },

  // Transactions
  transStatsRow: { flexDirection: "row", gap: SPACING.sm, marginBottom: SPACING.md },
  transStatBox: { flex: 1, backgroundColor: '#9333EA10', borderRadius: BORDER_RADIUS.md, padding: SPACING.sm, alignItems: "center" },
  transStatBoxLabel: { fontSize: FONT_SIZES.xs, color: "#9333EA", marginBottom: 4, fontWeight: '600' },
  transStatBoxValue: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: "#9333EA" },

  filterCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.sm, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
  searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surfaceSecondary, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: Platform.OS === 'ios' ? 12 : 4, gap: SPACING.sm, marginBottom: SPACING.sm },
  searchInput: { flex: 1, fontSize: FONT_SIZES.md, color: COLORS.textDark },
  directionFilterButtons: { flexDirection: 'row', gap: SPACING.sm },
  directionFilterBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: COLORS.surfaceSecondary, paddingVertical: 10, borderRadius: BORDER_RADIUS.md },
  directionFilterBtnActive: { backgroundColor: COLORS.primary },
  directionFilterBtnText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, fontWeight: '600' },
  directionFilterBtnTextActive: { color: 'white' },

  transactionCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
  transactionRow: { flexDirection: "row", alignItems: 'center', gap: SPACING.md },
  memberAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#9333EA15", alignItems: "center", justifyContent: "center" },
  memberAvatarText: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: "#9333EA" },
  transactionInfo: { flex: 1 },
  transactionMemberName: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: COLORS.textDark, marginBottom: 4 },
  metaRow: { flexDirection: "row", gap: SPACING.md },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: '500' },
  amountContainer: { alignItems: "flex-end" },
  transactionAmount: { fontSize: FONT_SIZES.lg, fontWeight: "bold" },
  idText: { fontSize: 10, color: COLORS.textLight, marginTop: 4, fontWeight: 'bold' },

  paginationContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.lg, padding: SPACING.sm, backgroundColor: COLORS.surface, borderRadius: 25, borderWidth: 1, borderColor: COLORS.borderLight },
  paginationBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: `${COLORS.primary}15`, alignItems: 'center', justifyContent: 'center' },
  paginationBtnDisabled: { backgroundColor: COLORS.surfaceSecondary, opacity: 0.5 },
  paginationText: { fontSize: FONT_SIZES.sm, fontWeight: 'bold', color: COLORS.textDark },

  // Modal Premium (Centered approach)
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: SPACING.lg, backgroundColor: 'rgba(0,0,0,0.3)' },
  modalContent: {
    width: "100%", backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
    maxHeight: '85%',
  },
  modalHeaderDecor: { height: 6, backgroundColor: COLORS.primary, width: '100%' },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: "bold", color: COLORS.textDark },
  closeModalBtn: { padding: 4, backgroundColor: COLORS.surfaceSecondary, borderRadius: 20 },
  
  modalBody: { padding: SPACING.lg },
  inputGroup: { marginBottom: SPACING.md },
  inputLabel: { fontSize: FONT_SIZES.sm, fontWeight: "bold", color: COLORS.textDark, marginBottom: SPACING.sm, textTransform: 'uppercase' },
  
  searchModalContainer: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surfaceSecondary, borderRadius: BORDER_RADIUS.lg, paddingHorizontal: SPACING.md, paddingVertical: Platform.OS === 'ios' ? 14 : 6, gap: SPACING.sm, borderWidth: 1, borderColor: COLORS.borderLight },
  searchModalInput: { flex: 1, fontSize: FONT_SIZES.md, color: COLORS.textDark },
  
  selectedMemberCard: { marginTop: SPACING.md, backgroundColor: `${COLORS.primary}08`, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: `${COLORS.primary}20` },
  selectedMemberHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  memberAvatarMedium: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  memberAvatarTextMedium: { fontSize: FONT_SIZES.lg, fontWeight: 'bold', color: '#FFF' },
  selectedMemberInfo: { flex: 1 },
  selectedMemberName: { fontSize: FONT_SIZES.md, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  selectedMemberDebt: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  changeMemberBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  
  membersListContainer: { marginTop: SPACING.sm, maxHeight: 200, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: BORDER_RADIUS.lg, backgroundColor: '#FFF', overflow: 'hidden' },
  memberListItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  memberListInfo: { flex: 1 },
  memberListName: { fontSize: FONT_SIZES.sm, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 2 },
  memberListDebt: { fontSize: 12, color: COLORS.error, fontWeight: '600' },
  noResultText: { padding: SPACING.lg, textAlign: 'center', color: COLORS.textLight, fontSize: FONT_SIZES.sm },

  amountInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: BORDER_RADIUS.lg, borderWidth: 2, borderColor: `${COLORS.primary}40`, paddingHorizontal: SPACING.lg },
  amountLargeInput: { flex: 1, fontSize: 32, fontWeight: 'bold', color: COLORS.textDark, paddingVertical: SPACING.md, textAlign: 'center' },
  currencySuffix: { fontSize: FONT_SIZES.md, fontWeight: 'bold', color: COLORS.textSecondary },
  
  payAllBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.error, paddingVertical: 12, borderRadius: BORDER_RADIUS.lg, marginTop: SPACING.sm, gap: 8 },
  payAllBtnText: { color: '#FFF', fontSize: FONT_SIZES.sm, fontWeight: 'bold' },

  modalFooter: { flexDirection: "row", gap: SPACING.md, padding: SPACING.lg, borderTopWidth: 1, borderTopColor: COLORS.borderLight, backgroundColor: COLORS.surfaceSecondary },
  btnCancel: { flex: 1, paddingVertical: 14, borderRadius: BORDER_RADIUS.lg, alignItems: "center", justifyContent: "center", backgroundColor: '#FFF', borderWidth: 1, borderColor: COLORS.borderLight },
  btnCancelText: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: COLORS.textSecondary },
  btnSubmit: { flex: 1.5, flexDirection: 'row', gap: 8, paddingVertical: 14, borderRadius: BORDER_RADIUS.lg, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnSubmitDisabled: { backgroundColor: COLORS.greyMedium, shadowOpacity: 0, elevation: 0 },
  btnSubmitText: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: "#FFF" },
});
