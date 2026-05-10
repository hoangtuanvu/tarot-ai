# Dev Mode Auth Bypass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add environment-based dev mode that bypasses OAuth authentication for mobile app testing in Expo Go

**Architecture:** Client-side only implementation with mock user data. When `EXPO_PUBLIC_BYPASS_AUTH=true`, show a dev login button that sets mock auth state without backend calls. Persists across app restarts via AsyncStorage.

**Tech Stack:** React Native, Expo, TypeScript, Zustand, i18next

---

## File Structure

**Files to Create:**
- `mobile/.env` - Environment configuration with bypass flag

**Files to Modify:**
- `mobile/.gitignore` - Ensure `.env` is ignored
- `mobile/store/authStore.ts` - Add `loginAsDev()` method
- `mobile/app/login.tsx` - Add dev button UI and handler
- `mobile/i18n/locales/en.ts` - Add English translation
- `mobile/i18n/locales/vi.ts` - Add Vietnamese translation
- `mobile/README.md` - Document dev mode usage

---

## Task 1: Setup Environment Configuration

**Files:**
- Create: `mobile/.env`
- Modify: `mobile/.gitignore`

- [ ] **Step 1: Create .env file with bypass flag**

Create `mobile/.env`:
```bash
# Development mode - bypass OAuth authentication
EXPO_PUBLIC_BYPASS_AUTH=true
```

- [ ] **Step 2: Verify .gitignore includes .env**

Check if `mobile/.gitignore` contains `.env`:
```bash
cd mobile && grep -q "^\.env$" .gitignore || echo ".env" >> .gitignore
```

Expected: `.env` is in `.gitignore` (either already present or newly added)

- [ ] **Step 3: Verify environment variable loads**

Start Metro bundler and check console:
```bash
cd mobile && npm start
```

Look for Expo loading environment variables from `.env`

- [ ] **Step 4: Commit environment setup**

```bash
git add mobile/.gitignore
git commit -m "chore: ensure .env is gitignored for mobile app"
```

