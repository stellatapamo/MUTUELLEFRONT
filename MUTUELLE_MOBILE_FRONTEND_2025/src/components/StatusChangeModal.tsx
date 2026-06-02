import React, { useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, BORDER_RADIUS } from '../constants/config';

interface Props {
  visible: boolean;
  type: 'exercise' | 'session';
  items: any[];
  onClose: () => void;
  onUpdateStatus: (item: any, newStatus: string) => void;
  onDelete?: (item: any) => void;
  isLoading: boolean;
}

// ── Helpers statut ────────────────────────────────────────────────────────────

function getRawStatus(item: any): string {
  return (item.status || item.statut || '').toUpperCase();
}

function isOpen(item: any): boolean {
  const s = getRawStatus(item);
  return ['IN_PROGRESS', 'EN_COURS', 'ACTIVE'].includes(s)
    || item.is_en_cours === true
    || item.inProgress === true;
}

function isPlanned(item: any): boolean {
  return getRawStatus(item) === 'PLANNED';
}

function isClosed(item: any): boolean {
  return ['COMPLETED', 'CLOSED', 'CANCELLED'].includes(getRawStatus(item));
}

function statusLabel(item: any, type: 'exercise' | 'session'): string {
  const s = getRawStatus(item);
  const map: Record<string, string> = {
    IN_PROGRESS: 'En cours',
    EN_COURS: 'En cours',
    PLANNED: 'Planifié',
    COMPLETED: type === 'session' ? 'Clôturée' : 'Clôturé',
    CLOSED: type === 'session' ? 'Clôturée' : 'Clôturé',
    CANCELLED: 'Annulé',
  };
  return map[s] || s || 'Inconnu';
}

function statusColor(item: any): string {
  if (isOpen(item)) return COLORS.success;
  if (isPlanned(item)) return '#F59E0B';
  if (isClosed(item)) return COLORS.error;
  return COLORS.textSecondary;
}

// ── Composant ─────────────────────────────────────────────────────────────────

