/**
 * Texts of the Connectors page. They live here, not in Paperless' Crowdin catalogues, so
 * that the weekly upstream sync never conflicts on translation files.
 */
export interface Texts {
  title: string
  info: string
  loading: string
  unreachable: string
  notConfigured: string
  tokenRefused: string
  states: Record<string, string>
  documents: string
  seeDocuments: string
  lastRun: string
  never: string
  enabled: string
  credentials: string
  classification: string
  runNow: string
  save: string
  cancel: string
  unchangedIfEmpty: string
  securityCode: string
  sendCode: string
  openValidation: string
  validated: string
  correspondent: string
  documentType: string
  tags: string
  tagsDefault: string
  tagsNone: string
  tagsChosen: string
  storagePath: string
  owner: string
  viewUsers: string
  viewGroups: string
  changeUsers: string
  changeGroups: string
  byDefault: string
  defaultCorrespondent: string
  defaultDocumentType: string
  defaultOwner: string
  multiHint: string
  credentialsSaved: string
  classificationSaved: string
  saveFailed: string
  runFailed: string
  codeSent: string
  codeRefused: string
  choicesFailed: string
}

export const TEXTS: Record<'fr' | 'en', Texts> = {
  fr: {
    title: 'Connecteurs',
    info: 'Récupère les factures et documents dans les espaces clients de vos fournisseurs, avec OpenPaperless. Les identifiants sont gardés chiffrés par le service.', // codespell:ignore espaces
    loading: 'Chargement…',
    unreachable: 'OpenPaperless est injoignable.',
    notConfigured:
      'OpenPaperless n’est pas configuré : réglez OPENPAPERLESS_URL et OPENPAPERLESS_API_TOKEN.',
    tokenRefused:
      'OpenPaperless refuse le jeton : OPENPAPERLESS_API_TOKEN doit être le même des deux côtés.',
    states: {
      action: 'Action demandée',
      running: 'En cours',
      error: 'Erreur',
      ok: 'À jour',
      idle: 'Jamais lancé',
      unconfigured: 'À configurer',
      disabled: 'Désactivé',
    },
    documents: 'documents',
    seeDocuments: 'Voir les documents',
    lastRun: 'Dernière récupération',
    never: 'jamais',
    enabled: 'Récupération automatique',
    credentials: 'Identifiants',
    classification: 'Classement',
    runNow: 'Récupérer',
    save: 'Enregistrer',
    cancel: 'Annuler',
    unchangedIfEmpty: 'Inchangé si vide',
    securityCode: 'Code de sécurité',
    sendCode: 'Envoyer le code',
    openValidation: 'Ouvrir la page de validation',
    validated: "C'est validé",
    correspondent: 'Correspondant',
    documentType: 'Type de document',
    tags: 'Étiquettes',
    tagsDefault: 'Étiquette de la catégorie',
    tagsNone: 'Aucune',
    tagsChosen: 'Choisies :',
    storagePath: 'Chemin de stockage',
    owner: 'Propriétaire',
    viewUsers: 'Peuvent voir (utilisateurs)',
    viewGroups: 'Peuvent voir (groupes)', // codespell:ignore groupes
    changeUsers: 'Peuvent modifier (utilisateurs)',
    changeGroups: 'Peuvent modifier (groupes)', // codespell:ignore groupes
    byDefault: 'Par défaut',
    defaultCorrespondent: 'Par défaut : le nom du fournisseur',
    defaultDocumentType: 'Par défaut :',
    defaultOwner: 'Par défaut : le compte du service',
    multiHint: 'Ctrl ou Cmd pour en choisir plusieurs.',
    credentialsSaved: 'Identifiants enregistrés pour',
    classificationSaved: 'Classement enregistré pour',
    saveFailed: "L'enregistrement a échoué.",
    runFailed: 'La récupération n’a pas pu démarrer.',
    codeSent: 'Code transmis à',
    codeRefused: "Le code n'a pas été accepté.",
    choicesFailed: 'Impossible de lire les listes de Paperless.',
  },
  en: {
    title: 'Connectors',
    info: 'Fetch invoices and documents from your providers’ customer portals with OpenPaperless. Credentials are stored encrypted by the service.',
    loading: 'Loading…',
    unreachable: 'OpenPaperless is unreachable.',
    notConfigured:
      'OpenPaperless is not configured: set OPENPAPERLESS_URL and OPENPAPERLESS_API_TOKEN.',
    tokenRefused:
      'OpenPaperless refused the token: OPENPAPERLESS_API_TOKEN must be the same on both sides.',
    states: {
      action: 'Action needed',
      running: 'Running',
      error: 'Error',
      ok: 'Up to date',
      idle: 'Never run',
      unconfigured: 'Not configured',
      disabled: 'Disabled',
    },
    documents: 'documents',
    seeDocuments: 'See documents',
    lastRun: 'Last run',
    never: 'never',
    enabled: 'Automatic fetch',
    credentials: 'Credentials',
    classification: 'Filing',
    runNow: 'Fetch',
    save: 'Save',
    cancel: 'Cancel',
    unchangedIfEmpty: 'Unchanged if empty',
    securityCode: 'Security code',
    sendCode: 'Send code',
    openValidation: 'Open the validation page',
    validated: 'It is validated',
    correspondent: 'Correspondent',
    documentType: 'Document type',
    tags: 'Tags',
    tagsDefault: 'Category tag',
    tagsNone: 'None',
    tagsChosen: 'Chosen:',
    storagePath: 'Storage path',
    owner: 'Owner',
    viewUsers: 'Can view (users)',
    viewGroups: 'Can view (groups)',
    changeUsers: 'Can edit (users)',
    changeGroups: 'Can edit (groups)',
    byDefault: 'Default',
    defaultCorrespondent: 'Default: the provider name',
    defaultDocumentType: 'Default:',
    defaultOwner: 'Default: the service account',
    multiHint: 'Ctrl or Cmd to pick several.',
    credentialsSaved: 'Credentials saved for',
    classificationSaved: 'Filing saved for',
    saveFailed: 'Saving failed.',
    runFailed: 'The fetch could not start.',
    codeSent: 'Code sent to',
    codeRefused: 'The code was not accepted.',
    choicesFailed: 'Could not read the Paperless lists.',
  },
}
