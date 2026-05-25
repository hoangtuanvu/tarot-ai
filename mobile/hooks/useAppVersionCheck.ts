/**
 * useAppVersionCheck
 *
 * Fetches the public /api/v1/app-version endpoint on mount and compares
 * the running app version against the server-returned gate values:
 *
 *   minimum_version  → if current < minimum  : forceUpdate = true
 *   latest_version   → if current < latest   : softUpdate  = true
 *
 * The endpoint requires NO authentication — intentional, so users who need
 * to force-update can still be gated even if their JWT has expired or they
 * haven't logged in yet.
 *
 * / useAppVersionCheck
 * Gọi endpoint công khai /api/v1/app-version khi mount và so sánh phiên
 * bản app đang chạy với giá trị từ server:
 *
 *   minimum_version  → nếu current < minimum  : forceUpdate = true
 *   latest_version   → nếu current < latest   : softUpdate  = true
 *
 * Endpoint KHÔNG cần xác thực — cố ý, để người dùng có JWT hết hạn hoặc
 * chưa đăng nhập vẫn thấy màn hình bắt buộc cập nhật.
 */

import { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { API_BASE_URL } from '../services/api';

export interface AppVersionStatus {
  /** Force-update gate: app is below minimum_version and cannot be used until updated. */
  forceUpdate: boolean;
  /** Soft-update suggestion: app is below latest_version but still functional. */
  softUpdate: boolean;
  /** App Store / Play Store URL for the current platform. */
  storeUrl: string | null;
  /** True while the initial check is in-flight. */
  checking: boolean;
}

interface VersionCheckResponse {
  latest_version: string;
  minimum_version: string;
  store_url_ios: string;
  store_url_android: string;
}

/**
 * Compare two semver strings (MAJOR.MINOR.PATCH).
 * Returns negative if a < b, 0 if equal, positive if a > b.
 *
 * / So sánh hai chuỗi semver (MAJOR.MINOR.PATCH).
 * Trả về âm nếu a < b, 0 nếu bằng nhau, dương nếu a > b.
 */
function compareSemver(a: string, b: string): number {
  const parse = (v: string): [number, number, number] => {
    const parts = v.split('.').map((n) => parseInt(n, 10) || 0);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };
  const [a1, a2, a3] = parse(a);
  const [b1, b2, b3] = parse(b);
  if (a1 !== b1) return a1 - b1;
  if (a2 !== b2) return a2 - b2;
  return a3 - b3;
}

export function useAppVersionCheck(): AppVersionStatus {
  const [status, setStatus] = useState<AppVersionStatus>({
    forceUpdate: false,
    softUpdate:  false,
    storeUrl:    null,
    checking:    true,
  });

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      // AbortSignal.timeout() is not available in Hermes (Expo SDK ≤ 51).
      // Use AbortController + setTimeout for a compatible 5-second timeout.
      // / AbortSignal.timeout() không có trong Hermes (Expo SDK ≤ 51).
      // Dùng AbortController + setTimeout để đặt timeout 5 giây tương thích.
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      try {
        const url = `${API_BASE_URL}/api/v1/tarot-ai/app-version`;
        console.log('[VersionCheck] Fetching:', url);
        const res = await fetch(
          url,
          {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
          },
        );
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: VersionCheckResponse = await res.json();

        // Current running version from app.config.ts → Info.plist.
        // / Phiên bản đang chạy từ app.config.ts → Info.plist.
        const current = Constants.expoConfig?.version ?? '0.0.0';

        const isForceUpdate = compareSemver(current, data.minimum_version) < 0;
        const isSoftUpdate  = !isForceUpdate && compareSemver(current, data.latest_version) < 0;

        console.log('[VersionCheck] current:', current,
          '| latest:', data.latest_version,
          '| minimum:', data.minimum_version,
          '| forceUpdate:', isForceUpdate,
          '| softUpdate:', isSoftUpdate);

        // Pick the appropriate store URL for the running platform.
        // expo-constants does not expose Platform in a hook-safe way, so use
        // the global constant set by Expo's metro config.
        // / Chọn store URL theo nền tảng.
        const { Platform } = require('react-native') as typeof import('react-native');
        const storeUrl =
          Platform.OS === 'ios'
            ? data.store_url_ios  || null
            : data.store_url_android || null;

        if (!cancelled) {
          setStatus({
            forceUpdate: isForceUpdate,
            softUpdate:  isSoftUpdate,
            storeUrl,
            checking:    false,
          });
        }
      } catch (err) {
        // Network failure, server error, or timeout — fail open: let the user
        // into the app and skip the update prompt rather than blocking them.
        // / Lỗi mạng / server / timeout — fail open: cho vào app, bỏ qua
        // kiểm tra phiên bản thay vì chặn người dùng.
        clearTimeout(timeoutId);
        console.warn('[VersionCheck] Failed:', err instanceof Error ? err.message : String(err));
        if (!cancelled) {
          setStatus({ forceUpdate: false, softUpdate: false, storeUrl: null, checking: false });
        }
      }
    };

    check();
    return () => { cancelled = true; };
  }, []);

  return status;
}
