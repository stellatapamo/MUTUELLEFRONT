import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { formatCurrency } from "../../utils/formatters";
import { MemberSavings } from "../../components/savings/MemberSavingsCard"; // Or wherever it is defined
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

const { height } = Dimensions.get("window");

interface MemberDetailModalProps {
  visible: boolean;
  member: MemberSavings | null;
  memberFinance: any;
  onClose: () => void;
  onAddDeposit: (member: MemberSavings) => void;
  onAddWithdrawal: (member: MemberSavings) => void;
  isReadOnly?: boolean;
}

export default function MemberDetailModal({
  visible,
  member,
  memberFinance,
  onClose,
  onAddDeposit,
  onAddWithdrawal,
  isReadOnly = false,
}: MemberDetailModalProps) {
  if (!member) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <BlurView intensity={20} style={StyleSheet.absoluteFillObject} pointerEvents="none" />
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <LinearGradient colors={["#B5179E", "#A855F7"]} style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Détail Épargne</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </LinearGradient>
          
          <ScrollView style={styles.modalBody}>
            <View style={{ height: SPACING.sm }} />
            <View style={styles.memberInfoSection}>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberAvatarText}>
                  {member.nom_complet.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.memberModalName}>{member.nom_complet}</Text>
                <Text style={styles.memberModalMeta}>{member.numero_membre}</Text>
              </View>
            </View>

            <View style={styles.resumeCard}>
              {[
                { label: "Épargne versée", value: formatCurrency(memberFinance?.epargne?.epargne_totale ?? member.total_epargne), color: COLORS.text },
                { label: "Intérêts générés", value: formatCurrency(memberFinance?.epargne?.montant_interets_separe ?? 0), color: COLORS.success },
              ].map((item) => (
                <View key={item.label} style={styles.resumeItem}>
                  <Text style={styles.resumeLabel}>{item.label}</Text>
                  <Text style={[styles.resumeValue, { color: item.color }]}>{item.value}</Text>
                </View>
              ))}
              <View style={[styles.resumeItem, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.sm, marginTop: SPACING.xs }]}>
                <Text style={[styles.resumeLabel, { fontWeight: FONT_WEIGHTS.bold }]}>Total (Ép + Int)</Text>
                <Text style={[styles.resumeValue, { color: "#B5179E", fontSize: FONT_SIZES.lg + 2, fontWeight: FONT_WEIGHTS.heavy }]}>
                  {formatCurrency(
                    (memberFinance?.epargne?.epargne_totale ?? member.total_epargne) +
                    (memberFinance?.epargne?.montant_interets_separe ?? 0)
                  )}
                </Text>
              </View>
              <View style={styles.resumeItem}>
                <Text style={styles.resumeLabel}>Transactions</Text>
                <Text style={styles.resumeValue}>{member.nombre_transactions}</Text>
              </View>
            </View>

            {!isReadOnly && (
              <>
                <TouchableOpacity
                  style={[styles.actionDetailBtn, { backgroundColor: "#B5179E" }]}
                  onPress={() => { onClose(); onAddDeposit(member); }}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.actionDetailBtnText}>Ajouter un dépôt</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionDetailBtn, { backgroundColor: COLORS.error, marginTop: SPACING.sm }]}
                  onPress={() => { onClose(); onAddWithdrawal(member); }}
                >
                  <Ionicons name="remove" size={20} color="white" />
                  <Text style={styles.actionDetailBtnText}>Effectuer un retrait</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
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
  resumeCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md },
  resumeItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: SPACING.xs },
  resumeLabel: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  resumeValue: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text },
  actionDetailBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: SPACING.md, borderRadius: BORDER_RADIUS.md, gap: 8 },
  actionDetailBtnText: { color: "white", fontWeight: FONT_WEIGHTS.bold, fontSize: FONT_SIZES.sm },
});
