import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES } from "../constants/config";
import { useSessions } from "../hooks/useSession";
import { useExercices } from "../hooks/useExercise";

const { height } = Dimensions.get("window");

// ── Couleurs du thème Ambre/Or ────────────────────────────────────────────────
const AMBER = "#D97706";
const AMBER_LIGHT = "#F59E0B";
const AMBER_BG = "#FFFBEB";
const AMBER_BORDER = "#FCD34D";

// ── Helpers ───────────────────────────────────────────────────────────────────

function safeDate(raw: any): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { 
    day: "2-digit", 
    month: "long", 
    year: "numeric" 
  });
}

// Nouvelle fonction pour éviter la redondance des dates
function formatExerciseDate(start: any, end: any): string {
  const startStr = safeDate(start);
  if (startStr === "—") return "—";

  const endStr = safeDate(end);
  if (endStr === "—" || startStr === endStr) {
    return startStr;
  }

  return `${startStr} → ${endStr}`;
}

function statusLabel(status: string | undefined): string {
  const map: Record<string, string> = {
    IN_PROGRESS: "En cours",
    EN_COURS: "En cours",
    PLANNED: "Planifié",
    COMPLETED: "Clôturé",
    CLOSED: "Clôturé",
    CANCELLED: "Annulé",
  };
  return map[(status || "").toUpperCase()] || status || "—";
}

