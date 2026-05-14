/**
 * Vietnamese card name mapping for the Rider-Waite-Smith tarot cards.
 * Keys are the English card names stored in the database.
 *
 * NOTE: Only the Major Arcana have well-established Vietnamese translations
 * in the local tarot community. Minor Arcana suit translations vary widely
 * (e.g. Wands → "Gậy" / "Đũa" / "Quyền trượng"), so we intentionally keep
 * the English names for those to avoid mistranslations. See user feedback
 * 2026-05-14: "Đũa" was reported as incorrect for Wands; falling back to
 * English is preferred over an inaccurate translation.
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

  // ── Minor Arcana ──────────────────────────────────────────────────────────
  // Intentionally left untranslated — see note above. Fall through to English.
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
