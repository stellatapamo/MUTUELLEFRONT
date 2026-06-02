import { shareAsync } from "expo-sharing";
import { downloadAsync, documentDirectory, cacheDirectory } from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { API_BASE_URL, API_ENDPOINTS } from "../constants/api";
import { ASYNC_STORAGE_KEYS } from "../constants/config";
import api from "../api/axiosInstance";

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

function formatMoney(amount: any): string {
  if (amount === undefined || amount === null) return "0 FCFA";
  const n = parseFloat(amount);
  if (isNaN(n)) return "0 FCFA";
  return `${n.toLocaleString("fr-FR")} FCFA`;
}

function safeName(raw: string): string {
  return (raw || "rapport")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_|_$/g, "");
}

// ── Récupération des données bilan depuis l'API ───────────────────────────────

async function fetchBilanData(type: "session" | "exercise", id: string): Promise<any> {
  try {
    const endpoint =
      type === "session"
        ? API_ENDPOINTS.bilanMutuelleSession(id)
        : API_ENDPOINTS.bilanMutuelleExercice(id);
    const response = await api.get(endpoint) as any;
    return response.data || response;
  } catch (e) {
    console.warn("[PDF] Impossible de charger les données bilan JSON:", e);
    return null;
  }
}

async function fetchMembersData(type: "session" | "exercise", id: string): Promise<any[]> {
  try {
    const endpoint =
      type === "session"
        ? API_ENDPOINTS.bilanSessionMembers(id)
        : API_ENDPOINTS.bilanExerciceMembers(id);
    const response = await api.get(endpoint) as any;
    const data = response.data || response;
    return Array.isArray(data) ? data : data?.results || data?.members || [];
  } catch (e) {
    console.warn("[PDF] Impossible de charger les membres bilan:", e);
    return [];
  }
}

// ── Génération HTML ───────────────────────────────────────────────────────────

