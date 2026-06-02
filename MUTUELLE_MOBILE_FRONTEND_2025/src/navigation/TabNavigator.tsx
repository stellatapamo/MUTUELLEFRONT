import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View, Text, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  FONT_SIZES,
} from "../constants/config";
import { useAuthContext } from "../context/AuthContext";

// Screens
import AdminDashboardScreen from "../screens/admin/AdminDashboardScreen";
import SettingsScreen from "../screens/admin/SettingsScreen";
import RenflouementScreen from "../screens/admin/RenflouementScreen";
import MemberDashboardScreen from "../screens/member/MemberDashboardScreen";
import MemberHistoryScreen from "../screens/member/MemberHistoryScreen";
import MemberSettingsScreen from "../screens/member/MemberSettingsScreen";
import ChatbotFAB from "../components/ChatbotFAB";
import { TabBar } from "../components/ui";

const Tab = createBottomTabNavigator();
export default function TabNavigator() {
  const { user } = useAuthContext();

  const commonScreenOptions = {
    headerShown: false,
  };

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        initialRouteName={user?.is_administrateur ? "Acceuil" : "Accueil"}
        screenOptions={commonScreenOptions}
        tabBar={(props) => <TabBar {...props} />}
      >
        {user?.is_administrateur ? (
          // 👑 NAVIGATION ADMIN (3 onglets)
          <>
            <Tab.Screen
              name="Acceuil"
              component={AdminDashboardScreen}
              options={{
                title: "Acceuil",
              }}
            />
            <Tab.Screen
              name="Renflouement"
              component={RenflouementScreen}
              options={{
                title: "Renflouement",
              }}
            />
            <Tab.Screen
              name="ParamètresAdmin"
              component={SettingsScreen}
              options={{
                title: "Paramètres",
              }}
            />
          </>
        ) : (
          // 👤 NAVIGATION MEMBRE (3 onglets)
          <>
            <Tab.Screen
              name="Accueil"
              component={MemberDashboardScreen}
              options={{
                title: "Acceuil",
              }}
            />
            <Tab.Screen
              name="Historique"
              component={MemberHistoryScreen}
              options={{
                title: "Historique",
              }}
            />
            <Tab.Screen
              name="Paramètres"
              component={MemberSettingsScreen}
              options={{
                title: "Paramètres",
              }}
            />
          </>
        )}
      </Tab.Navigator>
      <ChatbotFAB />
    </View>
  );
}
