# Tarot-AI Mobile App — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the iOS mobile app MVP with 4-tab navigation, Google + Apple Sign-In auth, Tarot readings with AI interpretation, Home dashboard, Profile with settings, and push notifications — all with EN/VI i18n.

**Architecture:** React Native + Expo 51 mobile app in `mobile/` directory, sharing the existing FastAPI backend. Two new backend endpoints (Apple Sign-In, push token registration) and one new DB table. Mobile uses Zustand for state, React Query for server state, Axios with interceptors for API calls, and Nativewind for styling.

**Tech Stack:** React Native 0.74, Expo 51, Expo Router, TypeScript, Zustand, TanStack React Query, Axios, Nativewind, i18next, expo-notifications, expo-apple-authentication, @react-native-google-signin

**Spec:** `docs/superpowers/specs/2026-04-17-tarot-ai-mobile-app-design.md`

---

## File Structure

### Backend (new/modified files)

| File | Action | Responsibility |
|------|--------|---------------|
| `backend/app/models/push_token.py` | Create | PushNotificationToken SQLAlchemy model |
| `backend/app/api/v1/auth.py` | Modify | Add Apple Sign-In endpoint |
| `backend/app/api/v1/notifications.py` | Create | Push token registration endpoint |
| `backend/app/main.py` | Modify | Register notifications router |
| `backend/alembic/versions/xxxx_add_push_notification_tokens.py` | Create | DB migration for push_notification_tokens table |
| `backend/requirements.txt` | Modify | Add PyJWT (already present), no new deps needed |

### Mobile (all new files in `mobile/`)

| File | Responsibility |
|------|---------------|
| `package.json` | Dependencies and scripts |
| `app.config.ts` | Expo configuration, plugins, env vars |
| `tsconfig.json` | TypeScript config with path aliases |
| `babel.config.js` | Babel preset for Expo |
| `metro.config.js` | Metro bundler config |
| `tailwind.config.js` | Nativewind/Tailwind config |
| `app/_layout.tsx` | Root layout: providers, auth gate, fonts |
| `app/index.tsx` | Entry redirect |
| `app/login.tsx` | Login screen: Google + Apple Sign-In |
| `app/(tabs)/_layout.tsx` | 4-tab bottom navigation |
| `app/(tabs)/home.tsx` | Home/Today dashboard |
| `app/(tabs)/tarot.tsx` | Tarot reading entry point |
| `app/(tabs)/reflect.tsx` | Placeholder for Phase 2 |
| `app/(tabs)/profile.tsx` | Profile, settings, language |
| `app/tarot/reading.tsx` | Active tarot reading session |
| `app/tarot/result.tsx` | AI interpretation result screen |
| `services/api.ts` | Axios instance, all API endpoint modules |
| `services/googleSignIn.ts` | Google Sign-In native config |
| `store/authStore.ts` | Auth state (JWT, user, login/logout) |
| `store/settingsStore.ts` | Language, theme preferences |
| `constants/theme.ts` | Color tokens (healing purple/gold) |
| `constants/ThemeContext.tsx` | Theme provider (light/dark/auto) |
| `i18n/index.ts` | i18next configuration |
| `i18n/locales/en.ts` | English translations |
| `i18n/locales/vi.ts` | Vietnamese translations |
| `components/ScreenHeader.tsx` | Reusable screen header |
| `components/TarotCard.tsx` | Card display component |
| `scripts/check-i18n-parity.mjs` | EN/VI translation parity validator |
| `eas.json` | EAS build profiles |

---

## Task 1: Backend — Push Notification Token Model + Migration

**Files:**
- Create: `backend/app/models/push_token.py`
- Create: `backend/alembic/versions/xxxx_add_push_notification_tokens.py` (via alembic)

- [ ] **Step 1: Create the PushNotificationToken model**

```python
# backend/app/models/push_token.py
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Integer, UniqueConstraint
from app.models.user import Base


class PushNotificationToken(Base):
    __tablename__ = "push_notification_tokens"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, index=True)
    device_id = Column(String(255), nullable=False)
    expo_push_token = Column(String(255), nullable=False)
    platform = Column(String(10), nullable=False, default="ios")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("user_id", "device_id", name="uq_user_device"),
    )
```

- [ ] **Step 2: Generate the Alembic migration**

Run:
```bash
cd backend && source venv/bin/activate && alembic revision --autogenerate -m "add_push_notification_tokens_table"
```

Expected: A new migration file in `backend/alembic/versions/`

- [ ] **Step 3: Verify the migration file creates the correct table**

Open the generated migration and verify it contains:
- `op.create_table('push_notification_tokens', ...)`
- All columns: id, user_id, device_id, expo_push_token, platform, created_at, updated_at
- UniqueConstraint on (user_id, device_id)

- [ ] **Step 4: Run the migration**

Run:
```bash
cd backend && source venv/bin/activate && alembic upgrade head
```

Expected: Migration applies successfully, `push_notification_tokens` table created.

- [ ] **Step 5: Commit**

```bash
git add backend/app/models/push_token.py backend/alembic/versions/
git commit -m "feat(backend): add push_notification_tokens model and migration"
```

---

## Task 2: Backend — Push Notification Registration Endpoint

**Files:**
- Create: `backend/app/api/v1/notifications.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create the notifications router**

```python
# backend/app/api/v1/notifications.py
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from loguru import logger

from app.db.models import get_db
from app.models.push_token import PushNotificationToken
from app.core.security import get_current_user_id


router = APIRouter()


class RegisterTokenRequest(BaseModel):
    device_id: str
    expo_push_token: str
    platform: str = "ios"


