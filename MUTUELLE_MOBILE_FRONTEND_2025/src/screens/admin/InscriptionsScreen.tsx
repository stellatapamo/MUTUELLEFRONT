import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  FONT_SIZES,
} from "../../constants/config";
import {
  useAllMembers,
  useMemberFinance,
  useCreateFullMember,
  useAddInscriptionPayment,
} from "../../hooks/useMember";
import { useCurrentSession } from "../../hooks/useSession";
import { Member, MemberFinancialData } from "../../types/member.types";
import { useNavigation } from "@react-navigation/native";
import { useAppContext } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";
import { usePinContext } from "../../context/PinContext";
import { useGlobalRefresh } from "../../hooks/useGlobalRefresh";
import { handleApiError, handleApiErrorWithToast } from "../../utils/errorHandler";
import TransactionConfirmationModal, {
  TransactionDetails,
} from "../../components/TransactionConfirmationModal";
import { getError } from "../../utils/helpers";
import { getProgressColor } from "../../utils/colorUtils";
import { ScreenHeader, OperationResultModal } from "../../components/ui";

const { width } = Dimensions.get("window");

// 🎯 Composants de cartes financières
interface FinancialCardProps {
  title: string;
  icon: string;
  value: string;
  subtitle?: string;
  color: string;
  progress?: number;
  trend?: "up" | "down" | "stable";
}

const FinancialCard = ({
  title,
  icon,
  value,
  subtitle,
  color,
  progress,
  trend,
}: FinancialCardProps) => (
  <View style={[styles.financialCard, { borderLeftColor: color }]}>
    <View style={styles.cardHeader}>
      <View style={[styles.cardIcon, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={[styles.cardValue, { color }]}>{value}</Text>
        {subtitle && <Text style={styles.cardSubtitle}>{subtitle}</Text>}
      </View>
      {trend && (
        <Ionicons
          name={
            trend === "up"
              ? "trending-up"
              : trend === "down"
                ? "trending-down"
                : "remove"
          }
          size={16}
          color={
            trend === "up"
              ? COLORS.success
              : trend === "down"
                ? COLORS.error
                : COLORS.textSecondary
          }
        />
      )}
    </View>
    {progress !== undefined && (
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressBar,
              { width: `${progress}%`, backgroundColor: getProgressColor(progress) },
            ]}
          />
        </View>
        <Text style={styles.progressText}>{progress.toFixed(1)}%</Text>
      </View>
    )}
  </View>
);

// 🎯 Composant membre avec statut visuel
interface MemberCardProps {
  member: Member;
  onPress: () => void;
  onPayment: () => void;
  onDetail: () => void;
  appContext: any;
  sessionSolidarityAmount: number;
  isReadOnly?: boolean;
}

