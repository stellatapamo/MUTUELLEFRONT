import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  TextInput,
  Alert,
  Animated,
  RefreshControl,
  Dimensions,
  Pressable,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from "../../constants/config";
import { useRepayments, useCreateRepayment, useLoans } from "../../hooks/useLoan";
import { useMembers, useAllMembers } from "../../hooks/useMember";
import { useCurrentSession, useSessions } from "../../hooks/useSession";
import { useMutuelleConfig } from "../../hooks/useConfig";
import { useNavigation } from "@react-navigation/native";
import { usePinContext } from "../../context/PinContext";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";
import { ScreenHeader, OperationResultModal } from "../../components/ui";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 🎨 Couleurs du thème vert
const GREEN_THEME = {
  primary: '#22C55E',
  secondary: '#16A34A',
  light: '#DCFCE7',
  gradient: ['#22C55E', '#16A34A', '#15803D'] as const,
  gradientLight: ['#F0FDF4', '#DCFCE7', '#BBF7D0'] as const,
  success: '#15803D',
  accent: '#059669',
};

// 💰 Utilitaire pour formater les montants
const formatMoney = (val: any, fallback = "--") => {
  const num = typeof val === "string" ? parseFloat(val) : val;
  return typeof num === "number" && !isNaN(num)
    ? `${num.toLocaleString("fr-FR")} FCFA`
    : fallback;
};

// 📅 Utilitaire pour formater les dates
const formatDate = (dateStr: string) => {
  if (!dateStr) return "--";
  try {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateStr.slice(0, 10);
  }
};

// 🔍 Composant de recherche simple
const SearchBar = ({ search, onSearchChange, placeholder }: any) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.searchContainer}>
      <View style={[styles.searchInputContainer, isFocused && styles.searchInputFocused]}>
        <Ionicons name="search" size={20} color={GREEN_THEME.primary} />
        <TextInput
          style={styles.searchInput}
          placeholder={placeholder}
          value={search}
          onChangeText={onSearchChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={COLORS.textLight}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange("")}>
            <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// 💳 Composant carte de remboursement
