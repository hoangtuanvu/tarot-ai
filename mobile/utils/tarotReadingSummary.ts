import type { ReadingSummaryResponse } from '../services/api';

interface GuidanceSections {
  interpretation: string;
  recommendations: string[];
  cautions: string[];
  energyAlignment: string;
}

export interface ResultPayloadCard {
  id: string;
  title: string;
  name: string;
  image_url?: string;
  reversed: boolean;
  content?: string;
  position: string;
}

export interface ResultPayloadFromSummary {
  question: string;
  reading_text: string;
  cards: ResultPayloadCard[];
  recommendations: string[];
  cautions: string[];
  energy_alignment: string;
  reading_id: number;
}

function normalizeText(value: string): string {
  return value.replace(/\r\n/g, '\n').trim();
}

function sectionIndex(text: string, labels: string[]): number {
  for (const label of labels) {
    const regex = new RegExp(`(?:^|\\n)${label}\\s*:`, 'i');
    const match = regex.exec(text);
    if (match?.index !== undefined) {
      return match.index;
    }
  }
  return -1;
}

function extractSection(text: string, labels: string[], nextLabels: string[]): string {
  const startIdx = sectionIndex(text, labels);
  if (startIdx < 0) {
    return '';
  }

  const sectionStart = text.indexOf(':', startIdx) + 1;
  if (sectionStart <= 0) {
    return '';
  }

  const remainder = text.slice(sectionStart);
  const nextIdxInRemainder = sectionIndex(remainder, nextLabels);
  const raw = nextIdxInRemainder >= 0 ? remainder.slice(0, nextIdxInRemainder) : remainder;
  return normalizeText(raw);
}

function parseBulletLines(block: string): string[] {
  if (!block) {
    return [];
  }

  return block
    .split('\n')
    .map((line) => line.trim().replace(/^[\-•*\d\.)\s]+/, '').trim())
    .filter(Boolean)
    .slice(0, 5);
}

export function splitReadingTextIntoSections(readingText: string): GuidanceSections {
  const normalized = normalizeText(readingText);
  if (!normalized) {
    return {
      interpretation: '',
      recommendations: [],
      cautions: [],
      energyAlignment: '',
    };
  }

  const recommendationLabels = ['Recommendations', 'Gợi ý hành động', 'Khuyến nghị'];
  const cautionLabels = ['Cautions', 'Điều nên lưu ý', 'Cảnh báo'];
  const energyLabels = ['Energy Alignment', 'Cân bằng năng lượng', 'Năng lượng'];

  const firstSectionStart = Math.min(
    ...[sectionIndex(normalized, recommendationLabels), sectionIndex(normalized, cautionLabels), sectionIndex(normalized, energyLabels)]
      .filter((idx) => idx >= 0),
  );

  const interpretation = Number.isFinite(firstSectionStart) ? normalizeText(normalized.slice(0, firstSectionStart)) : normalized;

  const recommendationsBlock = extractSection(normalized, recommendationLabels, [...cautionLabels, ...energyLabels]);
  const cautionsBlock = extractSection(normalized, cautionLabels, [...energyLabels]);
  const energyBlock = extractSection(normalized, energyLabels, []);

  return {
    interpretation,
    recommendations: parseBulletLines(recommendationsBlock),
    cautions: parseBulletLines(cautionsBlock),
    energyAlignment: energyBlock,
  };
}

export function buildResultPayloadFromSummary(summary: ReadingSummaryResponse): ResultPayloadFromSummary {
  const sections = splitReadingTextIntoSections(summary.reading_text ?? '');

  return {
    question: summary.question?.trim() || '',
    reading_text: sections.interpretation || summary.reading_text || '',
    cards: (summary.cards ?? []).map((item, index) => ({
      id: String(item.id),
      title: item.card?.name || `Card ${index + 1}`,
      name: item.card?.name || `Card ${index + 1}`,
      image_url: item.card?.image_url ?? undefined,
      reversed: item.reversed,
      content: item.content ?? undefined,
      position: item.position,
    })),
    recommendations: sections.recommendations,
    cautions: sections.cautions,
    energy_alignment: sections.energyAlignment,
    reading_id: summary.id,
  };
}
