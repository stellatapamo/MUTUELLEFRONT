import Toast from "react-native-toast-message";

type ToastType = "success" | "error" | "info" | "warning";

interface ShowToastParams {
  type: ToastType;
  text1: string;
  text2?: string;
  visibilityTime?: number;
  position?: "top" | "bottom";
  // tu peux ajouter d'autres props si besoin : autoHide, onHide, etc.
}

export const showToast = (params: ShowToastParams) => {
  const { type, text1, text2, visibilityTime = 5000, position = "top" } = params;

  // Log errors to console for debugging while also showing toast to user
  if (type === "error") {
    console.error(`[ERROR] ${text1}${text2 ? `: ${text2}` : ""}`);
  }

  Toast.show({
    type,
    text1,
    text2,
    visibilityTime,
    position,
    autoHide: true,
  });
};

// ──────────────────────────────────────────────
// Helpers sémantiques (raccourcis)
// ──────────────────────────────────────────────

/**
 * Affiche un toast de succès vert.
 * À utiliser pour les opérations légères (ex: copie, activation).
 * Pour les opérations importantes (dépôt, emprunt...) préférer OperationResultModal.
 */
export const showSuccessToast = (title: string, message?: string, visibilityTime = 4000) => {
  Toast.show({
    type: "success",
    text1: title,
    text2: message,
    visibilityTime,
    position: "top",
    autoHide: true,
  });
};

/**
 * Affiche un toast d'erreur rouge avec un message déjà sanitisé.
 */
export const showErrorToast = (title: string, message?: string, visibilityTime = 5000) => {
  console.error(`[ERROR TOAST] ${title}${message ? `: ${message}` : ""}`);
  Toast.show({
    type: "error",
    text1: title,
    text2: message,
    visibilityTime,
    position: "top",
    autoHide: true,
  });
};