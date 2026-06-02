import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";
import { Repayment } from "../../types/loan.types";
import { formatCurrency } from "../../utils/formatters";

interface RepaymentCardProps {
  repayment: Repayment;
}

export const RepaymentCard = ({ repayment }: RepaymentCardProps) => {
  const formatDateShort = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("fr-FR");
    } catch {
      return "—";
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Ionicons name="cash-outline" size={18} color={COLORS.primary} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.memberName}>
            {repayment.emprunt_info?.membre_nom || "Membre inconnu"}
          </Text>
          <Text style={[styles.amount, { color: COLORS.primary }]}>
            {formatCurrency(repayment.montant)}
          </Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.session}>{repayment.session_nom}</Text>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={10} color={COLORS.textLight} />
            <Text style={styles.dateText}>
              {formatDateShort(repayment.date_remboursement)}
            </Text>
          </View>
        </View>
        {repayment.notes && (
          <Text style={styles.notes} numberOfLines={1}>
            {repayment.notes}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.sm + 2,
    backgroundColor: `${COLORS.primary}14`,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  memberName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
    color: COLORS.text,
    flex: 1,
  },
  amount: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.bold,
    marginLeft: SPACING.sm,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  session: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  dateText: {
    fontSize: 10,
    color: COLORS.textLight,
  },
  notes: {
    fontSize: 10,
    color: COLORS.textLight,
    marginTop: 4,
    fontStyle: "italic",
  },
});
