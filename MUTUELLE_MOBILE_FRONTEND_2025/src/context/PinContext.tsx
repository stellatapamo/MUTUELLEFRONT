import React, { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useAuthContext } from "./AuthContext";
import { AppState, AppStateStatus } from "react-native";

const PIN_KEY = "user_app_pin";

type PinContextType = {
  isPinDefined: boolean;
  isPinValidated: boolean;
  requirePinSetup: boolean;
  requirePinEntry: boolean;
  definePin: (pin: string) => Promise<void>;
  validatePin: (pin: string) => Promise<boolean>;
  resetPin: () => Promise<void>;
  setPinValidated: (v: boolean) => void;
  lockCount: number;
};

const PinContext = createContext<PinContextType>({
  isPinDefined: false,
  isPinValidated: false,
  requirePinSetup: false,
  requirePinEntry: false,
  definePin: async () => { },
  validatePin: async () => false,
  resetPin: async () => { },
  setPinValidated: () => { },
  lockCount: 0,
});

export const usePinContext = () => useContext(PinContext);

export const PinProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, logout, isFirstLogin } = useAuthContext();
  const [isPinDefined, setIsPinDefined] = useState(false);
  const [isPinValidated, setIsPinValidated] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [lockCount, setLockCount] = useState(0);

  // Gérer le verrouillage automatique
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (user && isPinDefined && isPinValidated) {
          setIsPinValidated(false);
          setLockCount(prev => prev + 1);
        }
      }
      setAppState(nextAppState);
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [appState, isPinDefined, isPinValidated, user]);

  // Vérifier le PIN au démarrage ou changement d'utilisateur
  // Vérifier le PIN au démarrage ou changement d'utilisateur
  useEffect(() => {
    const checkPin = async () => {
      if (user) {
        try {
          const pin = await SecureStore.getItemAsync(PIN_KEY);
          setIsPinDefined(!!pin);

          // CORRECTION: Ne supprimer le PIN que lors du VRAI premier login
          // Pas à chaque reconnexion
          if (isFirstLogin && !pin) {
            // Si c'est un premier login ET qu'il n'y a pas encore de PIN
            // On reste en mode "définition de PIN"
            setIsPinDefined(false);
            setIsPinValidated(false);
          } else if (pin) {
            // Si un PIN existe déjà, on demande validation
            setIsPinValidated(false);
          } else {
            // Pas de PIN et pas premier login -> définition requise
            setIsPinDefined(false);
            setIsPinValidated(false);
          }
        } catch (error) {
          console.log("Erreur lecture PIN:", error);
          setIsPinDefined(false);
          setIsPinValidated(false);
        }
      } else {
        setIsPinDefined(false);
        setIsPinValidated(false);
      }
    };

    checkPin();
  }, [user, isFirstLogin]);

  const definePin = async (pin: string) => {
    try {
      await SecureStore.setItemAsync(PIN_KEY, pin);
      setIsPinDefined(true);
      setIsPinValidated(true);
    } catch (error) {
      console.log("Erreur sauvegarde PIN:", error);
      throw new Error("Impossible de sauvegarder le PIN");
    }
  };

  const validatePin = async (pin: string) => {
    try {
      const stored = await SecureStore.getItemAsync(PIN_KEY);
      if (stored && stored === pin) {
        setIsPinValidated(true);
        return true;
      }
      setIsPinValidated(false);
      return false;
    } catch (error) {
      console.log("Erreur validation PIN:", error);
      setIsPinValidated(false);
      return false;
    }
  };

  const resetPin = async () => {
    try {
      await SecureStore.deleteItemAsync(PIN_KEY);
      setIsPinDefined(false);
      setIsPinValidated(false);
      await logout();
    } catch (error) {
      console.log("Erreur reset PIN:", error);
    }
  };

  const requirePinSetup = !!user && !isPinDefined;
  const requirePinEntry = !!user && isPinDefined && !isPinValidated;

  return (
    <PinContext.Provider
      value={{
        isPinDefined,
        isPinValidated,
        requirePinSetup,
        requirePinEntry,
        definePin,
        validatePin,
        resetPin,
        setPinValidated: setIsPinValidated,
        lockCount,
      }}
    >
      {children}
    </PinContext.Provider>
  );
};