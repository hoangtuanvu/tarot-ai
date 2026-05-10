# Healing Tarot — Mobile App Deployment Guide

This guide covers building and deploying the iOS mobile app to TestFlight and the App Store.

## Prerequisites

1. **Apple Developer Account** ($99/year)
   - Enrolled in Apple Developer Program
   - Apple ID with admin access
   - Team ID available

2. **Expo Account** (free)
   - Sign up at https://expo.dev
   - Install EAS CLI: `npm install -g eas-cli`
   - Login: `eas login`

3. **Development Environment**
   - Node.js 18+
   - Xcode (for iOS builds, or use EAS cloud build)
   - All dependencies installed: `npm install`

## Configuration

### 1. Update `eas.json`

Update the following placeholders in `eas.json`:

```json
{
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-apple-id@example.com",
        "ascAppId": "1234567890",  // App Store Connect App ID
        "appleTeamId": "ABCD123456"  // 10-character Team ID
      }
    }
  }
}
```

**Finding your credentials:**
- **Apple ID**: Your developer account email
- **ASC App ID**: App Store Connect → Your App → App Information → Apple ID (numeric)
- **Team ID**: developer.apple.com → Account → Membership → Team ID

### 2. Configure Environment Variables

Create `.env.production` (never commit this file):

```bash
# Backend API
EXPO_PUBLIC_API_URL=https://api.healingtarot.app

# Google Sign-In (iOS)
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com

# Optional: Analytics, monitoring
EXPO_PUBLIC_SENTRY_DSN=your-sentry-dsn
```

**Google OAuth Setup:**
1. Go to Google Cloud Console → APIs & Services → Credentials
2. Create iOS OAuth 2.0 Client ID with bundle ID: `com.healinglinh.tarot`
3. Create Web OAuth 2.0 Client ID for backend verification
4. Add both client IDs to `.env.production`

### 3. Apple Sign-In Setup

1. **App ID Configuration**
   - Go to developer.apple.com → Certificates, IDs & Profiles → Identifiers
   - Select your App ID (`com.healinglinh.tarot`)
   - Enable "Sign In with Apple" capability
   - Save changes

2. **App Store Connect**
   - Create new app with bundle ID: `com.healinglinh.tarot`
   - Fill in app metadata (name, description, screenshots, etc.)

### 4. Push Notification Setup

1. **APNs Key**
   - developer.apple.com → Certificates, IDs & Profiles → Keys
   - Create new key with "Apple Push Notifications service (APNs)" enabled
   - Download `.p8` file (only shown once!)
   - Note the Key ID and Team ID

2. **Expo Push Notification Credentials**
   ```bash
   eas credentials
   # Select iOS → Production → Push Notifications
   # Upload the .p8 file and enter Key ID + Team ID
   ```

## Build Process

### Development Build (Internal Testing)

**⚠️ Important**: The app requires a custom development build to test authentication features. The stock Expo Go app does not include the native modules (Google Sign-In, Apple Authentication) used by this app.

**Building a Development Client:**

```bash
# iOS Development Build
eas build --profile development --platform ios

# Install on simulator
eas build:run --profile development --platform ios

# Or scan QR code from build output to install on physical device
```

**Benefits of Development Build:**
- ✅ Full native module support (Google/Apple Sign-In)
- ✅ Fast Refresh / Hot Reloading
- ✅ Test on real device or simulator
- ✅ Connect to local backend for debugging

**Testing Without Development Build:**
- The app will load in Expo Go
- UI, navigation, and theming work correctly
- Authentication buttons show informative error messages
- Use development build for full feature testing

### Production Build (TestFlight Beta)
# Build for iOS simulator
eas build --profile development --platform ios

# Build for physical device (internal distribution)
eas build --profile preview --platform ios
```

Install development builds:
```bash
# Simulator
eas build:run --profile development --platform ios

# Physical device (share URL from build output)
# Scan QR code or open link on device
```

### Production Build (App Store)

```bash
# Build for production
eas build --profile production --platform ios

# This will:
# 1. Bundle your app with optimizations
# 2. Sign with your Apple Distribution certificate
# 3. Upload to Expo servers
# 4. Provide download URL for .ipa file
```

### Automatic Submission to TestFlight

```bash
# Build and auto-submit to TestFlight
eas build --profile production --platform ios --auto-submit

