// 마크다운 문자열을 HTML 문자열로 바꾸는 변환기
// 외부 라이브러리 없이 자주 쓰는 문법만 지원한다.
// 보안: 원시 HTML은 모두 이스케이프하고, 위험한 URL 스킴은 막는다.

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE_RE = /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR_RE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const QUOTE_RE = /^\s{0,3}>/;
const TABLE_DELIM_RE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// javascript:, vbscript:, data: 같은 스킴은 허용하지 않는다.
function safeUrl(url) {
  const compact = url.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
  if (/^(javascript|vbscript|data):/.test(compact)) return '#';
  return url;
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

// 인라인 문법: 코드, 이미지, 링크, 굵게, 기울임, 취소선
function inline(text) {
  const codes = [];
  let html = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });

  html = escapeHtml(html);

  html = html.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;(.*?)&quot;)?\)/g,
    (_, alt, url, title) =>
      `<img src="${safeUrl(url)}" alt="${alt}"${title ? ` title="${title}"` : ''} loading="lazy">`
  );

  html = html.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;(.*?)&quot;)?\)/g,
    (_, label, url, title) => {
      const href = safeUrl(url);
      const external = /^https?:\/\//i.test(href);
      return `<a href="${href}"${title ? ` title="${title}"` : ''}${
        external ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${label}</a>`;
    }
  );

  html = html.replace(
    /&lt;(https?:\/\/[^\s&]+)&gt;/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  html = html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s](?:[^*]*?[^*\s])?)\*/g, '$1<em>$2</em>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>');

  // 줄 끝 공백 두 칸 또는 역슬래시는 줄바꿈
  html = html.replace(/(?: {2,}|\\)\n/g, '<br>\n');

  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[i])}</code>`);
}

function leadingSpaces(line) {
  return line.match(/^ */)[0].length;
}

function dedent(lines) {
  const indents = lines.filter((l) => l.trim()).map(leadingSpaces);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min));
}

function isTableStart(lines, i) {
  return lines[i].includes('|') && i + 1 < lines.length && TABLE_DELIM_RE.test(lines[i + 1]);
}

function isBlockStart(lines, i) {
  const line = lines[i];
  return (
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    QUOTE_RE.test(line) ||
    LIST_RE.test(line) ||
    isTableStart(lines, i)
  );
}

function splitRow(row) {
  let r = row.trim();
  if (r.startsWith('|')) r = r.slice(1);
  if (r.endsWith('|') && !r.endsWith('\\|')) r = r.slice(0, -1);
  return r.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function parseTable(lines, start) {
  const header = splitRow(lines[start]);
  const aligns = splitRow(lines[start + 1]).map((d) => {
    if (d.startsWith(':') && d.endsWith(':')) return 'center';
    if (d.endsWith(':')) return 'right';
    if (d.startsWith(':')) return 'left';
    return '';
  });
  const cell = (tag, text, idx) =>
    `<${tag}${aligns[idx] ? ` style="text-align:${aligns[idx]}"` : ''}>${inline(text)}</${tag}>`;

  let i = start + 2;
  const rows = [];
  while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
    const cells = splitRow(lines[i]);
    rows.push(`<tr>${header.map((_, idx) => cell('td', cells[idx] || '', idx)).join('')}</tr>`);
    i++;
  }

  const html =
    '<div class="table-wrap"><table>' +
    `<thead><tr>${header.map((h, idx) => cell('th', h, idx)).join('')}</tr></thead>` +
    `<tbody>${rows.join('')}</tbody></table></div>`;
  return [html, i];
}

function parseList(lines, start) {
  const first = lines[start].match(LIST_RE);
  const indent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const startNum = ordered ? parseInt(first[2], 10) : 1;
  const items = [];
  let i = start;

  while (i < lines.length) {
    const m = lines[i].match(LIST_RE);
    // 들여쓰기가 다르거나 목록 종류(순서 있음/없음)가 바뀌면 새 목록
    if (!m || m[1].length !== indent || /\d/.test(m[2]) !== ordered) break;
    i++;

    const text = [m[3]];
    const sub = [];
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length && leadingSpaces(lines[j]) > indent) {
          sub.push('');
          i++;
          continue;
        }
        const next = j < lines.length && lines[j].match(LIST_RE);
        if (next && next[1].length === indent) i = j;
        break;
      }
      if (leadingSpaces(line) > indent) {
        sub.push(line);
        i++;
        continue;
      }
      if (!sub.length && !isBlockStart(lines, i)) {
        text.push(line.trim());
        i++;
        continue;
      }
      break;
    }

    let body = text.join('\n');
    let checkbox = '';
    const task = body.match(/^\[([ xX])\]\s+/);
    if (task) {
      checkbox = `<input type="checkbox" disabled${task[1] === ' ' ? '' : ' checked'}> `;
      body = body.slice(task[0].length);
    }
    const nested = sub.length ? parseBlocks(dedent(sub)) : '';
    items.push(`<li${task ? ' class="task"' : ''}>${checkbox}${inline(body)}${nested}</li>`);
  }

  const tag = ordered ? 'ol' : 'ul';
  const startAttr = ordered && startNum !== 1 ? ` start="${startNum}"` : '';
  return [`<${tag}${startAttr}>${items.join('')}</${tag}>`, i];
}

function parseBlocks(lines) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(FENCE_RE);
    if (fence) {
      const [, mark, lang] = fence;
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(mark)) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const safeLang = escapeHtml(lang);
      out.push(
        `<pre${lang ? ` data-lang="${safeLang}"` : ''}><code${
          lang ? ` class="language-${safeLang}"` : ''
        }>${escapeHtml(buf.join('\n'))}</code></pre>`
      );
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      out.push(`<h${level} id="${slugify(text)}">${inline(text)}</h${level}>`);
      i++;
      continue;
    }

    if (HR_RE.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const buf = [];
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        buf.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${parseBlocks(buf)}</blockquote>`);
      continue;
    }

    if (isTableStart(lines, i)) {
      const [html, next] = parseTable(lines, i);
      out.push(html);
      i = next;
      continue;
    }

    if (LIST_RE.test(line)) {
      const [html, next] = parseList(lines, i);
      out.push(html);
      i = next;
      continue;
    }

    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i)) {
      buf.push(lines[i]);
      i++;
    }
    out.push(`<p>${inline(buf.map((l) => l.replace(/^\s+/, '')).join('\n'))}</p>`);
  }

  return out.join('\n');
}

export function parseMarkdown(source) {
  const lines = source
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n');
  return parseBlocks(lines);
}

// 목록 요약용: 마크다운 기호를 걷어낸 평문
export function toPlainText(source) {
  return source
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/[*_~`|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
