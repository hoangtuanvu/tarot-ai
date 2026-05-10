# Mobile Web-Vibe Redesign and Backend Connectivity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the mobile app to match the web visual vibe, add Journal/Gratitude/Numerology/Articles mobile flows, and fully validate backend-mobile connectivity with EN/VI i18n parity.

**Architecture:** Build a small mobile design system first (tokens + reusable UI primitives), then migrate screen-by-screen to the new system, then add missing screens and route wiring, and finally run comprehensive connectivity and validation checks. Keep backend contract unchanged and consume existing endpoints.

**Tech Stack:** Expo Router, React Native, TypeScript, Zustand, React Query, i18next, Axios, FastAPI backend.

---

## File Structure Map

### Create
- `mobile/components/GradientScreen.tsx` - shared gradient page wrapper
- `mobile/components/HealingCard.tsx` - reusable card primitive
- `mobile/components/HealingButton.tsx` - reusable button primitive
- `mobile/components/SectionHeader.tsx` - reusable section title row
- `mobile/components/EmotionChip.tsx` - reusable selectable emotion chip
- `mobile/app/(tabs)/journal.tsx` - journal tab screen
- `mobile/app/(tabs)/gratitude.tsx` - gratitude tab screen
- `mobile/app/numerology/index.tsx` - numerology sub-screen
- `mobile/app/articles/index.tsx` - articles list shell
- `mobile/app/articles/[id].tsx` - article detail shell

### Modify
- `mobile/constants/theme.ts` - web-aligned tokens and gradients
- `mobile/app/_layout.tsx` - font loading (Plus Jakarta Sans + Lora) and stack entries
- `mobile/app/(tabs)/_layout.tsx` - 5-tab structure and icons
- `mobile/app/(tabs)/home.tsx` - redesign and quick actions
- `mobile/app/(tabs)/tarot.tsx` - redesign with new components
- `mobile/app/(tabs)/profile.tsx` - redesign + numerology entry
- `mobile/app/login.tsx` - redesign while preserving auth logic
- `mobile/app/tarot/reading.tsx` - redesign with primitives
- `mobile/app/tarot/result.tsx` - redesign with primitives
- `mobile/i18n/locales/en.ts` - new keys
- `mobile/i18n/locales/vi.ts` - matching new keys
- `mobile/README.md` - any required mobile runtime/config notes

### Verify (no permanent changes expected)
- `backend/app/main.py` and `backend/app/api/v1/*` - endpoint/cors contract sanity check only

---

### Task 1: Theme and Font Foundation

**Files:**
- Modify: `mobile/constants/theme.ts`
- Modify: `mobile/app/_layout.tsx`
- Test: `mobile` typecheck and app startup

- [ ] **Step 1: Add web-aligned tokens and gradients in theme**

```ts
// in constants/theme.ts
export const Gradients = {
  home: ['#E9DFD2', '#F9F5F1'],
  journal: ['#F9F5F1', '#EDE8E3', '#E8E3E0'],
  tarot: ['#D4C5E8', '#B8E5E8'],
  gratitude: ['#F9F5F1', '#FFEAE2'],
  profile: ['#E6DFEF', '#F0EBF5'],
} as const;
```

- [ ] **Step 2: Add Plus Jakarta Sans and Lora font loading in app layout**

```ts
const [fontsLoaded] = useFonts({
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  Lora_400Regular,
  Lora_500Medium,
  Lora_600SemiBold,
  Lora_700Bold,
});
```

- [ ] **Step 3: Verify compile/runtime baseline**

Run: `cd mobile && npx tsc --noEmit`
Expected: pass with no new errors

Run: `cd mobile && npx expo start --clear --non-interactive`
Expected: Metro starts successfully

- [ ] **Step 4: Commit**

```bash
git add mobile/constants/theme.ts mobile/app/_layout.tsx
git commit -m "feat(mobile): align theme tokens and fonts with web vibe"
```

---

### Task 2: Reusable UI Primitives

**Files:**
- Create: `mobile/components/GradientScreen.tsx`
- Create: `mobile/components/HealingCard.tsx`
- Create: `mobile/components/HealingButton.tsx`
- Create: `mobile/components/SectionHeader.tsx`
- Create: `mobile/components/EmotionChip.tsx`
- Test: `mobile` typecheck

- [ ] **Step 1: Add GradientScreen wrapper**

```tsx
export function GradientScreen({ colors, children }: { colors: string[]; children: React.ReactNode }) {
  return (
    <LinearGradient colors={colors as [string, string, ...string[]]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>{children}</SafeAreaView>
    </LinearGradient>
  );
}
```

- [ ] **Step 2: Add HealingCard and HealingButton primitives**

```tsx
export function HealingCard({ children, onPress }: Props) {
  const body = <View style={styles.card}>{children}</View>;
  return onPress ? <TouchableOpacity onPress={onPress}>{body}</TouchableOpacity> : body;
}
```

```tsx
export function HealingButton({ title, loading, ...props }: Props) {
  return <TouchableOpacity {...props}>{loading ? <ActivityIndicator /> : <Text>{title}</Text>}</TouchableOpacity>;
}
```

