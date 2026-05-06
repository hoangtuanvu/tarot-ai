# Tarot Web → Mobile Design Port

**Date:** 2026-04-19  
**Approach:** Mobile-native — màu sắc & gradient giống hệt web, layout tối ưu touch  
**Scope:** 4 files — `tarot.tsx`, `reading.tsx`, `result.tsx`, `FlipCard.tsx`

---

## Design Tokens (từ web)

### Gradients theo Position (Card)
| Position | Back pattern emoji | Front gradient |
|----------|--------------------|----------------|
| past     | 🌙                 | `#E6DFEF → #F0EBF5` |
| present  | ⭐                 | `#C9E5E9 → #DCF0F2` |
| future   | ✨                 | `#FBE7D5 → #F9F5F1` |
| default  | ✦                  | `#E9DFD2 → #F9F5F1` |

### Guidance Section Gradients
| Section | Background | Border |
|---------|-----------|--------|
| Recommendations | `#C5B8E0 → #E8DFF5` | `rgba(160,135,198,0.35)` |
| Cautions | `#FFCFC9 → #FFE5E0` | `rgba(255,160,150,0.3)` |
| Energy Alignment | `#9FD8D6 → #D4F1EF` | `rgba(118,209,204,0.35)` |

### Màu chính
- Deep purple: `#2D2438`
- Medium purple: `#5D4E75`
- Accent: `#8B7AA8`
- CTA button: `#8B4BD9`
- Position badge: `#D4C5E8 → #B8E5E8`
- Healing message: `#FADADD → #FEFDFB`, border-left `#F4A896`
- Question card: `#FFE5EC → #FFF5E6`

---

## File 1: `mobile/app/(tabs)/tarot.tsx` — Thay đổi nhỏ

### Hero section
- Badge pill: `backgroundColor: 'rgba(230,223,239,0.75)'`, `color: '#5D4E75'` ✓ (đã đúng, verify)
- Title: Lora_600SemiBold, fontSize 36, `color: '#2D2438'` ✓
- Subtitle: `color: '#5D4E75'` ✓
- Glyph ✦: animate breathe, `color: '#8B7AA8'` ✓

### SpreadListCard
- Arrow chevron: `color: '#8B7AA8'`
- AI/badge pill: gradient `linear #D4C5E8 → #B8E5E8`, text `#3A2F52`

### Question card (HealingCard)
- Background: `rgba(255,255,255,0.86)` ✓
- CTA button: `#8B4BD9` ✓

---

## File 2: `mobile/app/tarot/reading.tsx` — Rất nhỏ

Reading screen đã gần khớp web. Verify:
- Suggestion card selected state: `rgba(230,223,239,0.42)` + border `#8B7AA8` ✓
- Draw cards button: `#8B4BD9` ✓
- Char count hint: `color: '#8B7AA8'`

Không cần thay đổi nếu verify pass.

---

## File 3: `mobile/app/tarot/result.tsx` — Thay đổi lớn

### ① Question card (thêm mới ở đầu)
```
background: linear #FFE5EC → #FFF5E6
borderRadius: 16
padding: 12 14
borderWidth: 1, borderColor: rgba(74,74,74,0.1)
Label: "CÂU HỎI CỦA BẠN", fontSize 9, uppercase, color #7A7A7A
Question text: fontSize 13, color #2D2438
```

### ② Card front (face-down) trong FlipCard
Thay `getPositionCardBackground()` → dùng `TarotCardBack` component (xem FlipCard.tsx bên dưới)

### ③ Card revealed — thêm position badge
```
<View style={{ alignItems: 'center', marginBottom: 10 }}>
  <View style={{ 
    background: linear #D4C5E8 → #B8E5E8,
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5,
    boxShadow: 0 4px 12px rgba(160,135,198,0.4)
  }}>
    <Text>✨ {card.position}</Text>
  </View>
</View>
```

### ④ Healing message — đổi style
```
Từ: backgroundColor: 'rgba(201,229,233,0.20)'
Sang: 
  background: linear #FADADD → #FEFDFB
  borderLeftWidth: 4
  borderLeftColor: '#F4A896'
  borderRadius: 12
  fontStyle: 'italic'
  textAlign: 'center'
```

