import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";
import { formatCurrency } from "../../utils/formatters";
import { ProgressBar, getProgressColor } from "../ui/ProgressBar";

export interface MemberWithProgress {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  isActive: boolean;
  montant_paye: number;
  pourcentage_complete: number;
  is_complete: boolean;
  montant_restant: number;
  isExempt?: boolean;
}

interface SolidarityMemberCardProps {
  member: MemberWithProgress;
  montantAttendu: number;
  onPress: () => void;
}

const getStatusColor = (member: MemberWithProgress): string => {
  if (member.isExempt) return COLORS.info;
  if (member.is_complete) return COLORS.success;
  if (member.montant_paye > 0) return COLORS.warning;
  return COLORS.error;
};

const getStatusIcon = (member: MemberWithProgress): string => {
  if (member.isExempt) return "information-circle";
  if (member.is_complete) return "checkmark-circle";
  if (member.montant_paye > 0) return "time";
  return "alert-circle";
};

export const SolidarityMemberCard = ({
  member,
  montantAttendu,
  onPress,
}: SolidarityMemberCardProps) => {
  const statusColor = getStatusColor(member);

  const getStatusLabel = (): string => {
    if (member.isExempt) return "EXEMPTÉ";
    if (member.is_complete) return "SOLDÉ";
    if (member.montant_paye > 0) return "PARTIEL";
    return "À PAYER";
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          borderLeftColor: statusColor,
          opacity: member.is_complete && !member.isExempt ? 0.9 : 1,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={member.is_complete && !member.isExempt}
    >
      <View style={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarWrapper}>
          <View style={[styles.avatar, { backgroundColor: `${statusColor}18` }]}>
            <Text style={[styles.avatarText, { color: statusColor }]}>
              {((member.firstname[0] || "") + (member.lastname[0] || "")).toUpperCase()}
            </Text>
          </View>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]}>
            <Ionicons name={getStatusIcon(member) as any} size={9} color="white" />
          </View>
        </View>

        {/* Info */}
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>
            {member.firstname} {member.lastname}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.memberId}>ID: {member.id}</Text>
            <View style={styles.dot} />
            <Text style={[styles.statusLabel, { color: statusColor }]}>
              {getStatusLabel()}
            </Text>
          </View>

          {/* Progress */}
          <ProgressBar
            progress={member.pourcentage_complete}
            label="Solidarité"
            showLabel
            style={{ marginTop: SPACING.xs }}
          />

          {!member.isExempt ? (
            <View style={styles.amountsRow}>
              <Text style={styles.amountText}>
                Payé: {formatCurrency(member.montant_paye)}
              </Text>
              {!member.is_complete && (
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[styles.amountText, { fontSize: 9, color: COLORS.textSecondary }]}>
                    Restant
                  </Text>
                  <Text style={[styles.amountText, { color: COLORS.error, fontWeight: FONT_WEIGHTS.semibold, fontSize: 11 }]}>
                    {formatCurrency(member.montant_restant)}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.exemptText}>Inscrit après le début de session</Text>
          )}
        </View>

        {/* Action indicator */}
        {!member.is_complete && !member.isExempt && (
          <View style={[styles.actionIndicator, { backgroundColor: `${COLORS.primary}12`, borderColor: `${COLORS.primary}25` }]}>
            <Ionicons name="card-outline" size={18} color={COLORS.primary} />
          </View>
        )}
        {member.is_complete && !member.isExempt && (
          <View style={[styles.actionIndicator, { backgroundColor: `${COLORS.success}12`, borderColor: `${COLORS.success}25` }]}>
            <Ionicons name="checkmark-done" size={18} color={COLORS.success} />
          </View>
        )}
        {member.isExempt && (
          <View style={[styles.actionIndicator, { backgroundColor: `${COLORS.info}12`, borderColor: `${COLORS.info}25` }]}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.info} />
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
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrapper: {
    position: "relative",
    marginRight: SPACING.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.bold,
  },
  statusDot: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    marginBottom: SPACING.xs,
  },
  memberId: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.textLight,
    marginHorizontal: SPACING.sm,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: FONT_WEIGHTS.bold,
  },
  amountsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACING.xs,
  },
  amountText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  exemptText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    fontStyle: "italic",
  },
  actionIndicator: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.sm,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    marginLeft: SPACING.sm,
  },
});