- [ ] **Step 3: Add SectionHeader and EmotionChip**

```tsx
export function SectionHeader({ title, actionLabel, onActionPress }: Props) { /* ... */ }
export function EmotionChip({ emoji, label, selected, onPress }: Props) { /* ... */ }
```

- [ ] **Step 4: Verify**

Run: `cd mobile && npx tsc --noEmit`
Expected: pass

- [ ] **Step 5: Commit**

```bash
git add mobile/components/GradientScreen.tsx mobile/components/HealingCard.tsx mobile/components/HealingButton.tsx mobile/components/SectionHeader.tsx mobile/components/EmotionChip.tsx
git commit -m "feat(mobile): add reusable web-vibe UI primitives"
```

---

### Task 3: Navigation Restructure (5 Tabs + Sub-Screens)

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`
- Create: `mobile/app/(tabs)/journal.tsx`
- Create: `mobile/app/(tabs)/gratitude.tsx`
- Modify: `mobile/app/_layout.tsx`

- [ ] **Step 1: Replace Reflect tab with Journal + Gratitude**

```tsx
<Tabs.Screen name="journal" ... />
<Tabs.Screen name="gratitude" ... />
```

- [ ] **Step 2: Register stack routes for numerology and articles**

```tsx
<Stack.Screen name="numerology/index" options={{ headerShown: false }} />
<Stack.Screen name="articles/index" options={{ headerShown: false }} />
<Stack.Screen name="articles/[id]" options={{ headerShown: false }} />
```

- [ ] **Step 3: Add base Journal and Gratitude screen scaffolds**

```tsx
export default function JournalScreen() { return <GradientScreen colors={Gradients.journal}>{/* ... */}</GradientScreen>; }
export default function GratitudeScreen() { return <GradientScreen colors={Gradients.gratitude}>{/* ... */}</GradientScreen>; }
```

- [ ] **Step 4: Verify**

Run: `cd mobile && npx tsc --noEmit`
Expected: pass

- [ ] **Step 5: Commit**

```bash
git add mobile/app/(tabs)/_layout.tsx mobile/app/_layout.tsx mobile/app/(tabs)/journal.tsx mobile/app/(tabs)/gratitude.tsx
git commit -m "feat(mobile): move to 5-tab structure with journal and gratitude"
```

---

### Task 4: Restyle Existing Screens Using Primitives

**Files:**
- Modify: `mobile/app/login.tsx`
- Modify: `mobile/app/(tabs)/home.tsx`
- Modify: `mobile/app/(tabs)/tarot.tsx`
- Modify: `mobile/app/tarot/reading.tsx`
- Modify: `mobile/app/tarot/result.tsx`
- Modify: `mobile/app/(tabs)/profile.tsx`

- [ ] **Step 1: Migrate login to gradient and shared components without changing auth behavior**

```tsx
<GradientScreen colors={Gradients.tarot}>
  <HealingCard>{/* existing google/apple/dev actions */}</HealingCard>
