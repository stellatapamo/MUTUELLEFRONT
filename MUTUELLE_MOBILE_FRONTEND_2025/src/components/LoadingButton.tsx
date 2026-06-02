import React from 'react';
import {
    TouchableOpacity,
    Text,
    ActivityIndicator,
    StyleSheet,
    ViewStyle,
    TextStyle,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/config';

interface LoadingButtonProps {
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    title: string;
    icon?: keyof typeof Ionicons.glyphMap;
    style?: ViewStyle;
    textStyle?: TextStyle;
    color?: string;
    loadingColor?: string;
    variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning';
}

const LoadingButton: React.FC<LoadingButtonProps> = ({
    onPress,
    loading = false,
    disabled = false,
    title,
    icon,
    style,
    textStyle,
    color,
    loadingColor,
    variant = 'primary',
}) => {
    const getVariantColor = () => {
        if (color) return color;

        switch (variant) {
            case 'primary':
                return COLORS.primary;
            case 'secondary':
                return COLORS.text;
            case 'success':
                return COLORS.success;
            case 'danger':
                return COLORS.error;
            case 'warning':
                return COLORS.warning;
            default:
                return COLORS.primary;
        }
    };

    const buttonColor = getVariantColor();
    const isDisabled = disabled || loading;

    return (
        <TouchableOpacity
            style={[
                styles.button,
                { backgroundColor: buttonColor },
                isDisabled && styles.buttonDisabled,
                style,
            ]}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={0.8}
        >
            {loading ? (
                <ActivityIndicator
                    size="small"
                    color={loadingColor || 'white'}
                />
            ) : (
                <View style={styles.buttonContent}>
                    {icon && (
                        <Ionicons
                            name={icon}
                            size={20}
                            color="white"
                            style={styles.buttonIcon}
                        />
                    )}
                    <Text style={[styles.buttonText, textStyle]}>
                        {title}
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.md,
        paddingHorizontal: SPACING.lg,
        borderRadius: BORDER_RADIUS.md,
        minHeight: 48,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonIcon: {
        marginRight: SPACING.sm,
    },
    buttonText: {
        color: 'white',
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
    },
});

export default LoadingButton;
