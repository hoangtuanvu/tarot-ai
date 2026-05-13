# Healing Tarot — Mobile Deployment Guide

Hướng dẫn đầy đủ để build, test và đưa app **Healing Tarot** lên App Store (iOS).  
Cập nhật: May 2026 — phản ánh cấu hình thực tế của repo.

---

## Thông tin cố định của dự án

| Thông tin | Giá trị |
|---|---|
| App name | Healing Tarot |
| Bundle ID (iOS & Android) | `com.healinglinh.tarot` |
| API backend (production) | `https://healinglinh.life:8443` |
| Privacy Policy URL | `https://healinglinh.life/privacy` |
| Apple ID developer | `briannrin@icloud.com` |
| Apple Team ID | `8U8QGH4S2W` |
| App Store Connect App ID | `6766048466` |
| Google iOS Client ID | `422586422691-h2mqm0mhfdkqejcuq27d2hkel2o7djm8.apps.googleusercontent.com` |
| Expo slug | `tarot-ai` |

---

## ⚡ Quick Path — Build trực tiếp bằng Xcode (iPhone → TestFlight)

> **EN:** Use this path when you want to build & test on your own iPhone first via Xcode (no EAS cloud build), then ship to TestFlight. Faster iteration; you keep full control of signing.
> **VI:** Dùng luồng này nếu bạn muốn cắm iPhone build trực tiếp bằng Xcode trước (không build cloud qua EAS), sau đó mới upload TestFlight. Lặp nhanh hơn và bạn kiểm soát hoàn toàn certificate / provisioning.

### Q1. One-time prerequisites / Chuẩn bị 1 lần

- **EN:**
  - macOS with Xcode 16+ installed (`xcodebuild -version`).
  - CocoaPods (`pod --version`, install via `brew install cocoapods` if missing).
  - Apple Developer account active (Team ID `8U8QGH4S2W`), signed in via **Xcode → Settings → Accounts**.
  - App record created in App Store Connect (App ID `6766048466`, bundle `com.healinglinh.tarot`).
  - iPhone running iOS that matches Xcode's deployment target. Cable-connected, **Developer Mode ON** (Settings → Privacy & Security → Developer Mode), trusted on this Mac.
- **VI:**
  - macOS có Xcode 16+ (`xcodebuild -version`).
  - CocoaPods (`pod --version`, nếu thiếu: `brew install cocoapods`).
  - Tài khoản Apple Developer còn hạn (Team ID `8U8QGH4S2W`), đã đăng nhập trong **Xcode → Settings → Accounts**.
  - Đã tạo app record trên App Store Connect (App ID `6766048466`, bundle `com.healinglinh.tarot`).
  - iPhone đã cắm cáp, đã bật **Developer Mode** (Settings → Privacy & Security → Developer Mode), đã trust máy Mac này.

### Q2. Generate native iOS project / Sinh project iOS gốc

> 🚨 **Critical — DEV vs PROD env / Quan trọng — phân biệt môi trường:** `mobile/.env` holds **dev** values (LAN IP, `BYPASS_AUTH=true`). For a TestFlight / App Store build, you MUST use production env, otherwise the app will call `http://<your-LAN-IP>:6868` and login will time out with `-1001 The request timed out`. / `mobile/.env` chứa giá trị **dev** (IP LAN, `BYPASS_AUTH=true`). Khi build TestFlight/App Store, **bắt buộc** phải dùng env production, nếu không app sẽ gọi `http://<IP-LAN>:6868` và đăng nhập sẽ timeout.

**Dev build (run on simulator / iPhone for local API):**
```bash
cd mobile
npm install --legacy-peer-deps
npm run prebuild:ios          # uses .env (dev)
```

**Production build (TestFlight / App Store):**
```bash
cd mobile
npm install --legacy-peer-deps
npm run prebuild:ios:prod     # backs up .env → .env.dev.bak, swaps in .env.production,
                              # runs prebuild with APP_ENV=production, flips scheme to Release
# … then open Xcode and Archive (Q8)
npm run env:restore           # AFTER upload completes, restore your dev .env
```

- **EN:** `prebuild:ios:prod` physically replaces `.env` with `.env.production` so Metro inlines prod values (API URL, GA4 keys, BYPASS_AUTH=false) when xcodebuild bundles the JS. Keep `.env` swapped until after Archive + Upload. Then run `npm run env:restore`.
- **VI:** `prebuild:ios:prod` ghi đè `.env` bằng `.env.production` để Metro inline giá trị prod (API URL, GA4 keys, BYPASS_AUTH=false) khi xcodebuild bundle JS. Giữ nguyên `.env` đã swap cho đến khi Archive + Upload xong, rồi chạy `npm run env:restore`.

> ⚠️ **Never edit `mobile/ios/` by hand / Đừng sửa tay `mobile/ios/`.** Any manual change is wiped by the next prebuild. Configure everything in `mobile/app.config.ts` and `mobile/plugins/` instead.

### Q3. Open in Xcode / Mở Xcode

```bash
open mobile/ios/HealingTarot.xcworkspace
```

Always open the `.xcworkspace`, **never** the `.xcodeproj` (CocoaPods requires the workspace). / Luôn mở file `.xcworkspace`, **đừng** mở `.xcodeproj`.

### Q4. Configure signing in Xcode / Cấu hình signing

In Xcode left sidebar → click the **HealingTarot** project (top-level, blue icon) → select the **HealingTarot** target → **Signing & Capabilities** tab:

1. **Team:** select your Apple Developer team (Team ID `8U8QGH4S2W`).
2. **Bundle Identifier:** confirm `com.healinglinh.tarot` (read-only, set by Expo).
3. **Automatically manage signing:** keep checked for first device build. Xcode will create a development provisioning profile automatically. / Để Xcode tự tạo provisioning profile lần build device đầu tiên.
4. Repeat the same Team selection on the **HealingTarotTests** target if present. / Lặp lại bước chọn Team cho target test (nếu có).

