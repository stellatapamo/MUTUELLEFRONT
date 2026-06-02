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
  Platform,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  FONT_SIZES,
} from "../../constants/config";
import { useAuthContext } from "../../context/AuthContext";
import { useAdminDashboard } from "../../hooks/useDashboard";
import { useMutuelleConfig, useCreateNewExercise } from "../../hooks/useConfig";
import { useNavigation } from "@react-navigation/native";
import { useAppContext } from "../../context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateSession,
  useDetectedSession,
  useCurrentSession,
  useSessions,
  useDeleteSession,
} from "../../hooks/useSession";
import { useCachedMembers } from "../../hooks/useCachedMembre";
import {
  useAllSolidarityPayments,
  useSocialFundCurrent,
} from "../../hooks/useSolidarity";
import { useCurrentExercise, useExercices, useDeleteExercice } from "../../hooks/useExercise";
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import ExerciseModal from "../../components/ExerciseModal";
import SessionModal from "../../components/SessionModal";
import StatusChangeModal from "../../components/StatusChangeModal";
import ExportReportModal from "../../components/ExportReportModal";
import api from "../../api/axiosInstance";
import { API_ENDPOINTS } from "../../constants/api";
import { OperationResultModal } from "../../components/ui";
import { generateFinancialPDF } from "../../utils/pdfGenerator";
import { getErrorMessage } from "../../utils/api-error";
import { BorrowingCeilingIntervals } from "../../components/BorrowingCeilingIntervals";

const { width } = Dimensions.get("window");

// 💰 Utilitaire pour formater les montants
const formatMoney = (val: any) => {
  const num = typeof val === "string" ? parseFloat(val) : val;
  return typeof num === "number" && !isNaN(num)
    ? `${num.toLocaleString("fr-FR")} FCFA`
    : "0 FCFA";
};

// 🌐 Utilitaire pour traduire les statuts d'exercice
const translateExerciseStatus = (status: string | undefined): string => {
  if (!status) return "Statut inconnu";
  const translations: { [key: string]: string } = {
    PLANNED: "En attente",
    IN_PROGRESS: "En cours",
    COMPLETED: "Terminé",
    CANCELLED: "Annulé",
  };
  return translations[status.toUpperCase()] || status;
};

// 🎯 Type pour les modules de navigation
interface NavigationModule {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  gradientColors: [string, string];
  route: string;
  isMain?: boolean;
}