const MemberCard = ({
  member,
  onPress,
  onPayment,
  onDetail,
  appContext,
  sessionSolidarityAmount,
  isReadOnly = false,
}: MemberCardProps) => {
  // Calcul du statut basé sur les attributs de l'API (données backend directement)
  // ✅ On utilise uniquement les données fournies par le backend (/api/members/me)
  const globalRegistrationFee = appContext.config?.registrationFeeAmount || 0;
  const dejaVerse = Math.max(0, (member.registrationAmount || 150000) - (member.unpaidRegistrationAmount || 0));
  const montantTotal = globalRegistrationFee || member.registrationAmount || 0;
  const montantRestant = Math.max(0, montantTotal - dejaVerse);
  const montantPaye = Math.min(montantTotal, dejaVerse);
  const isComplete = montantRestant === 0;
  const progress = montantTotal > 0 ? (montantPaye / montantTotal) * 100 : 0;

  // Déterminer le statut basé sur isActive et unpaidRegistrationAmount
  const getStatus = () => {
    if (!member.isActive) return "SUSPENDU";
    if (
      montantRestant === 0 &&
      (member.solidarityAmount || 0) >= sessionSolidarityAmount
    )
      return "EN_REGLE";
    return "NON_EN_REGLE";
  };

  const status = getStatus();

  const getStatusColor = () => {
    switch (status) {
      case "EN_REGLE":
        return COLORS.success;
      case "NON_EN_REGLE":
        return COLORS.warning;
      case "SUSPENDU":
        return COLORS.error;
      default:
        return COLORS.textSecondary;
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "EN_REGLE":
        return "checkmark-circle";
      case "NON_EN_REGLE":
        return "warning";
      case "SUSPENDU":
        return "ban";
      default:
        return "help-circle";
    }
  };

  return (
    <TouchableOpacity
      style={styles.memberCard}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.memberCardContent}>
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {member.avatar ? (
            <Image
              source={{ uri: member.avatar }}
              style={[
                styles.avatar,
                isComplete && { borderWidth: 2, borderColor: COLORS.success },
              ]}
            />
          ) : (
            <View
              style={[
                styles.avatarFallback,
                {
                  backgroundColor:
                    (isComplete ? COLORS.success : getStatusColor()) + "20",
                },
              ]}
            >
              <Text
                style={[
                  styles.avatarText,
                  { color: isComplete ? COLORS.success : getStatusColor() },
                ]}
              >
                {member.firstname?.[0]}
                {member.lastname?.[0]}
              </Text>
            </View>
          )}
          {/* Indicateur de statut */}
          <View
            style={[
              styles.statusIndicator,
              {
                backgroundColor: isComplete ? COLORS.success : getStatusColor(),
              },
            ]}
          >
            <Ionicons
              name={
                isComplete ? "arrow-forward-circle" : (getStatusIcon() as any)
              }
              size={12}
              color="white"
            />
          </View>
        </View>

        {/* Informations principales */}
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>
            {member.firstname} {member.lastname}
          </Text>
          <Text style={styles.memberNumber}>ID: {member.id}</Text>
          <Text style={styles.memberEmail}>{member.email}</Text>

          {/* Barre de progression inscription */}
          <View style={styles.inscriptionProgress}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Inscription: </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "bold",
                  color: isComplete ? COLORS.success : COLORS.primary,
                }}
              >
                {(() => {
                  // Données directement depuis le backend
                  const globalRegistrationFee = appContext.config?.registrationFeeAmount || 0;
                  const dejaVerse = Math.max(0, (member.registrationAmount || 150000) - (member.unpaidRegistrationAmount || 0));
                  const total = globalRegistrationFee || member.registrationAmount || 0;
                  const paid = Math.min(total, dejaVerse);
                  return (
                    paid.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") +
                    " FCFA"
                  );
                })()}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${progress}%`,
                    backgroundColor: getProgressColor(progress),
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.memberActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onDetail}
            activeOpacity={0.7}
          >
            <Ionicons name="eye-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>

          {!isReadOnly && (
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.paymentButton,
                isComplete && styles.disabledButton,
              ]}
              onPress={onPayment}
              disabled={isComplete}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isComplete ? "checkmark-circle" : "card-outline"}
                size={18}
                color={isComplete ? COLORS.success : "white"}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// 🎯 Modal de détail membre Premium
// 🎯 Modal de détail membre Premium
const MemberDetailModal = ({
  visible,
  member,
  onClose,
  financialData,
  loading,
  appContext,
}: any) => {
  if (!member) return null;

  const account = appContext?.memberAccounts?.find(
    (acc: any) => Number(acc.memberId) === Number(member.id),
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XAF",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const progress = (() => {
    // Données directement depuis le backend
    const globalRegistrationFee = appContext.config?.registrationFeeAmount || 0;
    const dejaVerse = Math.max(0, (member.registrationAmount || 150000) - (member.unpaidRegistrationAmount || 0));
    const montantTotal = globalRegistrationFee || member.registrationAmount || 0;
    const montantRestant = Math.max(0, montantTotal - dejaVerse);
    const montantPaye = Math.min(montantTotal, dejaVerse);
    return montantTotal > 0 ? (montantPaye / montantTotal) * 100 : 0;
  })();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
    >
      <BlurView
        intensity={30}
        style={StyleSheet.absoluteFillObject}
        tint="dark"
      />
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <LinearGradient
            colors={[COLORS.primary, "#3A86FF"]}
            style={styles.modalHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.modalHeaderContent}>
              <View style={styles.avatarContainer}>
                {member.photo_url || member.avatar ? (
                  <Image
                    source={{ uri: member.photo_url || member.avatar }}
                    style={[
                      styles.avatar,
                      member.unpaidRegistrationAmount === 0 && {
                        borderWidth: 2,
                        borderColor: COLORS.success,
                      },
                    ]}
                  />
                ) : (
                  <View
                    style={[
                      styles.avatarFallback,
                      {
                        backgroundColor: getProgressColor(progress),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarText,
                        {
                          color: "white",
                        },
                      ]}
                    >
                      {member.firstname?.charAt(0)}
                      {member.lastname?.charAt(0)}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.modalTitle}>
                  {member.firstname} {member.lastname}
                </Text>
                <Text
                  style={[
                    styles.memberNumber,
                    { color: "rgba(255,255,255,0.8)" },
                  ]}
                >
                  ID: {member.id}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContainer}
          >
            {loading ? (
              <View style={[styles.loadingContainer, { height: 200 }]}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Calcul des données...</Text>
              </View>
            ) : (
              <>
                {/* État de l'inscription */}
                <View style={styles.formSection}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="ribbon" size={22} color={COLORS.primary} />
                    <Text style={styles.sectionTitle}>Statut Inscription</Text>
                  </View>

                  <View style={styles.selectorCard}>
                    <View style={styles.inscriptionProgress}>
                      <View style={styles.progressRow}>
                        <Text style={styles.progressLabel}>
                          Progression du versement
                        </Text>
                        <Text style={styles.progressPercent}>
                          {Math.round(progress)}
                          %
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${progress}%`,
                              backgroundColor: getProgressColor(progress),
                            },
                          ]}
                        />
                      </View>
                      {/* Montant total */}
                      <View
                        style={{
                          marginTop: 12,
                          paddingBottom: 8,
                          borderBottomWidth: 1,
                          borderBottomColor: "rgba(0,0,0,0.05)",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            color: COLORS.textSecondary,
                            textAlign: "center",
                          }}
                        >
                          Montant total inscription
                        </Text>
                        <Text
                          style={{
                            fontSize: 16,
                            color: getProgressColor(progress),
                            fontWeight: "bold",
                            textAlign: "center",
                            marginTop: 2,
                          }}
                        >
                          {formatCurrency(
                            member.registrationAmount ||
                            appContext.config?.registrationFeeAmount ||
                            0,
                          )}
                        </Text>
                      </View>
                      {/* Décomposition: Payé + Restant */}
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          marginTop: 12,
                        }}
                      >
                        <View>
                          <Text
                            style={{
                              fontSize: 11,
                              color: COLORS.textSecondary,
                            }}
                          >
                            Déjà versé
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              color: COLORS.success,
                              fontWeight: "bold",
                            }}
                          >
                            {formatCurrency(
                              Math.max(0, (member.registrationAmount || 150000) - (member.unpaidRegistrationAmount || 0))
                            )}
                          </Text>
                        </View>
                        <View style={{ alignItems: "center" }}>
                          <Ionicons
                            name="add"
                            size={16}
                            color={COLORS.textSecondary}
                          />
                        </View>
                        <View style={{ alignItems: "flex-end" }}>
                          <Text
                            style={{
                              fontSize: 11,
                              color: COLORS.textSecondary,
                            }}
                          >
                            Reste à payer
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              color: COLORS.error,
                              fontWeight: "bold",
                            }}
                          >
                            {formatCurrency(
                              Math.max(0, 
                                (appContext.config?.registrationFeeAmount || member.registrationAmount || 0) - 
                                Math.max(0, (member.registrationAmount || 150000) - (member.unpaidRegistrationAmount || 0))
                              )
                            )}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Coordonnées */}
                <View style={styles.formSection}>
                  <View style={styles.sectionHeader}>
                    <Ionicons
                      name="information-circle"
                      size={22}
                      color={COLORS.primary}
                    />
                    <Text style={styles.sectionTitle}>Coordonnées</Text>
                  </View>

                  <View style={{ gap: 10 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: COLORS.surface,
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "rgba(0,0,0,0.05)",
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: COLORS.primary + "10",
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: 12,
                        }}
                      >
                        <Ionicons
                          name="mail"
                          size={20}
                          color={COLORS.primary}
                        />
                      </View>
                      <View>
                        <Text
                          style={{ fontSize: 11, color: COLORS.textSecondary }}
                        >
                          Email
                        </Text>
                        <Text
                          style={{
                            fontSize: 14,
                            color: COLORS.text,
                            fontWeight: "600",
                          }}
                        >
                          {member.email || "N/A"}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: COLORS.surface,
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "rgba(0,0,0,0.05)",
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: COLORS.primary + "10",
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: 12,
                        }}
                      >
                        <Ionicons
                          name="call"
                          size={20}
                          color={COLORS.primary}
                        />
                      </View>
                      <View>
                        <Text
                          style={{ fontSize: 11, color: COLORS.textSecondary }}
                        >
                          Téléphone
                        </Text>
                        <Text
                          style={{
                            fontSize: 14,
                            color: COLORS.text,
                            fontWeight: "600",
                          }}
                        >
                          {member.telephone || member.phone || "N/A"}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Résumé Financier Hook */}
                <View style={styles.formSection}>
                  <View style={styles.sectionHeader}>
                    <Ionicons
                      name="analytics"
                      size={22}
                      color={COLORS.primary}
                    />
                    <Text style={styles.sectionTitle}>
                      Situation Financière Global
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: COLORS.success + "10",
                        padding: 16,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: COLORS.success + "30",
                        overflow: "hidden",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: COLORS.success,
                          fontWeight: "600",
                          marginBottom: 4,
                        }}
                      >
                        ÉPARGNE
                      </Text>
                      <Text
                        style={{
                          fontSize: 16,
                          color: COLORS.text,
                          fontWeight: "bold",
                        }}
                      >
                        {formatCurrency(
                          financialData?.epargne?.epargne_totale ??
                          financialData?.savingAmount ??
                          member.savingAmount ??
                          account?.savingAmount ??
                          0,
                        )}
                      </Text>
                    </View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: COLORS.error + "10",
                        padding: 16,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: COLORS.error + "30",
                        overflow: "hidden",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          color: COLORS.error,
                          fontWeight: "600",
                          marginBottom: 4,
                        }}
                      >
                        DETTES
                      </Text>
                      <Text
                        style={{
                          fontSize: 16,
                          color: COLORS.text,
                          fontWeight: "bold",
                        }}
                      >
                        {formatCurrency(
                          financialData?.emprunt
                            ?.montant_restant_a_rembourser ??
                          financialData?.borrowAmount ??
                          member.borrowAmount ??
                          0,
                        )}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.submitButton, { marginTop: 20 }]}
              onPress={onClose}
            >
              <LinearGradient
                colors={[COLORS.primary, "#3A86FF"]}
                style={styles.submitButtonGradient}
              >
                <Text style={styles.submitButtonText}>Fermer l'aperçu</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// 🎯 Modal d'ajout de membre avec sélecteur photo
