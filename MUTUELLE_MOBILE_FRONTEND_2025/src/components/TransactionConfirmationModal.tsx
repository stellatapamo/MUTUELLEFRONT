import React from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from '../constants/config';

const { width } = Dimensions.get('window');

export type TransactionType = 'DEPOT' | 'RETRAIT' | 'REMBOURSEMENT' | 'EMPRUNT' | 'INSCRIPTION' | 'SOLIDARITE'|'ASSISTANCE';

export interface TransactionDetails {
    type: TransactionType;
    amount: number;
    memberName: string;
    memberId?: string;
    sessionName?: string;
    date?: Date;
    details?: { label: string; value: string; isImportant?: boolean }[];
    warning?: string;
}

interface TransactionConfirmationModalProps {
    visible: boolean;
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
    data: TransactionDetails | null;
    loading?: boolean;
}

const TransactionConfirmationModal = ({
    visible,
    onConfirm,
    onCancel,
    data,
    loading = false,
}: TransactionConfirmationModalProps) => {
    const [isProcessing, setIsProcessing] = React.useState(false);

    // Reset processing state when modal closes
    React.useEffect(() => {
        if (!visible) {
            setIsProcessing(false);
        }
    }, [visible]);

    if (!data) return null;

    const handleConfirm = async () => {
        setIsProcessing(true);
        try {
            await Promise.resolve(onConfirm());
            // Modal will be closed by parent after successful completion
        } catch (error) {
            console.error('Transaction confirmation error:', error);
            // Keep modal open on error so user can see the issue
        } finally {
            setIsProcessing(false);
        }
    };

    const isLoading = loading || isProcessing;

    const getTheme = () => {
        switch (data.type) {
            case 'DEPOT': return { color: COLORS.success, icon: 'arrow-up-circle', title: 'Confirmation Dépôt' };
            case 'RETRAIT': return { color: COLORS.error, icon: 'arrow-down-circle', title: 'Confirmation Retrait' };
            case 'REMBOURSEMENT': return { color: '#16A34A', icon: 'cash', title: 'Confirmation Remboursement' };
            case 'EMPRUNT': return { color: '#F59E0B', icon: 'wallet', title: 'Confirmation Emprunt' };
            case 'INSCRIPTION': return { color: COLORS.primary, icon: 'person-add', title: 'Confirmation Inscription' };
            case 'SOLIDARITE': return { color: '#059669', icon: 'heart', title: 'Confirmation Solidarité' };
            default: return { color: COLORS.primary, icon: 'alert-circle', title: 'Confirmation Transaction' };
        }
    };

    const theme = getTheme();

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'XAF',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <BlurView intensity={20} style={StyleSheet.absoluteFillObject} tint="dark" />
                <View style={styles.container}>

                    {/* Header */}
                    <LinearGradient
                        colors={[theme.color, theme.color + 'DD']}
                        style={styles.header}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <View style={styles.headerContent}>
                            <Ionicons name={theme.icon as any} size={28} color="white" />
                            <Text style={styles.headerTitle}>{theme.title}</Text>
                        </View>
                    </LinearGradient>

                    <ScrollView style={styles.content}>

                        {/* Amount Banner - Hide if 0 (e.g. New Member Registration) */}
                        {data.amount > 0 && (
                            <View style={styles.amountContainer}>
                                <Text style={styles.amountLabel}>Montant de la transaction</Text>
                                <Text style={[styles.amountValue, { color: theme.color }]}>
                                    {formatCurrency(data.amount)}
                                </Text>
                            </View>
                        )}

                        {/* Warning if any */}
                        {data.warning && (
                            <View style={styles.warningContainer}>
                                <Ionicons name="warning" size={20} color="#B45309" />
                                <Text style={styles.warningText}>{data.warning}</Text>
                            </View>
                        )}

                        {/* Details Card */}
                        <View style={styles.card}>
                            <Text style={styles.sectionTitle}>
                                {data.type === 'INSCRIPTION' && data.amount === 0 ? 'Fiche Inscription' : 'Fiche Descriptive'}
                            </Text>

                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>
                                    {data.type === 'INSCRIPTION' ? 'Nom Membre' : 'Bénéficiaire'}
                                </Text>
                                <Text style={styles.detailValue}>{data.memberName}</Text>
                            </View>
                            {data.memberId && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>ID Membre</Text>
                                    <Text style={styles.detailValue}>{data.memberId}</Text>
                                </View>
                            )}
                            {data.sessionName && (
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Session</Text>
                                    <Text style={styles.detailValue}>{data.sessionName}</Text>
                                </View>
                            )}
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Date</Text>
                                <Text style={styles.detailValue}>
                                    {data.date ? data.date.toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR')}
                                </Text>
                            </View>

                            {/* Dynamic Details */}
                            {data.details && data.details.map((detail, index) => (
                                <View key={index} style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{detail.label}</Text>
                                    <Text style={[
                                        styles.detailValue,
                                        detail.isImportant && { color: theme.color, fontWeight: 'bold' }
                                    ]}>
                                        {detail.value}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        <Text style={styles.footerNote}>
                            Cette action est irréversible. Veuillez vérifier attentivement les informations avant de valider.
                        </Text>

                    </ScrollView>

                    {/* Actions */}
                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={onCancel}
                            disabled={isLoading}
                        >
                            <Text style={styles.cancelButtonText}>Annuler</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.confirmButton,
                                { backgroundColor: isLoading ? '#9CA3AF' : theme.color },
                            ]}
                            onPress={handleConfirm}
                            disabled={isLoading}
                            activeOpacity={isLoading ? 1 : 0.75}
                        >
                            {isLoading ? (
                                <>
                                    <ActivityIndicator size="small" color="white" />
                                    <Text style={styles.confirmButtonText}>Validation...</Text>
                                </>
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={20} color="white" />
                                    <Text style={styles.confirmButtonText}>Confirmer</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: SPACING.md,
    },
    container: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.xl,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    header: {
        padding: SPACING.lg,
        paddingVertical: SPACING.xl,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACING.sm,
    },
    headerTitle: {
        fontSize: FONT_SIZES.xl,
        fontWeight: 'bold',
        color: 'white',
    },
    content: {
        padding: SPACING.lg,
    },
    amountContainer: {
        alignItems: 'center',
        marginBottom: SPACING.lg,
    },
    amountLabel: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    amountValue: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    warningContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFBEB',
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.md,
        marginBottom: SPACING.lg,
        gap: SPACING.sm,
        borderLeftWidth: 4,
        borderLeftColor: '#F59E0B',
    },
    warningText: {
        flex: 1,
        color: '#92400E',
        fontSize: FONT_SIZES.sm,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: SPACING.lg,
    },
    sectionTitle: {
        fontSize: FONT_SIZES.md,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SPACING.md,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        paddingBottom: SPACING.xs,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.sm,
    },
    detailLabel: {
        color: COLORS.textSecondary,
        fontSize: FONT_SIZES.md,
    },
    detailValue: {
        color: COLORS.text,
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        textAlign: 'right',
        flex: 1,
        marginLeft: SPACING.md,
    },
    footerNote: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.sm,
        fontStyle: 'italic',
    },
    footer: {
        flexDirection: 'row',
        padding: SPACING.lg,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        gap: SPACING.md,
    },
    cancelButton: {
        flex: 1,
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.lg,
        backgroundColor: COLORS.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    cancelButtonText: {
        color: COLORS.text,
        fontWeight: '600',
        fontSize: FONT_SIZES.md,
    },
    confirmButton: {
        flex: 2,
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.lg,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: SPACING.sm,
    },
    confirmButtonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: FONT_SIZES.md,
    },
});

export default TransactionConfirmationModal;
