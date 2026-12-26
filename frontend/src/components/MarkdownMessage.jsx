import React from 'react';

/**
 * Zero-dependency, XSS-safe Markdown renderer (pure React JSX — no dangerouslySetInnerHTML).
 * Renders headings, bold, italic, inline code, highlights, bullet/numbered lists,
 * blockquotes, tables, fenced code blocks, and horizontal rules like Claude / ChatGPT.
 */

function stripOuterBold(text) {
  return text.replace(/^\*\*(.+)\*\*$/, '$1').replace(/^__(.+)__$/, '$1').trim();
}

function renderInline(text, keyPrefix = 'in') {
  if (!text) return null;

  // Match code, bold, highlight, italic in priority order
  const tokenRegex = /(`[^`]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|==[^=\n]+==|\*[^*\n]+\*)/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-800/60 font-mono text-[0.84em] font-medium"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      parts.push(
        <strong
          key={key}
          className="font-semibold text-slate-900 dark:text-white"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('==') && token.endsWith('==')) {
      parts.push(
        <mark
          key={key}
          className="px-1 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100 font-medium"
        >
          {token.slice(2, -2)}
        </mark>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      parts.push(
        <em key={key} className="italic text-slate-700 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(cell => cell.trim());
}

function isTableSeparator(line) {
  return /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(line.trim());
}

const MarkdownMessage = ({ content }) => {
  if (!content) return null;

  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip blank lines
    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push(
        <div
          key={`code-${blockKey++}`}
          className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
        >
          {lang && (
            <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              {lang}
            </div>
          )}
          <pre className="p-3.5 overflow-x-auto text-xs font-mono text-slate-800 dark:text-slate-100 leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${blockKey++}`}
          className="my-4 border-0 border-t border-slate-200 dark:border-slate-700"
        />
      );
      i++;
      continue;
    }

    // Heading (# to #####)
    const headingMatch = trimmed.match(/^(#{1,5})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = stripOuterBold(headingMatch[2]);
      const cls =
        level === 1
          ? 'text-lg font-display font-extrabold text-slate-900 dark:text-white mt-4 mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-700'
          : level === 2
          ? 'text-base font-display font-bold text-slate-900 dark:text-white mt-4 mb-2 flex items-center gap-2'
          : 'text-[0.95rem] font-bold text-blue-900 dark:text-blue-300 mt-3.5 mb-1.5';

      blocks.push(
        <h3 key={`h-${blockKey++}`} className={cls}>
          {level === 2 && (
            <span className="inline-block w-1 h-4 rounded-full bg-blue-600 shrink-0" />
          )}
          <span>{renderInline(headingText, `h-${blockKey}`)}</span>
        </h3>
      );
      i++;
      continue;
    }

    // Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(trimmed);
      i += 2; // skip header & separator
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`tbl-${blockKey++}`}
          className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
            <thead className="bg-blue-50/80 dark:bg-slate-800 text-blue-950 dark:text-slate-100">
              <tr>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="px-3.5 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap"
                  >
                    {renderInline(stripOuterBold(h), `th-${blockKey}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className={
                    ri % 2 === 0
                      ? 'bg-white dark:bg-slate-900/40'
                      : 'bg-slate-50/70 dark:bg-slate-800/40'
                  }
                >
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className="px-3.5 py-2.5 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 align-top leading-relaxed"
                    >
                      {renderInline(cell, `td-${blockKey}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className="my-3 pl-3.5 pr-3 py-2.5 border-l-4 border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 rounded-r-xl text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi > 0 ? 'mt-1' : ''}>
              {renderInline(ql, `bq-${blockKey}-${qi}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered bullet list (* , - , • )
    if (/^\s*([*-]|•)\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*([*-]|•)\s+/.test(lines[i])) {
        const raw = lines[i];
        const indent = raw.match(/^\s*/)[0].length;
        const itemText = raw.replace(/^\s*([*-]|•)\s+/, '');
        items.push({ text: itemText, nested: indent >= 2 });
        i++;
      }
      blocks.push(
        <ul key={`ul-${blockKey++}`} className="my-2.5 space-y-2">
          {items.map((it, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed ${
                it.nested ? 'ml-6' : ''
              }`}
            >
              <span
                className={`shrink-0 mt-2 rounded-full ${
                  it.nested
                    ? 'w-1.5 h-1.5 border border-blue-500'
                    : 'w-1.5 h-1.5 bg-blue-600 dark:bg-blue-400'
                }`}
              />
              <span className="flex-1">{renderInline(it.text, `li-${blockKey}-${idx}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered numbered list (1. , 2. )
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const match = lines[i].match(/^\s*(\d+)[.)]\s+(.+)$/);
        if (match) {
          items.push({ num: match[1], text: match[2] });
        }
        i++;
      }
      blocks.push(
        <ol key={`ol-${blockKey++}`} className="my-2.5 space-y-2.5">
          {items.map((it, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed"
            >
              <span className="shrink-0 w-5 h-5 mt-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 text-[11px] font-bold flex items-center justify-center">
                {it.num}
              </span>
              <span className="flex-1">{renderInline(it.text, `ol-${blockKey}-${idx}`)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph — gather consecutive plain lines
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('> ') &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^\s*([*-]|•)\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className="my-2 text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed"
      >
        {renderInline(paraLines.join(' '), `p-${blockKey}`)}
      </p>
    );
  }

  return <div className="space-y-0.5">{blocks}</div>;
};

export default MarkdownMessage;
