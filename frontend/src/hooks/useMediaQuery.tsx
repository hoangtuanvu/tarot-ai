import React, { useState, useEffect } from 'react';

/**
 * Hook để detect media query changes
 * @param query CSS media query string
 * @returns boolean indicating if query matches
 */
export function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(false);

    useEffect(() => {
        // Check initial value
        const mediaQuery = window.matchMedia(query);
        setMatches(mediaQuery.matches);

        // Create listener function
        const handleChange = (e: MediaQueryListEvent) => {
            setMatches(e.matches);
        };

        // Use addEventListener for better browser support
        mediaQuery.addEventListener('change', handleChange);

        // Cleanup
        return () => {
            mediaQuery.removeEventListener('change', handleChange);
        };
    }, [query]);

    return matches;
}