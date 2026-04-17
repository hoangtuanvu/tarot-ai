# Dev Mode Auth Bypass - Design Specification

**Date:** April 17, 2026  
**Author:** GitHub Copilot  
**Status:** Approved  

## Overview

Add a developer mode to the mobile app that allows bypassing OAuth authentication during development. This enables UI and navigation testing in Expo Go without requiring native module builds or backend authentication.

## Motivation

Currently, testing the mobile app in Expo Go requires either:
- Building a custom development build (15-20 minute build time)
- Working around native auth modules that aren't available in Expo Go

Developers need a fast way to test UI, navigation, theming, and non-auth features without the OAuth flow.

## Goals

- Allow developers to bypass login with a single button press
- Persist dev auth state across app restarts
- Maintain full security in production builds
- Keep the feature obvious and opt-in only
- No backend changes required

## Non-Goals

- Creating a guest mode for end users
- Mocking actual backend API responses
- Supporting dev mode in production builds
- Auto-enabling dev mode based on environment detection

## Design

### 1. Configuration

**Environment Variable:**
- Variable name: `EXPO_PUBLIC_BYPASS_AUTH`
- Valid values: `"true"` (enabled) or undefined/any other value (disabled)
- Storage: `.env` file in mobile directory (gitignored)
- Access: `process.env.EXPO_PUBLIC_BYPASS_AUTH === 'true'`

**Mock User Data:**
```typescript
const MOCK_USER = {
  id: 999,
  email: 'dev@test.local',
  name: 'Dev User',
};
const MOCK_TOKEN = 'dev-mode-mock-jwt-token';
```

### 2. UI Changes

**Location:** `mobile/app/login.tsx`

**New Button:**
- Displayed only when `EXPO_PUBLIC_BYPASS_AUTH === 'true'`
- Positioned below Apple Sign-In button
- Full-width TouchableOpacity
- Background color: `colors.accent`
- Text: 🔧 emoji + translated "Skip Auth (Dev Mode)"
- Handler: `handleDevLogin()` function

**Visual Hierarchy:**
1. Google Sign-In button
2. "or" divider
3. Apple Sign-In button (iOS only)
4. **Dev Mode button** (when enabled)

**Styling:**
```typescript
const s = StyleSheet.create({
  // ... existing styles
  devBtn: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  devBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
```

### 3. Auth Store Changes

**Location:** `mobile/store/authStore.ts`

**New Method:**
```typescript
interface AuthState {
  // ... existing properties
  loginAsDev: () => Promise<void>;
}
```

**Implementation:**
```typescript
loginAsDev: async () => {
  const MOCK_USER = {
    id: 999,
    email: 'dev@test.local',
    name: 'Dev User',
  };
  const MOCK_TOKEN = 'dev-mode-mock-jwt-token';

  await AsyncStorage.multiSet([
    ['accessToken', MOCK_TOKEN],
    ['user', JSON.stringify(MOCK_USER)],
  ]);
  setApiAccessToken(MOCK_TOKEN);

  set({
    user: MOCK_USER,
    accessToken: MOCK_TOKEN,
    isAuthenticated: true,
    isLoading: false,
  });
}
```

**Behavior:**
- Stores mock user and token in AsyncStorage (persists across restarts)
- Sets `isAuthenticated: true`
- Sets mock token in API client headers
- No backend API call
- App redirects to home screen

### 4. Login Screen Handler

**Location:** `mobile/app/login.tsx`

**New Handler:**
```typescript
const handleDevLogin = async () => {
  try {
    await loginAsDev();
    router.replace('/(tabs)/home');
  } catch (err: any) {
    Alert.alert('Dev Login Failed', err?.message || 'Unknown error');
  }
};
```

### 5. Internationalization

**English (`mobile/i18n/locales/en.ts`):**
```typescript
login: {
  // ... existing keys
  skipAuthDev: 'Skip Auth (Dev Mode)',
}
```

**Vietnamese (`mobile/i18n/locales/vi.ts`):**
```typescript
login: {
  // ... existing keys
  skipAuthDev: 'Bỏ qua xác thực (Chế độ Dev)',
}
```

### 6. Documentation

**Location:** `mobile/README.md`

**New Section:**
```markdown
### Developer Mode (Auth Bypass)

To test the app without OAuth authentication:

1. Create `mobile/.env` with:
   ```bash
   EXPO_PUBLIC_BYPASS_AUTH=true
   ```

2. Restart the Metro bundler:
   ```bash
   npm start
   ```

3. On the login screen, tap "🔧 Skip Auth (Dev Mode)"

**Note:** This button only appears when the environment variable is set. Mock authentication won't work with real backend APIs that validate JWTs.
```

### 7. Security Considerations

**Production Safety:**
1. `.env` file is gitignored - won't be committed to repository
2. EAS Build doesn't include `.env` files - production builds can't enable this accidentally
3. Mock token won't authenticate with backend APIs - no security bypass on server
4. Visual indicator (🔧 icon, "Dev Mode" text) makes it obvious this isn't production auth
5. Requires explicit developer action - not auto-enabled

**Risk Level:** Low
- Feature requires intentional activation
- No backend security impact
- Visually obvious when enabled
- Cannot be accidentally deployed to production

### 8. Testing Strategy

**Test Cases:**

1. **Dev mode disabled (default):**
   - Button should NOT appear on login screen
   - Only Google/Apple auth buttons visible

2. **Dev mode enabled:**
   - Button appears below auth options
   - Clicking button logs in immediately
   - Navigates to home screen
   - User data shows "Dev User" in profile

3. **Persistence:**
   - Close and reopen app
   - Should remain authenticated
   - No forced logout

4. **i18n:**
   - Switch language to Vietnamese
   - Button text should translate correctly

5. **Logout:**
   - Sign out from profile screen
   - Should clear mock auth state
   - Return to login screen

**Testing Environment:**
- Expo Go on iOS simulator/device
- Development build (optional, should work in both)

## Implementation Files

**Files to Create:**
1. `mobile/.env` - Environment configuration

**Files to Modify:**
1. `mobile/.gitignore` - Ensure `.env` is ignored (verify)
2. `mobile/store/authStore.ts` - Add `loginAsDev()` method
3. `mobile/app/login.tsx` - Add dev button, handler, import
4. `mobile/i18n/locales/en.ts` - Add translation key
5. `mobile/i18n/locales/vi.ts` - Add translation key
6. `mobile/README.md` - Document dev mode usage

**Files to Read/Verify:**
1. `mobile/.gitignore` - Check if `.env` already ignored

## Impact Analysis

✅ **Database:** No changes needed - mock auth is client-side only

✅ **Backend:** No changes needed - mock token won't authenticate with real APIs

✅ **Deployment:** No changes needed - dev-only feature via environment variable

✅ **Web UI:** No changes - mobile-only feature

✅ **i18n:** Translation keys added for EN/VI

## Open Questions

None - design is complete and approved.

## Success Metrics

- Developers can test mobile app in Expo Go without OAuth
- No accidental production deployments with dev mode enabled
- Clear documentation of the feature and its limitations
