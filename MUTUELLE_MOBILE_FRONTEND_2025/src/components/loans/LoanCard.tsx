import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS, GOLDEN_THEME } from "../../constants/config";
import { Repayment, LoanStatus } from "../../types/loan.types";
import { formatCurrency } from "../../utils/formatters";
import { ProgressBar, getProgressColor } from "../ui/ProgressBar";

export interface LoanWithStats {
  id: string | number;
  membre_numero: string;
  membre_nom: string;
  membre_email: string;
  montant_emprunte: number;
  montant_total_a_rembourser: number;
  montant_rembourse: number;
  montant_restant: number;
  pourcentage_rembourse: number;
  taux_interet: number;
  statut: LoanStatus;
  statut_display: string;
  session_nom: string;
  date_emprunt: string;
  notes: string;
  remboursements: Repayment[];
  days_since_loan: number;
}

interface LoanCardProps {
  loan: LoanWithStats;
  onPress: () => void;
  onAddRepayment: () => void;
  isReadOnly?: boolean;
}

export const LoanCard = ({ loan, onPress, onAddRepayment, isReadOnly = false }: LoanCardProps) => {
  const statusColor = loan.statut === "REMBOURSE" ? COLORS.success : GOLDEN_THEME.primary;

  const formatDateShort = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("fr-FR");
    } catch {
      return "—";
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: statusColor }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Header */}
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: `${statusColor}18` }]}>
          <Text style={[styles.avatarText, { color: statusColor }]}>
            {loan.membre_nom
              .split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
              .toUpperCase()}
          </Text>
        </View>
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{loan.membre_nom}</Text>
          <Text style={styles.memberMeta}>
            ID: {loan.membre_numero} • {loan.session_nom}
          </Text>
        </View>
        {!isReadOnly && (
          <TouchableOpacity
            style={styles.repaymentAction}
            onPress={(e) => {
              e.stopPropagation();
              onAddRepayment();
            }}
          >
            <LinearGradient
              colors={[GOLDEN_THEME.primary, GOLDEN_THEME.secondary]}
              style={styles.repaymentActionIcon}
            >
              <Ionicons name="cash-outline" size={18} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.divider} />

      {/* Montants */}
      <View style={styles.amountsRow}>
        <View style={styles.amountItem}>
          <Text style={styles.amountLabel}>Emprunté</Text>
          <Text style={styles.amountValue}>{formatCurrency(loan.montant_emprunte)}</Text>
        </View>
        <View style={styles.amountItem}>
          <Text style={styles.amountLabel}>Net Perçu</Text>
          <Text style={[styles.amountValue, { color: GOLDEN_THEME.secondary }]}>
            {formatCurrency(loan.montant_emprunte - loan.montant_emprunte * (loan.taux_interet / 100))}
          </Text>
        </View>
        <View style={styles.amountItem}>
          <Text style={styles.amountLabel}>À Rembourser</Text>
          <Text style={[styles.amountValue, { color: statusColor }]}>
            {formatCurrency(loan.montant_restant)}
          </Text>
        </View>
      </View>

      {/* Progress */}
      <ProgressBar
        progress={loan.pourcentage_rembourse}
        label="Remboursement"
        showLabel
        style={styles.progressContainer}
      />

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Ionicons name="calendar-outline" size={12} color={COLORS.textLight} />
          <Text style={styles.footerText}>{formatDateShort(loan.date_emprunt)}</Text>
        </View>
        <View style={styles.footerItem}>
          <Ionicons name="trending-up" size={12} color={COLORS.textLight} />
          <Text style={styles.footerText}>{loan.taux_interet}% Int.</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "white",
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md + 4,
    borderLeftWidth: 5,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm + 4,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.sm + 4,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.bold,
  },
  memberInfo: {
    flex: 1,
    marginLeft: SPACING.sm + 4,
  },
  memberName: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.bold,
    color: GOLDEN_THEME.text,
  },
  memberMeta: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textLight,
    marginTop: 2,
  },
  repaymentAction: {
    padding: 4,
  },
  repaymentActionIcon: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.sm + 4,
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginBottom: SPACING.sm + 4,
  },
  amountsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: SPACING.sm + 4,
  },
  amountItem: {
    flex: 1,
  },
  amountLabel: {
    fontSize: 10,
    color: COLORS.textLight,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  amountValue: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
  },
  progressContainer: {
    marginBottom: SPACING.sm + 4,
  },
  footer: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  footerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textLight,
  },
});
