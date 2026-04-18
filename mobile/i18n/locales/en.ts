export default {
  // Tabs
  tabs: {
    home: 'Today',
    journal: 'Journal',
    tarot: 'Tarot',
    gratitude: 'Gratitude',
    profile: 'Me',
  },

  // Home
  home: {
    greeting: 'Good {{timeOfDay}}',
    dailyReading: 'Your Daily Reading',
    noReadingYet: 'Start your day with a tarot reading',
    startReading: 'Draw a Card',
    journeyProgress: 'Your Journey',
    articles: 'Healing Guides',
    seeAll: 'See All',
  },

  // Tarot
  tarot: {
    title: 'Tarot Reading',
    chooseSpread: 'Choose a Spread',
    single: 'Single Card',
    singleDesc: 'Quick insight for your question',
    threeCard: 'Three Cards',
    threeCardDesc: 'Past, Present, Future',
    daily: 'Daily Reading',
    dailyDesc: 'Your card for today',
    askQuestion: 'What would you like to know?',
    questionPlaceholder: 'Type your question...',
    drawCards: 'Draw Cards',
    reading: 'Your Reading',
    pastReadings: 'Past Readings',
    noReadings: 'No readings yet',
    cardRevealed: 'Card Revealed',
    reversed: 'Reversed',
    upright: 'Upright',
    interpretation: 'Interpretation',
    share: 'Share Reading',
    newReading: 'New Reading',
  },

  journal: {
    title: 'Journal',
    empty: 'Your entries will show up here.',
  },

  gratitude: {
    title: 'Gratitude',
    empty: 'Your gratitude list will show up here.',
  },

  numerology: {
    title: 'Numerology',
    eyebrow: 'Coming Soon',
    summary: 'Your energy profile, daily guidance, and compatibility tools will live here soon.',
  },

  articles: {
    title: 'Healing Guides',
    eyebrow: 'Editorial Library',
    summary: 'Saved articles, healing practices, and expert reflections will appear here soon.',
    featuredTitle: 'Featured placeholder',
    featuredSummary: 'Open a sample article detail route to verify navigation while content is still being built.',
    openFeatured: 'Open sample article',
    detailTitle: 'Article Preview',
    detailSummary: 'This is a lightweight placeholder for article detail routing.',
    slugLabel: 'Article id: {{id}}',
    backToList: 'Back to guides',
  },

  // Profile
  profile: {
    title: 'Profile',
    settings: 'Settings',
    language: 'Language',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAuto: 'Auto',
    notifications: 'Notifications',
    feedback: 'Send Feedback',
    signOut: 'Sign Out',
    signOutConfirm: 'Are you sure you want to sign out?',
    cancel: 'Cancel',
    numerology: 'Numerology',
    savedPosts: 'Saved Posts',
    version: 'Version',
  },

  // Auth
  login: {
    title: 'Healing Tarot',
    subtitle: 'Your daily companion for self-discovery and reflection',
    continueWithGoogle: 'Continue with Google',
    continueWithApple: 'Continue with Apple',
    orDivider: 'or',
    errorTitle: 'Error',
    loginFailed: 'Login Failed',
    genericError: 'Something went wrong. Please try again.',
    googleNativeUnavailable: 'Google Sign-In is not available on this device.',
    skipAuthDev: 'Skip Auth (Dev Mode)',
  },

  // Common
  common: {
    loading: 'Loading...',
    error: 'Something went wrong',
    retry: 'Retry',
    noInternet: 'No internet connection',
    ok: 'OK',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    back: 'Back',
    next: 'Next',
    done: 'Done',
    morning: 'morning',
    afternoon: 'afternoon',
    evening: 'evening',
  },

  // Notifications
  notifications: {
    dailyReminder: 'Your daily tarot card awaits ✨',
    journalNudge: 'How are you feeling today? Take a moment to reflect 💫',
    achievementUnlock: 'You earned: {{badge}} 🏆',
    compatibilityReady: 'Your compatibility reading is ready 🔮',
  },
} as const;
