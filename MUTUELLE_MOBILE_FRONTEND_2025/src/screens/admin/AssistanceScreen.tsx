import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  FlatList,
  Alert,
  Dimensions,
  ListRenderItem,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useAssistances, useCreateAssistance, useAssistanceTypes, useCreateAssistanceType } from "../../hooks/useAssistance";
import { useMembers, useAllMembers } from "../../hooks/useMember";
import { useAllSolidarityPayments, useSocialFundCurrent } from "../../hooks/useSolidarity";
import { useCurrentSession } from "../../hooks/useSession";
import { Assistance, TypeAssistance } from "../../types/assistance.types";
import { Member } from "../../types/member.types";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../../constants/config";
import { useNavigation } from "@react-navigation/native";
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import { usePinContext } from "../../context/PinContext";
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import { ScreenHeader, OperationResultModal } from "../../components/ui";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";


const { width } = Dimensions.get("window");

// Redundant local AssistanceType removed

// 🎯 Formatage monétaire sécurisé
const formatCurrency = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) return "0 FCFA";
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XAF',
    minimumFractionDigits: 0,
  }).format(amount);
};

// 🎯 Composant StatCard
// 🎯 Composant AssistanceCard
interface AssistanceCardProps {
  item: Assistance;
  onPress?: (item: Assistance) => void;
}

