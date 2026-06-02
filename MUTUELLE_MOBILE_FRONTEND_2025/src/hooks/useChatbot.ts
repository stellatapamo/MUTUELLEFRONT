import { useState, useEffect, useCallback } from 'react';
import { chatbotService, ChatMessage, ChatbotContext } from '../services/chatbot.service';
import { useCurrentUser } from './useAuth';
import { useMemberAccountByMemberId } from './useAccount';
import { useAdminDashboard } from './useDashboard';
import { useMemberDetailByUser, useAllMembers } from './useMember';
import { useCurrentSession } from './useSession';
import { useMutuelleConfig } from './useConfig';
import { useCurrentExercise } from './useExercise';

export function useChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Hooks pour récupérer les données
  const { data: user, isLoading: userLoading, error: userError } = useCurrentUser();
  const { data: memberProfile, isLoading: loadingMember, error: memberProfileError } = useMemberDetailByUser(
    user?.id ? String(user.id) : "",
    user?.role
  );
  const { data: dashboardData, error: dashboardError } = useAdminDashboard(!!user?.is_administrateur);
  const { data: sessionData, isError: sessionError } = useCurrentSession();
  const { data: exerciseData, isError: exerciseError } = useCurrentExercise();
  const { data: configData, error: configError } = useMutuelleConfig();
  const { data: allMembers, isLoading: loadingAllMembers } = useAllMembers(!!user?.is_administrateur);

  const memberIdForAccount = user?.is_membre && memberProfile?.id ? String(memberProfile.id) : "";

  const {
    data: memberAccountData,
    error: memberAccountError,
    isLoading: loadingFinance
  } = useMemberAccountByMemberId(memberIdForAccount);

  // Génération du contexte
  const generateContext = useCallback((): ChatbotContext => {
    console.log("🔍 Génération du contexte chatbot enrichi...");

    if (userError) console.warn("⚠️ Erreur user:", userError);
    if (memberProfileError) console.warn("⚠️ Erreur profil membre:", memberProfileError);
    if (memberAccountError) console.warn("⚠️ Erreur compte membre:", memberAccountError);
    if (dashboardError) console.warn("⚠️ Erreur dashboard:", dashboardError);
    if (sessionError) console.warn("⚠️ Erreur session:", sessionError);
    if (exerciseError) console.warn("⚠️ Erreur exercise:", exerciseError);
    if (configError) console.warn("⚠️ Erreur config:", configError);

    const combinedMemberData = (user?.is_membre && memberProfile)
      ? { ...memberProfile, ...(memberAccountData || {}) }
      : null;

    console.log("📊 Données disponibles:", {
      user: !!user,
      userRole: user?.role,
      isMembre: user?.is_membre,
      memberData: !!combinedMemberData,
      dashboardData: !!dashboardData,
      sessionData: !!sessionData,
      exerciseData: !!exerciseData,
      configData: !!configData,
    });

    return {
      userInfo: user || null,
      memberData: combinedMemberData,
      dashboardData: dashboardData || null,
      sessionData: sessionData || null,
      exerciseData: exerciseData || null,
      configData: configData || null,
      additionalStats: dashboardData ? {
        total_epargne: dashboardData.tresor?.total_epargne || 0,
        total_fonds_social: dashboardData.fonds_social?.montant_total || 0,
        total_emprunts: dashboardData.emprunts_en_cours?.montant_total || 0,
        situation_nette: (dashboardData.tresor?.total_epargne || 0) + (dashboardData.fonds_social?.montant_total || 0) - (dashboardData.emprunts_en_cours?.montant_total || 0),
        membres_actifs: allMembers ? allMembers.filter(m => m.isActive).length : 0
      } : undefined
    };
  }, [
    user, memberProfile, dashboardData, sessionData, exerciseData, configData, memberAccountData, allMembers,
    userError, memberProfileError, dashboardError, sessionError, exerciseError, configError, memberAccountError
  ]);

  // Initialisation du chatbot
  const initializeChatbot = useCallback(async () => {
    try {
      console.log("🔍 Initialisation du chatbot avec contexte enrichi...");
      setIsLoading(true);
      setError(null);

      if (userLoading) {
        console.log("⏳ En attente du chargement de l'utilisateur...");
        return;
      }

      if (!user) {
        throw new Error("Utilisateur non connecté");
      }

      console.log("✅ Utilisateur trouvé:", {
        id: user.id,
        nom: user.nom_complet || (user.firstname + ' ' + user.lastname),
        role: user.role,
        is_membre: user.is_membre,
        is_admin: user.is_administrateur
      });

      if (configData) {
        console.log("✅ Configuration chargée:", {
          inscription: configData.registrationFeeAmount,
          solidarite: configData.solidarityAmount,
          taux: configData.loanInterestRatePercent,
          coeff: configData.coefficient_emprunt_max,
        });
      } else {
        console.warn("⚠️ Configuration non disponible");
      }

      const context = generateContext();
      await chatbotService.initializeChat(context);

      // Message de bienvenue enrichi
      const userName = user.nom_complet || (user.firstname ? `${user.firstname} ${user.lastname || ''}` : "") || "Membre";
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        content: `Bonjour **${userName}** ! 👋\n\nJe suis votre assistant virtuel intelligent pour la **Mutuelle ENSPY**, propulsé par Gemini AI. ${user.is_administrateur
          ? '\n\n🔧 En tant qu\'**administrateur**, je peux vous aider avec :\n- La gestion globale de la mutuelle\n- Le suivi financier (fonds social, trésor, emprunts)\n- Les règles métier et procédures\n- Les statistiques et tableaux de bord\n- La création de sessions et exercices'
          : '\n\n💼 En tant que **membre**, je peux vous assister pour :\n- Consulter votre situation financière complète\n- Comprendre vos droits et obligations\n- Calculer votre capacité d\'emprunt\n- Expliquer les règles de la mutuelle\n- Répondre à toutes vos questions'
          }\n\n📊 J\'ai accès en temps réel à :\n- Vos données personnelles et financières\n- La configuration actuelle de la mutuelle\n- Les informations sur la session et l\'exercice en cours\n- Toutes les règles métier (emprunts, intérêts, renflouement, assistances)\n\n💡 **Astuce** : Vous pouvez me poser des questions comme "Quelle est ma situation ?" ou "Comment fonctionnent les intérêts ?" ou utiliser les suggestions ci-dessous.\n\nComment puis-je vous aider aujourd\'hui ? 🤝`,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages([welcomeMessage]);

      // Générer des suggestions contextuelles enrichies
      try {
        const contextualSuggestions = await chatbotService.generateContextualSuggestions(context);
        setSuggestions(contextualSuggestions);
      } catch (suggError) {
        console.warn("⚠️ Erreur génération suggestions:", suggError);

        const defaultSuggestions = user.is_administrateur
          ? [
            "📊 Quelle est la situation financière globale ?",
            "✅ Combien de membres sont en règle ?",
            "⚠️ Quelles sont les alertes actuelles ?",
            "🔄 Comment créer une nouvelle session ?",
            "💰 Quel est le montant du trésor ?",
            "❤️ Combien y a-t-il dans le fonds social ?"
          ]
          : user.is_membre
            ? [
              "💳 Quelle est ma situation financière ?",
              "💰 Combien puis-je emprunter ?",
              "📈 Comment augmenter mon épargne ?",
              "❓ Comment fonctionnent les intérêts ?",
              "🔄 Qu'est-ce que le renflouement ?",
              "🤝 Quelles assistances sont disponibles ?"
            ]
            : [
              "❓ Comment fonctionne la mutuelle ?",
              "📝 Comment devenir membre ?",
              "💡 Quels sont les avantages ?",
              "📞 Comment contacter l'administration ?"
            ];

        setSuggestions(defaultSuggestions);
      }

      setIsInitialized(true);
      console.log("✅ Chatbot initialisé avec succès (contexte enrichi)");
    } catch (error) {
      console.error("❌ Erreur initialisation chatbot:", error);
      setError(error instanceof Error ? error.message : "Erreur d'initialisation");
    } finally {
      setIsLoading(false);
    }
  }, [user, userLoading, generateContext]);

  // Envoi d'un message
  const sendMessage = useCallback(async (content: string) => {
    if (!isInitialized || isLoading) {
      console.warn("⚠️ Tentative d'envoi sans initialisation ou en cours");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log("📤 Envoi message:", content);

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        content,
        isUser: true,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, userMessage]);

      const response = await chatbotService.sendMessage(content);

      console.log("📥 Réponse reçue:", response.substring(0, 100) + "...");

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: response,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("❌ Erreur envoi message:", error);
      setError(error instanceof Error ? error.message : "Erreur d'envoi");

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: "Désolé, je rencontre une difficulté technique momentanée. 😔\n\n**Suggestions** :\n- Reformulez votre question différemment\n- Réessayez dans quelques instants\n- Contactez l'administration si le problème persiste\n\nJe reste à votre disposition ! 💼",
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, isLoading]);

  // Utilisation d'une suggestion
  const useSuggestion = useCallback((suggestion: string) => {
    console.log("💡 Utilisation suggestion:", suggestion);
    // Enlever les emojis pour le message réel
    const cleanSuggestion = suggestion.replace(/[^\w\s\u00C0-\u017F?!.,]/g, '').trim();
    sendMessage(cleanSuggestion);
  }, [sendMessage]);

  // Réinitialisation du chat
  const resetChat = useCallback(() => {
    console.log("🔄 Réinitialisation du chat");
    setMessages([]);
    setIsInitialized(false);
    setSuggestions([]);
    setError(null);
    initializeChatbot();
  }, [initializeChatbot]);

  // Initialisation automatique
  useEffect(() => {
    if (user && !isInitialized && !isLoading && !userLoading) {
      console.log("🚀 Déclenchement auto-initialisation");
      initializeChatbot();
    }
  }, [user, isInitialized, isLoading, userLoading, initializeChatbot]);

  // Debug
  useEffect(() => {
    console.log("🔍 États chatbot:", {
      hasUser: !!user,
      userLoading,
      isInitialized,
      isLoading,
      hasError: !!error,
      messagesCount: messages.length,
      suggestionsCount: suggestions.length,
      hasConfig: !!configData,
    });
  }, [user, userLoading, isInitialized, isLoading, error, messages.length, suggestions.length, configData]);

  return {
    messages,
    isLoading,
    isInitialized,
    suggestions,
    error,
    sendMessage,
    useSuggestion,
    resetChat,
    hasError: !!error,
    debug: {
      hasUser: !!user,
      userLoading,
      userRole: user?.role,
      isMembre: user?.is_membre,
      hasData: {
        member: !!memberProfile,
        dashboard: !!dashboardData,
        session: !!sessionData,
        exercise: !!exerciseData,
        config: !!configData,
      }
    }
  };
}