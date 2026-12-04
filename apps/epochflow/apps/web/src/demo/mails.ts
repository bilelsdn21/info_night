/**
 * Modèles d'e-mails, en texte brut, bilingues (français puis anglais) : le destinataire lit sa
 * langue sans dépendre d'une préférence enregistrée. Aucun mot de passe ni secret n'y figure :
 * la connexion passe par l'authentification unique de l'entreprise (SSO).
 */
export type ActivationRecipient = 'COLLABORATEUR' | 'MANAGER' | 'RH';

export interface ActivationContext {
  reference: string;
  collaboratorName: string;
  jobTitle: string;
  startDate: string;
  accountEmail: string;
  managerName: string;
  appUrl: string;
}

export interface MailContent {
  subject: string;
  text: string;
}

const INTRO: Record<ActivationRecipient, { fr: string; en: string }> = {
  COLLABORATEUR: {
    fr: 'Bienvenue ! Votre compte professionnel est actif.',
    en: 'Welcome! Your work account is now active.',
  },
  MANAGER: {
    fr: 'Le compte de votre nouveau collaborateur est actif.',
    en: "Your new team member's account is now active.",
  },
  RH: {
    fr: 'Le compte demandé est actif : le dossier passe à la période d’activité.',
    en: 'The requested account is active: the record enters its active period.',
  },
};

export function activationEmail(to: ActivationRecipient, c: ActivationContext): MailContent {
  const fr = [
    INTRO[to].fr,
    '',
    `Dossier : ${c.reference}`,
    `Collaborateur : ${c.collaboratorName} (${c.jobTitle})`,
    `Date d'arrivée : ${c.startDate}`,
    `Manager : ${c.managerName}`,
    `Identifiant de connexion : ${c.accountEmail}`,
    '',
    "Connexion par l'authentification unique (SSO) de l'entreprise : aucun secret n'est transmis par e-mail.",
    to === 'COLLABORATEUR'
      ? `Votre prise en main guidée vous attend : ${c.appUrl}/mes-demandes`
      : `Suivi du dossier : ${c.appUrl}/mes-demandes`,
  ];
  const en = [
    INTRO[to].en,
    '',
    `Record: ${c.reference}`,
    `Employee: ${c.collaboratorName} (${c.jobTitle})`,
    `Start date: ${c.startDate}`,
    `Manager: ${c.managerName}`,
    `Sign-in identifier: ${c.accountEmail}`,
    '',
    'Sign in with the company single sign-on (SSO): no secret is ever sent by e-mail.',
    to === 'COLLABORATEUR'
      ? `Your guided onboarding is waiting for you: ${c.appUrl}/mes-demandes`
      : `Follow the record: ${c.appUrl}/mes-demandes`,
  ];
  return {
    subject: `[EpochFlow] ${c.reference} : compte actif / account active`,
    text: [...fr, '', '———', '', ...en].join('\n'),
  };
}

export interface ReminderContext {
  reference: string;
  collaboratorName: string;
  departureDate: string;
  appUrl: string;
  dossierId: string;
}

export function departureReminderEmail(c: ReminderContext): MailContent {
  return {
    subject: `[EpochFlow] ${c.reference} : départ le ${c.departureDate} / departure on ${c.departureDate}`,
    text: [
      `Rappel : le compte de ${c.collaboratorName} sera fermé à l'échéance du ${c.departureDate}.`,
      'IT : préparez la clôture du compte et la récupération du matériel. Manager : vérifiez la passation.',
      `Dossier : ${c.appUrl}/dossiers/${c.dossierId}`,
      '',
      '———',
      '',
      `Reminder: ${c.collaboratorName}'s account will be closed on ${c.departureDate}.`,
      'IT: prepare the account closure and equipment return. Manager: check the handover.',
      `Record: ${c.appUrl}/dossiers/${c.dossierId}`,
    ].join('\n'),
  };
}
