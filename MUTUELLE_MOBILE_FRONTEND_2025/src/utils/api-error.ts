/**
 * Utility to extract a human-readable error message from an Axios error response.
 * Supports various backend formats (errors array, object, simple message).
 */
export const getErrorMessage = (error: any, fallback: string = "Une erreur est survenue"): string => {
    if (!error) return fallback;

    // 1. Check for custom interceptor fields (axiosInstance.ts adds userFriendlyMessage)
    if (error.userFriendlyMessage) {
        return error.userFriendlyMessage;
    }

    // 2. Check for response data (direct axios error or custom error.data)
    const data = error.response?.data || error.data;
    if (!data) return error.message || error.originalError || fallback;

    // 3. Case: Backend returns an "errors" array or object
    if (data.errors) {
        if (Array.isArray(data.errors)) {
            return data.errors.join("\n");
        }
        if (typeof data.errors === "object") {
            return Object.entries(data.errors)
                .map(([field, messages]) => {
                    const msg = Array.isArray(messages) ? messages.join(", ") : messages;
                    return `${field}: ${msg}`;
                })
                .join("\n");
        }
        if (typeof data.errors === "string") {
            return data.errors;
        }
    }

    // 4. Case: Backend returns a single "message" field
    if (data.message) {
        return data.message;
    }

    // 5. Case: Plain object response that might be the error body itself
    if (typeof data === "object") {
        const messages = Object.values(data)
            .filter(v => typeof v === "string")
            .join("\n");
        if (messages) return messages;
    }

    // 6. Fallback
    return fallback;
};
