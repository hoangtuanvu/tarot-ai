import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { Shuffle } from 'lucide-react-native';

import { useTheme } from '../constants/ThemeContext';

type SpreadKey = 'single' | 'three_card' | 'daily';

const INITIAL_SPREADS: SpreadKey[] = ['single', 'three_card', 'daily'];

const CARD_ANGLES = [-18, -6, 6, 18] as const;

interface TarotCardFanProps {
  onSelectSpread: (spread: SpreadKey) => void;
}

function toSpreadI18nKey(spread: SpreadKey): 'single' | 'threeCard' | 'daily' {
  if (spread === 'three_card') {
    return 'threeCard';
  }
  return spread;
}

export function TarotCardFan({ onSelectSpread }: TarotCardFanProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [spreadOrder, setSpreadOrder] = useState<SpreadKey[]>(INITIAL_SPREADS);

  const cardPalette = useMemo(
    () => [colors.accent, '#8B78B1', '#9B8CC4', '#7B68A6'],
    [colors.accent],
  );

  const handleShuffle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSpreadOrder((prev) => [...prev.slice(1), prev[0]]);
  };

  const handleSelectSpread = (spread: SpreadKey) => {
    Haptics.selectionAsync();
    onSelectSpread(spread);
  };

  return (
    <View style={s.container} testID="tarot-card-fan">
      <View style={s.fanWrap}>
        {CARD_ANGLES.map((angle, index) => (
          <View
            key={`${angle}-${index}`}
            style={[
              s.fanCard,
              {
                backgroundColor: cardPalette[index % cardPalette.length],
                transform: [{ rotate: `${angle}deg` }],
                left: index * 18,
                zIndex: index,
              },
            ]}
          >
            <Text style={s.cardGlyph}>✦</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[s.shuffleButton, { borderColor: colors.border }]}
        onPress={handleShuffle}
        activeOpacity={0.85}
      >
        <Shuffle size={16} color={colors.textMuted} />
        <Text style={[s.shuffleText, { color: colors.textMuted }]}>{t('common.shuffle')}</Text>
      </TouchableOpacity>

      <View style={s.spreadsWrap}>
        {spreadOrder.map((spread) => {
          const spreadKey = toSpreadI18nKey(spread);
          return (
            <TouchableOpacity
              key={spread}
              style={[
                s.spreadCard,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => handleSelectSpread(spread)}
              activeOpacity={0.86}
            >
              <View style={[s.dot, { backgroundColor: colors.accentLight }]} />
              <View style={s.spreadTextWrap}>
                <Text style={[s.spreadTitle, { color: colors.textPrimary }]}>{t(`tarot.${spreadKey}`)}</Text>
                <Text style={[s.spreadDescription, { color: colors.textMuted }]}> 
                  {t(`tarot.${spreadKey}Desc`)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    gap: 18,
  },
  fanWrap: {
    height: 100,
    marginHorizontal: 38,
    position: 'relative',
  },
  fanCard: {
    position: 'absolute',
    bottom: 0,
    width: 58,
    height: 90,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardGlyph: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 18,
  },
  shuffleButton: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  shuffleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  spreadsWrap: {
    gap: 10,
  },
  spreadCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  spreadTextWrap: {
    flex: 1,
    gap: 3,
  },
  spreadTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  spreadDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
});