Note: `.env` file should NOT be committed (it's gitignored)

---

## Task 2: Add i18n Translations

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add English translation**

In `mobile/i18n/locales/en.ts`, find the `login` object and add the new key:

```typescript
  login: {
    title: 'Healing Tarot',
    subtitle: 'Your daily companion for self-discovery and reflection',
    continueWithGoogle: 'Continue with Google',
    continueWithApple: 'Continue with Apple',
    orDivider: 'or',
    errorTitle: 'Error',
    loginFailed: 'Login Failed',
    genericError: 'Something went wrong. Please try again.',
    googleNativeUnavailable: 'Google Sign-In is not available on this device.',
    skipAuthDev: 'Skip Auth (Dev Mode)',
  },
```

- [ ] **Step 2: Add Vietnamese translation**

In `mobile/i18n/locales/vi.ts`, find the `login` object and add the new key:

```typescript
  login: {
    title: 'Healing Tarot',
    subtitle: 'Người bạn đồng hành hàng ngày cho việc khám phá bản thân và suy ngẫm',
    continueWithGoogle: 'Tiếp tục với Google',
    continueWithApple: 'Tiếp tục với Apple',
    orDivider: 'hoặc',
    errorTitle: 'Lỗi',
    loginFailed: 'Đăng nhập thất bại',
    genericError: 'Đã xảy ra lỗi. Vui lòng thử lại.',
    googleNativeUnavailable: 'Google Sign-In không khả dụng trên thiết bị này.',
    skipAuthDev: 'Bỏ qua xác thực (Chế độ Dev)',
  },
```

- [ ] **Step 3: Verify translation key parity**

Run the i18n parity check script:
```bash
cd mobile && node scripts/check-i18n-parity.mjs
```

Expected: No errors, both EN and VI have `login.skipAuthDev`

- [ ] **Step 4: Commit translations**

```bash
git add mobile/i18n/locales/en.ts mobile/i18n/locales/vi.ts
git commit -m "feat(i18n): add dev mode skip auth translation keys (EN/VI)"
```

---

## Task 3: Add Dev Login Method to Auth Store

**Files:**
- Modify: `mobile/store/authStore.ts`

- [ ] **Step 1: Add loginAsDev to AuthState interface**

In `mobile/store/authStore.ts`, update the `AuthState` interface:

```typescript
interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  loginWithGoogle: () => Promise<void>;
  loginWithApple: (identityToken: string, email?: string | null, name?: string | null) => Promise<void>;
  loginAsDev: () => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}
```

- [ ] **Step 2: Implement loginAsDev method**

In `mobile/store/authStore.ts`, add the implementation in the `create` function after `loginWithApple`:

```typescript
  loginWithApple: async (identityToken, email, name) => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInApple(identityToken, email, name);

      await AsyncStorage.multiSet([
        ['accessToken', response.access_token],
        ['user', JSON.stringify({ id: response.id, email: response.email, name: response.name })],
      ]);
      setApiAccessToken(response.access_token);

      set({
        user: { id: response.id, email: response.email, name: response.name },
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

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
  },

  logout: async () => {
```

- [ ] **Step 3: Verify TypeScript compilation**

Check for type errors:
```bash
cd mobile && npx tsc --noEmit
```

Expected: No type errors

- [ ] **Step 4: Commit auth store changes**

```bash
git add mobile/store/authStore.ts
git commit -m "feat(auth): add loginAsDev method for dev mode bypass"
```

---

## Task 4: Add Dev Login Button to Login Screen

**Files:**
- Modify: `mobile/app/login.tsx`

- [ ] **Step 1: Import loginAsDev from auth store**

In `mobile/app/login.tsx`, update the useAuthStore destructuring (around line 27):

```typescript
  const { loginWithGoogle, loginWithApple, loginAsDev, isLoading } = useAuthStore();
```

- [ ] **Step 2: Add handleDevLogin handler**

In `mobile/app/login.tsx`, add the handler after `handleAppleLogin` (around line 77):

```typescript
  const handleAppleLogin = async () => {
    if (!AppleAuthentication) {
      Alert.alert(
        t('login.errorTitle'),
        'Apple Sign-In requires a development build. Please build the app with EAS or use a simulator.'
      );
      return;
    }
    
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        Alert.alert(t('login.errorTitle'), t('login.genericError'));
        return;
      }

      const fullName = credential.fullName
        ? [credential.fullName.givenName, credential.fullName.familyName].filter(Boolean).join(' ')
        : undefined;

      await loginWithApple(credential.identityToken, credential.email, fullName || undefined);
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err.code === 'ERR_REQUEST_CANCELED') return;
      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleDevLogin = async () => {
    try {
      await loginAsDev();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      Alert.alert('Dev Login Failed', err?.message || 'Unknown error');
    }
  };

  return (
```

- [ ] **Step 3: Add dev login button to UI**

In `mobile/app/login.tsx`, add the button after the Apple Sign-In fallback button (around line 160):

```typescript
        )}
        
        {/* Dev Mode Skip Auth Button */}
        {process.env.EXPO_PUBLIC_BYPASS_AUTH === 'true' && (
          <TouchableOpacity
            style={[s.devBtn, { backgroundColor: colors.accent }]}
            onPress={handleDevLogin}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            <Text style={[s.devBtnText, { color: '#fff' }]}>
              🔧 {t('login.skipAuthDev')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
```

- [ ] **Step 4: Add styles for dev button**

In `mobile/app/login.tsx`, add styles to the StyleSheet (around line 170):

```typescript
const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  title: { fontSize: 28, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  subtitle: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: 20 },
  card: { borderRadius: 24, padding: 24 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  googleIcon: { fontSize: 20, fontWeight: '700', color: '#4285F4' },
  btnText: { fontSize: 15, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { paddingHorizontal: 12, fontSize: 13 },
  appleBtn: { width: '100%', height: 52 },
  disabled: { opacity: 0.5 },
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

- [ ] **Step 5: Verify TypeScript compilation**

Check for type errors:
```bash
cd mobile && npx tsc --noEmit
```

Expected: No type errors

- [ ] **Step 6: Commit login screen changes**

```bash
git add mobile/app/login.tsx
git commit -m "feat(ui): add dev mode skip auth button to login screen"
```

---

## Task 5: Manual Testing

**Files:**
- Test: Mobile app in Expo Go

- [ ] **Step 1: Start Metro bundler with environment**

Ensure `.env` file exists with `EXPO_PUBLIC_BYPASS_AUTH=true`, then:
```bash
cd mobile && npm start
```

Expected: Metro bundler starts successfully

- [ ] **Step 2: Open app in Expo Go**

Scan QR code with Expo Go app on device or press `i` for iOS simulator

Expected: App loads to login screen

- [ ] **Step 3: Verify dev button appears**

Look at login screen

Expected: Three buttons visible:
1. "Continue with Google"
2. "Continue with Apple" (iOS only)
3. "🔧 Skip Auth (Dev Mode)" with accent color background

- [ ] **Step 4: Test dev login flow**

Tap "🔧 Skip Auth (Dev Mode)" button

Expected:
- No errors
- Immediately navigates to home screen
- Profile shows "Dev User" with email "dev@test.local"

- [ ] **Step 5: Test persistence**

Close app completely and reopen

Expected: Still authenticated, goes directly to home screen

- [ ] **Step 6: Test logout and return**

Navigate to Profile tab, tap "Sign Out"

Expected: Returns to login screen with dev button still visible

- [ ] **Step 7: Test with dev mode disabled**

Stop Metro bundler, rename `.env` to `.env.backup`, restart Metro:
```bash
cd mobile && mv .env .env.backup && npm start
```

Open app in Expo Go

Expected: Dev button does NOT appear, only Google/Apple buttons visible

- [ ] **Step 8: Restore dev mode**

Stop Metro bundler, restore `.env`:
```bash
cd mobile && mv .env.backup .env
```

- [ ] **Step 9: Test Vietnamese translation**

Start app with dev mode enabled, navigate to Profile, change language to Vietnamese, sign out

Expected: Dev button shows "🔧 Bỏ qua xác thực (Chế độ Dev)"

---

## Task 6: Update Documentation

**Files:**
- Modify: `mobile/README.md`

- [ ] **Step 1: Add Developer Mode section to README**

In `mobile/README.md`, after the "⚠️ Important: Expo Go Limitations" section, add:

```markdown
### 3. Backend Connection

The mobile app connects to the backend API. By default, it uses the production URL configured in `app.config.ts`.

For local development:
1. Update `EXPO_PUBLIC_API_URL` in `app.config.ts` to your local backend URL (e.g., `http://192.168.1.x:8000`)
2. Ensure your local backend is running: `cd backend && source venv/bin/activate && uvicorn app.main:app --reload`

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

**Note:** 
- This button only appears when the environment variable is set
- Mock authentication persists across app restarts
- Mock JWT token won't work with backend APIs that validate tokens
- Great for testing UI, navigation, and non-auth features
- To test real OAuth, simply don't create the `.env` file (or set value to `false`)

## Testing
```

- [ ] **Step 2: Commit documentation**

```bash
git add mobile/README.md
git commit -m "docs(mobile): add dev mode auth bypass documentation"
```

---

## Task 7: Final Verification

**Files:**
- Verify: All changes

- [ ] **Step 1: Run TypeScript check**

```bash
cd mobile && npx tsc --noEmit
```

Expected: No type errors

- [ ] **Step 2: Verify i18n parity**

```bash
cd mobile && node scripts/check-i18n-parity.mjs
```

Expected: No errors, EN/VI both have `login.skipAuthDev`

- [ ] **Step 3: Check git status**

```bash
git status
```

Expected: 
- No untracked files (except `.env` which is gitignored)
- Working directory clean

- [ ] **Step 4: Review all commits**

```bash
git log --oneline -6
```

Expected: See 5 new commits:
1. "chore: ensure .env is gitignored for mobile app"
2. "feat(i18n): add dev mode skip auth translation keys (EN/VI)"
3. "feat(auth): add loginAsDev method for dev mode bypass"
4. "feat(ui): add dev mode skip auth button to login screen"
5. "docs(mobile): add dev mode auth bypass documentation"

- [ ] **Step 5: Final integration test**

With dev mode enabled (`.env` file present):
1. Start app fresh
2. Verify dev button visible
3. Tap dev button
4. Verify navigation to home
5. Check profile shows "Dev User"
6. Sign out
7. Sign back in with dev button
8. Switch language to Vietnamese
9. Sign out
10. Verify Vietnamese button text

Expected: All steps work without errors

---

## Self-Review Checklist

✅ **Spec Coverage:**
- Configuration (Task 1) ✓
- UI Changes (Task 4) ✓
- Auth Store Changes (Task 3) ✓
- i18n (Task 2) ✓
- Documentation (Task 6) ✓
- Security (.gitignore in Task 1) ✓
- Testing (Task 5, 7) ✓

✅ **No Placeholders:** All code blocks complete, no TODOs

✅ **Type Consistency:** 
- `loginAsDev()` used consistently
- `EXPO_PUBLIC_BYPASS_AUTH` used consistently
- `login.skipAuthDev` translation key used consistently

✅ **File Paths:** All exact paths provided

✅ **Commands:** All have expected output specified

✅ **Testing:** Manual testing covers all scenarios from spec

---

## Summary

**Total Tasks:** 7  
**Estimated Time:** 30-40 minutes  
**Database Changes:** None  
**Backend Changes:** None  
**Deployment Impact:** None (dev-only feature)  
**Testing Required:** Mobile app manual testing only