If Xcode shows a red error "No profiles found" / Nếu Xcode báo "No profiles found":
- Click **Try Again** after a few seconds, or
- Apple Developer → Certificates, IDs & Profiles → Identifiers → ensure `com.healinglinh.tarot` exists with capabilities: Sign In with Apple, Push Notifications, Associated Domains.

### Q5. Run on connected iPhone / Chạy trên iPhone cắm cáp

1. Plug iPhone via cable. / Cắm iPhone qua cáp.
2. Xcode top bar → device dropdown → select your iPhone (not a simulator). / Chọn iPhone của bạn ở dropdown thiết bị (không phải simulator).
3. **Product → Scheme → HealingTarot** (verify scheme).
4. **Product → Destination → [your iPhone name]**.
5. Press **▶ Run** (`⌘R`). First build takes 5–15 minutes (compiling Pods).
6. On the iPhone, first launch will prompt **"Untrusted Developer"** → open **Settings → General → VPN & Device Management → [your Apple ID] → Trust**, then relaunch the app. / Lần đầu mở app sẽ báo "Untrusted Developer" — vào **Settings → General → VPN & Device Management → [Apple ID của bạn] → Trust**, rồi mở lại app.

### Q6. Smoke test on device / Kiểm thử trên thiết bị

Run through these flows on the iPhone before moving to TestFlight: / Test các luồng sau trên iPhone trước khi đẩy TestFlight:

- [ ] Cold launch → splash → onboarding / Mở lạnh → splash → onboarding.
- [ ] Sign in with Apple → token persists across relaunch / Đăng nhập Apple → token còn sau khi đóng mở app.
- [ ] Sign in with Google / Đăng nhập Google.
- [ ] Free reading flow (single card) / Luồng đọc miễn phí (1 lá).
- [ ] Premium prompt + AdMob test ad displays / Premium prompt + quảng cáo test hiện.
- [ ] Journal entry create + persist offline / Tạo journal entry + lưu offline.
- [ ] Switch language EN ↔ VI in Profile → all screens re-render correctly / Đổi ngôn ngữ EN ↔ VI trong Profile → mọi màn hình render lại đúng.
- [ ] Push notification permission prompt fires once / Push notification prompt hiện 1 lần.
- [ ] Backend API reaches `https://healinglinh.life:8443` (check Network tab in Xcode or backend logs) / Backend API gọi tới `https://healinglinh.life:8443` (xem Xcode Network hoặc backend log).

### Q7. Bump version & build number / Tăng version & build number

Before archiving, bump in **two places** so the App Store accepts the upload: / Trước khi archive, tăng ở **hai nơi**:

1. `mobile/app.config.ts` → `version` (e.g. `1.0.0` → `1.0.1`) and `ios.buildNumber` (e.g. `1` → `2`).
2. Re-run `npx expo prebuild --clean -p ios` so Xcode picks up the change (otherwise `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` stay stale). / Chạy lại `npx expo prebuild --clean -p ios` để Xcode đọc giá trị mới.

> Rule of thumb: every TestFlight upload needs a **higher** `buildNumber` than the previous one, even for the same `version`. / Quy tắc: mỗi lần upload TestFlight phải có `buildNumber` **cao hơn** lần trước, dù `version` giữ nguyên.

### Q8. Archive & upload to TestFlight / Archive & upload TestFlight