export default function AdminDashboardScreen() {
  const navigation = useNavigation();
  const { user } = useAuthContext();
  const {
    data: dashboardData,
    isLoading,
    error,
    refetch,
  } = useAdminDashboard();
  const { data: config } = useMutuelleConfig();
  const queryClient = useQueryClient();
  const createSessionMutation = useCreateSession();
  const createExerciseMutation = useCreateNewExercise();

  const { data: membersList } = useCachedMembers();
  const { data: currentSession } = useCurrentSession();

  const isSessionActive = useMemo(() => {
    if (!currentSession) return false;
    return (
      currentSession.detectedStatus === "EN_COURS" ||
      (currentSession as any).status === "EN_COURS" ||
      (currentSession as any).status === "IN_PROGRESS" ||
      (currentSession as any).inProgress === true ||
      (currentSession as any).is_en_cours === true ||
      (currentSession as any).statut === "EN_COURS" ||
      (currentSession as any).statut === "IN_PROGRESS"
    );
  }, [currentSession]);

  const isSessionPending = useMemo(() => {
    if (!currentSession) return false;
    return (
      currentSession.detectedStatus === "EN_ATTENTE" ||
      (currentSession as any).status === "EN_ATTENTE" ||
      (currentSession as any).status === "PENDING" ||
      (currentSession as any).statut === "EN_ATTENTE"
    );
  }, [currentSession]);

  const { data: allSolidarityPayments } = useAllSolidarityPayments();
  const { data: socialFund } = useSocialFundCurrent(
    currentSession || undefined,
    allSolidarityPayments,
  );

  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showExercicesModal, setShowExercicesModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const sessionLoading = createSessionMutation.isPending;

  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const showResult = (type: 'success' | 'error', title: string, message: string) => {
    setResultModal({ visible: true, type, title, message });
  };

  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusModalType, setStatusModalType] = useState<"exercise" | "session">("session");
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);

  const { data: allExercices, refetch: refetchExercices } = useExercices();
  const { data: allSessions, refetch: refetchSessions } = useSessions();
  const deleteExerciseMutation = useDeleteExercice();
  const deleteSessionMutation = useDeleteSession();

  const openSessionStatusModal = () => {
    setStatusModalType("session");
    setStatusModalVisible(true);
  };

  const openExerciseStatusModal = () => {
    setStatusModalType("exercise");
    setStatusModalVisible(true);
  };

  const handleUpdateStatus = async (item: any, newStatus: string) => {
    setStatusUpdateLoading(true);
    const id = item.id.toString();
    const opening = newStatus === "IN_PROGRESS";
    const itemName = item.name || item.nom || "";
    try {
      if (statusModalType === "session") {
        const endpoint = opening
          ? API_ENDPOINTS.sessionStart(id)
          : API_ENDPOINTS.sessionClose(id);
        await api.post(endpoint);
        await refetchSessions();
        showResult("success", "Succès", opening ? `La session "${itemName}" a été ouverte.` : `La session "${itemName}" a été fermée.`);
      } else {
        const endpoint = opening
          ? API_ENDPOINTS.exerciceStart(id)
          : API_ENDPOINTS.exerciceClose(id);
        await api.post(endpoint);
        await refetchExercices();
        showResult("success", "Succès", opening ? `L'exercice "${itemName}" a été ouvert.` : `L'exercice "${itemName}" a été fermé.`);
      }
      setStatusModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
    } catch (error: any) {
      console.error("Erreur mise à jour statut:", error);
      showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de mettre à jour le statut.");
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const handleDeleteItem = (item: any) => {
    Alert.alert(
      `Supprimer ${statusModalType === 'session' ? 'la session' : "l'exercice"}`,
      `Êtes-vous sûr de vouloir supprimer "${item.name || item.nom}" ? Cette action est irréversible.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              if (statusModalType === "session") {
                await deleteSessionMutation.mutateAsync(item.id.toString());
                showResult("success", "Succès", "La session a été supprimée.");
                refetchSessions();
              } else {
                await deleteExerciseMutation.mutateAsync(item.id.toString());
                showResult("success", "Succès", "L'exercice a été supprimé.");
                refetchExercices();
              }
              setStatusModalVisible(false);
              queryClient.invalidateQueries({ queryKey: ["app-context"] });
            } catch (error: any) {
              showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de supprimer.");
            }
          },
        },
      ]
    );
  };

  const { refreshing, handleRefresh } = useGlobalRefresh();

  const appContext = useAppContext();
  const { memberAccounts, accountMutuelle } = appContext;
  const { data: currentExerciseFromHook, isLoading: exerciseLoadingFromHook } = useCurrentExercise();
  const currentExercise = currentExerciseFromHook || appContext?.currentExercice;
  const exerciseLoading = appContext.isAppLoading || exerciseLoadingFromHook;

  const { data: detectedSession, isLoading: detectedSessionLoading } = useDetectedSession();
  const sessionDataLoading = detectedSessionLoading;

  // Statistiques membres
  const membersStats = useMemo(() => {
    if (!membersList || membersList.length === 0) {
      return { total: 0, actifs: 0, inactifs: 0, nouveaux: 0, avecDettes: 0, totalDettesInscription: 0 };
    }
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return {
      total: membersList.length,
      actifs: membersList.filter((m) => m.isActive).length,
      inactifs: membersList.filter((m) => !m.isActive).length,
      nouveaux: membersList.filter((m) => new Date(m.createdAt) > oneMonthAgo).length,
      avecDettes: membersList.filter((m) => m.unpaidRegistrationAmount > 0).length,
      totalDettesInscription: membersList.reduce((sum, m) => sum + m.unpaidRegistrationAmount, 0),
    };
  }, [membersList]);

  // Statistiques financières
  const financialStats = useMemo(() => {
    if (!memberAccounts || memberAccounts.length === 0) {
      return { totalSavings: 0, totalSolidarity: 0, totalBorrows: 0, totalUnpaidRegistration: 0, totalUnpaidSolidarity: 0, totalUnpaidRenflouement: 0 };
    }
    return {
      totalSavings: memberAccounts.reduce((sum, acc) => sum + acc.savingAmount, 0),
      totalSolidarity: memberAccounts.reduce((sum, acc) => sum + acc.solidarityAmount, 0),
      totalBorrows: memberAccounts.reduce((sum, acc) => sum + acc.borrowAmount, 0),
      totalUnpaidRegistration: memberAccounts.reduce((sum, acc) => sum + acc.unpaidRegistrationAmount, 0),
      totalUnpaidSolidarity: memberAccounts.reduce((sum, acc) => sum + acc.unpaidSolidarityAmount, 0),
      totalUnpaidRenflouement: memberAccounts.reduce((sum, acc) => sum + acc.unpaidRenfoulement, 0),
    };
  }, [memberAccounts]);

  // Modules de navigation
  const navigationModules: NavigationModule[] = [
    { id: "inscriptions", title: "Inscriptions", subtitle: "Gérer les inscriptions", icon: "person-add", color: "#4361EE", gradientColors: ["#4361EE", "#3A86FF"], route: "InscriptionsScreen", isMain: true },
    { id: "solidarite", title: "Solidarité", subtitle: "Fonds social", icon: "heart", color: "#38A3A5", gradientColors: ["#38A3A5", "#57CC99"], route: "SolidarityScreen", isMain: true },
    { id: "epargne", title: "Épargne", subtitle: "Gestion des épargnes", icon: "wallet", color: "#B5179E", gradientColors: ["#B5179E", "#F72585"], route: "SavingsScreen", isMain: true },
    { id: "emprunts", title: "Emprunts", subtitle: "Prêts et crédits", icon: "card", color: "#F77F00", gradientColors: ["#F77F00", "#FCBF49"], route: "LoansScreen", isMain: true },
    { id: "assistances", title: "Assistances", subtitle: "Aides et soutiens", icon: "medical", color: "#7209B7", gradientColors: ["#7209B7", "#A663CC"], route: "AssistanceScreen" },
    { id: "remboursements", title: "Remboursements et pénalités", subtitle: "Suivi des retours", icon: "repeat", color: "#06FFA5", gradientColors: ["#06FFA5", "#0EAD69"], route: "RepaymentsScreen" },
  ];

  const handleExerciseSubmit = async (exerciseData: any) => {
    try {
      await createExerciseMutation.mutateAsync(exerciseData);
      showResult("success", "Succès", "Nouvel exercice créé avec succès !");
      setShowExercicesModal(false);
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
    } catch (error: any) {
      console.error("Erreur création exercice:", error);
      showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de créer l'exercice.");
    }
  };

  const handleCreateSession = async (sessionData: any) => {
    try {
      await createSessionMutation.mutateAsync(sessionData);
      showResult("success", "Succès", "Session créée avec succès !");
      setShowSessionModal(false);
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
    } catch (error: any) {
      console.error("❌ Erreur création session:", error);
      showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de créer la session.");
    }
  };

  const handleModulePress = (_moduleId: string, route: string) => {
    navigation.navigate(route as never);
  };

  const handleExportPDF = async (type: "session" | "exercise", item: any) => {
    try {
      setIsExporting(true);
      await generateFinancialPDF(type, item);
      showResult("success", "Succès", "Le rapport PDF a été généré avec succès !");
      setShowExportModal(false);
    } catch (error: any) {
      console.error("Erreur Export PDF:", error);
      showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de générer le rapport PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  // Statistiques globales
  const stats = useMemo(() => {
    if (!dashboardData) return null;
    const totalMembres = dashboardData.tresor?.nombre_membres ?? membersStats.total ?? 0;
    const fee = dashboardData.configuration?.registrationFeeAmount || config?.registrationFeeAmount || 0;
    const totalDettesInscriptions = membersStats.totalDettesInscription || 0;
    const totalInscriptionsNet = (accountMutuelle as any)?.registrationAmount ?? ((totalMembres * fee) - totalDettesInscriptions);

    return {
      membres: totalMembres,
      fondsTotal: accountMutuelle?.solidarityAmount ?? dashboardData.fonds_social?.montant_total ?? 0,
      empruntsEnCours: dashboardData.emprunts_en_cours?.nombre || 0,
      empruntsMontant: accountMutuelle?.borrowAmount ?? dashboardData.emprunts_en_cours?.montant_total ?? 0,
      tresorTotal: accountMutuelle?.savingAmount ?? dashboardData.tresor?.total_epargne ?? 0,
      alertesCount: dashboardData.alertes?.length || 0,
      totalDettes: totalDettesInscriptions,
      totalInscriptionsNet,
      situationNette:
        (accountMutuelle?.savingAmount ?? dashboardData.tresor?.total_epargne ?? 0) +
        (accountMutuelle?.solidarityAmount ?? dashboardData.fonds_social?.montant_total ?? 0) -
        (accountMutuelle?.borrowAmount ?? dashboardData.emprunts_en_cours?.montant_total ?? 0),
    };
  }, [dashboardData, membersStats, financialStats, appContext.globalSocialFund, accountMutuelle, config]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement du tableau de bord...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={COLORS.error} />
        <Text style={styles.errorTitle}>Erreur de chargement</Text>
        <Text style={styles.errorText}>Impossible de charger les données du tableau de bord</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const adminProfile = appContext?.adminProfile;
  const adminRole = (adminProfile as any)?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  const isPresident = adminRole === 'PRESIDENT' || adminRole === 'SUPER_ADMIN';
  const isTresorier = adminRole === 'TRESORIER' || adminRole === 'SUPER_ADMIN';
  const isGenericAdmin = !isPresident && !isTresorier;
  const isReadOnly = adminRole === 'PRESIDENT';
  const displayRoleText = isPresident ? "Président" : isTresorier ? "Trésorier" : "Administrateur";

  const userName = adminProfile
    ? `${adminProfile.firstname} ${adminProfile.lastname}`
    : user?.nom_complet ||
    (user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : null) ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "Administrateur";

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#4361EE" />
      <View style={styles.dashboardHeader}>
        <LinearGradient
          colors={['#4361EE', '#3A86FF']}
          style={styles.headerGradientBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.userInfoRow}>
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.welcomeTextContainer}>
                <Text style={styles.dateText}>
                  {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.userNameText} numberOfLines={1}>Bonjour, {userName}</Text>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>{displayRoleText}</Text>
                </View>
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Statistiques Financières */}
        {stats && (
          <View style={styles.statsContainer}>
            <Text style={styles.sectionTitle}>Situation Financière</Text>
            <View style={styles.verticalStatsGrid}>
              <View style={[styles.statCardVertical, { borderLeftColor: "#4361EE" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="wallet" size={24} color="#4361EE" /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Trésor Total (Épargne)</Text>
                  <Text style={[styles.statCardValue, { color: "#4361EE" }]}>{formatMoney(stats.tresorTotal)}</Text>
                </View>
              </View>

              <View style={[styles.statCardVertical, { borderLeftColor: "#38A3A5" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="cash" size={24} color="#38A3A5" /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Fonds Social & Solidarité</Text>
                  <Text style={[styles.statCardValue, { color: "#38A3A5" }]}>{formatMoney(stats.fondsTotal)}</Text>
                </View>
              </View>

              <View style={[styles.statCardVertical, { borderLeftColor: "#F77F00" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="card" size={24} color="#F77F00" /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Emprunts en cours</Text>
                  <Text style={[styles.statCardValue, { color: "#F77F00" }]}>{formatMoney(stats.empruntsMontant)}</Text>
                </View>
              </View>

              <View style={[styles.statCardVertical, { borderLeftColor: COLORS.success, backgroundColor: COLORS.success + "08" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="trending-up" size={24} color={COLORS.success} /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Situation Nette (Patrimoine)</Text>
                  <Text style={[styles.statCardValue, { color: COLORS.success }]}>{formatMoney(stats.situationNette)}</Text>
                </View>
              </View>

              <View style={[styles.statCardVertical, { borderLeftColor: "#e8ee43ff" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="person-add" size={24} color="#e8ee43ff" /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Total Inscriptions (Situation)</Text>
                  <Text style={[styles.statCardValue, { color: "#e8ee43ff" }]}>{formatMoney(stats.totalInscriptionsNet)}</Text>
                </View>
              </View>

              <View style={[styles.statCardVertical, { borderLeftColor: "#7209B7" }]}>
                <View style={styles.statCardIconContainer}><Ionicons name="people" size={24} color="#7209B7" /></View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>Nombre Total de Membres</Text>
                  <Text style={[styles.statCardValue, { color: "#7209B7" }]}>{stats.membres} membres</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Exercice & Session */}
        <View style={styles.exerciseSessionContainer}>
          <Text style={styles.sectionTitle}>Exercice & Session</Text>
          <View style={styles.exerciseSessionGrid}>
            {/* Exercice */}
            <View style={[styles.exerciseSessionCard, { backgroundColor: "#4361EE15" }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="calendar" size={20} color="#4361EE" />
                <Text style={[styles.cardTitle, { color: "#4361EE" }]}>Exercice</Text>
              </View>
              {exerciseLoading ? (
                <ActivityIndicator size="small" color="#4361EE" />
              ) : currentExercise ? (
                <View style={styles.cardContent}>
                  <Text style={styles.cardMainText}>{currentExercise.name || currentExercise.nom}</Text>
                  <Text style={styles.cardSubText}>
                    {(() => {
                      const startDate = currentExercise.startDate || currentExercise.date_debut || (currentExercise as any).start_date || (currentExercise as any).created_at;
                      const endDate = currentExercise.endDate || currentExercise.date_fin || (currentExercise as any).end_date;
                      const startStr = startDate ? new Date(startDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "—";
                      if (endDate && startDate) {
                        const endStr = new Date(endDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
                        return startStr === endStr ? startStr : `${startStr} - ${endStr}`;
                      }
                      return startStr;
                    })()}
                  </Text>
                  <View style={styles.statusBadge}>
                    <Text style={[styles.statusBadgeText, { color: "#4361EE" }]}>
                      {translateExerciseStatus(currentExercise.status || currentExercise.statut)}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.cardContent}>
                  <Text style={styles.cardEmptyText}>Aucun exercice en cours</Text>
                  {!isReadOnly && (isPresident || isGenericAdmin) && (
                    <TouchableOpacity style={styles.createButton} onPress={() => setShowExercicesModal(true)}>
                      <Text style={styles.createButtonText}>Créer</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Session */}
            <View style={[styles.exerciseSessionCard, { backgroundColor: "#38A3A515" }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="people" size={20} color="#38A3A5" />
                <Text style={[styles.cardTitle, { color: "#38A3A5" }]}>Session</Text>
              </View>
              {sessionDataLoading ? (
                <ActivityIndicator size="small" color="#38A3A5" />
              ) : currentSession ? (
                <View style={styles.cardContent}>
                  <Text style={styles.cardMainText} numberOfLines={1}>{currentSession.name || currentSession.nom}</Text>
                  <Text style={styles.cardSubText}>
                    {new Date(currentSession.startDate || currentSession.date_session || currentSession.date_creation || new Date()).toLocaleDateString("fr-FR")}
                  </Text>
                  <View style={[styles.detectedStatusBadge, { backgroundColor: isSessionActive ? COLORS.success + "20" : isSessionPending ? COLORS.warning + "20" : COLORS.textLight + "20" }]}>
                    <Text style={[styles.detectedStatusText, { color: isSessionActive ? COLORS.success : isSessionPending ? COLORS.warning : COLORS.textSecondary }]}>
                      {isSessionActive ? "En cours" : isSessionPending ? "En attente" : "Expirée"}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.cardContent}>
                  <Text style={styles.cardEmptyText}>Aucune session</Text>
                  {!isReadOnly && (isPresident || isGenericAdmin) && (
                    <TouchableOpacity style={styles.createButton} onPress={() => setShowSessionModal(true)}>
                      <Text style={styles.createButtonText}>Créer</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Modules de gestion */}
        {(isTresorier || isGenericAdmin || isPresident) && (
          <View style={styles.modulesContainer}>
            <Text style={styles.sectionTitle}>Gestion Mutuelle</Text>
            <View style={styles.modulesGrid}>
              {navigationModules.map((module) => (
                <TouchableOpacity
                  key={module.id}
                  style={[styles.moduleCard, module.isMain && styles.moduleCardMain]}
                  onPress={() => handleModulePress(module.id, module.route)}
                  activeOpacity={0.8}
                >
                  <LinearGradient colors={module.gradientColors} style={styles.moduleGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <View style={styles.moduleContent}>
                      <Ionicons name={module.icon as any} size={28} color="white" />
                      <Text style={[styles.moduleTitle, module.title.length > 15 && { fontSize: 13 }]}>{module.title}</Text>
                      <Text style={styles.moduleSubtitle}>{module.subtitle}</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionContainer}>
          {!isReadOnly && (isPresident || isGenericAdmin) && (
            <>
              <TouchableOpacity style={styles.newActionCard} onPress={() => setShowExercicesModal(true)} activeOpacity={0.9}>
                <LinearGradient colors={["#7209B7", "#9D4EDD"]} style={styles.newActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <View style={styles.actionIconContainer}><Ionicons name="calendar" size={24} color="white" /></View>
                  <View style={styles.actionTextContainer}>
                    <Text style={styles.actionTitle}>Nouvel Exercice</Text>
                    <Text style={styles.actionSubtitle}>Démarrer une nouvelle année</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.newActionCard, { marginTop: SPACING.md }]} onPress={() => setShowSessionModal(true)} activeOpacity={0.9}>
                <LinearGradient colors={["#4361EE", "#3A86FF"]} style={styles.newActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <View style={styles.actionIconContainer}><Ionicons name="add-circle" size={24} color="white" /></View>
                  <View style={styles.actionTextContainer}>
                    <Text style={styles.actionTitle}>Nouvelle Session</Text>
                    <Text style={styles.actionSubtitle}>Ouvrir une session de collecte</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          {!isReadOnly && (isPresident || isGenericAdmin) && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>Gestion Rapide</Text>
              
              <TouchableOpacity style={styles.newActionCard} onPress={openSessionStatusModal} activeOpacity={0.9}>
                <LinearGradient colors={["#38A3A5", "#57CC99"]} style={styles.newActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <View style={styles.actionIconContainer}><Ionicons name="time" size={24} color="white" /></View>
                  <View style={styles.actionTextContainer}>
                    <Text style={styles.actionTitle}>Statut Session</Text>
                    <Text style={styles.actionSubtitle}>Activer ou désactiver une session</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.newActionCard, { marginTop: SPACING.md }]} onPress={openExerciseStatusModal} activeOpacity={0.9}>
                <LinearGradient colors={["#E63946", "#D90429"]} style={styles.newActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <View style={styles.actionIconContainer}><Ionicons name="folder-open" size={24} color="white" /></View>
                  <View style={styles.actionTextContainer}>
                    <Text style={styles.actionTitle}>Statut Exercice</Text>
                    <Text style={styles.actionSubtitle}>Ouverture ou fermeture d'exercice</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          {!isReadOnly && (
            <TouchableOpacity style={[styles.newActionCard, { marginTop: SPACING.md }]} onPress={() => setShowExportModal(true)} activeOpacity={0.9}>
              <LinearGradient colors={["#F59E0B", "#D97706"]} style={styles.newActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <View style={styles.actionIconContainer}><Ionicons name="document-text" size={24} color="white" /></View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionTitle}>Exporter Bilan Financier</Text>
                  <Text style={styles.actionSubtitle}>Générer un rapport PDF complet</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <SessionModal visible={showSessionModal} onClose={() => setShowSessionModal(false)} onSubmit={handleCreateSession} loading={sessionLoading} />
      <ExerciseModal visible={showExercicesModal} onClose={() => setShowExercicesModal(false)} onSubmit={handleExerciseSubmit} loading={createExerciseMutation.isPending} />
      <ExportReportModal visible={showExportModal} onClose={() => setShowExportModal(false)} onExport={handleExportPDF} exporting={isExporting} />
      
      <StatusChangeModal
        visible={statusModalVisible}
        type={statusModalType}
        items={
          statusModalType === "session"
            ? (allSessions || [])
            : (allExercices || [])
        }
        onClose={() => setStatusModalVisible(false)}
        onUpdateStatus={handleUpdateStatus}
        onDelete={handleDeleteItem}
        isLoading={statusUpdateLoading}
      />

      <OperationResultModal
        visible={resultModal.visible}
        type={resultModal.type}
        title={resultModal.title}
        message={resultModal.message}
        onClose={() => setResultModal(prev => ({ ...prev, visible: false }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  dashboardHeader: { width: '100%', backgroundColor: COLORS.background },
  headerGradientBg: {
    paddingTop: Platform.OS === 'ios' ? 35 : StatusBar.currentHeight ? StatusBar.currentHeight + 2 : 15,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#4361EE',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  userInfoRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarContainer: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: SPACING.md,
    borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  avatarText: { fontSize: 22, fontWeight: 'bold', color: '#FFF' },
  welcomeTextContainer: { flex: 1 },
  dateText: { fontSize: 12, color: 'rgba(255, 255, 255, 0.85)', textTransform: 'capitalize', marginBottom: 4, fontWeight: '600' },
  userNameText: { fontSize: 20, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  roleBadge: { backgroundColor: 'rgba(255, 255, 255, 0.25)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, alignSelf: 'flex-start' },
  roleBadgeText: { fontSize: 10, fontWeight: 'bold', color: '#FFF', textTransform: 'uppercase', letterSpacing: 1 },

  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingBottom: SPACING.xxl, marginTop: 10 },

  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background },
  loadingText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.md },
  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background, paddingHorizontal: SPACING.lg },
  errorTitle: { fontSize: FONT_SIZES.xl, fontWeight: "bold", color: COLORS.error, marginTop: SPACING.md, marginBottom: SPACING.sm },
  errorText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, textAlign: "center", marginBottom: SPACING.lg },
  retryButton: { backgroundColor: COLORS.primary, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md },
  retryButtonText: { color: "white", fontWeight: "600", fontSize: FONT_SIZES.md },

  statsContainer: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  verticalStatsGrid: { gap: SPACING.md },
  statCardVertical: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md, flexDirection: "row", alignItems: "center",
    borderLeftWidth: 6, shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  statCardIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  statCardContent: { flex: 1 },
  statCardLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: "500", marginBottom: 2 },
  statCardValue: { fontSize: FONT_SIZES.lg, fontWeight: "bold" },

  exerciseSessionContainer: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: "bold", color: COLORS.text, marginBottom: SPACING.md },
  exerciseSessionGrid: { flexDirection: "row", gap: SPACING.md },
  exerciseSessionCard: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, minHeight: 120 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: SPACING.xs, marginBottom: SPACING.sm },
  cardTitle: { fontSize: FONT_SIZES.sm, fontWeight: "600" },
  cardContent: { flex: 1, justifyContent: "center" },
  cardMainText: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: COLORS.text, marginBottom: 4 },
  cardSubText: { fontSize: 11, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  cardEmptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textLight, textAlign: "center", marginBottom: SPACING.sm },
  statusBadge: { alignSelf: "flex-start", backgroundColor: "rgba(67, 97, 238, 0.1)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: BORDER_RADIUS.sm },
  statusBadgeText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  detectedStatusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: "flex-start", marginTop: 4, marginBottom: 8 },
  detectedStatusText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  createButton: { backgroundColor: COLORS.primary, paddingHorizontal: SPACING.md, paddingVertical: 8, borderRadius: BORDER_RADIUS.md, alignSelf: "center" },
  createButtonText: { fontSize: FONT_SIZES.sm, color: "white", fontWeight: "600" },

  modulesContainer: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl },
  modulesGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: SPACING.md },
  moduleCard: { width: (width - SPACING.lg * 2 - SPACING.md) / 2, height: 120, borderRadius: BORDER_RADIUS.xl, overflow: "hidden" },
  moduleCardMain: { height: 140 },
  moduleGradient: { flex: 1, padding: SPACING.md, justifyContent: "center" },
  moduleContent: { alignItems: "center" },
  moduleTitle: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: "white", marginTop: SPACING.sm, textAlign: "center" },
  moduleSubtitle: { fontSize: FONT_SIZES.xs, color: "rgba(255,255,255,0.8)", marginTop: 4, textAlign: "center" },

  actionContainer: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.xl },
  newActionCard: { borderRadius: BORDER_RADIUS.xl, overflow: "hidden", elevation: 4, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8 },
  newActionGradient: { flexDirection: "row", alignItems: "center", padding: SPACING.lg, gap: SPACING.md },
  actionIconContainer: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  actionTextContainer: { flex: 1 },
  actionTitle: { fontSize: FONT_SIZES.md, fontWeight: "bold", color: "white" },
  actionSubtitle: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginTop: 2 },
});
