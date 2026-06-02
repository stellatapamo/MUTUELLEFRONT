import React from "react";
import { View, Text, StyleSheet, Platform, TouchableOpacity } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../../constants/config";

// On peut utiliser la prop "descriptors" et "state" de React Navigation 
// pour constuire notre tabBar personnalisé.

export const TabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.tabBarContainer, { paddingBottom: insets.bottom, height: Platform.OS === "android" ? 55 + insets.bottom : 60 + insets.bottom }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
            ? options.title
            : route.name;

        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: "tabLongPress",
            target: route.key,
          });
        };

        const getIconName = () => {
          switch (route.name) {
            case "Acceuil":
            case "Accueil":
              return isFocused ? "home" : "home-outline";
            case "Bilan":
              return isFocused ? "bar-chart" : "bar-chart-outline";
            case "Renflouement":
              return isFocused ? "refresh-circle" : "refresh-circle-outline";
            case "Historique":
              return isFocused ? "time" : "time-outline";
            case "ParamètresAdmin":
            case "Paramètres":
              return isFocused ? "settings" : "settings-outline";
            default:
              return "help-outline";
          }
        };

        return (
          <TouchableOpacity
            key={index}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={(options as any).tabBarAccessibilityLabel}
            testID={(options as any).tabBarTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tabItem}
            activeOpacity={0.7}
          >
            <View style={styles.iconWrapper}>
              {isFocused && <View style={styles.activeIndicator} />}
              <Ionicons
                name={getIconName() as any}
                size={22}
                color={isFocused ? COLORS.primary : COLORS.textSecondary}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: isFocused ? COLORS.primary : COLORS.textSecondary, fontWeight: isFocused ? "600" : "400" },
              ]}
            >
              {typeof label === "string" ? label : route.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: Platform.OS === "android" ? 0 : SPACING.md,
    right: Platform.OS === "android" ? 0 : SPACING.md,
    flexDirection: "row",
    backgroundColor: COLORS.background,
    borderRadius: Platform.OS === "android" ? 0 : BORDER_RADIUS.xl,
    borderTopWidth: Platform.OS === "android" ? 1 : 0,
    borderTopColor: COLORS.border,
    borderWidth: Platform.OS === "android" ? 0 : 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadowDark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: Platform.OS === "android" ? 0 : 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xs,
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
    height: 32,
    position: "relative",
  },
  activeIndicator: {
    position: "absolute",
    top: -8,
    width: 32,
    height: 3,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  tabLabel: {
    fontSize: 10,
    textAlign: "center",
    marginTop: 2,
    letterSpacing: 0.5,
  },
});
