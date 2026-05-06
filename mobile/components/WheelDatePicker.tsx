/**
 * WheelDatePicker — pure React Native date picker, no native modules required.
 *
 * Uses ScrollView with snapToInterval for reliable, smooth drum-roll behaviour.
 * Opening the picker re-syncs all three columns to the current `value` prop.
 * Selecting a date calls `onConfirm(dateString)` with "YYYY-MM-DD" format.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Calendar } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const ITEM_H = 48;   // height of each item cell
const VISIBLE = 5;   // visible rows (odd → middle = selected)
const COL_H = ITEM_H * VISIBLE;
const PAD = ITEM_H * Math.floor(VISIBLE / 2); // top/bottom padding = 2 items

// ─── Helpers ──────────────────────────────────────────────────────────────────

function range(start: number, end: number): number[] {
  const arr: number[] = [];
  for (let i = start; i <= end; i++) arr.push(i);
  return arr;
}

function daysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseDateString(s: string): { day: number; month: number; year: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || year < 1900) return null;
  return { day, month, year };
}

/** Format YYYY-MM-DD → human-readable (e.g. "15 / 05 / 1990") */
function formatDisplayDate(s: string, locale: string): string {
  const p = parseDateString(s);
  if (!p) return s;
  try {
    const d = new Date(p.year, p.month - 1, p.day);
    return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
  }
}

// ─── Single wheel column ──────────────────────────────────────────────────────

interface WheelColumnProps {
  items: number[];
  selectedIndex: number;
  onScrollEnd: (index: number) => void;
  formatItem: (v: number) => string;
  colors: ReturnType<typeof useTheme>['colors'];
  /** External trigger: increment this to force scroll to selectedIndex */
  scrollTick: number;
}

