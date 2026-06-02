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
  useCreateNewExercise,
} from "../../hooks/useConfig";
import {
  useExercices,
  useUpdateExercice,
  useDeleteExercice,
} from "../../hooks/useExercise";
import {
  useSessions,
  useUpdateSession,
  useDeleteSession,
  useCreateSession,
} from "../../hooks/useSession";
import { useNavigation } from "@react-navigation/native";
import { useAppContext } from "../../context/AppContext";
import { Ionicons } from "@expo/vector-icons";
import { MutuelleConfig } from "../../types/config.types";
import ExerciseModal from "../../components/ExerciseModal";
import SessionModal from "../../components/SessionModal";
import { ScreenHeader } from "../../components/ui";
import {
  useUpdateMemberBasicInfo,
  useUpdateMemberPassword,
  useUpdateMemberEmail,
  useUpdateMemberPin,
} from "../../hooks/useMember";
import { getErrorMessage } from "../../utils/api-error";


const { height } = Dimensions.get("window");

export default function SettingsScreen() {
  const { user, logout, isLoading: authLoading } = useAuthContext();
  const appContext = useAppContext();
  const { adminProfile, isAppLoading: contextLoading } = appContext;
  const {
    data: config,
    isLoading: configLoading,
    refetch: refetchConfig,
  } = useMutuelleConfig();

  // ✅ MUTATIONS
  const createExerciseMutation = useCreateNewExercise();
  const updateExerciseMutation = useUpdateExercice();
  const deleteExerciseMutation = useDeleteExercice();

  const createSessionMutation = useCreateSession();
  const updateSessionMutation = useUpdateSession();
  const deleteSessionMutation = useDeleteSession();

  const { data: allExercices, isLoading: exercicesLoading } = useExercices();
  const { data: allSessions, isLoading: sessionsLoading } = useSessions();

  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);

  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [expandedExercises, setExpandedExercises] = useState<
    Record<string, boolean>
  >({});

  const toggleExerciseDropdown = (id: string) => {
    setExpandedExercises((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateNewExercise = () => {
    setSelectedExercise(null);
    setExerciseModalVisible(true);
  };

  const handleEditExercise = (exercise: any) => {
    setSelectedExercise(exercise);
    setExerciseModalVisible(true);
  };

  const handleDeleteExercise = (id: string, name: string) => {
    Alert.alert(
      "Supprimer l'exercice",
      `Êtes-vous sûr de vouloir supprimer l'exercice "${name}" ? Cela supprimera également toutes les sessions associées.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteExerciseMutation.mutateAsync(id);
              Alert.alert("Succès", "L'exercice a été supprimé.");
            } catch (err) {
              Alert.alert("Erreur", "Impossible de supprimer l'exercice.");
            }
          },
        },
      ],
    );
  };

  const handleCreateNewSession = (exerciceId?: number) => {
    setSelectedSession(null);
    if (exerciceId) {
      setSelectedSession({ exerciceId });
    }
    setSessionModalVisible(true);
  };

  const handleEditSession = (session: any) => {
    setSelectedSession(session);
    setSessionModalVisible(true);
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

  const handleDeleteSession = (id: string, name: string) => {
    Alert.alert(
      "Supprimer la session",
      `Êtes-vous sûr de vouloir supprimer la session "${name}" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteSessionMutation.mutateAsync(id);
              Alert.alert("Succès", "La session a été supprimée.");
            } catch (err) {
              Alert.alert("Erreur", "Impossible de supprimer la session.");
            }
          },
        },
      ],
    );
  };

  const handleSessionSubmit = async (sessionData: any) => {
    const isUpdate = !!selectedSession?.id;
    try {
      if (isUpdate) {
        await updateSessionMutation.mutateAsync({
          id: selectedSession.id.toString(),
          updates: sessionData,
        });
        Alert.alert("Succès", "La session a été mise à jour !");
      } else {
        await createSessionMutation.mutateAsync(sessionData);
        Alert.alert("Succès", "La nouvelle session a été créée !");
      }
      setSessionModalVisible(false);
      setSelectedSession(null);
    } catch (error: any) {
      console.error(
        isUpdate ? "Erreur mise à jour session:" : "Erreur création session:",
        error,
      );
      const action = isUpdate ? "la mise à jour" : "la création";
      Alert.alert(
        "Erreur",
        `Impossible d'effectuer ${action} de la session.\n\n${getErrorMessage(error)}`,
      );
    }
  };

  const navigation = useNavigation<any>();

  // --- MUTUELLE CONFIG EDIT STATES ---
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [registrationFee, setRegistrationFee] = useState(
    config?.registrationFeeAmount?.toString() || "0",
  );
  const [interestRate, setInterestRate] = useState(
    config?.loanInterestRatePercent?.toString() || "0",
  );
  const [solidarityAmount, setSolidarityAmount] = useState(
    config?.solidarityAmount?.toString() || "0",
  );
  const [agapeAmount, setAgapeAmount] = useState(
    config?.agapeAmountPerMember?.toString() || "0",
  );

  const updateConfigCurrentMutation = useUpdateMutuelleConfigCurrent();

  // Initialize form when config changes
  React.useEffect(() => {
    if (config && !isEditingConfig) {
      setRegistrationFee(config.registrationFeeAmount?.toString() || "0");
      setInterestRate(config.loanInterestRatePercent?.toString() || "0");
      setSolidarityAmount(config.solidarityAmount?.toString() || "0");
      setAgapeAmount(config.agapeAmountPerMember?.toString() || "0");
    }
  }, [config, isEditingConfig]);

  const handleToggleEditConfig = () => {
    if (isEditingConfig) {
      // Annuler: reset values
      setRegistrationFee(config?.registrationFeeAmount?.toString() || "0");
      setInterestRate(config?.loanInterestRatePercent?.toString() || "0");
      setSolidarityAmount(config?.solidarityAmount?.toString() || "0");
      setAgapeAmount(config?.agapeAmountPerMember?.toString() || "0");
    }
    setIsEditingConfig(!isEditingConfig);
  };

  const handleSaveConfig = async () => {
    try {
      await updateConfigCurrentMutation.mutateAsync({
        registrationFeeAmount: parseFloat(registrationFee),
        loanInterestRatePercent: parseFloat(interestRate),
        solidarityAmount: parseFloat(solidarityAmount),
        agapeAmountPerMember: parseFloat(agapeAmount),
      });
      setIsEditingConfig(false);
      Alert.alert(
        "Succès",
        "La configuration de la mutuelle a été mise à jour !",
      );
    } catch (error) {
      console.error("Erreur mise à jour config:", error);
      Alert.alert("Erreur", "Impossible de mettre à jour la configuration.");
    }
  };

  // --- ACCOUNT UPDATE STATES ---
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [accountUpdateType, setAccountUpdateType] = useState<
    "INFO" | "EMAIL" | "PASSWORD" | "PIN" | null
  >(null);

  // Form states
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [phone, setPhone] = useState(user?.telephone || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const updateInfoMutation = useUpdateMemberBasicInfo();
  const updatePasswordMutation = useUpdateMemberPassword();
  const updateEmailMutation = useUpdateMemberEmail();
  const updatePinMutation = useUpdateMemberPin();

  // Update form states when user data changes
  React.useEffect(() => {
    const profile = (adminProfile || user) as any;
    if (profile) {
      setFirstName(profile.firstname || profile.first_name || "");
      setLastName(profile.lastname || profile.last_name || "");
      setPhone(profile.phone || profile.telephone || "");
    }
  }, [user, adminProfile]);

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
          } catch (error) {
            Alert.alert("Erreur", "Impossible de se déconnecter");
          }
        },
      },
    ]);
  };

  const handleExerciseSubmit = async (exerciseData: any) => {
    const isUpdate = !!selectedExercise?.id;
    try {
      if (isUpdate) {
        await updateExerciseMutation.mutateAsync({
          id: selectedExercise.id.toString(),
          updates: exerciseData,
        });
        Alert.alert("Succès", "L'exercice a été mis à jour avec succès !");
      } else {
        await createExerciseMutation.mutateAsync(exerciseData);
        Alert.alert("Succès", "Le nouvel exercice a été créé avec succès !");
      }
      setExerciseModalVisible(false);
      setSelectedExercise(null);
    } catch (error: any) {
      console.error(
        isUpdate ? "Erreur mise à jour exercice:" : "Erreur création exercice:",
        error,
      );
      const action = isUpdate ? "la mise à jour" : "la création";
      Alert.alert(
        "Erreur",
        `Impossible d'effectuer ${action} de l'exercice.\n\n${getErrorMessage(error)}`,
      );
    }
  };

  if (configLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des paramètres...</Text>
      </View>
    );
  }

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
        {/* Profile Section */}

        {/* Profile Section */}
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
                <Text style={styles.profileEmail}>
                  {appContext.email || user?.email}
                </Text>
                <Text style={styles.profileRole}>Administrateur</Text>
              </View>
            </View>
            {/* 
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
            */}
          </View>

          {/* 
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
                <Text style={styles.settingDescription}>{user?.email}</Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
          */}
        </View>

        {/* ✅ NOUVEL EXERCICE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Exercices</Text>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleCreateNewExercise}
            disabled={createExerciseMutation.isPending}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={COLORS.success}
                />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Créer nouvel exercice</Text>
                <Text style={styles.settingDescription}>
                  Démarrer un nouvel exercice financier
                </Text>
              </View>
            </View>
            {createExerciseMutation.isPending ? (
              <ActivityIndicator size="small" color={COLORS.success} />
            ) : (
              <Ionicons name="add-circle" size={24} color={COLORS.success} />
            )}
          </TouchableOpacity>

          {/* Exercise List */}
          <View style={styles.exerciseList}>
            {exercicesLoading ? (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
                style={{ marginVertical: SPACING.md }}
              />
            ) : (
              allExercices?.map((ex: any) => {
                const isExpanded = expandedExercises[ex.id];
                const sessionsOfExercise =
                  allSessions?.filter((s) => {
                    const exId = ex.id.toString();
                    const sExId = (s.exerciceId || s.exercice)?.toString();
                    return sExId === exId;
                  }) || [];

                return (
                  <View key={ex.id} style={styles.exerciseContainer}>
                    <TouchableOpacity
                      onPress={() => toggleExerciseDropdown(ex.id)}
                      style={[
                        styles.exerciseCard,
                        isExpanded && styles.exerciseCardExpanded,
                      ]}
                      activeOpacity={0.7}
                    >
                      <View style={styles.exerciseInfo}>
                        <Text style={styles.exerciseNameText}>
                          {ex.name || ex.nom}
                        </Text>
                        <Text style={styles.exerciseDateText}>
                          Du{" "}
                          {new Date(
                            ex.startDate || ex.date_debut,
                          ).toLocaleDateString("fr-FR")}{" "}
                          au{" "}
                          {new Date(
                            ex.endDate || ex.date_fin,
                          ).toLocaleDateString("fr-FR")}
                        </Text>
                        <View
                          style={[
                            styles.statusBadgeSmall,
                            {
                              backgroundColor:
                                ex.status === "IN_PROGRESS"
                                  ? COLORS.success + "20"
                                  : COLORS.textLight + "20",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeTextSmall,
                              {
                                color:
                                  ex.status === "IN_PROGRESS"
                                    ? COLORS.success
                                    : COLORS.textSecondary,
                              },
                            ]}
                          >
                            {translateExerciseStatus(ex.status)}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.exerciseActions}>
                        <TouchableOpacity
                          onPress={() => handleEditExercise(ex)}
                          style={styles.actionBtnIcon}
                        >
                          <Ionicons
                            name="pencil"
                            size={16}
                            color={COLORS.primary}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            handleDeleteExercise(
                              ex.id.toString(),
                              ex.name || ex.nom,
                            )
                          }
                          style={styles.actionBtnIcon}
                        >
                          <Ionicons
                            name="trash"
                            size={16}
                            color={COLORS.error}
                          />
                        </TouchableOpacity>
                        <Ionicons
                          name={isExpanded ? "chevron-up" : "chevron-down"}
                          size={20}
                          color={COLORS.textSecondary}
                          style={{ marginLeft: 4 }}
                        />
                      </View>
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={styles.sessionsDropdown}>
                        <View style={styles.sessionsHeader}>
                          <Text style={styles.sessionsTitle}>
                            Sessions ({sessionsOfExercise.length})
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleCreateNewSession(ex.id)}
                            style={styles.addSessionMiniBtn}
                          >
                            <Ionicons name="add" size={16} color="white" />
                            <Text style={styles.addSessionMiniText}>
                              Session
                            </Text>
                          </TouchableOpacity>
                        </View>

                        {sessionsLoading ? (
                          <ActivityIndicator
                            size="small"
                            color={COLORS.primary}
                          />
                        ) : sessionsOfExercise.length === 0 ? (
                          <Text style={styles.noSessionsText}>
                            Aucune session pour cet exercice
                          </Text>
                        ) : (
                          sessionsOfExercise.map((sess: any) => (
                            <View key={sess.id} style={styles.sessionItem}>
                              <View style={styles.sessionItemInfo}>
                                <Text style={styles.sessionItemName}>
                                  {sess.name}
                                </Text>
                                <Text style={styles.sessionItemDetails}>
                                  Agapé:{" "}
                                  {(sess.agapeAmountPerMember || 0).toLocaleString()} |
                                  Solidarité:{" "}
                                  {(sess.solidarityAmount || 0).toLocaleString()}
                                </Text>
                                <View
                                  style={[
                                    styles.statusBadgeSmall,
                                    {
                                      backgroundColor:
                                        sess.status === "IN_PROGRESS"
                                          ? COLORS.success + "20"
                                          : COLORS.textLight + "20",
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.statusBadgeTextSmall,
                                      {
                                        color:
                                          sess.status === "IN_PROGRESS"
                                            ? COLORS.success
                                            : COLORS.textSecondary,
                                      },
                                    ]}
                                  >
                                    {translateExerciseStatus(sess.status)}
                                  </Text>
                                </View>
                              </View>
                              <View style={styles.sessionItemActions}>
                                <TouchableOpacity
                                  onPress={() =>
                                    handleDeleteSession(
                                      sess.id.toString(),
                                      sess.name,
                                    )
                                  }
                                  style={styles.sessionActionBtn}
                                >
                                  <Ionicons
                                    name="trash-outline"
                                    size={18}
                                    color={COLORS.error}
                                  />
                                </TouchableOpacity>
                              </View>
                            </View>
                          ))
                        )}
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* ✅ CONFIGURATION MUTUELLE */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Paramètres Mutuelle</Text>
            <TouchableOpacity
              style={[
                styles.editConfigButton,
                isEditingConfig && styles.cancelConfigButton,
              ]}
              onPress={handleToggleEditConfig}
            >
              <Ionicons
                name={isEditingConfig ? "close" : "create-outline"}
                size={18}
                color={isEditingConfig ? COLORS.error : COLORS.primary}
              />
              <Text
                style={[
                  styles.editConfigButtonText,
                  isEditingConfig && { color: COLORS.error },
                ]}
              >
                {isEditingConfig ? "Annuler" : "Modifier"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.configFormCard}>
            <View style={styles.formRow}>
              <View style={styles.formIconContainer}>
                <Ionicons
                  name="card-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Montant d'inscription</Text>
                {isEditingConfig ? (
                  <View style={styles.formInputContainer}>
                    <TextInput
                      style={styles.formInput}
                      value={registrationFee}
                      onChangeText={setRegistrationFee}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                    <Text style={styles.currencyLabel}>FCFA</Text>
                  </View>
                ) : (
                  <Text style={styles.formValue}>
                    {(config?.registrationFeeAmount || 0).toLocaleString()} FCFA
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.formDivider} />

            <View style={styles.formRow}>
              <View style={styles.formIconContainer}>
                <Ionicons
                  name="trending-up-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Taux d'intérêt</Text>
                {isEditingConfig ? (
                  <View style={styles.formInputContainer}>
                    <TextInput
                      style={styles.formInput}
                      value={interestRate}
                      onChangeText={setInterestRate}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                    <Text style={styles.currencyLabel}>%</Text>
                  </View>
                ) : (
                  <Text style={styles.formValue}>
                    {config?.loanInterestRatePercent || 0}%
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.formDivider} />

            <View style={styles.formRow}>
              <View style={styles.formIconContainer}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Montant Solidarité</Text>
                {isEditingConfig ? (
                  <View style={styles.formInputContainer}>
                    <TextInput
                      style={styles.formInput}
                      value={solidarityAmount}
                      onChangeText={setSolidarityAmount}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                    <Text style={styles.currencyLabel}>FCFA</Text>
                  </View>
                ) : (
                  <Text style={styles.formValue}>
                    {(config?.solidarityAmount || 0).toLocaleString()} FCFA
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.formDivider} />

            <View style={styles.formRow}>
              <View style={styles.formIconContainer}>
                <Ionicons
                  name="restaurant-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Montant Agapé</Text>
                {isEditingConfig ? (
                  <View style={styles.formInputContainer}>
                    <TextInput
                      style={styles.formInput}
                      value={agapeAmount}
                      onChangeText={setAgapeAmount}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                    <Text style={styles.currencyLabel}>FCFA</Text>
                  </View>
                ) : (
                  <Text style={styles.formValue}>
                    {(config?.agapeAmountPerMember || 0).toLocaleString()} FCFA
                  </Text>
                )}
              </View>
            </View>

            {isEditingConfig && (
              <TouchableOpacity
                style={[
                  styles.saveConfigButton,
                  updateConfigCurrentMutation.isPending &&
                  styles.disabledButton,
                ]}
                onPress={handleSaveConfig}
                disabled={updateConfigCurrentMutation.isPending}
              >
                {updateConfigCurrentMutation.isPending ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="white" />
                    <Text style={styles.saveConfigButtonText}>
                      Sauvegarder les modifications
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Sécurité */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sécurité</Text>

          {/* 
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
                  Modifier votre mot de passe
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
          */}

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              navigation.navigate("Pin" as any, { mode: "changePin" });
            }}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons
                  name="keypad-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Changer le code PIN</Text>
                <Text style={styles.settingDescription}>
                  Redéfinir votre code PIN (4 chiffres)
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* ✅ GESTION RAPIDE DES SESSIONS ET EXERCICES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gestion Rapide</Text>

          {/* Bouton pour activer/désactiver une session */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              Alert.alert(
                "Gestion Session",
                "Voulez-vous activer ou désactiver la session actuelle ?",
                [
                  { text: "Annuler", style: "cancel" },
                  {
                    text: "Activer",
                    onPress: () => {
                      // Logique d'activation de la session
                      Alert.alert("Succès", "La session a été activée.");
                    },
                  },
                  {
                    text: "Désactiver",
                    style: "destructive",
                    onPress: () => {
                      // Logique de désactivation de la session
                      Alert.alert("Succès", "La session a été désactivée.");
                    },
                  },
                ]
              );
            }}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="time-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Activer / Désactiver session</Text>
                {/* Note : Après 24h la session se ferme seule */}
                <Text style={styles.settingDescription}>
                (Fermeture automatique après 24h)
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Bouton pour ouvrir/fermer un exercice */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              Alert.alert(
                "Gestion Exercice",
                "Voulez-vous ouvrir ou fermer l'exercice actuel ?",
                [
                  { text: "Annuler", style: "cancel" },
                  {
                    text: "Ouvrir",
                    onPress: () => {
                      // Logique d'ouverture de l'exercice
                      Alert.alert("Succès", "L'exercice a été ouvert.");
                    },
                  },
                  {
                    text: "Fermer",
                    style: "destructive",
                    onPress: () => {
                      // Logique de fermeture de l'exercice
                      Alert.alert("Succès", "L'exercice a été fermé.");
                    },
                  },
                ]
              );
            }}
          >
            <View style={styles.settingItemLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="folder-open-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Ouverture / Fermeture exercice</Text>
                {/* Bouton pour l'ouverture et la fermeture de l'exercice */}
                <Text style={styles.settingDescription}>
                  Gérer l'état de l'exercice
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 70 }}></View>
      </ScrollView>

      {/* ✅ Modal de mise à jour du compte */}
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
                          "Email et mot de passe requis",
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
                          "Vérifiez les mots de passe",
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
                      e.response?.data?.message || "Une erreur est survenue",
                    );
                  }
                }}
                disabled={
                  updateInfoMutation.isPending ||
                  updateEmailMutation.isPending ||
                  updatePasswordMutation.isPending ||
                  updatePinMutation.isPending
                }
              >
                <Text style={styles.modalSaveText}>Valider</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ✅ NOUVEAU Modal de création d'exercice */}
      <ExerciseModal
        visible={exerciseModalVisible}
        onClose={() => {
          setExerciseModalVisible(false);
          setSelectedExercise(null);
        }}
        onSubmit={handleExerciseSubmit}
        loading={
          createExerciseMutation.isPending || updateExerciseMutation.isPending
        }
        initialData={selectedExercise}
      />

      <SessionModal
        visible={sessionModalVisible}
        onClose={() => {
          setSessionModalVisible(false);
          setSelectedSession(null);
        }}
        onSubmit={handleSessionSubmit}
        loading={
          createSessionMutation.isPending || updateSessionMutation.isPending
        }
        initialData={selectedSession}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // Header Custom Admin
  dashboardHeader: {
    width: '100%',
    backgroundColor: COLORS.background,
  },
  headerGradientBg: {
    paddingTop: Platform.OS === 'ios' ? 60 : StatusBar.currentHeight ? StatusBar.currentHeight + 20 : 50,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl * 1.5,
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
    shadowColor: '#4361EE',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
    marginTop: -20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },

  section: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  modalBody: {
    maxHeight: 400,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  helperText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontStyle: "italic",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  profileInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  avatarText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
    color: "white",
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  profileEmail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  profileRole: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: "500",
  },
  editButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
  },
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
  settingItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: "500",
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  settingValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  settingDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.errorWithOpacity?.(0.1) || "rgba(211, 47, 47, 0.1)",
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.errorWithOpacity?.(0.2) || "rgba(211, 47, 47, 0.2)",
  },
  logoutText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
  configGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.md,
    marginTop: SPACING.xs,
  },
  configCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: "47%",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  configIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  configTitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 4,
  },
  configValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    width: "100%",
    maxWidth: 400,
    shadowColor: COLORS.shadowDark,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.text,
    flex: 1,
  },
  modalCloseButton: {
    padding: SPACING.xs,
  },
  modalLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: "500",
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingRight: SPACING.sm,
  },
  passwordInput: {
    flex: 1,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  passwordToggleIcon: {
    padding: SPACING.sm,
    marginRight: SPACING.xs,
  },
  inputGroup: {
    width: "100%",
    marginBottom: SPACING.md,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  lockInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  lockText: {
    fontSize: 12,
    color: COLORS.textLight,
    fontWeight: "500",
  },
  editConfigButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.primary + "30",
  },
  cancelConfigButton: {
    borderColor: COLORS.error + "30",
  },
  editConfigButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  configFormCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  formIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  formField: {
    flex: 1,
  },
  formLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  formValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.text,
  },
  formInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary + "40",
    paddingHorizontal: 10,
    marginTop: 4,
  },
  formInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.text,
    paddingVertical: 6,
  },
  currencyLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  formDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
    opacity: 0.5,
  },
  saveConfigButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: SPACING.lg,
    gap: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveConfigButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.6,
  },
  modalActions: {
    flexDirection: "row",
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  modalCancelButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  modalSaveButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: "center",
  },
  modalSaveButtonDisabled: {
    backgroundColor: COLORS.textLight,
  },
  modalSaveText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: "white",
  },
  exerciseList: {
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  exerciseCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseNameText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.text,
  },
  exerciseDateText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginVertical: 2,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  statusBadgeTextSmall: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  exerciseActions: {
    flexDirection: "row",
    gap: SPACING.xs,
  },
  actionBtnIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exerciseContainer: {
    marginBottom: SPACING.sm,
  },
  exerciseCardExpanded: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    backgroundColor: COLORS.background,
  },
  sessionsDropdown: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopWidth: 0,
    borderBottomLeftRadius: BORDER_RADIUS.md,
    borderBottomRightRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  sessionsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sessionsTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "bold",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  addSessionMiniBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  addSessionMiniText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  sessionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surface, // very subtle line
  },
  sessionItemInfo: {
    flex: 1,
  },
  sessionItemName: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.text,
  },
  sessionItemDetails: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sessionItemActions: {
    flexDirection: "row",
    gap: SPACING.xs,
  },
  sessionActionBtn: {
    padding: 6,
    borderRadius: 4,
    backgroundColor: COLORS.background,
  },
  noSessionsText: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: "center",
    fontStyle: "italic",
    marginVertical: SPACING.sm,
  },
});
