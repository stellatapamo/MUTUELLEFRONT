import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Animated,
  Dimensions,
  StatusBar,
  Modal,
  TextInput,
  RefreshControl,
} from "react-native";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useAuthContext } from "../../context/AuthContext";
import { useMemberDetailByUser } from "../../hooks/useMember";
import { useTransactions } from "../../hooks/useTransaction"; // ✅ Changed hook
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Transaction } from "../../types/transaction.types";
import { useMemberAccountByMemberId } from "../../hooks/useAccount"; // ✅ Replacing useMembersAccounts
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import { useAssistanceTypes, useAssistances } from "../../hooks/useAssistance"; // ✅ Added hooks for assistance types and records
import { ScreenHeader } from "../../components/ui";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 🎨 Design System Premium
const PREMIUM_THEME = {
  colors: {
    primary: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      500: COLORS.primary,
      600: '#2563EB',
      700: '#1D4ED8',
    },
    success: {
      50: '#ECFDF5',
      500: '#10B981',
      600: '#059669',
    },
    warning: {
      50: '#FFFBEB',
      500: '#F59E0B',
      600: '#D97706',
    },
    error: {
      50: '#FEF2F2',
      51: '#EF4444',
      500: '#EF4444',
      600: '#DC2626',
    },
    info: {
      50: '#F0F9FF',
      500: '#0EA5E9',
      600: '#0284C7',
    },
    neutral: {
      50: '#FAFAFA',
      100: '#F5F5F5',
      200: '#E5E5E5',
      400: '#A3A3A3',
      600: '#525252',
      800: '#262626',
      900: '#171717',
    }
  },
  gradients: {
    primary: [COLORS.primary, '#2563EB'],
    success: ['#10B981', '#059669'],
    warning: ['#F59E0B', '#D97706'],
    error: ['#EF4444', '#DC2626'],
    info: ['#0EA5E9', '#0284C7'],
    glass: ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)'],
  }
};

// 💰 Formatage premium
const formatMoney = (val: number | string | undefined, compact = false) => {
  if (typeof val === "string") val = parseFloat(val);
  if (typeof val !== "number" || isNaN(val)) return "--";

  if (compact && val >= 1000000) {
    return `${(val / 1000000).toFixed(1)}M FCFA`;
  }
  if (compact && val >= 1000) {
    return `${Math.round(val / 1000)}K FCFA`;
  }

  return `${val.toLocaleString("fr-FR")} FCFA`;
};

