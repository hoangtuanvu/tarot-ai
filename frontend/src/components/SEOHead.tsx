import { useEffect } from 'react';

export function SEOHead() {
  useEffect(() => {
    // Set document title
    document.title = 'Nhật ký online • Tarot trực giác • Thần số học – Healinglinh.life | Chữa lành tâm hồn';
    
    // Set meta tags
    const metaTags = [
      { name: 'description', content: 'Healinglinh.life - Viết nhật ký online, rút bài Tarot mỗi ngày và khám phá thần số học Life Path Number. Giảm stress 67%, chữa lành cảm xúc, kết nối lại với bản thân. 100% miễn phí, bảo mật tuyệt đối.' },
      { name: 'keywords', content: 'nhật ký online, viết nhật ký, tarot trực giác, rút bài tarot, thần số học, life path number, numerology, chữa lành tâm hồn, giảm stress, mood tracker, journaling, healing app, ứng dụng chữa lành' },
      { name: 'author', content: 'Healinglinh.life' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
      { name: 'robots', content: 'index, follow, max-snippet:-1, max-image-preview:large' },
      { name: 'language', content: 'Vietnamese' },
      { name: 'geo.region', content: 'VN' },
      { name: 'geo.placename', content: 'Vietnam' },
      
      // Open Graph tags - Enhanced
      { property: 'og:title', content: 'Nhật ký online • Tarot trực giác • Thần số học – Healinglinh.life' },
      { property: 'og:description', content: 'Viết nhật ký online, rút bài Tarot mỗi ngày và khám phá thần số học Life Path Number. Giảm stress, chữa lành cảm xúc. 100% miễn phí.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://healinglinh.life' },
      { property: 'og:image', content: 'https://healinglinh.life/og-image-1200x630.png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:locale', content: 'vi_VN' },
      
      // Twitter Card tags
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'Nhật ký online • Tarot trực giác • Thần số học – Healinglinh.life' },
      { name: 'twitter:description', content: 'Viết nhật ký online, rút bài Tarot và khám phá thần số học. Giảm stress, chữa lành cảm xúc. 100% miễn phí.' },
      { name: 'twitter:image', content: 'https://healinglinh.life/og-image-1200x630.png' },
      
      // Mobile optimization
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'theme-color', content: '#9D4EDD' },
    ];
    
    metaTags.forEach(tag => {
      let meta = document.querySelector(`meta[${tag.name ? 'name' : 'property'}="${tag.name || tag.property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        if (tag.name) meta.setAttribute('name', tag.name);
        if (tag.property) meta.setAttribute('property', tag.property);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', tag.content);
    });
    
    // Add canonical link
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', 'https://healinglinh.life');
    
    // Add structured data for Organization
    const organizationSchema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      'name': 'Healinglinh.life',
      'url': 'https://healinglinh.life',
      'logo': 'https://healinglinh.life/favicon-192.jpg',
      'description': 'Ứng dụng chữa lành tâm hồn #1 Việt Nam với nhật ký online, Tarot trực giác và thần số học - 100% miễn phí',
      'address': {
        '@type': 'PostalAddress',
        'addressCountry': 'VN',
        'addressLocality': 'Vietnam'
      },
      'sameAs': [
        'https://facebook.com/healinglinh',
        'https://instagram.com/healinglinh',
        'https://tiktok.com/@healinglinh'
      ],
      'contactPoint': {
        '@type': 'ContactPoint',
        'contactType': 'Customer Support',
        'email': 'support@healinglinh.life'
      }
    };
    
    // Add structured data for LocalBusiness
    const localBusinessSchema = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      'name': 'Healinglinh.life',
      'image': 'https://healinglinh.life/og-image-1200x630.png',
      'description': 'Ứng dụng chữa lành tâm hồn với nhật ký online, Tarot trực giác và thần số học',
      'url': 'https://healinglinh.life',
      'telephone': '',
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': '',
        'addressLocality': 'Vietnam',
        'addressCountry': 'VN'
      },
      'areaServed': 'VN',
      'priceRange': 'Free',
      'aggregateRating': {
        '@type': 'AggregateRating',
        'ratingValue': '4.9',
        'ratingCount': '1000',
        'bestRating': '5',
        'worstRating': '1'
      }
    };
    
    // Add structured data for WebSite
    const websiteSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      'name': 'Healinglinh.life',
      'url': 'https://healinglinh.life',
      'potentialAction': {
        '@type': 'SearchAction',
        'target': 'https://healinglinh.life/search?q={search_term_string}',
        'query-input': 'required name=search_term_string'
      }
    };
    
    // Add structured data for SoftwareApplication
    const appSchema = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      'name': 'Healinglinh.life',
      'applicationCategory': 'HealthApplication',
      'operatingSystem': 'Web',
      'url': 'https://healinglinh.life',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'VND'
      },
      'aggregateRating': {
        '@type': 'AggregateRating',
        'ratingValue': '4.9',
        'ratingCount': '1000',
        'bestRating': '5',
        'worstRating': '1'
      },
      'screenshot': 'https://healinglinh.life/favicon-512.jpg'
    };
    
    // Add structured data for BreadcrumbList
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': 'https://healinglinh.life'
        }
      ]
    };

    const siteNavigationSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      'itemListElement': [
        {
          '@type': 'SiteNavigationElement',
          'position': 1,
          'name': 'Đăng nhập',
          'url': 'https://healinglinh.life/app/ca-nhan'
        },
        {
          '@type': 'SiteNavigationElement',
          'position': 2,
          'name': 'Nhật ký cảm xúc',
          'url': 'https://healinglinh.life/app/cam-xuc'
        },
        {
          '@type': 'SiteNavigationElement',
          'position': 3,
          'name': 'Trải bài Tarot',
          'url': 'https://healinglinh.life/app/tarot'
        },
        {
          '@type': 'SiteNavigationElement',
          'position': 4,
          'name': 'Thần số học',
          'url': 'https://healinglinh.life/app/'
        },
        {
          '@type': 'SiteNavigationElement',
          'position': 5,
          'name': 'Cộng đồng',
          'url': 'https://healinglinh.life/app/community-feed'
        }
      ]
    };
    
    // Inject schemas
    const schemas = [organizationSchema, localBusinessSchema, websiteSchema, appSchema, breadcrumbSchema, siteNavigationSchema];
    schemas.forEach((schema, index) => {
      let script = document.querySelector(`script[type="application/ld+json"][data-schema="${index}"]`);
      if (!script) {
        script = document.createElement('script');
        script.setAttribute('type', 'application/ld+json');
        script.setAttribute('data-schema', index.toString());
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(schema);
    });
  }, []);
  
  return null;
}