function WheelColumn({ items, selectedIndex, onScrollEnd, formatItem, colors, scrollTick }: WheelColumnProps) {
  const svRef = useRef<ScrollView>(null);

  const scrollTo = useCallback(
    (idx: number, animated: boolean) => {
      const y = Math.max(0, idx) * ITEM_H;
      svRef.current?.scrollTo({ y, animated });
    },
    [],
  );

  // Scroll when selection externally changes (e.g. on open)
  useEffect(() => {
    const t = setTimeout(() => scrollTo(selectedIndex, false), 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollTick]);

  const handleScrollEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      const raw = e.nativeEvent.contentOffset.y;
      const idx = Math.round(raw / ITEM_H);
      const clamped = Math.max(0, Math.min(idx, items.length - 1));
      // Snap precisely
      scrollTo(clamped, false);
      onScrollEnd(clamped);
    },
    [items.length, onScrollEnd, scrollTo],
  );

  return (
    <View style={styles.column}>
      {/* Highlight band */}
      <View
        pointerEvents="none"
        style={[
          styles.highlight,
          { backgroundColor: colors.goldLight, borderColor: colors.goldBorder },
        ]}
      />
      {/* Fade top */}
      <View pointerEvents="none" style={[styles.fadeTop, { backgroundColor: colors.modalBg }]} />
      {/* Fade bottom */}
      <View pointerEvents="none" style={[styles.fadeBot, { backgroundColor: colors.modalBg }]} />

      <ScrollView
        ref={svRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.98}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        contentContainerStyle={{ paddingVertical: PAD }}
        scrollEventThrottle={16}
      >
        {items.map((item, idx) => {
          const dist = Math.abs(idx - selectedIndex);
          const isSelected = dist === 0;
          const opacity = isSelected ? 1 : dist === 1 ? 0.5 : 0.22;
          const fontSize = isSelected ? FontSizes.bodyLg + 2 : FontSizes.body;
          return (
            <Pressable
              key={item}
              style={styles.itemCell}
              onPress={() => {
                onScrollEnd(idx);
                scrollTo(idx, true);
              }}
            >
              <Text
                style={[
                  styles.itemText,
                  {
                    color: isSelected ? colors.goldAccent : colors.textSecondary,
                    fontWeight: isSelected ? '700' : '400',
                    fontSize,
                    opacity,
                  },
                ]}
              >
                {formatItem(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface WheelDatePickerProps {
  value: string;             // YYYY-MM-DD
  onConfirm: (date: string) => void;
  placeholder?: string;
  minYear?: number;
  maxYear?: number;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function WheelDatePicker({
  value,
  onConfirm,
  placeholder,
  minYear = 1930,
  maxYear = new Date().getFullYear() - 1,
  style,
  inputStyle,
}: WheelDatePickerProps) {
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'vi' ? 'vi-VN' : 'en-US';
  const [open, setOpen] = useState(false);

  // Derived from value prop
  const parsed = parseDateString(value);
  const fallback = { day: 1, month: 1, year: 1990 };
  const init = parsed ?? fallback;

  // Internal picker state (controlled on open)
  const [day, setDay] = useState(init.day);
  const [month, setMonth] = useState(init.month);
  const [year, setYear] = useState(init.year);
  // Tick increments whenever we want columns to re-scroll to current selection
  const [scrollTick, setScrollTick] = useState(0);

  const years = range(minYear, maxYear).reverse(); // newest first
  const months = range(1, 12);
  const maxDay = daysInMonth(month, year);
  const days = range(1, maxDay);

  const safeDay = Math.min(day, maxDay);
  const dayIndex = safeDay - 1;                        // days array is 1-based at index 0
  const monthIndex = month - 1;
  const yearIndex = years.indexOf(year);

  const displayLabel = parsed
    ? formatDisplayDate(value, locale)
    : placeholder ?? t('cosmos.datePicker.title', 'Chọn ngày sinh');

  const handleOpen = () => {
    const p = parseDateString(value);
    if (p) {
      setDay(p.day);
      setMonth(p.month);
      setYear(p.year);
    } else {
      setDay(fallback.day);
      setMonth(fallback.month);
      setYear(fallback.year);
    }
    setScrollTick((n) => n + 1);
    setOpen(true);
  };

  const handleConfirm = () => {
    const d = Math.min(safeDay, daysInMonth(month, year));
    onConfirm(`${year}-${pad2(month)}-${pad2(d)}`);
    setOpen(false);
  };

  const handleDayScroll = useCallback((idx: number) => {
    setDay(days[idx] ?? 1);
  }, [days]);

  const handleMonthScroll = useCallback((idx: number) => {
    setMonth(idx + 1);
  }, []);

  const handleYearScroll = useCallback((idx: number) => {
    setYear(years[idx] ?? years[0]);
  }, [years]);

  return (
    <>
      <Pressable
        onPress={handleOpen}
        style={({ pressed }) => [
          styles.trigger,
          {
            borderColor: parsed ? colors.goldBorder : colors.border,
            backgroundColor: colors.cardBg,
            opacity: pressed ? 0.8 : 1,
          },
          style,
        ]}
        accessibilityRole="button"
        accessibilityLabel={displayLabel}
      >
        <Calendar
          color={parsed ? colors.goldAccent : colors.textMuted}
          size={18}
          strokeWidth={1.8}
        />
        <Text
          style={[
            styles.triggerText,
            { color: parsed ? colors.textPrimary : colors.textMuted },
            inputStyle,
          ]}
        >
          {displayLabel}
        </Text>
        {parsed ? (
          <View style={[styles.dateBadge, { backgroundColor: colors.goldLight }]}>
            <Text style={[styles.dateBadgeText, { color: colors.goldAccent }]}>✓</Text>
          </View>
        ) : null}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: 'rgba(0,0,0,0.55)' }]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.sheet, { backgroundColor: colors.modalBg }]}
          >
            {/* Handle */}
            <View style={[styles.handle, { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)' }]} />

            {/* Header */}
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <Pressable
                onPress={() => setOpen(false)}
                hitSlop={12}
                style={styles.headerHit}
              >
                <Text style={[styles.headerBtn, { color: colors.textMuted }]}>
                  {t('cosmos.edit.cancel')}
                </Text>
              </Pressable>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                {t('cosmos.datePicker.title', 'Chọn ngày sinh')}
              </Text>
              <Pressable onPress={handleConfirm} hitSlop={12} style={styles.headerHit}>
                <Text style={[styles.headerBtn, { color: colors.goldAccent, fontWeight: '700' }]}>
                  {t('cosmos.datePicker.done', 'Xong')}
                </Text>
              </Pressable>
            </View>

            {/* Column labels */}
            <View style={styles.labels}>
              <Text style={[styles.labelText, { color: colors.textMuted }]}>
                {t('cosmos.datePicker.day', 'Ngày')}
              </Text>
              <Text style={[styles.labelText, { color: colors.textMuted }]}>
                {t('cosmos.datePicker.month', 'Tháng')}
              </Text>
              <Text style={[styles.labelText, { color: colors.textMuted }]}>
                {t('cosmos.datePicker.year', 'Năm')}
              </Text>
            </View>

            {/* Three wheels */}
            <View style={styles.wheels}>
              <WheelColumn
                items={days}
                selectedIndex={dayIndex}
                onScrollEnd={handleDayScroll}
                formatItem={pad2}
                colors={colors}
                scrollTick={scrollTick}
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <WheelColumn
                items={months}
                selectedIndex={monthIndex}
                onScrollEnd={handleMonthScroll}
                formatItem={pad2}
                colors={colors}
                scrollTick={scrollTick}
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <WheelColumn
                items={years}
                selectedIndex={Math.max(0, yearIndex)}
                onScrollEnd={handleYearScroll}
                formatItem={(v) => String(v)}
                colors={colors}
                scrollTick={scrollTick}
              />
            </View>

            {/* Preview row */}
            <View style={[styles.previewRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.previewText, { color: colors.goldAccent }]}>
                {pad2(safeDay)}/{pad2(month)}/{year}
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const FADE_H = ITEM_H * 1.5;

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  triggerText: {
    fontSize: FontSizes.body,
    flex: 1,
  },
  dateBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerHit: {
    minWidth: 60,
  },
  sheetTitle: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
  headerBtn: {
    fontSize: FontSizes.body,
  },
  labels: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: 4,
  },
  labelText: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSizes.caption,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  wheels: {
    flexDirection: 'row',
    height: COL_H,
    paddingHorizontal: Spacing.lg,
  },
  column: {
    flex: 1,
    height: COL_H,
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    top: ITEM_H * 2,       // centre of the 5-item window
    left: 4,
    right: 4,
    height: ITEM_H,
    borderRadius: Radius.sm,
    borderWidth: 1,
    zIndex: 1,
    pointerEvents: 'none',
  },
  fadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: FADE_H,
    zIndex: 2,
    opacity: 0.72,
    pointerEvents: 'none',
  },
  fadeBot: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: FADE_H,
    zIndex: 2,
    opacity: 0.72,
    pointerEvents: 'none',
  },
  itemCell: {
    height: ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    lineHeight: ITEM_H,
    letterSpacing: 0.3,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: Spacing.sm,
    alignSelf: 'stretch',
  },
  previewRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  previewText: {
    fontSize: FontSizes.bodyLg,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
