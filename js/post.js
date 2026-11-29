// 글 본문 페이지

import { parseMarkdown, escapeHtml } from './markdown.js';
import { loadIndex, loadPost, formatDate } from './posts.js';

const articleEl = document.querySelector('#post');
const navEl = document.querySelector('#post-nav');
const tocEl = document.querySelector('#toc');
const SITE_NAME = document.title;

function showError(message) {
  articleEl.innerHTML = `
    <div class="empty">
      <p>${escapeHtml(message)}</p>
      <p><a href="./">← 목록으로 돌아가기</a></p>
    </div>`;
}

// 코드 블록마다 복사 버튼을 단다.
function addCopyButtons(root) {
  root.querySelectorAll('pre').forEach((pre) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-button';
    button.textContent = '복사';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.querySelector('code').textContent);
        button.textContent = '복사됨';
      } catch {
        button.textContent = '실패';
      }
      setTimeout(() => (button.textContent = '복사'), 1500);
    });
    pre.appendChild(button);
  });
}

// 본문의 h2, h3로 목차를 만든다. 제목이 2개 미만이면 목차를 숨긴다.
// (목차는 넓은 화면에서만 보인다. 좁은 화면에서는 CSS가 숨긴다.)
function renderToc(root) {
  const headings = [...root.querySelectorAll('.prose h2[id], .prose h3[id]')];
  if (headings.length < 2) return;
  tocEl.querySelector('.toc-list').innerHTML = headings
    .map(
      (h) =>
        `<a class="toc-link toc-${h.tagName.toLowerCase()}" href="#${encodeURIComponent(h.id)}">${escapeHtml(
          h.textContent
        )}</a>`
    )
    .join('');
  tocEl.hidden = false;
}

function navLink(post, label, cls) {
  if (!post) return '<span></span>';
  return `<a class="${cls}" href="post.html?slug=${encodeURIComponent(post.slug)}">
    <span class="post-nav-label">${label}</span>
    <span class="post-nav-title">${escapeHtml(post.title)}</span>
  </a>`;
}

async function renderNav(slug) {
  const slugs = await loadIndex();
  const posts = (await Promise.allSettled(slugs.map(loadPost)))
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value)
    .sort((a, b) => b.date.localeCompare(a.date));
  const idx = posts.findIndex((p) => p.slug === slug);
  if (idx === -1) return;
  // 목록은 최신순: 다음 글(더 최신)은 idx-1, 이전 글(더 오래된)은 idx+1
  navEl.innerHTML = navLink(posts[idx + 1], '← 이전 글', 'prev') + navLink(posts[idx - 1], '다음 글 →', 'next');
  navEl.hidden = false;
}

async function main() {
  const slug = new URLSearchParams(location.search).get('slug');
  if (!slug) return showError('어떤 글을 보여줄지 알 수 없습니다.');

  try {
    // index.json에 등록된 글만 연다.
    const slugs = await loadIndex();
    if (!slugs.includes(slug)) return showError('글을 찾을 수 없습니다.');

    const post = await loadPost(slug);
    document.title = `${post.title} - ${SITE_NAME}`;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.content = post.description;

    articleEl.innerHTML = `
      <header class="post-header">
        <h1 class="post-title">${escapeHtml(post.title)}</h1>
        <p class="post-meta">
          <time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time>
          <span aria-hidden="true">·</span>
          <span>${post.minutes}분 읽기</span>
        </p>
        ${
          post.tags.length
            ? `<p class="post-tags">${post.tags
                .map((t) => `<a class="tag" href="./?tag=${encodeURIComponent(t)}">${escapeHtml(t)}</a>`)
                .join('')}</p>`
            : ''
        }
      </header>
      <div class="prose">${parseMarkdown(post.content)}</div>`;

    addCopyButtons(articleEl);
    renderToc(articleEl);
    renderNav(slug).catch(console.error);
  } catch (err) {
    console.error(err);
    showError('글을 불러오지 못했습니다. 로컬 서버로 실행했는지 확인해 주세요.');
  } finally {
    articleEl.removeAttribute('aria-busy');
  }
}

main();
