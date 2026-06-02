import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppStore, User } from '../types'; 


export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // ── Auth ───────────────────────────────
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isFirstLogin: false,

      setUser: (user) => set({ user }),
      setAccessToken: (token) => set({ accessToken: token }),
      setIsAuthenticated: (value) => set({ isAuthenticated: value }),
      setIsFirstLogin: (value) => set({ isFirstLogin: value }),

      clearAuth: () =>
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          isFirstLogin: false,
        }),

      // ── PIN ────────────────────────────────
      pinDefined: false,
      pinValidated: false,

      setPinDefined: (value) => set({ pinDefined: value }),
      setPinValidated: (value) => set({ pinValidated: value }),

      clearPin: () =>
        set({
          pinDefined: false,
          pinValidated: false,
        }),

      // ── UI ─────────────────────────────────
      isAppLoading: false,
      setAppLoading: (loading) => set({ isAppLoading: loading }),

      // ── Getters calculés (pas de setState) ────────
      get requirePinSetup() {
        return get().isAuthenticated && !get().pinDefined;
      },

      get requirePinEntry() {
        return get().isAuthenticated && get().pinDefined && !get().pinValidated;
      },

      get isFullyAuthenticated() {
        return get().isAuthenticated && (get().pinDefined ? get().pinValidated : true);
      },
    }),
    {
      name: 'app-core-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Ce qu'on persiste vraiment
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
        isFirstLogin: state.isFirstLogin,
        pinDefined: state.pinDefined,
        // pinValidated → NON persisté (sécurité + logique runtime)
      }),
    }
  )
);