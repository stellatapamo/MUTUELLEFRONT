import React from "react";
import Toast, { BaseToast, ErrorToast, ToastProps } from "react-native-toast-message";

const toastConfig = {
  success: (props: ToastProps) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: "#10b981",     // emerald-500 – vert moderne & apaisant
        backgroundColor: "#ecfdf5",     // fond très léger vert
        borderLeftWidth: 8,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      contentContainerStyle={{ paddingHorizontal: 15, paddingVertical: 12 }}
      text1Style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#065f46",               // vert foncé pour le titre
      }}
      text2Style={{
        fontSize: 14,
        color: "#374151",               // gray-700 – neutre et lisible
      }}
    />
  ),

  error: (props: ToastProps) => (
    <ErrorToast
      {...props}
      style={{
        borderLeftColor: "#ef4444",     // red-500 – rouge classique mais pas trop criard
        backgroundColor: "#fef2f2",
        borderLeftWidth: 8,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      contentContainerStyle={{ paddingHorizontal: 15, paddingVertical: 12 }}
      text1Style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#991b1b",               // rouge foncé plus élégant
      }}
      text2Style={{
        fontSize: 14,
        color: "#374151",
      }}
    />
  ),

  warning: (props: ToastProps) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: "#f59e0b",     // amber-500
        backgroundColor: "#fffbeb",
        borderLeftWidth: 8,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      contentContainerStyle={{ paddingHorizontal: 15, paddingVertical: 12 }}
      text1Style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#92400e",
      }}
      text2Style={{
        fontSize: 14,
        color: "#374151",
      }}
    />
  ),

  info: (props: ToastProps) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: "#3b82f6",     // blue-500 – proche du brand bleu
        backgroundColor: "#eff6ff",
        borderLeftWidth: 8,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      contentContainerStyle={{ paddingHorizontal: 15, paddingVertical: 12 }}
      text1Style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#1e40af",               // bleu plus foncé pour cohérence charte
      }}
      text2Style={{
        fontSize: 14,
        color: "#374151",
      }}
    />
  ),
};

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toast config={toastConfig} />
    </>
  );
}