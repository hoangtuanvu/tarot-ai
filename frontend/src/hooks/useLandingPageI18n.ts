import { useTranslation } from 'react-i18next';

export function useLandingPageI18n() {
  const { t } = useTranslation('landingpage');
  
  // Helper function to parse HTML-like tags in translations
  const parseHighlight = (text: string) => {
    return text.replace(/<highlight>(.*?)<\/highlight>/g, '$1');
  };
  
  return {
    t,
    parseHighlight,
    banner: {
      announcement: t('banner.announcement'),
      cta: t('banner.cta'),
    },
    hero: {
      badge: t('hero.badge'),
      headline: t('hero.headline'),
      headlineHighlight: t('hero.headlineHighlight'),
      subheadline: t('hero.subheadline'),
      cta: {
        main: t('hero.cta.main'),
        connecting: t('hero.cta.connecting'),
        benefits: t('hero.cta.benefits'),
      },
      socialProof: t('hero.socialProof'),
      badges: {
        free: t('hero.badges.free'),
        ssl: t('hero.badges.ssl'),
        anywhere: t('hero.badges.anywhere'),
        mobile: t('hero.badges.mobile'),
      },
      demo: t('hero.demo'),
    },
    stats: {
      title: t('stats.title'),
      subtitle: t('stats.subtitle'),
      daily: {
        count: t('stats.daily.count'),
        label: t('stats.daily.label'),
        change: t('stats.daily.change'),
      },
      entries: {
        count: t('stats.entries.count'),
        label: t('stats.entries.label'),
        average: t('stats.entries.average'),
      },
      satisfaction: {
        count: t('stats.satisfaction.count'),
        label: t('stats.satisfaction.label'),
        time: t('stats.satisfaction.time'),
      },
    },
    problem: {
      badge: t('problem.badge'),
      title: t('problem.title'),
      items: t('problem.items', { returnObjects: true }) as string[],
      conclusion: t('problem.conclusion'),
    },
    solution: {
      badge: t('solution.badge'),
      title: t('solution.title'),
      items: t('solution.items', { returnObjects: true }) as string[],
      cta: t('solution.cta'),
    },
    dailyJourney: {
      badge: t('dailyJourney.badge'),
      title: t('dailyJourney.title'),
      subtitle: t('dailyJourney.subtitle'),
      steps: t('dailyJourney.steps', { returnObjects: true }) as Array<{
        emoji: string;
        label: string;
        title: string;
        description: string;
      }>,
      cta: t('dailyJourney.cta'),
    },
    mobileApp: {
      badge: t('mobileApp.badge'),
      title: t('mobileApp.title'),
      subtitle: t('mobileApp.subtitle'),
      features: t('mobileApp.features', { returnObjects: true }) as string[],
      appStore: t('mobileApp.appStore'),
      notify: t('mobileApp.notify'),
      alreadyWeb: t('mobileApp.alreadyWeb'),
      appStoreBanner: t('mobileApp.appStoreBanner'),
      appStoreBannerSub: t('mobileApp.appStoreBannerSub'),
      appStoreCta: t('mobileApp.appStoreCta'),
    },
    features: {
      badge: t('features.badge'),
      title: t('features.title'),
      subtitle: t('features.subtitle'),
      journal: {
        badge: t('features.journal.badge'),
        title: t('features.journal.title'),
        preview: t('features.journal.preview'),
        description: t('features.journal.description'),
        benefits: {
          title: t('features.journal.benefits.title'),
          items: t('features.journal.benefits.items', { returnObjects: true }) as string[],
        },
        cta: t('features.journal.cta'),
      },
      tarot: {
        badge: t('features.tarot.badge'),
        title: t('features.tarot.title'),
        preview: t('features.tarot.preview'),
        description: t('features.tarot.description'),
        benefits: {
          title: t('features.tarot.benefits.title'),
          items: t('features.tarot.benefits.items', { returnObjects: true }) as string[],
        },
        cta: t('features.tarot.cta'),
      },
      numerology: {
        title: t('features.numerology.title'),
        preview: t('features.numerology.preview'),
        description: t('features.numerology.description'),
        benefits: {
          title: t('features.numerology.benefits.title'),
          items: t('features.numerology.benefits.items', { returnObjects: true }) as string[],
        },
        cta: t('features.numerology.cta'),
      },
      gratitude: {
        badge: t('features.gratitude.badge'),
        title: t('features.gratitude.title'),
        preview: t('features.gratitude.preview'),
        description: t('features.gratitude.description'),
        benefits: {
          title: t('features.gratitude.benefits.title'),
          items: t('features.gratitude.benefits.items', { returnObjects: true }) as string[],
        },
        cta: t('features.gratitude.cta'),
      },
      mainCta: t('features.mainCta'),
    },
    howItWorks: {
      badge: t('howItWorks.badge'),
      title: t('howItWorks.title'),
      steps: t('howItWorks.steps', { returnObjects: true }) as Array<{ title: string; description: string }>,
    },
    comparison: {
      title: t('comparison.title'),
      subtitle: t('comparison.subtitle'),
      headers: {
        feature: t('comparison.headers.feature'),
        us: t('comparison.headers.us'),
        diary: t('comparison.headers.diary'),
        tarot: t('comparison.headers.tarot'),
      },
      rows: t('comparison.rows', { returnObjects: true }) as string[][],
      cta: t('comparison.cta'),
    },
    guides: {
      badge: t('guides.badge'),
      title: t('guides.title'),
      journal: {
        title: t('guides.journal.title'),
        content: t('guides.journal.content'),
        cta: t('guides.journal.cta'),
      },
      tarot: {
        title: t('guides.tarot.title'),
        content: t('guides.tarot.content'),
        cta: t('guides.tarot.cta'),
      },
      numerology: {
        title: t('guides.numerology.title'),
        content: t('guides.numerology.content'),
        cta: t('guides.numerology.cta'),
      },
    },
    faq: {
      title: t('faq.title'),
      subtitle: t('faq.subtitle'),
      items: t('faq.items', { returnObjects: true }) as Array<{ q: string; a: string }>,
    },
    testimonials: {
      badge: t('testimonials.badge'),
      title: t('testimonials.title'),
      subtitle: t('testimonials.subtitle'),
      reviews: t('testimonials.reviews', { returnObjects: true }) as Array<{
        name: string;
        role: string;
        time: string;
        text: string;
      }>,
    },
    finalCta: {
      badge: t('finalCta.badge'),
      title: t('finalCta.title'),
      subtitle: t('finalCta.subtitle'),
      benefits: t('finalCta.benefits'),
    },
    seoContent: {
      title: t('seoContent.title'),
      sections: t('seoContent.sections', { returnObjects: true }) as Array<{ title: string; content: string }>,
    },
    footer: {
      brand: {
        description: t('footer.brand.description'),
      },
      product: {
        title: t('footer.product.title'),
        journal: t('footer.product.journal'),
        tarot: t('footer.product.tarot'),
        numerology: t('footer.product.numerology'),
        emotions: t('footer.product.emotions'),
      },
      copyright: t('footer.copyright'),
      madeWith: t('footer.madeWith'),
      vietnam: t('footer.vietnam'),
      legal: {
        privacy: t('footer.legal.privacy'),
        terms: t('footer.legal.terms'),
        support: t('footer.legal.support'),
      },
    },
  };
}
