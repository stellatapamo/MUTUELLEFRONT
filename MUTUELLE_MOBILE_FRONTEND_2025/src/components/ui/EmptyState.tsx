import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

interface EmptyStateProps {
  type?: "empty" | "error" | "loading";
  icon?: string;
  title: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  accentColor?: string;
}

export const EmptyState = ({
  type = "empty",
  icon,
  title,
  message,
  onRetry,
  retryLabel = "Réessayer",
  accentColor,
}: EmptyStateProps) => {
  if (type === "loading") {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={accentColor || COLORS.primary} />
        <Text style={styles.title}>{title}</Text>
      </View>
    );
  }

  const iconName = icon || (type === "error" ? "alert-circle" : "folder-open-outline");
  const iconColor = type === "error" ? COLORS.error : accentColor || COLORS.textLight;

  return (
    <View style={styles.container}>
      <Ionicons name={iconName as any} size={64} color={iconColor} />
      <Text style={[styles.title, type === "error" && { color: COLORS.error }]}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {onRetry && (
        <TouchableOpacity style={[styles.retryButton, accentColor ? { backgroundColor: accentColor } : {}]} onPress={onRetry}>
          <Text style={styles.retryLabel}>{retryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.bold,
    color: COLORS.text,
    textAlign: "center",
    marginTop: SPACING.sm,
  },
  message: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  retryButton: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.md,
  },
  retryLabel: {
    color: "white",
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.semibold,
  },
});
