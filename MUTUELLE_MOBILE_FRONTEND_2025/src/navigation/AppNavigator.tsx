import React, { useEffect } from "react";
import { useAuthContext } from "../context/AuthContext";
import { usePinContext } from "../context/PinContext";
import AuthNavigator from "./AuthNavigator";
import MemberNavigator from "./MemberNavigator";
import AdminNavigator from "./AdminNavigator";
import PinScreen from "../screens/auth/PinScreen";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { COLORS } from "../constants/config";
import { registerForPushNotificationsAsync } from "../services/pushNotifications.service";

/**
 * AppNavigator centralise la logique de navigation selon l'état d'authentification et du PIN.
 */
export default function AppNavigator() {
  const { user, isLoading } = useAuthContext();
  const { requirePinSetup, requirePinEntry } = usePinContext();
  const previewToken = "";

  useEffect(() => {
    if (user) {
      const token = registerForPushNotificationsAsync(previewToken);
    }
  }, [user]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Pas d'utilisateur = écrans d'auth
  if (!user) {
    return <AuthNavigator />;
  }

  // Utilisateur connecté : vérifier d'abord les exigences PIN
  // Si PIN requis (setup ou entry), afficher directement sans navigateur
  if (requirePinSetup || requirePinEntry) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <PinScreen mode={requirePinSetup ? "setup" : "enter"} />
      </View>
    );
  }

  // PIN validé → afficher le navigateur principal
  return (
    <View style={{ flex: 1 }}>
      {user.is_administrateur ? <AdminNavigator /> : <MemberNavigator />}
    </View>
  );
}
