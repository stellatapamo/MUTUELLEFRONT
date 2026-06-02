import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PIN_CACHE_KEY = "@mutuelle_pin_cache";

export const usePinCache = () => {
  const [cachedPin, setCachedPin] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Vérifier si un PIN existe en cache au montage
  useEffect(() => {
    const checkPinCache = async () => {
      try {
        const pin = await AsyncStorage.getItem(PIN_CACHE_KEY);
        setCachedPin(pin);
      } catch (error) {
        console.error("Erreur lors de la lecture du cache PIN:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkPinCache();
  }, []);

  // Sauvegarder le PIN en cache
  const savePinToCache = async (pin: string) => {
    try {
      await AsyncStorage.setItem(PIN_CACHE_KEY, pin);
      setCachedPin(pin);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde du PIN en cache:", error);
      throw error;
    }
  };

  // Supprimer le PIN du cache
  const removePinFromCache = async () => {
    try {
      await AsyncStorage.removeItem(PIN_CACHE_KEY);
      setCachedPin(null);
    } catch (error) {
      console.error("Erreur lors de la suppression du PIN du cache:", error);
      throw error;
    }
  };

  // Vérifier si le PIN saisi correspond au PIN en cache
  const validatePinAgainstCache = (pin: string): boolean => {
    return cachedPin !== null && pin === cachedPin;
  };

  return {
    cachedPin,
    isLoading,
    savePinToCache,
    removePinFromCache,
    validatePinAgainstCache,
  };
};