### ⑤ Recommendations section — thay HealingCard bằng LinearGradient wrapper
```tsx
// Không dùng HealingCard (chỉ support backgroundColor), dùng LinearGradient trực tiếp:
<LinearGradient
  colors={['#C5B8E0', '#E8DFF5']}
  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
  style={{ borderRadius: 16, borderWidth: 2, borderColor: 'rgba(160,135,198,0.35)', padding: 14 }}
>
  <Text style={{ color: '#5D4E75', ... }}>KHUYẾN NGHỊ</Text>
  {recommendations.map(...)}
</LinearGradient>
```

### ⑥ Cautions section — thay HealingCard bằng LinearGradient wrapper
```tsx
<LinearGradient
  colors={['#FFCFC9', '#FFE5E0']}
  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
  style={{ borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,160,150,0.3)', padding: 14 }}
>
  <Text style={{ color: '#5D5B7E', ... }}>LƯU Ý</Text>
  {cautions.map(...)}
</LinearGradient>
```

### ⑦ Energy alignment — tách riêng khỏi synthesis card
- Hiện tại: hiển thị `energy_alignment` bên trong synthesis card
- Sau khi sửa: render thành section riêng bên dưới cautions
```tsx
<LinearGradient
  colors={['#9FD8D6', '#D4F1EF']}
  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
  style={{ borderRadius: 16, borderWidth: 2, borderColor: 'rgba(118,209,204,0.35)', padding: 14 }}
>
  <Text style={{ fontSize: 9, textTransform: 'uppercase', color: '#2D2438' }}>NĂNG LƯỢNG VŨ TRỤ</Text>
  <Text style={{ fontStyle: 'italic', color: '#2D2438' }}>{energy_alignment}</Text>
</LinearGradient>
```

**Note:** `LinearGradient` từ `expo-linear-gradient` — đã có trong project (dùng trong GradientScreen). Import: `import { LinearGradient } from 'expo-linear-gradient'`.

---

## File 4: `mobile/components/FlipCard.tsx` — Thay đổi trung bình

### Thêm props
```typescript
interface FlipCardProps {
  front?: React.ReactNode;  // optional khi position được cung cấp
  back: React.ReactNode;
  onFlipComplete?: () => void;
  style?: ViewStyle;
  // NEW:
  position?: 'past' | 'present' | 'future';
  positionLabel?: string;
}
```

### TarotCardBack — inline component trong FlipCard.tsx
Render mặt sau (face-down) với:
- Background gradient `#E9DFD2 → #F9F5F1` (dùng LinearGradient)
- Border: `2px solid rgba(201,229,233,0.3)`
- Pattern grid: 3×3 View, mỗi ô render emoji theo position, opacity 0.15
- Center: 🌿 fontSize 32 + positionLabel text bên dưới
- Bottom: "Nhấn để lật" italic hint

### Emoji pattern mapping
```typescript
const POSITION_PATTERN = {
  past: '🌙',
  present: '⭐',
  future: '✨',
  default: '✦',
}
```

### Khi `position` và `positionLabel` được truyền vào
- FlipCard render `TarotCardBack` thay vì `front` prop cho mặt sau
- `front` prop vẫn giữ nguyên cho các use case không có position

### Cập nhật result.tsx gọi FlipCard
```tsx
<FlipCard
  position={getCardPosition(card.position, idx)}  // helper fn
  positionLabel={card.position || String(idx + 1)}
  onFlipComplete={() => handleCardFlip(card, idx)}
  back={<RevealedCardContent card={card} />}
  // front omitted — FlipCard tự render TarotCardBack khi có position
/>
```

**Helper:**
```typescript
function getCardPosition(pos?: string, idx?: number): 'past'|'present'|'future'|undefined {
  const n = (pos || '').toLowerCase();
  if (n.includes('quá khứ') || n.includes('past') || idx === 0) return 'past';
  if (n.includes('hiện tại') || n.includes('present') || idx === 1) return 'present';
  if (n.includes('tương lai') || n.includes('future') || idx === 2) return 'future';
  return undefined;
}
```

---

## Dependencies

- `expo-linear-gradient` — đã có trong project (dùng trong GradientScreen)
- `react-native-reanimated` — đã có (dùng trong FlipCard)
- Không cần thêm package mới

## Order thực hiện

1. `FlipCard.tsx` — thêm position prop + TarotCardBack
2. `result.tsx` — 7 thay đổi styling, cập nhật FlipCard call
3. `tarot.tsx` — verify + small color fixes
4. `reading.tsx` — verify only
