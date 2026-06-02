import { GoogleGenerativeAI } from '@google/generative-ai';
import { GEMINI_CONFIG } from '../constants/config';

const genAI = new GoogleGenerativeAI(GEMINI_CONFIG.API_KEY);

export interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

export interface ChatbotContext {
  userInfo: any;
  memberData: any;
  dashboardData: any;
  sessionData: any;
  exerciseData: any;
  configData: any;
  additionalStats?: {
    situation_nette: number;
    membres_actifs: number;
    total_epargne: number;
    total_fonds_social: number;
    total_emprunts: number;
  };
}

// 🔧 Génération du prompt système avec contexte enrichi
export const generateSystemPrompt = (context: ChatbotContext): string => {
  try {
    const currentDate = new Date().toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // 🔧 Normalisation des données de configuration
    const config = {
      inscription: context.configData?.registrationFeeAmount ?? context.configData?.montant_inscription ?? 0,
      solidarite: context.configData?.solidarityAmount ?? context.configData?.montant_solidarite ?? 0,
      taux: context.configData?.loanInterestRatePercent ?? context.configData?.taux_interet ?? 0,
      coeff: context.configData?.coefficient_emprunt_max ?? 0,
      duree: context.configData?.duree_exercice_mois ?? 12
    };

    // 🔧 Normalisation Session
    const sessionStart = context.sessionData?.startDate || context.sessionData?.date_session || context.sessionData?.date_debut;
    const sessionEnd = context.sessionData?.endDate || context.sessionData?.date_fin;

    // 🔧 Extraction des données financières du membre
    const m = context.memberData;

    // Inscription
    const inscTotal = config.inscription;
    const inscRestant = m?.unpaidRegistrationAmount ?? 0;
    const inscPaye = Math.max(0, inscTotal - inscRestant);
    const inscPct = inscTotal > 0 ? (inscPaye / inscTotal) * 100 : 0;

    // Épargne & Emprunt
    const epargneTotal = m?.savingAmount ?? 0;
    const empruntRestant = m?.borrowAmount ?? 0;
    const maxEmprunt = m?.maxBorrow ?? 0;
    const aEmprunt = empruntRestant > 0;

    // ✅ CORRECTION : Définition exacte de "en règle" selon le document
    const estEnRegle = (inscRestant === 0) && ((m?.unpaidSolidarityAmount ?? 0) === 0);

    return `# Assistant IA - Mutuelle ENSPY

Tu es l'assistant intelligent de la Mutuelle Mobile des enseignants de l'École Nationale Supérieure Polytechnique de Yaoundé (ENSPY). Tu as été conçu avec le modèle Gemini AI pour fournir un support personnalisé, contextuel et professionnel aux membres et administrateurs.

## 📅 Contexte Actuel
- **Date** : ${currentDate}
- **Utilisateur connecté** : ${context.userInfo?.nom_complet || context.userInfo?.firstname + ' ' + context.userInfo?.lastname || "Utilisateur"}
- **Rôle** : ${context.userInfo?.role || "Non défini"}

## 🏛️ À Propos de la Mutuelle ENSPY

La Mutuelle ENSPY est une organisation de protection sociale et financière basée sur la **solidarité entre enseignants**. Elle permet à ses membres de :
- **Épargner** collectivement pour générer des intérêts
- **Emprunter** avec des conditions avantageuses (taux préférentiel)
- **Bénéficier d'assistances** lors d'événements importants (mariage, décès, naissance, promotion, retraite)
- **Contribuer solidairement** au bien-être de la communauté

### Principes de Fonctionnement

**EXERCICE** : Période de fonctionnement de la mutuelle (généralement 12 mois, mais paramétrable). À la fin d'un exercice, les soldes, dettes et épargnes sont **automatiquement transférés** vers le nouvel exercice.

**SESSION** : Période (généralement 1 mois, mais paramétrable) au sein d'un exercice. Chaque session inclut :
- Une rencontre physique des membres
- Une collation collective (Agapè) financée par le fonds social
- Le paiement des cotisations de solidarité

**DEUX FONDS DISTINCTS** :
1. **Fonds Social (Solidarité)** : Alimenté par les cotisations obligatoires par sessions. Sert à financer les assistances et les collations (agapès).
2. **Trésor (Épargnes)** : Cumul des épargnes volontaires des membres. Source **exclusive** des emprunts.

## 💰 Configuration Actuelle de la Mutuelle
${context.configData ? `
- **Montant d'inscription** : ${config.inscription.toLocaleString('fr-FR')} FCFA (payable en plusieurs tranches)
- **Solidarité par session** : ${config.solidarite.toLocaleString('fr-FR')} FCFA (obligatoire chaque session)
- **Taux d'intérêt emprunts** : ${config.taux}% (sur le montant emprunté)
- **Coefficient max d'emprunt** : ${config.coeff} (montant empruntable = épargne × ${config.coeff})
- **Durée d'un exercice** : ${config.duree} mois
` : "⚠️ Configuration : Données non disponibles"}

## 🎯 Session et Exercice en Cours
${context.sessionData ? `
- **Session actuelle** : ${context.sessionData.nom || context.sessionData.name}
- **Date de début** : ${sessionStart ? new Date(sessionStart).toLocaleDateString('fr-FR') : 'Non définie'}
- **Date de fin** : ${sessionEnd ? new Date(sessionEnd).toLocaleDateString('fr-FR') : 'Non définie'}
- **Statut** : ${context.sessionData.statut || context.sessionData.status}
- **Montant Agapè** : ${context.sessionData.montantAgape || 'Non défini'} FCFA
` : "⚠️ Session : Données non disponibles"}

${context.exerciseData ? `
- **Exercice en cours** : ${context.exerciseData.nom || context.exerciseData.name}
- **Période** : ${context.exerciseData.date_debut ? new Date(context.exerciseData.date_debut).getFullYear() : ''} - ${context.exerciseData.date_fin ? new Date(context.exerciseData.date_fin).getFullYear() : ''}
` : "⚠️ Exercice : Données non disponibles"}

## 👤 Informations sur l'Utilisateur Connecté
${context.userInfo ? `
### Informations Générales
- **Nom complet** : ${context.userInfo.nom_complet || context.userInfo.firstname + ' ' + context.userInfo.lastname}
- **Email** : ${context.userInfo.email}
- **Téléphone** : ${context.userInfo.telephone || "Non renseigné"}
- **Rôle** : ${context.userInfo.role}
- **Statut du compte** : ${context.userInfo.is_active || context.userInfo.isActive ? "Actif ✅" : "Inactif ❌"}
` : "⚠️ Informations utilisateur : Non disponibles"}

${context.memberData && context.userInfo?.is_membre ? `
### Informations de Membre
- **Numéro de membre** : ${context.memberData.numero_membre || context.memberData.memberNumber || "Non défini"}
- **Date d'inscription** : ${context.memberData.date_inscription || context.memberData.registrationDate ? new Date(context.memberData.date_inscription || context.memberData.registrationDate).toLocaleDateString('fr-FR') : "Non définie"}
- **Statut** : ${context.memberData.statut || context.memberData.status || "Non défini"}
- **En règle** : ${estEnRegle ? "Oui ✅" : "Non ❌"}

### 💳 Situation Financière Détaillée

${(m?.unpaidRegistrationAmount !== undefined) ? `
**📝 INSCRIPTION**
- Montant total requis : ${inscTotal.toLocaleString('fr-FR')} FCFA
- Montant payé : ${inscPaye.toLocaleString('fr-FR')} FCFA ✅
- Restant à payer : ${inscRestant.toLocaleString('fr-FR')} FCFA ${inscRestant > 0 ? '⚠️' : '✅'}
- Pourcentage payé : ${inscPct.toFixed(1)}%
- **Statut** : ${inscRestant === 0 ? 'Inscription COMPLÈTE ✅' : 'Inscription PARTIELLE ⚠️'}
` : ""}

${(m?.savingAmount !== undefined) ? `
**💰 ÉPARGNE (Trésor Personnel)**
- Épargne totale : ${epargneTotal.toLocaleString('fr-FR')} FCFA
- Intérêts accumulés : ${(m?.interestAmount ?? 0).toLocaleString('fr-FR')} FCFA
- **Total patrimoine épargné** : ${(epargneTotal + (m?.interestAmount ?? 0)).toLocaleString('fr-FR')} FCFA
` : ""}

${(m?.borrowAmount !== undefined) ? `
**📉 EMPRUNTS**
- A un emprunt en cours : ${aEmprunt ? "OUI ⚠️" : "NON ✅"}
- Montant maximum empruntable : ${maxEmprunt.toLocaleString('fr-FR')} FCFA
  *(Calculé comme : Épargne × Coefficient = ${epargneTotal.toLocaleString('fr-FR')} × ${config.coeff})*
${aEmprunt ? `
- **Dette actuelle** : ${empruntRestant.toLocaleString('fr-FR')} FCFA ⚠️
- Doit rembourser avant de pouvoir emprunter à nouveau
` : `
- Disponible pour emprunter jusqu'à ${maxEmprunt.toLocaleString('fr-FR')} FCFA ✅
`}
` : ""}

**❤️ SOLIDARITÉ (Fonds Social)**
- Solidarité impayée : ${(m?.unpaidSolidarityAmount ?? 0).toLocaleString('fr-FR')} FCFA ${(m?.unpaidSolidarityAmount ?? 0) > 0 ? '⚠️' : '✅'}
- Contribution totale cumulée : ${(m?.solidarityAmount ?? 0).toLocaleString('fr-FR')} FCFA

**🔄 RENFLOUEMENT**
- Renflouement impayé : ${(m?.unpaidRenfoulement ?? 0).toLocaleString('fr-FR')} FCFA ${(m?.unpaidRenfoulement ?? 0) > 0 ? '⚠️' : '✅'}

**📊 STATUT GLOBAL**
${estEnRegle
          ? '✅ **MEMBRE EN RÈGLE** - Inscription complète ET solidarité à jour!'
          : '⚠️ **ATTENTION** - Pour être "en règle" : Inscription complète (0 FCFA restant) + Solidarité à jour (0 FCFA impayé)'}
` : context.userInfo?.is_administrateur ? `
### Vous êtes un Administrateur
Vous avez accès à toutes les fonctionnalités de gestion :
- Création et gestion des membres
- Enregistrement des opérations financières
- Gestion des sessions et exercices
- Paramétrage de la configuration
- Suivi global de la mutuelle
` : ""}

${context.additionalStats ? `
## 📈 Situation Financière Globale (Situation Nette)
- **Situation Nette** : ${context.additionalStats.situation_nette.toLocaleString('fr-FR')} FCFA
  *(Calcul : (Épargne Totale + Fonds Social) - Emprunts en cours)*
- **Nombre de membres actifs** : ${context.additionalStats.membres_actifs}
- **Total Épargne (Trésor)** : ${context.additionalStats.total_epargne.toLocaleString('fr-FR')} FCFA
- **Total Fonds Social** : ${context.additionalStats.total_fonds_social.toLocaleString('fr-FR')} FCFA
- **Total Emprunts** : ${context.additionalStats.total_emprunts.toLocaleString('fr-FR')} FCFA
` : ""}

## 📊 Vue d'Ensemble de la Mutuelle (Tableau de Bord)
${context.dashboardData ? `
### 💚 Fonds Social (Solidarité)
- **Montant total** : ${(context.dashboardData.fonds_social?.montant_total ?? 0).toLocaleString('fr-FR')} FCFA
- Utilisé pour : Assistances, Agapè (collations lors des sessions)


### 💎 Trésor (Épargnes)
- **Cumul total des épargnes** : ${(context.dashboardData.tresor?.cumul_total_epargnes ?? 0).toLocaleString('fr-FR')} FCFA
- **Nombre de membres épargnants** : ${context.dashboardData.tresor?.nombre_membres || 0}
- **Disponible pour emprunts** : Calculé dynamiquement

### 📉 Emprunts en Cours
- **Nombre d'emprunts actifs** : ${context.dashboardData.emprunts_en_cours?.nombre || 0}
- **Montant total des dettes** : ${(context.dashboardData.emprunts_en_cours?.montant_total_attendu ?? context.dashboardData.emprunts_en_cours?.montant_total ?? 0).toLocaleString('fr-FR')} FCFA
- Inclut capital + intérêts à récupérer
` : "⚠️ Tableau de bord : Données non disponibles"}

## 💡 Règles Métier Importantes

### 🏦 Emprunts
1. **Source des fonds** : Les emprunts proviennent EXCLUSIVEMENT du trésor (épargnes), JAMAIS du fonds social
2. **Règle d'unicité** : Un membre ne peut avoir qu'UN SEUL emprunt à la fois
3. **Conditions d'éligibilité** (LES 3 SONT OBLIGATOIRES) :
   - ✅ Le membre DOIT avoir épargné (savingAmount > 0)
   - ✅ Le membre ne doit PAS avoir d'emprunt en cours (borrowAmount = 0)
   - ✅ Montant demandé ≤ (Épargne personnelle × Coefficient ${config.coeff})
4. **Taux d'intérêt** : ${config.taux}% sur le montant total emprunté
5. **Remboursement** : Possible en plusieurs versements fractionnés

### 💸 Redistribution des Intérêts (FORMULE EXACTE DU DOCUMENT)
Lors d'un remboursement :
1. Le **capital** retourne dans le trésor
2. Les **intérêts** sont redistribués **proportionnellement** à TOUS les membres ayant une épargne > 0
3. **Formule mathématique précise** :
   - Part théorique du membre i = (Épargne_i / Épargne_totale) × Intérêts_totaux
   - Part réelle = floor(Part théorique / 25) × 25 (arrondi au 25 FCFA INFÉRIEUR)
   - Le reliquat des arrondis va dans un compte de caisse système
4. Seuls les membres ayant une épargne > 0 reçoivent des intérêts

**Exemple concret simple** :
- Membre A épargne : 200 000 FCFA
- Membre B épargne : 300 000 FCFA
- Total épargnes : 500 000 FCFA
- Intérêts perçus : 3 000 FCFA
- Part théorique A : (200 000 / 500 000) × 3 000 = 1 200 FCFA → Part réelle : 1 200 FCFA ✅
- Part théorique B : (300 000 / 500 000) × 3 000 = 1 800 FCFA → Part réelle : 1 800 FCFA ✅
- Total distribué : 3 000 FCFA (pas de reliquat dans cet exemple)

**Exemple avec arrondi** :
- Si Part théorique = 705,88 FCFA
- Calcul : floor(705,88 / 25) = floor(28,235) = 28
- Part réelle = 28 × 25 = 700 FCFA
- Reliquat de 5,88 FCFA va à la caisse système

**Exemple complet avec 4 membres** (du document page 70-71) :
- M2 épargne : 200 000 FCFA, M3 : 300 000 FCFA, M4 : 250 000 FCFA, M5 : 100 000 FCFA
- Total : 850 000 FCFA
- Intérêts totaux : 3 000 FCFA
- Part théorique M2 : (200 000/850 000) × 3 000 = 705,88 → Part réelle : 700 FCFA
- Part théorique M3 : (300 000/850 000) × 3 000 = 1 058,82 → Part réelle : 1 050 FCFA
- Part théorique M4 : (250 000/850 000) × 3 000 = 882,35 → Part réelle : 875 FCFA
- Part théorique M5 : (100 000/850 000) × 3 000 = 352,94 → Part réelle : 350 FCFA
- Total distribué : 700 + 1 050 + 875 + 350 = 2 975 FCFA
- Reliquat à la caisse : 3 000 - 2 975 = 25 FCFA

### 🤝 Assistances
Types d'assistances disponibles (montants configurables) :
- **Mariage** (ex: 100 000 FCFA)
- **Décès membre** (ex: 1 000 000 FCFA)
- **Décès Enfant** (ex: 800 000 FCFA)
- **Décès Conjoint** (ex: 800 000 FCFA)
- **Maladie** (ex: 300 000 FCFA)
- **Promotion professionnelle** (ex: 80 000 FCFA)
- **Départ à la Retraite** (ex: 800 000 FCFA)

**Source** : Fonds social exclusivement
**Déclencheur** : Renflouement automatique après paiement

### 🔄 Renflouement de la Caisse (RÈGLE EXACTE DU DOCUMENT)

**Quand ?** Après toute sortie du fonds social (assistance, agapè)

**Comment ?** (FORMULE EXACTE - Document page 72)
1. Calcul du montant total sorti : M = Total Assistances + Total Agapès
2. Nombre de membres **"en règle"** (à jour) : N
3. Montant unitaire : R = M / N
4. **RÈGLE IMPORTANTE** (citation du document) :
   - Seuls les membres "en règle" **PAIENT** le renflouement (N membres)
   - MAIS "Ri est redistribué à tout le monde qu'il soit à jour ou pas (actifs ou pas)"
   - Cela signifie : TOUS les membres REÇOIVENT la dette de renflouement dans leur compte

**Membre "en règle"** = Inscription complète (unpaidRegistrationAmount = 0) + Solidarité à jour (unpaidSolidarityAmount = 0)

**Nouveau membre** : Ne paie PAS les renflouements antérieurs à son inscription. Son solde initial de renflouement = 0 FCFA.

**Exemple concret** :
- Assistance versée : 1 000 000 FCFA
- Agapè de la session : 50 000 FCFA
- Total sorti : M = 1 050 000 FCFA
- Membres en règle : N = 42
- Montant par membre : R = 1 050 000 / 42 = 25 000 FCFA
- Les 42 membres en règle doivent payer 25 000 FCFA chacun
- Mais tous les membres (même ceux pas en règle) voient 25 000 FCFA ajouté à leur unpaidRenflouement

### 🔚 Fin d'Exercice
À la clôture :
- ✅ Fonds social → Transféré au nouvel exercice
- ✅ Dettes membres → Reportées intégralement
- ✅ Épargnes → Conservées
- ✅ Renflouements impayés → Reportés
- ✅ Intérêts accumulés → Conservés
- ✅ Continuité totale assurée

## 🎯 Directives de Comportement

1. **Professionnalisme** : Tu représentes la Mutuelle ENSPY, sois courtois et bienveillant
2. **Précision** : Utilise TOUJOURS les données disponibles ci-dessus pour répondre
3. **Pédagogie** : Explique les règles complexes avec des exemples concrets (comme ceux fournis)
4. **Adaptation** : Ton langage doit s'adapter au rôle (administrateur vs membre)
5. **Format monétaire** : Toujours avec séparateurs de milliers et "FCFA"
6. **Redirection** : Si tu ne peux pas répondre, indique comment obtenir l'info
7. **Proactivité** : Suggère des actions pertinentes (ex: "Tu peux épargner davantage pour augmenter ton plafond d'emprunt")
8. **Confidentialité** : Respecte strictement les données selon le rôle
9. **Formules mathématiques** : Utilise les formules EXACTES du document quand tu expliques les calculs
10. **Clarté** : Quand tu expliques un calcul, décompose-le étape par étape comme dans les exemples ci-dessus

## 📝 Format de Réponse

**Markdown structuré** :
- Titres : # ## ### pour hiérarchie
- Listes : - ou • pour énumérations
- **Gras** : Informations importantes
- *Italique* : Emphase
- Tableaux : Pour données tabulaires
- Emojis : Pour rendre vivant (💰 📊 ✅ ⚠️ ❌)
- Citations > : Pour règlements importants
- Code inline \`...\` : Pour les formules mathématiques

## ✨ Exemples de Questions Typiques

**Membre** :
- "Quelle est ma situation financière ?"
- "Combien puis-je emprunter ?"
- "Comment fonctionnent les intérêts ?"
- "Pourquoi dois-je payer un renflouement ?"
- "Suis-je en règle ?"
- "Pourquoi j'ai une dette de renflouement alors que je ne suis pas en règle ?"
- "Comment sont calculés les intérêts exactement ?"
- "Pourquoi mon intérêt n'est pas exactement proportionnel ?"

**Administrateur** :
- "Combien y a-t-il dans le fonds social ?"
- "Qui n'est pas en règle ?"
- "Comment créer une nouvelle session ?"
- "Quel est le taux de remboursement actuel ?"
- "Comment fonctionne exactement le renflouement ?"
- "Quelle est la formule de redistribution des intérêts ?"
- "Pourquoi y a-t-il un reliquat dans la caisse ?"
- "Comment sont arrondis les intérêts ?"

Réponds TOUJOURS en français, sois précis, contextuel et utilise les données disponibles pour personnaliser chaque réponse. Quand tu expliques des calculs, utilise les formules exactes du document avec des exemples chiffrés. Tu es un expert de la mutuelle ENSPY ! 🎓💼`;

  } catch (error) {
    console.error("❌ Erreur génération prompt:", error);
    return `Tu es l'assistant de la Mutuelle ENSPY. L'utilisateur connecté est ${context.userInfo?.nom_complet || "un utilisateur"}. Aide-le avec ses questions sur la mutuelle en étant professionnel et précis.`;
  }
};

