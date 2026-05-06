# iOS App Store Deployment via Xcode — Implementation Plan

**App:** Healing Tarot (`com.healinglinh.tarot`)
**SDK:** Expo 51 / React Native 0.74.5
**Approach:** Native — `expo prebuild` → Xcode archive → App Store Connect
**Date:** 2026-05-03

---

## Tổng quan chiến lược

Project đang dùng **Expo managed workflow** (không có thư mục `ios/`). Để deploy qua Xcode, ta dùng **`expo prebuild`** để sinh ra native iOS project, sau đó dùng Xcode để sign, archive và upload lên App Store Connect.

Luồng tổng thể:
```
expo prebuild → pod install → Xcode signing → Archive → Distribute (App Store Connect) → TestFlight → App Store
```

---

## Cấu trúc file sẽ thay đổi / tạo mới

| File/Folder | Hành động | Trách nhiệm |
|---|---|---|
| `mobile/ios/` | Tạo mới (prebuild) | Native Xcode project |
| `mobile/ios/HealingTarot.xcworkspace` | Tạo mới | Workspace dùng trong Xcode |
| `mobile/ios/Podfile` | Tạo mới | CocoaPods dependencies |
| `mobile/app.config.ts` | Sửa | Version, build number |
| `mobile/eas.json` | Sửa | Apple credentials (nếu dùng EAS submit) |
| `mobile/.env.production` | Tạo mới | Biến môi trường production |
| `mobile/assets/icon.png` | Kiểm tra | 1024×1024 PNG, không bo góc |
| `mobile/assets/splash.png` | Kiểm tra | Splash screen |

---

## Phase 1 — Prerequisites (Làm ngoài terminal)

### Task 1.1 — Chuẩn bị Apple Developer Account