const AssistanceCard = ({ item, onPress }: AssistanceCardProps) => {
  const getStatusColor = (status: string | undefined) => {
    if (!status) return COLORS.success; // Default to success if transaction is DEBIT
    switch (status) {
      case "PAYEE": return COLORS.success;
      case "APPROUVEE": return COLORS.warning;
      case "DEMANDEE": return COLORS.primary;
      case "REJETEE": return COLORS.error;
      default: return COLORS.success;
    }
  };

  const getStatusIcon = (status: string | undefined) => {
    if (!status) return "checkmark-done-circle";
    switch (status) {
      case "PAYEE": return "checkmark-done-circle";
      case "APPROUVEE": return "time";
      case "DEMANDEE": return "hourglass";
      case "REJETEE": return "close-circle";
      default: return "checkmark-done-circle";
    }
  };

  const statusColor = getStatusColor(item.statut);

  // Handling name initials
  let memberInitials = "?";
  if (item.memberFullName) {
    const names = item.memberFullName.split(' ');
    memberInitials = ((names[0]?.[0] || '') + (names[names.length - 1]?.[0] || '')).toUpperCase();
  } else if (item.membre_info) {
    memberInitials = ((item.membre_info?.firstname?.[0] || '') + (item.membre_info?.lastname?.[0] || '')).toUpperCase();
  }

  // Formatting date
  const dateStr = item.createdAt || item.date_demande;
  const displayDate = dateStr ? new Date(dateStr).toLocaleDateString() : 'N/A';

  return (
    <TouchableOpacity
      style={[styles.premiumCard, { borderLeftColor: statusColor }]}
      onPress={() => onPress && onPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardMainContent}>
        {/* Type Icon & Badge */}
        <View style={styles.cardHeaderRow}>
          <View style={[styles.typeIconContainer, { backgroundColor: '#7209B715' }]}>
            <Ionicons name="medical" size={20} color="#7209B7" />
          </View>
          <View style={styles.cardTitleContainer}>
            <Text style={styles.cardTitleText}>
              {item.typeAssistanceName || item.type_assistance_info?.nom || item.type_assistance_info?.name || "Type N/A"}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <Text style={styles.cardDateText}>Req #{item.id}</Text>
              <Text style={styles.cardSeparator}> • </Text>
              <Text style={styles.cardDateText}>{displayDate}</Text>
            </View>
          </View>
          <View style={[styles.cardStatusBadge, { backgroundColor: statusColor + '15' }]}>
            <Ionicons name={getStatusIcon(item.statut) as any} size={14} color={statusColor} />
            <Text style={[styles.cardStatusText, { color: statusColor }]}>{item.statut_display || (item.statut === "PAYEE" ? "Payée" : "Validée")}</Text>
          </View>
        </View>

        <View style={styles.cardMemberSection}>
          <View style={styles.memberMiniAvatar}>
            <Text style={styles.memberMiniAvatarText}>{memberInitials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardMemberName}>
              {item.memberFullName || `${item.membre_info?.firstname || ''} ${item.membre_info?.lastname || ''}`.trim() || 'Membre inconnu'}
            </Text>
            <Text style={styles.cardMemberSubText}>Membre ID: {item.memberId || item.membre_info?.id || item.membre || 'N/A'}</Text>
          </View>
          <View style={styles.cardAmountContainer}>
            <Text style={styles.cardAmountLabel}>Montant</Text>
            <Text style={styles.cardAmountValue}>{formatCurrency(item.amountMove || item.typeAssistanceAmount || item.montant)}</Text>
          </View>
        </View>

        {/* Detail Visual indicator */}
        <View style={styles.cardFooter}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.sessionBadge}>
              <Ionicons name="calendar-outline" size={10} /> {item.sessionName || item.session_nom || "Session active"}
            </Text>
            {(item.description || item.justification) && (
              <Text style={styles.cardJustification} numberOfLines={1}>
                {item.description || item.justification}
              </Text>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// 🎯 Composant principal
export default function AssistanceScreen() {
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedType, setSelectedType] = useState<TypeAssistance | null>(null);
  const [justification, setJustification] = useState("");
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState("");
  const [searchMember, setSearchMember] = useState("");
  const [searchType, setSearchType] = useState("");
  const [selectedAssistance, setSelectedAssistance] = useState<Assistance | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeAmount, setNewTypeAmount] = useState("");
  const [newTypeDesc, setNewTypeDesc] = useState("");
  const [newTypeActive, setNewTypeActive] = useState(true);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });
  const { refreshing, handleRefresh } = useGlobalRefresh();

  // Hooks de données
  const navigation = useNavigation();
  const { lockCount } = usePinContext();
  const { data: assistancesData, isLoading, error: isError, refetch } = useAssistances();
  const createAssistance = useCreateAssistance();
  const { data: membersData, isLoading: loadingMembers } = useAllMembers();
  const { data: typesData, isLoading: loadingTypes } = useAssistanceTypes();
  const appContextData = useAppContext();
  const { globalSocialFund, accountMutuelle, isAppLoading: socialFundLoading } = appContextData;
  const { user } = useAuthContext();
  const adminRole = (appContextData as any)?.adminProfile?.role || user?.role || 'MEMBRE';
  const isReadOnly = adminRole === 'PRESIDENT';
  const { data: currentSession } = useCurrentSession();
  const createType = useCreateAssistanceType();

  // 🔧 Protection des données avec types corrects
  const assistances: Assistance[] = useMemo(() => {
    if (Array.isArray(assistancesData)) {
      return assistancesData;
    }
    if (assistancesData && typeof assistancesData === 'object' && 'results' in assistancesData && Array.isArray((assistancesData as any).results)) {
      return (assistancesData as any).results;
    }
    return [];
  }, [assistancesData]);

  const members: Member[] = useMemo(() => {
    return Array.isArray(membersData) ? membersData : [];
  }, [membersData]);

  const typeAssistances: TypeAssistance[] = useMemo(() => {
    if (Array.isArray(typesData)) return typesData;
    if (typesData && typeof typesData === 'object' && 'results' in typesData && Array.isArray((typesData as any).results)) {
      return (typesData as any).results;
    }
    return [];
  }, [typesData]);

  // Filtrage sécurisé des assistances
  const filteredAssistances = useMemo(() => {
    if (!search.trim()) return assistances;

    return assistances.filter((item) => {
      const searchStr = [
        item.statut_display || "",
        item.type_assistance_info?.nom || "",
        item.type_assistance_info?.name || "",
        item.typeAssistanceName || "",
        `${item.membre_info?.firstname || ""} ${item.membre_info?.lastname || ""}`,
        item.memberFullName || "",
        item.membre_info?.id?.toString() || "",
        item.memberId?.toString() || "",
        item.session_nom || "",
        item.sessionName || "",
        item.justification || "",
        item.description || "",
      ].join(" ").toLowerCase();

      return searchStr.includes(search.toLowerCase());
    });
  }, [assistances, search]);

  // Fermer les modals si l'application se verrouille
  React.useEffect(() => {
    setShowAddModal(false);
    setSelectedAssistance(null);
  }, [lockCount]);

  // 🆕 Enrichir les assistances avec les noms de types si manquants
  const enrichedAssistances = useMemo(() => {
    return filteredAssistances.map(asst => {
      // Déjà un nom ? On garde.
      if (asst.typeAssistanceName && asst.typeAssistanceName !== "N/A" && !asst.typeAssistanceName.includes("undefined")) {
        return asst;
      }

      // Chercher dans la liste des types chargée
      const typeId = asst.typeAssistanceId || Number(asst.type_assistance);
      const type = typeAssistances.find(t => t.id === typeId);

      if (type) {
        return {
          ...asst,
          typeAssistanceName: type.name || asst.typeAssistanceName,
          type_assistance_info: {
            ...asst.type_assistance_info,
            nom: type.name,
            name: type.name,
          } as any
        };
      }
      return asst;
    });
  }, [filteredAssistances, typeAssistances]);

  // Calculs financiers
  const dispoFonds = accountMutuelle?.solidarityAmount ?? globalSocialFund;
  const montantAssistance = selectedType?.amount || parseFloat(amount) || 0;
  const fondsOk = montantAssistance <= dispoFonds && montantAssistance > 0;

  // Statistiques
  const stats = useMemo(() => {
    const total = assistances.length;
    const payees = assistances.filter(a => a.statut === "PAYEE" || (!a.statut && a.amountMove > 0)).length;
    const enCours = assistances.filter(a => a.statut === "DEMANDEE" || a.statut === "APPROUVEE").length;
    const montantTotal = assistances
      .reduce((sum, a) => sum + (a.amountMove || a.montant || a.typeAssistanceAmount || 0), 0);

    const budgetInitial = currentSession?.solidarityAmount || 0;
    const reliquat = accountMutuelle?.solidarityAmount ?? globalSocialFund; // The context already handles the subtraction

    return { total, payees, enCours, montantTotal, budgetInitial, reliquat };
  }, [assistances, currentSession]);

  // Filtres pour les sélecteurs du modal
  const filteredMembers = useMemo(() => {
    if (!searchMember.trim()) return members.slice(0, 5);

    return members.filter((member) => {
      const searchStr = [
        `${member.firstname} ${member.lastname}`,
        member.id.toString(),
        member.email,
      ].filter(Boolean).join(" ").toLowerCase();

      return searchStr.includes(searchMember.toLowerCase());
    }).slice(0, 8);
  }, [members, searchMember]);

  // Auto-select member if search matches exactly
  React.useEffect(() => {
    if (!searchMember.trim()) return;
    const exactMatch = filteredMembers.find(
      (m) => `${m.firstname} ${m.lastname}`.toLowerCase() === searchMember.toLowerCase()
    );
    if (exactMatch) {
      setSelectedMember(exactMatch);
    }
  }, [searchMember, filteredMembers]);

  const filteredTypes = useMemo(() => {
    const rawTypes: TypeAssistance[] = Array.isArray(typesData) ? typesData :
      (typesData && (typesData as any).results) || [];

    if (!searchType.trim()) return rawTypes.slice(0, 10);
    return rawTypes.filter((type) => {
      const searchStr = [type.name, type.description].filter(Boolean).join(" ").toLowerCase();
      return searchStr.includes(searchType.toLowerCase());
    }).slice(0, 10);
  }, [typesData, searchType]);

  // Auto-select type if search matches exactly
  React.useEffect(() => {
    if (!searchType.trim()) return;
    const exactMatch = filteredTypes.find(
      (t) => t.name.toLowerCase() === searchType.toLowerCase()
    );
    if (exactMatch) {
      setSelectedType(exactMatch);
    }
  }, [searchType, filteredTypes]);

  // Actions
  const handleOpenAdd = () => {
    setShowAddModal(true);
    setSelectedMember(null);
    setSelectedType(null);
    setJustification("");
    setNotes("");
    setAmount("");
    setSearchMember("");
    setSearchType("");
  };

  const handleCreateAssistance = () => {
    if (!selectedMember) {
      Alert.alert("Erreur", "Veuillez sélectionner un membre.");
      return;
    }
    if (!selectedType) {
      Alert.alert("Erreur", "Veuillez sélectionner un type d'assistance.");
      return;
    }
    if (!justification.trim()) {
      Alert.alert("Erreur", "La justification est obligatoire.");
      return;
    }
    if (!fondsOk) {
      Alert.alert("Erreur", "Fonds social insuffisant ou montant invalide.");
      return;
    }

    if (!currentSession) {
      Alert.alert("Erreur", "Session active introuvable. Impossible de créer l'assistance.");
      return;
    }

    const montant = selectedType.amount;

    setConfirmationData({
      type: 'ASSISTANCE',
      amount: montant,
      memberName: `${selectedMember.firstname} ${selectedMember.lastname}`,
      memberId: selectedMember.id?.toString(),
      sessionName: currentSession.name || currentSession.nom,
      date: new Date(),
      details: [
        { label: 'Type d\'assistance', value: selectedType.name },
        { label: 'Montant de l\'aide', value: formatCurrency(montant), isImportant: true },
        { label: 'Bénéficiaire', value: `${selectedMember.firstname} ${selectedMember.lastname}` },
        { label: 'Justification', value: justification.trim() }
      ]
    });

    setShowConfirmation(true);
  };

  const confirmCreateAssistance = () => {
    if (!selectedMember || !selectedType || !currentSession) return;
    const montant = selectedType.amount;
    const memberName = `${selectedMember.firstname} ${selectedMember.lastname}`;
    const typeName = selectedType.name;

    createAssistance.mutate(
      {
        memberId: Number(selectedMember.id),
        typeAssistanceId: Number(selectedType.id),
        sessionId: Number(currentSession.id),
        description: justification.trim(),
      },
      {
        onSuccess: async () => {
          setShowAddModal(false);
          setShowConfirmation(false);
          await handleRefresh();
          setResultModal({
            visible: true,
            type: 'success',
            title: 'Assistance accordée !',
            message: `L'assistance ${typeName} de ${formatCurrency(montant)} a été accordée à ${memberName}.`,
          });
        },
        onError: (err: any) => {
          setShowConfirmation(false);
          setResultModal({
            visible: true,
            type: 'error',
            title: 'Assistance impossible',
            message: err?.userFriendlyMessage || "Impossible d'enregistrer l'assistance.",
          });
        },
      }
    );
  };

  const closeModal = () => {
    setShowAddModal(false);
    setSelectedMember(null);
    setSelectedType(null);
    setJustification("");
    setNotes("");
    setAmount("");
    setSearchMember("");
    setSearchType("");
  };

  const handleTypeSelect = (type: TypeAssistance) => {
    setSelectedType(type);
    setAmount(String(type.amount));
  };

  const handleCreateType = () => {
    if (!newTypeName.trim()) {
      Alert.alert("Erreur", "Le nom du type est obligatoire.");
      return;
    }
    if (!newTypeAmount.trim() || isNaN(Number(newTypeAmount)) || Number(newTypeAmount) <= 0) {
      Alert.alert("Erreur", "Veuillez saisir un montant valide.");
      return;
    }

    createType.mutate(
      {
        name: newTypeName.trim(),
        amount: Number(newTypeAmount),
        description: newTypeDesc.trim() || undefined,
        active: newTypeActive,
      },
      {
        onSuccess: () => {
          setShowTypeModal(false);
          setNewTypeName("");
          setNewTypeAmount("");
          setNewTypeDesc("");
          setNewTypeActive(true);
          Alert.alert("Succès", "Type d'assistance créé avec succès !");
        },
        onError: (err: any) => {
          Alert.alert(
            "Erreur",
            err?.response?.data?.message || err?.response?.data?.error || "Impossible de créer le type d'assistance."
          );
        },
      }
    );
  };

  const closeTypeModal = () => {
    setShowTypeModal(false);
    setNewTypeName("");
    setNewTypeAmount("");
    setNewTypeDesc("");
    setNewTypeActive(true);
  };

  // 🔧 Render du contenu du header (stats, recherche, etc.)
  const renderHeader = () => (
    <View>
      <ScreenHeader
        title="Gestion des Assistances"
        subtitle="Solidarité active • Session en cours"
        colors={["#312E81", "#7209B7"]}
      >
        <View style={styles.statsRow}>
          <View style={styles.statInfoItem}>
            <Text style={styles.statInfoValue} numberOfLines={1}>
              {formatCurrency(stats.montantTotal).replace('FCFA', '').trim()}
            </Text>
            <Text style={styles.statInfoLabel}>Payé</Text>
          </View>
          <View style={styles.statInfoItem}>
            <Text style={styles.statInfoValue} numberOfLines={1}>
              {formatCurrency(stats.reliquat).replace('FCFA', '').trim()}
            </Text>
            <Text style={styles.statInfoLabel}>Reliquat</Text>
          </View>
        </View>
      </ScreenHeader>

      {/* Section fonds social & Recap Quick Premium */}
      <View style={styles.fundSection}>
        <View style={styles.fundCardPremium}>
          <LinearGradient colors={["#9D4EDD", "#7209B7"]} style={styles.fundIconBadge}>
            <Ionicons name="heart" size={24} color="white" />
          </LinearGradient>
          <View style={styles.fundInfo}>
            <Text style={styles.fundLabel}>Fonds de Solidarité</Text>
            <Text style={styles.fundAmountPremium}>{formatCurrency(dispoFonds)}</Text>
            <Text style={styles.fundSubtitle}>Disponible pour les assistances</Text>
          </View>
          {!isReadOnly && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={[styles.fundAction, { backgroundColor: '#9D4EDD' }]} onPress={() => setShowTypeModal(true)}>
                <Ionicons name="settings" size={20} color="white" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.fundAction} onPress={handleOpenAdd}>
                <Ionicons name="add" size={22} color="white" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Section recherche et filtres */}
      <View style={styles.searchSection}>
        <View style={styles.searchHeader}>
          <Text style={styles.sectionTitlePremium}>
            Demandes ({filteredAssistances.length})
          </Text>
        </View>

        <View style={styles.searchContainerPremium}>
          <Ionicons name="search" size={20} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInputPremium}
            value={search}
            onChangeText={setSearch}
            placeholder="Nom, type, statut..."
            placeholderTextColor={COLORS.textLight}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* États de chargement/erreur */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#7209B7" />
          <Text style={styles.loadingText}>Synchronisation des dossiers...</Text>
        </View>
      ) : isError ? (
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle" size={64} color={COLORS.error} />
          <Text style={styles.errorTitle}>Échec de connexion</Text>
          <Text style={styles.errorText}>Impossible de récupérer les données.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : filteredAssistances.length === 0 && (
        <View style={styles.centerContainer}>
          <Ionicons name="heart-outline" size={64} color={COLORS.textLight} />
          <Text style={styles.emptyTitle}>Aucun dossier trouvé</Text>
          <Text style={styles.emptyText}>
            {search ? "Pas de correspondance pour votre recherche." : "Aucune demande d'assistance enregistrée."}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={isError || isLoading || enrichedAssistances.length === 0 ? [] : enrichedAssistances}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.md }}>
            <AssistanceCard
              item={item}
              onPress={(assistance) => {
                setSelectedAssistance(assistance);
                setShowDetailModal(true);
              }}
            />
          </View>
        )}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={<View style={{ height: SPACING.xxl }} />}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />

      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        statusBarTranslucent
      >
        <BlurView intensity={30} style={StyleSheet.absoluteFillObject} tint="dark" pointerEvents="none" />
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={["#7209B7", "#9D4EDD"]}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="heart" size={24} color="white" />
                <Text style={styles.modalTitle}>Nouvelle Assistance</Text>
              </View>
              <TouchableOpacity onPress={closeModal} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContainer}
              keyboardShouldPersistTaps="handled"
            >
              {/* Étape 1: Membre */}
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="person-circle" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Bénéficiaire</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Rechercher un membre <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="search" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={searchMember}
                      onChangeText={setSearchMember}
                      placeholder="Nom, ID ou Email..."
                      placeholderTextColor={COLORS.textLight}
                    />
                    {searchMember.length > 0 && (
                      <TouchableOpacity onPress={() => setSearchMember("")}>
                        <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {loadingMembers ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: SPACING.md }} />
                ) : (
                  <View style={{ maxHeight: 200 }}>
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                      {filteredMembers.map((member) => (
                        <TouchableOpacity
                          key={member.id}
                          style={[
                            styles.selectorCard,
                            { paddingVertical: 10, paddingHorizontal: 12 },
                            selectedMember?.id === member.id && styles.selectorCardSelected
                          ]}
                          onPress={() => setSelectedMember(member)}
                        >
                          <View style={styles.selectorInfo}>
                            <Text style={[styles.selectorTitle, { fontSize: 14 }]}>{member.firstname} {member.lastname}</Text>
                            <Text style={[styles.selectorSubtitle, { fontSize: 11 }]}>ID: {member.id} • {member.email || "Email N/A"}</Text>
                          </View>
                          {selectedMember?.id === member.id && (
                            <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Étape 2: Type et Montant */}
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="medical" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Type d'assistance</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Sélectionner le motif <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="list" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={searchType}
                      onChangeText={setSearchType}
                      placeholder="Mariage, Décès, Naissance..."
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>

                <View style={{ maxHeight: 150 }}>
                  <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                    {filteredTypes.map((type) => (
                      <TouchableOpacity
                        key={type.id}
                        style={[
                          styles.selectorCard,
                          { paddingVertical: 10, paddingHorizontal: 12 },
                          selectedType?.id === type.id && styles.selectorCardSelected
                        ]}
                        onPress={() => handleTypeSelect(type as any)}
                      >
                        <View style={styles.selectorInfo}>
                          <Text style={[styles.selectorTitle, { fontSize: 14 }]}>{type.name}</Text>
                          <Text style={[styles.selectorSubtitle, { fontSize: 11 }]}>{formatCurrency(type.amount)}</Text>
                        </View>
                        {selectedType?.id === type.id && (
                          <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <TouchableOpacity
                  style={[styles.selectorCard, { marginTop: SPACING.sm, backgroundColor: COLORS.primary + '10', borderColor: COLORS.primary, borderWidth: 1 }]}
                  onPress={() => setShowTypeModal(true)}
                >
                  <View style={styles.selectorInfo}>
                    <Text style={[styles.selectorTitle, { fontSize: 14, color: COLORS.primary }]}>+ Ajouter un nouveau type</Text>
                  </View>
                  <Ionicons name="add-circle" size={20} color={COLORS.primary} />
                </TouchableOpacity>

                <View style={[styles.inputGroup, { marginTop: SPACING.lg }]}>
                  <Text style={styles.inputLabel}>Montant final (FCFA)</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="cash" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.textInput, { color: COLORS.textSecondary, backgroundColor: COLORS.backgroundLight }]}
                      value={amount}
                      editable={false}
                      placeholder="Montant du motif..."
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs, marginLeft: SPACING.xs }}>
                    <Ionicons
                      name={fondsOk ? "checkmark-circle" : "alert-circle"}
                      size={14}
                      color={fondsOk ? COLORS.success : COLORS.error}
                    />
                    <Text style={{ fontSize: 12, color: fondsOk ? COLORS.success : COLORS.error, marginLeft: 4 }}>
                      Dispo: {formatCurrency(dispoFonds)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Étape 3: Justification */}
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Justification</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Description <Text style={styles.required}>*</Text></Text>
                  <View style={[styles.inputWrapper, styles.textArea]}>
                    <TextInput
                      style={styles.textInput}
                      value={justification}
                      onChangeText={setJustification}
                      placeholder="Expliquez la raison de cette assistance en détail..."
                      multiline
                      numberOfLines={4}
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Notes administratives (interne)</Text>
                  <View style={[styles.inputWrapper, { height: 70 }]}>
                    <TextInput
                      style={styles.textInput}
                      value={notes}
                      onChangeText={setNotes}
                      placeholder="Commentaires supplémentaires..."
                      multiline
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>
              </View>

              {/* Actions */}
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!selectedMember || !selectedType || !justification.trim() || !fondsOk) && { opacity: 0.6 }
                ]}
                onPress={handleCreateAssistance}
                disabled={!selectedMember || !selectedType || !justification.trim() || !fondsOk || createAssistance.isPending}
              >
                <LinearGradient
                  colors={["#7209B7", "#9D4EDD"]}
                  style={styles.submitButtonGradient}
                >
                  {createAssistance.isPending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done" size={24} color="white" />
                      <Text style={styles.submitButtonText}>Enregistrer l'Assistance</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>

              <View style={{ height: SPACING.xxl }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <TransactionConfirmationModal
        visible={showConfirmation}
        data={confirmationData}
        onConfirm={confirmCreateAssistance}
        onCancel={() => setShowConfirmation(false)}
        loading={createAssistance.isPending}
      />

      {/* ℹ️ Modal de Détails (Modal "Clair") */}
      <Modal
        visible={showDetailModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowDetailModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDetailModal(false)}
        >
          <BlurView intensity={20} style={StyleSheet.absoluteFillObject} tint="dark" pointerEvents="none" />
          <View style={[styles.modalContainer, { height: 'auto', maxHeight: '70%', padding: 0 }]}>
            <LinearGradient
              colors={["#7209B7", "#9D4EDD"]}
              style={[styles.modalHeader, { paddingVertical: SPACING.md }]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="information-circle" size={24} color="white" />
                <Text style={styles.modalTitle}>Détails de l'Assistance</Text>
              </View>
              <TouchableOpacity onPress={() => setShowDetailModal(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            {selectedAssistance && (
              <ScrollView style={{ padding: SPACING.lg }} keyboardShouldPersistTaps="handled">
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Bénéficiaire</Text>
                  <Text style={styles.detailValue}>
                    {selectedAssistance.memberFullName || `${selectedAssistance.membre_info?.firstname || ''} ${selectedAssistance.membre_info?.lastname || ''}`.trim() || "N/A"}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type</Text>
                  <Text style={styles.detailValue}>
                    {selectedAssistance.type_assistance_info?.nom || selectedAssistance.type_assistance_info?.name || "N/A"}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Montant</Text>
                  <Text style={[styles.detailValue, { color: '#7209B7', fontWeight: 'bold' }]}>
                    {formatCurrency(selectedAssistance.amountMove || selectedAssistance.typeAssistanceAmount || selectedAssistance.montant)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date de demande</Text>
                  <Text style={styles.detailValue}>
                    {selectedAssistance.createdAt ? new Date(selectedAssistance.createdAt).toLocaleDateString("fr-FR") : (selectedAssistance.date_demande ? new Date(selectedAssistance.date_demande).toLocaleDateString("fr-FR") : "N/A")}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Statut</Text>
                  <View style={[styles.cardStatusBadge, { backgroundColor: COLORS.primary + '15', alignSelf: 'flex-start' }]}>
                    <Text style={[styles.cardStatusText, { color: COLORS.primary }]}>
                      {selectedAssistance.statut_display || (selectedAssistance.amountMove > 0 ? "Payée" : "Validée")}
                    </Text>
                  </View>
                </View>

                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Justification / Motif</Text>
                  <Text style={[styles.detailValue, { fontStyle: 'italic', color: COLORS.textSecondary }]}>
                    {selectedAssistance.description || selectedAssistance.justification || "Aucune justification"}
                  </Text>
                </View>

                {selectedAssistance.notes && (
                  <View style={[styles.detailRow, { borderBottomWidth: 0, marginTop: SPACING.sm }]}>
                    <Text style={styles.detailLabel}>Notes</Text>
                    <Text style={styles.detailValue}>{selectedAssistance.notes}</Text>
                  </View>
                )}
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.cancelButton, { marginBottom: SPACING.lg, marginHorizontal: 20 }]}
              onPress={() => setShowDetailModal(false)}
            >
              <Text style={styles.cancelButtonText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 🆕 Modal Création Type d'Assistance */}
      <Modal
        visible={showTypeModal}
        animationType="slide"
        transparent
        statusBarTranslucent
      >
        <BlurView intensity={30} style={StyleSheet.absoluteFillObject} tint="dark" pointerEvents="none" />
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={["#5B21B6", "#7C3AED"]}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="add-circle" size={24} color="white" />
                <Text style={styles.modalTitle}>Nouveau Type d'Assistance</Text>
              </View>
              <TouchableOpacity onPress={closeTypeModal} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContainer}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Informations du Type</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Nom du type <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="pricetag" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={newTypeName}
                      onChangeText={setNewTypeName}
                      placeholder="Ex: Mariage, Décès, Naissance..."
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Montant (FCFA) <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="cash" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={newTypeAmount}
                      onChangeText={setNewTypeAmount}
                      placeholder="Montant de l'assistance"
                      keyboardType="numeric"
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Description (optionnel)</Text>
                  <View style={[styles.inputWrapper, { height: 100, alignItems: 'flex-start', paddingTop: 12 }]}>
                    <TextInput
                      style={[styles.textInput, { height: '100%' }]}
                      value={newTypeDesc}
                      onChangeText={setNewTypeDesc}
                      placeholder="Description détaillée du type d'assistance..."
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      placeholderTextColor={COLORS.textLight}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <TouchableOpacity
                    style={[styles.selectorCard, { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }]}
                    onPress={() => setNewTypeActive(!newTypeActive)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.selectorTitle}>Type actif</Text>
                      <Text style={styles.selectorSubtitle}>Le type sera disponible pour les nouvelles demandes</Text>
                    </View>
                    <Ionicons
                      name={newTypeActive ? "toggle" : "toggle-outline"}
                      size={32}
                      color={newTypeActive ? COLORS.success : COLORS.textLight}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!newTypeName.trim() || !newTypeAmount.trim() || createType.isPending) && { opacity: 0.6 }
                ]}
                onPress={handleCreateType}
                disabled={!newTypeName.trim() || !newTypeAmount.trim() || createType.isPending}
              >
                <LinearGradient
                  colors={["#5B21B6", "#7C3AED"]}
                  style={styles.submitButtonGradient}
                >
                  {createType.isPending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done" size={24} color="white" />
                      <Text style={styles.submitButtonText}>Créer le Type</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelButton} onPress={closeTypeModal}>
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>

              <View style={{ height: SPACING.xxl }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Header Premium (Indigo/Purple)
  headerPremium: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: BORDER_RADIUS.xxl,
    borderBottomRightRadius: BORDER_RADIUS.xxl,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  refreshButton: {
    padding: SPACING.xs,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: BORDER_RADIUS.md,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: "white",
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: "rgba(255,255,255,0.8)",
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statInfoItem: {
    alignItems: 'center',
    flex: 1,
  },
  statInfoValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: 'white',
  },
  statInfoLabel: {
    fontSize: FONT_SIZES.xs,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    marginTop: 2,
  },

  // Fund Section Premium
  fundSection: {
    paddingHorizontal: SPACING.lg,
    marginTop: -SPACING.xl,
  },
  fundCardPremium: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: COLORS.shadowDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fundIconBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  fundInfo: {
    flex: 1,
  },
  fundLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fundAmountPremium: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginVertical: 2,
  },
  fundSubtitle: {
    fontSize: 10,
    color: COLORS.textLight,
  },
  fundAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7209B7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Premium Card (Assistance demandes)
  premiumCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    overflow: 'hidden',
  },
  cardMainContent: {
    padding: SPACING.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  typeIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitleText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardDateText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  cardStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardMemberSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: SPACING.sm,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  memberMiniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memberMiniAvatarText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#7209B7',
  },
  cardMemberName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  cardMemberSubText: {
    fontSize: 9,
    color: COLORS.textSecondary,
  },
  cardAmountContainer: {
    alignItems: 'flex-end',
  },
  cardAmountValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#7209B7',
  },
  cardFooter: {
    paddingTop: SPACING.xs,
  },
  cardJustification: {
    fontSize: 10,
    color: COLORS.textLight,
    fontStyle: 'italic',
    flex: 1,
    marginLeft: SPACING.sm,
    textAlign: 'right',
  },
  cardSeparator: {
    color: COLORS.textLight,
    fontSize: 10,
    marginHorizontal: 4,
  },
  cardAmountLabel: {
    fontSize: 9,
    color: COLORS.textSecondary,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  sessionBadge: {
    fontSize: 10,
    color: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: '600',
  },

  // Search & Filters Premium
  searchSection: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitlePremium: {
    fontSize: FONT_SIZES.md,
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  searchContainerPremium: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  searchInputPremium: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    paddingVertical: SPACING.md,
    marginLeft: SPACING.sm,
  },

  // Modal Premium
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xxl,
    height: '85%',
    width: '94%',
    overflow: 'hidden',
  },
  modalHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: 'white',
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    flex: 1,
  },
  formContainer: {
    padding: SPACING.lg,
  },
  formSection: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    height: 56,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  textInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  textArea: {
    height: 100,
    paddingTop: SPACING.md,
    textAlignVertical: 'top',
  },
  required: {
    color: COLORS.error,
  },
  selectorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorCardSelected: {
    borderColor: '#7209B7',
    backgroundColor: '#7209B705',
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  selectorSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md,
  },
  submitButton: {
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    shadowColor: "#7209B7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: 10,
  },
  submitButtonText: {
    color: 'white',
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: "#f7f7f7",
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    marginTop: SPACING.xs,
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },

  // Generic/Utility
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  loadingText: {
    marginTop: SPACING.md,
    color: COLORS.textSecondary,
  },
  errorTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.error,
    marginTop: SPACING.md,
  },
  errorText: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  retryButton: {
    marginTop: SPACING.lg,
    backgroundColor: "#7209B7",
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptyText: {
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
});