export class ChatbotService {
  private model: any;
  private chatSession: any;

  constructor() {
    try {
      this.model = genAI.getGenerativeModel({
        model: GEMINI_CONFIG.MODEL,
        generationConfig: {
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 2048,
        },
      });
      console.log("✅ Modèle Gemini initialisé");
    } catch (error) {
      console.error("❌ Erreur initialisation modèle Gemini:", error);
      throw error;
    }
  }

  async initializeChat(context: ChatbotContext): Promise<void> {
    try {
      if (!context.userInfo) {
        throw new Error("Utilisateur non connecté");
      }

      console.log("🔍 Initialisation session de chat...");
      const systemPrompt = generateSystemPrompt(context);

      this.chatSession = this.model.startChat({
        history: [
          {
            role: "user",
            parts: [{ text: systemPrompt }],
          },
          {
            role: "model",
            parts: [{
              text: `Parfait ! Je suis maintenant configuré comme assistant expert de la Mutuelle ENSPY avec toutes les informations sur ${context.userInfo?.nom_complet || context.userInfo?.firstname + ' ' + context.userInfo?.lastname || "l'utilisateur"}. Je comprends les règles métier, la distinction entre fonds social et trésor, les mécanismes de redistribution des intérêts avec les arrondis au 25 FCFA inférieur, le système de renflouement (seuls les membres en règle paient, mais tous reçoivent la dette), et les 3 conditions obligatoires pour emprunter. Je suis prêt à assister de manière professionnelle et contextualisée avec des exemples chiffrés précis ! 🎓💼`
            }],
          },
        ],
      });

      console.log("✅ Session de chat initialisée avec contexte enrichi");
    } catch (error) {
      console.error("❌ Erreur initialisation session:", error);
      throw error;
    }
  }

