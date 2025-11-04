import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

declare global {
    interface Window {
        gtag: (command: string, action: string, params?: Record<string, any>) => void;
        dataLayer: any[];
    }
}

/**
 * Hook to track page views and custom events with GA4
 * Automatically tracks route changes
 */
export function useAnalytics() {
    const location = useLocation();

    // Track page views on route change
    useEffect(() => {
        if (window.gtag) {
            window.gtag('config', 'G-78TFGZ4PDB', {
                'page_path': location.pathname,
                'page_title': document.title
            });
        }
    }, [location.pathname]);

    // Track custom events
    const trackEvent = (eventName: string, eventParams?: Record<string, any>) => {
        if (window.gtag) {
            window.gtag('event', eventName, eventParams || {});
        }
    };

    return { trackEvent };
}