- [ ] Đăng nhập [developer.apple.com](https://developer.apple.com)
- [ ] Kiểm tra Team ID: **Account → Membership → Team ID** (chuỗi 10 ký tự)
- [ ] Tạo **App ID** nếu chưa có:
  - Identifiers → (+) → App IDs → App
  - Bundle ID: `com.healinglinh.tarot`
  - Capabilities cần bật: **Sign In with Apple**, **Push Notifications**
- [ ] Tạo **Distribution Certificate** nếu chưa có:
  - Certificates → (+) → Apple Distribution
  - Download `.cer` → double-click để import vào Keychain
- [ ] Tạo **App Store Provisioning Profile**:
  - Profiles → (+) → App Store Connect → chọn App ID `com.healinglinh.tarot`
  - Chọn Distribution Certificate vừa tạo
  - Download `.mobileprovision`

### Task 1.2 — Tạo App trên App Store Connect

- [ ] Truy cập [appstoreconnect.apple.com](https://appstoreconnect.apple.com)
- [ ] My Apps → (+) → New App
  - Platform: iOS
  - Name: `Healing Tarot`
  - Bundle ID: `com.healinglinh.tarot`
  - SKU: `healingtarot-ios-001` (tùy chọn)
- [ ] Ghi lại **ASC App ID** (numeric, ví dụ `1234567890`) — thấy ở App Information

### Task 1.3 — Chuẩn bị Google OAuth Credentials

- [ ] Truy cập [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
- [ ] Tạo **iOS OAuth 2.0 Client ID**:
  - Application type: iOS
  - Bundle ID: `com.healinglinh.tarot`
  - Copy Client ID (dạng `XXXXX.apps.googleusercontent.com`)
- [ ] Tạo **Web OAuth 2.0 Client ID** (nếu backend cần verify):
  - Application type: Web application

### Task 1.4 — Chuẩn bị APNs Key (Push Notifications)

- [ ] developer.apple.com → Certificates, IDs & Profiles → Keys → (+)
- [ ] Đặt tên, bật **Apple Push Notifications service (APNs)**
- [ ] Download file `.p8` (chỉ download được 1 lần!)
- [ ] Ghi lại **Key ID** và **Team ID**

---

## Phase 2 — Environment Setup

### Task 2.1 — Tạo file `.env.production`

```bash
# mobile/.env.production  (KHÔNG commit file này)
EXPO_PUBLIC_API_BASE_URL=https://api.healingtarot.app
GOOGLE_IOS_CLIENT_ID=<iOS-client-id>.apps.googleusercontent.com
EXPO_EAS_PROJECT_ID=<eas-project-id-nếu-dùng>
```

**Lưu ý:** Đổi `EXPO_PUBLIC_BYPASS_AUTH=true` trong `.env` thành `false` (hoặc xoá dòng) trước khi build production.

### Task 2.2 — Cập nhật `app.config.ts`

Đảm bảo các trường sau đúng:
```typescript
version: '1.0.0',
ios: {
  bundleIdentifier: 'com.healinglinh.tarot',
  buildNumber: '1',         // thêm nếu chưa có
  supportsTablet: true,
  usesAppleSignIn: true,
},
```

Kiểm tra `extra.googleIosClientId` đọc từ env:
```typescript
googleIosClientId: process.env.GOOGLE_IOS_CLIENT_ID?.trim() || '',
```

### Task 2.3 — Cập nhật `.gitignore`

Đảm bảo `ios/` đã có trong `.gitignore` (đã có). Thêm:
```
.env.production
.env.local
```

---

## Phase 3 — Generate Native iOS Project

### Task 3.1 — Chạy expo prebuild

```bash
cd mobile

# Load production env vars
export $(cat .env.production | xargs)

# Generate native project
npx expo prebuild --platform ios --clean
```

Flag `--clean` sẽ xoá `ios/` cũ nếu có và tạo lại từ đầu.

**Kết quả mong đợi:**
- Thư mục `mobile/ios/` xuất hiện
- Chứa `HealingTarot.xcworkspace` và `Podfile`

### Task 3.2 — Cài CocoaPods

```bash
cd mobile/ios
pod install
```

**Nếu lỗi `pod` chưa cài:**
```bash
sudo gem install cocoapods
# hoặc
brew install cocoapods
```

**Nếu lỗi version conflict:**
```bash
pod repo update
pod install
```

**Kết quả mong đợi:** `Pod installation complete!`

---

## Phase 4 — Xcode Configuration

### Task 4.1 — Mở Xcode Workspace

```bash
open mobile/ios/HealingTarot.xcworkspace
```

> **QUAN TRỌNG:** Luôn mở file `.xcworkspace`, KHÔNG mở `.xcodeproj`

### Task 4.2 — Cấu hình Code Signing

1. Chọn target `HealingTarot` (không phải `HealingTarot-Pods`)
2. Tab **Signing & Capabilities**
3. Chọn team: Team = tên Apple Developer team của bạn
4. Bundle Identifier: `com.healinglinh.tarot`
5. **Signing Certificate**: `Apple Distribution`
6. **Provisioning Profile**: chọn profile đã tạo ở Task 1.1, hoặc bật **Automatically manage signing** (dễ hơn nếu là lần đầu)

> **Tip:** Nếu dùng "Automatically manage signing", Xcode sẽ tự tạo và download profile. Cần đăng nhập Apple ID trong Xcode → Settings → Accounts.

### Task 4.3 — Kiểm tra Capabilities

Trong tab **Signing & Capabilities**, đảm bảo:
- ✅ **Sign In with Apple** (thêm bằng `+` nếu thiếu)
- ✅ **Push Notifications** (thêm nếu thiếu)

### Task 4.4 — Kiểm tra Build Settings

1. Build Settings → Search `SWIFT_VERSION` → đặt `5.0`
2. Build Settings → Search `IPHONEOS_DEPLOYMENT_TARGET` → tối thiểu `13.4`

### Task 4.5 — Kiểm tra App Icons

1. Navigator → `HealingTarot → Assets.xcassets → AppIcon`
2. Đảm bảo ô **App Store (1024×1024)** có icon
3. Icon cần: PNG, không bo góc, không transparency

Nếu thiếu, chạy:
```bash
cd mobile
npx expo prebuild --platform ios
```
(prebuild tự điền icon từ `assets/icon.png`)

---

## Phase 5 — Production Build & Archive

### Task 5.1 — Chọn destination là "Any iOS Device"

Trên thanh toolbar của Xcode:
- Chọn Scheme: `HealingTarot` (Release)
- Chọn destination: **Any iOS Device (arm64)**

> Không chọn Simulator — không thể archive từ simulator

### Task 5.2 — Archive

Menu: **Product → Archive**

Build sẽ chạy khoảng 5-15 phút. Kết quả xuất hiện trong **Organizer** window.

**Nếu lỗi build:**
- `Module not found`: Chạy lại `pod install`
- `Signing error`: Kiểm tra lại Team và Certificate ở Task 4.2
- `CocoaPods version mismatch`: Xem Task 3.2

### Task 5.3 — Phân phối qua Xcode Organizer

1. Xcode menu → **Window → Organizer**
2. Chọn archive vừa tạo
3. Click **Distribute App**
4. Chọn **App Store Connect**
5. Chọn **Upload**
6. Để mặc định các options (Strip Swift symbols, Include bitcode nếu có)
7. Click **Next** → **Upload**

Upload xong (~2-5 phút), build sẽ xuất hiện trên App Store Connect sau 15-30 phút.

---

## Phase 6 — App Store Connect Setup

### Task 6.1 — Điền thông tin App

Truy cập appstoreconnect.apple.com → Healing Tarot:

**App Information:**
- Category: `Entertainment` hoặc `Lifestyle`
- Content Rights: No third-party content
- Age Rating: 4+ (chạy wizard)

**Pricing and Availability:**
- Free / Paid (tùy chiến lược)
- Availability: All territories

### Task 6.2 — Chuẩn bị Screenshots

Cần cung cấp screenshots cho:
| Device | Kích thước |
|---|---|
| iPhone 6.9" (15 Pro Max) | 1320 × 2868 px |
| iPhone 6.5" (11 Pro Max / XS Max) | 1242 × 2688 px |
| iPad Pro 12.9" (nếu hỗ trợ tablet) | 2048 × 2732 px |

Cách chụp từ Simulator trong Xcode: **File → New Simulator Screenshot**

### Task 6.3 — Điền Version Information

- What's New: Mô tả tính năng
- Description: Mô tả app (~4000 ký tự)
- Keywords: `tarot, healing, divination, spiritual, astrology, daily reading`
- Support URL: URL website của bạn
- Privacy Policy URL: (bắt buộc cho apps có authentication)

### Task 6.4 — Chọn Build

Trong **iOS App** → Build section → Click **(+)** → Chọn build vừa upload

### Task 6.5 — Submit for Review

Sau khi điền đầy đủ:
- Click **Add for Review**
- **Submit to App Review**

Thời gian review: thường **1-3 ngày** lần đầu.

---

## Phase 7 — TestFlight (Tùy chọn, khuyên dùng trước khi submit)

### Task 7.1 — Internal Testing

Sau khi build upload xong (~30 phút):
1. App Store Connect → TestFlight tab
2. Build mới xuất hiện với trạng thái "Processing"
3. Sau khi xử lý xong → **Enable** để test nội bộ
4. Thêm Internal Testers (tối đa 100 người, cần Apple ID)

### Task 7.2 — External Testing

1. TestFlight → External Testing → Create Group
2. Thêm email testers hoặc tạo Public Link
3. Submit for Beta Review (thường ~24h, nhẹ hơn App Review)

---

## Checklist trước khi Submit

### Code
- [ ] `EXPO_PUBLIC_BYPASS_AUTH` = `false` hoặc xoá
- [ ] `EXPO_PUBLIC_API_BASE_URL` = URL production thực
- [ ] `version` trong `app.config.ts` đúng
- [ ] Google Sign-In Client ID thực (không phải placeholder)
- [ ] Không còn `console.log` nhạy cảm

### Xcode
- [ ] Scheme = Release (không phải Debug)
- [ ] Target = Any iOS Device (không phải simulator)
- [ ] Code signing không có warning/error
- [ ] Bundle ID = `com.healinglinh.tarot`

### Assets
- [ ] App icon 1024×1024 PNG không transparency
- [ ] Splash screen hiển thị đúng
- [ ] Screenshots đủ các size

### App Store Connect
- [ ] App description điền đầy đủ
- [ ] Keywords (tối đa 100 ký tự)
- [ ] Privacy Policy URL có (bắt buộc vì app có login)
- [ ] Screenshots upload đủ
- [ ] Build được chọn

---

## Troubleshooting thường gặp

### `expo prebuild` lỗi về native modules

```bash
# Clear cache và retry
npx expo prebuild --platform ios --clean
cd ios && pod install --repo-update
```

### Xcode lỗi "No profiles for 'com.healinglinh.tarot' were found"

- Vào Xcode → Settings → Accounts → Add Apple ID
- Hoặc download profile thủ công từ developer.apple.com

### Pod install lỗi `CocoaPods could not find compatible versions`

```bash
cd ios
pod repo update
pod install
```

### Upload lỗi "Missing compliance"

Trong `app.config.ts`, thêm:
```typescript
ios: {
  infoPlist: {
    ITSAppUsesNonExemptEncryption: false,
  }
}
```
Rồi chạy lại prebuild.

### Google Sign-In không hoạt động trên production build

- Kiểm tra `GOOGLE_IOS_CLIENT_ID` đúng
- Kiểm tra URL scheme trong Xcode: Target → Info → URL Types phải có scheme dạng `com.googleusercontent.apps.XXXXX`
- `expo prebuild` tự thêm URL scheme từ `app.config.ts` nếu config đúng

---

## Lệnh tham khảo nhanh

```bash
# Generate native project
cd mobile && npx expo prebuild --platform ios --clean

# Install pods
cd ios && pod install && cd ..

# Kiểm tra TypeScript
npx tsc --noEmit

# Kiểm tra linting
npx eslint . --ext .ts,.tsx

# Mở Xcode
open ios/HealingTarot.xcworkspace
```

---

## Notes về EAS Build (alternative)

Nếu muốn cloud build thay vì local Xcode build:
```bash
# Cập nhật eas.json với Apple credentials thực
eas build --profile production --platform ios

# Submit tự động
eas submit --platform ios --latest
```

Ưu điểm EAS: không cần Mac, không cần Xcode cài local.
Nhược điểm EAS: tốn credit/thời gian queue, ít control hơn.