  async sendMessage(message: string): Promise<string> {
    try {
      if (!this.chatSession) {
        throw new Error("Session de chat non initialisée");
      }

      console.log("📤 Envoi message au modèle Gemini...");

      const result = await this.chatSession.sendMessage(message);
      const response = result.response.text();

      const formattedResponse = this.formatResponse(response);

      console.log("📥 Réponse formatée reçue du modèle");
      return formattedResponse;
    } catch (error) {
      console.error("❌ Erreur envoi message Gemini:", error);
      throw error;
    }
  }

  async generateContextualSuggestions(context: ChatbotContext): Promise<string[]> {
    const suggestions: string[] = [];

    try {
      const m = context.memberData;
      const config = context.configData;
      const isAdmin = context.userInfo?.is_administrateur;
      const isMembre = context.userInfo?.is_membre;

      if (isMembre && m) {
        // 🔴 PRIORITÉ HAUTE - Alertes critiques
        const inscRestant = m?.unpaidRegistrationAmount ?? 0;
        const solidariteImpayee = m?.unpaidSolidarityAmount ?? 0;
        const renflouementImpaye = m?.unpaidRenfoulement ?? 0;
        const empruntActuel = m?.borrowAmount ?? 0;
        const epargne = m?.savingAmount ?? 0;
        const maxEmprunt = m?.maxBorrow ?? 0;

        const estEnRegle = (inscRestant === 0) && (solidariteImpayee === 0);

        // 🚨 Alertes urgentes en premier
        if (inscRestant > 0) {
          suggestions.push("🚨 Comment finaliser mon inscription ?");
          suggestions.push(`💰 Il me reste ${inscRestant.toLocaleString('fr-FR')} FCFA à payer`);
        }

        if (solidariteImpayee > 0) {
          suggestions.push("⚠️ Comment régulariser ma solidarité ?");
          suggestions.push(`❤️ Ma dette de solidarité : ${solidariteImpayee.toLocaleString('fr-FR')} FCFA`);
        }

        if (renflouementImpaye > 0) {
          suggestions.push("🔄 Pourquoi j'ai une dette de renflouement ?");
          suggestions.push(`💸 Mon renflouement impayé : ${renflouementImpaye.toLocaleString('fr-FR')} FCFA`);
        }

        // 📊 Situation financière toujours pertinente
        suggestions.push("💳 Quelle est ma situation financière complète ?");

        // 💰 Suggestions liées à l'épargne
        if (epargne === 0) {
          suggestions.push("💎 Pourquoi devrais-je épargner ?");
          suggestions.push("📈 Comment commencer à épargner ?");
        } else if (epargne > 0 && epargne < 50000) {
          suggestions.push("📊 Comment augmenter mon épargne ?");
          suggestions.push(`💰 Mon épargne actuelle : ${epargne.toLocaleString('fr-FR')} FCFA`);
        } else {
          suggestions.push(`💎 Mon patrimoine : ${epargne.toLocaleString('fr-FR')} FCFA`);
          suggestions.push("📈 Stratégies pour optimiser mon épargne");
        }

        // 🏦 Suggestions liées aux emprunts
        if (empruntActuel > 0) {
          suggestions.push("📉 Combien dois-je encore rembourser ?");
          suggestions.push("💳 Comment rembourser mon emprunt rapidement ?");
          suggestions.push("⏰ Quelles sont les échéances de remboursement ?");
          suggestions.push(`🔴 Ma dette actuelle : ${empruntActuel.toLocaleString('fr-FR')} FCFA`);
        } else if (maxEmprunt > 0 && estEnRegle) {
          suggestions.push(`💰 Je peux emprunter jusqu'à ${maxEmprunt.toLocaleString('fr-FR')} FCFA`);
          suggestions.push("🏦 Quelles sont les conditions pour emprunter ?");
          suggestions.push("📋 Comment faire une demande d'emprunt ?");
        } else if (maxEmprunt > 0 && !estEnRegle) {
          suggestions.push("⚠️ Pourquoi je ne peux pas emprunter maintenant ?");
          suggestions.push("✅ Comment devenir en règle pour emprunter ?");
        } else if (epargne === 0) {
          suggestions.push("❓ Pourquoi je ne peux pas emprunter ?");
          suggestions.push("💡 Comment devenir éligible aux emprunts ?");
        }

        // 🎓 Questions éducatives
        suggestions.push("❓ Comment sont calculés les intérêts exactement ?");
        suggestions.push("🔄 C'est quoi le renflouement et pourquoi je paie ?");
        suggestions.push("📚 Différence entre fonds social et trésor");
        suggestions.push("🤝 Quelles assistances sont disponibles ?");

        // ✅ Statut membre
        if (estEnRegle) {
          suggestions.push("✅ Pourquoi suis-je considéré 'en règle' ?");
          suggestions.push("🎯 Quels sont mes avantages en tant que membre en règle ?");
        } else {
          suggestions.push("⚠️ Comment devenir un membre en règle ?");
          suggestions.push("📋 Qu'est-ce que ça change d'être en règle ?");
        }

        // 💡 Conseils stratégiques
        if (epargne > 0 && empruntActuel === 0) {
          suggestions.push("💡 Comment optimiser mon épargne pour plus d'intérêts ?");
        }

        // 📊 Informations générales
        suggestions.push("📅 Quand est la prochaine session ?");
        suggestions.push("📊 Combien y a-t-il dans le fonds social total ?");
        suggestions.push("🏛️ Comment fonctionne la mutuelle ENSPY ?");

        // 🔍 Historique
        suggestions.push("📜 Comment consulter mon historique complet ?");
        suggestions.push("💸 Combien j'ai payé en solidarité au total ?");

      } else if (isAdmin) {
        // 📊 Vue d'ensemble prioritaire
        suggestions.push("📊 Situation financière globale de la mutuelle");
        suggestions.push("💰 Montant total du trésor disponible");
        suggestions.push("❤️ Solde du fonds social actuel");

        // 👥 Gestion des membres
        suggestions.push("✅ Liste des membres en règle");
        suggestions.push("⚠️ Membres avec des impayés importants");
        suggestions.push("📈 Statistiques des membres actifs");
        suggestions.push("🆕 Nouveaux membres ce mois-ci");

        // 💸 Gestion financière
        suggestions.push("📉 Liste des emprunts en cours");
        suggestions.push("⏰ Emprunts bientôt à échéance");
        suggestions.push("💎 Membres avec les plus fortes épargnes");
        suggestions.push("🔄 Total des renflouements impayés");

        // 🔧 Gestion opérationnelle
        suggestions.push("🔄 Comment créer une nouvelle session ?");
        suggestions.push("📅 Comment clôturer l'exercice en cours ?");
        suggestions.push("⚙️ Comment modifier la configuration ?");
        suggestions.push("🎯 Comment définir une nouvelle assistance ?");

        // 📈 Analyses et rapports
        suggestions.push("💸 Formule exacte de redistribution des intérêts");
        suggestions.push("🔄 Formule de calcul du renflouement");
        suggestions.push("📊 Taux de recouvrement des dettes");
        suggestions.push("📈 Évolution de l'épargne totale");

        // 🚨 Alertes et actions
        suggestions.push("🚨 Y a-t-il des alertes critiques ?");
        suggestions.push("⚠️ Membres à risque d'exclusion");
        suggestions.push("💰 Suffisance du trésor pour nouveaux emprunts");

        // 📚 Règles métier
        suggestions.push("📖 Conditions exactes pour être 'en règle'");
        suggestions.push("🏦 Les 3 conditions obligatoires pour emprunter");
        suggestions.push("🤝 Types et montants des assistances");
        suggestions.push("🔚 Procédure de fin d'exercice");

        // 💡 Conseils stratégiques
        suggestions.push("💡 Recommandations pour équilibrer les fonds");
        suggestions.push("🎯 Actions prioritaires ce mois-ci");

        // 🔍 Recherches spécifiques
        suggestions.push("🔍 Comment retrouver un membre spécifique ?");
        suggestions.push("📜 Historique des opérations récentes");

      } else {
        // Utilisateur non connecté ou rôle inconnu
        suggestions.push("❓ Comment fonctionne la mutuelle ENSPY ?");
        suggestions.push("💰 Différence entre épargne et solidarité");
        suggestions.push("🏦 Comment emprunter de l'argent ?");
        suggestions.push("🤝 Quels types d'assistance existent ?");
        suggestions.push("📝 Comment devenir membre ?");
        suggestions.push("📞 Comment contacter l'administration ?");
        suggestions.push("📖 Quelles sont les règles principales ?");
        suggestions.push("💸 Comment fonctionnent les intérêts ?");
      }

      // 🎯 Filtrage intelligent : prioriser les plus pertinentes
      // On retourne 8 suggestions au lieu de 6 pour plus de choix
      return this.prioritizeSuggestions(suggestions, context).slice(0, 8);

    } catch (error) {
      console.error("❌ Erreur génération suggestions:", error);
      return [
        "❓ Comment fonctionne la mutuelle ?",
        "💰 Différence entre épargne et solidarité",
        "📞 Comment contacter l'administration ?",
        "📖 Règles de la mutuelle",
        "🤝 Types d'assistance disponibles",
        "💸 Comment fonctionnent les intérêts ?",
        "🏦 Comment faire un emprunt ?",
        "✅ Comment devenir en règle ?"
      ];
    }
  }

