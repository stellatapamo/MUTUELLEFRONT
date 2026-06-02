import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Keyboard,
  Dimensions,
  StatusBar,
  Animated,
} from "react-native";
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from "../../constants/config";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useChatbot } from "../../hooks/useChatbot";
import { ChatMessage } from "../../services/chatbot.service";
import { MarkdownMessage } from "../../components/MarkdownMessage";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// ─── Typing dots animés ────────────────────────────────────────────────────────
function TypingDots() {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, { toValue: -5, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(600),
        ])
      )
    );
    anims.forEach(a => a.start());
    return () => anims.forEach(a => a.stop());
  }, []);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 4, gap: 4 }}>
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={{
            width: 7, height: 7, borderRadius: 3.5,
            backgroundColor: COLORS.primary, opacity: 0.7,
            transform: [{ translateY: dot }],
          }}
        />
      ))}
    </View>
  );
}

// ─── Avatar bot ────────────────────────────────────────────────────────────────
function BotAvatar({ size = 32 }: { size?: number }) {
  return (
    <View style={[styles.botAvatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Ionicons name="sparkles" size={size * 0.5} color="white" />
    </View>
  );
}

// ─── Composant principal ───────────────────────────────────────────────────────
export default function ChatbotScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [inputText, setInputText] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [inputHeight, setInputHeight] = useState(44);

  const flatListRef = useRef<FlatList>(null);
  const textInputRef = useRef<TextInput>(null);

  const {
    messages,
    isLoading,
    isInitialized,
    suggestions,
    error,
    sendMessage,
    useSuggestion,
    resetChat,
    hasError,
  } = useChatbot();

  // ── Clavier — logique originale préservée à l'identique ──────────────────────
  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        setIsKeyboardVisible(true);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );

    const keyboardWillHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
        setIsKeyboardVisible(false);
      }
    );

    return () => {
      keyboardWillShowListener?.remove();
      keyboardWillHideListener?.remove();
    };
  }, []);

  // ── Scroll — logique originale ────────────────────────────────────────────────
  const scrollToBottom = useCallback(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  }, [messages.length]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // ── Envoi — logique originale ─────────────────────────────────────────────────
  const handleSendMessage = useCallback(() => {
    const trimmedText = inputText.trim();
    if (trimmedText && !isLoading && isInitialized) {
      sendMessage(trimmedText);
      setInputText("");
      setTimeout(() => { textInputRef.current?.focus(); }, 100);
      setTimeout(() => { flatListRef.current?.scrollToEnd({ animated: true }); }, 200);
    }
  }, [inputText, isLoading, isInitialized, sendMessage]);

  // ── Suggestion ────────────────────────────────────────────────────────────────
  const handleSuggestionPress = useCallback((suggestion: string) => {
    setInputText(suggestion);
    setTimeout(() => { textInputRef.current?.focus(); }, 100);
  }, []);

  // ── Retry ─────────────────────────────────────────────────────────────────────
  const handleRetry = useCallback(() => {
    if (hasError) resetChat();
  }, [hasError, resetChat]);

  // ── Hauteur input dynamique ───────────────────────────────────────────────────
  const handleContentSizeChange = useCallback((event: any) => {
    const newHeight = Math.min(Math.max(44, event.nativeEvent.contentSize.height + 16), 120);
    setInputHeight(newHeight);
  }, []);

  // ── Rendu message ─────────────────────────────────────────────────────────────
  const renderMessage = useCallback(({ item }: { item: ChatMessage }) => (
    <View style={[
      styles.messageContainer,
      item.isUser ? styles.userMessage : styles.botMessage,
    ]}>
      {!item.isUser && <BotAvatar />}
      <View style={[
        styles.messageBubble,
        item.isUser ? styles.userBubble : styles.botBubble,
      ]}>
        <MarkdownMessage content={item.content} isUser={item.isUser} />
        <Text style={[styles.messageTime, item.isUser ? styles.userTime : styles.botTime]}>
          {item.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  ), []);

  // ── Rendu suggestion ──────────────────────────────────────────────────────────
  const renderSuggestion = useCallback(({ item }: { item: string }) => (
    <TouchableOpacity
      style={[styles.suggestionButton, isLoading && styles.suggestionButtonDisabled]}
      onPress={() => handleSuggestionPress(item)}
      disabled={isLoading}
      activeOpacity={0.7}
    >
      <Ionicons name="flash-outline" size={13} color={isLoading ? COLORS.textLight : COLORS.primary} style={{ marginRight: 5 }} />
      <Text style={[styles.suggestionText, isLoading && styles.suggestionTextDisabled]}>
        {item}
      </Text>
    </TouchableOpacity>
  ), [isLoading, handleSuggestionPress]);

  // ── Header liste ──────────────────────────────────────────────────────────────
  const renderHeader = useCallback(() => (
    <View style={styles.headerContainer}>
      {!isInitialized && !hasError && (
        <View style={styles.welcomeContainer}>
          <BotAvatar />
          <View style={styles.welcomeBubble}>
            <Text style={styles.welcomeText}>
              Initialisation de votre assistant IA personnalisé...
            </Text>
            <ActivityIndicator size="small" color={COLORS.primary} style={styles.welcomeLoader} />
          </View>
        </View>
      )}

      {suggestions.length > 0 && !hasError && isInitialized && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>💡 Suggestions :</Text>
          <FlatList
            data={suggestions}
            renderItem={renderSuggestion}
            keyExtractor={(item, index) => `suggestion-${index}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsList}
          />
        </View>
      )}

      {hasError && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={24} color={COLORS.error} />
          <Text style={styles.errorText}>{error || "Une erreur s'est produite"}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRetry} activeOpacity={0.8}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  ), [isInitialized, hasError, suggestions, error, handleRetry, renderSuggestion]);

  // ── Footer typing indicator ───────────────────────────────────────────────────
  const renderFooter = useCallback(() => (
    <View style={styles.footerContainer}>
      {isLoading && (
        <View style={styles.typingIndicator}>
          <BotAvatar />
          <View style={styles.typingBubble}>
            <TypingDots />
          </View>
        </View>
      )}
      <View style={{ height: SPACING.lg }} />
    </View>
  ), [isLoading]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />

      {/* ── Header — identique à l'original avec améliorations visuelles mineures ── */}
      <View style={[styles.header, { paddingTop: insets.top > 0 ? 0 : SPACING.md }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <View style={styles.headerTitleRow}>
            <View style={[styles.onlineDot, { backgroundColor: isInitialized ? COLORS.success : COLORS.warning }]} />
            <Text style={styles.headerTitle}>Assistant IA</Text>
          </View>
          <Text style={styles.headerSubtitle}>
            {isInitialized ? "En ligne · prêt à vous aider" : "Initialisation..."}
          </Text>
        </View>

        <TouchableOpacity onPress={resetChat} style={styles.headerButton} activeOpacity={0.7}>
          <Ionicons name="refresh" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* ── chatWrapper: flex:1 EXACT comme l'original — PAS de height calculée ── */}
      <View style={styles.chatWrapper}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.chatContainer, { paddingBottom: SPACING.xl }]}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
          style={styles.chatArea}
          keyboardShouldPersistTaps="handled"
          maintainVisibleContentPosition={{
            minIndexForVisible: Math.max(0, messages.length - 3),
          }}
        />
      </View>

      {/* ── Input: transform translateY comme l'original ── */}
      <View style={[
        styles.inputArea,
        {
          paddingBottom: Math.max(insets.bottom, SPACING.md),
          transform: [{ translateY: -keyboardHeight }],
        }
      ]}>
        <View style={[
          styles.inputContainer,
          { minHeight: Math.max(44, inputHeight) },
        ]}>
          <TextInput
            ref={textInputRef}
            style={[styles.textInput, { height: Math.max(44, inputHeight) }]}
            value={inputText}
            onChangeText={setInputText}
            onContentSizeChange={handleContentSizeChange}
            placeholder="Tapez votre message..."
            placeholderTextColor={COLORS.textLight}
            multiline
            maxLength={800}
            editable={isInitialized && !isLoading}
            onSubmitEditing={handleSendMessage}
            blurOnSubmit={false}
            returnKeyType="send"
            textAlignVertical="top"
            autoCorrect={true}
            autoCapitalize="sentences"
            keyboardType="default"
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              {
                backgroundColor: (inputText.trim() && isInitialized && !isLoading)
                  ? COLORS.primary
                  : COLORS.textLight,
                opacity: (inputText.trim() && isInitialized && !isLoading) ? 1 : 0.6,
              }
            ]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || !isInitialized || isLoading}
            activeOpacity={0.8}
          >
            {isLoading
              ? <ActivityIndicator size="small" color="white" />
              : <Ionicons name="send" size={20} color="white" />
            }
          </TouchableOpacity>
        </View>

        <View style={styles.statusIndicator}>
          <View style={[styles.statusDot, { backgroundColor: isInitialized ? COLORS.success : COLORS.warning }]} />
          <Text style={styles.statusText}>
            {!isInitialized
              ? "Initialisation..."
              : isLoading
              ? "En cours de traitement..."
              : `${messages.length} message${messages.length > 1 ? 's' : ''}`
            }
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    alignItems: "center",
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "700",
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // ── Chat — flex:1 EXACT comme l'original ────────────────────────────────────
  chatWrapper: {
    flex: 1,
  },
  chatArea: {
    flex: 1,
  },
  chatContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  headerContainer: {
    marginBottom: SPACING.md,
  },
  footerContainer: {
    paddingTop: SPACING.md,
  },

  // ── Messages ─────────────────────────────────────────────────────────────────
  messageContainer: {
    flexDirection: "row",
    marginBottom: SPACING.md,
    alignItems: "flex-end",
  },
  userMessage: { justifyContent: "flex-end" },
  botMessage: { justifyContent: "flex-start" },

  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.sm,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 18,
    elevation: 1,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 5,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },
  botBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageTime: {
    fontSize: FONT_SIZES.xs,
    marginTop: SPACING.xs,
    fontWeight: "500",
    opacity: 0.75,
  },
  userTime: {
    color: "rgba(255,255,255,0.9)",
    textAlign: "right",
  },
  botTime: {
    color: COLORS.textLight,
  },

  // ── Welcome ───────────────────────────────────────────────────────────────────
  welcomeContainer: {
    flexDirection: "row",
    marginBottom: SPACING.lg,
    alignItems: "flex-end",
  },
  welcomeBubble: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  welcomeText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    flex: 1,
  },
  welcomeLoader: {
    marginLeft: SPACING.sm,
  },

  // ── Typing ────────────────────────────────────────────────────────────────────
  typingIndicator: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: SPACING.md,
  },
  typingBubble: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  // ── Suggestions ───────────────────────────────────────────────────────────────
  suggestionsContainer: {
    marginBottom: SPACING.lg,
  },
  suggestionsTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  suggestionsList: {
    paddingRight: SPACING.lg,
  },
  suggestionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    elevation: 1,
  },
  suggestionButtonDisabled: {
    opacity: 0.5,
    borderColor: COLORS.textLight,
  },
  suggestionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  suggestionTextDisabled: {
    color: COLORS.textLight,
  },

  // ── Erreur ────────────────────────────────────────────────────────────────────
  errorContainer: {
    backgroundColor: COLORS.errorLight || '#ffebee',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center",
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.error,
    textAlign: "center",
    marginVertical: SPACING.sm,
    fontWeight: "500",
  },
  retryButton: {
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    elevation: 2,
  },
  retryText: {
    color: "white",
    fontWeight: "700",
    fontSize: FONT_SIZES.md,
  },

  // ── Input — styles originaux + améliorations visuelles ───────────────────────
  inputArea: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    elevation: 1,
  },
  textInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    lineHeight: 20,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: SPACING.sm,
    elevation: 2,
  },

  // ── Status ────────────────────────────────────────────────────────────────────
  statusIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: SPACING.xs,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textLight,
    fontWeight: "500",
  },
});
