export const en = {
  meta: {
    title: "Stockholm Life — A shared city. Your story.",
    description:
      "A free multiplayer life sim set in a shared, living Stockholm. Rent a room, work shifts, keep your needs up and build a life with real players.",
  },
  nav: {
    howItWorks: "How it works",
    city: "The city",
    status: "Opening soon",
  },
  hero: {
    badge: "Free · 18+ · Plays in your browser",
    title: "A shared Stockholm. Your story.",
    subtitle:
      "Rent your first room, work a shift, keep your six needs in check, and build a life alongside real players in a city that keeps running when you log off.",
    ctaPrimary: "Registration opens soon",
    ctaSecondary: "See how it works",
    note: "No download. In-game kronor (SEK) are fictional and can never be cashed out.",
  },
  phone: {
    appTitle: "Phone",
    time: "Tuesday 19:42",
    needsTitle: "Needs",
    needs: [
      { label: "Hunger", value: 62, tone: "gold" },
      { label: "Energy", value: 48, tone: "gold" },
      { label: "Fun", value: 74, tone: "mist" },
      { label: "Social", value: 55, tone: "mist" },
      { label: "Hygiene", value: 81, tone: "mist" },
      { label: "Bladder", value: 36, tone: "coral" },
    ],
    notificationTitle: "Rent reminder",
    notificationBody: "2,700 SEK due Sunday 20:00 · Södermalm shared room",
    balanceLabel: "Bank",
    balanceValue: "1,300 SEK",
    shiftLabel: "Next shift",
    shiftValue: "Fika & Bageri · 07:00–15:00",
  },
  steps: {
    title: "How it works",
    intro: "Five steps from a username to your first rent day.",
    items: [
      {
        title: "Make your account",
        body: "Pick a username and password. No email needed — you can add one later only for recovery.",
      },
      {
        title: "Create your Stockholmer",
        body: "Choose your look, two traits, a lifetime dream, roll the birth lottery and move into your first home.",
      },
      {
        title: "Watch your six needs",
        body: "Hunger, Energy, Fun, Social, Hygiene and Bladder drain in real time — eat, sleep, shower and unwind to keep them up.",
      },
      {
        title: "Get a job",
        body: "Open the phone, browse Jobs, apply and work a paid shift. Grow skills, earn promotions and pay the rent.",
      },
      {
        title: "Explore the city",
        body: "Walk, cycle, take the Tunnelbana or a taxi. Meet real players at the places you visit.",
      },
    ],
  },
  city: {
    title: "One city, really shared",
    intro:
      "Stockholm Life is one persistent world. Wherever you are, you can see who else is there and what they are up to.",
    districtsLabel: "Districts at launch",
    districts: ["Norrmalm", "Södermalm", "Vasastan", "Östermalm", "Outer suburbs"],
    features: [
      {
        title: "Real-time needs",
        body: "Six bars that keep moving while you are away, with a floor so you never come back to a lost cause.",
      },
      {
        title: "Weekly rent pressure",
        body: "Rent falls due every Sunday at 20:00. Reminders arrive before the deadline; a grace period gives you room to recover.",
      },
      {
        title: "A city that answers back",
        body: "Fika, SL fares, winter light and outer-suburb rent — everyday Stockholm is the real antagonist.",
      },
    ],
  },
  pwa: {
    install: "Install app",
    offlineTitle: "You are offline",
    offlineBody:
      "Stockholm Life needs a connection to reach the shared city. Reconnect and try again — the installed app will pick up right where you left off.",
    offlineRetry: "Try again",
  },
  footer: {
    disclaimer:
      "Stockholm Life is a fictional game. All kronor are fictional and cannot be withdrawn. 18+ only. Not affiliated with any real employer, landlord or public body.",
    copyright: "© 2026 Stockholm Life",
  },
};

export type Messages = typeof en;