function statusColor(status: string | undefined): string {
  const s = (status || "").toUpperCase();
  if (["IN_PROGRESS", "EN_COURS"].includes(s)) return "#10B981";
  if (s === "PLANNED") return AMBER;
  return COLORS.error;
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface ExportReportModalProps {
  visible: boolean;
  onClose: () => void;
  onExport: (type: "session" | "exercise", item: any) => Promise<void>;
  exporting: boolean;
}

// ── Composant ─────────────────────────────────────────────────────────────────

export default function ExportReportModal({
  visible,
  onClose,
  onExport,
  exporting,
}: ExportReportModalProps) {
  const [reportType, setReportType] = useState<"session" | "exercise">("session");
  const [selectedId, setSelectedId] = useState<string | number | null>(null);

  const { data: sessions, isLoading: loadingSessions } = useSessions();
  const { data: exercises, isLoading: loadingExercises } = useExercices();

  const items = useMemo(
    () => (reportType === "session" ? sessions || [] : exercises || []),
    [reportType, sessions, exercises]
  );

  const selectedItem = useMemo(
    () => items.find((i: any) => i.id === selectedId) || null,
    [items, selectedId]
  );

  const handleExport = async () => {
    if (!selectedItem || exporting) return;
    await onExport(reportType, selectedItem);
  };

  const renderItem = ({ item }: { item: any }) => {
    const isSelected = item.id === selectedId;
    const name = item.name || item.nom || "Sans nom";
    const stat = item.status || item.statut;

    // Dates
    const start = item.startDate || item.start_date || item.date_debut || item.date_session || item.createdAt || item.created_at;
    const end = item.endDate || item.end_date || item.date_fin;

    const subText =
      reportType === "session"
        ? `Début : ${safeDate(start)}`
        : formatExerciseDate(start, end);

    return (
      <TouchableOpacity
        style={[styles.itemCard, isSelected && styles.itemCardSelected]}
        onPress={() => setSelectedId(item.id)}
        activeOpacity={0.75}
      >
        <View style={[styles.itemIcon, { backgroundColor: isSelected ? AMBER + "20" : COLORS.surface }]}>
          <Ionicons
            name={reportType === "session" ? "people" : "calendar"}
            size={22}
            color={isSelected ? AMBER : COLORS.textSecondary}
          />
        </View>

        <View style={styles.itemInfo}>
          <Text style={[styles.itemName, isSelected && { color: AMBER }]}>{name}</Text>
          <Text style={styles.itemSub}>{subText}</Text>
          
          {/* Badge statut */}
          <View style={[styles.statBadge, { backgroundColor: statusColor(stat) + "20" }]}>
            <Text style={[styles.statBadgeText, { color: statusColor(stat) }]}>
              {statusLabel(stat)}
            </Text>
          </View>
        </View>

        {isSelected && (
          <Ionicons name="checkmark-circle" size={26} color={AMBER} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <BlurView intensity={20} style={StyleSheet.absoluteFillObject} />

      <View style={styles.overlay}>
        <View style={styles.container}>

          {/* ── Header ── */}
          <LinearGradient
            colors={[AMBER, "#B45309"]}
            style={styles.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.headerTitle}>Exporter Rapport PDF</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </LinearGradient>

          {/* ── Corps ── */}
          <View style={styles.body}>

            {/* Type de rapport */}
            <Text style={styles.sectionLabel}>Type de Rapport</Text>
            <View style={styles.typeRow}>
              {(["session", "exercise"] as const).map((t) => {
                const active = reportType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typeBtn, active && styles.typeBtnActive]}
                    onPress={() => { 
                      setReportType(t); 
                      setSelectedId(null); 
                    }}
                  >
                    <Ionicons
                      name={t === "session" ? "people" : "calendar"}
                      size={18}
                      color={active ? "white" : COLORS.textSecondary}
                    />
                    <Text style={[styles.typeBtnText, active && styles.typeBtnTextActive]}>
                      {t === "session" ? "Session" : "Exercice"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Liste */}
            <Text style={styles.sectionLabel}>
              Choisir {reportType === "session" ? "la Session" : "l'Exercice"}
            </Text>

            {loadingSessions || loadingExercises ? (
              <ActivityIndicator size="large" color={AMBER} style={{ marginTop: 40 }} />
            ) : (
              <FlatList
                data={items}
                renderItem={renderItem}
                keyExtractor={(i) => i.id.toString()}
                contentContainerStyle={{ paddingBottom: SPACING.lg }}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <Ionicons name="folder-open-outline" size={40} color={COLORS.textLight} />
                    <Text style={styles.emptyText}>Aucun élément trouvé</Text>
                  </View>
                }
              />
            )}
          </View>

          {/* ── Footer ── */}
          <View style={styles.footer}>
            {selectedItem && (
              <View style={styles.selectedRecap}>
                <Ionicons name="document-text-outline" size={16} color={AMBER} />
                <Text style={styles.selectedRecapText} numberOfLines={1}>
                  {selectedItem.name || selectedItem.nom}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.exportBtn, (!selectedId || exporting) && styles.exportBtnDisabled]}
              onPress={handleExport}
              disabled={!selectedId || exporting}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={!selectedId || exporting ? [COLORS.textLight, COLORS.textLight] : [AMBER_LIGHT, AMBER]}
                style={styles.exportGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {exporting ? (
                  <>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.exportBtnText}>Génération en cours...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="cloud-download-outline" size={20} color="white" />
                    <Text style={styles.exportBtnText}>Exporter en PDF</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

// ── Styles (inchangés) ────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  container: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: height * 0.88,
    overflow: "hidden",
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: 18,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: "white",
  },
  closeBtn: {
    padding: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
  },

  body: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  sectionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: SPACING.sm,
    marginTop: SPACING.sm,
  },

  typeRow: {
    flexDirection: "row",
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  typeBtnActive: {
    backgroundColor: AMBER,
    borderColor: AMBER,
  },
  typeBtnText: {
    fontWeight: "600",
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.sm,
  },
  typeBtnTextActive: {
    color: "white",
  },

  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  itemCardSelected: {
    borderColor: AMBER,
    backgroundColor: AMBER_BG,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: SPACING.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 2,
  },
  itemSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  statBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },

  emptyBox: {
    alignItems: "center",
    marginTop: 50,
    gap: 10,
  },
  emptyText: {
    color: COLORS.textLight,
    fontSize: FONT_SIZES.sm,
  },

  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  selectedRecap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: AMBER_BG,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: AMBER_BORDER,
  },
  selectedRecapText: {
    flex: 1,
    fontSize: 13,
    color: AMBER,
    fontWeight: "600",
  },
  exportBtn: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
  },
  exportBtnDisabled: {
    opacity: 0.55,
  },
  exportGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: SPACING.sm,
  },
  exportBtnText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "bold",
    color: "white",
  },
});