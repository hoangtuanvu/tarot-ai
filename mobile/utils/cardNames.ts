/**
 * Vietnamese card name mapping for the 78 Rider-Waite-Smith tarot cards.
 * Keys are the English card names stored in the database.
 */
const CARD_NAMES_VI: Record<string, string> = {
  // ── Major Arcana ──────────────────────────────────────────────────────────
  'The Fool': 'Kẻ Ngốc',
  'The Magician': 'Nhà Ảo Thuật',
  'The High Priestess': 'Nữ Tư Tế',
  'The Empress': 'Nữ Hoàng',
  'The Emperor': 'Hoàng Đế',
  'The Hierophant': 'Giáo Hoàng',
  'The Lovers': 'Đôi Tình Nhân',
  'The Chariot': 'Cỗ Xe Chiến',
  'Strength': 'Sức Mạnh',
  'The Hermit': 'Ẩn Sĩ',
  'Wheel of Fortune': 'Bánh Xe Số Phận',
  'Justice': 'Công Lý',
  'The Hanged Man': 'Người Bị Treo',
  'Death': 'Cái Chết',
  'Temperance': 'Điều Độ',
  'The Devil': 'Ác Quỷ',
  'The Tower': 'Tòa Tháp',
  'The Star': 'Ngôi Sao',
  'The Moon': 'Mặt Trăng',
  'The Sun': 'Mặt Trời',
  'Judgement': 'Phán Xét',
  'The World': 'Thế Giới',

  // ── Wands (Đũa) ───────────────────────────────────────────────────────────
  'Ace of Wands': 'Át Đũa',
  'Two of Wands': 'Hai Đũa',
  'Three of Wands': 'Ba Đũa',
  'Four of Wands': 'Bốn Đũa',
  'Five of Wands': 'Năm Đũa',
  'Six of Wands': 'Sáu Đũa',
  'Seven of Wands': 'Bảy Đũa',
  'Eight of Wands': 'Tám Đũa',
  'Nine of Wands': 'Chín Đũa',
  'Ten of Wands': 'Mười Đũa',
  'Page of Wands': 'Tiểu Đồng Đũa',
  'Knight of Wands': 'Hiệp Sĩ Đũa',
  'Queen of Wands': 'Nữ Hoàng Đũa',
  'King of Wands': 'Vua Đũa',

  // ── Cups (Chén) ───────────────────────────────────────────────────────────
  'Ace of Cups': 'Át Chén',
  'Two of Cups': 'Hai Chén',
  'Three of Cups': 'Ba Chén',
  'Four of Cups': 'Bốn Chén',
  'Five of Cups': 'Năm Chén',
  'Six of Cups': 'Sáu Chén',
  'Seven of Cups': 'Bảy Chén',
  'Eight of Cups': 'Tám Chén',
  'Nine of Cups': 'Chín Chén',
  'Ten of Cups': 'Mười Chén',
  'Page of Cups': 'Tiểu Đồng Chén',
  'Knight of Cups': 'Hiệp Sĩ Chén',
  'Queen of Cups': 'Nữ Hoàng Chén',
  'King of Cups': 'Vua Chén',

  // ── Swords (Kiếm) ─────────────────────────────────────────────────────────
  'Ace of Swords': 'Át Kiếm',
  'Two of Swords': 'Hai Kiếm',
  'Three of Swords': 'Ba Kiếm',
  'Four of Swords': 'Bốn Kiếm',
  'Five of Swords': 'Năm Kiếm',
  'Six of Swords': 'Sáu Kiếm',
  'Seven of Swords': 'Bảy Kiếm',
  'Eight of Swords': 'Tám Kiếm',
  'Nine of Swords': 'Chín Kiếm',
  'Ten of Swords': 'Mười Kiếm',
  'Page of Swords': 'Tiểu Đồng Kiếm',
  'Knight of Swords': 'Hiệp Sĩ Kiếm',
  'Queen of Swords': 'Nữ Hoàng Kiếm',
  'King of Swords': 'Vua Kiếm',

  // ── Pentacles / Coins (Tiền) ──────────────────────────────────────────────
  'Ace of Pentacles': 'Át Tiền',
  'Two of Pentacles': 'Hai Tiền',
  'Three of Pentacles': 'Ba Tiền',
  'Four of Pentacles': 'Bốn Tiền',
  'Five of Pentacles': 'Năm Tiền',
  'Six of Pentacles': 'Sáu Tiền',
  'Seven of Pentacles': 'Bảy Tiền',
  'Eight of Pentacles': 'Tám Tiền',
  'Nine of Pentacles': 'Chín Tiền',
  'Ten of Pentacles': 'Mười Tiền',
  'Page of Pentacles': 'Tiểu Đồng Tiền',
  'Knight of Pentacles': 'Hiệp Sĩ Tiền',
  'Queen of Pentacles': 'Nữ Hoàng Tiền',
  'King of Pentacles': 'Vua Tiền',
};

/**
 * Returns the Vietnamese name for a card, or the original English name if not found.
 */
export function getCardNameVi(englishName: string): string {
  return CARD_NAMES_VI[englishName] ?? englishName;
}

/**
 * Returns the localised card name based on the current language.
 */
export function getCardName(englishName: string, language: string): string {
  if (language.startsWith('vi')) {
    return getCardNameVi(englishName);
  }
  return englishName;
}
