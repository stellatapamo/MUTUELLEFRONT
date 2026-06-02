import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from "../../constants/config";

interface MemberAvatarProps {
  firstName: string;
  lastName: string;
  size?: number;
  color?: string;
  fontSize?: number;
}

export const MemberAvatar = ({
  firstName,
  lastName,
  size = 44,
  color = COLORS.primary,
  fontSize,
}: MemberAvatarProps) => {
  const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  const textSize = fontSize || size * 0.38;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `${color}18`,
        },
      ]}
    >
      <Text style={[styles.text, { color, fontSize: textSize }]}>{initials}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontWeight: FONT_WEIGHTS.bold,
  },
});
