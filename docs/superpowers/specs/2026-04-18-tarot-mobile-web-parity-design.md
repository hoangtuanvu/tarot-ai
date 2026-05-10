# Tarot Mobile — Web Parity Design

**Date**: 2026-04-18  
**Branch**: feature/mobile-app-phase1  
**Scope**: 3 màn hình — `tarot.tsx`, `reading.tsx`, `result.tsx`  
**Visual tone**: Warm & Light (giữ palette #D4C5E8 → #B8E5E8, không dark mode riêng)

---

## Mục tiêu

Đưa mobile Tarot lên ngang bằng web về tính năng và cảm giác trải nghiệm. Mobile hiện tại đã có đủ logic (flip card, clarification, share) nhưng thiếu atmosphere, card quá nhỏ, và flow còn rời rạc.

---

## Flow sau khi redesign

```
tarot.tsx (Landing)
  ├─ Gõ câu hỏi → "Gợi ý trải bài" → reading.tsx (AI spreads)
  └─ Chọn spread tĩnh → reading.tsx (confirm)
         ↓
  reading.tsx (Spread Confirmation)
  └─ Hiển thị câu hỏi + spread đã chọn/AI-suggested + positions → "Rút bài"
         ↓
  result.tsx (Reading Result)
  ├─ Synthesis card (top)
  ├─ Cards (flip to reveal, 180px height)
  ├─ Recommendations / Cautions / Energy Alignment
  ├─ Clarification section
  └─ Share + New Reading actions
```

---

## Màn hình 1 — `tarot.tsx` (Landing)

### Layout
- **Hero section**: Tag `✦ T A R O T ✦` (uppercase, letter-spacing), emoji 🔮 với breathing animation (scale 1→1.08→1, 3s loop), title "Bài Tarot hôm nay" (Lora italic), subtitle.
- **Question input card**: Glass card (rgba white 0.65, blur 8px), label, TextInput multiline, button "✨ Gợi ý trải bài phù hợp" → gọi `agentApi.suggestSpreads()` → navigate to reading.tsx với question + AI spreads.
- **Spreads section**: Title "hoặc chọn trải bài", danh sách 5 spreads với icon + name + description. Tap trực tiếp → navigate to reading.tsx với spread đã chọn.

### 5 Spreads (tăng từ 3)
| ID | Icon | Tên | Mô tả |
|---|---|---|---|
| `single` | 🌙 | 1 lá · Thông điệp ngày | Một thông điệp sâu sắc cho hôm nay |
| `three_card` | ⚡ | 3 lá · Hiện tại / Thử thách / Hướng đi | Nhìn rõ tình huống & con đường phía trước |
| `five_card` | 🌟 | 5 lá · Toàn cảnh | Quá khứ → Hiện tại → Tương lai + Nguyên nhân & Giải pháp |
| `clarity_three` | 💫 | 3 lá · Làm rõ thông điệp | Bản chất / Hành động / Kết quả |
| `action_three` | 🎯 | 3 lá · Hành động cụ thể | Cản trở / Hỗ trợ / Bước tiếp |

### Component thay đổi
- **`TarotCardFan`** bị thay thế bằng `SpreadListCard` component mới — hiển thị spread dạng list row (icon + name + desc) thay vì fan animation.
- TarotCardFan có thể giữ lại như visual decoration phía trên nếu muốn.

---

## Màn hình 2 — `reading.tsx` (Spread Confirmation)

### Mục đích mới
Refocus: không còn là nơi nhập câu hỏi — thay vào đó là màn hình **confirm spread + show AI reasoning**.

### Layout
- **Back button** + title "Chọn trải bài"
- **Question card**: Hiển thị lại câu hỏi (readonly, glass card)
- **AI suggested spreads** (nếu vào từ AI flow): Tiêu đề "✨ Vũ trụ gợi ý cho bạn", danh sách spread cards với:
  - Tên spread + mô tả
  - AI reason (italic, muted color)
  - Positions chips
  - Selected state (border accent)
- **Static spread** (nếu vào từ chọn tĩnh): Hiển thị spread đã chọn confirmed
- **Button**: "🃏 Rút bài ngay" → gọi `agentApi.query()` → navigate to result.tsx

### Navigation params
`reading.tsx` nhận params: `{ question?: string, spread?: string, suggestedSpreads?: string (JSON) }`

---

## Màn hình 3 — `result.tsx` (Reading Result)

### Thay đổi lớn nhất

#### Synthesis section — lên đầu trang
Hiện tại `energy_alignment` bị đẩy xuống cuối. Sau redesign:
- **Synthesis card** ngay dưới header: glass card với border-left accent, label "✨ THÔNG ĐIỆP TỔNG QUAN", text Lora italic.
- Nếu `isGuidanceLoading`: hiển thị loading spinner (spinning ring + 🔮 center + 3 bounce dots) — như web.

#### Card display — tăng từ 120px → 180px
Mỗi card section gồm:
1. **Position label**: uppercase, muted, letter-spacing — `☽ VỊ TRÍ 1 — Hiện tại`
2. **FlipCard** (height 180px):
   - Front: gradient background nhẹ + glyph ✦ + hint "Chạm để lật bài"
   - Back: card image (height 140px, border-radius 10), card name (accent color, bold), orientation label, reading text, healing message (tím nhạt, italic, bordered)
3. Healing message: `card.healingMessage` nếu có từ backend, hiển thị với icon 💜 và background `accentSubtle`

#### Recommendations / Cautions
Giữ nguyên logic, cải thiện visual: dùng bullet icons thay vì `•`.

#### Clarification section — gom lại
Thay vì chips rời + spread cards riêng, gom vào một `HealingCard`:
- Title "💬 Hỏi thêm vũ trụ"
- Question chips (scrollable row nếu nhiều)
- Nếu đã chọn question: hiện spread suggestions bên dưới
- Button "✨ Hỏi thêm với trải bài mới"

#### Action buttons — side by side
```
[ ↗ Chia sẻ ]  [ 🔮 Bài mới ]
```
Thay vì stacked vertical.

---

## Loading Spinner Component (mới)

Component `TarotLoadingSpinner` dùng chung cho reading và result screens:
- Outer ring: `conic-gradient` xoay liên tục (3s)
- Inner circle: màu background
- Center: emoji 🔮 với gentle pulse
- Text: "Đang phân tích..." + subtitle italic mờ
- 3 bounce dots bên dưới

---

## Components thay đổi / mới

| Component | Trạng thái | Mô tả |
|---|---|---|
| `SpreadListCard` | **Mới** | Spread row với icon + name + desc + optional AI reason |
| `TarotLoadingSpinner` | **Mới** | Spinning ring loader cho AI calls |
| `TarotCardFan` | Kept/Optional | Có thể giữ làm decoration |
| `FlipCard` | Enhanced | Tăng height prop support, thêm position label slot |

---

## API & Data

Không thay đổi API calls. Chỉ thay đổi cách hiển thị data trả về.

- `agentApi.suggestSpreads(question)` → `{ spreads: SuggestedSpread[] }` — đã có
- `agentApi.query({ question, spread, spread_id })` → cards + session_id — đã có
- `agentApi.revealCard(sessionId, cardId)` → card detail với `healingMessage` nếu backend trả về
- `agentApi.finalize(sessionId)` → `{ recommendations, cautions, energy_alignment, reading_id }` — đã có
- `agentApi.suggestClarifyQuestions` / `suggestClarifySpreads` — đã có

---

## Translations cần thêm

Trong `mobile/i18n/locales/en.ts` và `vi.ts`, thêm:

```ts
tarot: {
  // Existing keys kept...
  fiveCard: '5 lá · Toàn cảnh',
  fiveCardDesc: 'Quá khứ → Hiện tại → Tương lai + Nguyên nhân & Giải pháp',
  clarityThree: '3 lá · Làm rõ thông điệp',
  clarityThreeDesc: 'Bản chất / Hành động / Kết quả',
  actionThree: '3 lá · Hành động cụ thể',
  actionThreeDesc: 'Cản trở / Hỗ trợ / Bước tiếp',
  questionPlaceholderLanding: 'Ví dụ: "Tôi nên làm gì về mối quan hệ này?"',
  suggestSpreadsBtn: '✨ Gợi ý trải bài phù hợp',
  orChooseSpread: 'hoặc chọn trải bài',
  chooseSpreadTitle: 'Chọn trải bài',
  yourQuestion: 'CÂU HỎI CỦA BẠN',
  universesuggests: '✨ Vũ trụ gợi ý cho bạn',
  drawCardsBtn: '🃏 Rút bài ngay',
  synthesisTitle: '✨ THÔNG ĐIỆP TỔNG QUAN',
  positionLabel: 'VỊ TRÍ {{n}} — {{name}}',
  tapToReveal: 'Chạm để lật bài',
  healingMessage: 'Thông điệp chữa lành',
  askMore: '💬 Hỏi thêm vũ trụ',
  askMoreBtn: '✨ Hỏi thêm với trải bài mới',
  shareBtn: '↗ Chia sẻ',
  loadingAnalyzing: 'Đang phân tích câu hỏi...',
  loadingEnergizing: 'Vũ trụ đang lắng nghe...',
}
```

---

## Out of scope

- Reading history trong Profile screen (separate task)
- Share image đẹp / TarotShareScreen mobile (separate task)
- Dark mode Tarot-specific theming
- Community post từ Tarot result
