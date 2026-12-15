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
    status: "Öppnar snart",
  },
  hero: {
    badge: "Gratis · 18+ · Spelas i din webbläsare",
    title: "Ett delat Stockholm. Din historia.",
    subtitle:
      "Hyr ditt första rum, jobba ett skift, håll dina sex behov under kontroll och bygg ett liv tillsammans med riktiga spelare i en stad som fortsätter leva när du loggar ut.",
    ctaPrimary: "Registreringen öppnar snart",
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
  footer: {
    disclaimer:
      "Stockholm Life är ett fiktivt spel. Alla kronor är fiktiva och kan inte tas ut. Endast 18+. Inte kopplat till någon riktig arbetsgivare, hyresvärd eller myndighet.",
    copyright: "© 2026 Stockholm Life",
  },
};
