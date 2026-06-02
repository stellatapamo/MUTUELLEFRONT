import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { formatCurrency } from "../../utils/formatters";
import { MemberSavings } from "./MemberSavingsCard"; // Or wherever defined
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

const { height } = Dimensions.get("window");

interface SavingsOperationModalProps {
  visible: boolean;
  savingType: "DEPOT" | "RETRAIT";
  member: MemberSavings | null;
  tresor: number;
  loadingData?: boolean;
  onClose: () => void;
  onSubmit: (amount: number, notes: string) => void;
}

export default function SavingsOperationModal({
  visible,
  savingType,
  member,
  tresor,
  loadingData = false,
  onClose,
  onSubmit,
}: SavingsOperationModalProps) {
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (visible) {
      setAmount("");
      setNotes("");
    }
  }, [visible]);

  if (!member) return null;

  const handleSubmit = () => {
    onSubmit(Number(amount), notes);
  };

  const requested = Number(amount) || 0;
  const isInvalid = !amount.trim() || isNaN(requested) || requested <= 0;

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <BlurView intensity={20} style={StyleSheet.absoluteFillObject} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { maxHeight: height * 0.9 }]}>
          <LinearGradient
            colors={savingType === "RETRAIT" ? [COLORS.error, "#EF4444"] : ["#B5179E", "#A855F7"]}
            style={styles.modalHeader}
          >
            <Text style={styles.modalTitle}>
              Nouveau {savingType === "RETRAIT" ? "Retrait" : "Dépôt"} d&apos;Épargne
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.memberInfoSection}>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberAvatarText}>
                  {member.nom_complet.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.memberModalName}>{member.nom_complet}</Text>
                <Text style={styles.memberModalMeta}>ID: {member.id}</Text>
                <Text style={styles.memberModalEpargne}>Épargne: {formatCurrency(member.total_epargne)}</Text>
              </View>
            </View>

            {loadingData && (
              <View style={{ alignItems: "center", marginVertical: SPACING.sm }}>
                <ActivityIndicator color="#B5179E" />
              </View>
            )}

            <View style={styles.formSection}>
              {savingType === "RETRAIT" && (
                <View style={[styles.infoBanner, (requested > member.total_epargne) && { borderColor: COLORS.error, backgroundColor: COLORS.error + "10" }]}>
                  <Text style={[styles.infoText, requested > member.total_epargne && { color: COLORS.error }]}>
                    {requested > member.total_epargne ? "⚠️" : "👤"} Votre épargne actuelle : {formatCurrency(member.total_epargne)}
                  </Text>
                  <Text style={styles.infoHint}>
                    (Vous ne pouvez pas retirer un montant supérieur à votre mise)
                  </Text>
                </View>
              )}

              <Text style={styles.inputLabel}>Montant du {savingType === "RETRAIT" ? "retrait" : "dépôt"} *</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                placeholder="Montant en FCFA"
                keyboardType="numeric"
                placeholderTextColor={COLORS.textLight}
              />

              <Text style={styles.inputLabel}>Notes (optionnel)</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Notes sur cette opération..."
                multiline
                numberOfLines={3}
                placeholderTextColor={COLORS.textLight}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={onClose}>
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.confirmBtn,
                  savingType === "RETRAIT" && { backgroundColor: COLORS.error },
                  isInvalid && { opacity: 0.5 },
                ]}
                onPress={handleSubmit}
                disabled={isInvalid}
              >
                <Text style={styles.confirmBtnText}>Continuer</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContainer: { backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.xxl, height: "85%", width: "94%", overflow: "hidden" },
  modalHeader: { padding: SPACING.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold, color: "white" },
  modalBody: { flex: 1, padding: SPACING.lg },
  memberInfoSection: { flexDirection: "row", alignItems: "center", gap: SPACING.md, marginBottom: SPACING.md },
  memberAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#B5179E20", justifyContent: "center", alignItems: "center" },
  memberAvatarText: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: "#B5179E" },
  memberModalName: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text },
  memberModalMeta: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  memberModalEpargne: { fontSize: FONT_SIZES.xs, color: COLORS.success, fontWeight: FONT_WEIGHTS.semibold },
  formSection: { marginBottom: SPACING.lg },
  inputLabel: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.text, marginBottom: SPACING.xs, marginTop: SPACING.sm },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2, fontSize: FONT_SIZES.md, color: COLORS.text, backgroundColor: COLORS.surface },
  infoBanner: { backgroundColor: "#EEF2FF", borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: "#E0E7FF" },
  infoText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold, color: COLORS.primary, marginBottom: 2 },
  infoHint: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  modalActions: { flexDirection: "row", gap: SPACING.sm },
  modalBtn: { flex: 1, paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md, alignItems: "center" },
  cancelBtn: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  cancelBtnText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.textSecondary },
  confirmBtn: { backgroundColor: "#B5179E" },
  confirmBtnText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold, color: "white" },
});
