import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    Modal,
    TextInput,
    ActivityIndicator,
    Platform,
    Dimensions,
    KeyboardAvoidingView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../constants/config";
import api from "../api/axiosInstance";
import { API_ENDPOINTS } from "../constants/api";

const { width, height } = Dimensions.get("window");

interface SessionModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (data: any) => Promise<void>;
    loading: boolean;
    initialData?: any;
}

interface FormData {
    name: string;
    exerciceId: number | null;
    agapeAmountPerMember: string;
}

export default function SessionModal({ visible, onClose, onSubmit, loading, initialData }: SessionModalProps) {
    const [formData, setFormData] = useState<FormData>({
        name: "",
        exerciceId: null,
        agapeAmountPerMember: "45000",
    });

    const [exercices, setExercices] = useState<any[]>([]);
    const [loadingExercices, setLoadingExercices] = useState(false);

    const [globalConfig, setGlobalConfig] = useState<any>(null);

    useEffect(() => {
        if (visible) {
            cargarExercices();
            cargarConfig();
            console.log("🔍 SessionModal OPEN - InitialData:", JSON.stringify(initialData, null, 2));

            if (initialData) {
                const extractedId = initialData.exerciceId
                    ?? (typeof initialData.exercice === 'object' ? initialData.exercice?.id : initialData.exercice)
                    ?? null;

                console.log("🆔 Extracted Exercice ID:", extractedId);

                setFormData({
                    name: initialData.name || initialData.nom || "",
                    exerciceId: extractedId,
                    agapeAmountPerMember: (initialData.agapeAmountPerMember || globalConfig?.agapeAmountPerMember || 45000).toString(),
                });
            } else {
                setFormData({
                    name: "",
                    exerciceId: null,
                    agapeAmountPerMember: (globalConfig?.agapeAmountPerMember || 45000).toString(),
                });
            }
        }
    }, [visible, initialData]);

    const cargarExercices = async () => {
        setLoadingExercices(true);
        try {
            const response = await api.get(API_ENDPOINTS.exercices || '/api/exercices');
            let data = Array.isArray(response.data) ? response.data : (response.data?.results || []);
            
            // Filter only active exercises (IN_PROGRESS, EN_COURS, ACTIVE or is_en_cours flag)
            data = data.filter((ex: any) => {
                const status = (ex.status || ex.statut || "").toUpperCase();
                return ['IN_PROGRESS', 'EN_COURS', 'ACTIVE'].includes(status) 
                    || ex.is_en_cours === true
                    || ex.inProgress === true;
            });
            
            setExercices(data);
        } catch (err) {
            console.log("Erreur chargement exercices :", err);
        } finally {
            setLoadingExercices(false);
        }
    };

    const cargarConfig = async () => {
        try {
            const response = await api.get(API_ENDPOINTS.configCurrent || '/api/config/current');
            setGlobalConfig(response.data);
        } catch (err) {
            console.log("Erreur chargement config :", err);
        }
    };

    const handleSubmit = async () => {
        if (!formData.name.trim()) {
            Alert.alert("Erreur", "Le nom de la session est requis");
            return;
        }
        if (!formData.exerciceId) {
            Alert.alert("Erreur", "Veuillez sélectionner un exercice");
            return;
        }

        // Base payload construction
        let payload: any = {
            name: formData.name.trim(),
            exerciceId: formData.exerciceId,
            agapeAmountPerMember: parseFloat(formData.agapeAmountPerMember) || 0,
        };

        if (initialData) {
            console.log("📤 Update Session:", JSON.stringify(payload));
            await onSubmit(payload);
        } else {
            // Addition: Mark as inProgress for new sessions
            payload.inProgress = true;
            payload.status = 'EN_COURS';
            console.log("📤 Create Session:", payload);
            await onSubmit(payload);
        }
    };


    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
            <BlurView intensity={20} style={StyleSheet.absoluteFillObject} />
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.modalOverlay}
            >
                <View style={styles.modalContainer}>
                    <LinearGradient
                        colors={["#4361EE", "#3A86FF"]}
                        style={styles.modalHeader}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <View style={styles.headerContent}>
                            <View style={styles.headerLeft}>
                                <Ionicons name="calendar" size={24} color="white" />
                                <Text style={styles.modalTitle}>
                                    {initialData ? "Modifier la Session" : "Nouvelle Session"}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={onClose} style={styles.closeButton} disabled={loading}>
                                <Ionicons name="close" size={24} color="white" />
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>

                    <ScrollView 
                        style={styles.modalBody} 
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: 20 }}
                    >
                        <View style={styles.formSection}>
                            <Text style={styles.sectionLabel}>IDENTIFICATION</Text>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Nom de la session</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.name}
                                    onChangeText={(text) => setFormData({ ...formData, name: text })}
                                    placeholder="Ex: Session Janvier 2026"
                                    placeholderTextColor={COLORS.textLight}
                                    editable={!loading}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Montant Agapé</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.agapeAmountPerMember}
                                    onChangeText={(text) => setFormData({ ...formData, agapeAmountPerMember: text })}
                                    placeholder="45000"
                                    keyboardType="numeric"
                                    placeholderTextColor={COLORS.textLight}
                                    editable={!loading}
                                />
                            </View>
                        </View>


                        <View style={styles.formSection}>
                            <Text style={styles.sectionLabel}>EXERCICE ASSOCIÉ</Text>
                            {loadingExercices ? (
                                <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
                            ) : (
                                <View style={styles.exercicesGrid}>
                                    {exercices.map((ex) => {
                                        const selected = formData.exerciceId === ex.id;
                                        return (
                                            <TouchableOpacity
                                                key={ex.id}
                                                onPress={() => setFormData({ ...formData, exerciceId: ex.id })}
                                                style={[styles.exerciseOption, selected && styles.exerciseOptionSelected]}
                                            >
                                                <Ionicons
                                                    name={selected ? "radio-button-on" : "radio-button-off"}
                                                    size={18}
                                                    color={selected ? "#4361EE" : COLORS.textLight}
                                                />
                                                <Text style={[styles.exerciseOptionText, selected && styles.exerciseOptionTextSelected]}>
                                                    {ex.name || ex.nom}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            )}
                        </View>
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={loading}>
                            <Text style={styles.cancelButtonText}>Annuler</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            <LinearGradient
                                colors={loading ? [COLORS.textLight, COLORS.textLight] : ["#4361EE", "#3A86FF"]}
                                style={styles.submitButtonGradient}
                            >
                                {loading ? <ActivityIndicator size="small" color="white" /> : (
                                    <Text style={styles.submitButtonText}>
                                        {initialData ? "Enregistrer" : "Créer Session"}
                                    </Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>

        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: "flex-end", // Bottom-aligned to handle keyboard better
        alignItems: "center",
        paddingHorizontal: SPACING.md,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    // keyboardView removed as merged
    modalContainer: {
        width: '100%',
        maxWidth: 500,
        backgroundColor: COLORS.background,
        borderRadius: BORDER_RADIUS.xl,
        maxHeight: '100%', // Use percentage to adapt to KeyboardAvoidingView padding
        overflow: "hidden",
        elevation: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
    },
    modalHeader: {
        padding: SPACING.lg,
    },
    headerContent: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.sm,
    },
    modalTitle: {
        fontSize: FONT_SIZES.xl,
        fontWeight: "bold",
        color: "white",
    },
    closeButton: {
        padding: SPACING.xs,
    },
    modalBody: {
        padding: SPACING.lg,
    },
    formSection: {
        marginBottom: SPACING.xl,
    },
    sectionLabel: {
        fontSize: 12,
        fontWeight: "800",
        color: COLORS.textLight,
        letterSpacing: 1,
        marginBottom: SPACING.md,
    },
    inputGroup: {
        marginBottom: SPACING.md,
    },
    inputLabel: {
        fontSize: FONT_SIZES.sm,
        fontWeight: "600",
        color: COLORS.text,
        marginBottom: 6,
    },
    textInput: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.md,
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    exercicesGrid: {
        gap: SPACING.xs,
    },
    exerciseOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SPACING.md,
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        gap: SPACING.sm,
    },
    exerciseOptionSelected: {
        borderColor: "#4361EE",
        backgroundColor: "#4361EE" + "10",
    },
    exerciseOptionText: {
        fontSize: FONT_SIZES.md,
        fontWeight: "500",
        color: COLORS.text,
    },
    exerciseOptionTextSelected: {
        color: "#4361EE",
        fontWeight: "700",
    },
    modalFooter: {
        flexDirection: "row",
        padding: SPACING.lg,
        gap: SPACING.md,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    cancelButton: {
        flex: 1,
        padding: SPACING.md,
        borderRadius: BORDER_RADIUS.lg,
        backgroundColor: COLORS.surface,
        alignItems: "center",
        justifyContent: "center",
    },
    cancelButtonText: {
        fontSize: FONT_SIZES.md,
        fontWeight: "600",
        color: COLORS.textSecondary,
    },
    submitButton: {
        flex: 2,
        borderRadius: BORDER_RADIUS.lg,
        overflow: "hidden",
    },
    submitButtonGradient: {
        padding: SPACING.md,
        alignItems: "center",
        justifyContent: "center",
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: FONT_SIZES.md,
        fontWeight: "bold",
        color: "white",
    },
});