function buildHtml(
  type: "session" | "exercise",
  item: any,
  bilan: any,
  members: any[]
): string {
  const itemName = item.name || item.nom || "Rapport Financier";
  const now = new Date();
  const dateStr = now.toLocaleDateString("fr-FR", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  const start = safeDate(
    item.startDate || 
    item.start_date || 
    item.date_debut || 
    item.date_session ||
    item.createdAt ||
    item.created_at
  );
  
  const endRaw = item.endDate || item.end_date || item.date_fin;
  const end = safeDate(endRaw);

  // Correction intelligente : suppression du tiret "→ —"
  let periode = "";
  if (type === "session") {
    periode = `Début : ${start}`;
  } else {
    if (!endRaw || end === "—") {
      periode = `Du ${start}`;                    // Exercice en cours
    } else if (start === end) {
      periode = start;
    } else {
      periode = `${start} → ${end}`;
    }
  }

  // ── Données financières ──
  const tresor = bilan?.trésor_total ?? bilan?.tresor_total ?? bilan?.savingAmount ?? 0;
  const fondsSocial = bilan?.fonds_social ?? bilan?.solidarityAmount ?? bilan?.totalSolidarity ?? 0;
  const emprunts = bilan?.emprunts_en_cours ?? bilan?.totalBorrow ?? bilan?.borrowAmount ?? 0;
  const situationNette = bilan?.situation_nette ?? bilan?.netAmount ?? (tresor + fondsSocial - emprunts);
  const totalInscriptions = bilan?.total_inscriptions ?? bilan?.registrationAmount ?? 0;
  const totalAgape = bilan?.total_agape ?? bilan?.agapeAmount ?? 0;
  const totalSolidarite = bilan?.total_solidarite ?? bilan?.solidarityCollected ?? fondsSocial;
  const nbMembres = bilan?.nombre_membres ?? members.length ?? 0;

  // ── Tableau des membres ──
  const membersHtml = members.length > 0
    ? `
    <div class="section">
      <div class="section-title">Situation des Membres (${nbMembres})</div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Membre</th>
            <th>Épargne</th>
            <th>Solidarité</th>
            <th>Inscription</th>
            <th>Emprunt</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${members.map((m: any, i: number) => {
            const nom = m.nom_complet || m.fullName || `${m.firstname || ""} ${m.lastname || ""}`.trim() || `Membre ${i + 1}`;
            const epargne = formatMoney(m.epargne ?? m.savingAmount ?? m.epargne_totale ?? 0);
            const solidarite = formatMoney(m.solidarite ?? m.solidarityAmount ?? m.montant_solidarite ?? 0);
            const inscription = formatMoney(m.inscription ?? m.registrationAmount ?? m.montant_inscription ?? 0);
            const emprunt = formatMoney(m.emprunt ?? m.borrowAmount ?? m.montant_emprunt ?? 0);
            const enRegle = m.en_regle ?? m.isActive ?? false;
            return `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${nom}</strong></td>
              <td style="color:#059669;">${epargne}</td>
              <td>${solidarite}</td>
              <td>${inscription}</td>
              <td style="color:${parseFloat(m.emprunt ?? m.borrowAmount ?? 0) > 0 ? '#DC2626' : '#374151'};">${emprunt}</td>
              <td>
                <span style="background:${enRegle ? '#D1FAE5' : '#FEE2E2'}; color:${enRegle ? '#059669' : '#DC2626'}; padding:4px 10px; border-radius:12px; font-size:12px; font-weight:700;">
                  ${enRegle ? 'En règle' : 'Non à jour'}
                </span>
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Bilan Financier – ${itemName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Helvetica', 'Arial', sans-serif; color: #1F2937; line-height: 1.6; background: #fff; }
    .page { padding: 32px; max-width: 900px; margin: auto; }

    .header { background: linear-gradient(135deg, #D97706, #B45309); color: white; padding: 28px 32px; border-radius: 16px; margin-bottom: 28px; }
    .header-logo { font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; opacity: 0.85; margin-bottom: 6px; }
    .header-title { font-size: 26px; font-weight: 800; margin-bottom: 4px; }
    .header-sub { font-size: 15px; opacity: 0.9; }
    .header-meta { margin-top: 14px; display: flex; gap: 24px; font-size: 13px; opacity: 0.85; }

    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 28px; }
    .stat-card { background: #FFFBEB; border: 1px solid #FCD34D; border-radius: 12px; padding: 16px; }
    .stat-card.highlight { background: linear-gradient(135deg, #D97706, #B45309); border: none; color: white; }
    .stat-label { font-size: 11px; font-weight: 600; color: #92400E; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
    .stat-value { font-size: 18px; font-weight: 800; color: #1F2937; }
    .stat-sub { font-size: 11px; color: #9CA3AF; margin-top: 3px; }

    .section { margin-bottom: 28px; }
    .section-title { font-size: 16px; font-weight: 700; color: #D97706; border-left: 4px solid #D97706; padding-left: 12px; margin-bottom: 14px; }

    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #FFFBEB; color: #92400E; font-weight: 700; padding: 10px 12px; text-align: left; border-bottom: 2px solid #FCD34D; }
    td { padding: 10px 12px; border-bottom: 1px solid #F3F4F6; vertical-align: middle; }
    tr:nth-child(even) td { background: #FAFAFA; }

    .footer { text-align: center; font-size: 11px; color: #9CA3AF; margin-top: 40px; padding-top: 16px; border-top: 1px solid #E5E7EB; }
  </style>
</head>
<body>
<div class="page">

  <!-- En-tête -->
  <div class="header">
    <div class="header-logo">MUTUELLE ENSP</div>
    <div class="header-title">Bilan Financier – ${type === "session" ? "Session" : "Exercice"}</div>
    <div class="header-sub">${itemName}</div>
    <div class="header-meta">
      <span>📅 Édité le ${dateStr}</span>
      <span>📊 Période : ${periode}</span>
      <span>👥 ${nbMembres} membres</span>
    </div>
  </div>

  <!-- Résumé financier -->
  <div class="section">
    <div class="section-title">Résumé Financier</div>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Trésor Total (Épargne)</div>
        <div class="stat-value">${formatMoney(tresor)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Fonds Social & Solidarité</div>
        <div class="stat-value">${formatMoney(totalSolidarite)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Emprunts en cours</div>
        <div class="stat-value" style="color:#DC2626;">${formatMoney(emprunts)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Inscriptions</div>
        <div class="stat-value">${formatMoney(totalInscriptions)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Agapé</div>
        <div class="stat-value">${formatMoney(totalAgape)}</div>
      </div>
      <div class="stat-card highlight">
        <div class="stat-label">Situation Nette (Patrimoine)</div>
        <div class="stat-value">${formatMoney(situationNette)}</div>
      </div>
    </div>
  </div>

  <!-- Informations -->
  <div class="section">
    <div class="section-title">Informations ${type === "session" ? "de la Session" : "de l'Exercice"}</div>
    <table class="info-table">
      <tr><td>Désignation</td><td>${itemName}</td></tr>
      <tr><td>Période</td><td>${periode}</td></tr>
      <tr><td>Statut</td><td>${item.status || item.statut || "—"}</td></tr>
      <tr><td>Nombre de membres</td><td>${nbMembres}</td></tr>
      ${type === "session" ? `
      <tr><td>Montant solidarité / membre</td><td>${formatMoney(item.solidarityAmount)}</td></tr>
      ` : ''}
    </table>
  </div>

  <!-- Tableau des membres -->
  ${membersHtml}

  <div class="footer">
    Document généré automatiquement par l'application Mutuelle Mobile · ${dateStr}<br/>
    © ${now.getFullYear()} Mutuelle ENSP — Tous droits réservés
  </div>
</div>
</body>
</html>`;
}

// ── Export principal ──────────────────────────────────────────────────────────

export const generateFinancialPDF = async (
  type: "session" | "exercise",
  item: any
): Promise<boolean> => {
  const id = item?.id?.toString();
  if (!id) {
    Alert.alert("Erreur", "Identifiant introuvable.");
    return false;
  }

  const itemName = item?.name || item?.nom || "Rapport_Financier";
  const typeUrl = type === "session" ? "session" : "exercice";
  const fileName = `Bilan_${typeUrl}_${safeName(itemName)}_${id}.pdf`;
  const dir = documentDirectory || cacheDirectory || "file:///";
  const fileUri = `${dir}${fileName}`;

  // Tentative 1 : PDF direct depuis le backend
  try {
    const token = await AsyncStorage.getItem(ASYNC_STORAGE_KEYS.accessToken);
    if (token) {
      const pdfUrl = type === "session"
        ? `${API_BASE_URL}${API_ENDPOINTS.bilanMutuelleSessionPdf(id)}`
        : `${API_BASE_URL}${API_ENDPOINTS.bilanMutuelleExercicePdf(id)}`;

      const res = await downloadAsync(pdfUrl, fileUri, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/pdf" },
      });

      if (res.status === 200) {
        await shareAsync(res.uri, {
          UTI: "public.pdf",
          mimeType: "application/pdf",
          dialogTitle: `Bilan – ${itemName}`,
        });
        return true;
      }
    }
  } catch (backendError) {
    console.warn("[PDF] Backend PDF indisponible → génération locale", backendError);
  }

  // Tentative 2 : Génération locale
  try {
    const [bilan, members] = await Promise.all([
      fetchBilanData(type, id),
      fetchMembersData(type, id),
    ]);

    const html = buildHtml(type, item, bilan, members);

    const Print = require("expo-print");
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    const { moveAsync } = require("expo-file-system/legacy");
    await moveAsync({ from: uri, to: fileUri });

    await shareAsync(fileUri, {
      UTI: "public.pdf",
      mimeType: "application/pdf",
      dialogTitle: `Bilan – ${itemName}`,
    });

    return true;
  } catch (localError) {
    console.error("[PDF] Erreur génération locale:", localError);
    Alert.alert("Erreur", "Impossible de générer le PDF");
    return false;
  }
};