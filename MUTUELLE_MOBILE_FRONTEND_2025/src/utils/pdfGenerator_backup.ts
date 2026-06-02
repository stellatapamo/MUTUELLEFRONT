import * as Print from "expo-print";
import { shareAsync } from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { moveAsync } from "expo-file-system/legacy";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export const generateFinancialPDF = async (
    type: "session" | "exercise",
    item: any,
    stats: any
) => {
    const itemName = item.name || item.nom || "Rapport Financier";
    const dateStr = format(new Date(), "dd MMMM yyyy 'à' HH:mm", { locale: fr });

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Bilan Financier - ${itemName}</title>
        <style>
            body { font-family: 'Helvetica', 'Arial', sans-serif; color: #333; line-height: 1.6; padding: 20px; }
            .header { text-align: center; border-bottom: 2px solid #4361EE; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #4361EE; }
            .title { font-size: 20px; margin-top: 10px; color: #555; }
            .info { margin-bottom: 30px; }
            .info-item { margin-bottom: 5px; }
            .section { margin-bottom: 30px; }
            .section-title { font-size: 18px; font-weight: bold; color: #4361EE; border-left: 4px solid #4361EE; padding-left: 10px; margin-bottom: 15px; }
            .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
            .stat-card { background: #f8f9fa; padding: 15px; border-radius: 8px; border: 1px solid #eee; }
            .stat-label { font-size: 14px; color: #777; margin-bottom: 5px; }
            .stat-value { font-size: 18px; font-weight: bold; color: #333; }
            .total-card { background: #4361EE; color: white; grid-column: span 2; }
            .total-card .stat-label { color: rgba(255,255,255,0.8); }
            .total-card .stat-value { color: white; font-size: 24px; }
            .footer { text-align: center; font-size: 12px; color: #999; margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #eee; padding: 12px; text-align: left; }
            th { background-color: #f8f9fa; color: #4361EE; }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="logo">MUTUELLE ENSP</div>
            <div class="title">Bilan Financier ${type === 'session' ? 'de la Session' : 'de l\'Exercice'}</div>
            <div style="font-weight: bold; font-size: 22px; margin-top: 5px;">${itemName}</div>
        </div>

        <div class="info">
            <div class="info-item"><strong>Date d'édition :</strong> ${dateStr}</div>
            <div class="info-item"><strong>Responsable :</strong> Administration Mutuelle</div>
        </div>

        <div class="section">
            <div class="section-title">Résumé de la Situation</div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Trésor (Épargne)</div>
                    <div class="stat-value">${(stats.tresorTotal || 0).toLocaleString()} FCFA</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Fonds de Solidarité</div>
                    <div class="stat-value">${(stats.fondsTotal || 0).toLocaleString()} FCFA</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Emprunts en cours</div>
                    <div class="stat-value">${(stats.empruntsMontant || 0).toLocaleString()} FCFA</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Nombre de Membres</div>
                    <div class="stat-value">${stats.membres || 0} membres</div>
                </div>
                <div class="stat-card total-card">
                    <div class="stat-label">Situation Nette (Patrimoine)</div>
                    <div class="stat-value">${(stats.situationNette || 0).toLocaleString()} FCFA</div>
                </div>
            </div>
        </div>

        <div class="section">
            <div class="section-title">Détails de l'unité</div>
            <table>
                <tr>
                    <th>Paramètre</th>
                    <th>Valeur</th>
                </tr>
                <tr>
                    <td>Désignation</td>
                    <td>${itemName}</td>
                </tr>
                <tr>
                    <td>Période</td>
                    <td>${format(new Date(item.startDate || item.date_debut || item.date_session || new Date()), "dd/MM/yyyy")} ${item.endDate || item.date_fin ? ' au ' + format(new Date(item.endDate || item.date_fin), "dd/MM/yyyy") : ''}</td>
                </tr>
                <tr>
                    <td>Statut</td>
                    <td>${item.status || item.statut || 'N/A'}</td>
                </tr>
                ${type === 'session' ? `
                <tr>
                    <td>Fonds Social collecté</td>
                    <td>${(item.totalSolidarityCollected || item.total_solidarite_collectee || 0).toLocaleString()} FCFA</td>
                </tr>
                ` : `
                <tr>
                    <td>Nombre de sessions</td>
                    <td>${item.nombre_sessions || 0}</td>
                </tr>
                `}
            </table>
        </div>

        <div class="footer">
            Document généré automatiquement par l'application Mutuelle Mobile.
            <br>&copy; 2025 Mutuelle ENSP - Tous droits réservés.
        </div>
    </body>
    </html>
  `;

    try {
        const { uri } = await Print.printToFileAsync({
            html: htmlContent,
            base64: false,
        });

        // Custom name for the file
        // Nettoyage du nom pour éviter les problèmes de fichiers
        const safeName = itemName.replace(/[^a-z0-9]/gi, '_').replace(/_{2,}/g, '_');
        const typeLabel = type === 'session' ? 'Session' : 'Exercice';
        const fileName = `Bilan_${typeLabel}_${safeName}.pdf`;

        // Fallback using dynamic access to avoid lint errors with stale SDK types
        const fs: any = FileSystem;
        const cacheDir = fs.cacheDirectory || fs.documentDirectory || "";
        const newUri = `${cacheDir}${fileName}`;

        // On déplace le fichier vers le nom logique dans le cache
        await moveAsync({
            from: uri,
            to: newUri,
        });

        await shareAsync(newUri, {
            UTI: ".pdf",
            mimeType: "application/pdf",
            dialogTitle: `Partager le bilan : ${itemName}`,
        });

        return true;
    } catch (error) {
        console.error("Erreur PDF:", error);
        throw error;
    }
};