# Or submit an existing build
eas submit --platform ios --latest
```

**Note:** First submission may require manual review. Subsequent updates are usually auto-processed within 15-30 minutes.

## Version Management

Update version in `app.config.ts`:

```typescript
export default {
  version: "1.0.1",  // User-facing version
  ios: {
    buildNumber: "2",  // Auto-incremented by EAS if autoIncrement: true
  },
}
```

**Version Strategy:**
- **Major (1.x.x)**: Breaking changes, major features
- **Minor (x.1.x)**: New features, backwards compatible
- **Patch (x.x.1)**: Bug fixes, minor updates
- **Build Number**: Auto-incremented by EAS on each production build

## Release Checklist

### Pre-Release Testing

- [ ] Run type check: `npx tsc --noEmit`
- [ ] Test on iOS simulator
- [ ] Test on physical device (TestFlight build)
- [ ] Verify Google Sign-In works
- [ ] Verify Apple Sign-In works
- [ ] Test tarot reading flow end-to-end
- [ ] Test push notifications
- [ ] Test offline behavior
- [ ] Verify language switch (EN ↔ VI)
- [ ] Test theme switching (light/dark/auto)

### App Store Submission

1. **Build & Submit to TestFlight**
   ```bash
   eas build --profile production --platform ios --auto-submit
   ```

2. **Internal Testing** (TestFlight)
   - Add internal testers in App Store Connect
   - Share TestFlight link
   - Collect feedback

3. **External Testing** (Optional)
   - Submit for Beta App Review
   - Add external testers (up to 10,000)
   - Requires app description and test notes

4. **App Store Submission**
   - App Store Connect → Your App → Version → Prepare for Submission
   - Fill in required metadata:
     - App description (EN + VI)
     - Screenshots (required: 6.7", 6.5", and 5.5" displays)
     - Keywords
     - Support URL
     - Marketing URL (optional)
     - Privacy policy URL
   - Submit for review

### Post-Submission

- **Review Time**: Typically 24-48 hours
- **Status**: Track in App Store Connect → App Review
- **Rejections**: Address feedback and resubmit
- **Approval**: App goes live automatically (or on schedule)

## Continuous Deployment

### Expo Updates (OTA)

For JavaScript-only changes (no native code), use OTA updates:

```bash
# Publish update to production channel
eas update --branch production --message "Fix: improved tarot card loading"
```

**OTA Update Limitations:**
- ✅ JS code changes
- ✅ Assets (images, fonts)
- ✅ Translations
- ❌ Native code changes
- ❌ Dependencies with native modules
- ❌ Expo SDK version changes

**When to use full rebuild:**
- Changing Expo SDK version
- Adding/updating native dependencies
- Modifying `app.config.ts` plugins
- Changing bundle ID or permissions

### GitHub Actions (Optional)

Create `.github/workflows/eas-build.yml`:

```yaml
name: EAS Build
on:
  push:
    branches: [main]
    paths:
      - 'mobile/**'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'npm'
          cache-dependency-path: mobile/package-lock.json
      
      - name: Install dependencies
        run: cd mobile && npm ci
      
      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      
      - name: Build iOS
        run: cd mobile && eas build --platform ios --profile production --non-interactive --auto-submit
```

Add `EXPO_TOKEN` to GitHub Secrets:
```bash
# Generate token
eas whoami
eas credentials --platform ios --profile production | grep token

# Add to GitHub: Settings → Secrets → Actions → New repository secret
```

## Monitoring & Analytics

### Error Tracking (Sentry)

1. Install Sentry:
   ```bash
   npm install @sentry/react-native
   ```

2. Configure in `app/_layout.tsx`:
   ```typescript
   import * as Sentry from '@sentry/react-native';
   
   if (!__DEV__) {
     Sentry.init({
       dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
       environment: 'production',
     });
   }
   ```

3. Add to `app.config.ts`:
   ```typescript
   {
     plugins: [
       '@sentry/react-native/expo',
     ],
     hooks: {
       postPublish: [
         {
           file: '@sentry/react-native/expo',
           config: {
             organization: 'your-org',
             project: 'healing-tarot-mobile',
             authToken: process.env.SENTRY_AUTH_TOKEN,
           },
         },
       ],
     },
   }
   ```

### Push Notification Analytics

Track notification delivery in `app/_layout.tsx`:

```typescript
import * as Notifications from 'expo-notifications';

useEffect(() => {
  const subscription = Notifications.addNotificationResponseReceivedListener(response => {
    // Track notification interaction
    console.log('Notification tapped:', response.notification.request.content);
  });

  return () => subscription.remove();
}, []);
```

## Troubleshooting

### Build Failures

**"Provisioning profile doesn't match bundle ID"**
- Run `eas credentials` and regenerate certificates
- Ensure bundle ID in `app.config.ts` matches Apple Developer

**"No valid code signing identity"**
- Check Apple Developer membership is active
- Regenerate certificates: `eas credentials --platform ios`

**"Build timeout"**
- Reduce package size
- Use `--clear-cache` flag
- Contact Expo support for plan upgrade

### Submission Issues

**"Missing required icon sizes"**
- Ensure `icon` in `app.config.ts` is 1024x1024 PNG
- Check `adaptive-icon` for Android

**"Missing privacy policy"**
- App uses Sign In with Apple → requires privacy policy URL
- Add to App Store Connect metadata

**"Invalid bundle structure"**
- Clean build: `rm -rf node_modules && npm install`
- Clear Expo cache: `npx expo start -c`

### Runtime Issues

**"App crashes on launch"**
- Check Sentry error logs
- Test with development build to see console logs
- Verify environment variables are set

**"Push notifications not received"**
- Check APNs certificate in `eas credentials`
- Verify device has notifications enabled
- Test with Expo push notification tool: `expo push:android:upload`

## Support

- **Expo Docs**: https://docs.expo.dev
- **EAS Build**: https://docs.expo.dev/build/introduction/
- **App Store Review**: https://developer.apple.com/app-store/review/
- **Team Contact**: engineering@healingtarot.app
