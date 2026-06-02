import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, FONT_SIZES } from "../../constants/config";
import { ScreenHeader } from "../../components/ui";

export default function RefundsManagementScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Gestion des Remboursements" />
      <View style={styles.content}>
        <Ionicons name="wallet" size={48} color={COLORS.primary} />
        <Text style={styles.title}>🚧 Page en développement</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
});