import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Alert,
  Animated,
  RefreshControl,
  Image,
} from "react-native";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, GRADIENTS } from "../../constants/config";
import { useMemberDetailByUser, useMemberFinance } from "../../hooks/useMember";
import { useCurrentUser } from "../../hooks/useAuth";
import { useMutuelleConfig } from "../../hooks/useConfig";
import { useMemberAccountByMemberId } from "../../hooks/useAccount";
import { useCurrentSession } from "../../hooks/useSession";
import { useCurrentExercise } from "../../hooks/useExercise";
import { useLoans } from "../../hooks/useLoan"; // ✅ Added hook for loans
import { useAssistanceTypes } from "../../hooks/useAssistance"; // NEW IMPORT
import { useTransactions } from "../../hooks/useTransaction"; // ✅ Pour compter les emprunts réels
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from "@react-navigation/native";
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import { toNumber } from "lodash";
import type { BorrowingCeilingInterval } from "../../types/context.types";
import { BorrowingCeilingIntervals } from "../../components/BorrowingCeilingIntervals";
import { getProgressColor } from "../../utils/colorUtils";
import { ScreenHeader } from "../../components/ui";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// 🔧 Helper Functions
const formatMoney = (amount: any): string => {
  if (amount === undefined || amount === null) return '0 FCFA';
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(num)) return '0 FCFA';
  return `${num.toLocaleString('fr-FR')} FCFA`;
};

const formatDate = (dateString: string | undefined | null): string => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
};

// 🎨 Status Badge Component
interface StatusBadgeProps {
  status: boolean;
  type: 'global' | 'inscription' | 'solidarity';
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type }) => {
  const backgroundColor = status ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
  const textColor = status ? '#059669' : '#DC2626';
  const borderColor = status ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)';
  const icon = status ? 'checkmark-circle' : 'alert-circle';
  const text = status ? 'En règle' : 'Non à jour';

  return (
    <View style={[styles.statusBadge, { backgroundColor, borderColor, borderWidth: 1 }]}>
      <Ionicons name={icon} size={16} color={textColor} />
      <Text style={[styles.statusText, { color: textColor }]}>{text}</Text>
    </View>
  );
};

// 💰 Financial Summary Component
interface FinancialSummaryProps {
  savings: number;
  interest: number;
}