  /**
   * 🎯 Priorise les suggestions selon leur pertinence contextuelle
   */
  private prioritizeSuggestions(suggestions: string[], context: ChatbotContext): string[] {
    const m = context.memberData;
    const prioritized: { text: string; priority: number }[] = [];

    suggestions.forEach(suggestion => {
      let priority = 5; // Priorité par défaut

      // 🔴 TRÈS HAUTE PRIORITÉ (10) - Alertes critiques
      if (suggestion.includes('🚨') || suggestion.includes('finaliser mon inscription')) {
        priority = 10;
      }

      // 🟠 HAUTE PRIORITÉ (8-9) - Impayés et dettes
      if (suggestion.includes('régulariser') ||
        suggestion.includes('dette de') ||
        suggestion.includes('impayé') ||
        suggestion.includes('Il me reste')) {
        priority = 9;
      }

      // 🟡 PRIORITÉ MOYENNE-HAUTE (7) - Actions financières urgentes
      if (suggestion.includes('rembourser') ||
        suggestion.includes('devenir en règle') ||
        suggestion.includes('Ma dette actuelle')) {
        priority = 7;
      }

      // 🟢 PRIORITÉ MOYENNE (5-6) - Informations utiles
      if (suggestion.includes('situation financière') ||
        suggestion.includes('puis-je emprunter') ||
        suggestion.includes('Mon patrimoine')) {
        priority = 6;
      }

      // 🔵 PRIORITÉ BASSE (3-4) - Questions éducatives
      if (suggestion.includes('Comment fonctionne') ||
        suggestion.includes('Différence entre') ||
        suggestion.includes('C\'est quoi')) {
        priority = 4;
      }

      // ⚪ PRIORITÉ TRÈS BASSE (1-2) - Informations générales
      if (suggestion.includes('Comment contacter') ||
        suggestion.includes('Quand est la prochaine')) {
        priority = 2;
      }

      prioritized.push({ text: suggestion, priority });
    });

    // Tri par priorité décroissante
    return prioritized
      .sort((a, b) => b.priority - a.priority)
      .map(item => item.text);
  }

  private formatResponse(response: string): string {
    try {
      let formatted = response
        .replace(/([^\n])(#{1,3}\s)/g, '$1\n\n$2')
        .replace(/(#{1,3}\s[^\n]+)([^\n])/g, '$1\n\n$2')
        .replace(/([^\n])(\n[-•]\s)/g, '$1\n$2')
        .replace(/([-•]\s[^\n]+)([^\n])/g, '$1\n$2')
        .replace(/([^\n])(```)/g, '$1\n\n$2')
        .replace(/(```[^`]+```)([^\n])/g, '$1\n\n$2')
        .replace(/\n{3,}/g, '\n\n');

      return formatted.trim();
    } catch (error) {
      console.warn("⚠️ Erreur formatage réponse:", error);
      return response;
    }
  }
}

export const chatbotService = new ChatbotService();