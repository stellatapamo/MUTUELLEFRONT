import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, GOLDEN_THEME } from '../constants/config';
import { BorrowingInterval } from '../types';
import { useAppContext } from '../hooks/useContext';

interface Props {
  isEmpruntPage?: boolean;
}

export const BorrowingCeilingIntervals = (props: Props) => {
  const { isEmpruntPage } = props;
  const { data: appContext, isLoading, error } = useAppContext();
  const intervals = appContext?.borrowingCeilingIntervals || [];

  // 🎨 Sélection du thème selon le contexte
  const activeTheme = isEmpruntPage ? GOLDEN_THEME : COLORS;

  // État de chargement
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={activeTheme.primary} />
        <Text style={[styles.loadingText, { color: activeTheme.textLight || activeTheme.textSecondary }]}>
          Chargement des tranches...
        </Text>
      </View>
    );
  }

  // État d'erreur
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>❌ Erreur de chargement</Text>
        <Text style={[styles.errorSubtext, { color: activeTheme.textLight || activeTheme.textSecondary }]}>
          Impossible de récupérer les tranches d'emprunt
        </Text>
      </View>
    );
  }

  // Aucune donnée disponible
  if (!intervals || intervals.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={[styles.emptyText, { color: activeTheme.textLight || activeTheme.textSecondary }]}>
          Aucune tranche disponible
        </Text>
      </View>
    );
  }

  const formatAmount = (amount: number | null): string => {
    if (amount === null) return '∞';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getMultiplierColor = (multiplier: number): string => {
    if (multiplier >= 4) return COLORS.success;
    if (multiplier >= 2.5) return activeTheme.primary;
    if (multiplier >= 2) return COLORS.warning;
    return COLORS.error;
  };

  return (
    <ScrollView style={styles.container}>
      {/* En-tête */}
      {!isEmpruntPage && (
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: activeTheme.text }]}>
            Grille des Tranches d'Emprunt
          </Text>
          <Text style={[styles.headerSubtitle, { color: activeTheme.textLight || activeTheme.textSecondary }]}>
            {intervals.length} tranches disponibles
          </Text>
        </View>
      )}

      {/* Tableau */}
      <View style={[styles.tableContainer, { borderColor: activeTheme.border }]}>
        {/* En-tête du tableau */}
        <View style={[styles.tableHeader, { backgroundColor: activeTheme.primary }]}>
          <Text style={[styles.tableHeaderCell, styles.trancheColumn]}>Tranche</Text>
          <Text style={[styles.tableHeaderCell, styles.epargneColumn]}>Épargne</Text>
          <Text style={[styles.tableHeaderCell, styles.multiplierColumn]}>Multi.</Text>
          <Text style={[styles.tableHeaderCell, styles.plafondColumn]}>Plafond max</Text>
        </View>

        {/* Lignes du tableau */}
        {intervals.map((interval, index) => (
          <View
            key={interval.id}
            style={[
              styles.tableRow,
              { borderBottomColor: activeTheme.border },
              index % 2 === 0 && { backgroundColor: activeTheme.surface }
            ]}
          >
            {/* Colonne Tranche */}
            <View style={[styles.tableCell, styles.trancheColumn]}>
              <View style={[
                styles.trancheBadge,
                { backgroundColor: isEmpruntPage ? `${activeTheme.primary}15` : COLORS.primaryWithOpacity(0.15) }
              ]}>
                <Text style={[styles.trancheText, { color: activeTheme.primary }]}>
                  {index + 1}
                </Text>
              </View>
            </View>

            {/* Colonne Épargne */}
            <View style={[styles.tableCell, styles.epargneColumn]}>
              <Text style={[styles.epargneMin, { color: activeTheme.text }]}>
                {formatAmount(interval.minEpargne)}
              </Text>
              <Text style={[styles.epargneArrow, { color: activeTheme.textLight || COLORS.greyMedium }]}>
                →
              </Text>
              <Text style={[styles.epargneMax, { color: activeTheme.text }]}>
                {formatAmount(interval.maxEpargne)}
              </Text>
            </View>

            {/* Colonne Multiplicateur */}
            <View style={[styles.tableCell, styles.multiplierColumn]}>
              <View style={[
                styles.multiplierBadge,
                { backgroundColor: getMultiplierColor(interval.multiplier) }
              ]}>
                <Text style={styles.multiplierText}>×{interval.multiplier}</Text>
              </View>
            </View>

            {/* Colonne Plafond */}
            <View style={[styles.tableCell, styles.plafondColumn]}>
              {interval.maxPlafond ? (
                <Text style={[styles.plafondValue, { color: activeTheme.text }]}>
                  {formatAmount(interval.maxPlafond)}
                </Text>
              ) : (
                <Text style={styles.unlimitedText}>-</Text>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Note informative */}
      <View style={[
        styles.infoBox,
        {
          backgroundColor: isEmpruntPage ? `${activeTheme.primary}10` : COLORS.primaryWithOpacity(0.05),
          borderLeftColor: activeTheme.primary
        }
      ]}>
        <Text style={[styles.infoText, { color: activeTheme.textLight || activeTheme.textSecondary }]}>
          💡 Le montant empruntable est calculé en multipliant votre épargne par le multiplicateur de votre tranche.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING?.md || 16,
    fontSize: FONT_SIZES?.md || 16,
  },
  errorText: {
    fontSize: FONT_SIZES?.lg || 18,
    fontWeight: '700',
    color: COLORS.error,
    marginBottom: SPACING?.xs || 8,
  },
  errorSubtext: {
    fontSize: FONT_SIZES?.sm || 14,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES?.md || 16,
  },
  header: {
    paddingHorizontal: SPACING?.xs,
    paddingVertical: SPACING?.md || 16,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: FONT_SIZES?.xl || 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES?.sm || 14,
  },
  tableContainer: {
    borderRadius: BORDER_RADIUS?.sm || 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    fontSize: FONT_SIZES?.xs || 12,
    fontWeight: '700',
    color: COLORS.textInverse,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  tableCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trancheColumn: {
    width: '15%',
  },
  epargneColumn: {
    width: '40%',
  },
  multiplierColumn: {
    width: '20%',
  },
  plafondColumn: {
    width: '25%',
  },
  trancheBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trancheText: {
    fontSize: FONT_SIZES?.md || 16,
    fontWeight: '700',
  },
  epargneMin: {
    fontSize: FONT_SIZES?.xs || 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  epargneArrow: {
    fontSize: FONT_SIZES?.xs || 12,
    marginVertical: 2,
  },
  epargneMax: {
    fontSize: FONT_SIZES?.xs || 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  multiplierBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS?.md || 8,
  },
  multiplierText: {
    fontSize: FONT_SIZES?.sm || 14,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  plafondValue: {
    fontSize: FONT_SIZES?.xs || 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  unlimitedText: {
    fontSize: FONT_SIZES?.lg || 18,
    fontWeight: '600',
    color: COLORS.success,
  },
  infoBox: {
    marginTop: SPACING?.sm,
    marginBottom: SPACING?.lg || 20,
    padding: SPACING?.md || 16,
    borderRadius: BORDER_RADIUS?.lg || 16,
    borderLeftWidth: 4,
  },
  infoText: {
    fontSize: FONT_SIZES?.sm || 14,
    lineHeight: 20,
  },
});