</GradientScreen>
```

- [ ] **Step 2: Migrate home/tarot/profile to GradientScreen + HealingCard + HealingButton**

```tsx
<SectionHeader title={t('home.dailyReading')} />
<HealingCard onPress={() => router.push('/(tabs)/tarot')}>...</HealingCard>
```

- [ ] **Step 3: Restyle tarot reading/result while preserving data flow and mutation logic**

```tsx
const mutation = useMutation({ mutationFn: () => agentApi.query({ question, spread }) });
```

- [ ] **Step 4: Verify**

Run: `cd mobile && npx tsc --noEmit`
Expected: pass

Run: `cd mobile && npm run lint`
Expected: pass or only pre-existing lint warnings

- [ ] **Step 5: Commit**

```bash
git add mobile/app/login.tsx mobile/app/(tabs)/home.tsx mobile/app/(tabs)/tarot.tsx mobile/app/tarot/reading.tsx mobile/app/tarot/result.tsx mobile/app/(tabs)/profile.tsx
git commit -m "feat(mobile): redesign core screens with web-aligned visual system"
```

---

### Task 5: Implement Journal, Gratitude, Numerology, and Articles Shell

**Files:**
- Modify: `mobile/app/(tabs)/journal.tsx`
- Modify: `mobile/app/(tabs)/gratitude.tsx`
- Create: `mobile/app/numerology/index.tsx`
- Create: `mobile/app/articles/index.tsx`
- Create: `mobile/app/articles/[id].tsx`

- [ ] **Step 1: Journal screen - create/list integration**

```tsx
const createMutation = useMutation({ mutationFn: journalApi.create, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['journal'] }) });
const { data } = useQuery({ queryKey: ['journal'], queryFn: () => journalApi.list() });
```

- [ ] **Step 2: Gratitude screen - create/list integration**

```tsx
const createMutation = useMutation({ mutationFn: gratitudeApi.create, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['gratitude'] }) });
```

- [ ] **Step 3: Numerology screen profile + daily integration**

```tsx
const profileQuery = useQuery({ queryKey: ['numerology', 'profile'], queryFn: () => numerologyApi.getProfile() });
const dailyQuery = useQuery({ queryKey: ['numerology', 'daily'], queryFn: () => numerologyApi.getDailyReading() });
```

- [ ] **Step 4: Articles shell screens (UI-only route placeholders)**

```tsx
router.push({ pathname: '/articles/[id]', params: { id: item.id } });
```

- [ ] **Step 5: Verify**

Run: `cd mobile && npx tsc --noEmit`
Expected: pass

- [ ] **Step 6: Commit**

```bash
git add mobile/app/(tabs)/journal.tsx mobile/app/(tabs)/gratitude.tsx mobile/app/numerology/index.tsx mobile/app/articles/index.tsx mobile/app/articles/[id].tsx
git commit -m "feat(mobile): add journal, gratitude, numerology, and article shell flows"
```

---

### Task 6: EN/VI i18n Coverage and Parity

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add all new translation keys in English**

```ts
journal: { title: 'Journal', ... }
gratitude: { title: 'Gratitude', ... }
numerology: { title: 'Numerology', ... }
articles: { title: 'Healing Guides', ... }
```

- [ ] **Step 2: Add exactly matching keys in Vietnamese**

```ts
journal: { title: 'Nhật Ký', ... }
gratitude: { title: 'Biết Ơn', ... }
numerology: { title: 'Thần Số Học', ... }
articles: { title: 'Bài Viết Chữa Lành', ... }
```

- [ ] **Step 3: Replace hardcoded labels in screens with `t(...)` calls**

```tsx
<Text>{t('journal.emptyState')}</Text>
```

- [ ] **Step 4: Verify parity**

Run: `cd mobile && node scripts/check-i18n-parity.mjs`
Expected: parity pass with equal key counts

- [ ] **Step 5: Commit**

```bash
git add mobile/i18n/locales/en.ts mobile/i18n/locales/vi.ts
# include any touched screens that replaced hardcoded strings
git commit -m "feat(i18n): add EN/VI translation coverage for new mobile flows"
```

---

### Task 7: Backend Connectivity Verification (Comprehensive)

**Files:**
- Modify if needed: `mobile/services/api.ts` (only if defects found)
- Verify: backend API availability and route behavior

- [ ] **Step 1: Confirm backend is running and API prefix is reachable**

Run:
```bash
curl -i http://localhost:6868/health
curl -i http://localhost:6868/api/v1/tarot-ai/decks/
```
Expected: 200 responses

- [ ] **Step 2: Verify auth header and language header behavior from mobile layer**

Run manual in-app checks for:
- authenticated request success
- unauthenticated request failure path handling
- 401 clears auth state

- [ ] **Step 3: Exercise key endpoints used by new screens**

- Journal create/list
- Gratitude create/list
- Numerology profile/daily
- Tarot query still functional

If helper scripts are required, use Python in `backend/venv`.

- [ ] **Step 4: Fix any discovered client integration defects and re-verify**

```ts
api.interceptors.response.use(r => r, async (error) => {
  if (error?.response?.status === 401) { /* clear auth */ }
  return Promise.reject(error);
});
```

- [ ] **Step 5: Commit (only if code changes were needed)**

```bash
git add mobile/services/api.ts
git commit -m "fix(mobile): harden backend connectivity error handling"
```

---

### Task 8: Final Validation, Docs, DB/Deployment Assessment

**Files:**
- Modify if needed: `mobile/README.md`
- Optional: deployment docs only if runtime steps changed

- [ ] **Step 1: Full mobile validation**

Run:
```bash
cd mobile && npx tsc --noEmit
cd mobile && npm run lint
cd mobile && node scripts/check-i18n-parity.mjs
```
Expected: all pass (or document pre-existing non-blocking issues)

- [ ] **Step 2: Runtime smoke checks**

- App boot
- Login path
- Tab navigation
- Journal create/list
- Gratitude create/list
- Numerology load
- Tarot reading end-to-end

- [ ] **Step 3: DB migration assessment**

Decision check:
- If only mobile UI + existing API usage changed, migration required = **No**.
- If backend schema changed (unexpected), add migration and document.

- [ ] **Step 4: Deployment impact assessment**

- If env vars or runtime startup changed, update README/deployment docs.
- Otherwise explicitly document: no deployment step changes required.

- [ ] **Step 5: Commit final docs/update (if changed)**

```bash
git add mobile/README.md
# include any deployment doc files touched
git commit -m "docs(mobile): update runtime and connectivity verification notes"
```

---

## Self-Review Checklist

- Spec coverage: all approved design sections mapped to tasks (design system, reusable components, screens, connectivity, i18n, validation).
- Placeholder scan: no TODO/TBD placeholders left.
- Type consistency: route names, i18n namespaces, and service usage are consistent with existing mobile architecture.

## Execution Notes

- Do not touch unrelated unstaged frontend locale work unless explicitly requested.
- Keep commits small and focused by task.
- Preserve existing working auth behavior while restyling login.
- If backend scripts are needed, use `backend/venv` as required.
