const config = {
    locales: ['en', 'hi', 'ta', 'hi_en'],
    defaultLocale: 'en',
    localePrefix: 'as-needed', // optional: see next-intl docs
    messages: {
      en: () => import('../messages/en.json'),
      hi: () => import('../messages/hi.json'),
      ta: () => import('../messages/ta.json'),
      hi_en: () => import('../messages/hi_en.json'),
    },
    localeNames: {
      en: 'English',
      hi: 'Hindi',
      ta: 'Tamil',
      hi_en: 'Hinglish'
    }
  };

export default config;