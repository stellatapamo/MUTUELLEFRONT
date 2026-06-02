import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

interface ProgressBarProps {
  progress: number; // 0-100
  color?: string;
  height?: number;
  showLabel?: boolean;
  label?: string;
  style?: object;
}

export const getProgressColor = (progress: number = 0): string => {
  if (progress < 25) return "#EF4444"; // Rouge
  if (progress < 50) return "#F97316"; // Orange
  if (progress < 75) return "#EAB308"; // Jaune
  return "#10B981"; // Vert
};

export const ProgressBar = ({
  progress,
  color,
  height = 6,
  showLabel = false,
  label,
  style,
}: ProgressBarProps) => {
  const barColor = color || getProgressColor(progress);
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <View style={style}>
      {(showLabel || label) && (
        <View style={styles.labelRow}>
          {label && <Text style={styles.label}>{label}</Text>}
          {showLabel && (
            <Text style={[styles.percent, { color: barColor }]}>
              {Math.round(clampedProgress)}%
            </Text>
          )}
        </View>
      )}
      <View style={[styles.track, { height }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${clampedProgress}%`,
              backgroundColor: barColor,
              height,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: FONT_WEIGHTS.medium,
  },
  percent: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.bold,
  },
  track: {
    backgroundColor: COLORS.border,
    borderRadius: BORDER_RADIUS.full,
    overflow: "hidden",
  },
  fill: {
    borderRadius: BORDER_RADIUS.full,
  },
});
