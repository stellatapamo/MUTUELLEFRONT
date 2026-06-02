import React from 'react';
import { TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RefreshButtonProps {
    onRefresh: () => void;
    refreshing?: boolean;
    color?: string;
    size?: number;
    disabled?: boolean;
}

const RefreshButton: React.FC<RefreshButtonProps> = ({
    onRefresh,
    refreshing = false,
    color = 'white',
    size = 24,
    disabled = false,
}) => {
    return (
        <TouchableOpacity
            style={styles.button}
            onPress={onRefresh}
            disabled={disabled || refreshing}
            activeOpacity={0.7}
        >
            {refreshing ? (
                <ActivityIndicator size="small" color={color} />
            ) : (
                <Ionicons name="refresh" size={size} color={color} />
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default RefreshButton;
