import type { Messages } from "./en";

export const sv: Messages = {
  meta: {
    title: "Stockholm Life — En delad stad. Din historia.",
    description:
      "Ett gratis flerspelarlivsspel i ett delat, levande Stockholm. Hyra ett rum, jobba skift, håll koll på behoven och bygg ett liv med riktiga spelare.",
  },
  nav: {
    howItWorks: "Så funkar det",
    city: "Staden",
    signIn: "Logga in",
  },
  hero: {
    badge: "Gratis · 18+ · Spelas i din webbläsare",
    title: "Ett delat Stockholm. Din historia.",
    subtitle:
      "Hyr ditt första rum, jobba ett skift, håll dina sex behov under kontroll och bygg ett liv tillsammans med riktiga spelare i en stad som fortsätter leva när du loggar ut.",
    ctaPrimary: "Skapa ditt konto",
    ctaSecondary: "Så funkar det",
    note: "Ingen nedladdning. Kronor (SEK) i spelet är fiktiva och kan aldrig tas ut.",
  },
  phone: {
    appTitle: "Telefon",
    time: "Tisdag 19:42",
    needsTitle: "Behov",
    needs: [
      { label: "Hunger", value: 62, tone: "gold" },
      { label: "Energi", value: 48, tone: "gold" },
      { label: "Nöje", value: 74, tone: "mist" },
      { label: "Socialt", value: 55, tone: "mist" },
      { label: "Hygien", value: 81, tone: "mist" },
      { label: "Blåsa", value: 36, tone: "coral" },
    ],
    notificationTitle: "Hyrespåminnelse",
    notificationBody: "2 700 kr förfaller söndag 20:00 · Södermalm, delat rum",
    balanceLabel: "Bank",
    balanceValue: "1 300 kr",
    shiftLabel: "Nästa skift",
    shiftValue: "Fika & Bageri · 07:00–15:00",
  },
  steps: {
    title: "Så funkar det",
    intro: "Fem steg från användarnamn till din första hyresdag.",
    items: [
      {
        title: "Skapa ditt konto",
        body: "Välj användarnamn och lösenord. Ingen e-post behövs — du kan lägga till en senare enbart för återställning.",
      },
      {
        title: "Skapa din stockholmare",
        body: "Välj utseende, två egenskaper, en livsdröm, slå födelselotteriet och flytta in i ditt första hem.",
      },
      {
        title: "Håll koll på sex behov",
        body: "Hunger, Energi, Nöje, Socialt, Hygien och Blåsa minskar i realtid — ät, sov, duscha och koppla av för att hålla dem uppe.",
      },
      {
        title: "Skaffa ett jobb",
        body: "Öppna telefonen, bläddra bland jobb, sök och jobba ett betalt skift. Utveckla färdigheter, få befordran och betala hyran.",
      },
      {
        title: "Utforska staden",
        body: "Gå, cykla, ta tunnelbanan eller taxi. Möt riktiga spelare på platserna du besöker.",
      },
    ],
  },
  city: {
    title: "En stad, på riktigt delad",
    intro:
      "Stockholm Life är en enda beständig värld. Var du än är kan du se vilka andra spelare som är där och vad de gör.",
    districtsLabel: "Distrikt vid lansering",
    districts: ["Norrmalm", "Södermalm", "Vasastan", "Östermalm", "Ytterförorter"],
    features: [
      {
        title: "Behov i realtid",
        body: "Sex mätare som fortsätter röra sig medan du är borta, med en golvgräns så att du aldrig kommer tillbaka till ett hopplöst läge.",
      },
      {
        title: "Hyran varje vecka",
        body: "Hyran förfaller varje söndag 20:00. Påminnelser kommer innan deadline och en frist ger dig utrymme att återhämta dig.",
      },
      {
        title: "En stad som svarar",
        body: "Fika, SL-taxor, vintermörker och hyror i ytterförorterna — vardagsstockholm är den riktiga motståndaren.",
      },
    ],
  },
  pwa: {
    install: "Installera appen",
    offlineTitle: "Du är offline",
    offlineBody:
      "Stockholm Life behöver en anslutning för att nå den delade staden. Anslut igen och försök på nytt — den installerade appen fortsätter precis där du slutade.",
    offlineRetry: "Försök igen",
  },
  auth: {
    ageBadge: "Steg 1 av 2 · 18+-kontroll",
    ageTitle: "Är du 18 år eller äldre?",
    ageBody:
      "Stockholm Life är ett spel för vuxna. Vi frågar inte efter födelsedatum eller riktigt namn — bara en bekräftelse på att du är minst 18 år.",
    ageConfirm:
      "Jag bekräftar att jag är 18 år eller äldre och godkänner Villkoren och Integritetsinformationen.",
    ageTerms: "Villkor",
    agePrivacy: "Integritet",
    ageContinue: "Fortsätt",
    ageRequired: "Du måste bekräfta att du är 18 år eller äldre för att fortsätta.",
    createBadge: "Steg 2 av 2 · Anonymt konto",
    createTitle: "Skapa ditt konto",
    createIntro:
      "Det räcker med användarnamn och lösenord. E-post är valfritt och används bara för återställning.",
    username: "Användarnamn",
    usernameHint: "3–20 bokstäver, siffror eller understreck.",
    password: "Lösenord",
    passwordHint: "Minst 10 tecken. Undvik vanliga eller läckta lösenord.",
    email: "E-post (valfritt)",
    emailHint: "Lämna tomt för att vara helt anonym.",
    submitCreate: "Skapa konto",
    submitting: "Vänta lite…",
    haveAccount: "Har du redan ett konto?",
    signInLink: "Logga in",
    loginBadge: "Välkommen tillbaka",
    loginTitle: "Logga in",
    loginIntro: "Använd ditt användarnamn och lösenord. E-post behövs inte.",
    submitLogin: "Logga in",
    noAccount: "Ny i Stockholm?",
    createLink: "Skapa ett konto",
    verifyLabel: "Jag är människa",
    errors: {
      generic: "Något gick fel. Försök igen.",
      network: "Kunde inte nå servern. Kontrollera anslutningen och försök igen.",
      rateLimited: "För många försök. Vänta lite och försök igen.",
      usernameTaken: "Användarnamnet är redan upptaget. Välj ett annat.",
      validation: "Kontrollera formuläret och försök igen.",
      turnstile: "Mänsklig verifiering misslyckades. Försök igen.",
      invalidCredentials: "Fel användarnamn eller lösenord.",
      passwordWeak: "Lösenordet är för svagt. Använd minst 10 tecken och undvik vanliga lösenord.",
    },
  },
  onboarding: {
    badge: "Introduktion",
    nextTitle: "Ditt konto är klart",
    nextBody:
      "Karaktärsskapande, födelselotteriet och ditt första hem kommer i nästa milstolpe. Ditt konto är sparat och du fortsätter härifrån.",
    stepLabel: "Nästa steg",
    stepValue: "Skapa din stockholmare",
    signOut: "Logga ut",
    resume: "Fortsätt introduktionen",
  },
  account: {
    title: "Ditt konto",
    username: "Användarnamn",
    email: "E-post",
    emailNone: "Ingen (anonymt konto)",
    locale: "Språk",
    memberSince: "Medlem sedan",
    onboardingStep: "Introduktionssteg",
    sessionExpires: "Sessionen gäller till",
    resume: "Fortsätt introduktionen",
    signOut: "Logga ut",
    signOutAll: "Logga ut överallt",
    signingOut: "Loggar ut…",
  },
  legal: {
    termsTitle: "Användarvillkor (utkast)",
    privacyTitle: "Integritetsinformation (utkast)",
    cookiesTitle: "Cookiepolicy (utkast)",
    draft:
      "Detta är ett platshållarutkast för Stockholm Life MVP. Det är ännu inte juridiskt bindande. Uppgifter om personuppgiftsansvarig och slutlig formulering publiceras före lansering.",
    termsBody:
      "Stockholm Life är ett gratis fiktivt livssimuleringsspel för personer 18+. Kronor (SEK) i spelet är fiktiva, saknar penningvärde och kan aldrig växlas till riktiga pengar. Åtkomst kan begränsas eller dras in vid missbruk, fusk eller trakasserier.",
    privacyBody:
      "Vi behandlar ditt användarnamn, lösenordshash, eventuella e-postadress, sessionsmetadata, 18+-bekräftelse och säkerhetsloggar för att driva spelet. Data lagras inom EU. Du kan begära export eller radering av ditt konto.",
    cookiesBody:
      "Vi använder en nödvändig cookie (sl_session) för att hålla dig inloggad. Den är HttpOnly och SameSite=Lax. Vi använder inga reklamcookies; integritetsvänlig analys är cookiefri.",
    backHome: "Tillbaka till start",
  },
  footer: {
    disclaimer:
      "Stockholm Life är ett fiktivt spel. Alla kronor är fiktiva och kan inte tas ut. Endast 18+. Inte kopplat till någon riktig arbetsgivare, hyresvärd eller myndighet.",
    terms: "Villkor",
    privacy: "Integritet",
    cookies: "Cookies",
    copyright: "© 2026 Stockholm Life",
  },
};
