import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator } from "react-native";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useAuthContext } from "../../context/AuthContext";
import { useNavigation } from "@react-navigation/native";
import {
  useUpdateMemberBasicInfo,
  useUpdateMemberPassword,
  useUpdateMemberEmail,
  useUpdateMemberPin,
  useMemberDetailByUser
} from "../../hooks/useMember";
import { usePinContext } from "../../context/PinContext";
import { ScreenHeader } from "../../components/ui";

export default function MemberSettingsScreen() {
  const { user, logout } = useAuthContext();
  const navigation = useNavigation();
  const { data: member } = useMemberDetailByUser(user?.id?.toString() || "");
  const { lockCount } = usePinContext();

  // --- ACCOUNT UPDATE STATES ---
  const [accountModalVisible, setAccountModalVisible] = React.useState(false);
  const [accountUpdateType, setAccountUpdateType] = React.useState<"INFO" | "EMAIL" | "PASSWORD" | "PIN" | null>(null);

  // Form states
  const [firstName, setFirstName] = React.useState(user?.first_name || "");
  const [lastName, setLastName] = React.useState(user?.last_name || "");
  const [phone, setPhone] = React.useState(user?.telephone || "");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");

  const updateInfoMutation = useUpdateMemberBasicInfo();
  const updatePasswordMutation = useUpdateMemberPassword();
  const updateEmailMutation = useUpdateMemberEmail();
  const updatePinMutation = useUpdateMemberPin();

  // Update form states when user data changes
  React.useEffect(() => {
    if (user) {
      setFirstName(user.first_name || "");
      setLastName(user.last_name || "");
      setPhone(user.telephone || "");
    }
  }, [user]);

  // Fermer les modals si l'application se verrouille
  React.useEffect(() => {
    setAccountModalVisible(false);
  }, [lockCount]);

  const handleLogout = async () => {
    Alert.alert(
      "Déconnexion",
      "Êtes-vous sûr de vouloir vous déconnecter ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Se déconnecter",
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              Alert.alert("Erreur", "Impossible de se déconnecter");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Paramètres"
        showBackButton={false}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Profil */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profil</Text>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.nom_complet}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.settingItem}
          onPress={() => {
            setAccountUpdateType("INFO");
            setAccountModalVisible(true);
          }}>
          <View style={styles.settingLeft}>
            <Ionicons name="person-outline" size={20} color={COLORS.primary} />
            <Text style={styles.settingText}>Modifier mon profil</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}
          onPress={() => {
            setAccountUpdateType("EMAIL");
            setAccountModalVisible(true);
          }}>
          <View style={styles.settingLeft}>
            <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
            <Text style={styles.settingText}>Changer l'email</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem} onPress={() => {
          setAccountUpdateType("PASSWORD");
          setAccountModalVisible(true);
        }}>
          <View style={styles.settingLeft}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.primary} />
            <Text style={styles.settingText}>Changer le mot de passe</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}
          onPress={() => {
            (navigation as any).navigate("Pin", { mode: "changePin" });
          }}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="keypad-outline" size={20} color={COLORS.primary} />
            <Text style={styles.settingText}>Changer le code PIN</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Déconnexion */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>

      {/* ✅ Modal de mise à jour du compte */}
      <Modal visible={accountModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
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
                    <Text style={styles.modalLabel}>Mot de passe actuel (Validation)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Votre mot de passe"
                      secureTextEntry
                    />
                  </View>
                </>
              )}

              {accountUpdateType === "PASSWORD" && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.modalLabel}>Mot de passe actuel</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={currentPassword}
                      onChangeText={setCurrentPassword}
                      placeholder="Ancien mot de passe"
                      secureTextEntry
                    />
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>Nouveau mot de passe</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Au moins 6 caractères"
                      secureTextEntry
                    />
                  </View>
                  <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                    <Text style={styles.modalLabel}>Confirmer le nouveau mot de passe</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={confirmNewPassword}
                      onChangeText={setConfirmNewPassword}
                      placeholder="Confirmez"
                      secureTextEntry
                    />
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
                    updatePasswordMutation.isPending) && styles.modalSaveButtonDisabled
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
                        phone: (phone.includes("+237") ? '' : "+237") + phone,
                        // id: member?.id // Passing ID to ensure backend finds the record
                      });
                    } else if (accountUpdateType === "EMAIL") {
                      if (!email || !password) {
                        return Alert.alert("Erreur", "Email et mot de passe requis");
                      }
                      await updateEmailMutation.mutateAsync({
                        newEmail: email,
                        password: password
                      });
                    } else if (accountUpdateType === "PASSWORD") {
                      if (!currentPassword || !newPassword || newPassword !== confirmNewPassword) {
                        return Alert.alert("Erreur", "Vérifiez les mots de passe");
                      }
                      await updatePasswordMutation.mutateAsync({
                        currentPassword: currentPassword,
                        newPassword: newPassword,
                        confirmNewPassword: confirmNewPassword
                      });
                    }

                    Alert.alert("Succès", "Mise à jour effectuée avec succès");
                    setAccountModalVisible(false);
                    // Reset fields
                    setEmail(""); setPassword("");
                    setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword("");
                  } catch (e: any) {
                    console.error("Update error:", e);
                    Alert.alert("Erreur", e.response?.data?.message || "Une erreur est survenue");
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
        </View>
      </Modal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 100,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  profileInfo: {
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
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginLeft: SPACING.md,
    fontWeight: "500",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.errorWithOpacity(0.1),
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.errorWithOpacity(0.2),
    marginTop: SPACING.lg,
  },
  logoutText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    paddingTop: SPACING.lg,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: COLORS.text,
  },
  modalCloseButton: {
    padding: SPACING.xs,
  },
  modalBody: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  modalLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  modalActions: {
    flexDirection: "row",
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    marginRight: SPACING.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalCancelText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  modalSaveButton: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    marginLeft: SPACING.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.md,
  },
  modalSaveButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
    opacity: 0.6,
  },
  modalSaveText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: "white",
  },
});