// 📅 Formatage intelligent des dates
const formatDateSmart = (dateStr: string) => {
  if (!dateStr) return "--";

  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} semaine${Math.floor(diffDays / 7) > 1 ? 's' : ''}`;

    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr.slice(0, 10);
  }
};

// 🏷️ Types pour timeline
type TimelineItem = {
  id: string;
  type: "emprunt" | "remboursement" | "solidarite" | "renflouement" | "epargne" | "inscription" | "interet" | "assistance" | "agape" | "autre";
  date: string;
  amount: number;
  data: Transaction;
  status?: string;
};

// 🎯 Configuration des types d'opérations
const OPERATION_CONFIG: Record<string, any> = {
  emprunt: {
    label: "Emprunt",
    icon: "trending-up",
    color: PREMIUM_THEME.colors.primary[500],
    gradient: PREMIUM_THEME.gradients.primary,
    bgColor: PREMIUM_THEME.colors.primary[50],
  },
  remboursement: {
    label: "Remboursement",
    icon: "arrow-down-circle",
    color: PREMIUM_THEME.colors.success[500],
    gradient: PREMIUM_THEME.gradients.success,
    bgColor: PREMIUM_THEME.colors.success[50],
  },
  solidarite: {
    label: "Solidarité",
    icon: "people",
    color: PREMIUM_THEME.colors.warning[500],
    gradient: PREMIUM_THEME.gradients.warning,
    bgColor: PREMIUM_THEME.colors.warning[50],
  },
  renflouement: {
    label: "Renflouement",
    icon: "refresh-circle",
    color: PREMIUM_THEME.colors.error[500],
    gradient: PREMIUM_THEME.gradients.error,
    bgColor: PREMIUM_THEME.colors.error[50],
  },
  epargne: {
    label: "Épargne",
    icon: "wallet",
    color: PREMIUM_THEME.colors.info[500],
    gradient: PREMIUM_THEME.gradients.info,
    bgColor: PREMIUM_THEME.colors.info[50],
  },
  inscription: {
    label: "Inscription",
    icon: "person-add",
    color: PREMIUM_THEME.colors.primary[600],
    gradient: PREMIUM_THEME.gradients.primary,
    bgColor: PREMIUM_THEME.colors.primary[50],
  },
  interet: {
    label: "Intérêt",
    icon: "trending-up",
    color: PREMIUM_THEME.colors.warning[600],
    gradient: PREMIUM_THEME.gradients.warning,
    bgColor: PREMIUM_THEME.colors.warning[50],
  },
  assistance: {
    label: "Assistance",
    icon: "heart",
    color: '#EC4899', // Pink
    gradient: ['#EC4899', '#DB2777'],
    bgColor: '#FCE7F3',
  },
  agape: {
    label: "Agape",
    icon: "wine",
    color: '#8B5CF6', // Violet
    gradient: ['#8B5CF6', '#7C3AED'],
    bgColor: '#F5F3FF',
  },
  autre: {
    label: "Autre",
    icon: "receipt",
    color: PREMIUM_THEME.colors.neutral[600],
    gradient: [PREMIUM_THEME.colors.neutral[400], PREMIUM_THEME.colors.neutral[600]],
    bgColor: PREMIUM_THEME.colors.neutral[50],
  }
};

// 📊 Composant Résumé Financier Premium
// 📊 Composant Résumé Financier Premium
const FinancialSummaryCard = ({
  patrimoine,
  obligations,
  situationNette
}: {
  patrimoine: number;
  obligations: number;
  situationNette: number;
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
    }).start();
  }, []);

  const animatedStyle = {
    opacity: animatedValue,
    transform: [
      {
        scale: animatedValue.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1],
        }),
      },
    ],
  };

  return (
    <Animated.View style={[styles.summaryCard, animatedStyle]}>
      <LinearGradient
        colors={PREMIUM_THEME.gradients.glass as any}
        style={styles.summaryGradient}
      >
        <View style={styles.summaryHeader}>
          <LinearGradient
            colors={PREMIUM_THEME.gradients.primary as any}
            style={styles.summaryIcon}
          >
            <Ionicons name="analytics" size={24} color="white" />
          </LinearGradient>
          <Text style={styles.summaryTitle}>Résumé Financier</Text>
        </View>

        <View style={styles.summaryMetrics}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryMetric}>
              <Text style={styles.summaryLabel}>Patrimoine (Épargne)</Text>
              <Text style={[styles.summaryValue, { color: PREMIUM_THEME.colors.success[600] }]}>
                {formatMoney(patrimoine, true)}
              </Text>
            </View>
            <View style={styles.summaryMetric}>
              <Text style={styles.summaryLabel}>Obligations (Dette)</Text>
              <Text style={[styles.summaryValue, { color: PREMIUM_THEME.colors.warning[600] }]}>
                {formatMoney(obligations, true)}
              </Text>
            </View>
          </View>

        </View>
        {/* Situation Nette removed as requested */}
      </LinearGradient>
    </Animated.View>
  );
};

// 🔍 Composant de recherche et filtres
const SearchAndFilters = ({
  searchText,
  onSearchChange,
  selectedFilter,
  onFilterChange,
  totalItems,
  filteredItems
}: any) => {
  const [showFilters, setShowFilters] = useState(false);

  const filters = [
    { key: 'all', label: 'Tout', icon: 'list' },
    { key: 'epargne', label: 'Épargne', icon: 'wallet' },
    { key: 'emprunt', label: 'Emprunts', icon: 'trending-up' },
    { key: 'remboursement', label: 'Remboursements', icon: 'arrow-down-circle' },
    { key: 'solidarite', label: 'Solidarité', icon: 'people' },
    { key: 'renflouement', label: 'Renflouements', icon: 'refresh-circle' },
  ];

  return (
    <View style={styles.searchContainer}>
      {/* Barre de recherche */}
      <View style={styles.searchBar}>
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.85)']}
          style={styles.searchGradient}
        >
          <Ionicons name="search" size={20} color={PREMIUM_THEME.colors.neutral[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une opération..."
            value={searchText}
            onChangeText={onSearchChange}
            placeholderTextColor={PREMIUM_THEME.colors.neutral[400]}
          />
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Ionicons
              name="filter"
              size={20}
              color={showFilters ? PREMIUM_THEME.colors.primary[500] : PREMIUM_THEME.colors.neutral[400]}
            />
          </TouchableOpacity>
        </LinearGradient>
      </View>

      {/* Compteur de résultats */}
      <Text style={styles.resultsCounter}>
        {filteredItems} opération{filteredItems > 1 ? 's' : ''} trouvée{filteredItems > 1 ? 's' : ''}
        {searchText || selectedFilter !== 'all' ? ` sur ${totalItems}` : ''}
      </Text>

      {/* Filtres */}
      {showFilters && (
        <Animated.View style={styles.filtersContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filtersRow}>
              {filters.map((filter) => (
                <TouchableOpacity
                  key={filter.key}
                  style={[
                    styles.filterChip,
                    selectedFilter === filter.key && styles.filterChipActive
                  ]}
                  onPress={() => onFilterChange(filter.key)}
                >
                  <Ionicons
                    name={filter.icon as any}
                    size={16}
                    color={selectedFilter === filter.key ? 'white' : PREMIUM_THEME.colors.neutral[600]}
                  />
                  <Text style={[
                    styles.filterChipText,
                    selectedFilter === filter.key && styles.filterChipTextActive
                  ]}>
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
};

// 💫 Composant Timeline Item Premium
const TimelineItemCard = ({ item, onPress }: { item: TimelineItem; onPress: () => void }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const config = OPERATION_CONFIG[item.type] || OPERATION_CONFIG['autre'];

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const isCredit = item.data.transactionDirection === 'CREDIT' || item.type === 'assistance';

  // 🏷️ Determine specific label for assistance
  const getLabel = () => {
    if (item.type === 'assistance') {
      // Try to find the specific assistance type (Maladie, Mariage, etc.)
      const specificType =
        item.data.typeAssistanceName ||
        (item.data as any).type_assistance_info?.nom ||
        (item.data as any).type_assistance_info?.name ||
        item.data.assistanceType ||
        item.data.motif ||
        (item.data as any).nom;

      if (specificType && typeof specificType === 'string' &&
        specificType.toLowerCase() !== 'assistance' &&
        specificType.length > 1) {
        return specificType.split(' ')
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');
      }

      // If no specific name found, try to extract from description if it's short
      if (item.data.description && item.data.description.length < 30) {
        return item.data.description;
      }

      return "Assistance";
    }

    // Standard labels for other types
    if (item.type === 'remboursement') return "Remboursement";
    if (item.type === 'emprunt') return "Emprunt";
    if (item.type === 'epargne') return "Épargne";
    if (item.type === 'solidarite') return "Solidarité";
    if (item.type === 'renflouement') return "Renflouement";
    if (item.type === 'inscription') return "Inscription";
    if (item.type === 'interet') return "Intérêts";
    if (item.type === 'agape') return "Agape";

    return config.label;
  };

  // 📝 Determine relevant description based on operation type
  const getDescription = () => {
    if (item.type === 'assistance') {
      // If we found a specific label, the description should show the context
      const motif = getLabel();
      if (motif !== "Assistance") {
        return `Aide Solidarité (${motif})`;
      }
      return item.data.description || 'Aide perçue (Solidarité)';
    }
    if (item.type === 'remboursement') return 'Montant remboursé';
    if (item.type === 'emprunt') return 'Prêt accordé';
    if (item.type === 'epargne') return 'Épargne versée';
    if (item.type === 'solidarite') return 'Contribution solidarité';
    if (item.type === 'renflouement') return 'Renflouement effectué';
    if (item.type === 'inscription') return "Frais d'inscription réglés";
    if (item.type === 'interet') return 'Intérêts crédités';
    if (item.type === 'agape') return 'Caisse Agape';

    // Default fallback
    return item.data.transactionDirection === 'CREDIT' ? 'Crédit' : 'Débit';
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.timelineCard}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.85)'] as any}
          style={styles.timelineGradient}
        >
          {/* Icône avec gradient */}
          <LinearGradient
            colors={config.gradient as any}
            style={styles.timelineIcon}
          >
            <Ionicons name={config.icon as any} size={24} color="white" />
          </LinearGradient>

          {/* Contenu principal */}
          <View style={styles.timelineContent}>
            <View style={styles.timelineHeader}>
              <Text style={styles.timelineTitle}>{getLabel()}</Text>
              <Text style={styles.timelineDate}>{formatDateSmart(item.date)}</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[
                styles.timelineAmount,
                { color: isCredit ? (item.type === 'assistance' ? '#EC4899' : PREMIUM_THEME.colors.success[600]) : PREMIUM_THEME.colors.error[600] }
              ]}>
                {isCredit ? '+' : '-'}{formatMoney(item.amount)}
              </Text>
            </View>

            <Text style={styles.timelineDetails}>
              {getDescription()}
              {item.status ? ` • ${item.status}` : ''}
            </Text>
          </View>

          {/* Flèche */}
          <View style={styles.timelineArrow}>
            <Ionicons name="chevron-forward" size={20} color={PREMIUM_THEME.colors.neutral[400]} />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

// 🌟 Bottom Sheet Premium
const PremiumBottomSheet = ({ item, onClose }: { item: TimelineItem | null; onClose: () => void }) => {
  if (!item) return null;

  const config = OPERATION_CONFIG[item.type] || OPERATION_CONFIG['autre'];

  return (
    <Modal
      visible={!!item}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.bottomSheetContainer}>
          <LinearGradient
            colors={['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.95)'] as any}
            style={styles.bottomSheetContent}
          >
            {/* Handle */}
            <View style={styles.bottomSheetHandle} />

            {/* Header */}
            <View style={styles.bottomSheetHeader}>
              <LinearGradient
                colors={config.gradient as any}
                style={styles.bottomSheetIcon}
              >
                <Ionicons name={config.icon as any} size={32} color="white" />
              </LinearGradient>
              <View style={styles.bottomSheetTitleContainer}>
                <Text style={styles.bottomSheetTitle}>
                  {item.type === 'assistance' ? (
                    (item.data.typeAssistanceName || item.data.assistanceType || (item.data as any).type_assistance_info?.nom || (item.data as any).nom || "Assistance")
                      .split(' ')
                      .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                      .join(' ')
                  ) : config.label}
                </Text>
                <Text style={styles.bottomSheetSubtitle}>
                  {formatDateSmart(item.date)} • {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={PREMIUM_THEME.colors.neutral[600]} />
              </TouchableOpacity>
            </View>

            {/* Montant principal */}
            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Montant</Text>
              <Text style={[styles.amountValue, { color: config.color }]}>
                {formatMoney(item.amount)}
              </Text>
            </View>

            <ScrollView style={styles.detailsSection}>
              {/* Opération Description - Using the clear labels requested */}
              <DetailRow label="Détail Opération" value={
                item.type === 'assistance' ? 'Aide perçue (Solidarité)' :
                  item.type === 'remboursement' ? 'Montant remboursé' :
                    item.type === 'emprunt' ? 'Prêt accordé' :
                      item.type === 'epargne' ? 'Épargne versée' :
                        item.type === 'solidarite' ? 'Contribution solidarité' :
                          item.type === 'renflouement' ? 'Renflouement effectué' :
                            item.type === 'inscription' ? "Frais d'inscription réglés" :
                              item.type === 'interet' ? 'Intérêts crédités' :
                                item.type === 'agape' ? 'Caisse Agape' :
                                  (item.data.transactionDirection === 'CREDIT' ? 'Crédit' : 'Débit')
              } />

              {/* Assistance Specific Details - Try multiple fields */}
              {(
                item.data.typeAssistanceName ||
                (item.data as any).type_assistance_info?.nom ||
                (item.data as any).reason ||
                (item.data as any).nom ||
                item.data.motif
              ) ? (
                <DetailRow label="Motif d'Assistance" value={
                  String(item.data.typeAssistanceName ||
                    (item.data as any).type_assistance_info?.nom ||
                    (item.data as any).reason ||
                    (item.data as any).nom ||
                    item.data.motif || "Assistance")
                    .split(' ')
                    .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                    .join(' ')
                } />
              ) : null}

              {item.data.motif ? (
                <DetailRow label="Motif" value={item.data.motif} />
              ) : null}

              {item.data.description ? (
                <DetailRow label="Description" value={item.data.description} />
              ) : null}

              {(item.data as any).justification ? (
                <DetailRow label="Justification" value={(item.data as any).justification} />
              ) : null}

              <DetailRow label="Type Opération" value={item.data.transactionType} />
              <DetailRow label="Direction" value={item.data.transactionDirection} />
              <DetailRow label="ID Transaction" value={`#${item.id}`} />
              <DetailRow label="Session ID" value={
                item.data.sessionId?.toString() ||
                (item.data as any).session_id?.toString() ||
                (item.data as any).session?.id?.toString() ||
                "N/A"
              } />
              <DetailRow label="Date Complète" value={new Date(item.date).toLocaleString()} />
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
};

