import React, { Fragment, useMemo } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

type MarkdownTextProps = {
  content: string;
  textColor: string;
  headingColor: string;
  borderColor: string;
};

type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseMarkdown(content: string): MarkdownBlock[] {
  const lines = content.split('\n');
  const blocks: MarkdownBlock[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    const text = paragraphBuffer.join('\n').trim();
    if (text) {
      blocks.push({ type: 'paragraph', text });
    }
    paragraphBuffer = [];
  };

  const isTableLine = (line: string) => /^\|.+\|\s*$/.test(line.trim());
  const parseTableCells = (line: string) =>
    line
      .trim()
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index] ?? '';
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2] });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      let listIndex = index;
      while (listIndex < lines.length) {
        const candidate = (lines[listIndex] ?? '').trim();
        const listMatch = candidate.match(/^[-*]\s+(.*)$/);
        if (!listMatch) {
          break;
        }
        items.push(listMatch[1]);
        listIndex += 1;
      }
      blocks.push({ type: 'list', items });
      index = listIndex - 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      flushParagraph();
      const quoteLines: string[] = [];
      let quoteIndex = index;
      while (quoteIndex < lines.length) {
        const candidate = (lines[quoteIndex] ?? '').trim();
        if (!/^>\s?/.test(candidate)) {
          break;
        }
        quoteLines.push(candidate.replace(/^>\s?/, ''));
        quoteIndex += 1;
      }
      blocks.push({ type: 'quote', lines: quoteLines });
      index = quoteIndex - 1;
      continue;
    }

    if (isTableLine(line)) {
      flushParagraph();
      const tableLines: string[] = [];
      let tableIndex = index;
      while (tableIndex < lines.length && isTableLine(lines[tableIndex] ?? '')) {
        tableLines.push((lines[tableIndex] ?? '').trim());
        tableIndex += 1;
      }

      const headers = parseTableCells(tableLines[0] ?? '');
      const bodyLines = tableLines.slice(1).filter((tableLine) => {
        const cells = parseTableCells(tableLine);
        return !cells.every((cell) => /^:?-{3,}:?$/.test(cell));
      });
      const rows = bodyLines.map(parseTableCells);

      if (headers.length > 0) {
        blocks.push({ type: 'table', headers, rows });
      }

      index = tableIndex - 1;
      continue;
    }

    paragraphBuffer.push(rawLine);
  }

  flushParagraph();
  return blocks;
}

export function MarkdownText({ content, textColor, headingColor, borderColor }: MarkdownTextProps) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);

  const renderInline = (text: string, keyPrefix: string) => {
    const nodes: React.ReactNode[] = [];
    const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^\)]+\))/g;
    let lastIndex = 0;
    let match = pattern.exec(text);

    while (match) {
      const tokenStart = match.index;
      if (tokenStart > lastIndex) {
        nodes.push(
          <Fragment key={`${keyPrefix}-plain-${lastIndex}`}>
            {text.slice(lastIndex, tokenStart)}
          </Fragment>,
        );
      }

      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        nodes.push(
          <Text key={`${keyPrefix}-bold-${tokenStart}`} style={s.bold}>
            {token.slice(2, -2)}
          </Text>,
        );
      } else if (
        (token.startsWith('*') && token.endsWith('*') && !token.startsWith('**')) ||
        (token.startsWith('_') && token.endsWith('_'))
      ) {
        nodes.push(
          <Text key={`${keyPrefix}-italic-${tokenStart}`} style={s.italic}>
            {token.slice(1, -1)}
          </Text>,
        );
      } else {
        const linkMatch = token.match(/^\[([^\]]+)\]\(([^\)]+)\)$/);
        if (linkMatch) {
          const [, label, href] = linkMatch;
          nodes.push(
            <Text
              key={`${keyPrefix}-link-${tokenStart}`}
              style={[s.link, { color: headingColor }]}
              onPress={() => {
                Linking.openURL(href).catch(() => undefined);
              }}
            >
              {label}
            </Text>,
          );
        }
      }

      lastIndex = tokenStart + token.length;
      match = pattern.exec(text);
    }

    if (lastIndex < text.length) {
      nodes.push(<Fragment key={`${keyPrefix}-tail`}>{text.slice(lastIndex)}</Fragment>);
    }

    return nodes.length > 0 ? nodes : text;
  };

  return (
    <View style={s.container}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const headingStyle =
            block.level <= 2 ? s.heading2 : block.level === 3 ? s.heading3 : s.heading4;
          return (
            <Text key={`heading-${index}`} style={[headingStyle, { color: headingColor }]}>
              {block.text}
            </Text>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <Text key={`paragraph-${index}`} style={[s.paragraph, { color: textColor }]}> 
              {renderInline(block.text, `paragraph-${index}`)}
            </Text>
          );
        }

        if (block.type === 'list') {
          return (
            <View key={`list-${index}`} style={s.list}>
              {block.items.map((item, itemIndex) => (
                <View key={`list-item-${index}-${itemIndex}`} style={s.listItemRow}>
                  <Text style={[s.bullet, { color: textColor }]}>•</Text>
                  <Text style={[s.paragraph, s.listText, { color: textColor }]}>
                    {renderInline(item, `list-${index}-${itemIndex}`)}
                  </Text>
                </View>
              ))}
            </View>
          );
        }

        if (block.type === 'quote') {
          return (
            <View key={`quote-${index}`} style={[s.quote, { borderLeftColor: borderColor }]}> 
              {block.lines.map((line, lineIndex) => (
                <Text key={`quote-line-${index}-${lineIndex}`} style={[s.quoteText, { color: textColor }]}> 
                  {renderInline(line, `quote-${index}-${lineIndex}`)}
                </Text>
              ))}
            </View>
          );
        }

        return (
          <View key={`table-${index}`} style={[s.table, { borderColor }]}> 
            <View style={[s.tableRow, s.tableHeaderRow, { borderBottomColor: borderColor }]}> 
              {block.headers.map((header, headerIndex) => (
                <Text key={`table-header-${index}-${headerIndex}`} style={[s.tableHeader, { color: headingColor }]}> 
                  {header}
                </Text>
              ))}
            </View>
            {block.rows.map((row, rowIndex) => (
              <View key={`table-row-${index}-${rowIndex}`} style={[s.tableRow, { borderBottomColor: borderColor }]}> 
                {row.map((cell, cellIndex) => (
                  <Text key={`table-cell-${index}-${rowIndex}-${cellIndex}`} style={[s.tableCell, { color: textColor }]}> 
                    {renderInline(cell, `table-${index}-${rowIndex}-${cellIndex}`)}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    gap: 12,
  },
  heading2: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '700',
    marginTop: 4,
  },
  heading3: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
    marginTop: 2,
  },
  heading4: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 24,
  },
  bold: {
    fontWeight: '700',
  },
  italic: {
    fontStyle: 'italic',
  },
  link: {
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  list: {
    gap: 8,
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    fontSize: 17,
    lineHeight: 24,
  },
  listText: {
    flex: 1,
  },
  quote: {
    borderLeftWidth: 3,
    paddingLeft: 12,
    gap: 4,
  },
  quoteText: {
    fontSize: 15,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  table: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tableHeaderRow: {
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  tableHeader: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '700',
  },
  tableCell: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    lineHeight: 20,
  },
});
