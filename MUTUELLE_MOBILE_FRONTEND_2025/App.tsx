import React, { useEffect } from "react";
import { ThemeProvider } from "./src/context/ThemeContext";
import { AuthProvider } from "./src/context/AuthContext";
import { AppProvider } from "./src/context/AppContext";
import { PinProvider } from "./src/context/PinContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AppNavigator";
import { StatusBar } from "expo-status-bar";
import ToastProvider from "./src/providers/ToastProvider";
import { LogBox } from "react-native";
import Toast from "react-native-toast-message";

// 🚀 Suppress LogBox (Red/Yellow overlays) and redirect Javascript errors to Toast
LogBox.ignoreAllLogs();

const globalAny = global as any;
const originalErrorHandler = globalAny.ErrorUtils?.getGlobalHandler();

if (globalAny.ErrorUtils) {
  globalAny.ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
    console.error("Global Error Caught:", error);

    // Redirect to UI Toast
    Toast.show({
      type: "error",
      text1: isFatal ? "Erreur Fatale" : "Erreur Application",
      text2: error?.message || "Une erreur inattendue est survenue.",
      autoHide: true,
      visibilityTime: 5000,
    });

    // Still let the original handler run (logs to terminal, etc.)
    if (originalErrorHandler) {
      originalErrorHandler(error, isFatal);
    }
  });
}

const queryClient = new QueryClient();


export default function App() {

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppProvider>
            <PinProvider>
              <ToastProvider>
                <NavigationContainer>
                  <StatusBar style="dark" />
                  <AppNavigator />
                </NavigationContainer>
              </ToastProvider>
            </PinProvider>
          </AppProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}