const RepaymentCard = ({ item, index }: any) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const animatedStyle = {
    opacity: animatedValue,
    transform: [
      {
        translateY: animatedValue.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
    ],
  };

  return (
    <Animated.View style={[styles.repaymentCard, animatedStyle]}>
      <LinearGradient
        colors={['#FFFFFF', '#FAFFFE']}
        style={styles.cardGradient}
      >
        {/* Header de la carte */}
        <View style={styles.cardHeader}>
          <View style={styles.memberInfo}>
            <View style={styles.memberAvatar}>
              <Text style={styles.memberInitials}>
                {(item.emprunt_info?.membre_nom || "?").substring(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={styles.memberDetails}>
              <Text style={styles.memberName}>
                {item.emprunt_info?.membre_nom || "--"}
              </Text>
              <Text style={styles.memberNumber}>
                ID: {item.emprunt_info?.membre_id || item.emprunt_info?.id || "--"}
              </Text>
            </View>
          </View>

          <View style={styles.amountContainer}>
            <Text style={styles.amount}>{formatMoney(item.montant)}</Text>
            <Text style={styles.date}>{formatDate(item.date_remboursement)}</Text>
          </View>
        </View>

        {/* Détails du remboursement */}
        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Reste à rembourser</Text>
              <Text style={styles.detailValue}>{formatMoney(item.emprunt_info?.montant_restant)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Intérêts total</Text>
              <Text style={styles.detailValue}>
                {formatMoney((item.emprunt_info?.montant_emprunte || 0) * ((item.emprunt_info?.taux_interet || 0) / 100))}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Emprunt Initial</Text>
              <Text style={styles.detailValue}>
                {formatMoney(item.emprunt_info?.montant_emprunte)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Net Perçu</Text>
              <Text style={styles.detailValue}>
                {formatMoney(item.emprunt_info?.net_percu || (item.emprunt_info?.montant_emprunte ? (item.emprunt_info.montant_emprunte * 0.9) : 0))}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Taux d'intérêt</Text>
              <Text style={styles.detailValue}>
                {item.emprunt_info?.taux_interet || 0}%
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Session</Text>
              <Text style={styles.detailValue}>{item.session_nom || "--"}</Text>
            </View>
          </View>
        </View>

        {/* Notes si présentes */}
        {item.notes && (
          <View style={styles.notesContainer}>
            <Ionicons name="document-text" size={16} color={COLORS.textSecondary} />
            <Text style={styles.notesText}>{item.notes}</Text>
          </View>
        )}

        {/* Indicateur de statut */}
        <View style={styles.statusIndicator}>
          <View style={[styles.statusDot, { backgroundColor: GREEN_THEME.success }]} />
          <Text style={styles.statusText}>Remboursement validé</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};
// ⚠️ Composant carte de pénalité
const PenaltyCard = ({ item, index, onPayPenalty, isReadOnly = false }: any) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const animatedStyle = {
    opacity: animatedValue,
    transform: [
      {
        translateY: animatedValue.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
    ],
  };

  return (
    <Animated.View style={[styles.repaymentCard, animatedStyle, { borderColor: COLORS.error + '40', borderWidth: 1 }]}>
      <LinearGradient
        colors={['#FFFFFF', '#FFF5F5']}
        style={styles.cardGradient}
      >
        <View style={styles.cardHeader}>
          <View style={styles.memberInfo}>
            <View style={[styles.memberAvatar, { backgroundColor: COLORS.error + '20' }]}>
              <Text style={[styles.memberInitials, { color: COLORS.error }]}>
                {(item.memberName || "?").substring(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={styles.memberDetails}>
              <Text style={styles.memberName}>{item.memberName}</Text>
              <Text style={styles.memberNumber}>ID: {item.memberId}</Text>
            </View>
          </View>
          <View style={styles.amountContainer}>
            <Text style={[styles.amount, { color: COLORS.error }]}>{formatMoney(item.penaltyAmount)}</Text>
            <Text style={[styles.date, { color: COLORS.error }]}>Pénalité due</Text>
          </View>
        </View>

        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Sessions de retard</Text>
              <Text style={[styles.detailValue, { color: COLORS.error, fontWeight: 'bold' }]}>{item.delaySessions} sessions</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Cycles de pénalité</Text>
              <Text style={styles.detailValue}>{item.periodsOfDelay}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Dette restante</Text>
              <Text style={styles.detailValue}>{formatMoney(item.remainingAmount)}</Text>
            </View>
            {!isReadOnly && (
              <TouchableOpacity
                style={[styles.emptyButton, { backgroundColor: COLORS.error, marginTop: 0, paddingVertical: 6, paddingHorizontal: 12, height: 'auto' }]}
                onPress={() => onPayPenalty(item)}
              >
                <Text style={[styles.emptyButtonText, { fontSize: 13 }]}>Payer pénalité</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

// 🆕 Modal d'ajout rapide (2 étapes max)
const AddRepaymentModal = ({
  visible,
  onClose,
  onSubmit,
  loading
}: any) => {
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState(1); // 1: Membre, 2: Détails

  const { data: membersRaw, isLoading: loadingMembers } = useAllMembers();
  const { data: loansRaw, isLoading: loadingLoans } = useLoans(); // Fetch ALL loans to match
  const { memberAccounts } = useAppContext();

  // Traitement des données
  const membersArr = useMemo(() => {
    return Array.isArray(membersRaw) ? membersRaw : [];
  }, [membersRaw]);

  const loansArr = useMemo(() => {
    if (!loansRaw) return [];
    if (Array.isArray(loansRaw)) return loansRaw;
    return (loansRaw as any).results || [];
  }, [loansRaw]);

  // 🔍 Recherche de membres avec debounce
  const [debouncedSearch, setDebouncedSearch] = useState(memberSearch);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(memberSearch), 300);
    return () => clearTimeout(timer);
  }, [memberSearch]);

  // 🔍 Vérifier s'il y a au moins un emprunt actif
  const hasAnyLoan = useMemo(() => {
    return membersArr.some(member => {
      const loan = loansArr.find((l: any) =>
        Number(l?.membre_info?.id) === Number(member.id) &&
        (l?.statut === 'EN_COURS' || l?.statut === 'EN_RETARD' || l?.statut === 'OUVERT')
      );
      if (!loan) return false;
      const acc = memberAccounts?.find(a => Number(a.memberId) === Number(member.id));
      const montantRestant = acc ? Number(acc.borrowAmount || 0) : Number(loan.montant_restant || 0);
      return montantRestant > 0;
    });
  }, [membersArr, loansArr, memberAccounts]);

  // Filtrage des membres par recherche et ayant un emprunt actif
  const filteredMembers = useMemo(() => {
    // 1. Ne garder que les membres ayant un emprunt en cours
    const membersWithLoans = membersArr.filter((member: any) => {
      const memberLoanData = loansArr.find((loan: any) =>
        (loan?.membre_info?.id === member.id || loan?.membre_numero?.toString() === member.id?.toString()) &&
        (loan?.statut === 'EN_COURS' || loan?.statut === 'EN_RETARD' || loan?.statut === 'OUVERT')
      );

      if (!memberLoanData) return false;

      const acc = memberAccounts?.find(a => Number(a.memberId) === Number(member.id));
      const montantRestant = acc ? Number(acc.borrowAmount || 0) : Number(memberLoanData.montant_restant || memberLoanData.montant_restant_a_rembourser || 0);
      return montantRestant > 0;
    });

    if (!debouncedSearch.trim()) return membersWithLoans;
    const searchLower = debouncedSearch.trim().toLowerCase();

    return membersWithLoans.filter((member: any) => {
      const nom = `${member.firstname} ${member.lastname}`;
      const numero = member.id.toString();
      const email = member.email || "";

      return (
        nom.toLowerCase().includes(searchLower) ||
        numero.toLowerCase().includes(searchLower) ||
        email.toLowerCase().includes(searchLower)
      );
    });
  }, [membersArr, loansArr, memberAccounts, debouncedSearch]);

  // 🎯 Trouve l'emprunt en cours du membre sélectionné
  const memberLoan = useMemo(() => {
    if (!selectedMember) return null;
    const loan = loansArr.find((loan: any) =>
      Number(loan?.membre_info?.id) === Number(selectedMember.id) &&
      (loan?.statut === 'EN_COURS' || loan?.statut === 'EN_RETARD' || loan?.statut === 'OUVERT')
    );

    if (!loan) return null;

    // 🔍 Enrichir avec le solde réel du compte
    const acc = memberAccounts?.find(a => Number(a.memberId) === Number(selectedMember.id));

    return {
      ...loan,
      montant_emprunte: Number(loan.montant_emprunte || loan.amount || 0),
      montant_rembourse: acc ? Math.max(0, Number(loan.montant_emprunte || loan.amount || 0) - Number(acc.borrowAmount || 0)) : Number(loan.montant_rembourse || 0),
      montant_restant: acc ? Number(acc.borrowAmount || 0) : Number(loan.montant_restant || 0),
      montant_total_a_rembourser: Number(loan.montant_total_a_rembourser || loan.montant_emprunte || loan.amount || 0)
    };
  }, [loansArr, selectedMember, memberAccounts]);

  const handleSelectMember = (member: any) => {
    setSelectedMember(member);
    setStep(2);
  };

  const handleSubmit = () => {
    if (!memberLoan || !amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs correctement.");
      return;
    }

    const numAmount = Number(amount);
    const maxAmount = memberLoan.montant_total_a_rembourser - memberLoan.montant_rembourse;

    if (numAmount > maxAmount) {
      Alert.alert(
        "Montant trop élevé",
        `Le montant maximum remboursable est de ${formatMoney(maxAmount)}`
      );
      return;
    }

    onSubmit({
      emprunt: memberLoan.id,
      membre: selectedMember.id,
      montant: numAmount,
      notes,
    });
  };

  const resetModal = () => {
    setSelectedMember(null);
    setMemberSearch("");
    setAmount("");
    setNotes("");
    setStep(1);
  };

  useEffect(() => {
    if (!visible) {
      setTimeout(resetModal, 300);
    }
  }, [visible]);

  const renderStep1 = () => (
    <View style={styles.modalStep}>
      <Text style={styles.modalStepTitle}>Sélectionner un membre</Text>

      {/* Recherche de membre */}
      <SearchBar
        search={memberSearch}
        onSearchChange={setMemberSearch}
        placeholder="Rechercher un membre..."
      />

      {loadingMembers ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={GREEN_THEME.primary} />
          <Text style={styles.loadingText}>Chargement des membres...</Text>
        </View>
      ) : !hasAnyLoan ? (
        <View style={styles.emptyState}>
          <Ionicons name="cash-outline" size={48} color={COLORS.textLight} />
          <Text style={[styles.emptyText, { color: COLORS.textLight, marginTop: 10 }]}>
            Aucun emprunt effectué
          </Text>
        </View>
      ) : filteredMembers.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="person-outline" size={48} color={COLORS.textLight} />
          <Text style={styles.emptyText}>
            {memberSearch ? "Aucun membre trouvé" : "Aucun membre disponible"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredMembers}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => {
            const nom = `${item.firstname} ${item.lastname}`;
            const numero = item.id.toString();
            const email = item.email || "";

            // Vérifier si ce membre a un emprunt en cours avec un montant restant
            const memberLoanData = loansArr.find((loan: any) =>
              loan?.membre_info?.id === item.id &&
              (loan?.statut === 'EN_COURS' || loan?.statut === 'EN_RETARD' || loan?.statut === 'OUVERT')
            );

            // Enrichir avec le solde réel du compte
            let hasLoan = false;
            if (memberLoanData) {
              const acc = memberAccounts?.find(a => Number(a.memberId) === Number(item.id));
              const montantRestant = acc ? Number(acc.borrowAmount || 0) : Number(memberLoanData.montant_restant || 0);
              hasLoan = montantRestant > 0;
            }

            return (
              <TouchableOpacity
                style={[
                  styles.memberCard,
                  !hasLoan && styles.memberCardDisabled
                ]}
                onPress={() => hasLoan ? handleSelectMember(item) : null}
                disabled={!hasLoan}
              >
                <View style={styles.memberCardContent}>
                  <View style={[
                    styles.memberAvatar,
                    !hasLoan && styles.memberAvatarDisabled
                  ]}>
                    <Text style={[
                      styles.memberInitials,
                      !hasLoan && styles.memberInitialsDisabled
                    ]}>
                      {nom.substring(0, 2).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.memberInfo}>
                    <Text style={[
                      styles.memberName,
                      !hasLoan && styles.memberNameDisabled,
                      hasLoan && { color: GREEN_THEME.primary }
                    ]}>
                      {nom}
                    </Text>


                  </View>

                  <View style={styles.memberStatus}>
                    {hasLoan ? (
                      <View style={styles.hasLoanBadge}>
                        <Ionicons name="cash" size={16} color={GREEN_THEME.primary} />
                        <Text style={styles.hasLoanText}>Emprunt actif</Text>
                      </View>
                    ) : (
                      <View style={styles.noLoanBadge}>
                        <Text style={styles.noLoanText}>Aucun emprunt</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          style={styles.membersList}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.modalStep}>
      <Text style={styles.modalStepTitle}>
        Remboursement pour {selectedMember?.firstname} {selectedMember?.lastname}
      </Text>

      {/* Informations sur l'emprunt */}
      {memberLoan && (
        <View style={styles.loanInfoCard}>
          <LinearGradient
            colors={GREEN_THEME.gradientLight}
            style={styles.loanInfoGradient}
          >
            <View style={styles.loanInfoHeader}>
              <Ionicons name="cash" size={24} color={GREEN_THEME.primary} />
              <Text style={styles.loanInfoTitle}>Emprunt en cours</Text>
            </View>

            <View style={styles.loanInfoDetails}>
              <View style={styles.loanInfoRow}>
                <Text style={styles.loanInfoLabel}>Montant emprunté</Text>
                <Text style={styles.loanInfoValue}>
                  {formatMoney(memberLoan.montant_emprunte)}
                </Text>
              </View>

              <View style={styles.loanInfoRow}>
                <Text style={styles.loanInfoLabel}>Net Perçu</Text>
                <Text style={[styles.loanInfoValue, { color: GREEN_THEME.primary }]}>
                  {formatMoney(memberLoan.montant_emprunte - (memberLoan.montant_emprunte * ((memberLoan.taux_interet || 0) / 100)))}
                </Text>
              </View>

              <View style={styles.loanInfoRow}>
                <Text style={styles.loanInfoLabel}>Taux d'intérêt</Text>
                <Text style={styles.loanInfoValue}>{memberLoan.taux_interet || 0}%</Text>
              </View>

              <View style={styles.loanInfoRow}>
                <Text style={styles.loanInfoLabel}>Total à rembourser</Text>
                <Text style={styles.loanInfoValue}>
                  {formatMoney(memberLoan.montant_total_a_rembourser)}
                </Text>
              </View>

              <View style={styles.loanInfoRow}>
                <Text style={styles.loanInfoLabel}>Déjà remboursé</Text>
                <Text style={styles.loanInfoValue}>
                  {formatMoney(memberLoan.montant_rembourse)}
                </Text>
              </View>

              <View style={[styles.loanInfoRow, styles.loanInfoRowHighlight]}>
                <Text style={styles.loanInfoLabelHighlight}>Restant à rembourser</Text>
                <Text style={styles.loanInfoValueHighlight}>
                  {formatMoney(memberLoan.montant_total_a_rembourser - memberLoan.montant_rembourse)}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>
      )}

      {/* Formulaire de remboursement */}
      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Montant du remboursement *</Text>
          <TextInput
            style={styles.modalInput}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            keyboardType="numeric"
            placeholderTextColor={COLORS.textLight}
          />
          {memberLoan && (
            <View>
              <Text style={styles.inputHint}>
                Maximum possible: {formatMoney(memberLoan.montant_total_a_rembourser - memberLoan.montant_rembourse)}
              </Text>

              {amount && Number(amount) > 0 && Number(amount) <= (memberLoan.montant_total_a_rembourser - memberLoan.montant_rembourse) && (
                <View style={styles.projectedInfoBox}>
                  <Text style={styles.projectedBoxTitle}>Situation après paiement</Text>
                  <View style={styles.projectedRow}>
                    <Text style={styles.projectedLabel}>Dette restante prévue</Text>
                    <Text style={[styles.projectedValue, { color: GREEN_THEME.primary }]}>
                      {formatMoney((memberLoan.montant_total_a_rembourser - memberLoan.montant_rembourse) - Number(amount))}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Notes (optionnel)</Text>
          <TextInput
            style={[styles.modalInput, styles.modalInputMultiline]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Ajouter une note..."
            multiline
            numberOfLines={3}
            placeholderTextColor={COLORS.textLight}
          />
        </View>
      </View>

      <View style={styles.modalButtons}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setStep(1)}
        >
          <Ionicons name="arrow-back" size={20} color={GREEN_THEME.primary} />
          {/* <Text style={styles.backButtonText}>Retour</Text> */}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.submitButtonText}>Valider</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={30} style={StyleSheet.absoluteFillObject} tint="dark" pointerEvents="none" />
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={GREEN_THEME.gradient}
            style={styles.modalHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={GREEN_THEME.primary} />
            </TouchableOpacity>
            <View style={styles.modalHeaderCenter}>
              <Text style={styles.modalTitle}>Remboursement</Text>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>Étape {step}/2</Text>
              </View>
            </View>
            <View style={{ width: 40 }} />
          </LinearGradient>

          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "padding"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
            style={{ flex: 1 }}
          >
            <View style={styles.modalContent}>
              {step === 1 ? renderStep1() : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: SPACING.xxl }} keyboardShouldPersistTaps="handled"
                >
                  {renderStep2()}
                </ScrollView>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </View>
    </Modal>
  );
};

// 📱 Composant principal
export default function RepaymentsScreen() {
  const navigation = useNavigation();
  const { lockCount } = usePinContext();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [pendingRepaymentData, setPendingRepaymentData] = useState<any>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const [activeTab, setActiveTab] = useState<'repayments' | 'penalties'>('repayments');

  // Data hooks
  const { data: repaymentsRaw, isLoading, refetch } = useRepayments({ pageSize: 500 });
  const { data: loansRaw, refetch: refetchLoans } = useLoans({ pageSize: 500 });
  const { data: membersRaw } = useAllMembers();
  const { data: session } = useCurrentSession();
  const { data: allSessionsRaw } = useSessions();
  const { data: mutuelleConfig } = useMutuelleConfig();
  const createRepayment = useCreateRepayment();
  const appContextData = useAppContext();
  const { memberAccounts, refreshFinancialData } = appContextData;
  const { user } = useAuthContext();
  const adminRole = (appContextData as any)?.adminProfile?.role || user?.role || 'MEMBRE';
  const isReadOnly = adminRole === 'PRESIDENT';

  // Traitement des données avec gestion pagination DRF
  const repaymentsArr = useMemo(() => {
    const raw = Array.isArray(repaymentsRaw) ? repaymentsRaw : (repaymentsRaw as any)?.results || [];
    const allLoans = Array.isArray(loansRaw) ? loansRaw : (loansRaw as any)?.results || [];

    // 1. Trier les remboursements par date croissante pour calculer le cumul
    const sortedRaw = [...raw].sort((a: any, b: any) =>
      new Date(a.date_remboursement || a.date || 0).getTime() - new Date(b.date_remboursement || b.date || 0).getTime()
    );

    const cumulativeRepayments = new Map<string, number>();

    const processed = sortedRaw.map((rep: any) => {
      // 1. Tenter de trouver l'emprunt par ID direct
      const repLoanId = rep.emprunt || rep.empruntId || rep.loanId || (rep.notes && rep.notes.match(/loan[:\s]+(\d+)/i)?.[1]);
      const memberIdFromRep = rep.membre || rep.membreId || rep.membre_id || rep.accountMemberId || rep.emprunt_info?.membre_id;

      let originalLoan = allLoans.find((l: any) => {
        const lId = l.id?.toString();
        const rLId = repLoanId?.toString();
        const rEInfoId = rep.emprunt_info?.id?.toString();
        return (rLId && lId === rLId) || (rEInfoId && lId === rEInfoId);
      });

      // 2. Recherche par membre si pas trouvé par ID (Prendre le prêt en cours le plus pertinent)
      if (!originalLoan && memberIdFromRep) {
        originalLoan = allLoans.find((l: any) =>
          (l.membre_info?.id?.toString() === memberIdFromRep.toString() ||
            l.membre_numero?.toString() === memberIdFromRep.toString()) &&
          l.statut === 'EN_COURS'
        );
      }

      // 3. Récupération du nom de session (Fallback sur session courante si nécessaire)
      const currentSessionName = session?.nom || session?.name || "Session courante";
      const repSessionName = rep.session_nom || rep.sessionName || rep.session?.nom || rep.session?.name;
      const finalSessionName = (repSessionName && repSessionName !== "Session courante") ? repSessionName : currentSessionName;

      if (originalLoan) {
        const lId = originalLoan.id.toString();
        const initial = originalLoan.montant_emprunte || originalLoan.amount || 0;
        const configRate = mutuelleConfig?.loanInterestRatePercent || mutuelleConfig?.taux_interet || 0;
        const rate = (originalLoan.taux_interet || originalLoan.taux) ? Number(originalLoan.taux_interet || originalLoan.taux) : configRate;
        const netPercu = initial - (initial * (rate / 100));
        const totalDue = originalLoan.montant_total_a_rembourser || (originalLoan.montant_a_rembourser || initial);

        // Calcul du cumul historique pour ce prêt
        const prevPaid = cumulativeRepayments.get(lId) || 0;
        const currentRepayment = Number(rep.montant || 0);
        const newPaid = prevPaid + currentRepayment;
        cumulativeRepayments.set(lId, newPaid);

        // Reste à rembourser au moment de ce paiement
        const montantRestant = Math.max(0, totalDue - newPaid);

        return {
          ...rep,
          session_nom: finalSessionName,
          emprunt_info: {
            ...rep.emprunt_info,
            id: originalLoan.id,
            montant_emprunte: initial,
            montant_total_a_rembourser: totalDue,
            montant_restant: montantRestant,
            taux_interet: rate,
            net_percu: netPercu
          }
        };
      }

      // Fallback partiel si RIEN n'est trouvé
      return {
        ...rep,
        session_nom: finalSessionName
      };
    });

    // Retourner la liste inversée (du plus récent au plus ancien)
    return processed.reverse();
  }, [repaymentsRaw, loansRaw, mutuelleConfig, session]);

  // 🔍 Recherche filtrée avec debounce
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filteredRepayments = useMemo(() => {
    if (!debouncedSearch.trim()) return repaymentsArr;
    const searchLower = debouncedSearch.trim().toLowerCase();

    return repaymentsArr.filter((item: any) => {
      const nom = item?.emprunt_info?.membre_nom || "";
      const numero = (item?.emprunt_info?.membre_id || item?.emprunt_info?.id || "").toString();
      const notes = item?.notes || "";
      const montant = item?.montant?.toString() || "";

      return (
        nom.toLowerCase().includes(searchLower) ||
        numero.toLowerCase().includes(searchLower) ||
        notes.toLowerCase().includes(searchLower) ||
        montant.includes(searchLower.replace(/\s/g, ''))
      );
    });
  }, [repaymentsArr, debouncedSearch]);

  // 🔴 Calcul des pénalités
  const penaltiesData = useMemo(() => {
    if (!allSessionsRaw || !loansRaw) return [];

    const allSessions = Array.isArray(allSessionsRaw) ? allSessionsRaw : (allSessionsRaw as any).results || [];
    const allLoans = Array.isArray(loansRaw) ? loansRaw : (loansRaw as any).results || [];
    const sortedSessions = [...allSessions].sort((a, b) => new Date(a.date_creation).getTime() - new Date(b.date_creation).getTime());

    // Trouver l'index de la session courante
    const currentIndex = sortedSessions.findIndex(s => s.id === session?.id || s.statut === 'EN_COURS' || s.status === 'IN_PROGRESS' || s.is_en_cours === true);
    if (currentIndex === -1) return [];

    const penaltyThreshold = mutuelleConfig?.loanPenaltySessionThreshold || 3;
    const penaltyAmount = mutuelleConfig?.loanPenaltyFixedAmount || 5000;

    const penalties = [];

    for (const loan of allLoans) {
      if (loan.statut !== 'EN_COURS' && loan.statut !== 'EN_RETARD') continue;

      const mId = loan.membre_info?.id || loan.membre_numero;
      const memberAcc = memberAccounts?.find(acc => acc.memberId?.toString() === mId?.toString());
      const remainingAmount = memberAcc ? Number(memberAcc.borrowAmount || 0) : Number(loan.montant_restant_a_rembourser || 0);

      if (remainingAmount <= 0) continue; // Remboursement complet effectué

      // Chercher le dernier remboursement pour cet emprunt
      const loanRepayments = repaymentsArr.filter(r => r.emprunt_info?.id?.toString() === loan.id?.toString());

      let lastActivitySessionId = loan.session_id || loan.session?.id;

      if (loanRepayments.length > 0) {
        // Le dernier remboursement réinitialise le compteur
        const sortedRepayments = [...loanRepayments].sort((a, b) => new Date(b.date_remboursement).getTime() - new Date(a.date_remboursement).getTime());
        const lastRepayment = sortedRepayments[0];
        const repSessionName = lastRepayment.session_nom;
        const s = sortedSessions.find(s => s.nom === repSessionName || s.name === repSessionName);
        if (s) lastActivitySessionId = s.id;
      }

      let baselineIndex = sortedSessions.findIndex(s => s.id === lastActivitySessionId);
      if (baselineIndex === -1) {
        // Fallback sur la date de l'emprunt
        const loanDate = new Date(loan.date_emprunt || loan.date).getTime();
        for (let i = 0; i < sortedSessions.length; i++) {
          if (new Date(sortedSessions[i].date_creation).getTime() >= loanDate) {
            baselineIndex = i;
            break;
          }
        }
      }

      if (baselineIndex !== -1 && currentIndex > baselineIndex) {
        const delaySessions = currentIndex - baselineIndex;
        if (delaySessions >= penaltyThreshold) {
          const periodsOfDelay = Math.floor(delaySessions / penaltyThreshold);
          const totalPenalty = periodsOfDelay * penaltyAmount;

          if (totalPenalty > 0) {
            penalties.push({
              id: `penalty_${loan.id}`,
              memberId: mId,
              memberName: loan.membre_info?.membre_nom || loan.membre_nom || `Membre #${mId}`,
              loanId: loan.id,
              remainingAmount,
              delaySessions,
              periodsOfDelay,
              penaltyAmount: totalPenalty,
            });
          }
        }
      }
    }
    return penalties;
  }, [allSessionsRaw, loansRaw, repaymentsArr, session, mutuelleConfig, memberAccounts]);

  // Gestion du refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetch(),
      refetchLoans(),
      refreshFinancialData()
    ]);
    setRefreshing(false);
  }, [refetch, refetchLoans, refreshFinancialData]);

  // Gestion ajout remboursement (Triggered by Modal)
  const handleAddRepayment = useCallback(async (data: any) => {
    // Determine member name for confirmation
    const memberObj = Array.isArray(membersRaw)
      ? membersRaw.find((m: any) => m.id.toString() === data.membre.toString())
      : null;
    const memberName = memberObj ? `${memberObj.firstname} ${memberObj.lastname}` : 'Membre ID: ' + data.membre;

    const allLoans = Array.isArray(loansRaw) ? loansRaw : (loansRaw as any)?.results || [];
    const loan = allLoans.find((l: any) => l.id?.toString() === data.emprunt?.toString());
    const acc = memberAccounts?.find(a => Number(a.memberId) === Number(data.membre));

    // Total remaining before this payment
    const totalDue = loan ? (loan.montant_total_a_rembourser || (loan.montant_emprunte || loan.amount || 0)) : 0;
    const alreadyPaid = acc ? Math.max(0, Number(loan?.montant_emprunte || loan?.amount || 0) - Number(acc.borrowAmount || 0)) : (loan?.montant_rembourse || 0);
    const beforeBalance = totalDue - alreadyPaid;
    const afterBalance = Math.max(0, beforeBalance - data.montant);

    setPendingRepaymentData(data);

    setConfirmationData({
      type: 'REMBOURSEMENT',
      amount: data.montant,
      memberName: memberName,
      memberId: data.membre?.toString(),
      sessionName: session?.name || "Session Courante",
      date: new Date(),
      details: [
        { label: 'Dette avant', value: formatMoney(beforeBalance) },
        { label: 'Montant versé', value: formatMoney(data.montant), isImportant: true },
        { label: 'Reste à payer', value: formatMoney(afterBalance), isImportant: true },
        { label: 'Note', value: data.notes || 'Aucune' }
      ]
    });

    setShowConfirmationModal(true);
  }, [session, membersRaw, loansRaw, memberAccounts]);

  const handleConfirmRepayment = async () => {
    if (!pendingRepaymentData) return;
    const montant = pendingRepaymentData.montant;

    try {
      await createRepayment.mutateAsync({
        ...pendingRepaymentData,
        session: session?.id,
      });

      // Wait for all data refreshes to complete
      await Promise.all([
        refetch(),
        refetchLoans(),
        refreshFinancialData()
      ]);

      // Close modals after data is refreshed
      setShowConfirmationModal(false);
      setModalVisible(false);

      setResultModal({
        visible: true,
        type: 'success',
        title: 'Remboursement validé !',
        message: `Le versement de ${formatMoney(montant)} a été enregistré avec succès.`,
      });
    } catch (error: any) {
      setShowConfirmationModal(false);
      setResultModal({
        visible: true,
        type: 'error',
        title: 'Erreur',
        message: error?.userFriendlyMessage || "Impossible d'enregistrer le remboursement.",
      });
    }
  };

  const handlePayPenalty = (penalty: any) => {
    Alert.alert(
      "Simulation de paiement",
      `Paiement de ${formatMoney(penalty.penaltyAmount)} pour la pénalité de ${penalty.memberName} enregistré avec succès !`,
      [{ text: "OK" }]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header avec gradient et navigation */}
      <ScreenHeader
        title="Remb. & pénalités"
        subtitle={activeTab === 'repayments' ? `${filteredRepayments.length} remboursement${filteredRepayments.length > 1 ? 's' : ''}${search ? ` sur ${repaymentsArr.length}` : ''}` : `${penaltiesData.length} pénalité${penaltiesData.length > 1 ? 's' : ''}`}
        colors={GREEN_THEME.gradient as any}
        rightComponent={
          !isReadOnly ? (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setModalVisible(true)}
            >
              <Ionicons name="add" size={24} color={GREEN_THEME.primary} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'repayments' && styles.activeTab]}
          onPress={() => setActiveTab('repayments')}
        >
          <Ionicons name="receipt-outline" size={20} color={activeTab === 'repayments' ? GREEN_THEME.primary : COLORS.textLight} />
          <Text style={[styles.tabText, activeTab === 'repayments' && styles.activeTabText]}>
            Historique
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'penalties' && styles.activeTab]}
          onPress={() => setActiveTab('penalties')}
        >
          <Ionicons name="alert-circle-outline" size={20} color={activeTab === 'penalties' ? COLORS.error : COLORS.textLight} />
          <Text style={[styles.tabText, activeTab === 'penalties' && { color: COLORS.error, fontWeight: 'bold' }]}>
            Pénalités
          </Text>
          {penaltiesData.length > 0 && (
            <View style={[styles.badge, { backgroundColor: COLORS.error }]}>
              <Text style={styles.badgeText}>{penaltiesData.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Zone de recherche */}
      {activeTab === 'repayments' && (
        <SearchBar
          search={search}
          onSearchChange={setSearch}
          placeholder="Rechercher un membre, montant..."
        />
      )}

      {/* Liste principale */}
      <View style={styles.listContainer}>
        {isLoading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={GREEN_THEME.primary} />
            <Text style={styles.loadingText}>Chargement...</Text>
          </View>
        ) : activeTab === 'repayments' ? (
          filteredRepayments.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LinearGradient
                colors={GREEN_THEME.gradient}
                style={styles.emptyGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="receipt-outline" size={64} color={GREEN_THEME.primary} />
                <Text style={styles.emptyTitle}>
                  {search ? "Aucun résultat" : "Aucun historique de remboursement"}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {search
                    ? "Essayez de modifier votre recherche"
                    : "Les remboursements apparaîtront ici une fois effectués"
                  }
                </Text>
              </LinearGradient>
            </View>
          ) : (
            <FlatList
              data={filteredRepayments}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <RepaymentCard item={item} index={index} />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  colors={[GREEN_THEME.primary]}
                  tintColor={GREEN_THEME.primary}
                />
              }
              initialNumToRender={10}
              maxToRenderPerBatch={5}
              windowSize={10}
              removeClippedSubviews={true}
              getItemLayout={(data, index) => ({
                length: 200,
                offset: 200 * index,
                index,
              })}
            />
          )
        ) : (
          /* Liste des pénalités */
          penaltiesData.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyGradient, { backgroundColor: '#F9FAFB' }]}>
                <Ionicons name="checkmark-circle-outline" size={64} color={GREEN_THEME.primary} />
                <Text style={[styles.emptyTitle, { color: COLORS.text }]}>
                  Aucune pénalité
                </Text>
                <Text style={[styles.emptySubtitle, { color: COLORS.textLight }]}>
                  Tous les membres sont à jour dans leurs paiements.
                </Text>
              </View>
            </View>
          ) : (
            <FlatList
              data={penaltiesData}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <PenaltyCard item={item} index={index} onPayPenalty={handlePayPenalty} isReadOnly={isReadOnly} />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  colors={[COLORS.error]}
                  tintColor={COLORS.error}
                />
              }
            />
          )
        )}
      </View>

      <AddRepaymentModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleAddRepayment}
        loading={createRepayment.isPending}
      />

      {/* Confirmation Modal */}
      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={handleConfirmRepayment}
        onCancel={() => setShowConfirmationModal(false)}
        loading={createRepayment.isPending}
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
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Header
  header: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
  },
  headerContent: {
    paddingTop: SPACING.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  counterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  counterText: {
    fontSize: FONT_SIZES.md,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },

  // Search
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    height: 48,
    borderWidth: 2,
    borderColor: 'transparent',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchInputFocused: {
    borderColor: GREEN_THEME.primary,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },

  // List
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    margin: SPACING.lg,
  },
  emptyGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: GREEN_THEME.primary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  emptyButton: {
    backgroundColor: GREEN_THEME.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  emptyButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },

  // Repayment Cards
  repaymentCard: {
    marginVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.xl,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardGradient: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: GREEN_THEME.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  memberAvatarDisabled: {
    backgroundColor: COLORS.border,
  },
  memberInitials: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: GREEN_THEME.primary,
  },
  memberInitialsDisabled: {
    color: COLORS.textLight,
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  memberNameDisabled: {
    color: COLORS.textLight,
  },
  memberNumber: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  memberNumberDisabled: {
    color: COLORS.textLight,
  },
  memberEmail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  memberEmailDisabled: {
    color: COLORS.textLight,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: GREEN_THEME.primary,
  },
  date: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  cardDetails: {
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  notesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GREEN_THEME.light,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
  },
  notesText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontStyle: 'italic',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.sm,
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: 4,
  },
  stepBadgeText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '700',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: GREEN_THEME.primary,
    flex: 1,
    textAlign: 'center',
  },
  stepIndicator: {
    width: 40,
    alignItems: 'center',
  },
  stepText: {
    fontSize: FONT_SIZES.sm,
    color: GREEN_THEME.primary,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  modalStep: {
    flex: 1,
    paddingVertical: SPACING.lg,
  },
  modalStepTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },

  // Members list
  membersList: {
    flex: 1,
    marginTop: SPACING.md,
  },
  memberCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  memberCardDisabled: {
    opacity: 0.6,
  },
  memberCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  memberStatus: {
    alignItems: 'flex-end',
  },
  hasLoanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GREEN_THEME.light,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  hasLoanText: {
    marginLeft: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: GREEN_THEME.primary,
    fontWeight: '500',
  },
  noLoanBadge: {
    backgroundColor: COLORS.border,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  noLoanText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textLight,
  },

  // Loan info card
  loanInfoCard: {
    marginBottom: SPACING.lg,
  },
  loanInfoGradient: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  loanInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  loanInfoTitle: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: GREEN_THEME.primary,
  },
  loanInfoDetails: {
    backgroundColor: 'white',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  loanInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  loanInfoRowHighlight: {
    backgroundColor: GREEN_THEME.light,
    marginHorizontal: -SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 0,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.sm,
  },
  loanInfoLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  loanInfoValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  loanInfoLabelHighlight: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: GREEN_THEME.primary,
  },
  loanInfoValueHighlight: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: GREEN_THEME.primary,
  },

  // Form
  formContainer: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  modalInputMultiline: {
    height: 80,
    textAlignVertical: 'top',
  },
  inputHint: {
    fontSize: FONT_SIZES.sm,
    color: GREEN_THEME.primary,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },

  // Buttons
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.lg,

  },
  backButtonText: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: GREEN_THEME.primary,
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GREEN_THEME.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    elevation: 2,

  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: 'white',
    fontWeight: '600',
  },

  // Empty state in modal
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  projectedInfoBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.2)',
  },
  projectedBoxTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: GREEN_THEME.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  projectedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  projectedLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  projectedValue: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    marginTop: -SPACING.md,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.background,
    gap: SPACING.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  activeTab: {
    borderColor: GREEN_THEME.primary,
    backgroundColor: '#F0FDF4', // Light green surface
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  activeTabText: {
    color: GREEN_THEME.primary,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
