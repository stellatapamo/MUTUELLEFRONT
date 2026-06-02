// Utilitaires pour formater montants, dates, etc.

/**
 * Formate un montant en CFA (XAF) — version centralisée
 * Remplace les multiples définitions locales dans les screens
 */
export const formatCurrency = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(Number(amount))) return "0 FCFA";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XAF",
    minimumFractionDigits: 0,
  }).format(Number(amount));
};

/**
 * Formate une date pour l'affichage (fr-FR)
 */
export const formatDateSafe = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return "—";
  try {
    return new Date(dateString).toLocaleDateString("fr-FR");
  } catch {
    return "Date invalide";
  }
};

export function formatMoney(amount: number, currency = "FCFA") {
    if (amount === undefined || amount === null) return "-";
    return `${amount.toLocaleString("fr-FR")} ${currency}`;
  }
  
  export function formatDate(date: string | Date, withHour = false) {
    if (!date) return "-";
    const d = new Date(date);
    return withHour
      ? d.toLocaleDateString("fr-FR") + " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("fr-FR");
  }
  
  export function formatPercent(value: number, digits: number = 2) {
    if (value === undefined || value === null) return "-";
    return `${value.toFixed(digits)}%`;
  }

  /**
   * Format phone number for API submission
   * Input: "655123456" or "0655123456" or "+237655123456"
   * Output: "+237655123456"
   */
  export function formatPhoneForAPI(phone: string): string {
    if (!phone) return "";
    
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, "");
    
    // If it starts with 237, keep it as is
    if (cleaned.startsWith("237")) {
      return `+${cleaned}`;
    }
    
    // If it starts with 0, remove it and add 237
    if (cleaned.startsWith("0")) {
      cleaned = cleaned.slice(1);
    }
    
    // Add country code
    return `+237${cleaned}`;
  }

  /**
   * Format phone number for display
   * Input: "+237655123456" or "655123456"
   * Output: "+237 655 123 456"
   */
  export function formatPhoneForDisplay(phone: string): string {
    if (!phone) return "";
    
    // First ensure it's in API format
    const apiFormat = formatPhoneForAPI(phone);
    
    // Remove the + sign and country code for grouping
    const withoutPrefix = apiFormat.replace("+237", "");
    
    // Format as +237 XXXXXXXXX with space after country code
    return `+237 ${withoutPrefix}`;
  }

  /**
   * Clean and validate phone input in real-time
   * Only allows digits, removes leading 0
   * Input: "655123456" or "0655123456"
   * Output: "655123456"
   */
  export function cleanPhoneInput(input: string): string {
    if (!input) return "";
    
    // Remove all non-digit characters
    let cleaned = input.replace(/\D/g, "");
    
    // Remove leading 0 if present
    if (cleaned.startsWith("0")) {
      cleaned = cleaned.slice(1);
    }
    
    // Limit to 9 digits (Cameroon phone numbers)
    cleaned = cleaned.slice(0, 9);
    
    return cleaned;
  }