export default function StatusChangeModal({
  visible, type, items, onClose, onUpdateStatus, onDelete, isLoading,
}: Props) {
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isReopening, setIsReopening] = useState(false);
  const [otpAdmin, setOtpAdmin] = useState('');
  const [otpPresident, setOtpPresident] = useState('');
  const [otpTreasurer, setOtpTreasurer] = useState('');

  const itemType = type === 'exercise' ? "l'exercice" : "la session";
  const title = type === 'exercise' ? "Sélectionner un exercice" : "Sélectionner une session";

  const handleClose = () => {
    setSelectedItem(null);
    setIsReopening(false);
    setOtpAdmin('');
    setOtpPresident('');
    setOtpTreasurer('');
    onClose();
  };

  const confirmClose = () => {
    // Demande confirmation avant clôture définitive
    Alert.alert(
      "⚠️ Clôture définitive",
      `Êtes-vous sûr de vouloir clôturer ${itemType} "${selectedItem?.name || selectedItem?.nom}" ?\n\nCette action est IRRÉVERSIBLE.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Clôturer définitivement",
          style: "destructive",
          onPress: () => {
            onUpdateStatus(selectedItem, 'CLOSED');
            setSelectedItem(null);
          },
        },
      ]
    );
  };

  const handleOpen = () => {
    onUpdateStatus(selectedItem, 'IN_PROGRESS');
    setSelectedItem(null);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.content}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>

            {/* ── Liste ── */}
            {!selectedItem ? (
              items.length === 0 ? (
                <Text style={styles.emptyText}>Aucun élément disponible</Text>
              ) : (
                items.map(item => {
                  const color = statusColor(item);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.itemCard}
                      onPress={() => setSelectedItem(item)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>{item.name || item.nom || "Sans nom"}</Text>
                        {isClosed(item) && (
                          <Text style={styles.itemSubtext}>Clôturé — lecture seule</Text>
                        )}
                      </View>
                      <View style={[styles.badge, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.badgeText, { color }]} >
                          {statusLabel(item, type)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )

            ) : (
              /* ── Détail item sélectionné ── */
              <View style={styles.actionContainer}>
                <Text style={styles.selectedText}>{selectedItem.name || selectedItem.nom}</Text>

                {/* Statut actuel */}
                <View style={styles.statusRow}>
                  <Text style={styles.statusRowLabel}>Statut actuel :</Text>
                  <View style={[styles.badge, { backgroundColor: statusColor(selectedItem) + '20' }]}>
                    <Text style={[styles.badgeText, { color: statusColor(selectedItem) }]}>
                      {statusLabel(selectedItem, type)}
                    </Text>
                  </View>
                </View>

                {isLoading ? (
                  <ActivityIndicator size="large" color={COLORS.primary} style={{ margin: 24 }} />

                ) : isClosed(selectedItem) ? (
                  /* ── Clôturé — proposer réouverture ── */
                  <>
                    <View style={styles.lockedBox}>
                      <Ionicons name="archive-outline" size={32} color={COLORS.error} style={{ marginBottom: 10 }} />
                      <Text style={styles.lockedTitle}>Clôturé définitivement</Text>
                      <Text style={styles.lockedText}>
                        {type === 'session'
                          ? "Cette session a été clôturée. Elle est archivée et ne peut plus être modifiée."
                          : "Cet exercice a été clôturé. Il est archivé et ne peut plus être modifié."}
                      </Text>
                    </View>

                    {!isReopening ? (
                      <View style={{ width: '100%', gap: 10, marginTop: 10 }}>
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#4361EE', marginBottom: 0 }]} onPress={() => setIsReopening(true)}>
                          <Ionicons name="lock-open-outline" size={20} color="white" style={{ marginRight: 8 }} />
                          <Text style={styles.actionBtnText}>Réouvrir</Text>
                        </TouchableOpacity>
                        {onDelete && (
                          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.error, marginBottom: 0 }]} onPress={() => {
                            onDelete(selectedItem);
                          }}>
                            <Ionicons name="trash-outline" size={20} color="white" style={{ marginRight: 8 }} />
                            <Text style={styles.actionBtnText}>Supprimer</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : (
                      <View style={styles.reopenSection}>
                        <Text style={styles.reopenTitle}>Saisir les codes d'autorisation :</Text>
                        <TextInput style={styles.otpInput} placeholder="OTP Admin" value={otpAdmin} onChangeText={setOtpAdmin} keyboardType="number-pad" />
                        <TextInput style={styles.otpInput} placeholder="OTP Président" value={otpPresident} onChangeText={setOtpPresident} keyboardType="number-pad" />
                        <TextInput style={styles.otpInput} placeholder="OTP Trésorier" value={otpTreasurer} onChangeText={setOtpTreasurer} keyboardType="number-pad" />
                        <TouchableOpacity 
                          style={[styles.actionBtn, { backgroundColor: COLORS.success, marginTop: 10, opacity: (otpAdmin && otpPresident && otpTreasurer) ? 1 : 0.5 }]} 
                          disabled={!otpAdmin || !otpPresident || !otpTreasurer}
                          onPress={() => {
                            Alert.alert("Fonctionnalité en construction", "Les codes OTP ont été saisis. L'API de réouverture sera appelée ici lorsqu'elle sera disponible.");
                            handleClose();
                          }}
                        >
                          <Ionicons name="checkmark-circle" size={20} color="white" style={{ marginRight: 8 }} />
                          <Text style={styles.actionBtnText}>Confirmer la réouverture</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <TouchableOpacity style={styles.backLink} onPress={() => { setSelectedItem(null); setIsReopening(false); }}>
                      <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.backLinkText}>Retour à la liste</Text>
                    </TouchableOpacity>
                  </>

                ) : isOpen(selectedItem) ? (
                  /* ── En cours — proposer clôture ── */
                  <>
                    {/* Avertissement clôture */}
                    <View style={styles.warningBox}>
                      <Ionicons name="warning-outline" size={20} color="#F59E0B" />
                      <Text style={styles.warningText}>
                        Clôturer {itemType} est <Text style={{ fontWeight: 'bold' }}>définitif et irréversible</Text>.
                        Assurez-vous que la caisse est suffisante.
                      </Text>
                    </View>

                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.error }]} onPress={confirmClose}>
                      <Ionicons name="lock-closed-outline" size={20} color="white" style={{ marginRight: 8 }} />
                      <Text style={styles.actionBtnText}>
                        {type === 'session' ? 'Clôturer la session' : "Clôturer l'exercice"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backLink} onPress={() => setSelectedItem(null)}>
                      <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.backLinkText}>Annuler</Text>
                    </TouchableOpacity>
                  </>

                ) : isPlanned(selectedItem) ? (
                  /* ── Planifié — proposer démarrage ── */
                  <>
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.success }]} onPress={handleOpen}>
                      <Ionicons name="play-circle-outline" size={20} color="white" style={{ marginRight: 8 }} />
                      <Text style={styles.actionBtnText}>
                        {type === 'session' ? 'Démarrer la session' : "Démarrer l'exercice"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backLink} onPress={() => setSelectedItem(null)}>
                      <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.backLinkText}>Annuler</Text>
                    </TouchableOpacity>
                  </>

                ) : (
                  /* ── Statut inconnu ── */
                  <>
                    <Text style={styles.lockedText}>Statut non reconnu : {getRawStatus(selectedItem)}</Text>
                    <TouchableOpacity style={styles.backLink} onPress={() => setSelectedItem(null)}>
                      <Ionicons name="arrow-back" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.backLinkText}>Retour</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '80%',
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  list: { flexGrow: 0 },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, marginVertical: 20 },

  // Liste items
  itemCard: {
    padding: 15,
    backgroundColor: COLORS.surface,
    marginBottom: 10,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  itemSubtext: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, fontStyle: 'italic' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },

  // Détail
  actionContainer: { paddingVertical: 10, alignItems: 'center' },
  selectedText: { fontSize: 18, textAlign: 'center', fontWeight: 'bold', color: COLORS.text, marginBottom: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 8 },
  statusRowLabel: { fontSize: 14, color: COLORS.textSecondary },

  // Bouton action
  actionBtn: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 8,
  },
  actionBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

  // Retour
  backLink: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 6 },
  backLinkText: { color: COLORS.textSecondary, fontSize: 15 },

  // Warning
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F59E0B15',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F59E0B40',
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  warningText: { flex: 1, fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },

  // Clôturé
  lockedBox: {
    alignItems: 'center',
    backgroundColor: COLORS.error + '10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error + '30',
    padding: 20,
    width: '100%',
    marginBottom: 10,
  },
  lockedTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.error, marginBottom: 8 },
  lockedText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },

  // Réouverture
  reopenSection: {
    width: '100%',
    marginTop: 10,
  },
  reopenTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    color: COLORS.text,
  },
  otpInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.textLight,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    width: '100%',
    color: COLORS.text,
    fontSize: 16,
    textAlign: 'center',
    letterSpacing: 2,
  },
});