interface AddMemberModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading: boolean;
}

const AddMemberModal = ({
  visible,
  onClose,
  onSubmit,
  loading,
}: AddMemberModalProps) => {
  const [form, setForm] = useState({
    email: "",
    firstname: "",
    lastname: "",
    phone: "",
    password: "", // ✅ Ajout du mot de passe
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] =
    useState<TransactionDetails | null>(null);

  const pickImage = async () => {
    // ... existing pickImage logic ...
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission requise",
        "Nous avons besoin de votre permission pour accéder aux photos.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled) {
      const selectedAsset = result.assets ? result.assets[0] : (result as any);
      const uri = selectedAsset.uri;
      if (uri) setPhoto(uri);
    }
  };

  const isEmailValid = (saisie: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(saisie);
  };

  const handlePreSubmit = () => {
    if (
      !form.email ||
      !form.firstname ||
      !form.lastname ||
      !form.phone ||
      !form.password
    ) {
      Alert.alert("Erreur", "Tous les champs marqués * sont obligatoires.");
      return;
    }
    if (form.password.length < 6) {
      Alert.alert(
        "Erreur",
        "Le mots de passe doit avoir au moins 6 caractères",
      );
      return;
    }

    if (!isEmailValid(form.email)) {
      Alert.alert("Erreur", "Veuillez entrer une adresse email valide");
      return;
    }
    if (form.phone.length !== 9) {
      Alert.alert("Erreur", "Veuillez entrer un numéro de téléphone valide");
      return;
    }

    setConfirmationData({
      type: "INSCRIPTION",
      amount: 0, // 0 pour indiquer qu'il n'y a pas de transaction financière directe ici
      memberName: `${form.firstname} ${form.lastname}`,
      date: new Date(),
      details: [
        { label: "Action", value: "Création de nouveau membre" },
        { label: "Téléphone", value: form.phone },
        { label: "Email", value: form.email },
      ],
    });
    setShowConfirmation(true);
  };

  const handleConfirm = () => {
    setShowConfirmation(false);
    onSubmit({
      firstname: form.firstname,
      lastname: form.lastname,
      phone: form.phone,
      email: form.email,
      password: form.password,
      photo_profil: photo,
    });
  };

  const resetForm = () => {
    setForm({
      email: "",
      firstname: "",
      lastname: "",
      phone: "",
      password: "",
    });
    setPhoto(null);
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
      >
        <BlurView
          intensity={30}
          style={StyleSheet.absoluteFillObject}
          tint="dark"
          pointerEvents="none"
        />
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Header */}
            <LinearGradient
              colors={[COLORS.success, "#57CC99"]}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="person-add" size={24} color="white" />
                <Text style={styles.modalTitle}>Nouveau membre</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  resetForm();
                }}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            {/* Formulaire */}
            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContainer}
              keyboardShouldPersistTaps="handled"

            >
              {/* Sélecteur de photo premium 
            <View style={styles.photoSection}>
              <TouchableOpacity
                style={[styles.photoWrapper, photo && styles.photoWrapperActive]}
                onPress={pickImage}
              >
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.selectedPhoto} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera" size={40} color={COLORS.textLight} />
                    <Text style={styles.photoPlaceholderText}>Ajouter une photo</Text>
                  </View>
                )}
                <View style={styles.photoBadge}>
                  <Ionicons name="add" size={20} color="white" />
                </View>
              </TouchableOpacity>
            </View>*/}

              {/* Informations de compte */}
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="key" size={20} color={COLORS.success} />
                  <Text style={styles.sectionTitle}>Compte</Text>
                </View>

                {/* <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Code PIN (4 chiffres) <Text style={styles.required}>*</Text></Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="keypad" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={form.pin}
                    onChangeText={(text) => setForm({ ...form, pin: text })}
                    placeholder="Ex: 1234"
                    keyboardType="numeric"
                    maxLength={4}
                    editable={!loading}
                  />
                </View>
              </View> */}

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Mot de passe (6 caractères){" "}
                    <Text style={styles.required}>*</Text>
                  </Text>
                  <View style={styles.passwordInputContainer}>
                    <Ionicons
                      name="lock-closed"
                      size={20}
                      color={COLORS.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      value={form.password}
                      onChangeText={(text) =>
                        setForm({ ...form, password: text })
                      }
                      placeholder="Mot de passe"
                      secureTextEntry={!showPassword}
                      editable={!loading}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.passwordToggleIcon}
                    >
                      <Ionicons
                        name={showPassword ? "eye" : "eye-off"}
                        size={20}
                        color={"#57CC99"}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Informations personnelles */}
              <View style={styles.formSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="person" size={20} color={COLORS.success} />
                  <Text style={styles.sectionTitle}>Identité</Text>
                </View>

                <View style={{ flexDirection: "row", gap: SPACING.md }}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>
                      Prénoms <Text style={styles.required}>*</Text>
                    </Text>
                    <View style={styles.inputWrapper}>
                      <TextInput
                        style={styles.textInput}
                        value={form.firstname}
                        onChangeText={(text) =>
                          setForm({ ...form, firstname: text })
                        }
                        placeholder="Prénom"
                        editable={!loading}
                      />
                    </View>
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>
                      Noms <Text style={styles.required}>*</Text>
                    </Text>
                    <View style={styles.inputWrapper}>
                      <TextInput
                        style={styles.textInput}
                        value={form.lastname}
                        onChangeText={(text) =>
                          setForm({ ...form, lastname: text })
                        }
                        placeholder="Nom"
                        editable={!loading}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Email <Text style={styles.required}>*</Text>
                  </Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="mail"
                      size={20}
                      color={COLORS.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      value={form.email}
                      onChangeText={(text) => setForm({ ...form, email: text })}
                      placeholder="exemple@email.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      editable={!loading}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Téléphone <Text style={styles.required}>*</Text>
                  </Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="call"
                      size={20}
                      color={COLORS.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      value={form.phone}
                      onChangeText={(text) => setForm({ ...form, phone: text })}
                      placeholder="+237 6XX XXX XXX"
                      keyboardType="phone-pad"
                      editable={!loading}
                    />
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  loading && styles.submitButtonDisabled,
                ]}
                onPress={handlePreSubmit}
                disabled={loading}
              >
                <LinearGradient
                  colors={
                    loading
                      ? [COLORS.textLight, COLORS.textLight]
                      : [COLORS.success, "#57CC99"]
                  }
                  style={styles.submitButtonGradient}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={22} color="white" />
                      <Text style={styles.submitButtonText}>
                        Valider l'inscription
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  onClose();
                  resetForm();
                }}
                disabled={loading}
              >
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
        onConfirm={handleConfirm}
        onCancel={() => setShowConfirmation(false)}
        loading={loading}
      />
    </>
  );
};

