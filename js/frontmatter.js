// 글 맨 위의 머리말(front matter)을 읽는다.
// ---
// title: 제목
// tags: [태그1, 태그2]
// ---

function unquote(value) {
  return value.replace(/^(['"])(.*)\1$/, '$2');
}

export function parseFrontMatter(source) {
  const match = source.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return { data: {}, content: source };

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const raw = kv[2].trim();
    data[kv[1]] = /^\[.*\]$/.test(raw)
      ? raw
          .slice(1, -1)
          .split(',')
          .map((s) => unquote(s.trim()))
          .filter(Boolean)
      : unquote(raw);
  }

  return { data, content: source.slice(match[0].length) };
}
