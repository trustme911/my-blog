// 메인 페이지: 글 목록과 태그 필터

import { escapeHtml } from './markdown.js';
import { loadAllPosts, formatDate } from './posts.js';

const listEl = document.querySelector('#post-list');
const tagsEl = document.querySelector('#tag-filter');
const tagListEl = tagsEl.querySelector('.tag-list');
const params = new URLSearchParams(location.search);
const activeTag = params.get('tag');

function tagLink(tag, active) {
  const href = tag ? `?tag=${encodeURIComponent(tag)}` : './';
  return `<a class="tag${active ? ' is-active' : ''}" href="${href}"${
    active ? ' aria-current="true"' : ''
  }>${escapeHtml(tag || '전체')}</a>`;
}

function renderTags(posts) {
  const tags = [...new Set(posts.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b, 'ko'));
  if (!tags.length) return;
  tagListEl.innerHTML = [tagLink('', !activeTag), ...tags.map((t) => tagLink(t, t === activeTag))].join('');
  tagsEl.hidden = false;
}

function renderPost(post) {
  const href = `post.html?slug=${encodeURIComponent(post.slug)}`;
  return `
    <li class="post-card">
      <article>
        <h3 class="post-card-title"><a href="${href}">${escapeHtml(post.title)}</a></h3>
        <p class="post-meta">
          <time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time>
          <span aria-hidden="true">·</span>
          <span>${post.minutes}분 읽기</span>
        </p>
        <p class="post-card-desc">${escapeHtml(post.description)}</p>
        ${
          post.tags.length
            ? `<p class="post-tags">${post.tags.map((t) => tagLink(t, false)).join('')}</p>`
            : ''
        }
      </article>
    </li>`;
}

async function main() {
  try {
    const posts = await loadAllPosts();
    renderTags(posts);

    const visible = activeTag ? posts.filter((p) => p.tags.includes(activeTag)) : posts;
    listEl.innerHTML = visible.length
      ? visible.map(renderPost).join('')
      : '<li class="empty">아직 글이 없습니다.</li>';
  } catch (err) {
    console.error(err);
    listEl.innerHTML =
      '<li class="empty">글 목록을 불러오지 못했습니다. 로컬 서버로 실행했는지 확인해 주세요.</li>';
  } finally {
    listEl.removeAttribute('aria-busy');
  }
}

main();
