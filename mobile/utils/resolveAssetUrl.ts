import { API_BASE_URL } from '../services/api';

/**
 * Resolve a backend asset URL so it works on every platform.
 *
 * - Absolute URLs (http/https) are returned as-is — they point to external
 *   CDNs (e.g. Unsplash) and need no modification.
 * - Relative paths like `/uploads/articles/xyz.png` are served by FastAPI,
 *   so we prepend API_BASE_URL.  In dev this is e.g. `http://192.168.x.x:6868`;
 *   in production it is `https://healinglinh.life`.
 */
export function resolveAssetUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('//')) {
        return url;
    }
    return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}