@router.post("/register")
async def register_push_token(
    data: RegisterTokenRequest,
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Register or update a push notification token for a device."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    logger.info(f"Registering push token for user {user_id}, device {data.device_id}")

    # Upsert: update token if device_id already exists for this user
    stmt = pg_insert(PushNotificationToken).values(
        user_id=user_id,
        device_id=data.device_id,
        expo_push_token=data.expo_push_token,
        platform=data.platform,
    ).on_conflict_do_update(
        constraint="uq_user_device",
        set_={
            "expo_push_token": data.expo_push_token,
            "platform": data.platform,
        },
    )
    await db.execute(stmt)
    await db.commit()

    return {"message": "Push token registered successfully"}


@router.delete("/unregister")
async def unregister_push_token(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """Remove a push notification token for a device."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = await db.execute(
        select(PushNotificationToken).where(
            PushNotificationToken.user_id == user_id,
            PushNotificationToken.device_id == device_id,
        )
    )
    token = result.scalar_one_or_none()
    if token:
        await db.delete(token)
        await db.commit()

    return {"message": "Push token unregistered"}
```

- [ ] **Step 2: Register the notifications router in main.py**

In `backend/app/main.py`, add at the top with other imports:
```python
from app.api.v1.notifications import router as notifications_router
```

And add after the feedback router registration:
```python
app.include_router(
    notifications_router, prefix=f"{settings.API_V1_STR}/notifications", tags=["notifications"]
)
```

- [ ] **Step 3: Test the endpoint locally**

Run:
```bash
docker compose up -d --build backend
```

Then test with curl:
```bash
# Get a valid token first (use an existing user)
curl -X POST http://localhost:6868/api/v1/tarot-ai/notifications/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <valid_jwt>" \
  -d '{"device_id": "test-device", "expo_push_token": "ExponentPushToken[test]", "platform": "ios"}'
```

Expected: `{"message": "Push token registered successfully"}`

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/v1/notifications.py backend/app/main.py
git commit -m "feat(backend): add push notification token registration endpoint"
```

---

## Task 3: Backend — Apple Sign-In Endpoint

**Files:**
- Modify: `backend/app/api/v1/auth.py`
- Modify: `backend/app/core/config.py` (add Apple config)

- [ ] **Step 1: Add Apple config settings**

In `backend/app/core/config.py`, add to the Settings class:
```python
APPLE_BUNDLE_ID: str = "com.healinglinh.tarot"
```

- [ ] **Step 2: Add Apple Sign-In endpoint to auth router**

Append to `backend/app/api/v1/auth.py`:

```python
class AppleSignInRequest(BaseModel):
    identity_token: str
    email: str | None = None
    name: str | None = None


@router.post("/signin-apple")
async def signin_apple(data: AppleSignInRequest, db: AsyncSession = Depends(get_db)):
    """Handle Apple Sign-In.
    
    Apple provides an identity_token (JWT signed by Apple).
    We decode it to extract the user's email (sub claim maps to Apple's stable user ID).
    On first sign-in Apple provides email and name; on subsequent sign-ins only identity_token.
    """
    import jwt as pyjwt
    import httpx

    # Fetch Apple's public keys
    async with httpx.AsyncClient() as client:
        resp = await client.get("https://appleid.apple.com/auth/keys")
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Failed to fetch Apple public keys")
        apple_keys = resp.json()

    # Decode the identity token header to find the key ID
    try:
        unverified_header = pyjwt.get_unverified_header(data.identity_token)
    except pyjwt.exceptions.DecodeError:
        raise HTTPException(status_code=400, detail="Invalid Apple identity token")

    # Find the matching Apple public key
    kid = unverified_header.get("kid")
    matching_key = None
    for key in apple_keys.get("keys", []):
        if key["kid"] == kid:
            matching_key = key
            break

    if not matching_key:
        raise HTTPException(status_code=400, detail="Apple public key not found")

    # Construct the public key and verify the token
    from jwt.algorithms import RSAAlgorithm
    public_key = RSAAlgorithm.from_jwk(matching_key)

    try:
        payload = pyjwt.decode(
            data.identity_token,
            public_key,
            algorithms=["RS256"],
            audience=settings.APPLE_BUNDLE_ID,
            issuer="https://appleid.apple.com",
        )
    except pyjwt.exceptions.InvalidTokenError as e:
        logger.error(f"Apple token verification failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid Apple identity token")

    # Extract email from token payload or request body
    apple_user_id = payload.get("sub")
    email = payload.get("email") or data.email

    if not email:
        raise HTTPException(status_code=400, detail="Email not provided by Apple Sign-In")

    logger.info(f"Apple sign-in for email: {email}, apple_sub: {apple_user_id}")

    # Check if user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            name=data.name or email.split("@")[0],
            password_hash="apple_oauth",
        )
        db.add(user)
        await db.commit()

    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "access_token": access_token,
        "token_type": "bearer",
    }
```

- [ ] **Step 3: Rebuild backend and verify**

Run:
```bash
docker compose up -d --build backend
```

Test that the endpoint exists:
```bash
curl -X POST http://localhost:6868/api/v1/tarot-ai/auth/signin-apple \
  -H "Content-Type: application/json" \
  -d '{"identity_token": "test"}' 2>/dev/null | head -1
```

Expected: An error about invalid token (not a 404 — confirms endpoint is registered).

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/v1/auth.py backend/app/core/config.py
git commit -m "feat(backend): add Apple Sign-In endpoint"
```

---

## Task 4: Mobile — Project Scaffold (Expo Init + Config)

**Files:**
- Create: `mobile/package.json`
- Create: `mobile/app.config.ts`
- Create: `mobile/tsconfig.json`
- Create: `mobile/babel.config.js`
- Create: `mobile/metro.config.js`
- Create: `mobile/tailwind.config.js`
- Create: `mobile/.gitignore`
- Create: `mobile/eas.json`
- Create: `mobile/index.js`

- [ ] **Step 1: Create the mobile directory and package.json**

```json
// mobile/package.json
{
  "name": "tarot-ai-mobile",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "ios": "expo run:ios",
    "android": "expo run:android",
    "web": "expo start --web",
    "lint": "eslint .",
    "type-check": "tsc --noEmit",
    "i18n:check": "node ./scripts/check-i18n-parity.mjs",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "@expo-google-fonts/dm-sans": "^0.4.2",
    "@react-native-async-storage/async-storage": "1.23.1",
    "@react-native-google-signin/google-signin": "^13.3.1",
    "@tanstack/react-query": "^5.56.2",
    "axios": "^1.7.7",
    "date-fns": "^3.6.0",
    "expo": "^51.0.39",
    "expo-apple-authentication": "~6.4.2",
    "expo-clipboard": "~6.0.3",
    "expo-constants": "~16.0.2",
    "expo-font": "~12.0.10",
    "expo-haptics": "~13.0.1",
    "expo-image-manipulator": "~12.0.5",
    "expo-linking": "~6.3.1",
    "expo-localization": "~15.0.3",
    "expo-notifications": "~0.28.19",
    "expo-router": "~3.5.23",
    "expo-status-bar": "~1.12.1",
    "i18next": "^25.8.13",
    "lucide-react-native": "^0.447.0",
    "nativewind": "^4.0.1",
    "react": "18.2.0",
    "react-i18next": "^16.5.4",
    "react-native": "0.74.5",
    "react-native-reanimated": "~3.10.1",
    "react-native-safe-area-context": "4.10.5",
    "react-native-screens": "3.31.1",
    "react-native-svg": "15.2.0",
    "zustand": "^4.5.5"
  },
  "devDependencies": {
    "@babel/core": "^7.20.0",
    "@types/jest": "^29.5.14",
    "@types/react": "~18.2.45",
    "eslint": "^8.57.0",
    "eslint-config-expo": "^7.1.2",
    "jest": "^29.7.0",
    "jest-expo": "^51.0.4",
    "tailwindcss": "^3.4.0",
    "typescript": "~5.3.3"
  },
  "private": true,
  "jest": {
    "preset": "jest-expo",
    "testMatch": ["**/?(*.)+(spec|test).[tj]s?(x)"],
    "testPathIgnorePatterns": ["/node_modules/", "/.expo/"]
  }
}
```

- [ ] **Step 2: Create app.config.ts**

```typescript
// mobile/app.config.ts
import type { ExpoConfig } from 'expo/config';

declare const process: {
  env: Record<string, string | undefined>;
};

const DEFAULT_GOOGLE_IOS_CLIENT_ID = 'YOUR_GOOGLE_IOS_CLIENT_ID.apps.googleusercontent.com';

function getIosUrlScheme(clientId: string): string {
  const prefix = '.apps.googleusercontent.com';
  const trimmed = clientId.trim();
  if (!trimmed.endsWith(prefix)) {
    return `com.googleusercontent.apps.${trimmed}`;
  }
  const raw = trimmed.slice(0, -prefix.length);
  return `com.googleusercontent.apps.${raw}`;
}

const googleIosClientId =
  process.env.GOOGLE_IOS_CLIENT_ID?.trim() || DEFAULT_GOOGLE_IOS_CLIENT_ID;
const googleIosUrlScheme =
  process.env.GOOGLE_IOS_URL_SCHEME?.trim() || getIosUrlScheme(googleIosClientId);

const config: ExpoConfig = {
  name: 'Healing Tarot',
  slug: 'tarot-ai',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'healingtarot',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#1a1025',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.healinglinh.tarot',
    usesAppleSignIn: true,
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#1a1025',
    },
    package: 'com.healinglinh.tarot',
  },
  web: {
    bundler: 'metro',
  },
  plugins: [
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: googleIosUrlScheme },
    ],
    'expo-router',
    'expo-localization',
    'expo-apple-authentication',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || '',
    googleIosClientId,
  },
};

export default config;
```

- [ ] **Step 3: Create tsconfig.json**

```json
// mobile/tsconfig.json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
```

- [ ] **Step 4: Create babel.config.js**

```javascript
// mobile/babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['nativewind/babel'],
  };
};
```

- [ ] **Step 5: Create metro.config.js**

```javascript
// mobile/metro.config.js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
```

- [ ] **Step 6: Create tailwind.config.js**

```javascript
// mobile/tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

- [ ] **Step 7: Create global.css**

```css
/* mobile/global.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 8: Create eas.json**

```json
// mobile/eas.json
{
  "cli": {
    "version": ">= 12.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview"
    },
    "production": {
      "autoIncrement": true,
      "ios": {
        "buildConfiguration": "Release"
      },
      "android": {
        "buildType": "app-bundle"
      },
      "channel": "production"
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "YOUR_APPLE_ID",
        "ascAppId": "YOUR_ASC_APP_ID",
        "appleTeamId": "YOUR_TEAM_ID"
      }
    }
  }
}
```

- [ ] **Step 9: Create .gitignore**

```
# mobile/.gitignore
node_modules/
.expo/
dist/
*.jks
*.p8
*.p12
*.key
*.mobileprovision
*.orig.*
web-build/
ios/
android/
```

- [ ] **Step 10: Create assets directory with placeholder**

```bash
mkdir -p mobile/assets
# Copy a placeholder icon and splash (we'll replace with real assets later)
```

- [ ] **Step 11: Install dependencies**

Run:
```bash
cd mobile && npm install
```

Expected: All packages install without errors.

- [ ] **Step 12: Commit**

```bash
git add mobile/
git commit -m "feat(mobile): scaffold Expo project with config files"
```

---

## Task 5: Mobile — Theme System

**Files:**
- Create: `mobile/constants/theme.ts`
- Create: `mobile/constants/ThemeContext.tsx`

- [ ] **Step 1: Create theme color tokens**

```typescript
// mobile/constants/theme.ts
import { Platform } from 'react-native';

export const Colors = {
  // Backgrounds — warm healing tones
  bg: '#FBF7F2',
  cardBg: '#FFFFFF',
  inputBg: '#F5F0EB',
  subtleBg: '#F8F4EF',

  // Text
  textPrimary: '#2D1B4E',
  textSecondary: '#4A3766',
  textTertiary: '#6B5A7E',
  textMuted: '#8E7FA3',
  textPlaceholder: '#B0A3C2',

  // Accent — mystic purple/gold
  accent: '#7C3AED',
  accentLight: 'rgba(124, 58, 237, 0.14)',
  accentMid: 'rgba(124, 58, 237, 0.22)',
  accentSubtle: 'rgba(124, 58, 237, 0.06)',
  gold: '#D4A853',
  goldLight: 'rgba(212, 168, 83, 0.14)',

  // Semantic
  error: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.06)',
  errorText: '#B91C1C',
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.1)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.1)',

  // Borders
  border: '#E8E0D8',
  borderMed: '#D4C9BE',

  // Tab bar
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E8E0D8',

  // Badge
  badgeRed: '#EF4444',

  // Modal
  modalBg: '#FFFFFF',
  overlay: 'rgba(45, 27, 78, 0.5)',
};

export const DarkColors: typeof Colors = {
  bg: '#1A1025',
  cardBg: '#241735',
  inputBg: '#2D1F42',
  subtleBg: '#1F1530',

  textPrimary: '#F0E6FF',
  textSecondary: '#D4C4E8',
  textTertiary: '#B0A0C8',
  textMuted: '#8E7FA3',
  textPlaceholder: '#6B5A7E',

  accent: '#A78BFA',
  accentLight: 'rgba(167, 139, 250, 0.14)',
  accentMid: 'rgba(167, 139, 250, 0.22)',
  accentSubtle: 'rgba(167, 139, 250, 0.06)',
  gold: '#E8C468',
  goldLight: 'rgba(232, 196, 104, 0.14)',

  error: '#F87171',
  errorBg: 'rgba(248, 113, 113, 0.1)',
  errorText: '#FCA5A5',
  success: '#34D399',
  successBg: 'rgba(52, 211, 153, 0.1)',
  warning: '#FBBF24',
  warningBg: 'rgba(251, 191, 36, 0.1)',

  border: '#3D2B55',
  borderMed: '#4A3666',

  tabBarBg: '#1A1025',
  tabBarBorder: '#2D1F42',

  badgeRed: '#F87171',

  modalBg: '#241735',
  overlay: 'rgba(0, 0, 0, 0.6)',
};
```

- [ ] **Step 2: Create ThemeContext**

```typescript
// mobile/constants/ThemeContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, DarkColors } from './theme';

type ThemeMode = 'light' | 'dark' | 'auto';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: typeof Colors;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'auto',
  isDark: false,
  colors: Colors,
  setMode: () => {},
});

const THEME_KEY = 'theme_mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('auto');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'auto') {
        setModeState(stored);
      }
    });
  }, []);

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
    AsyncStorage.setItem(THEME_KEY, newMode);
  };

  const isDark = mode === 'dark' || (mode === 'auto' && systemScheme === 'dark');
  const colors = isDark ? DarkColors : Colors;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
```

- [ ] **Step 3: Commit**

```bash
git add mobile/constants/
git commit -m "feat(mobile): add theme system with light/dark healing palette"
```

---

## Task 6: Mobile — i18n Setup

**Files:**
- Create: `mobile/i18n/index.ts`
- Create: `mobile/i18n/locales/en.ts`
- Create: `mobile/i18n/locales/vi.ts`
- Create: `mobile/scripts/check-i18n-parity.mjs`

- [ ] **Step 1: Create i18n config**

```typescript
// mobile/i18n/index.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import en from './locales/en';
import vi from './locales/vi';

export type SupportedLanguage = 'en' | 'vi';

export const resources = {
  en: { translation: en },
  vi: { translation: vi },
} as const;

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
const defaultLanguage: SupportedLanguage = deviceLocale === 'vi' ? 'vi' : 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: defaultLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
```

- [ ] **Step 2: Create English translations**

```typescript
// mobile/i18n/locales/en.ts
export default {
  // Tabs
  tabs: {
    home: 'Today',
    reflect: 'Reflect',
    tarot: 'Tarot',
    profile: 'Me',
  },

  // Home
  home: {
    greeting: 'Good {{timeOfDay}}',
    dailyReading: 'Your Daily Reading',
    noReadingYet: 'Start your day with a tarot reading',
    startReading: 'Draw a Card',
    journeyProgress: 'Your Journey',
    articles: 'Healing Guides',
    seeAll: 'See All',
  },

  // Tarot
  tarot: {
    title: 'Tarot Reading',
    chooseSread: 'Choose a Spread',
    single: 'Single Card',
    singleDesc: 'Quick insight for your question',
    threeCard: 'Three Cards',
    threeCardDesc: 'Past, Present, Future',
    daily: 'Daily Reading',
    dailyDesc: 'Your card for today',
    askQuestion: 'What would you like to know?',
    questionPlaceholder: 'Type your question...',
    drawCards: 'Draw Cards',
    reading: 'Your Reading',
    pastReadings: 'Past Readings',
    noReadings: 'No readings yet',
    cardRevealed: 'Card Revealed',
    reversed: 'Reversed',
    upright: 'Upright',
    interpretation: 'Interpretation',
    share: 'Share Reading',
    newReading: 'New Reading',
  },

  // Reflect (Phase 2 placeholder)
  reflect: {
    title: 'Reflect',
    comingSoon: 'Journal & Gratitude coming soon',
  },

  // Profile
  profile: {
    title: 'Profile',
    settings: 'Settings',
    language: 'Language',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAuto: 'Auto',
    notifications: 'Notifications',
    feedback: 'Send Feedback',
    signOut: 'Sign Out',
    signOutConfirm: 'Are you sure you want to sign out?',
    cancel: 'Cancel',
    numerology: 'Numerology',
    savedPosts: 'Saved Posts',
    version: 'Version',
  },

  // Auth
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
  },

  // Common
  common: {
    loading: 'Loading...',
    error: 'Something went wrong',
    retry: 'Retry',
    noInternet: 'No internet connection',
    ok: 'OK',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    back: 'Back',
    next: 'Next',
    done: 'Done',
    morning: 'morning',
    afternoon: 'afternoon',
    evening: 'evening',
  },

  // Notifications
  notifications: {
    dailyReminder: 'Your daily tarot card awaits ✨',
    journalNudge: 'How are you feeling today? Take a moment to reflect 💫',
    achievementUnlock: 'You earned: {{badge}} 🏆',
    compatibilityReady: 'Your compatibility reading is ready 🔮',
  },
} as const;
```

- [ ] **Step 3: Create Vietnamese translations**

```typescript
// mobile/i18n/locales/vi.ts
export default {
  tabs: {
    home: 'Hôm nay',
    reflect: 'Suy Ngẫm',
    tarot: 'Tarot',
    profile: 'Tôi',
  },

  home: {
    greeting: 'Chào buổi {{timeOfDay}}',
    dailyReading: 'Lá Bài Hôm Nay',
    noReadingYet: 'Bắt đầu ngày mới với một lá bài tarot',
    startReading: 'Rút Bài',
    journeyProgress: 'Hành Trình Của Bạn',
    articles: 'Bài Viết Chữa Lành',
    seeAll: 'Xem Tất Cả',
  },

  tarot: {
    title: 'Đọc Bài Tarot',
    chooseSread: 'Chọn Kiểu Trải Bài',
    single: 'Một Lá',
    singleDesc: 'Thông điệp nhanh cho câu hỏi của bạn',
    threeCard: 'Ba Lá',
    threeCardDesc: 'Quá Khứ, Hiện Tại, Tương Lai',
    daily: 'Bài Hôm Nay',
    dailyDesc: 'Lá bài dành cho bạn hôm nay',
    askQuestion: 'Bạn muốn biết điều gì?',
    questionPlaceholder: 'Nhập câu hỏi của bạn...',
    drawCards: 'Rút Bài',
    reading: 'Kết Quả',
    pastReadings: 'Các Lần Đọc Trước',
    noReadings: 'Chưa có lần đọc bài nào',
    cardRevealed: 'Lá Bài Của Bạn',
    reversed: 'Ngược',
    upright: 'Xuôi',
    interpretation: 'Giải Nghĩa',
    share: 'Chia Sẻ',
    newReading: 'Đọc Bài Mới',
  },

  reflect: {
    title: 'Suy Ngẫm',
    comingSoon: 'Nhật ký & Biết ơn sẽ sớm có mặt',
  },

  profile: {
    title: 'Hồ Sơ',
    settings: 'Cài Đặt',
    language: 'Ngôn Ngữ',
    theme: 'Giao Diện',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    themeAuto: 'Tự Động',
    notifications: 'Thông Báo',
    feedback: 'Gửi Phản Hồi',
    signOut: 'Đăng Xuất',
    signOutConfirm: 'Bạn có chắc muốn đăng xuất?',
    cancel: 'Hủy',
    numerology: 'Thần Số Học',
    savedPosts: 'Bài Đã Lưu',
    version: 'Phiên Bản',
  },

  login: {
    title: 'Healing Tarot',
    subtitle: 'Người bạn đồng hành mỗi ngày để khám phá bản thân và suy ngẫm',
    continueWithGoogle: 'Tiếp tục với Google',
    continueWithApple: 'Tiếp tục với Apple',
    orDivider: 'hoặc',
    errorTitle: 'Lỗi',
    loginFailed: 'Đăng Nhập Thất Bại',
    genericError: 'Đã có lỗi xảy ra. Vui lòng thử lại.',
    googleNativeUnavailable: 'Google Sign-In không khả dụng trên thiết bị này.',
  },

  common: {
    loading: 'Đang tải...',
    error: 'Đã có lỗi xảy ra',
    retry: 'Thử Lại',
    noInternet: 'Không có kết nối internet',
    ok: 'OK',
    save: 'Lưu',
    delete: 'Xóa',
    edit: 'Sửa',
    close: 'Đóng',
    back: 'Quay Lại',
    next: 'Tiếp',
    done: 'Xong',
    morning: 'sáng',
    afternoon: 'chiều',
    evening: 'tối',
  },

  notifications: {
    dailyReminder: 'Lá bài tarot hôm nay đang chờ bạn ✨',
    journalNudge: 'Hôm nay bạn cảm thấy thế nào? Hãy dành chút thời gian suy ngẫm 💫',
    achievementUnlock: 'Bạn đạt được: {{badge}} 🏆',
    compatibilityReady: 'Kết quả hợp nhau của bạn đã sẵn sàng 🔮',
  },
} as const;
```

- [ ] **Step 4: Create i18n parity check script**

```javascript
// mobile/scripts/check-i18n-parity.mjs
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getKeys(obj, prefix = '') {
  const keys = [];
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      keys.push(...getKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

async function main() {
  const enModule = await import(resolve(__dirname, '../i18n/locales/en.ts'));
  const viModule = await import(resolve(__dirname, '../i18n/locales/vi.ts'));

  const enKeys = new Set(getKeys(enModule.default));
  const viKeys = new Set(getKeys(viModule.default));

  const missingInVi = [...enKeys].filter((k) => !viKeys.has(k));
  const missingInEn = [...viKeys].filter((k) => !enKeys.has(k));

  let hasError = false;

  if (missingInVi.length > 0) {
    console.error('\n❌ Keys in EN but missing in VI:');
    missingInVi.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  if (missingInEn.length > 0) {
    console.error('\n❌ Keys in VI but missing in EN:');
    missingInEn.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  if (hasError) {
    console.error('\n💥 i18n parity check FAILED');
    process.exit(1);
  } else {
    console.log(`\n✅ i18n parity OK — ${enKeys.size} keys in both EN and VI`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 5: Commit**

```bash
git add mobile/i18n/ mobile/scripts/
git commit -m "feat(mobile): add i18n setup with EN/VI translations and parity check"
```

---

## Task 7: Mobile — API Service Layer

**Files:**
- Create: `mobile/services/api.ts`
- Create: `mobile/services/googleSignIn.ts`

- [ ] **Step 1: Create Google Sign-In service**

```typescript
// mobile/services/googleSignIn.ts
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const GOOGLE_SIGNIN_ERROR_CODES = {
  CANCELLED: 'SIGN_IN_CANCELLED',
  UNAVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
} as const;

export function configureGoogleSignIn(iosClientId?: string) {
  GoogleSignin.configure({
    iosClientId,
    offlineAccess: false,
  });
}

export async function runGoogleNativeSignIn(): Promise<{
  email: string;
  name: string;
  idToken: string | null;
}> {
  await GoogleSignin.hasPlayServices();
  const userInfo = await GoogleSignin.signIn();
  const user = userInfo.data?.user;
  if (!user?.email) {
    throw new Error('Google Sign-In did not return an email');
  }
  return {
    email: user.email,
    name: user.name || user.email.split('@')[0],
    idToken: userInfo.data?.idToken ?? null,
  };
}
```

- [ ] **Step 2: Create API service**

```typescript
// mobile/services/api.ts
// @ts-ignore — use browser build to avoid Node 'crypto' import in React Native
import axios from 'axios/dist/browser/axios.cjs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { runGoogleNativeSignIn } from './googleSignIn';

const configuredApiBaseUrl =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined)?.trim() || '';

const API_BASE_URL = (
  configuredApiBaseUrl || (__DEV__ ? 'http://localhost:6868' : 'https://healinglinh.life')
).replace(/\/$/, '');

const API_PREFIX = '/api/v1/tarot-ai';

let cachedAccessToken: string | null = null;
let accessTokenHydrated = false;
let cachedLanguage: string | null = null;
let languageHydrated = false;

export function setApiAccessToken(token: string | null) {
  cachedAccessToken = token;
  accessTokenHydrated = true;
}

export function setApiLanguage(language: string | null) {
  cachedLanguage = language;
  languageHydrated = true;
}

async function getAccessTokenCached() {
  if (!accessTokenHydrated) {
    cachedAccessToken = await AsyncStorage.getItem('accessToken');
    accessTokenHydrated = true;
  }
  return cachedAccessToken;
}

async function getLanguageCached() {
  if (!languageHydrated) {
    cachedLanguage = await AsyncStorage.getItem('app_language');
    languageHydrated = true;
  }
  return cachedLanguage;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor
api.interceptors.request.use(
  async (config: any) => {
    const token = await getAccessTokenCached();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const lang = await getLanguageCached();
    if (lang) {
      config.headers['Accept-Language'] = lang;
    }
    return config;
  },
  (error: any) => Promise.reject(error),
);

// Response interceptor — token refresh not available yet in tarot-ai backend
// (no refresh token endpoint). Just clear auth on 401.
api.interceptors.response.use(
  (response: any) => response,
  async (error: any) => {
    const status = error.response?.status;
    if (status === 401) {
      await AsyncStorage.multiRemove(['accessToken', 'user']);
      setApiAccessToken(null);
    }
    return Promise.reject(error);
  },
);

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  signInGoogle: async () => {
    const googleUser = await runGoogleNativeSignIn();
    const response = await api.post(`${API_PREFIX}/auth/signin-google`, {
      email: googleUser.email,
      name: googleUser.name,
    });
    return response.data;
  },

  signInApple: async (identityToken: string, email?: string | null, name?: string | null) => {
    const response = await api.post(`${API_PREFIX}/auth/signin-apple`, {
      identity_token: identityToken,
      email,
      name,
    });
    return response.data;
  },

  signOut: async () => {
    const response = await api.post(`${API_PREFIX}/auth/signout`);
    return response.data;
  },
};

// ── Readings API ──────────────────────────────────────────────────────────────

export interface Reading {
  id: number;
  spread: string;
  question: string;
  reading_text: string;
  created_at: string;
  cards?: ReadingCard[];
}

export interface ReadingCard {
  id: number;
  card_id: number;
  position: number;
  reversed: boolean;
  content: string;
  card?: Card;
}

export interface Card {
  id: number;
  deck_id: number;
  code: string;
  name: string;
  keywords: string;
  meaning_short: string;
  meaning_long: string;
  image_url: string;
}

export interface Deck {
  id: number;
  slug: string;
  name: string;
  description: string;
  cover_image_url: string;
}

export const readingsApi = {
  create: async (data: { spread: string; question: string; deck_id?: number }) => {
    const response = await api.post(`${API_PREFIX}/readings/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/readings/entries`);
    return response.data;
  },
};

// ── Agent API (AI) ────────────────────────────────────────────────────────────

export const agentApi = {
  suggestSpreads: async (question: string) => {
    const response = await api.post(`${API_PREFIX}/agent/suggest-spreads`, { question });
    return response.data;
  },

  query: async (data: { question: string; spread: string; deck_id?: number }) => {
    const response = await api.post(`${API_PREFIX}/agent/query`, data);
    return response.data;
  },
};

// ── Cards & Decks API ─────────────────────────────────────────────────────────

export const cardsApi = {
  getCards: async (deckId: number) => {
    const response = await api.get(`${API_PREFIX}/cards/${deckId}/cards`);
    return response.data;
  },

  getDecks: async (): Promise<Deck[]> => {
    const response = await api.get(`${API_PREFIX}/decks/`);
    return response.data;
  },
};

// ── Numerology API ────────────────────────────────────────────────────────────

export const numerologyApi = {
  getProfile: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/profile`);
    return response.data;
  },

  createProfile: async (data: { full_name: string; birth_date: string }) => {
    const response = await api.post(`${API_PREFIX}/numerology/profile`, data);
    return response.data;
  },

  getDailyReading: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/reading/today`);
    return response.data;
  },

  getFullAnalysis: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/full`);
    return response.data;
  },
};

// ── Compatibility API ─────────────────────────────────────────────────────────

export const compatibilityApi = {
  calculate: async (data: {
    their_birth_date: string;
    relationship_type: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility`, data);
    return response.data;
  },

  share: async (readingId: number) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility/share`, {
      reading_id: readingId,
    });
    return response.data;
  },
};

// ── Journal API ───────────────────────────────────────────────────────────────

export const journalApi = {
  create: async (data: { emoji: string; emotion_label: string; note?: string }) => {
    const response = await api.post(`${API_PREFIX}/journal/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/journal/entries`);
    return response.data;
  },
};

// ── Gratitude API ─────────────────────────────────────────────────────────────

export const gratitudeApi = {
  create: async (data: { emoji: string; gratitude_text: string; note?: string }) => {
    const response = await api.post(`${API_PREFIX}/gratitude/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/gratitude/entries`);
    return response.data;
  },
};

// ── Feedback API ──────────────────────────────────────────────────────────────

export const feedbackApi = {
  submit: async (data: { type: string; message: string; email?: string; context?: object }) => {
    const response = await api.post(`${API_PREFIX}/feedback`, data);
    return response.data;
  },
};

// ── Notifications API ─────────────────────────────────────────────────────────

export const notificationsApi = {
  registerToken: async (data: {
    device_id: string;
    expo_push_token: string;
    platform?: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/notifications/register`, data);
    return response.data;
  },

  unregisterToken: async (deviceId: string) => {
    const response = await api.delete(`${API_PREFIX}/notifications/unregister`, {
      params: { device_id: deviceId },
    });
    return response.data;
  },
};

// ── Share API ─────────────────────────────────────────────────────────────────

export const shareApi = {
  getReading: async (token: string) => {
    const response = await api.get(`${API_PREFIX}/readings/share/${token}`);
    return response.data;
  },

  getCompatibility: async (token: string) => {
    const response = await api.get(`${API_PREFIX}/numerology/compatibility/share/${token}`);
    return response.data;
  },
};

export default api;
```

- [ ] **Step 3: Commit**

```bash
git add mobile/services/
git commit -m "feat(mobile): add API service layer with all endpoints"
```

---

## Task 8: Mobile — State Management (Stores)

**Files:**
- Create: `mobile/store/authStore.ts`
- Create: `mobile/store/settingsStore.ts`

- [ ] **Step 1: Create auth store**

```typescript
// mobile/store/authStore.ts
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, setApiAccessToken } from '../services/api';

interface User {
  id: number;
  email: string;
  name?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  loginWithGoogle: () => Promise<void>;
  loginWithApple: (identityToken: string, email?: string | null, name?: string | null) => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: false,
  isAuthenticated: false,

  loginWithGoogle: async () => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInGoogle();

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

  logout: async () => {
    try {
      await authApi.signOut();
    } catch {
      // ignore — sign out locally regardless
    } finally {
      await AsyncStorage.multiRemove(['accessToken', 'user']);
      setApiAccessToken(null);
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
      });
    }
  },

  loadStoredAuth: async () => {
    try {
      const [[, accessToken], [, userStr]] = await AsyncStorage.multiGet([
        'accessToken',
        'user',
      ]);

      if (!accessToken || !userStr) return;

      // Validate JWT structure (3 base64 segments)
      const parts = accessToken.split('.');
      if (parts.length !== 3) {
        await AsyncStorage.multiRemove(['accessToken', 'user']);
        return;
      }

      // Check expiry
      try {
        const payload = JSON.parse(atob(parts[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          await AsyncStorage.multiRemove(['accessToken', 'user']);
          return;
        }
      } catch {
        await AsyncStorage.multiRemove(['accessToken', 'user']);
        return;
      }

      set({
        user: JSON.parse(userStr),
        accessToken,
        isAuthenticated: true,
      });
      setApiAccessToken(accessToken);
    } catch {
      // silent — user will see login screen
    }
  },
}));
```

- [ ] **Step 2: Create settings store**

```typescript
// mobile/store/settingsStore.ts
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { SupportedLanguage } from '../i18n';
import { setApiLanguage } from '../services/api';

const LANGUAGE_KEY = 'app_language';

interface SettingsState {
  language: SupportedLanguage;
  isLoaded: boolean;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  loadSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  language: 'en',
  isLoaded: false,

  setLanguage: async (lang: SupportedLanguage) => {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    setApiLanguage(lang);
    i18n.changeLanguage(lang);
    set({ language: lang });
  },

  loadSettings: async () => {
    try {
      const storedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
      const lang = storedLang as SupportedLanguage;

      if (lang && (lang === 'en' || lang === 'vi')) {
        setApiLanguage(lang);
        i18n.changeLanguage(lang);
        set({ language: lang, isLoaded: true });
      } else {
        setApiLanguage('en');
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },
}));
```

- [ ] **Step 3: Commit**

```bash
git add mobile/store/
git commit -m "feat(mobile): add auth and settings Zustand stores"
```

---

## Task 9: Mobile — Root Layout & Auth Gate

**Files:**
- Create: `mobile/app/_layout.tsx`
- Create: `mobile/app/index.tsx`

- [ ] **Step 1: Create root layout**

```typescript
// mobile/app/_layout.tsx
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { ThemeProvider, useTheme } from '../constants/ThemeContext';
import Constants from 'expo-constants';
import '../i18n';
import { notificationsApi } from '../services/api';
import { configureGoogleSignIn } from '../services/googleSignIn';
import { useFonts } from 'expo-font';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';

configureGoogleSignIn(Constants.expoConfig?.extra?.googleIosClientId as string | undefined);

async function registerForPushNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return;

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const deviceId = Constants.installationId || 'unknown';
    await notificationsApi.registerToken({
      device_id: deviceId,
      expo_push_token: tokenData.data,
      platform: Platform.OS,
    });
  } catch (e) {
    console.warn('Push token registration failed:', e);
  }
}

const queryClient = new QueryClient({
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

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loadStoredAuth } = useAuthStore();
  const { loadSettings } = useSettingsStore();
  const [checking, setChecking] = useState(true);
  const { colors } = useTheme();

  useEffect(() => {
    Promise.all([loadStoredAuth(), loadSettings()]).finally(() =>
      setChecking(false),
    );
  }, []);

  useEffect(() => {
    if (!checking && !isAuthenticated) {
      router.replace('/login');
    }
  }, [checking, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    registerForPushNotifications();
  }, [isAuthenticated]);

  if (checking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

function ThemedStack() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="tarot/reading"
        options={{ headerShown: false, presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
      />
      <Stack.Screen
        name="tarot/result"
        options={{ headerShown: false, presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ThemedStatusBar />
          <AuthGate>
            <ThemedStack />
          </AuthGate>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
```

- [ ] **Step 2: Create index redirect**

```typescript
// mobile/app/index.tsx
import { Redirect } from 'expo-router';
import { useAuthStore } from '../store/authStore';

export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return <Redirect href={isAuthenticated ? '/(tabs)/home' : '/login'} />;
}
```

- [ ] **Step 3: Commit**

```bash
git add mobile/app/_layout.tsx mobile/app/index.tsx
git commit -m "feat(mobile): add root layout with auth gate and index redirect"
```

---

## Task 10: Mobile — Login Screen (Google + Apple)

**Files:**
- Create: `mobile/app/login.tsx`

- [ ] **Step 1: Create login screen**

```typescript
// mobile/app/login.tsx
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../constants/ThemeContext';
import { GOOGLE_SIGNIN_ERROR_CODES } from '../services/googleSignIn';
import { Sparkles } from 'lucide-react-native';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { loginWithGoogle, loginWithApple, isLoading } = useAuthStore();

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err?.code === GOOGLE_SIGNIN_ERROR_CODES.CANCELLED) return;
      if (err?.code === GOOGLE_SIGNIN_ERROR_CODES.UNAVAILABLE) {
        Alert.alert(t('login.errorTitle'), t('login.googleNativeUnavailable'));
        return;
      }
      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleAppleLogin = async () => {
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

  return (
    <View style={[s.container, { backgroundColor: colors.bg }]}>
      <View style={s.header}>
        <Sparkles size={64} color={colors.accent} strokeWidth={1.5} />
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('login.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('login.subtitle')}</Text>
      </View>

      <View style={[s.card, { backgroundColor: isDark ? colors.cardBg : colors.cardBg }]}>
        {/* Google Sign-In */}
        <TouchableOpacity
          style={[s.googleBtn, { borderColor: colors.borderMed }, isLoading && s.disabled]}
          onPress={handleGoogleLogin}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <>
              <Text style={s.googleIcon}>G</Text>
              <Text style={[s.btnText, { color: colors.textPrimary }]}>
                {t('login.continueWithGoogle')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={s.divider}>
          <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[s.dividerText, { color: colors.textMuted }]}>{t('login.orDivider')}</Text>
          <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Apple Sign-In */}
        {Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={
              isDark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={12}
            style={s.appleBtn}
            onPress={handleAppleLogin}
          />
        )}
      </View>
    </View>
  );
}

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
});
```

- [ ] **Step 2: Commit**

```bash
git add mobile/app/login.tsx
git commit -m "feat(mobile): add login screen with Google + Apple Sign-In"
```

---

## Task 11: Mobile — Tab Navigation Layout

**Files:**
- Create: `mobile/app/(tabs)/_layout.tsx`
- Create: `mobile/app/(tabs)/home.tsx`
- Create: `mobile/app/(tabs)/reflect.tsx`
- Create: `mobile/app/(tabs)/tarot.tsx`
- Create: `mobile/app/(tabs)/profile.tsx`

- [ ] **Step 1: Create tab layout**

```typescript
// mobile/app/(tabs)/_layout.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../constants/ThemeContext';
import { Home, Heart, Sparkles, User, type LucideIcon } from 'lucide-react-native';

function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.iconWrap}>
      <Icon
        size={24}
        color={focused ? colors.accent : colors.textMuted}
        strokeWidth={focused ? 2.2 : 1.6}
        fill={focused ? colors.accentLight : 'none'}
      />
      {focused && (
        <View style={[styles.activeDot, { backgroundColor: colors.accent }]} />
      )}
    </View>
  );
}

function EnhancedTabButton({ children, onPress, ...rest }: any) {
  const handlePress = (e: any) => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      Haptics.selectionAsync();
    }
    onPress?.(e);
  };
  return (
    <TouchableOpacity {...rest} onPress={handlePress} activeOpacity={0.7}>
      {children}
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: -2 },
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopWidth: 1,
          borderColor: colors.tabBarBorder,
          height: Platform.OS === 'ios' ? 82 : 72,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          position: 'absolute',
          ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 12 },
            android: { elevation: 8 },
          }),
        },
        tabBarItemStyle: { paddingTop: 4 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Home} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="reflect"
        options={{
          title: t('tabs.reflect'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Heart} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="tarot"
        options={{
          title: t('tabs.tarot'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Sparkles} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={User} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
```

- [ ] **Step 2: Create Home tab screen**

```typescript
// mobile/app/(tabs)/home.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Greeting */}
        <Text style={[s.greeting, { color: colors.textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        {/* Daily Reading Card */}
        <TouchableOpacity
          style={[s.dailyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
          onPress={() => router.push('/(tabs)/tarot')}
          activeOpacity={0.8}
        >
          <View style={s.dailyCardHeader}>
            <Sparkles size={24} color={colors.accent} />
            <Text style={[s.dailyCardTitle, { color: colors.textPrimary }]}>
              {t('home.dailyReading')}
            </Text>
          </View>
          <Text style={[s.dailyCardSubtitle, { color: colors.textMuted }]}>
            {t('home.noReadingYet')}
          </Text>
          <View style={[s.startBtn, { backgroundColor: colors.accent }]}>
            <Text style={s.startBtnText}>{t('home.startReading')}</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  greeting: { fontSize: 15, marginBottom: 20 },
  dailyCard: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    marginBottom: 24,
  },
  dailyCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  dailyCardTitle: { fontSize: 18, fontWeight: '700' },
  dailyCardSubtitle: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
  startBtn: { borderRadius: 12, padding: 14, alignItems: 'center' },
  startBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
```

- [ ] **Step 3: Create Reflect tab placeholder**

```typescript
// mobile/app/(tabs)/reflect.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';

export default function ReflectScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <View style={s.center}>
        <Heart size={48} color={colors.accent} strokeWidth={1.5} />
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('reflect.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('reflect.comingSoon')}</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  subtitle: { fontSize: 15, textAlign: 'center' },
});
```

- [ ] **Step 4: Create Tarot tab screen**

```typescript
// mobile/app/(tabs)/tarot.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Sparkles, Star, Sun } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';

const SPREADS = [
  { key: 'single', icon: Star, route: '/tarot/reading?spread=single' },
  { key: 'threeCard', icon: Sparkles, route: '/tarot/reading?spread=three_card' },
  { key: 'daily', icon: Sun, route: '/tarot/reading?spread=daily' },
] as const;

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('tarot.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('tarot.chooseSread')}</Text>

        {SPREADS.map(({ key, icon: Icon, route }) => (
          <TouchableOpacity
            key={key}
            style={[s.spreadCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
            onPress={() => router.push(route as any)}
            activeOpacity={0.8}
          >
            <Icon size={28} color={colors.accent} strokeWidth={1.5} />
            <View style={s.spreadInfo}>
              <Text style={[s.spreadTitle, { color: colors.textPrimary }]}>
                {t(`tarot.${key}`)}
              </Text>
              <Text style={[s.spreadDesc, { color: colors.textMuted }]}>
                {t(`tarot.${key}Desc`)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 24 },
  spreadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginBottom: 12,
    gap: 16,
  },
  spreadInfo: { flex: 1 },
  spreadTitle: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  spreadDesc: { fontSize: 13 },
});
```

- [ ] **Step 5: Create Profile tab screen**

```typescript
// mobile/app/(tabs)/profile.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { User, Globe, Palette, Bell, MessageSquare, LogOut, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { SupportedLanguage } from '../../i18n';

function SettingsRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={[s.row, { borderColor: colors.border }]} onPress={onPress} activeOpacity={0.7}>
      <Icon size={20} color={colors.accent} />
      <Text style={[s.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      <View style={s.rowRight}>
        {value && <Text style={[s.rowValue, { color: colors.textMuted }]}>{value}</Text>}
        <ChevronRight size={18} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();

  const handleLanguageToggle = () => {
    const next: SupportedLanguage = language === 'en' ? 'vi' : 'en';
    setLanguage(next);
  };

  const handleThemeCycle = () => {
    const modes = ['light', 'dark', 'auto'] as const;
    const idx = modes.indexOf(mode);
    setMode(modes[(idx + 1) % modes.length]);
  };

  const handleSignOut = () => {
    Alert.alert(t('profile.signOut'), t('profile.signOutConfirm'), [
      { text: t('profile.cancel'), style: 'cancel' },
      {
        text: t('profile.signOut'),
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  const themeLabel = t(`profile.theme${mode.charAt(0).toUpperCase() + mode.slice(1)}` as any);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('profile.title')}</Text>

        {/* User info */}
        <View style={[s.userCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={[s.avatar, { backgroundColor: colors.accentLight }]}>
            <User size={24} color={colors.accent} />
          </View>
          <View>
            <Text style={[s.userName, { color: colors.textPrimary }]}>
              {user?.name || user?.email?.split('@')[0]}
            </Text>
            <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
        </View>

        {/* Settings */}
        <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.settings')}</Text>

        <View style={[s.settingsCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <SettingsRow icon={Globe} label={t('profile.language')} value={language.toUpperCase()} onPress={handleLanguageToggle} />
          <SettingsRow icon={Palette} label={t('profile.theme')} value={themeLabel} onPress={handleThemeCycle} />
          <SettingsRow icon={Bell} label={t('profile.notifications')} />
          <SettingsRow icon={MessageSquare} label={t('profile.feedback')} />
        </View>

        {/* Sign out */}
        <TouchableOpacity style={[s.signOutBtn, { borderColor: colors.error }]} onPress={handleSignOut} activeOpacity={0.8}>
          <LogOut size={18} color={colors.error} />
          <Text style={[s.signOutText, { color: colors.error }]}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 14,
    marginBottom: 28,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 16, fontWeight: '600' },
  userEmail: { fontSize: 13, marginTop: 2 },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  settingsCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 28 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
  },
  rowLabel: { flex: 1, fontSize: 15 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowValue: { fontSize: 13 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
});
```

- [ ] **Step 6: Commit**

```bash
git add mobile/app/
git commit -m "feat(mobile): add 4-tab navigation with Home, Reflect, Tarot, Profile screens"
```

---

## Task 12: Mobile — Tarot Reading Flow

**Files:**
- Create: `mobile/app/tarot/reading.tsx`
- Create: `mobile/app/tarot/result.tsx`
- Create: `mobile/components/ScreenHeader.tsx`

- [ ] **Step 1: Create ScreenHeader component**

```typescript
// mobile/components/ScreenHeader.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';

interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
}

export function ScreenHeader({ title, showBack = true }: ScreenHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={s.header}>
      {showBack && (
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
      <Text style={[s.title, { color: colors.textPrimary }]}>{title}</Text>
      <View style={{ width: showBack ? 22 : 0 }} />
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  title: { fontSize: 18, fontWeight: '700' },
});
```

- [ ] **Step 2: Create tarot reading screen**

```typescript
// mobile/app/tarot/reading.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { agentApi } from '../../services/api';
import { useTheme } from '../../constants/ThemeContext';
import { ScreenHeader } from '../../components/ScreenHeader';

export default function ReadingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { spread } = useLocalSearchParams<{ spread: string }>();
  const [question, setQuestion] = useState('');

  const mutation = useMutation({
    mutationFn: () => agentApi.query({ question, spread: spread || 'single' }),
    onSuccess: (data) => {
      router.push({ pathname: '/tarot/result', params: { data: JSON.stringify(data) } });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.detail || err?.message || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('tarot.reading')} />
      <KeyboardAvoidingView
        style={s.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Text style={[s.label, { color: colors.textPrimary }]}>{t('tarot.askQuestion')}</Text>
        <TextInput
          style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
          placeholder={t('tarot.questionPlaceholder')}
          placeholderTextColor={colors.textPlaceholder}
          value={question}
          onChangeText={setQuestion}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        <TouchableOpacity
          style={[s.drawBtn, { backgroundColor: colors.accent }, (!question.trim() || mutation.isPending) && s.disabled]}
          onPress={() => mutation.mutate()}
          disabled={!question.trim() || mutation.isPending}
          activeOpacity={0.8}
        >
          {mutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={s.drawBtnText}>{t('tarot.drawCards')}</Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    fontSize: 15,
    minHeight: 120,
    marginBottom: 24,
  },
  drawBtn: { borderRadius: 12, padding: 16, alignItems: 'center' },
  drawBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.5 },
});
```

- [ ] **Step 3: Create tarot result screen**

```typescript
// mobile/app/tarot/result.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { ScreenHeader } from '../../components/ScreenHeader';

export default function ResultScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: dataStr } = useLocalSearchParams<{ data: string }>();

  let readingData: any = null;
  try {
    readingData = dataStr ? JSON.parse(dataStr) : null;
  } catch {
    readingData = null;
  }

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('tarot.reading')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            {/* Cards */}
            {readingData.cards?.map((card: any, idx: number) => (
              <View key={idx} style={[s.cardBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <Text style={[s.cardName, { color: colors.accent }]}>
                  {card.name} {card.reversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                </Text>
                {card.content && (
                  <Text style={[s.cardContent, { color: colors.textSecondary }]}>{card.content}</Text>
                )}
              </View>
            ))}

            {/* Interpretation */}
            {readingData.reading_text && (
              <View style={[s.interpretation, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={colors.accent} />
                  <Text style={[s.interpTitle, { color: colors.textPrimary }]}>{t('tarot.interpretation')}</Text>
                </View>
                <Text style={[s.interpText, { color: colors.textSecondary }]}>{readingData.reading_text}</Text>
              </View>
            )}
          </>
        ) : (
          <Text style={[s.errorText, { color: colors.textMuted }]}>{t('common.error')}</Text>
        )}

        {/* New Reading Button */}
        <TouchableOpacity
          style={[s.newBtn, { backgroundColor: colors.accent }]}
          onPress={() => router.dismissAll()}
          activeOpacity={0.8}
        >
          <Text style={s.newBtnText}>{t('tarot.newReading')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  cardBox: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardName: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  cardContent: { fontSize: 14, lineHeight: 22 },
  interpretation: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 24,
  },
  interpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  interpTitle: { fontSize: 16, fontWeight: '700' },
  interpText: { fontSize: 14, lineHeight: 22 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
  newBtn: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  newBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
```

- [ ] **Step 4: Commit**

```bash
git add mobile/app/tarot/ mobile/components/
git commit -m "feat(mobile): add tarot reading flow with question input and result display"
```

---

## Task 13: Validate & Test

- [ ] **Step 1: Run i18n parity check**

Run:
```bash
cd mobile && npm run i18n:check
```

Expected: `✅ i18n parity OK — N keys in both EN and VI`

- [ ] **Step 2: Run TypeScript check**

Run:
```bash
cd mobile && npm run type-check
```

Expected: No errors

- [ ] **Step 3: Run linter**

Run:
```bash
cd mobile && npm run lint
```

Expected: No errors (or only warnings)

- [ ] **Step 4: Verify backend still builds**

Run:
```bash
cd /Users/brian/Projects/Startups/tarot-ai && docker compose up -d --build backend
```

Expected: Backend starts successfully with new endpoints.

- [ ] **Step 5: Test backend endpoints**

Run:
```bash
# Check Apple Sign-In endpoint exists
curl -s -o /dev/null -w '%{http_code}' -X POST http://localhost:6868/api/v1/tarot-ai/auth/signin-apple -H 'Content-Type: application/json' -d '{}'

# Check notifications endpoint exists
curl -s -o /dev/null -w '%{http_code}' -X POST http://localhost:6868/api/v1/tarot-ai/notifications/register -H 'Content-Type: application/json' -d '{}'
```

Expected: 4xx error codes (not 404 — confirming endpoints are registered)

- [ ] **Step 6: Start Expo dev server**

Run:
```bash
cd mobile && npx expo start
```

Expected: Expo dev server starts. QR code shown for testing.

- [ ] **Step 7: Final commit**

```bash
git add -A
git commit -m "feat(mobile): Phase 1 MVP — Tarot AI mobile app for iOS"
```
