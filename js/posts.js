// 글 파일을 불러오고 정리하는 공용 함수

import { parseFrontMatter } from './frontmatter.js';
import { toPlainText } from './markdown.js';

const POSTS_DIR = 'posts/';

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url} 을(를) 불러오지 못했습니다 (${res.status})`);
  return res.text();
}

export async function loadIndex() {
  const files = JSON.parse(await fetchText(`${POSTS_DIR}index.json`));
  return files.map((file) => file.replace(/\.md$/, ''));
}

// 한국어 기준 1분에 약 500자
function readingMinutes(text) {
  return Math.max(1, Math.round(text.replace(/\s/g, '').length / 500));
}

export async function loadPost(slug) {
  const source = await fetchText(`${POSTS_DIR}${encodeURIComponent(slug)}.md`);
  const { data, content } = parseFrontMatter(source);
  const plain = toPlainText(content);
  const tags = Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [];

  return {
    slug,
    title: data.title || slug,
    date: data.date || '',
    tags,
    description: data.description || (plain.length > 120 ? `${plain.slice(0, 120)}…` : plain),
    minutes: readingMinutes(plain),
    content,
  };
}

export async function loadAllPosts() {
  const slugs = await loadIndex();
  const results = await Promise.allSettled(slugs.map(loadPost));
  return results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// "2026-11-29" → "2026년 11월 29일" (시간대 영향을 받지 않도록 직접 나눈다)
export function formatDate(date) {
  const m = String(date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return date;
  return `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일`;
}
