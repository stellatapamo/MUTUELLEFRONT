import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Animated,
} from "react-native";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuthContext } from "../../context/AuthContext";
import { useCurrentUser, useUpdateProfile, useChangePassword } from "../../hooks/useAuth";

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user: loggedUser, logout } = useAuthContext();

  // React Query hooks (logique inchangée)
  const { data: user, refetch: refetchUser, isLoading: loadingUser } = useCurrentUser();

  // États profil (logique inchangée)
  const [profile, setProfile] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    telephone: user?.telephone || "",
    email: user?.email || "",
  });

  useEffect(() => {
    if (user) {
      setProfile({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        telephone: user.telephone || "",
        email: user.email || "",
      });
    }
  }, [user]);



  // Animation
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  // Hooks mutations (logique inchangée)
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  // Logique métier (inchangée)
  const isAdmin = !!user?.is_administrateur;
  const isMembre = !isAdmin && !!user?.is_membre;



  // Avatar et infos (logique inchangée)
  const initials = ((profile.first_name || "")[0] || "") + ((profile.last_name || "")[0] || "");
  const userName = user?.nom_complet || (user?.first_name + " " + user?.last_name) || user?.username || "";

  if (loadingUser) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.primary} size="large" />
        <Text style={styles.loadingText}>Chargement du profil...</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        {/* Header moderne */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <View style={styles.backButtonContainer}>
              <Ionicons name="chevron-back" size={24} color={COLORS.primary} />
            </View>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Mon Profil</Text>

          <View style={{ width: 44 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>

              {/* Section Avatar Ultra Moderne */}
              <View style={styles.avatarSection}>
                <View style={styles.avatarContainer}>
                  <View style={styles.avatarBackground}>
                    <Text style={styles.avatarText}>{initials.toUpperCase()}</Text>
                  </View>

                  {/* Cercles décoratifs */}
                  <View style={[styles.decorativeRing, styles.ring1]} />
                  <View style={[styles.decorativeRing, styles.ring2]} />
                </View>

                <Text style={styles.userName}>{userName}</Text>

                <View style={styles.roleContainer}>
                  <View style={[styles.roleBadge, isAdmin ? styles.adminBadge : styles.memberBadge]}>
                    <Ionicons
                      name={isAdmin ? "shield-checkmark" : "person"}
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text style={styles.roleText}>
                      {isAdmin ? "Administrateur" : "Membre"}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Card principal */}
              <View style={styles.mainCard}>
                {/* Section Informations */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionIconContainer}>
                      <Ionicons name="person-outline" size={18} color={COLORS.primary} />
                    </View>
                    <Text style={styles.sectionTitle}>Informations personnelles</Text>
                  </View>

                  {/* Prénom */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Prénom</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="person-outline" size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
                      <Text style={styles.readOnlyText}>{profile.first_name || "Non renseigné"}</Text>
                    </View>
                  </View>

                  {/* Nom */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Nom</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="person-outline" size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
                      <Text style={styles.readOnlyText}>{profile.last_name || "Non renseigné"}</Text>
                    </View>
                  </View>

                  {/* Téléphone (membre uniquement) */}
                  {isMembre && (
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Téléphone</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="call-outline" size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
                        <Text style={styles.readOnlyText}>{profile.telephone || "Non renseigné"}</Text>
                      </View>
                    </View>
                  )}

                  {/* Email */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>E-mail</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="mail-outline" size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
                      <Text style={styles.readOnlyText}>{profile.email || "Non renseigné"}</Text>
                    </View>
                  </View>

                </View>

                {/* Section Sécurité */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionIconContainer}>
                      <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.primary} />
                    </View>
                    <Text style={styles.sectionTitle}>Sécurité</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.securityItem}
                    onPress={() => {
                      if (isAdmin) {
                        (navigation as any).navigate('EditProfile');
                      } else {
                        (navigation as any).navigate('MainTabs', { screen: 'Paramètres' });
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.securityItemLeft}>
                      <View style={styles.securityIcon}>
                        <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.securityItemTitle} numberOfLines={1}>Changer mes informations</Text>
                        <Text style={styles.securityItemSubtitle} numberOfLines={1}>Modifier votre profil et mot de passe</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
    marginTop: SPACING.md,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.lg,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.lg,
  },
  avatarBackground: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.background,
    letterSpacing: 2,
  },
  decorativeRing: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 60,
    borderColor: `${COLORS.primary}20`,
  },
  ring1: {
    width: 120,
    height: 120,
    top: -10,
    left: -10,
  },
  ring2: {
    width: 140,
    height: 140,
    top: -20,
    left: -20,
    borderColor: `${COLORS.primary}10`,
  },
  userName: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  roleContainer: {
    alignItems: 'center',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
  },
  adminBadge: {
    backgroundColor: `${COLORS.primary}10`,
    borderColor: COLORS.primary,
  },
  memberBadge: {
    backgroundColor: `${COLORS.primary}10`,
    borderColor: COLORS.primary,
  },
  roleText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: FONT_SIZES.sm,
  },
  mainCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: 12,
  },
  sectionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 4,
  },
  inputIcon: {
    marginLeft: 12,
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    paddingRight: 16,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  readOnlyText: {
    flex: 1,
    paddingVertical: 16,
    paddingRight: 16,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: 16,
    marginTop: SPACING.lg,
    gap: 8,
  },
  saveButtonDisabled: {
    backgroundColor: COLORS.textLight,
  },
  saveButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: FONT_SIZES.md,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  securityItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  securityIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  securityItemTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  securityItemSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalBackButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    marginTop: SPACING.lg,
  },
  modalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${COLORS.primary}10`,
    borderRadius: BORDER_RADIUS.lg,
    padding: 16,
    marginBottom: SPACING.xl,
    gap: 12,
  },
  modalInfoIcon: {
    marginTop: 2,
  },
  modalInfoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.xl,
  },
  modalCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalCancelText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },
  modalSaveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: 16,
    gap: 8,
  },
  modalSaveText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: FONT_SIZES.md,
  },
});