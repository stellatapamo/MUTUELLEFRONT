import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../../constants/config';

const { width } = Dimensions.get('window');

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

export interface OperationResultModalProps {
  visible: boolean;
  type: 'success' | 'error';
  title: string;
  message?: string;
  onClose: () => void;
  /** Si fourni, affiche un bouton "Réessayer" */
  onRetry?: () => void;
  /** Texte du bouton principal (défaut: "Fermer") */
  closeLabel?: string;
  /** Texte du bouton secondaire retry (défaut: "Réessayer") */
  retryLabel?: string;
}

// ──────────────────────────────────────────────
// Config thème
// ──────────────────────────────────────────────

const SUCCESS_COLORS: [string, string] = ['#059669', '#10B981'];
const ERROR_COLORS: [string, string] = ['#DC2626', '#EF4444'];

const THEME_CONFIG = {
  success: {
    gradientColors: SUCCESS_COLORS,
    iconName: 'checkmark-circle' as const,
    iconBg: 'rgba(255,255,255,0.2)',
    pillBg: '#DCFCE7',
    pillText: '#166534',
    pillLabel: 'Opération réussie',
  },
  error: {
    gradientColors: ERROR_COLORS,
    iconName: 'close-circle' as const,
    iconBg: 'rgba(255,255,255,0.2)',
    pillBg: '#FEE2E2',
    pillText: '#991B1B',
    pillLabel: 'Opération échouée',
  },
};

// ──────────────────────────────────────────────
// Composant
// ──────────────────────────────────────────────

const OperationResultModal: React.FC<OperationResultModalProps> = ({
  visible,
  type,
  title,
  message,
  onClose,
  onRetry,
  closeLabel = 'Fermer',
  retryLabel = 'Réessayer',
}) => {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const iconScaleAnim = useRef(new Animated.Value(0)).current;

  const theme = THEME_CONFIG[type];

  useEffect(() => {
    if (visible) {
      // Reset
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
      iconScaleAnim.setValue(0);

      // Entrée du container
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Icône avec délai (effet bounce)
      Animated.sequence([
        Animated.delay(150),
        Animated.spring(iconScaleAnim, {
          toValue: 1,
          tension: 120,
          friction: 6,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <BlurView intensity={25} style={StyleSheet.absoluteFillObject} tint="dark" />

        <Animated.View
          style={[
            styles.container,
            { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          {/* Header gradient */}
          <LinearGradient
            colors={theme.gradientColors}
            style={styles.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {/* Icône centrale animée */}
            <Animated.View
              style={[
                styles.iconWrapper,
                { transform: [{ scale: iconScaleAnim }] },
              ]}
            >
              <View style={[styles.iconBg, { backgroundColor: theme.iconBg }]}>
                <Ionicons name={theme.iconName} size={52} color="white" />
              </View>
            </Animated.View>

            {/* Pill status */}
            <View style={[styles.pill, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Text style={styles.pillText}>{theme.pillLabel}</Text>
            </View>
          </LinearGradient>

          {/* Corps */}
          <View style={styles.body}>
            <Text style={styles.title}>{title}</Text>

            {message ? (
              <Text style={styles.message}>{message}</Text>
            ) : null}
          </View>

          {/* Actions */}
          <View style={[styles.footer, onRetry ? styles.footerRow : styles.footerSingle]}>
            {onRetry && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  onClose();
                  onRetry();
                }}
                activeOpacity={0.75}
              >
                <Ionicons name="refresh" size={16} color={theme.gradientColors[0]} />
                <Text style={[styles.retryButtonText, { color: theme.gradientColors[0] }]}>
                  {retryLabel}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: theme.gradientColors[0] },
                onRetry ? styles.closeButtonFlex : styles.closeButtonFull,
              ]}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.closeButtonText}>{closeLabel}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

// ──────────────────────────────────────────────
// Styles
// ──────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  container: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.xl + 4,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 16,
  },
  header: {
    paddingTop: SPACING.xl + 8,
    paddingBottom: SPACING.lg + 4,
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconWrapper: {
    marginBottom: SPACING.xs,
  },
  iconBg: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  pill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pillText: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  body: {
    padding: SPACING.lg + 4,
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  message: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    paddingTop: SPACING.xs,
    gap: SPACING.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerSingle: {
    flexDirection: 'column',
  },
  closeButton: {
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonFull: {
    width: '100%',
  },
  closeButtonFlex: {
    flex: 2,
  },
  closeButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: FONT_SIZES.md,
  },
  retryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  retryButtonText: {
    fontWeight: '600',
    fontSize: FONT_SIZES.md,
  },
});

export default OperationResultModal;
