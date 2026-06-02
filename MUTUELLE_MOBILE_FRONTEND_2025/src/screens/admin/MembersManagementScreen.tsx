import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  FlatList,
  TextInput,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, GRADIENTS } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from 'expo-image-picker';
import { Image } from "react-native";
import { useAllMembers, useCreateFullMember, useUpdateMemberBasicInfo } from "../../hooks/useMember";
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from "expo-blur";
import { Member } from "../../types/member.types";
import { formatPhoneForAPI, formatPhoneForDisplay, cleanPhoneInput } from "../../utils/formatters";
import TransactionConfirmationModal, { TransactionDetails } from "../../components/TransactionConfirmationModal";
import { ScreenHeader, OperationResultModal } from "../../components/ui";

// --- Components ---

const MemberCard = ({ member, onPress }: { member: Member; onPress: () => void }) => (
  <TouchableOpacity style={styles.memberCard} onPress={onPress}>
    <View style={styles.memberCardLeft}>
      <View style={[styles.avatarContainer, { backgroundColor: member.isActive ? COLORS.primary : COLORS.textLight }]}>
        <Text style={styles.avatarText}>
          {member.firstname?.[0]?.toUpperCase() || "?"}{member.lastname?.[0]?.toUpperCase() || "?"}
        </Text>
      </View>
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>{member.firstname} {member.lastname}</Text>
        <Text style={styles.memberPhone}>{formatPhoneForDisplay(member.phone)}</Text>
        {member.email && <Text style={styles.memberEmail}>{member.email}</Text>}
      </View>
    </View>
    <View style={styles.memberCardRight}>
      <View style={[styles.statusBadge, { backgroundColor: member.isActive ? '#ECFDF5' : '#F3F4F6' }]}>
        <Text style={[styles.statusText, { color: member.isActive ? COLORS.success : COLORS.textLight }]}>
          {member.isActive ? 'Actif' : 'Inactif'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
    </View>
  </TouchableOpacity>
);

const AddMemberModal = ({ visible, onClose, onSuccess, onShowResult }: { visible: boolean; onClose: () => void; onSuccess?: () => void; onShowResult?: (type: 'success' | 'error', title: string, message: string) => void }) => {
  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    phone: "",
    email: "",
    password: "", // ✅ Rendre éditable
    pin: "",
    date_inscription: new Date().toISOString().split('T')[0],
    registrationAmount: "10000"
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState<TransactionDetails | null>(null);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Nous avons besoin de votre permission pour accéder aux photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      console.log("📸 ImagePicker Result (Management):", result.canceled ? "Canceled" : "Selected");

      if (!result.canceled) {
        const selectedAsset = result.assets ? result.assets[0] : (result as any);
        const uri = selectedAsset.uri;
        if (uri) {
          console.log("📸 URI sélectionnée:", uri);
          setPhoto(uri);
        }
      }
    } catch (error) {
      console.error("📸 Erreur Picker:", error);
      Alert.alert("Erreur", "Impossible d'ouvrir le sélecteur d'images");
    }
  };

  const createMemberDesktop = useCreateFullMember();

  const handleSave = async () => {
    if (!formData.firstname || !formData.lastname || !formData.phone || !formData.email || !formData.password || !formData.pin) {
      Alert.alert("Erreur", "Veuillez remplir les champs obligatoires");
      return;
    }

    setConfirmationData({
      type: 'INSCRIPTION',
      amount: parseInt(formData.registrationAmount) || 0,
      memberName: `${formData.firstname} ${formData.lastname}`,
      date: new Date(),
      details: [
        { label: 'Téléphone', value: formData.phone },
        { label: 'Email', value: formData.email },
        { label: 'Frais Inscription', value: `${parseInt(formData.registrationAmount) || 0} FCFA`, isImportant: true }
      ]
    });
    setShowConfirmation(true);
  };

  const handleConfirm = async () => {
    try {
      // Format the phone number with +237 prefix
      const formattedPhone = formatPhoneForAPI(formData.phone);

      await createMemberDesktop.mutateAsync({
        firstname: formData.firstname,
        lastname: formData.lastname,
        phone: formattedPhone, // Send formatted phone number
        email: formData.email,
        password: formData.password,
        pin: formData.pin,
        date_inscription: formData.date_inscription,
        registrationAmount: parseInt(formData.registrationAmount),
        ...(photo ? { photo_profil: photo } : {})
      });

      // Close modal and show success
      setShowConfirmation(false);
      onClose();
      if (onShowResult) onShowResult('success', "Membre créé", "Le membre a été créé avec succès.");
      if (onSuccess) onSuccess(); // This will trigger refetch
      setFormData({
        firstname: "", lastname: "", phone: "", email: "",
        password: "", pin: "", date_inscription: new Date().toISOString().split('T')[0], registrationAmount: "10000"
      });
      setPhoto(null);
    } catch (error: any) {
      setShowConfirmation(false);
      if (onShowResult) {
        onShowResult('error', "Erreur", error?.userFriendlyMessage || "Impossible de créer le membre.");
      } else {
        Alert.alert("Erreur", error?.userFriendlyMessage || "Impossible de créer le membre");
      }
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
        <BlurView intensity={20} style={StyleSheet.absoluteFill} tint="dark" />
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau Membre</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalForm}>
            {/* Photo Selector */}
            <TouchableOpacity style={styles.photoSelectorContainer} onPress={pickImage}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoPreview} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera" size={32} color={COLORS.textLight} />
                  <Text style={styles.photoPlaceholderText}>Photo</Text>
                </View>
              )}
              <View style={styles.photoAddBadge}>
                <Ionicons name="add" size={16} color="white" />
              </View>
            </TouchableOpacity>

            <Text style={styles.inputLabel}>Prénom *</Text>
            <TextInput
              style={styles.input}
              value={formData.firstname}
              onChangeText={(t) => setFormData({ ...formData, firstname: t })}
              placeholder="Prénom"
            />

            <Text style={styles.inputLabel}>Nom *</Text>
            <TextInput
              style={styles.input}
              value={formData.lastname}
              onChangeText={(t) => setFormData({ ...formData, lastname: t })}
              placeholder="Nom"
            />

            <Text style={styles.inputLabel}>Téléphone * (ex: 655123456)</Text>
            <View style={styles.phoneInputContainer}>
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(t) => {
                  // Clean the input: remove leading 0, keep only digits, limit to 9
                  const cleaned = cleanPhoneInput(t);
                  setFormData({ ...formData, phone: cleaned });
                }}
                placeholder="655123456"
                keyboardType="phone-pad"
                maxLength={9}
              />
              {formData.phone && (
                <Text style={styles.phoneFormatHint}>
                  Format: {formatPhoneForDisplay(formData.phone)}
                </Text>
              )}
            </View>

            <Text style={styles.inputLabel}>Email *</Text>
            <TextInput
              style={styles.input}
              value={formData.email}
              onChangeText={(t) => setFormData({ ...formData, email: t })}
              placeholder="email@exemple.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>Mot de passe *</Text>
            <TextInput
              style={styles.input}
              value={formData.password}
              onChangeText={(t) => setFormData({ ...formData, password: t })}
              placeholder="Mot de passe"
              secureTextEntry
            />

            <Text style={styles.inputLabel}>Code PIN *</Text>
            <TextInput
              style={styles.input}
              value={formData.pin}
              onChangeText={(t) => setFormData({ ...formData, pin: t })}
              placeholder="Code PIN (4 chiffres)"
              keyboardType="numeric"
              maxLength={4}
            />

            <Text style={styles.inputLabel}>Montant Inscription (FCFA)</Text>
            <TextInput
              style={styles.input}
              value={formData.registrationAmount}
              onChangeText={(t) => setFormData({ ...formData, registrationAmount: t })}
              placeholder="10000"
              keyboardType="numeric"
            />
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={createMemberDesktop.isPending}
            >
              {createMemberDesktop.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.saveButtonText}>Créer Membre</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
        <TransactionConfirmationModal
          visible={showConfirmation}
          data={confirmationData}
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirmation(false)}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const EditMemberModal = ({ visible, onClose, member, onShowResult }: { visible: boolean; onClose: () => void; member: Member | null; onShowResult?: (type: 'success' | 'error', title: string, message: string) => void }) => {
  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    telephone: ""
  });

  React.useEffect(() => {
    if (member) {
      setFormData({
        firstname: member.firstname || "",
        lastname: member.lastname || "",
        telephone: member.phone || "" // Mapped correctly from phone to telephone for form
      });
    }
  }, [member]);

  const updateMember = useUpdateMemberBasicInfo();

  const handleSave = async () => {
    if (!member) return;
    try {
      // Format the phone number with +237 prefix
      const formattedPhone = formatPhoneForAPI(formData.telephone);

      await updateMember.mutateAsync({
        id: member.id,
        firstname: formData.firstname,
        lastname: formData.lastname,
        phone: formattedPhone // Send formatted phone
      });
      onClose();
      if (onShowResult) onShowResult('success', "Succès", "Informations mises à jour avec succès.");
    } catch (error: any) {
      if (onShowResult) {
        onShowResult('error', "Erreur", error?.userFriendlyMessage || "Impossible de mettre à jour le membre.");
      } else {
        Alert.alert("Erreur", "Impossible de mettre à jour");
      }
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Modifier Membre</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <Text style={styles.inputLabel}>Prénom</Text>
              <TextInput
                style={styles.input}
                value={formData.firstname}
                onChangeText={(t) => setFormData({ ...formData, firstname: t })}
              />

              <Text style={styles.inputLabel}>Nom</Text>
              <TextInput
                style={styles.input}
                value={formData.lastname}
                onChangeText={(t) => setFormData({ ...formData, lastname: t })}
              />

              <Text style={styles.inputLabel}>Téléphone</Text>
              <View style={styles.phoneInputContainer}>
                <TextInput
                  style={styles.input}
                  value={formData.telephone}
                  onChangeText={(t) => {
                    const cleaned = cleanPhoneInput(t);
                    setFormData({ ...formData, telephone: cleaned });
                  }}
                  placeholder="655123456"
                  keyboardType="phone-pad"
                  maxLength={9}
                />
                {formData.telephone && (
                  <Text style={styles.phoneFormatHint}>
                    Format: {formatPhoneForDisplay(formData.telephone)}
                  </Text>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}
                disabled={updateMember.isPending}
              >
                {updateMember.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.saveButtonText}>Enregistrer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// --- Main Screen ---

export default function MembersManagementScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { data: members, isLoading, refetch } = useAllMembers();

  const [searchText, setSearchText] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: 'success' | 'error';
    title: string;
    message: string;
  }>({ visible: false, type: 'success', title: '', message: '' });

  const showResult = (type: 'success' | 'error', title: string, message: string) => {
    setResultModal({ visible: true, type, title, message });
  };

  const filteredMembers = useMemo(() => {
    if (!members) return [];

    // Filter based on search text
    let result = members;
    if (searchText) {
      const lowerSearch = searchText.toLowerCase();
      result = members.filter(m =>
        (m.firstname?.toLowerCase() || "").includes(lowerSearch) ||
        (m.lastname?.toLowerCase() || "").includes(lowerSearch) ||
        (m.phone || "").includes(lowerSearch) ||
        (m.email?.toLowerCase() || "").includes(lowerSearch)
      );
    }

    // Sort alphabetically by firstname then lastname
    return result.sort((a, b) => {
      const nameA = `${(a.firstname || "").toLowerCase()} ${(a.lastname || "").toLowerCase()}`.trim();
      const nameB = `${(b.firstname || "").toLowerCase()} ${(b.lastname || "").toLowerCase()}`.trim();
      return nameA.localeCompare(nameB, 'fr');
    });
  }, [members, searchText]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScreenHeader
        title="Gestion des Membres"
        colors={[COLORS.primary, "#3A86FF"]}
        rightComponent={
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        }
      />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher (nom, téléphone...)"
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor={COLORS.textLight}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement des membres...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredMembers}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <MemberCard
              member={item}
              onPress={() => setEditingMember(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshing={isLoading}
          onRefresh={refetch}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color={COLORS.textLight} />
              <Text style={styles.emptyText}>Aucun membre trouvé</Text>
            </View>
          }
        />
      )}

      {/* Modals */}
      <AddMemberModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={refetch}
        onShowResult={showResult}
      />
      {editingMember && (
        <EditMemberModal
          visible={!!editingMember}
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onShowResult={showResult}
        />
      )}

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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
    color: COLORS.text,
  },
  addButton: {
    backgroundColor: "rgba(255,255,255,0.2)",
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  listContent: {
    padding: SPACING.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: SPACING.md,
    color: COLORS.textSecondary,
  },
  memberCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  memberCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  avatarText: {
    color: "white",
    fontSize: FONT_SIZES.lg,
    fontWeight: "bold",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.text,
  },
  memberPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  memberEmail: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textLight,
  },
  memberCardRight: {
    alignItems: "flex-end",
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    marginTop: SPACING.md,
    color: COLORS.textLight,
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingBottom: 40,
    maxHeight: "90%",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: COLORS.text,
  },
  modalForm: {
    marginTop: SPACING.md,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
    marginTop: SPACING.md,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  modalFooter: {
    flexDirection: "row",
    gap: SPACING.md,
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  cancelButton: {
    flex: 1,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  saveButton: {
    flex: 2,
    padding: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "600",
  },
  photoSelectorContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.background,
    alignSelf: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    alignItems: 'center',
  },
  photoPlaceholderText: {
    fontSize: 10,
    color: COLORS.textLight,
    marginTop: 2,
  },
  photoAddBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.primary,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  phoneInputContainer: {
    marginBottom: SPACING.md,
  },
  phoneFormatHint: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    marginTop: SPACING.xs,
    fontStyle: 'italic',
    marginLeft: SPACING.sm,
  },
});