1. In Xcode top bar → device dropdown → select **Any iOS Device (arm64)** (not a real device, not a simulator). / Chọn **Any iOS Device (arm64)** trong dropdown.
2. **Product → Archive** (`⌘B` won't archive — must use the menu). Wait 5–15 min.
3. Organizer window auto-opens → select the new archive → **Distribute App** → **App Store Connect** → **Upload** → keep "Automatically manage signing" → **Upload**.
4. Wait until "Upload Successful". The build will appear in App Store Connect → TestFlight in 5–30 minutes (after Apple processing + encryption compliance check). / Build sẽ xuất hiện trong App Store Connect → TestFlight sau 5–30 phút.
5. If Apple emails about **Export Compliance**, set "Uses non-exempt encryption" in App Store Connect → TestFlight → Build → Compliance → typically choose **No** (app uses only standard HTTPS/iOS crypto). / Nếu Apple hỏi Export Compliance, thường chọn **No**.

### Q9. Internal TestFlight test / Test nội bộ TestFlight

1. App Store Connect → My Apps → Healing Tarot → **TestFlight** tab.
2. **Internal Testing** → add your Apple ID as a tester. / Thêm chính bạn vào Internal Testing.
3. Install **TestFlight** app on the iPhone → sign in with the same Apple ID → install Healing Tarot from there.
4. Run the full Q6 smoke test again on the TestFlight build. / Chạy lại checklist Q6 trên build TestFlight.

### Q10. External TestFlight + Store submission / TestFlight external + nộp Store

Once internal tests pass, proceed with the existing **Phase E → Phase G** sections below for: / Khi test nội bộ ổn, tiếp tục phần **Phase E → Phase G** dưới đây để:
- External TestFlight (≤10,000 testers, requires Beta App Review ~24h). / TestFlight external (≤10,000 người test, cần Apple review ~24h).
- App Store metadata, screenshots, privacy answers. / Metadata App Store, screenshot, privacy.
- Submit for Review. / Nộp duyệt App Store.

> 💡 The Xcode-direct path replaces **Phase C / Phase E** for the actual build & upload. You still need **Phase A, B, D, F, G, H** (account setup, env config, QA checklist, metadata, submit, post-approve ops). / Luồng Xcode-trực-tiếp thay thế **Phase C / Phase E** cho bước build & upload. Vẫn cần **Phase A, B, D, F, G, H** (tài khoản, env, QA, metadata, submit, sau approve).

### Q11. Known caveats / Lưu ý

- **EN:**
  - Test suite (`npm test`) currently has pre-existing failures on Node 25 due to RN 0.74 `Animated.Easing._bezier` and updated `AppearanceSheet` component layout — **not regressions from this branch**. They don't block production builds. Track them separately.
  - Lint (`npm run lint`) has no `.eslintrc*` config in repo; the script will fail until one is added.
  - Type-check (`npm run type-check`) and i18n parity (`npm run i18n:check`) **must** pass before every build. / Type-check và i18n parity **bắt buộc** xanh trước mỗi build.
  - Node 25 is above Expo SDK 51's tested range (Node 18–20). Install works, but if anything fails mysteriously, switch to Node 20 via `nvm use 20`. / Node 25 cao hơn range của SDK 51 (18–20); nếu có lỗi lạ, đổi sang Node 20: `nvm use 20`.
- **VI:** xem song ngữ ở trên.

### Q12. Patches applied via `patch-package` / Vá thư viện qua `patch-package`

Some Expo SDK 51 native modules don't compile cleanly on **Xcode 26 / Swift 6** because Apple added new enum cases (e.g. `Calendar.Identifier`) that older `@frozen`-less switches can't enumerate. We persist the fixes with [patch-package](https://github.com/ds300/patch-package) so they survive `npm install` and `expo prebuild --clean`.
/ Một số native module của Expo SDK 51 không compile được trên **Xcode 26 / Swift 6** do Apple thêm enum case mới (vd `Calendar.Identifier`). Ta vá bằng [patch-package](https://github.com/ds300/patch-package) để fix không bị mất khi `npm install` hay `expo prebuild --clean`.

Active patches in [mobile/patches/](patches/):

| Patch | Reason | EN | VI |
|---|---|---|---|
| `expo-localization+15.0.3.patch` | `LocalizationModule.swift:93` non-exhaustive `switch calendar.identifier` | Adds `@unknown default: return "gregory"` so Swift 6 stops failing with "Switch must be exhaustive". | Thêm `@unknown default: return "gregory"` để Swift 6 không còn báo "Switch must be exhaustive". |

How to add a new patch when another module fails to compile / Cách thêm patch mới khi gặp module khác lỗi:

```bash
cd mobile
# 1) Edit node_modules/<module>/<path>/<file> to fix the build error.
# 2) Generate the patch file:
npx patch-package <module-name>
# 3) Commit mobile/patches/<module>+<version>.patch.
# postinstall hook will auto-apply on every npm install.
```

> The `postinstall` script in [package.json](package.json) runs `patch-package` automatically. If you ever see a Swift error in `node_modules/` after `npm install`, first check whether a patch failed to apply (run `npx patch-package` manually and read the output). / Script `postinstall` trong [package.json](package.json) chạy `patch-package` tự động. Nếu thấy lỗi Swift trong `node_modules/` sau khi `npm install`, chạy lại `npx patch-package` để xem patch nào fail.

### Q13. Runtime: "No bundle URL present" / "Local network prohibited" on device

**Symptom / Triệu chứng:** Xcode shows `BUILD SUCCEEDED`, app installs on iPhone, but on launch you see a red error screen:

```
Connection 1: failed to connect 1:50, reason -1
... unsatisfied (Local network prohibited) ...
No bundle URL present.
Make sure you're running a packager server or have included a .jsbundle file …
```

**Cause / Nguyên nhân:** The default Xcode **Scheme → Run action** uses the **Debug** build configuration. A Debug RN/Expo app does **not** bundle JavaScript into the `.app`; instead it fetches it at runtime from the Metro packager on your Mac at `http://<mac-LAN-IP>:8081`. The error means one of:
1. iOS denied **Local Network** permission for the app (most common — iOS 14+ requires explicit user consent for LAN traffic to `192.168.x.x` / `10.x.x.x`). / iOS từ chối quyền **Local Network** (phổ biến nhất — iOS 14+ yêu cầu user cho phép truy cập LAN).
2. Metro packager isn't running (`npm start` in the `mobile/` folder). / Metro packager chưa chạy.
3. iPhone is on a different Wi-Fi network than the Mac (or on cellular). / iPhone khác Wi-Fi với Mac.

#### ✅ Recommended fix — Run as Release (matches TestFlight build) / Cách khuyến nghị — Chạy bản Release

For verifying behaviour like real App Store / TestFlight users will see it, switch the scheme to **Release**. This embeds the JS bundle into the `.app` so no Metro/LAN is needed and runtime performance matches production. / Để test giống user TestFlight / App Store thật, đổi scheme sang **Release**. JS bundle sẽ được nhúng vào `.app`, không cần Metro / LAN, hiệu năng giống production.

In Xcode:
1. **Product → Scheme → Edit Scheme…** (`⌘<`).
2. Left sidebar → **Run** → top tab **Info** → **Build Configuration** → change `Debug` → **`Release`**.
3. Close, then **Product → Clean Build Folder** (`⇧⌘K`).
4. Select your iPhone, press **▶ Run** (`⌘R`). Rebuild takes a few minutes (Hermes bundles + optimizes JS).
5. App now launches without Metro — exactly the same code path as a TestFlight build.

> ⚠️ This scheme edit lives inside `mobile/ios/HealingTarot.xcodeproj/xcshareddata/xcschemes/HealingTarot.xcscheme`, which is **regenerated by `expo prebuild --clean`**. After any prebuild, repeat steps 1–2. / Thay đổi scheme nằm trong file `xcscheme` mà `expo prebuild --clean` sẽ ghi đè. Sau mỗi lần prebuild, lặp lại bước 1–2.

> 💡 **Automation / Tự động hoá:** instead of repeating steps 1–2 manually, run `npm run fix:scheme` (or use `npm run prebuild:ios` which does `expo prebuild --clean -p ios` AND flips the scheme in one shot). The helper script lives at [scripts/fix-ios-scheme-release.mjs](scripts/fix-ios-scheme-release.mjs) and is idempotent. / Thay vì lặp lại bước 1–2, chạy `npm run fix:scheme` (hoặc `npm run prebuild:ios` chạy luôn cả prebuild + flip scheme).

#### 🔧 Alternative — Keep Debug + start Metro + grant LAN permission / Cách thay thế — Giữ Debug + chạy Metro + cấp quyền LAN

Use this only if you need **live JS reload during development**. / Chỉ dùng khi cần **reload JS realtime khi dev**.

1. In one terminal, start Metro: / Một terminal chạy Metro:
   ```bash
   cd mobile && npm start
   ```
2. Make sure iPhone and Mac are on **the same Wi-Fi network**. / iPhone và Mac cùng **một Wi-Fi**.
3. In Xcode, keep Run = Debug. Press **▶ Run**. / Trong Xcode giữ Run = Debug, nhấn **▶ Run**.
4. **First launch on the iPhone**: iOS shows a prompt — "**HealingTarot would like to find and connect to devices on your local network**" → tap **Allow**. / Lần đầu mở app trên iPhone: iOS sẽ hỏi quyền Local Network → bấm **Allow**.
5. If you already tapped Deny, fix it: **iPhone Settings → HealingTarot → Local Network → ON**, then relaunch the app. / Nếu lỡ bấm Deny: vào **Settings → HealingTarot → Local Network → BẬT**, rồi mở lại app.
6. If you still see `failed to connect`: check Mac firewall isn't blocking Metro (port 8081), and that `192.168.x.x` in the error matches your Mac's actual `ipconfig getifaddr en0`. / Vẫn lỗi: kiểm tra firewall Mac không chặn cổng 8081, và IP trong lỗi khớp với `ipconfig getifaddr en0`.

#### ℹ️ About the other warnings / Về các cảnh báo khác

These appeared in the same log but are **not blocking**:

- `empty dSYM file detected` — Hermes / RN release builds intentionally strip debug symbols from the main binary; dSYM is empty by design for the JS engine portion. App still runs fine and is acceptable for TestFlight upload. / Hermes / RN cố tình strip debug symbol khỏi binary chính; dSYM rỗng là bình thường, vẫn upload TestFlight được.
- `UIScene lifecycle will soon be required` — Apple deprecation notice for a future iOS version. Expo SDK 51 hasn't migrated yet. Will be addressed when upgrading to Expo SDK 53+ which adopts the new UIScene lifecycle. Safe to ignore for now. / Cảnh báo deprecation từ Apple cho iOS tương lai. Expo SDK 51 chưa migrate. Sẽ xử lý khi nâng cấp Expo SDK 53+. Tạm bỏ qua.

---

### Q14. Web ↔ Mobile dữ liệu khác nhau dù cùng tài khoản / Web ↔ Mobile data differs on same account

**Symptom / Triệu chứng:** Bạn đăng nhập cùng 1 account trên web (browser) và mobile (TestFlight), nhưng `Profile`, `Journal`, `Readings` hiển thị các bản ghi khác nhau. / Same account logs in to web and mobile, but Journal / Readings / Profile screens show different entries.

**Root cause / Nguyên nhân:** **Hai client trỏ tới HAI backend khác nhau** = HAI database khác nhau = dữ liệu khác nhau (kể cả khi `email` user giống). Sau khi sửa prod env (`Q2`), mobile TestFlight build gọi:

```
https://healinglinh.life:8443        ← PRODUCTION DB
```

Trong khi web `npm run dev` chạy local mặc định gọi:

```
http://localhost:6868                 ← LOCAL DOCKER DB (docker-compose)
```

Account `email@x.com` trên 2 DB là 2 user_id khác nhau, nên reading/journal entries hoàn toàn khác. / The two clients hit two different backends = two different DBs. Same email = different user records.

**Fix — Choose ONE backend for parity testing / Chọn MỘT backend để test parity:**

| Goal / Mục tiêu | Web command | Mobile build |
|---|---|---|
| Test parity với production data (recommended cho QA TestFlight) | `cd frontend && VITE_API_URL=https://healinglinh.life:8443 npm run dev` | `npm run prebuild:ios:prod` (mặc định, đã trỏ prod) |
| Test parity với local dev DB | `cd frontend && npm run dev` (mặc định) | `npm run prebuild:ios` (dev) — nhớ `npm run env:restore` nếu vừa build prod |
| Production end-to-end | Truy cập `https://healinglinh.life` (web prod) | TestFlight build hiện tại |

**Verify which backend mobile is using / Xác minh mobile đang gọi backend nào:**
```bash
cd mobile && APP_ENV=production npx expo config --type public --json | grep apiBaseUrl
# → "apiBaseUrl": "https://healinglinh.life:8443" → PROD
# (no APP_ENV) → "apiBaseUrl": "http://192.168.139.3:6868" → DEV
```

**Verify web's backend / Xác minh web đang dùng backend nào:** Mở DevTools → Network tab → bất kỳ request `/api/v1/tarot-ai/...` → cột Domain.

> ⚠️ Tăng độ rộng cửa sổ lịch sử: mobile dashboard (`profile.tsx`) nay truyền `days=90, limit=200` vào `journalApi.list / readingsApi.list / gratitudeApi.list` để hiển thị lịch sử dài hơn 7 ngày mặc định backend. Web `JournalScreen.tsx` vẫn dùng `days=7`; nếu muốn match chính xác, sửa web hoặc truyền lại tham số nhỏ hơn cho mobile. / Mobile dashboard now passes `days=90, limit=200` for a broader history window than the backend's 7-day default. Web `JournalScreen.tsx` still uses `days=7`; for exact parity tweak either side.

---

### Q15. Ads không hiển thị sau khi build TestFlight / Ads not showing after TestFlight build

**Symptom / Triệu chứng:** Banner và interstitial Google AdMob không hiện trên TestFlight build, dù `__DEV__=false` đáng lẽ phải dùng prod ad unit. / AdMob banner & interstitial don't appear on TestFlight builds.

**Likely causes / Nguyên nhân thường gặp:**

1. **New AdMob units chưa được Google duyệt** — đơn vị quảng cáo mới tạo cần 24–48h trước khi Google bắt đầu trả về ad. Trong khoảng thời gian này: `ERROR_CODE_NO_FILL`. / Newly created units need 24–48h before Google starts serving ads. Returns `ERROR_CODE_NO_FILL` meanwhile.
2. **App chưa được thêm vào AdMob console** với đúng `bundleId` (`com.tarotai.healing` cho prod). / App not registered in AdMob console with correct bundle ID.
3. **iOS ATT prompt chưa hiển thị → SDK chỉ phục vụ non-personalized ad** (vẫn phải có ad — nếu hoàn toàn không có thì là vấn đề (1) hoặc (2)).
4. **Mạng test device bị Google flag là invalid traffic** — đã test quá nhiều lần với cùng 1 IP/device.

**Diagnostic steps / Cách chẩn đoán:**

1. **Đọc log từ TestFlight build:** Connect iPhone → Mac, mở **Console.app**, filter `process:HealingTarot`. Tìm các dòng bắt đầu bằng `[Ads]`:
   - `[Ads] MobileAds initialized ✓` → SDK init OK.
   - `[Ads] Banner failed to load: ... | unitId=ca-app-pub-...` → error message cho biết chính xác lý do (`Request Error: No fill.` / `Network Error.` / `Invalid app ID.` / etc).
   - `[Ads] Interstitial failed to load: ... | unitId=...` → tương tự cho interstitial.
2. **Verify ad units trong AdMob console** (https://admob.google.com):
   - App `HealingTarot` (iOS) phải tồn tại với App ID `ca-app-pub-2697033536882620~2184328710`.
   - Mỗi ad unit (banner `~/7941491811`, interstitial `~/4475899842`, rewarded `~/5162295553`) phải có status `Ready`. Nếu là `Getting Ready` → đợi 24–48h.
3. **Add iPhone test device** trong AdMob console (Settings → Test devices) để bypass invalid traffic detection nếu test quá nhiều.
4. **Confirm Info.plist** chứa `GADApplicationIdentifier` đúng:
   ```bash
   /usr/libexec/PlistBuddy -c "Print :GADApplicationIdentifier" mobile/ios/HealingTarot/Info.plist
   ```

> 💡 Sau lần build này (post `release/ios-testflight`), AdBanner và useInterstitialAd luôn log lỗi ra Console.app (kể cả Release build), giúp tìm root cause nhanh hơn. / Banner + interstitial now always log errors in Release builds for faster diagnosis.

---

### Q16. Tự động (Auto) dark mode trông khác Manual Dark / "Auto" dark mode looks different from manual "Dark"

**Symptom / Triệu chứng:** Khi đặt theme = "Tự động" và iOS đang dark → app hiển thị OK. Khi chọn "Tối" thủ công + iOS đang light → modal sheets, status bar, bàn phím vẫn theo light, app thì dark → thấy "lệch". / Setting theme to "Auto" while system is dark works fine. Setting "Dark" manually while system is light causes iOS native chrome (sheets, status bar, keyboard) to stay light while the app renders dark — visible mismatch.

**Root cause / Nguyên nhân:** RN's JS theme chỉ tô màu cho component RN. iOS native chrome (modal `pageSheet`, `UIKeyboard`, `UIStatusBar` background, `UIActionSheet`) đọc `UIUserInterfaceStyle` của process — mặc định = `automatic` (theo system) khi app dùng `userInterfaceStyle: 'automatic'` trong `app.config.ts`.

**Fix / Cách sửa:** `ThemeContext` nay gọi `Appearance.setColorScheme('light' | 'dark' | null)` mỗi khi user đổi mode, ép iOS native chrome match JS theme. `null` = follow system (cho mode `auto`). Áp dụng trong cả lúc khởi tạo (load AsyncStorage) và lúc user toggle. / `ThemeContext` now calls `Appearance.setColorScheme()` whenever the mode changes so native iOS chrome matches the JS theme. `null` follows system for "Auto" mode.

Nếu vẫn thấy lệch sau khi build lại, kiểm tra `mobile/ios/HealingTarot/Info.plist` KHÔNG có key `UIUserInterfaceStyle` set cứng thành `Light` hoặc `Dark`. / If still mismatched after rebuild, verify Info.plist does NOT hard-set `UIUserInterfaceStyle` to `Light` or `Dark`.

---

## Phase A — Tài khoản & điều kiện tiên quyết (1 lần duy nhất)

### A1. Apple Developer Program
- Đăng ký/gia hạn tại https://developer.apple.com ($99/năm).
- Xác nhận tư cách thành viên đang **Active**.
- Vào **App Store Connect → Agreements, Tax, and Banking** — đảm bảo mọi agreement ở trạng thái **Active** (bắt buộc nếu app miễn phí hoặc có quảng cáo AdMob).

### A2. App Store Connect — Tạo app record
1. Vào https://appstoreconnect.apple.com → My Apps → **+** → New App.
2. Platform: iOS. Name: **Healing Tarot**. Bundle ID: `com.healinglinh.tarot`. SKU: `healing-tarot-ios`. Language: English.
3. Ghi lại **Apple ID** (numeric) của app — đã là `6766048466`.

### A3. Kích hoạt capabilities trong Apple Developer Portal
Vào https://developer.apple.com → Certificates, IDs & Profiles → Identifiers → `com.healinglinh.tarot`:
- [x] **Sign In with Apple**
- [x] **Push Notifications**
- [x] **Associated Domains** (nếu dùng universal links sau này)

Lưu lại và regenerate provisioning profile nếu được nhắc.

### A4. URLs công khai — bắt buộc trước khi submit
- Privacy Policy: `https://healinglinh.life/privacy` — phải có nội dung thật, truy cập được.
- Support URL: `https://healinglinh.life` (hoặc trang hỗ trợ riêng).
- Marketing URL: tùy chọn.

Nếu chưa có trang Privacy Policy, tạo trước khi nộp (Apple sẽ reject nếu thiếu hoặc broken link, đặc biệt vì app dùng Sign In with Apple + AdMob).

### A5. Expo & EAS CLI
```bash
npm install -g eas-cli
eas login          # đăng nhập bằng tài khoản expo.dev
eas whoami         # xác nhận đã login
```

---

## Phase B — Kiểm tra & hoàn thiện cấu hình

### B1. Biến môi trường production
File `.env.production` (không commit vào git — đã có trong `.gitignore`):

```bash
EXPO_PUBLIC_BYPASS_AUTH=false
EXPO_PUBLIC_API_BASE_URL=https://healinglinh.life:8443
GOOGLE_IOS_CLIENT_ID=422586422691-h2mqm0mhfdkqejcuq27d2hkel2o7djm8.apps.googleusercontent.com
EXPO_EAS_PROJECT_ID=<lấy từ expo.dev sau khi tạo project>

# Analytics
EXPO_PUBLIC_GA4_MEASUREMENT_ID=G-78TFGZ4PDB
EXPO_PUBLIC_GA4_API_SECRET=<lấy từ GA4 Admin>

# AdMob (production IDs — lấy từ admob.google.com)
ADMOB_IOS_APP_ID=ca-app-pub-2697033536882620~2184328710
ADMOB_ANDROID_APP_ID=<điền ID thật từ AdMob console>
```

> **Lưu ý:** `eas.json` đã có `EXPO_PUBLIC_API_BASE_URL` và `GOOGLE_IOS_CLIENT_ID` cho từng profile. Biến trong `eas.json` sẽ override `.env.production` khi build qua EAS.

### B2. AdMob — điền ID thật (BLOCKER)
1. Vào https://admob.google.com → Apps → chọn app Android "Healing Tarot".
2. Sao chép App ID dạng `ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX`.
3. Cập nhật `eas.json` → `build.production.env.ADMOB_ANDROID_APP_ID`.
4. iOS App ID `ca-app-pub-2697033536882620~2184328710` trong `eas.json` — xác nhận đây là ID production thật, không phải test ID.

### B3. Kiểm tra version
Trong `app.config.ts`:
```typescript
version: '1.0.0',        // Hiển thị trong App Store
ios: {
  buildNumber: '1',      // EAS tự tăng nhờ autoIncrement: true trong production profile
}
```
Không cần sửa thủ công — EAS production build sẽ tự increment `buildNumber`.

### B4. Xác nhận assets
- `./assets/icon.png`: **1024×1024 px, PNG, không có alpha channel** (App Store từ chối icon có transparency).
- `./assets/splash.png`: tối thiểu 1242×2436 px.
- Kiểm tra bằng lệnh:
  ```bash
  sips -g pixelWidth -g pixelHeight -g hasAlpha ./assets/icon.png
  # hasAlpha phải là: NO
  ```
  Nếu `hasAlpha: YES`, dùng Preview hoặc Figma xuất lại PNG với nền đặc.

### B5. Xác nhận `.gitignore`
Đảm bảo các file sau **không** bị commit:
```
.env
.env.production
*.p8
ios/Pods/
ios/build/
```

---

## Phase C — Credentials & Code Signing

### C1. APNs Key (.p8) cho Push Notifications
1. Vào https://developer.apple.com → Certificates, IDs & Profiles → **Keys** → **+**.
2. Name: `HealingTarot APNs`. Tích **Apple Push Notifications service (APNs)**. Continue → Register.
3. Download file `.p8` — **chỉ download được 1 lần**. Lưu an toàn.
4. Ghi lại **Key ID** (10 ký tự) và **Team ID** (`8U8QGH4S2W`).

### C2. Upload credentials lên EAS
```bash
cd mobile
eas credentials -p ios

# Chọn:
# → Production
# → Push Notifications (APNs)
# → Upload .p8 key → nhập Key ID + Team ID

# EAS sẽ tự tạo Distribution Certificate + Provisioning Profile
# nếu chưa có. Chọn "Let EAS handle it" để đơn giản nhất.
```

### C3. Xác nhận Google Sign-In
- Trong https://console.cloud.google.com → APIs & Services → Credentials:
  - iOS OAuth 2.0 Client ID phải có Bundle ID: `com.healinglinh.tarot`.
  - URL scheme tương ứng đã được config tự động trong `app.config.ts` qua `getIosUrlScheme()`.

### C4. Sign In with Apple — backend verification
Nếu backend verify Apple ID token:
1. Vào developer.apple.com → Certificates, IDs & Profiles → **Keys** → tạo key mới với "Sign In with Apple".
2. Configure cho Service ID nếu dùng web flow.
3. Đảm bảo backend đã được cấp key tương ứng.

---

## Phase D — QA trước khi build production

### D1. Chạy static checks
```bash
cd mobile
npm ci
npm run type-check      # tsc --noEmit
npm run lint            # eslint
npm run i18n:check      # kiểm tra EN/VI key parity
npm test                # jest
```
**Tất cả phải pass** trước khi build.

### D2. Build preview (internal — TestFlight ad-hoc)
```bash
eas build -p ios --profile preview
```
Sau khi build xong, EAS trả về link download. Cài lên thiết bị thật bằng cách scan QR hoặc mở link trên iPhone.

### D3. Checklist test trên thiết bị thật
Dùng build preview để test toàn bộ:

**Authentication**
- [ ] Google Sign-In → đăng nhập thành công
- [ ] Apple Sign-In → đăng nhập thành công
- [ ] Đăng xuất → quay về màn hình login
- [ ] Xóa tài khoản → xác nhận xóa → logout → không đăng nhập lại được

**Core features**
- [ ] Tarot reading: chọn spread → nhập câu hỏi → suggest spreads → draw cards → xem kết quả
- [ ] Tarot request timeout (18s) hiển thị thông báo thân thiện
- [ ] Numerology flow hoàn chỉnh
- [ ] Journal: tạo / xem danh sách
- [ ] Gratitude: tạo / xem danh sách
- [ ] Cosmos tab load bình thường
- [ ] Reflect tab load bình thường
- [ ] Articles: danh sách + bài viết chi tiết

**Notifications**
- [ ] Lần đầu vào Settings → Notifications → prompt xin quyền xuất hiện
- [ ] Sau khi grant → token đăng ký thành công (kiểm tra backend log)

**AdMob & ATT**
- [ ] Khi khởi động app lần đầu → UMP consent form xuất hiện (GDPR / EEA)
- [ ] iOS: sau consent → ATT prompt "Allow to track" xuất hiện (nếu user ở vùng cần ATT)
- [ ] Quảng cáo load bình thường sau consent

**Internationalization**
- [ ] Settings → Language → chuyển EN ↔ VI → toàn bộ UI đổi ngôn ngữ
- [ ] Không có key `undefined` hay `[missing: ...]` xuất hiện ở bất kỳ màn hình nào

**Theme**
- [ ] Light / Dark / Auto đều hiển thị đúng
- [ ] Auto theo system theme của thiết bị

**Offline & edge cases**
- [ ] Tắt mạng → hiển thị lỗi thân thiện, không crash
- [ ] Privacy Policy → link mở đúng `https://healinglinh.life/privacy`

**Demo account cho App Review**
- Tạo sẵn 1 tài khoản test với email/password để reviewer của Apple có thể đăng nhập.
- Ghi lại: `email`, `password` → điền vào "App Review Information" trong App Store Connect.

---

## Phase E — Build production & upload TestFlight

### E1. Build + auto-submit
```bash
cd mobile
eas build -p ios --profile production --auto-submit
```

Quá trình:
1. EAS cloud build — khoảng 15–30 phút.
2. Ký bằng Apple Distribution Certificate.
3. Tự upload `.ipa` lên App Store Connect.
4. Gửi submit qua `eas submit` tự động.

Nếu muốn tách bước:
```bash
# Chỉ build (chưa submit)
eas build -p ios --profile production

# Submit build mới nhất
eas submit -p ios --latest
```

### E2. Xử lý "Missing Export Compliance" trên App Store Connect
Sau khi upload, ASC có thể hỏi về mã hóa.  
Đã khai báo `ITSAppUsesNonExemptEncryption: false` trong `app.config.ts` nên sẽ tự động pass — không cần làm gì thêm.

### E3. TestFlight — internal testing
1. ASC → TestFlight → chờ build processing (10–30 phút, trạng thái "Ready to Test").
2. **Internal Testing** (tối đa 100 người, không cần Beta App Review):
   - Thêm Apple ID của tester vào "Internal Testers".
   - Gửi link TestFlight.
3. Collect feedback, fix bug, build lại nếu cần.

### E4. TestFlight — external testing (tuỳ chọn)
1. Tạo External Testing group.
2. Submit for Beta App Review (24–48h).
3. Thêm tester (tối đa 10,000 người qua link public).
4. Điền "Beta App Description" và "What to Test" notes.

---

## Phase F — App Store Metadata

Vào ASC → **Healing Tarot** → **+ Version 1.0** (hoặc version hiện tại).

### F1. Thông tin cơ bản
| Field | EN | VI |
|---|---|---|
| Name (30 chars) | Healing Tarot | Healing Tarot |
| Subtitle (30 chars) | Tarot, Journal & Guidance | Bài Tarot, Nhật Ký & Dẫn Lối |
| Promotional Text (170 chars) | Daily healing through tarot wisdom, journaling, and numerology. | Mỗi ngày chữa lành qua tarot, nhật ký và thần số học. |

### F2. Description (4000 chars)
Viết đầy đủ cho cả EN và VI. Nhấn mạnh:
- AI-powered tarot readings
- Daily journaling & gratitude
- Numerology
- Privacy-first (Sign In with Apple)
- Bilingual (EN/VI)

### F3. Keywords (100 chars mỗi locale, phân cách bằng dấu phẩy)
**EN:** tarot,healing,journal,numerology,daily,guidance,ai,gratitude,spiritual,wellness  
**VI:** bài tarot,nhật ký,thần số học,healing,bói bài,chữa lành,tâm linh,ai

### F4. URLs
- Support URL: `https://healinglinh.life`
- Marketing URL: (tuỳ chọn)
- Privacy Policy URL: `https://healinglinh.life/privacy`

### F5. Age Rating
Vào "App Information" → Edit Age Rating. Trả lời questionnaire:
- Mature/Suggestive Themes (Tarot/Fortune): chọn mức phù hợp → thường ra **12+**.

### F6. Copyright
`© 2026 Healing Linh`

### F7. App Privacy (Data Collection Questionnaire)
Khai báo các loại dữ liệu thu thập:
- **Contact Info**: Email address — Linked to identity — Analytics, App Functionality
- **User Content**: Journal entries, tarot questions — Not linked — App Functionality
- **Identifiers**: User ID — Linked to identity — Analytics, App Functionality
- **Identifiers**: Device ID — Linked to identity — Third-Party Advertising (AdMob)
- **Usage Data**: Product interaction — Not linked — Analytics
- **Diagnostics**: Crash data — Not linked — App Functionality

Khai báo **tracking** = Yes nếu dùng personalized ads AdMob.

### F8. Screenshots — bắt buộc
App có `supportsTablet: true` nên cần:
- **iPhone 6.7"** (1290×2796): tối thiểu 3 ảnh, khuyến nghị 6.
- **iPhone 6.5"** (1242×2688): bắt buộc nếu không có ảnh 6.7", hoặc nếu ASC yêu cầu.
- **iPad Pro 13"** (2064×2752): bắt buộc vì `supportsTablet: true`.

Xem kế hoạch chi tiết tại [docs/app-store/screenshots-plan.en.md](docs/app-store/screenshots-plan.en.md) và [docs/app-store/screenshots-plan.vi.md](docs/app-store/screenshots-plan.vi.md).  
Xem QA checklist tại [docs/app-store/metadata-checklist.md](docs/app-store/metadata-checklist.md).

### F9. App Preview video (tuỳ chọn)
Xem script tại [docs/app-store/app-preview-script.en.md](docs/app-store/app-preview-script.en.md).  
Giới hạn 30 giây. Khuyến nghị 20–25 giây. Upload định dạng `.mov` hoặc `.mp4`.

### F10. Build
Trong section "Build" của version → chọn build TestFlight đã upload ở Phase E.

### F11. App Review Information
- **Demo account**: email + password của tài khoản test đã tạo ở Phase D.
- **Notes**: "This is a tarot and journaling wellness app. AI generates tarot readings. Sign in with Apple is the primary auth method. AdMob ads appear on the home screen."
- **Contact**: tên, số điện thoại, email.

---

## Phase G — Submit for Review

### G1. Advertising Identifier (IDFA)
App dùng AdMob → khai báo IDFA:
- Tick: **Yes, this app uses the Advertising Identifier**
- Chọn: "Serve advertisements within the app"
- Xác nhận: đã implement ATT (✅ — xử lý tự động qua `AdsConsent` trong `services/ads.ts`)

### G2. Export Compliance
- "Does your app use encryption beyond what is provided by Apple's OS?" → **No**  
  (đã khai báo trong `ITSAppUsesNonExemptEncryption: false`)

### G3. Content Rights
- Xác nhận app không chứa nội dung bên thứ ba cần khai báo thêm.

### G4. Submit
Bấm **Add for Review** → **Submit for Review**.

---

## Phase H — Sau khi được approve

### H1. Release
- **Automatic**: app live ngay sau khi Apple approve.
- **Manual**: vào ASC → phiên bản → bấm "Release This Version" khi sẵn sàng.

### H2. Theo dõi sau launch
- ASC → Analytics: downloads, sessions, crashes, retention.
- ASC → Ratings and Reviews: trả lời review.

### H3. OTA Updates (không cần rebuild native)
Dùng cho thay đổi JS, assets, translations:
```bash
cd mobile
eas update --branch production --message "fix: mô tả thay đổi"
```

**Khi nào dùng OTA được:**
- ✅ Sửa code React Native (JS/TS)
- ✅ Cập nhật translations (EN/VI)
- ✅ Thay đổi UI, logic business

**Khi nào phải rebuild full:**
- ❌ Thêm/update native dependency
- ❌ Thay đổi `app.config.ts` (plugins, permissions, bundle ID)
- ❌ Nâng Expo SDK version
- ❌ Thay đổi quyền (camera, notification...)

---

## Version Management

Bump version khi release mới:
```typescript
// app.config.ts
version: '1.1.0',     // User-facing version trong App Store
ios: {
  buildNumber: '2',   // EAS tự tăng nếu autoIncrement: true — không cần sửa tay
}
```

**Chiến lược version:**
- `1.x.x` Major: tính năng lớn / breaking change
- `x.1.x` Minor: tính năng mới, backwards compatible
- `x.x.1` Patch: bug fix

---

## Continuous Deployment (CI/CD tùy chọn)

Tạo `.github/workflows/eas-build.yml`:

```yaml
name: EAS Build & Submit (iOS)
on:
  push:
    branches: [main]
    paths:
      - 'mobile/**'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 18
          cache: npm
          cache-dependency-path: mobile/package-lock.json

      - name: Install dependencies
        run: cd mobile && npm ci

      - name: Setup EAS
        uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      - name: Build & Submit iOS
        run: cd mobile && eas build -p ios --profile production --non-interactive --auto-submit
```

Tạo `EXPO_TOKEN`:
```bash
# Trên terminal local
npx eas-cli whoami
# Vào https://expo.dev → Account Settings → Access Tokens → Create
# Thêm vào GitHub: Settings → Secrets → Actions → EXPO_TOKEN
```

---

## Troubleshooting

### Build fails: "Provisioning profile doesn't match bundle ID"
```bash
eas credentials -p ios
# Chọn profile production → Delete → Regenerate
```

### Build fails: "No valid code signing identity"
- Kiểm tra Apple Developer membership đang Active.
- Regenerate: `eas credentials -p ios`

### "Missing required icon sizes"
- Icon phải là `1024×1024`, không alpha.
- Chạy `sips -g hasAlpha ./assets/icon.png` — phải trả về `hasAlpha: NO`.

### "The app references non-public selectors"
- Clean node_modules: `rm -rf node_modules && npm ci`
- Clear cache: `npx expo start --clear`
- Rebuild: `eas build -p ios --profile production --clear-cache`

### "Missing privacy policy URL"
- App dùng Sign In with Apple → bắt buộc có Privacy Policy URL.
- Điền `https://healinglinh.life/privacy` vào ASC → App Information.

### Push notifications không nhận được (production)
1. Xác nhận APNs `.p8` đã upload: `eas credentials -p ios`
2. Capability "Push Notifications" đã bật trong App ID trên developer.apple.com.
3. Kiểm tra backend log xem token đã register chưa.

### App bị reject: "Account deletion not implemented"
- Đã implement sẵn trong `app/settings.tsx` — gọi `authApi.deleteAccount()`.
- Demo bằng cách: Settings → cuộn xuống → "Delete Account".

### App bị reject: "Tracking transparency"
- ATT đã xử lý tự động qua `AdsConsent.requestInfoUpdate()` trong `services/ads.ts`.
- `NSUserTrackingUsageDescription` đã khai báo trong `app.config.ts` qua plugin AdMob.

---

## Vận hành định kỳ

| Việc | Tần suất |
|---|---|
| Renew Apple Developer membership | Hằng năm (nhận email nhắc) |
| Review distribution certificate | EAS tự rotate khi hết hạn (1 năm) |
| APNs key | Không hết hạn — revoke nếu lộ |
| Update Privacy Manifest | Mỗi khi thêm SDK mới có "Required Reason APIs" |
| Theo dõi Apple policy updates | developer.apple.com/news |
| Cập nhật Expo SDK | Mỗi 6–12 tháng (xem Expo changelog) |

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
