import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  FONT_SIZES,
} from "../../constants/config";
import { useAuthContext } from "../../context/AuthContext";
import {
  useMutuelleConfig,
  useUpdateMutuelleConfigCurrent,
} from "../../hooks/useConfig";
import { useNavigation } from "@react-navigation/native";
import { useAppContext } from "../../context/AppContext";
import { Ionicons } from "@expo/vector-icons";
import { OperationResultModal } from "../../components/ui";
import {
  useUpdateMemberBasicInfo,
  useUpdateMemberPassword,
  useUpdateMemberEmail,
  useUpdateMemberPin,
} from "../../hooks/useMember";
import { getErrorMessage } from "../../utils/api-error";
import api from "../../api/axiosInstance";
import { API_ENDPOINTS } from "../../constants/api";

const { height } = Dimensions.get("window");

export default function SettingsScreen() {
  const { user, logout } = useAuthContext();
  const appContext = useAppContext();
  const { adminProfile } = appContext;
  const adminRole = (adminProfile as any)?.role || user?.role || (user?.is_administrateur ? 'ADMINISTRATEUR' : 'MEMBRE');
  const isReadOnly = adminRole === 'PRESIDENT';
  const displayRoleText = adminRole === 'PRESIDENT' ? "Président" : adminRole === 'TRESORIER' ? "Trésorier" : adminRole === 'SUPER_ADMIN' ? "Super Admin" : "Administrateur";
  const { data: config, isLoading: configLoading, refetch: refetchConfig } = useMutuelleConfig();



  // ── UI State ───────────────────────────────────────────────────────────────
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const showResult = (type: 'success' | 'error', title: string, message: string) => {
    setResultModal({ visible: true, type, title, message });
  };



  // ── Config Edit ────────────────────────────────────────────────────────────
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [registrationFee, setRegistrationFee] = useState(config?.registrationFeeAmount?.toString() || "0");
  const [interestRate, setInterestRate] = useState(config?.loanInterestRatePercent?.toString() || "0");
  const [solidarityFeeAmount, setSolidarityFeeAmount] = useState(config?.solidarityFeeAmount?.toString() || "0");
  const [agapeAmount, setAgapeAmount] = useState(config?.agapeAmountPerMember?.toString() || "0");
  const [penaltyAmount, setPenaltyAmount] = useState(config?.loanPenaltyFixedAmount?.toString() || "0");
  const [penaltyThreshold, setPenaltyThreshold] = useState(config?.loanPenaltySessionThreshold?.toString() || "0");
  const updateConfigCurrentMutation = useUpdateMutuelleConfigCurrent();

  React.useEffect(() => {
    if (config && !isEditingConfig) {
      setRegistrationFee(config.registrationFeeAmount?.toString() || "0");
      setInterestRate(config.loanInterestRatePercent?.toString() || "0");
      setSolidarityFeeAmount(config.solidarityFeeAmount?.toString() || "0");
      setAgapeAmount(config.agapeAmountPerMember?.toString() || "0");
      setPenaltyAmount(config.loanPenaltyFixedAmount?.toString() || "0");
      setPenaltyThreshold(config.loanPenaltySessionThreshold?.toString() || "0");
    }
  }, [config, isEditingConfig]);

  const handleToggleEditConfig = () => {
    if (isEditingConfig) {
      setRegistrationFee(config?.registrationFeeAmount?.toString() || "0");
      setInterestRate(config?.loanInterestRatePercent?.toString() || "0");
      setSolidarityFeeAmount(config?.solidarityFeeAmount?.toString() || "0");
      setAgapeAmount(config?.agapeAmountPerMember?.toString() || "0");
      setPenaltyAmount(config?.loanPenaltyFixedAmount?.toString() || "0");
      setPenaltyThreshold(config?.loanPenaltySessionThreshold?.toString() || "0");
    }
    setIsEditingConfig(!isEditingConfig);
  };

  const handleSaveConfig = async () => {
    try {
      await updateConfigCurrentMutation.mutateAsync({
        registrationFeeAmount: parseFloat(registrationFee),
        loanInterestRatePercent: parseFloat(interestRate),
        solidarityFeeAmount: parseFloat(solidarityFeeAmount),
        agapeAmountPerMember: parseFloat(agapeAmount),
        loanPenaltyFixedAmount: parseFloat(penaltyAmount),
        loanPenaltySessionThreshold: parseInt(penaltyThreshold),
      });
      setIsEditingConfig(false);
      showResult("success", "Succès", "Configuration mise à jour !");
    } catch (error: any) {
      showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de mettre à jour la configuration.");
    }
  };

  // ── Account Update ─────────────────────────────────────────────────────────
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [accountUpdateType, setAccountUpdateType] = useState<"INFO" | "EMAIL" | "PASSWORD" | "PIN" | null>(null);
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [phone, setPhone] = useState(user?.telephone || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const updateInfoMutation = useUpdateMemberBasicInfo();
  const updatePasswordMutation = useUpdateMemberPassword();
  const updateEmailMutation = useUpdateMemberEmail();
  const updatePinMutation = useUpdateMemberPin();

  React.useEffect(() => {
    const profile = (adminProfile || user) as any;
    if (profile) {
      setFirstName(profile.firstname || profile.first_name || "");
      setLastName(profile.lastname || profile.last_name || "");
      setPhone(profile.phone || profile.telephone || "");
    }
  }, [user, adminProfile]);

  const navigation = useNavigation<any>();

  const handleLogout = async () => {
    Alert.alert("Déconnexion", "Êtes-vous sûr de vouloir vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Se déconnecter",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
            navigation.navigate("Login");
          } catch (error: any) {
            showResult("error", "Erreur", error?.userFriendlyMessage || "Impossible de se déconnecter");
          }
        },
      },
    ]);
  };

  if (configLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des paramètres...</Text>
      </View>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#4361EE" />
      <View style={styles.dashboardHeader}>
        <LinearGradient
          colors={["#4361EE", "#3A86FF"]}
          style={styles.headerGradientBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="settings-outline" size={28} color="#FFF" />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Paramètres</Text>
              <Text style={styles.headerSubtitle}>Administration de la mutuelle</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profil ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profil</Text>
          <View style={styles.profileCard}>
            <View style={styles.profileInfo}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {adminProfile?.firstname?.[0] || user?.first_name?.[0] || "A"}
                  {adminProfile?.lastname?.[0] || user?.last_name?.[0] || "D"}
                </Text>
              </View>
              <View style={styles.profileDetails}>
                <Text style={styles.profileName}>
                  {adminProfile
                    ? `${adminProfile.firstname} ${adminProfile.lastname}`
                    : user?.nom_complet || "Administrateur"}
                </Text>
                <Text style={styles.profileEmail}>{appContext.email || user?.email}</Text>
                <Text style={styles.profileRole}>{displayRoleText}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                setAccountUpdateType("INFO");
                setAccountModalVisible(true);
              }}
            >
              <Ionicons
                name="pencil-outline"
                size={20}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Configuration Mutuelle ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Paramètres Mutuelle</Text>
            {!isReadOnly && (
              <TouchableOpacity
                style={[styles.editConfigButton, isEditingConfig && styles.cancelConfigButton]}
                onPress={handleToggleEditConfig}
              >
                <Ionicons
                  name={isEditingConfig ? "close" : "create-outline"}
                  size={18}
                  color={isEditingConfig ? COLORS.error : COLORS.primary}
                />
                <Text style={[styles.editConfigButtonText, isEditingConfig && { color: COLORS.error }]}>
                  {isEditingConfig ? "Annuler" : "Modifier"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.configFormCard}>
            {[
              { icon: "card-outline", label: "Montant d'inscription", value: registrationFee, setter: setRegistrationFee, display: `${(config?.registrationFeeAmount || 0).toLocaleString()} FCFA`, unit: "FCFA" },
              { icon: "trending-up-outline", label: "Taux d'intérêt", value: interestRate, setter: setInterestRate, display: `${config?.loanInterestRatePercent || 0}%`, unit: "%" },
              { icon: "shield-checkmark-outline", label: "Montant Solidarité", value: solidarityFeeAmount, setter: setSolidarityFeeAmount, display: `${(config?.solidarityFeeAmount || 0).toLocaleString()} FCFA`, unit: "FCFA" },
              { icon: "alert-circle-outline", label: "Pénalité Fixe", value: penaltyAmount, setter: setPenaltyAmount, display: `${(config?.loanPenaltyFixedAmount || 0).toLocaleString()} FCFA`, unit: "FCFA" },
              { icon: "timer-outline", label: "Seuil Pénalité (sessions)", value: penaltyThreshold, setter: setPenaltyThreshold, display: `${config?.loanPenaltySessionThreshold || 0} sessions`, unit: "session" },
            ].map((field, i, arr) => (
              <React.Fragment key={field.label}>
                <View style={styles.formRow}>
                  <View style={styles.formIconContainer}>
                    <Ionicons name={field.icon as any} size={22} color={COLORS.primary} />
                  </View>
                  <View style={styles.formField}>
                    <Text style={styles.formLabel}>{field.label}</Text>
                    {isEditingConfig ? (
                      <View style={styles.formInputContainer}>
                        <TextInput
                          style={styles.formInput}
                          value={field.value}
                          onChangeText={field.setter}
                          keyboardType="numeric"
                          placeholder="0"
                        />
                        <Text style={styles.currencyLabel}>{field.unit}</Text>
                      </View>
                    ) : (
                      <Text style={styles.formValue}>{field.display}</Text>
                    )}
                  </View>
                </View>
                {i < arr.length - 1 && <View style={styles.formDivider} />}
              </React.Fragment>
            ))}

            {isEditingConfig && (
              <TouchableOpacity
                style={[styles.saveConfigButton, updateConfigCurrentMutation.isPending && styles.disabledButton]}
                onPress={handleSaveConfig}
                disabled={updateConfigCurrentMutation.isPending}
              >
                {updateConfigCurrentMutation.isPending ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="white" />
                    <Text style={styles.saveConfigButtonText}>Sauvegarder les modifications</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── Sécurité ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sécurité</Text>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              setAccountUpdateType("EMAIL");
              setAccountModalVisible(true);
            }}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Changer l'email</Text>
                <Text style={styles.settingDescription}>
                  {appContext.email || user?.email}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              setAccountUpdateType("PASSWORD");
              setAccountModalVisible(true);
            }}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Changer le mot de passe</Text>
                <Text style={styles.settingDescription}>
                  Modifier votre mot de passe de connexion
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigation.navigate("Pin" as any, { mode: "changePin" })}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="keypad-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Changer le code PIN</Text>
                <Text style={styles.settingDescription}>Redéfinir votre code PIN (4 chiffres)</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>



        {/* ── Déconnexion ── */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 70 }} />
      </ScrollView>



      {/* ── Modal compte ── */}
      <Modal visible={accountModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalContent, { maxHeight: height * 0.9 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {accountUpdateType === "INFO" && "Informations personnelles"}
                {accountUpdateType === "EMAIL" && "Changer l'email"}
                {accountUpdateType === "PASSWORD" && "Changer le mot de passe"}
              </Text>
              <TouchableOpacity
                onPress={() => setAccountModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {accountUpdateType === "INFO" && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.modalLabel}>Prénom</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={firstName}
                      onChangeText={setFirstName}
                      placeholder="Prénom"
                    />
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>Nom</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="Nom"
                    />
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>Téléphone</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="Ex: 0987655022"
                      keyboardType="phone-pad"
                    />
                  </View>
                </>
              )}

              {accountUpdateType === "EMAIL" && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.modalLabel}>Nouvel email</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="nouvel.email@exemple.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>
                      Mot de passe actuel (Validation)
                    </Text>
                    <View style={styles.passwordInputContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Votre mot de passe"
                        secureTextEntry={!showPassword}
                      />
                      <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        style={styles.passwordToggleIcon}
                      >
                        <Ionicons
                          name={showPassword ? "eye" : "eye-off"}
                          size={20}
                          color={COLORS.primary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}

              {accountUpdateType === "PASSWORD" && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.modalLabel}>Mot de passe actuel</Text>
                    <View style={styles.passwordInputContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        placeholder="Ancien mot de passe"
                        secureTextEntry={!showCurrentPassword}
                      />
                      <TouchableOpacity
                        onPress={() =>
                          setShowCurrentPassword(!showCurrentPassword)
                        }
                        style={styles.passwordToggleIcon}
                      >
                        <Ionicons
                          name={showCurrentPassword ? "eye" : "eye-off"}
                          size={20}
                          color={COLORS.primary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>Nouveau mot de passe</Text>
                    <View style={styles.passwordInputContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        placeholder="Au moins 6 caractères"
                        secureTextEntry={!showNewPassword}
                      />
                      <TouchableOpacity
                        onPress={() => setShowNewPassword(!showNewPassword)}
                        style={styles.passwordToggleIcon}
                      >
                        <Ionicons
                          name={showNewPassword ? "eye" : "eye-off"}
                          size={20}
                          color={COLORS.primary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>
                      Confirmer le nouveau mot de passe
                    </Text>
                    <View style={styles.passwordInputContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        value={confirmNewPassword}
                        onChangeText={setConfirmNewPassword}
                        placeholder="Confirmez"
                        secureTextEntry={!showConfirmNewPassword}
                      />
                      <TouchableOpacity
                        onPress={() =>
                          setShowConfirmNewPassword(!showConfirmNewPassword)
                        }
                        style={styles.passwordToggleIcon}
                      >
                        <Ionicons
                          name={showConfirmNewPassword ? "eye" : "eye-off"}
                          size={20}
                          color={COLORS.primary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setAccountModalVisible(false)}
                disabled={
                  updateInfoMutation.isPending ||
                  updateEmailMutation.isPending ||
                  updatePasswordMutation.isPending
                }
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSaveButton,
                  (updateInfoMutation.isPending ||
                    updateEmailMutation.isPending ||
                    updatePasswordMutation.isPending) &&
                  styles.modalSaveButtonDisabled,
                ]}
                onPress={async () => {
                  try {
                    if (accountUpdateType === "INFO") {
                      if (!firstName || !lastName) {
                        return Alert.alert("Erreur", "Prénom et nom requis");
                      }
                      await updateInfoMutation.mutateAsync({
                        firstname: firstName,
                        lastname: lastName,
                        phone: phone,
                        id: user?.id || 0,
                      });
                    } else if (accountUpdateType === "EMAIL") {
                      if (!email || !password) {
                        return Alert.alert(
                          "Erreur",
                          "Email et mot de passe requis"
                        );
                      }
                      await updateEmailMutation.mutateAsync({
                        newEmail: email,
                        password: password,
                      });
                    } else if (accountUpdateType === "PASSWORD") {
                      if (
                        !currentPassword ||
                        !newPassword ||
                        newPassword !== confirmNewPassword
                      ) {
                        return Alert.alert(
                          "Erreur",
                          "Vérifiez les mots de passe"
                        );
                      }
                      await updatePasswordMutation.mutateAsync({
                        currentPassword: currentPassword,
                        newPassword: newPassword,
                        confirmNewPassword: confirmNewPassword,
                      });
                    }

                    Alert.alert("Succès", "Mise à jour effectuée avec succès");
                    setAccountModalVisible(false);
                    // Reset fields
                    setEmail("");
                    setPassword("");
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                  } catch (e: any) {
                    console.error("Update error:", e);
                    Alert.alert(
                      "Erreur",
                      e.response?.data?.message || "Une erreur est survenue"
                    );
                  }
                }}
                disabled={
                  updateInfoMutation.isPending ||
                  updateEmailMutation.isPending ||
                  updatePasswordMutation.isPending
                }
              >
                <Text style={styles.modalSaveText}>Valider</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  dashboardHeader: { width: "100%", backgroundColor: COLORS.background },
  headerGradientBg: {
    paddingTop: Platform.OS === "ios" ? 60 : (StatusBar.currentHeight ?? 30) + 20,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl * 1.5,
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
    shadowColor: "#4361EE",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  headerTopRow: { flexDirection: "row", alignItems: "center" },
  headerIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: "#FFF", marginBottom: 4 },
  headerSubtitle: { fontSize: 13, color: "rgba(255,255,255,0.85)", fontWeight: "500" },

  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingBottom: SPACING.xxl, marginTop: -20 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background },
  loadingText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.md },

  section: { marginTop: SPACING.lg, paddingHorizontal: SPACING.lg },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: "600", color: COLORS.text, marginBottom: SPACING.md },
  sectionHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: SPACING.md },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  profileInfo: { flexDirection: "row", alignItems: "center", flex: 1 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  avatarText: { fontSize: FONT_SIZES.lg, fontWeight: "bold", color: "white" },
  profileDetails: { flex: 1 },
  profileName: { fontSize: FONT_SIZES.lg, fontWeight: "600", color: COLORS.text, marginBottom: SPACING.xs },
  profileEmail: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  profileRole: { fontSize: FONT_SIZES.sm, color: COLORS.primary, fontWeight: "500" },
  editButton: { padding: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.surface },

  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  settingItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  settingIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface, alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  settingInfo: { flex: 1 },
  settingTitle: { fontSize: FONT_SIZES.md, fontWeight: "500", color: COLORS.text, marginBottom: SPACING.xs },
  settingDescription: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(211,47,47,0.1)",
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: "rgba(211,47,47,0.2)",
  },
  logoutText: { fontSize: FONT_SIZES.md, fontWeight: "600", color: COLORS.error, marginLeft: SPACING.sm },

  editConfigButton: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surface, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, gap: 6, borderWidth: 1, borderColor: COLORS.primary + "30" },
  cancelConfigButton: { borderColor: COLORS.error + "30" },
  editConfigButtonText: { fontSize: 13, fontWeight: "600", color: COLORS.primary },

  configFormCard: { backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border, elevation: 2 },
  formRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  formIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface, alignItems: "center", justifyContent: "center", marginRight: SPACING.md },
  formField: { flex: 1 },
  formLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginBottom: 2, textTransform: "uppercase", letterSpacing: 0.5 },
  formValue: { fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.text },
  formInputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: COLORS.primary + "40", paddingHorizontal: 10, marginTop: 4 },
  formInput: { flex: 1, fontSize: FONT_SIZES.md, fontWeight: "700", color: COLORS.text, paddingVertical: 6 },
  currencyLabel: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginLeft: 4 },
  formDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4, opacity: 0.5 },
  saveConfigButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 12, marginTop: SPACING.lg, gap: 10, elevation: 4 },
  saveConfigButtonText: { color: "white", fontSize: 14, fontWeight: "bold" },
  disabledButton: { opacity: 0.6 },

  exerciseList: { marginTop: SPACING.md, gap: SPACING.sm },
  exerciseContainer: { marginBottom: SPACING.sm },
  exerciseCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: COLORS.surface, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  exerciseCardExpanded: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0, backgroundColor: COLORS.background },
  exerciseInfo: { flex: 1 },
  exerciseNameText: { fontSize: FONT_SIZES.md, fontWeight: "600", color: COLORS.text },
  exerciseDateText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginVertical: 2 },
  statusBadgeSmall: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, alignSelf: "flex-start", marginTop: 4 },
  statusBadgeTextSmall: { fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  exerciseActions: { flexDirection: "row", gap: SPACING.xs },
  actionBtnIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border },

  sessionsDropdown: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderTopWidth: 0, borderBottomLeftRadius: BORDER_RADIUS.md, borderBottomRightRadius: BORDER_RADIUS.md, padding: SPACING.md },
  sessionsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: SPACING.md, paddingBottom: SPACING.xs, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  sessionsTitle: { fontSize: FONT_SIZES.sm, fontWeight: "bold", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  addSessionMiniBtn: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, gap: 4 },
  addSessionMiniText: { color: "white", fontSize: 12, fontWeight: "600" },
  sessionItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.surface },
  sessionItemInfo: { flex: 1 },
  sessionItemName: { fontSize: FONT_SIZES.md, fontWeight: "600", color: COLORS.text },
  sessionItemDetails: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sessionItemActions: { flexDirection: "row", gap: SPACING.xs },
  sessionActionBtn: { padding: 6, borderRadius: 4, backgroundColor: COLORS.background },
  noSessionsText: { fontSize: 12, color: COLORS.textLight, textAlign: "center", fontStyle: "italic", marginVertical: SPACING.sm },

  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: "center", alignItems: "center", paddingHorizontal: SPACING.lg },
  modalContent: { backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.xl, width: "100%", maxWidth: 400, elevation: 10 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: "600", color: COLORS.text, flex: 1 },
  modalCloseButton: { padding: SPACING.xs },
  modalBody: { maxHeight: 400, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  modalLabel: { fontSize: FONT_SIZES.md, fontWeight: "500", color: COLORS.text, marginBottom: SPACING.sm },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputGroup: { width: "100%", marginBottom: SPACING.md },
  passwordInputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, borderWidth: 1, borderColor: COLORS.border, paddingRight: SPACING.sm },
  passwordInput: { flex: 1, padding: SPACING.md, fontSize: FONT_SIZES.md, color: COLORS.text },
  passwordToggleIcon: { padding: SPACING.sm, marginRight: SPACING.xs },
  modalActions: { flexDirection: "row", padding: SPACING.lg, gap: SPACING.md },
  modalCancelButton: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.surface, alignItems: "center" },
  modalCancelText: { fontSize: FONT_SIZES.md, fontWeight: "500", color: COLORS.textSecondary },
  modalSaveButton: { flex: 1, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.primary, alignItems: "center" },
  modalSaveButtonDisabled: { backgroundColor: COLORS.textLight },
  modalSaveText: { fontSize: FONT_SIZES.md, fontWeight: "600", color: "white" },
  blockedActionText: {
    fontSize: 10,
    color: COLORS.error,
    fontWeight: "700",
    marginTop: 4,
    textTransform: "uppercase",
  },
  blockedSessionText: {
    fontSize: 11,
    color: COLORS.error,
    fontStyle: "italic",
    fontWeight: "600",
  },
  completedSection: {
    marginTop: 25,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  completedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  completedHeaderText: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
  },
});