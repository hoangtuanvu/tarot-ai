import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { ShareDialog } from './components/ShareDialog';

// Import translation files
import commonEn from './locales/en/common.json';
import feedbackEn from './locales/en/feedback.json';
import googleLoginEn from './locales/en/googlelogin.json';
import shareDialogEn from './locales/en/shareDialog.json';
import profileEn from './locales/en/profile.json';
import journalEn from './locales/en/journal.json';
import componentsEn from './locales/en/components.json';
import navigationEn from './locales/en/navigation.json';
import reflectionEn from './locales/en/reflection.json';
import communityEn from './locales/en/community.json';
import savedPostsEn from './locales/en/savedposts.json';
import numerologyEn from './locales/en/numerology.json';
import tarotEn from './locales/en/tarot.json';
import landingPageEn from './locales/en/landingpage.json';
import legalEn from './locales/en/legal.json';
import adminArticlesEn from './locales/en/adminArticles.json';

import commonVi from './locales/vi/common.json';
import feedbackVi from './locales/vi/feedback.json';
import googleLoginVi from './locales/vi/googlelogin.json';
import shareDialogVi from './locales/vi/shareDialog.json';
import profileVi from './locales/vi/profile.json';
import journalVi from './locales/vi/journal.json';
import componentsVi from './locales/vi/components.json';
import navigationVi from './locales/vi/navigation.json';
import reflectionVi from './locales/vi/reflection.json';
import communityVi from './locales/vi/community.json';
import savedPostsVi from './locales/vi/savedposts.json';
import numerologyVi from './locales/vi/numerology.json';
import tarotVi from './locales/vi/tarot.json';
import landingPageVi from './locales/vi/landingpage.json';
import legalVi from './locales/vi/legal.json';
import adminArticlesVi from './locales/vi/adminArticles.json';

const resources = {
  en: {
    common: commonEn,
    feedback: feedbackEn,
    googleLogin: googleLoginEn,
    shareDialog: shareDialogEn,
    profile: profileEn,
    journal: journalEn,
    components: componentsEn,
    navigation: navigationEn,
    reflection: reflectionEn,
    community: communityEn,
    savedposts: savedPostsEn,
    numerology: numerologyEn,
    landingpage: landingPageEn,
    legal: legalEn,
    tarot: tarotEn,
    adminArticles: adminArticlesEn,
  },
  vi: {
    common: commonVi,
    feedback: feedbackVi,
    googleLogin: googleLoginVi,
    shareDialog: shareDialogVi,
    profile: profileVi,
    journal: journalVi,
    components: componentsVi,
    navigation: navigationVi,
    reflection: reflectionVi,
    community: communityVi,
    savedposts: savedPostsVi,
    numerology: numerologyVi,
    landingpage: landingPageVi,
    legal: legalVi,
    tarot: tarotVi,
    adminArticles: adminArticlesVi,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'vi',
    supportedLngs: ['vi', 'en'],
    nonExplicitSupportedLngs: true, // vi-VN matches vi, en-US matches en
    defaultNS: 'common',
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
  });

export default i18n;