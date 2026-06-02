import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchSessions,
  fetchSessionById,
  createSession,
  updateSession,
  deleteSession
} from "../services/session.service";
import { Session } from "../types/session.types";
import { useAppContext } from "./useContext"; // ✅ Import pour useCurrentSession

/**
 * Hook to fetch all sessions
 */
export function useSessions() {
  return useQuery<Session[]>({
    queryKey: ["sessions"],
    queryFn: () => fetchSessions(),
  });
}

/**
 * Hook to fetch a specific session by ID
 */
export function useSession(id: string) {
  return useQuery<Session>({
    queryKey: ["session", id],
    queryFn: () => fetchSessionById(id),
    enabled: !!id,
  });
}

/**
 * Hook to get the current session from app context
 * ✅ FALLBACK: If not found in context, detected via dates
 */
export function useCurrentSession() {
  const { data: appContext, isLoading: contextLoading, refetch: refetchContext } = useAppContext();
  const { data: detected, isLoading: detectedLoading } = useDetectedSession();

  const currentSession = appContext?.currentSession || detected;
  const isLoading = contextLoading || (appContext ? false : detectedLoading);

  const refetch = async () => {
    await Promise.all([refetchContext()]);
  };

  return {
    data: currentSession,
    isLoading,
    isError: false,
    refetch,
  };
}

/**
 * Hook to detect the closest/most relevant session automatically
 */
export function useDetectedSession() {
  const { data: sessions, isLoading, error } = useSessions();

  const detectedSession = (() => {
    if (!sessions || sessions.length === 0) return null;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // 1. Chercher si une session est explicitement marquée en cours (Priorité)
    const activeSession = sessions.find(s => 
      s.status === 'EN_COURS' || 
      s.status === 'IN_PROGRESS' || 
      s.inProgress === true || 
      s.is_en_cours === true ||
      (s as any).statut === 'EN_COURS' ||
      (s as any).statut === 'IN_PROGRESS'
    );
    if (activeSession) return { ...activeSession, detectedStatus: 'EN_COURS' as const };

    // 2. Fallback: Chercher si une session est en cours AUJOURD'HUI via les dates
    const sessionByDate = sessions.find(s => {
      const start = new Date(s.startDate || s.date_session || "");
      const end = new Date(s.endDate || s.date_session || "");
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return false;
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return now >= start && now <= end;
    });

    if (sessionByDate) return { ...sessionByDate, detectedStatus: 'EN_COURS' as const };

    // 2. Sinon, chercher la prochaine session à venir (la plus proche)
    const futureSessions = sessions
      .filter(s => new Date(s.startDate || s.date_session || "").setHours(0, 0, 0, 0) > now.getTime())
      .sort((a, b) => new Date(a.startDate || a.date_session || "").getTime() - new Date(b.startDate || b.date_session || "").getTime());

    if (futureSessions.length > 0) return { ...futureSessions[0], detectedStatus: 'EN_ATTENTE' as const };

    // 3. Sinon, prendre la dernière session passée
    const pastSessions = sessions
      .filter(s => new Date(s.endDate || s.date_session || "").setHours(23, 59, 59, 999) < now.getTime())
      .sort((a, b) => new Date(b.endDate || b.date_session || "").getTime() - new Date(a.endDate || a.date_session || "").getTime());

    if (pastSessions.length > 0) return { ...pastSessions[0], detectedStatus: 'EXPIREE' as const };

    return null;
  })();

  return {
    data: detectedSession,
    isLoading,
    error,
    isError: !!error,
  };
}

/**
 * Hook to create a new session (Admin only)
 */
export function useCreateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      agapeAmountPerMember: number;
      exerciceId: number;
    }) => createSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["all-solidarity-payments"] });
      queryClient.invalidateQueries({ queryKey: ["social-fund-current"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}

/**
 * Hook to update a session (Admin only)
 */
export function useUpdateSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Session> }) =>
      updateSession(id, updates),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      queryClient.invalidateQueries({ queryKey: ["session", id] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["all-solidarity-payments"] });
      queryClient.invalidateQueries({ queryKey: ["social-fund-current"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}

/**
 * Hook to delete a session (Admin only)
 */
export function useDeleteSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      queryClient.invalidateQueries({ queryKey: ["app-context"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["all-solidarity-payments"] });
      queryClient.invalidateQueries({ queryKey: ["social-fund-current"] });
      queryClient.invalidateQueries({ queryKey: ["mutuelleAccount"] });
    },
  });
}