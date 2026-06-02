/**
 * Centralized API Error Handler
 * Provides consistent error messages across the application
 */

// ──────────────────────────────────────────────────────────────
// Liste des mots-clés techniques à ne JAMAIS afficher à l'utilisateur
// ──────────────────────────────────────────────────────────────
const TECHNICAL_KEYWORDS = [
  'SQLSTATE', 'SQLException', 'NullPointerException', 'QueryException',
  'integrity constraint', 'foreign key', 'Illuminate\\', 'Exception:',
  'stack trace', 'Traceback', 'undefined method', 'Call to undefined',
  'SQLCODE', 'ERROR 1', 'Syntax error in SQL', 'Internal Server Error',
  'org.springframework', 'java.lang', 'javax.', 'com.mysql',
  'PDOException', 'Doctrine\\', 'Hibernate', 'JPA',
  'Connection refused', 'ECONNREFUSED',
  'at line', 'ORA-', 'pg_query', 'pg_exec',
];

/**
 * Retourne un message générique lisible selon le code HTTP
 */
export const getFriendlyMessageByStatus = (statusCode?: number): string => {
  switch (statusCode) {
    case 400: return "Les données envoyées sont incorrectes. Vérifiez les informations saisies.";
    case 401: return "Votre session a expiré. Veuillez vous reconnecter.";
    case 403: return "Vous n'avez pas les permissions pour effectuer cette action.";
    case 404: return "La ressource demandée est introuvable.";
    case 409: return "Cette opération est en conflit avec un enregistrement existant.";
    case 422: return "Les données fournies ne sont pas valides.";
    case 429: return "Trop de requêtes. Veuillez patienter quelques instants.";
    case 500: return "Une erreur est survenue côté serveur. Veuillez réessayer plus tard.";
    case 502: return "Le serveur est temporairement indisponible.";
    case 503: return "Le service est temporairement indisponible. Réessayez dans quelques instants.";
    default: return "Une erreur inattendue est survenue. Veuillez réessayer.";
  }
};

/**
 * Nettoie un message backend avant de l'afficher à l'utilisateur.
 * Si le message contient des termes techniques, retourne un message générique.
 * @param raw - Message brut venant du backend
 * @param statusCode - Code HTTP de la réponse
 */
export const sanitizeBackendMessage = (raw: string | undefined | null, statusCode?: number): string => {
  if (!raw || typeof raw !== 'string' || raw.trim().length < 3) {
    return getFriendlyMessageByStatus(statusCode);
  }

  const lowerRaw = raw.toLowerCase();
  const isTechnical = TECHNICAL_KEYWORDS.some(kw => lowerRaw.includes(kw.toLowerCase()));

  if (isTechnical) {
    // Log le message technique pour les développeurs
    console.warn(`[SANITIZED] Message technique masqué (status ${statusCode}):`, raw);
    return getFriendlyMessageByStatus(statusCode);
  }

  // Tronquer les messages trop longs (> 200 chars = probablement technique)
  if (raw.length > 200) {
    console.warn(`[SANITIZED] Message trop long masqué (status ${statusCode}):`, raw);
    return getFriendlyMessageByStatus(statusCode);
  }

  return raw.trim();
};

export interface ApiError {
    message: string;
    statusCode?: number;
    data?: any;
}

/**
 * Handle API errors and return user-friendly messages
 * @param error - Error object from API call
 * @returns User-friendly error message
 */
export const handleApiError = (error: any): string => {
    if (error.response) {
        // Server responded with an error status
        const message = error.response.data?.message || error.response.data?.error || error.response.data?.detail;
        if (message) return message;

        // Sanitize the message before returning it
        const status = error.response.status;
        if (message) return sanitizeBackendMessage(message, status);
        return getFriendlyMessageByStatus(status);
    } else if (error.request) {
        // Request was made but no response received
        return "Pas de réponse du serveur. Vérifiez votre connexion internet.";
    } else {
        // Something else happened
        return error.message || "Une erreur inattendue s'est produite.";
    }
};

/**
 * Extract API error object with all details
 * @param error - Error object from API call
 * @returns Structured error object
 */
export const extractApiError = (error: any): ApiError => {
    return {
        message: handleApiError(error),
        statusCode: error.response?.status,
        data: error.response?.data,
    };
};

/**
 * Check if error is an authentication error (401)
 */
export const isAuthError = (error: any): boolean => {
    return error.response?.status === 401;
};

/**
 * Check if error is a permission error (403)
 */
export const isPermissionError = (error: any): boolean => {
    return error.response?.status === 403;
};

/**
 * Check if error is a network error
 */
export const isNetworkError = (error: any): boolean => {
    return !!error.request && !error.response;
};

/**
 * Handle API error and display toast notification
 * @param error - Error object from API call
 * @param customMessage - Optional custom message to override default
 */
export const handleApiErrorWithToast = (error: any, customMessage?: string): void => {
    // Import showToast dynamically to avoid circular dependencies
    const { showToast } = require('./toast');

    const userMessage = customMessage || handleApiError(error);

    // Show toast notification to user
    showToast({
        type: 'error',
        text1: 'Erreur',
        text2: userMessage,
        visibilityTime: 6000,
    });

    // Log technical details to console for debugging
    console.error('API Error Details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        code: error.code,
    });
};
