import { QueryClient } from '@tanstack/react-query';

/**
 * Singleton QueryClient shared between React components and non-React code
 * (e.g. Zustand stores that need to invalidate / update the query cache).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
    mutations: { retry: 1 },
  },
});