// 🎯 Composant principal
export default function InscriptionsScreen() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "complete" | "incomplete"
  >("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [confirmationData, setConfirmationData] =
    useState<TransactionDetails | null>(null);
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });
  const navigation = useNavigation();
  const { lockCount } = usePinContext();
  const { refreshing, handleRefresh } = useGlobalRefresh();

  // 🆕 Contexte pour récupérer le montant d'inscription
  const appContext = useAppContext();
  const { user } = useAuthContext();
  const adminProfile = appContext?.adminProfile;
  const adminRole = adminProfile?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  // Président ET Trésorier : accès lecture seule, aucun paiement
  const isReadOnly = adminRole === 'PRESIDENT' || adminRole === 'TRESORIER';

  // API hooks
  const { data: members, isLoading, refetch } = useAllMembers();
  const { data: session } = useCurrentSession();
  const createMember = useCreateFullMember();
  const addPayment = useAddInscriptionPayment();

  // Détail membre - avec refetch explicite
  const {
    data: memberFinanceRaw,
    isLoading: loadingDetail,
    refetch: refetchFinance,
  } = useMemberFinance(selectedMember?.id?.toString() || "");

  // Extraire les données financières avec la même logique que MemberDashboardScreen
  const memberFinance = useMemo(() => {
    if (!memberFinanceRaw) {
      console.log("🔍 InscriptionsScreen - memberFinanceRaw est null");
      return null;
    }

    // La réponse peut être dans data.data ou directement dans data
    const data = memberFinanceRaw.data || memberFinanceRaw;

    // Si on a directement inscription/epargne (structure plate), c'est ce qu'on veut


    // Sinon retourner les données brutes
    return data;
  }, [memberFinanceRaw]);

  // Liste membres (déjà un tableau grâce à useAllMembers)
  const membersList: Member[] = members || [];

  // Filtrage et stats
  const filteredMembers = useMemo(() => {
    return membersList
      .filter((member) => {
        const searchStr =
          `${member.firstname} ${member.lastname} ${member.email} ${member.id}`.toLowerCase();
        return searchStr.includes(search.toLowerCase());
      })
      .sort((a, b) => {
        const nameA = `${a.firstname} ${a.lastname}`.toLowerCase();
        const nameB = `${b.firstname} ${b.lastname}`.toLowerCase();
        return nameA.localeCompare(nameB);
      });
  }, [membersList, search]);

  const stats = useMemo(() => {
    const globalFee = appContext.config?.registrationFeeAmount || 0;
    
    let enRegleCount = 0;
    let enCoursCount = 0;
    let inscriptionsCompletesCount = 0;
    let totalInscriptionsPaid = 0;

    membersList.forEach((m) => {
      const total = globalFee || m.registrationAmount || 0;
      const dejaVerse = Math.max(0, (m.registrationAmount || 150000) - (m.unpaidRegistrationAmount || 0));
      const unpaid = Math.max(0, total - dejaVerse);
      const paid = Math.min(total, dejaVerse);

      if (unpaid === 0) {
        inscriptionsCompletesCount++;
        if (m.isActive) {
          enRegleCount++;
        }
      } else {
        if (m.isActive && paid > 0) {
          enCoursCount++;
        }
      }
      totalInscriptionsPaid += paid;
    });

    return {
      total: membersList.length,
      enRegle: enRegleCount,
      enCours: enCoursCount,
      inscriptionsCompletes: inscriptionsCompletesCount,
      totalInscriptions: totalInscriptionsPaid,
    };
  }, [membersList, appContext.config]);

  // Fermer les modals si l'application se verrouille
  React.useEffect(() => {
    setShowAddModal(false);
    setShowPaymentModal(false);
    setShowDetailModal(false);
    setSelectedMember(null);
  }, [lockCount]);

  // Handlers
  const handleAddMember = (data: any) => {
    createMember.mutate(data, {
      onSuccess: (response: any) => {
        setShowAddModal(false);
        refetch();
        const memberName = data.firstname && data.lastname ? `${data.firstname} ${data.lastname}` : 'Le membre';
        setResultModal({
          visible: true,
          type: 'success',
          title: 'Membre inscrit !',
          message: `${memberName} a été ajouté avec succès.`,
        });
      },
      onError: (error: any) => {
        setResultModal({
          visible: true,
          type: 'error',
          title: 'Inscription impossible',
          message: error?.userFriendlyMessage || "Impossible d'ajouter le membre.",
        });
      },
    });
  };

  const handleAddPayment = () => {
    if (
      !paymentAmount ||
      isNaN(Number(paymentAmount)) ||
      Number(paymentAmount) <= 0
    ) {
      Alert.alert("Erreur", "Montant invalide.");
      return;
    }
    if (!selectedMember) return;

    const globalFee = appContext.config?.registrationFeeAmount || 0;
    const registrationTotal = globalFee || selectedMember.registrationAmount || 0;
    const dejaVerse = Math.max(0, (selectedMember.registrationAmount || 150000) - (selectedMember.unpaidRegistrationAmount || 0));
    const restant = Math.max(0, registrationTotal - dejaVerse);
    const amount = Number(paymentAmount);
    const nouveauReste = Math.max(0, restant - amount);

    setConfirmationData({
      type: "INSCRIPTION",
      amount: amount,
      memberName: `${selectedMember.firstname} ${selectedMember.lastname}`,
      memberId: selectedMember.id?.toString(), // Fix type error
      sessionName: session?.name || session?.nom,
      date: new Date(),
      warning:
        amount > restant
          ? `Le versement (${amount.toLocaleString()} FCFA) est supérieur au reste à payer.`
          : undefined,
      details: [
        { label: "Type transaction", value: "Versement Inscription" },
        {
          label: "Montant versé",
          value: `${amount.toLocaleString()} FCFA`,
          isImportant: true,
        },
        {
          label: "Reste à payer",
          value: `${nouveauReste.toLocaleString()} FCFA`,
        },
        { label: "Note", value: paymentNotes || "Aucune" },
      ],
    });

    setShowConfirmationModal(true);
  };

  const submitPayment = async () => {
    if (!selectedMember) return;
    const amount = Number(paymentAmount);
    const memberName = `${selectedMember.firstname} ${selectedMember.lastname}`;
    try {
      await addPayment.mutateAsync({
        memberId: selectedMember.id,
        sessionId: Number(session?.id || 0),
        amount,
      });

      await Promise.all([
        refetch(),
        appContext.refreshFinancialData(),
      ]);

      if (selectedMember?.id) {
        await refetchFinance();
      }

      setShowPaymentModal(false);
      setShowConfirmationModal(false);
      setPaymentAmount("");
      setPaymentNotes("");

      setResultModal({
        visible: true,
        type: 'success',
        title: 'Paiement enregistré !',
        message: `Le versement d'inscription de ${amount.toLocaleString('fr-FR')} FCFA a été validé pour ${memberName}.`,
      });
    } catch (error: any) {
      setShowConfirmationModal(false);
      setResultModal({
        visible: true,
        type: 'error',
        title: 'Paiement impossible',
        message: error?.userFriendlyMessage || "Impossible d'enregistrer ce paiement.",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XAF",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <View style={styles.container}>
      {/* ... Content ... */}

      {/* Existing Header, Stats, List code is fine above */}
      <ScreenHeader
        title="Gestion des Inscriptions"
        subtitle="Membres et paiements d'inscription"
        colors={[COLORS.primary, "#3A86FF"]}
      >
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Membres</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.enRegle}</Text>
            <Text style={styles.statLabel}>Complète</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.enCours}</Text>
            <Text style={styles.statLabel}>En Cours</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {stats.totalInscriptions >= 1000000
                ? `${(stats.totalInscriptions / 1000000).toFixed(1)}M`
                : stats.totalInscriptions >= 1000
                  ? `${Math.round(stats.totalInscriptions / 1000)}K`
                  : stats.totalInscriptions}
            </Text>
            <Text style={styles.statLabel}>Total (CFA)</Text>
          </View>
        </View>
      </ScreenHeader>

      {isReadOnly && (
        <View style={styles.readOnlyBanner}>
          <Ionicons name="eye" size={16} color="#E63946" />
          <Text style={styles.readOnlyBannerText}>Mode Consultation (Lecture seule)</Text>
        </View>
      )}

      {/* Barre de recherche et bouton d'ajout */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher un membre..."
            placeholderTextColor={COLORS.textSecondary} // Darker for better visibility
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        {!isReadOnly && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddModal(true)}
          >
            <LinearGradient
              colors={[COLORS.success, "#57CC99"]}
              style={styles.addButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="add" size={24} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      {/* Liste des membres */}
      <ScrollView
        style={styles.membersList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Chargement des membres...</Text>
          </View>
        ) : filteredMembers.length > 0 ? (
          filteredMembers.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              onPress={() => {
                setSelectedMember(member);
                setShowDetailModal(true);
              }}
              onPayment={() => {
                setSelectedMember(member);
                setShowPaymentModal(true);
              }}
              onDetail={() => {
                setSelectedMember(member);
                setShowDetailModal(true);
              }}
              appContext={appContext}
              sessionSolidarityAmount={session?.solidarityAmount || 0}
              isReadOnly={isReadOnly}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="people-outline"
              size={64}
              color={COLORS.textLight}
            />
            <Text style={styles.emptyTitle}>Aucun membre trouvé</Text>
            <Text style={styles.emptyText}>
              {search
                ? "Aucun résultat pour votre recherche"
                : "Commencez par ajouter des membres"}
            </Text>
            {!search && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => setShowAddModal(true)}
              >
                <Text style={styles.emptyButtonText}>Ajouter un membre</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Modals */}
      <AddMemberModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddMember}
        loading={createMember.isPending}
      />

      <MemberDetailModal
        visible={showDetailModal}
        member={selectedMember}
        onClose={() => setShowDetailModal(false)}
        loading={loadingDetail}
        financialData={memberFinance}
        appContext={appContext}
      />

      {/* Modal de paiement Premium */}
      <Modal
        visible={showPaymentModal}
        transparent
        animationType="slide"
        statusBarTranslucent
      >
        <BlurView
          intensity={30}
          style={StyleSheet.absoluteFillObject}
          tint="dark"
          pointerEvents="none"
        />
        <View style={styles.modalOverlay}>
          <View style={styles.paymentModalContainer}>
            {/* Header */}
            <LinearGradient
              colors={[COLORS.warning, "#FBD38D"]}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="card" size={24} color="white" />
                <Text style={styles.modalTitle}>Versement Inscription</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowPaymentModal(false);
                  setSelectedMember(null);
                  setPaymentAmount("");
                  setPaymentNotes("");
                }}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContainer}
              keyboardShouldPersistTaps="handled"
            >
              {selectedMember && (() => {
                // Montant total inscription (depuis backend)
                const globalFee = appContext.config?.registrationFeeAmount || 0;
                const registrationTotal = globalFee || selectedMember.registrationAmount || 0;
                // Montant déjà versé = total - reste à payer (unpaidRegistrationAmount)
                const dejaVerse = Math.max(0, (selectedMember.registrationAmount || 150000) - (selectedMember.unpaidRegistrationAmount || 0));
                // Reste à payer = unpaidRegistrationAmount
                const resteAPayer = Math.max(0, registrationTotal - dejaVerse);
                const progressPct = registrationTotal > 0 ? (dejaVerse / registrationTotal) * 100 : 0;

                return (
                  <>
                    {/* Bénéficiaire */}
                    <View style={styles.formSection}>
                      <View style={styles.sectionHeader}>
                        <Ionicons name="person" size={20} color={COLORS.warning} />
                        <Text style={styles.sectionTitle}>Bénéficiaire</Text>
                      </View>
                      <View style={[styles.selectorCard, {
                        borderColor: COLORS.warning,
                        backgroundColor: `${COLORS.warning}05`,
                        flexDirection: "row",
                        padding: 16,
                        borderRadius: 12,
                        borderWidth: 1,
                        alignItems: "center",
                      }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: "bold", color: COLORS.text }}>
                            {selectedMember.firstname} {selectedMember.lastname}
                          </Text>
                          <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                            ID: {selectedMember.id} • Restant: {formatCurrency(resteAPayer)}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Formulaire de saisie */}
                    <View style={styles.formSection}>
                      <View style={styles.sectionHeader}>
                        <Ionicons name="cash" size={20} color={COLORS.warning} />
                        <Text style={styles.sectionTitle}>Saisie du versement</Text>
                      </View>

                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>
                          Montant à verser (FCFA) <Text style={styles.required}>*</Text>
                        </Text>
                        <View style={styles.inputWrapper}>
                          <Ionicons name="wallet" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                          <TextInput
                            style={styles.textInput}
                            value={paymentAmount}
                            onChangeText={setPaymentAmount}
                            placeholder={`Max: ${resteAPayer.toLocaleString()} FCFA`}
                            keyboardType="numeric"
                            editable={!addPayment.isPending}
                          />
                        </View>
                      </View>

                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Notes administratives (optionnel)</Text>
                        <View style={[styles.inputWrapper, { height: 90, alignItems: "flex-start", paddingTop: 12 }]}>
                          <TextInput
                            style={[styles.textInput, { height: "100%" }]}
                            value={paymentNotes}
                            onChangeText={setPaymentNotes}
                            placeholder="Précisions sur le mode de paiement, etc."
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            editable={!addPayment.isPending}
                          />
                        </View>
                      </View>
                    </View>
                  </>
                );
              })()}

              <TouchableOpacity
                style={[styles.submitButton, (addPayment.isPending || !paymentAmount) && styles.submitButtonDisabled]}
                onPress={handleAddPayment}
                disabled={addPayment.isPending || !paymentAmount}
              >
                <LinearGradient
                  colors={addPayment.isPending ? [COLORS.textLight, COLORS.textLight] : [COLORS.warning, "#FBD38D"]}
                  style={styles.submitButtonGradient}
                >
                  {addPayment.isPending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done" size={22} color="white" />
                      <Text style={styles.submitButtonText}>Confirmer le Versement</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setShowPaymentModal(false);
                  setSelectedMember(null);
                  setPaymentAmount("");
                  setPaymentNotes("");
                }}
                disabled={addPayment.isPending}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>

              <View style={{ height: SPACING.xxl }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <TransactionConfirmationModal
        visible={showConfirmationModal}
        data={confirmationData}
        onConfirm={submitPayment}
        onCancel={() => setShowConfirmationModal(false)}
        loading={addPayment.isPending}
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

  // Header avec stats
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "bold",
    color: "white",
    marginBottom: SPACING.xs,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: "rgba(255,255,255,0.8)",
    marginBottom: SPACING.lg,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.lg,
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
  headerTextContainer: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: "white",
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: "rgba(255,255,255,0.8)",
    marginTop: SPACING.xs,
  },

  // Recherche
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    paddingVertical: SPACING.md,
    height: 48,
  },
  addButton: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
    marginBottom: 12,
  },
  addButtonGradient: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  // Liste des membres
  membersList: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  memberCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  memberCardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
  },

  // Avatar
  avatarContainer: {
    position: "relative",
    marginRight: SPACING.md,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarFallback: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
  },
  statusIndicator: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.background,
  },

  // Info membre
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: FONT_SIZES.md,
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  memberNumber: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: "500",
    marginBottom: SPACING.xs,
  },
  memberEmail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },

  // Progression inscription
  inscriptionProgress: {
    marginTop: SPACING.xs,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  progressLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: "500",
  },
  progressPercent: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  progressTrack: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 2,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "bold",
    color: COLORS.textSecondary,
    minWidth: 40,
  },

  // Actions membre
  memberActions: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  disabledButton: {
    backgroundColor: COLORS.success + "20",
    borderColor: COLORS.success,
  },

  // États
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxl,
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: SPACING.lg,
  },
  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  emptyButtonText: {
    color: "white",
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
  },

  // Premium Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xxl,
    borderTopRightRadius: BORDER_RADIUS.xxl,
    height: "92%",
    width: "100%",
    overflow: "hidden",
  },
  // Modal de paiement responsive (iPhone safe)
  paymentModalContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xxl,
    borderTopRightRadius: BORDER_RADIUS.xxl,
    height: "82%",
    width: "100%",
    overflow: "hidden",
  },
  modalHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "700",
    color: "white",
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -30,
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
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.text,
    marginLeft: SPACING.xs,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    height: 56,
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: SPACING.md,
    height: 56,
  },
  passwordToggleIcon: {
    padding: SPACING.sm,
    marginRight: SPACING.xs,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  textInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: "500",
  },
  required: {
    color: COLORS.error,
  },
  submitButton: {
    borderRadius: BORDER_RADIUS.lg,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginTop: SPACING.md,
  },
  submitButtonGradient: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  submitButtonText: {
    color: "white",
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    marginLeft: SPACING.xs,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  cancelButton: {
    backgroundColor: "#f3f3f3",
    borderRadius: BORDER_RADIUS.lg,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.sm,
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
  },
  helperText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
    fontStyle: "italic",
  },

  // Photo Selector Premium
  photoSection: {
    alignItems: "center",
    marginBottom: SPACING.xl,
  },
  photoWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    borderColor: COLORS.primary,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoWrapperActive: {
    borderStyle: "solid",
  },
  selectedPhoto: {
    width: "100%",
    height: "100%",
  },
  photoPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  photoPlaceholderText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  photoBadge: {
    position: "absolute",
    bottom: 5,
    right: 5,
    backgroundColor: COLORS.primary,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.background,
  },

  // Financial Card & Generic Card Styles
  financialCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: "600",
    marginBottom: 2,
  },
  cardValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
    color: COLORS.text,
  },
  cardSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Modal de détail v2
  detailModalContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xxl,
    borderTopRightRadius: BORDER_RADIUS.xxl,
    height: "92%",
    width: "100%",
    overflow: "hidden",
  },
  selectorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  selectorInfo: {
    flex: 1,
  },
  selectorTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: "bold",
    color: COLORS.text,
  },
  selectorSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },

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

  // Error state
  errorContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
  },
  errorText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.error,
    textAlign: "center",
    marginTop: SPACING.md,
  },
});
