# Healing Tarot — Mobile App

React Native + Expo mobile app for iOS (Android coming in Phase 2).

## Tech Stack

- **React Native** 0.74.5
- **Expo** 51 + Expo Router (file-based routing)
- **TypeScript** with strict mode
- **State Management**: Zustand (client), TanStack React Query (server)
- **Styling**: Nativewind (TailwindCSS for React Native)
- **i18n**: i18next with EN/VI translations
- **Auth**: Google Sign-In + Apple Sign-In (OAuth)
- **API**: Axios with auth interceptors + typed endpoints

## Project Structure

```
mobile/
├── app/                    # Expo Router screens (file-based routing)
│   ├── _layout.tsx        # Root layout with providers
│   ├── index.tsx          # Entry redirect
│   ├── login.tsx          # Login screen
│   ├── (tabs)/            # Bottom tab navigation
│   │   ├── _layout.tsx    # Tab navigator (Home/Journal/Tarot/Gratitude/Profile)
│   │   ├── home.tsx       # Today dashboard
│   │   ├── journal.tsx    # Journal create/list flow
│   │   ├── tarot.tsx      # Spread selection
│   │   ├── gratitude.tsx  # Gratitude create/list flow
│   │   └── profile.tsx    # Settings + sign out
│   ├── numerology/        # Numerology stack route
│   │   └── index.tsx      # Profile + daily guidance flow
│   ├── articles/          # Healing guides stack route
│   │   ├── index.tsx      # Articles list shell
│   │   └── [id].tsx       # Article detail shell
│   └── tarot/             # Tarot flow (stack navigation)
│       ├── reading.tsx    # Question input
│       └── result.tsx     # AI interpretation
├── components/            # Reusable UI components
│   └── ScreenHeader.tsx   # Back button + title
├── constants/             # Theme tokens + context
│   ├── theme.ts           # Color palette
│   └── ThemeContext.tsx   # Light/dark/auto mode
├── i18n/                  # Internationalization
│   ├── index.ts           # i18next setup
│   └── locales/
│       ├── en.ts          # English translations
│       └── vi.ts          # Vietnamese translations
├── services/              # External integrations
│   ├── api.ts             # Axios instance + all endpoints
│   └── googleSignIn.ts    # Google OAuth native config
├── store/                 # Zustand state management
│   ├── authStore.ts       # JWT auth + user state
│   └── settingsStore.ts   # Language preference
├── scripts/               # Utility scripts
│   └── check-i18n-parity.mjs  # Validate EN/VI key parity
├── app.config.ts          # Expo configuration
├── eas.json               # EAS Build profiles
└── package.json
```

## Setup

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Start Development Server

```bash
npm start
```

This starts the Expo Metro bundler. You can then:
- Scan the QR code with Expo Go (iOS Camera or Android Expo Go app)
- Press `i` to open iOS Simulator
- Press `a` to open Android Emulator

### **⚠️ Important: Expo Go Limitations**

The app uses native modules (Google Sign-In, Apple Authentication) that are **not available in the stock Expo Go app**.

When testing in Expo Go:
- ✅ App loads and displays UI correctly
- ✅ Navigation, theming, and translations work
- ❌ Google Sign-In shows "requires development build" error
- ❌ Apple Sign-In shows "requires development build" error

**To test authentication features**, you need to build a custom development build:

```bash
# Build for iOS (requires Apple Developer account)
eas build --profile development --platform ios

# Install on simulator
eas build:run --profile development --platform ios

# Or scan QR code to install on physical device
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete build instructions.

### 3. Backend Connection

The mobile app connects to the backend API.

In development mode, the app now auto-detects the Expo host and resolves the API base URL to `http://<your-machine-ip>:6868`.
- iOS simulator fallback: `http://localhost:6868`
- Android emulator fallback: `http://10.0.2.2:6868`

In production mode, the app uses `https://healinglinh.life` unless explicitly overridden.

For local development:

