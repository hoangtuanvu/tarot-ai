# Thiết kế: Anonymous usage + Google/Apple OAuth (phương án A)
Date: 2026-04-23

Mục tiêu ngắn gọn
- Cho phép dùng app mà không cần đăng nhập (anonymous) nhưng vẫn lưu tương tác cục bộ.
- Khi đăng nhập bằng Google/Apple, backend phải xác thực id_token/identity_token và trả JWT server-side.
- Khi user đăng nhập, gộp (merge) lịch sử cục bộ vào account đã xác thực.

Tổng quan kiến trúc
- Frontend (mobile): giữ tương tác anonymous trong AsyncStorage; khi user chọn đăng nhập, lấy provider token (Google `idToken` / Apple `identityToken`) rồi gửi lên backend `/auth/signin-google` hoặc `/auth/signin-apple`.
- Backend: verify token provider (Google bằng token verification/JWKS, Apple đã có verify JWKS), tạo/lookup user, trả server JWT (`access_token`).
- Merge flow: sau login frontend gọi `POST /api/v1/tarot-ai/history/merge` với danh sách sự kiện cục bộ; server dedupe và attach vào user.

Chi tiết API (đề xuất)
- POST /api/v1/tarot-ai/auth/signin-google
  - Request: { id_token: string }
  - Server: verify id_token, ensure `aud` matches one of allowed client IDs (iOS/Android/web), `iss` in ["accounts.google.com", "https://accounts.google.com"].
  - Response: { id, email, name, access_token, token_type }

- POST /api/v1/tarot-ai/auth/signin-apple (giữ như hiện tại)
  - Request: { identity_token, email?, name? }

- POST /api/v1/tarot-ai/history/merge
  - Auth required (Bearer JWT). Body: { events: [{ local_id: string, type: string, payload: {...}, created_at: string }] }
  - Server: validate JWT -> user_id, iterate events, dedupe by `local_id`, insert into readings/journal/history table with `user_id`.
  - Response: { merged_count, conflicts?: [...] }

Backend – verify Google id_token (kỹ thuật)
- Preferred: use `google.oauth2.id_token.verify_oauth2_token(token, requests.Request(), CLIENT_ID)` (Python `google-auth`) OR verify via Google's tokeninfo endpoint as fallback (slower).
- Nếu dùng JWT + JWKS manually: fetch Google certs (https://www.googleapis.com/oauth2/v3/certs) and verify signature + claims.
- Checks: signature valid, `aud` ∈ allowed client IDs, `iss` matches, `exp` not expired. Use `sub` as stable provider id; prefer `sub` over email as unique key.
- After verify: find user by `provider_sub` or `email`. If new, create user with `password_hash` set to `google_oauth` and persist `provider_sub`.
- Then issue server JWT: `create_access_token(data={'sub': str(user.id)})` as existing code does.

Frontend mobile (thay đổi cần làm)
- `mobile/services/api.ts`:
  - Update `authApi.signInGoogle` to call `runGoogleNativeSignIn()` and POST `{ id_token }` instead of only `{ email, name }`.
- `mobile/store/authStore.ts`:
  - `loginWithGoogle` should pass through response as before; after success call `history/merge` with local events.
- Anonymous usage:
  - Modify `app/_layout.tsx` `AuthGate` to allow unauthenticated access (don't force redirect to `/login`). Use `isAuthenticated` to show profile/history features only when true.
  - Add `Continue without login` in `login.tsx` that sets an `anonymous` flag in store and routes to home.

iOS checklist (để đảm bảo Google login thành công)
1. In Google Cloud Console: register an iOS OAuth client with exact Bundle ID; note the iOS client ID.
2. In Expo / app.config.ts (or native Info.plist for bare app): put `googleIosClientId` into `expo.extra` and ensure `configureGoogleSignIn(...)` passes it to `GoogleSignin.configure`.
3. Add URL Type in `Info.plist` with reversed client id (`com.googleusercontent.apps.<client-id>`). For Expo dev client/EAS, configure via `app.json`/`app.config.ts`.
4. Use a real device when testing; simulator may fail for some OAuth flows.
5. Verify redirect/openURL works: app receives callback and `runGoogleNativeSignIn()` returns `idToken`.
6. Test both first-time sign-in and subsequent sign-ins.

Migration and data
- No DB schema changes required if server attaches events to existing readings/journal tables. If new `provider_sub` column needed on `users`, add migration.

Security & edge cases
- Reject signin-google if token verification fails.
- Rate-limit signin endpoints.
- If user signs-in with different provider email but same email, decide merge policy (recommend: merge by provider `sub` and email; ask product if automatic merge by email is desired).

Tests & QA
- Backend unit: mock Google JWKS, test valid/invalid tokens, `aud` mismatch, expired token.
- Integration: E2E on device: anonymous usage -> Google login -> backend verify -> call `history/merge` -> confirm server-side events linked.

Acceptance criteria
- Anonymous users can use core app features without being forced to login.
- Google sign-in requires `id_token` verification server-side; attacker cannot create account by POSTing only an email.
- After login, client can successfully merge local history and see it in server `list` endpoints.

Next steps (implementation will wait your approval):
1. Implement backend id_token verification in `/signin-google` and persist `provider_sub`.
2. Change mobile `authApi.signInGoogle` to send `id_token`, update `authStore` to merge history on login.
3. Run device tests on iOS and adjust `app.config.ts` if needed.

-- end