// 📋 Composant ligne de détail
const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

// 📱 Composant principal
export default function MemberHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthContext();

  // Data hooks
  const { data: member, isLoading: loadingMember, error: errorMember, refetch: refetchMember } = useMemberDetailByUser(user?.id?.toString() || "");

  // ✅ Fetch standard page (no custom size to avoid server issues) with explicit member filter
  const {
    data: transactionsRaw,
    isLoading: loadingTransactions,
    refetch: refetchTransactions
  } = useTransactions({ memberId: user?.id });

  // ✅ Fetch SINGLE member account safely
  const { data: myAccount } = useMemberAccountByMemberId(user?.id?.toString() || "");

  // ✅ Fetch assistance types to enrich transaction labels
  const { data: assistanceTypesRaw } = useAssistanceTypes();
  const assistanceTypes = useMemo(() => {
    return Array.isArray(assistanceTypesRaw) ? assistanceTypesRaw : (assistanceTypesRaw as any)?.results || [];
  }, [assistanceTypesRaw]);

  // ✅ Fetch member's specific assistances for better enrichment
  const { data: myAssistancesRaw } = useAssistances({ membre: user?.id });
  const myAssistances = useMemo(() => {
    return Array.isArray(myAssistancesRaw) ? myAssistancesRaw : (myAssistancesRaw as any)?.results || [];
  }, [myAssistancesRaw]);

  // 🛡️ Filtre client pour être sûr d'avoir uniquement les données du membre
  const transactions = useMemo(() => {
    if (!transactionsRaw || !member) return [];

    return transactionsRaw.filter(t => {
      // ⚠️ Conversion explicite en String pour éviter les erreurs de type (number vs string)
      const txAccountId = t.accountMemberId ? String(t.accountMemberId) : null;
      const myId = String(member.id);
      const myAccountId = member.idAccount ? String(member.idAccount) : null;

      const isMatch = (txAccountId === myId) ||
        (myAccountId !== null && txAccountId === myAccountId);

      // ✅ Allow INTERET transactions if they don't have an ID (assuming API filter worked) 
      // OR if we entered this block because 'transactionsRaw' is already pre-filtered by API.
      // Since we updated useTransactions to use { memberId: user.id }, we can trust the results more,
      // but let's keep a safeguard: if it's INTERET and IDs are missing, we might accept it 
      // if the amount suggests it's reasonable (or just trust the API).
      if (!isMatch && t.transactionType === 'INTERET' && !txAccountId) {
        return true;
      }

      return isMatch;
    }).map((t: Transaction) => {
      // 🆕 Enrich assistance transactions
      if (t.transactionType === 'ASSISTANCE' || (t as any).type === 'ASSISTANCE') {
        // Try to match with member's assistance records first (more detailed)
        const matchedAsst = myAssistances.find((a: any) =>
          (a.id === t.id) ||
          (Number(a.amountMove || a.montant) === Number(t.amount || t.montant) &&
            Math.abs(new Date(a.createdAt || a.date_demande || "").getTime() - new Date(t.createdAt || t.date || "").getTime()) < 60000)
        );

        if (matchedAsst) {
          return {
            ...t,
            typeAssistanceName: matchedAsst.typeAssistanceName || matchedAsst.type_assistance_info?.nom || matchedAsst.type_assistance_info?.name,
            description: matchedAsst.description || t.description,
            motif: matchedAsst.motif || t.motif,
            justification: matchedAsst.justification || (t as any).justification
          } as any;
        }

        // Fallback to enrichment by type ID if matching failed
        const typeId = (t as any).typeAssistanceId || (t as any).type_assistance || (t as any).id_type_assistance || (t as any).type_assistance_id;
        if (typeId && (!t.typeAssistanceName || t.typeAssistanceName === "N/A")) {
          const foundType = assistanceTypes.find((type: any) => type.id === Number(typeId));
          if (foundType) {
            return {
              ...t,
              typeAssistanceName: foundType.name || foundType.nom
            };
          }
        }
      }
      return t;
    });
  }, [transactionsRaw, member, assistanceTypes, myAssistances]);

  // États locaux
  const { refreshing, handleRefresh } = useGlobalRefresh();
  const [selectedItem, setSelectedItem] = useState<TimelineItem | null>(null);
  const [searchText, setSearchText] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");

  // Normalisation et création de la timeline
  const timeline = useMemo(() => {
    if (!transactions) return [];

    return transactions.map((t: Transaction): TimelineItem => {
      let type: TimelineItem['type'] = 'autre';

      const tType = t.transactionType || t.type; // Compatible avec les deux formats

      if (tType === 'EMPRUNT') type = 'emprunt';
      else if (tType === 'REMBOURSSEMENT') type = 'remboursement';
      else if (tType === 'SOLIDARITE') type = 'solidarite';
      else if (tType === 'RENFOULEMENT') type = 'renflouement';
      else if (tType === 'EPARGNE') type = 'epargne';
      else if (tType === 'INSCRIPTION') type = 'inscription';
      else if (tType === 'INTERET') type = 'interet';
      else if (tType === 'ASSISTANCE') type = 'assistance';
      else if (tType === 'AGAPE') type = 'agape';

      return {
        id: t.id.toString(),
        type,
        date: t.createdAt || t.date || new Date().toISOString(),
        amount: t.amount || t.montant || 0,
        data: t,
        status: t.statut
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  // Filtrage et recherche
  const filteredTimeline = useMemo(() => {
    let filtered = timeline;

    // Filtre par type
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(item => item.type === selectedFilter);
    }

    // Recherche textuelle
    if (searchText.trim()) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(item => {
        const config = OPERATION_CONFIG[item.type] || OPERATION_CONFIG['autre'];
        const amount = formatMoney(item.amount).toLowerCase();
        const date = formatDateSmart(item.date).toLowerCase();

        return (
          config.label.toLowerCase().includes(search) ||
          amount.includes(search) ||
          date.includes(search) ||
          (item.data.description && item.data.description.toLowerCase().includes(search))
        );
      });
    }

    return filtered;
  }, [timeline, selectedFilter, searchText]);

  // 💰 Calcul des métriques financières
  const metrics = useMemo(() => {
    // Default values
    let patrimoine = 0;
    let obligations = 0;
    let situationNette = 0;

    console.log("💰 [MemberHistory] Raw myAccount:", myAccount);

    if (myAccount) {
      // Robust extraction of the account object
      const account = Array.isArray(myAccount) ? myAccount[0] : (myAccount as any).data || myAccount;

      if (account) {
        console.log("✅ [MemberHistory] Account found:", account);
        patrimoine = Number(account.savingAmount || account.epargne || 0);
        obligations = Number(account.borrowAmount || account.dette || 0);

        // 3. Calcul de l'intérêt SIMPLIFIÉ
        // Mathématiquement : (Total * 0.03) * (My / Total) = My * 0.03
        const interest = patrimoine * 0.03;

        // 4. Situation Nette = patrimoine + intérêt
        situationNette = patrimoine + interest;
      }
    }

    return { patrimoine, obligations, situationNette };
  }, [myAccount]);

  if (loadingMember || loadingTransactions) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={PREMIUM_THEME.gradients.primary as any}
          style={styles.loadingGradient}
        >
          <Animated.View style={styles.loadingContent}>
            <LinearGradient
              colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
              style={styles.loadingIcon}
            >
              <Ionicons name="analytics" size={48} color="white" />
            </LinearGradient>
            <Text style={styles.loadingText}>Chargement de votre historique...</Text>
          </Animated.View>
        </LinearGradient>
      </View>
    );
  }

  if (errorMember || !member) {
    return (
      <View style={styles.errorContainer}>
        <LinearGradient
          colors={[PREMIUM_THEME.colors.error[50], '#FFFFFF']}
          style={styles.errorGradient}
        >
          <Ionicons name="alert-circle" size={64} color={PREMIUM_THEME.colors.error[500]} />
          <Text style={styles.errorTitle}>Erreur de chargement</Text>
          <Text style={styles.errorText}>
            Impossible de récupérer vos données.
          </Text>
          <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
            <LinearGradient
              colors={PREMIUM_THEME.gradients.primary as any}
              style={styles.retryGradient}
            >
              <Ionicons name="refresh" size={20} color="white" />
              <Text style={styles.retryText}>Réessayer</Text>
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <ScreenHeader
        title="📊 Historique Détaillé"
        subtitle="Toutes vos opérations financières"
        colors={PREMIUM_THEME.gradients.primary as any}
        showBackButton={false} // There's no back button mentioned previously in this block
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[PREMIUM_THEME.colors.primary[500]]}
            tintColor={PREMIUM_THEME.colors.primary[500]}
          />
        }
      >
        {/* Résumé financier */}
        <FinancialSummaryCard
          patrimoine={metrics.patrimoine}
          obligations={metrics.obligations}
          situationNette={metrics.situationNette}
        />

        {/* Recherche et filtres */}
        <SearchAndFilters
          searchText={searchText}
          onSearchChange={setSearchText}
          selectedFilter={selectedFilter}
          onFilterChange={setSelectedFilter}
          totalItems={timeline.length}
          filteredItems={filteredTimeline.length}
        />

        {/* Timeline */}
        <View style={styles.timelineSection}>
          {filteredTimeline.length === 0 ? (
            <View style={styles.emptyState}>
              <LinearGradient
                colors={PREMIUM_THEME.gradients.glass as any}
                style={styles.emptyStateCard}
              >
                <Ionicons name="document-text-outline" size={64} color={PREMIUM_THEME.colors.neutral[400]} />
                <Text style={styles.emptyTitle}>
                  {searchText || selectedFilter !== 'all' ? 'Aucun résultat' : 'Aucune opération'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {searchText || selectedFilter !== 'all'
                    ? 'Essayez de modifier vos critères de recherche'
                    : 'Vos transactions apparaîtront ici'
                  }
                </Text>
              </LinearGradient>
            </View>
          ) : (
            <FlatList
              data={filteredTimeline}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <TimelineItemCard
                  item={item}
                  onPress={() => setSelectedItem(item)}
                />
              )}
              scrollEnabled={false}
              contentContainerStyle={styles.timelineList}
              ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
            />
          )}
        </View>

        {/* Espacement pour tab bar */}
        <View style={styles.bottomSpacing} />


      </ScrollView>

      {/* Bottom Sheet */}
      <PremiumBottomSheet
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFBFC',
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
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  loadingText: {
    fontSize: FONT_SIZES.lg,
    color: 'white',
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
    paddingHorizontal: SPACING.xl,
  },
  errorTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: PREMIUM_THEME.colors.error[600],
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  errorText: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  retryButton: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  retryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  retryText: {
    marginLeft: SPACING.sm,
    color: 'white',
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },

  // Header
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: 'white',
    marginBottom: SPACING.xs,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },

  // ScrollView
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },

  // Summary Card
  summaryCard: {
    marginBottom: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
  },
  summaryGradient: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  summaryTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: PREMIUM_THEME.colors.neutral[800],
  },
  summaryMetrics: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  summaryRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  summaryMetric: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: PREMIUM_THEME.colors.neutral[600],
    marginBottom: SPACING.xs,
  },
  summaryValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
  summaryNetRow: {
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  summaryNetLabel: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[600],
    marginBottom: SPACING.xs,
    fontWeight: '600',
  },
  summaryNetValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },

  // Search
  searchContainer: {
    marginBottom: SPACING.lg,
  },
  searchBar: {
    marginBottom: SPACING.sm,
  },
  searchGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[800],
  },
  filterButton: {
    padding: SPACING.xs,
  },
  resultsCounter: {
    fontSize: FONT_SIZES.sm,
    color: PREMIUM_THEME.colors.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  filtersContainer: {
    marginTop: SPACING.sm,
  },
  filtersRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginHorizontal: SPACING.xs,
    borderWidth: 1,
    borderColor: PREMIUM_THEME.colors.neutral[200],
  },
  filterChipActive: {
    backgroundColor: PREMIUM_THEME.colors.primary[500],
    borderColor: PREMIUM_THEME.colors.primary[500],
  },
  filterChipText: {
    marginLeft: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: PREMIUM_THEME.colors.neutral[600],
  },
  filterChipTextActive: {
    color: 'white',
  },

  // Timeline
  timelineSection: {
    marginBottom: SPACING.lg,
  },
  timelineList: {
    paddingBottom: SPACING.md,
  },
  timelineCard: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  timelineGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  timelineIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  timelineTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: PREMIUM_THEME.colors.neutral[800],
  },
  timelineDate: {
    fontSize: FONT_SIZES.sm,
    color: PREMIUM_THEME.colors.neutral[400],
    fontWeight: '500',
  },
  timelineAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  timelineDetails: {
    fontSize: FONT_SIZES.sm,
    color: PREMIUM_THEME.colors.neutral[600],
  },
  timelineArrow: {
    marginLeft: SPACING.sm,
  },
  statusBadge: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  // Empty State
  emptyState: {
    marginVertical: SPACING.xl,
  },
  emptyStateCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: PREMIUM_THEME.colors.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[400],
    textAlign: 'center',
    lineHeight: 22,
  },

  // Modal & Bottom Sheet
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  backdropTouchable: {
    flex: 1,
  },
  bottomSheetContainer: {
    maxHeight: SCREEN_HEIGHT * 0.8,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
  },
  bottomSheetContent: {
    padding: SPACING.lg,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: PREMIUM_THEME.colors.neutral[200],
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: SPACING.lg,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  bottomSheetIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  bottomSheetTitleContainer: {
    flex: 1,
  },
  bottomSheetTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: PREMIUM_THEME.colors.neutral[800],
  },
  bottomSheetSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: PREMIUM_THEME.colors.neutral[600],
    marginTop: 2,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  amountSection: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[600],
    marginBottom: SPACING.xs,
  },
  amountValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
  },
  detailsSection: {
    maxHeight: 300,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  detailLabel: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[600],
    fontWeight: '500',
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    color: PREMIUM_THEME.colors.neutral[800],
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md,
  },

  // Bottom spacing
  bottomSpacing: {
    height: 100,
  },
});