const FinancialSummary: React.FC<FinancialSummaryProps> = ({ savings, interest }) => {
  return (
    <View style={styles.summaryContainer}>
      <LinearGradient
        colors={['#2563EB', '#1E40AF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summaryGradient}
      >
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Épargne</Text>
            <Text style={styles.summaryValue}>
              {formatMoney(savings)}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Dette ( Emprunt)</Text>
            <Text style={styles.summaryValue}>
              {formatMoney(interest)}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

// 💳 Financial Card Component
interface FinancialCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: string;
  color: string;
  progress?: number;
  style?: any;
}

const FinancialCard: React.FC<FinancialCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  color,
  progress,
  style,
}) => {
  return (
    <View style={[styles.financialCard, style]}>
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, { backgroundColor: `${color}15` }]}>
            <Ionicons name={icon as any} size={22} color={color} />
          </View>
          <Text style={styles.cardTitle}>{title}</Text>
        </View>

        <View style={styles.cardBody}>
          <Text style={[styles.cardValue, { color: '#1F2937' }]}>{value}</Text>
          {subtitle && <Text style={styles.cardSubtitle}>{subtitle}</Text>}

          {progress !== undefined && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(progress, 100)}%`, backgroundColor: color },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>{Math.round(progress)}%</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

// ⚡ Quick Action Card Component
interface QuickActionCardProps {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  onPress: () => void;
}

const QuickActionCard: React.FC<QuickActionCardProps> = ({
  title,
  subtitle,
  icon,
  color,
  onPress,
}) => {
  return (
    <TouchableOpacity style={styles.quickActionCard} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.quickActionContent}>
        <View style={[styles.quickActionIcon, { backgroundColor: `${color}15` }]}>
          <Ionicons name={icon as any} size={24} color={color} />
        </View>
        <View style={styles.quickActionInfo}>
          <Text style={styles.quickActionTitle}>{title}</Text>
          <Text style={styles.quickActionSubtitle}>{subtitle}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// 📱 Composant principal
export default function MemberDashboardScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  // --- 1. Top Level Hooks (Always called) ---
  const { data: user } = useCurrentUser();
  const { data: member, isLoading: loadingMember, error, refetch } = useMemberDetailByUser(user?.id?.toString() || "");
  const { data: fullMemberData, isLoading: loadingFinance } = useMemberFinance(member?.id?.toString() || "");
  const { data: memberAccount, isLoading: loadingAccount } = useMemberAccountByMemberId(member?.id?.toString() || "");
  const { data: memberLoans } = useLoans({ accountMemberId: member?.id });
  const { data: config } = useMutuelleConfig();
  const { data: currentExercise } = useCurrentExercise();
  const { data: session } = useCurrentSession();
  const { refreshing, handleRefresh } = useGlobalRefresh();

  const safeMember = member || ({} as any);
  // ✅ Récupérer les transactions pour compter les emprunts réels en fallback
  const { data: transactionsRaw } = useTransactions({ memberId: user?.id });

  // Extraire les données financières avec une robustesse maximale
  const financeData = React.useMemo(() => {
    // 1. La source la plus fiable pour un membre est le résultat de /members/me (donnees_financieres)
    
    if ((member as any)?.donnees_financieres) return (member as any).donnees_financieres;
    if (fullMemberData) return fullMemberData.data;
    return {};
  }, [fullMemberData, member]);

  const safeAccount = useMemo(() => memberAccount || {}, [memberAccount]);

  const isExemptFromSolidarity = useMemo(() => {
    if (!safeMember.createdAt || !session?.date_creation) return false;
    // Simple robust date comparison
    try {
      return new Date(safeMember.createdAt) > new Date(session.date_creation);
    } catch (e) { return false; }
  }, [safeMember.createdAt, session?.date_creation]);

  // --- 3. Calculations ---
  const sessionSolidarityAmount = session?.solidarityAmount || config?.solidarityFeeAmount || 0;
  
  const globalRegistrationFee = toNumber(config?.registrationFeeAmount) || 0;
  const dejaVerse = Math.max(0, (toNumber(safeMember.registrationAmount) || 150000) - (toNumber(safeMember.unpaidRegistrationAmount) || 0));
  const totalInscription = globalRegistrationFee || toNumber(safeMember.registrationAmount) || 10000;
  const resteInscription = Math.max(0, totalInscription - dejaVerse);
  const payeInscription = Math.min(totalInscription, dejaVerse);
  const inscriptionProgress = totalInscription > 0 ? (payeInscription / totalInscription) * 100 : 0;

  // Use safeMember here
  const isEnRegle = !!(safeMember.isActive && (resteInscription === 0) && ((safeMember.solidarityAmount || 0) >= sessionSolidarityAmount));

  const userName = user?.nom_complet || user?.first_name || "Membre";
  const firstName = userName.split(' ')[0] || "Membre";

  const montantSolidariteAttendu = isExemptFromSolidarity ? 0 : (toNumber(financeData?.solidarite?.montant_solidarite_session_courante) || sessionSolidarityAmount || 1);
  const montantSolidaritePaye = toNumber(financeData?.solidarite?.montant_paye_session_courante) || 0;

  const epargneTotal = (safeAccount as any)?.savingAmount ?? (safeMember as any)?.savingAmount ?? financeData?.epargne?.epargne_totale ?? 0;
  const solidariteTotal = (safeAccount as any)?.solidarityAmount ?? (safeMember as any)?.solidarityAmount ?? montantSolidaritePaye;

  const solidarityProgress = isExemptFromSolidarity ? 100 : (solidariteTotal * 100) / (montantSolidariteAttendu > 0 ? montantSolidariteAttendu : 1);

  const calculateBorrowingPotential = (savings: number) => {
    if (savings <= 500000) return savings * 5;
    if (savings <= 1000000) return savings * 4;
    if (savings <= 1500000) return savings * 3;
    if (savings <= 2000000) return savings * 2;
    return savings * 1.5;
  };
  const maxEmpruntable = calculateBorrowingPotential(epargneTotal);
  const { data: assistanceTypes } = useAssistanceTypes();
  const [showAssistanceModal, setShowAssistanceModal] = useState(false);
  const [showInscriptionModal, setShowInscriptionModal] = useState(false);


  const totalLoansCount = memberLoans ? memberLoans.length : ((safeAccount as any)?.loanCount ?? (safeAccount as any)?.loans?.length ?? 0);
  const empruntEnCours = financeData?.emprunt?.a_emprunt_en_cours || ((safeAccount as any)?.borrowAmount > 0) || ((safeMember as any)?.borrowAmount > 0);
  const montantEmprunt = financeData?.emprunt?.montant_restant_a_rembourser ?? (safeAccount as any)?.borrowAmount ?? (safeMember as any)?.borrowAmount ?? 0;
  const memberNumber = safeMember.id || "---";

  // --- 4. Render Logic (Conditional returns happen AFTER all hooks) ---


  const isDataLoading = loadingMember || (!!member && (loadingFinance || loadingAccount));

  const handleProfilePress = () => navigation.navigate('Profile' as never);
  const handleNotificationsPress = () => navigation.navigate('Notifications' as never);






  if (isDataLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={[COLORS.primaryLight, COLORS.surface]} style={styles.loadingGradient}>
          <Animated.View style={styles.loadingContent}>
            <Ionicons name="wallet-outline" size={56} color={COLORS.primary} />
            <Text style={styles.loadingText}>Chargement de votre espace...</Text>
          </Animated.View>
        </LinearGradient>
      </View>
    );
  }

  if (error || !member) {
    return (
      <View style={styles.errorContainer}>
        <LinearGradient colors={['#FEF2F2', '#FFFFFF']} style={styles.errorGradient}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle-outline" size={64} color={COLORS.error} />
          </View>
          <Text style={styles.errorTitle}>Oups ! Une erreur s'est produite</Text>
          <Text style={styles.errorText}>
            Nous ne parvenons pas à récupérer vos informations. Vérifiez votre connexion.
          </Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.retryButton}>
            <Ionicons name="refresh" size={20} color="white" />
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  }

  // --- 5. Main Render ---
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1E40AF" translucent />
      <View style={styles.backgroundDecorator} />

      {/* Header amélioré */}
      <ScreenHeader
        title={`Bonjour, ${firstName} 👋`}
        colors={['#1e3a8a', '#3b82f6']}
        showBackButton={false}
        rightComponent={
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={handleNotificationsPress}
          >
            <Ionicons name="notifications-outline" size={24} color="white" />
          </TouchableOpacity>
        }
      >
        <View style={styles.globalStatusContainer}>
          <StatusBadge status={isEnRegle} type="global" />
          <Text style={styles.memberNumber}>N° {memberNumber}</Text>
        </View>
      </ScreenHeader>

      {/* Contenu scrollable */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
            tintColor={'#3b82f6'}
          />
        }
      >
        {/* Summary overlapping */}
        <View style={styles.summaryWrapper}>
          <FinancialSummary
            savings={epargneTotal}
            interest={financeData?.epargne?.montant_interets_separe || financeData?.borrowAmount || 0}
          />
        </View>

        {/* Section Ma Situation */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ma Situation</Text>
        </View>

        <View style={styles.cardsGrid}>
          {/* Ligne 1: Épargne et Dette côte à côte */}
          <View style={styles.cardsRow}>
            <FinancialCard
              title="Épargne"
              value={formatMoney(epargneTotal)}
              subtitle={`Dont ${formatMoney(financeData?.epargne?.montant_interets_separe || 0)} dividendes`}
              icon="wallet"
              color="#10B981"
              style={styles.cardHalf}
            />

            <FinancialCard
              title="Dette"
              value={formatMoney(montantEmprunt)}
              subtitle={empruntEnCours ? "En cours" : "Aucune dette"}
              icon="open-outline"
              color="#DC2626"
              style={styles.cardHalf}
            />
          </View>

          {/* Ligne 2: Inscription et Solidarité */}
          <View style={styles.cardsRow}>
            <FinancialCard
              title="Inscription"
              value={formatMoney(payeInscription)}
              subtitle={`sur ${formatMoney(totalInscription)}`}
              icon="school"
              color={payeInscription >= totalInscription ? "#10B981" : "#F59E0B"}
              progress={inscriptionProgress}
              style={styles.cardHalf}
            />

            <FinancialCard
              title="Solidarité"
              value={isExemptFromSolidarity ? "Exempté" : formatMoney(solidariteTotal)}
              subtitle={isExemptFromSolidarity ? "Nouveau membre" : `sur ${formatMoney(montantSolidariteAttendu)}`}
              icon="people"
              color={financeData?.solidarite?.solidarite_a_jour || isExemptFromSolidarity ? "#10B981" : "#F59E0B"}
              style={styles.cardHalf}
              progress={solidarityProgress}
            />
          </View>
          <FinancialCard
            title="Inscription"
            value={formatMoney(payeInscription)}
            subtitle={`sur ${formatMoney(totalInscription)}`}
            icon="school"
            color={getProgressColor(inscriptionProgress)}
            progress={inscriptionProgress}
            style={styles.cardSmall}
          />

          <FinancialCard
            title="Solidarité"
            value={isExemptFromSolidarity ? "Exempté" : formatMoney(solidariteTotal)}
            subtitle={isExemptFromSolidarity ? "Nouveau membre" : `sur ${formatMoney(montantSolidariteAttendu)}`}
            icon="people"
            color={isExemptFromSolidarity ? "#10B981" : getProgressColor(solidarityProgress)}
            style={styles.cardSmall}
            progress={solidarityProgress}
          />
        </View>

        <View style={styles.quickActionsContainer}>
          <QuickActionCard
            title="Potentiel d'Emprunt"
            subtitle={`${formatMoney(maxEmpruntable)} disponible`}
            icon="trending-up-outline"
            color="#8B5CF6"
            onPress={() => Alert.alert("Emprunt", `Vous pouvez emprunter jusqu'à ${formatMoney(maxEmpruntable)}`)}
          />


          {/* Actions Rapides */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Actions Rapides</Text>
          </View>

          <QuickActionCard
            title="Voir l'historique"
            subtitle="Vos mouvements financiers"
            icon="time-outline"
            color="#2563EB"
            onPress={() => navigation.navigate('Historique' as never)}
          />

          <QuickActionCard
            title="Assistance"
            subtitle="Voir les aides disponibles"
            icon="heart-circle-outline" // Changed icon to be more relevant
            color="#EC4899" // Pink/Rose for assistance
            onPress={() => setShowAssistanceModal(true)}
          />

          {inscriptionProgress < 100 && (
            <QuickActionCard
              title="Finir inscription"
              subtitle={`Reste ${formatMoney(resteInscription)}`}
              icon="alert-circle-outline"
              color="#F59E0B"
              onPress={() => setShowInscriptionModal(true)}
            />
          )}
        </View>

        {/* Contexte - Restored and Fixed Count */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Contexte</Text>
        </View>

        <View style={styles.contextCard}>
          <View style={styles.contextRow}>
            <View style={styles.contextItem}>
              <Text style={styles.contextLabel}>SESSION</Text>
              <Text style={styles.contextValue}>{session?.name || session?.nom || "Non définie"}</Text>

              {session && (() => {
                // Déterminer le statut avec plusieurs fallbacks
                const isActive = session.inProgress === true ||
                  session.is_en_cours === true ||
                  session.status === 'EN_COURS' ||
                  session.status === 'IN_PROGRESS' || // ✅ Valeur anglaise du backend
                  session.statut === 'EN_COURS';

                const isPending = session.status === 'EN_ATTENTE' ||
                  session.status === 'PENDING' // ✅ Valeur anglaise du backend;

                return (
                  <View style={[
                    styles.detectedStatusBadge,
                    {
                      backgroundColor:
                        isActive ? COLORS.success + '20' :
                          isPending ? COLORS.warning + '20' :
                            COLORS.textLight + '20'
                    }
                  ]}>
                    <Text style={[
                      styles.detectedStatusText,
                      {
                        color:
                          isActive ? COLORS.success :
                            isPending ? COLORS.warning :
                              COLORS.textSecondary
                      }
                    ]}>
                      {isActive ? 'En cours' :
                        isPending ? 'En attente' : 'Terminée'}
                    </Text>
                  </View>
                );
              })()}
            </View>

            <View style={styles.contextDivider} />

            <View style={styles.contextItem}>
              <Text style={styles.contextLabel}>EXERCICE</Text>
              <Text style={styles.contextValue}>{currentExercise?.name || currentExercise?.nom || "Non défini"}</Text>
            </View>
          </View>

          <View style={styles.contextSeparator} />

          <View style={styles.contextRow}>
            <View style={styles.contextItem}>
              <Text style={styles.contextLabel}>MEMBRE DEPUIS</Text>
              <Text style={styles.contextValue}>{formatDate(safeMember.createdAt)}</Text>
            </View>

            <View style={styles.contextDivider} />

            <View style={styles.contextItem}>
              <Text style={styles.contextLabel}>NOMBRE D'EMPRUNTS</Text>
              {/* ✅ Displaying the fixed count */}
              <Text style={styles.contextValue}>{Math.round(totalLoansCount)}</Text>
            </View>
          </View>
        </View>

        <BorrowingCeilingIntervals />

      </ScrollView>

      {/* 🏥 Modal Assistance */}
      <Modal
        visible={showAssistanceModal}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setShowAssistanceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#EC4899', '#DB2777']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Assistances Disponibles</Text>
              <TouchableOpacity onPress={() => setShowAssistanceModal(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalDescription}>
                La mutuelle soutient ses membres dans les moments importants. Voici les aides prévues :
              </Text>

              {assistanceTypes && assistanceTypes.length > 0 ? (
                assistanceTypes.map((type: any, index: number) => (
                  <View key={type.id || index} style={styles.assistanceItem}>
                    <View style={[styles.assistanceIcon, { backgroundColor: '#FCE7F3' }]}>
                      <Ionicons name="heart" size={20} color="#DB2777" />
                    </View>
                    <View style={styles.assistanceInfo}>
                      <Text style={styles.assistanceName}>{type.name}</Text>
                      {type.description && <Text style={styles.assistanceDesc}>{type.description}</Text>}
                    </View>
                    <Text style={styles.assistanceAmount}>{formatMoney(type.amount)}</Text>
                  </View>
                ))
              ) : (
                <Text style={{ textAlign: 'center', color: '#6B7280', marginTop: 20 }}>Aucun type d'assistance configuré.</Text>
              )}

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color="#2563EB" />
                <Text style={styles.infoBoxText}>
                  Pour bénéficier d'une assistance, veuillez contacter le Secrétariat Général avec les pièces justificatives nécessaires.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 📝 Modal Inscription */}
      <Modal
        visible={showInscriptionModal}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setShowInscriptionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#F59E0B', '#D97706']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Détails Inscription</Text>
              <TouchableOpacity onPress={() => setShowInscriptionModal(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView style={styles.modalContent}>
              <View style={styles.balanceCard}>
                <Text style={styles.balanceLabel}>Reste à payer</Text>
                <Text style={styles.balanceAmount}>{formatMoney(resteInscription)}</Text>
                <View style={styles.progressBarContainer}>
                  <View style={[styles.progressBarFill, { width: `${inscriptionProgress}%`, backgroundColor: getProgressColor(inscriptionProgress) }]} />
                </View>
                <Text style={styles.progressLabel}>{Math.round(inscriptionProgress)}% réglé</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Frais totaux</Text>
                <Text style={styles.detailValue}>{formatMoney(totalInscription)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: '#10B981' }]}>Déjà payé</Text>
                <Text style={[styles.detailValue, { color: '#10B981' }]}>{formatMoney(payeInscription)}</Text>
              </View>

              <View style={[styles.infoBox, { backgroundColor: '#FFFBEB', borderColor: '#FCD34D' }]}>
                <Ionicons name="wallet" size={20} color="#D97706" />
                <Text style={[styles.infoBoxText, { color: '#92400E' }]}>
                  Veuillez vous rapprocher du trésorier pour régler le solde de votre inscription.
                </Text>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.primaryButton} onPress={() => setShowInscriptionModal(false)}>
                <Text style={styles.primaryButtonText}>J'ai compris</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  backgroundDecorator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    backgroundColor: '#FFFFFF',
  },
  // Loading
  loadingContainer: {
    flex: 1,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 32,
    borderRadius: 24,
    elevation: 4,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#2563EB',
    fontWeight: '600',
  },
  // Error
  errorContainer: {
    flex: 1,
  },
  errorGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  errorIconContainer: {
    backgroundColor: '#FEE2E2',
    padding: 20,
    borderRadius: 50,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#2563EB',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  retryText: {
    marginLeft: 8,
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  // Header
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    elevation: 8,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  headerContent: {},
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeSection: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
    marginBottom: 4,
  },
  userName: {
    fontSize: 24,
    color: 'white',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  profileBtn: {
    backgroundColor: 'white',
    padding: 2,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  globalStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  memberNumber: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '700',
  },
  // Content
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  // Summary
  summaryWrapper: {
    marginTop: 24,
    marginBottom: 24,
  },
  summaryContainer: {
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    overflow: 'hidden',
  },
  summaryGradient: {
    borderRadius: 24,
    padding: 24,
  },
  summaryGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 60,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 0,
  },
  summaryLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 6,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  // Section Headers
  sectionHeader: {
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  // Cards Grid
  cardsGrid: {
    gap: 16,
    marginBottom: 24,
  },
  cardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardLarge: {
    width: '100%',
  },
  cardSmall: {
    width: '100%',
    marginBottom: 12,
  },
  cardHalf: {
    flex: 1,
    minWidth: '45%',
  },
  // Financial Card
  financialCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  cardContent: {
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    flex: 1,
  },
  cardBody: {
    gap: 6,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  progressContainer: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressBar: {
    flex: 1,
    height: 7,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    minWidth: 35,
    textAlign: 'right',
  },
  // Quick Actions
  quickActionsContainer: {
    marginBottom: 24,
    gap: 12,
  },
  quickActionCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  quickActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  quickActionInfo: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  quickActionSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  // Context Card
  contextCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    marginBottom: 24,
  },
  contextRow: {
    flexDirection: 'row',
  },
  contextItem: {
    flex: 1,
  },
  contextDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  contextSeparator: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 16,
  },
  contextLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
    fontWeight: '600',
  },
  contextValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  detectedStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 4,
    marginBottom: 4,
  },
  detectedStatusText: {
    fontSize: 9,
    fontWeight: "700",
    textTransform: "uppercase",
  },

  // Borrowing Grid Styles
  borrowingGridContainer: {
    marginBottom: 24,
    gap: 10,
  },
  gridCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  gridCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  gridCardInfo: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    lineHeight: 18,
  },
  gridCardRight: {
    alignItems: 'flex-end',
  },
  gridMultiplier: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 2,
  },
  gridPlafond: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  emptyGridCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  emptyGridText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
  },

  // 🆕 Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '75%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  closeButton: {
    padding: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  modalDescription: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 22,
    marginBottom: 24,
  },
  assistanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  assistanceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  assistanceInfo: {
    flex: 1,
  },
  assistanceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  assistanceDesc: {
    fontSize: 12,
    color: '#6B7280',
  },
  assistanceAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DB2777',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 12,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 20,
  },
  // Inscription Specific
  balanceCard: {
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    padding: 24,
    borderRadius: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#B45309',
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#D97706',
    marginBottom: 16,
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: '#FDE68A',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 13,
    color: '#B45309',
    fontWeight: '500',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 15,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalFooter: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  primaryButton: {
    backgroundColor: '#F59E0B',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});