1. (Optional) Create `mobile/.env` with an explicit backend URL if auto-detection is not suitable (for example, physical devices on custom networks):
   ```bash
   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.x:6868
   ```
   (Replace `192.168.1.x` with your machine's local IP address)

2. Ensure your local backend is running (from project root):
   ```bash
   docker compose up -d
   docker compose exec backend alembic upgrade head
   ```

3. Restart the Metro bundler:
   ```bash
   npm start
   ```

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

## Development

### File-Based Routing (Expo Router)

Expo Router uses the file system for navigation:

- `app/index.tsx` → `/` (redirects to `/login` when signed out, otherwise `/(tabs)/home`)
- `app/login.tsx` → `/login`
- `app/(tabs)/home.tsx` → `/(tabs)/home` (Home tab)
- `app/(tabs)/journal.tsx` → `/(tabs)/journal` (Journal tab)
- `app/(tabs)/tarot.tsx` → `/(tabs)/tarot` (Tarot tab)
- `app/(tabs)/gratitude.tsx` → `/(tabs)/gratitude` (Gratitude tab)
- `app/(tabs)/profile.tsx` → `/(tabs)/profile` (Profile tab)
- `app/numerology/index.tsx` → `/numerology`
- `app/articles/index.tsx` → `/articles`
- `app/articles/[id].tsx` → `/articles/:id`
- `app/tarot/reading.tsx` → `/tarot/reading`

The visible bottom tab bar contains five tabs: Home, Journal, Tarot, Gratitude, and Profile. Unauthenticated users are redirected to `/login` by the root auth gate, and the root index route redirects authenticated users to `/(tabs)/home`.

**Navigation:**
```typescript
import { router } from 'expo-router';

// Push new screen
router.push('/tarot/reading');

// Replace current screen
router.replace('/login');

// Go back
router.back();

// Dismiss all modals
router.dismissAll();
```

### State Management

**Zustand (client state):**
```typescript
import { useAuthStore } from '@/store/authStore';

function MyComponent() {
  const { user, logout } = useAuthStore();
  // ...
}
```

**TanStack Query (server state):**
```typescript
import { useQuery, useMutation } from '@tanstack/react-query';
import { readingsApi } from '@/services/api';

function MyComponent() {
  const { data, isLoading } = useQuery({
    queryKey: ['readings'],
    queryFn: readingsApi.getReadings,
  });

  const mutation = useMutation({
    mutationFn: readingsApi.createReading,
    onSuccess: () => queryClient.invalidateQueries(['readings']),
  });
}
```

### Styling with Nativewind

Nativewind v4 uses Tailwind-style class names:

```typescript
import { View, Text } from 'react-native';

function Card() {
  return (
    <View className="bg-white dark:bg-gray-800 p-4 rounded-xl">
      <Text className="text-lg font-bold text-gray-900 dark:text-white">
        Hello
      </Text>
    </View>
  );
}
```

**Theme-aware styling (recommended for this project):**
```typescript
import { useTheme } from '@/constants/ThemeContext';

function Card() {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.cardBg, padding: 16 }}>
      <Text style={{ color: colors.textPrimary }}>Hello</Text>
    </View>
  );
}
```

### i18n (Internationalization)

Add translations to `i18n/locales/en.ts` and `i18n/locales/vi.ts`:

```typescript
// en.ts
export default {
  home: {
    greeting: 'Good {{timeOfDay}}',
  },
};

// vi.ts
export default {
  home: {
    greeting: 'Chào {{timeOfDay}}',
  },
};
```

**Usage:**
```typescript
import { useTranslation } from 'react-i18next';

function Greeting() {
  const { t } = useTranslation();
  return <Text>{t('home.greeting', { timeOfDay: 'morning' })}</Text>;
}
```

**Validate parity:**
```bash
node scripts/check-i18n-parity.mjs
```

## Testing

### Type Checking

```bash
npx tsc --noEmit
```

### Linting

```bash
npm run lint
```

### i18n Parity Check

```bash
npm run i18n:check
```

## Building

### Development Build

```bash
# iOS simulator
eas build --profile development --platform ios

# Install on simulator
eas build:run --profile development --platform ios
```

### Preview Build (Internal Distribution)

```bash
eas build --profile preview --platform ios
```

### Production Build

```bash
eas build --profile production --platform ios
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment guide.

## Available Scripts

- `npm start` — Start Expo dev server
- `npm run ios` — Start iOS simulator
- `npm run lint` — Run ESLint
- `npm run type-check` — Run TypeScript type checking
- `npm run i18n:check` — Validate EN/VI translation parity

## API Integration

All backend endpoints are typed in `services/api.ts`:

```typescript
import { authApi, readingsApi, agentApi } from '@/services/api';

// Auth
await authApi.signinGoogle({ idToken });
await authApi.signinApple({ identityToken });

// Tarot readings
await agentApi.query({ question, spread: 'single' });
const readings = await readingsApi.getReadings();

// Push notifications
await notificationsApi.register({ expo_push_token, device_id });
```

The Axios instance automatically:
- Adds `Authorization: Bearer <token>` header
- Adds `Accept-Language` header based on user preference
- Refreshes token if expired
- Redirects to `/login` on 401 errors

## Troubleshooting

### "Metro bundler error"

Clear cache and restart:
```bash
npx expo start --clear
```

### "Module not found"

Re-install dependencies:
```bash
rm -rf node_modules package-lock.json
npm install
```

### "TypeScript errors in node_modules"

Skip lib check (already configured in `tsconfig.json`):
```json
{
  "compilerOptions": {
    "skipLibCheck": true
  }
}
```

### "Cannot connect to backend"

Ensure backend is running from repository root:
```bash
docker compose up -d
docker compose exec backend alembic upgrade head
```

Check API URL in `mobile/.env` — use your machine's local IP for physical device testing:
```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.100:6868
```

## Next Features (Planned)

- [ ] Android support
- [ ] Saved readings
- [ ] Reading history with filters
- [ ] Share readings
- [ ] Push notification reminders
- [ ] Offline mode with sync

## Contributing

1. Check i18n parity: `npm run i18n:check`
2. Run type check: `npx tsc --noEmit`
3. Test on iOS simulator
4. Commit with conventional commits: `feat(mobile): add feature`

## Support

- **Backend API**: See [../backend/README.md](../backend/README.md)
- **Deployment**: See [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Issues**: engineering@healingtarot.app
