import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";
import { formatCurrency } from "../../utils/formatters";

export interface MemberSavings {
  id: string;
  numero_membre: string;
  nom_complet: string;
  email: string;
  statut: string;
  total_epargne: number;
  total_depots: number;
  total_retraits: number;
  nombre_transactions: number;
  derniere_transaction?: string;
}

interface MemberSavingsCardProps {
  member: MemberSavings;
  onPress: () => void;
  onAddSaving: () => void;
  onRemoveSaving: () => void;
  isReadOnly?: boolean;
}

const getSavingsLevelColor = (total: number): string => {
  if (total >= 100000) return COLORS.success;
  if (total >= 50000) return COLORS.warning;
  return COLORS.primary;
};

export const MemberSavingsCard = ({
  member,
  onPress,
  onAddSaving,
  onRemoveSaving,
  isReadOnly = false,
}: MemberSavingsCardProps) => {
  const color = getSavingsLevelColor(member.total_epargne);

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: color }]}>
          <Text style={styles.avatarText}>
            {member.nom_complet
              .split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
              .toUpperCase()}
          </Text>
        </View>
 
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{member.nom_complet}</Text>
          <Text style={styles.memberNumber}>{member.numero_membre}</Text>
          <Text style={styles.memberEmail} numberOfLines={1}>
            {member.email}
          </Text>
        </View>
 
        {!isReadOnly && (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: COLORS.error }]}
              onPress={(e) => {
                e.stopPropagation();
                onRemoveSaving();
              }}
            >
              <Ionicons name="remove" size={18} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: COLORS.primary }]}
              onPress={(e) => {
                e.stopPropagation();
                onAddSaving();
              }}
            >
              <Ionicons name="add" size={18} color="white" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Amounts */}
      <View style={styles.amountsSection}>
        <Text style={styles.amountLabel}>Épargne totale</Text>
        <Text style={[styles.amountTotal, { color }]}>
          {formatCurrency(member.total_epargne)}
        </Text>
        <View style={styles.amountRow}>
          <View style={styles.amountInlineItem}>
            <Ionicons name="arrow-up" size={14} color={COLORS.success} />
            <Text style={styles.amountInlineText}>{formatCurrency(member.total_depots)}</Text>
          </View>
          <View style={styles.amountInlineItem}>
            <Ionicons name="arrow-down" size={14} color={COLORS.error} />
            <Text style={styles.amountInlineText}>{formatCurrency(member.total_retraits)}</Text>
          </View>
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBadge}>
          <Ionicons name="swap-horizontal" size={12} color={COLORS.textSecondary} />
          <Text style={styles.statText}>
            {member.nombre_transactions} transaction
            {member.nombre_transactions > 1 ? "s" : ""}
          </Text>
        </View>
        {member.derniere_transaction && (
          <View style={styles.statBadge}>
            <Ionicons name="time" size={12} color={COLORS.textSecondary} />
            <Text style={styles.statText}>
              Dernière:{" "}
              {new Date(member.derniere_transaction).toLocaleDateString("fr-FR")}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "white",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderLeftWidth: 4,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.sm + 2,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "white",
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.bold,
  },
  memberInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  memberName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
  },
  memberNumber: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  memberEmail: {
    fontSize: 10,
    color: COLORS.textLight,
    marginTop: 1,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  amountsSection: {
    marginBottom: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  amountLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  amountTotal: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.bold,
    marginBottom: SPACING.xs,
  },
  amountRow: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  amountInlineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  amountInlineText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: FONT_WEIGHTS.medium,
  },
  statsRow: {
    flexDirection: "row",
    gap: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
});
