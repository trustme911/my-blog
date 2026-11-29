// 네온 색 전환
// 배경은 항상 검은색이고, 버튼을 누르면 강조(네온) 색 조합만 차례로 바뀐다.
// 선택한 색은 localStorage에 저장한다.
// 깜빡임 방지용 초기 적용은 각 HTML의 <head> 인라인 스크립트가 맡는다.

const STORAGE_KEY = 'theme';

// 첫 번째 값이 기본 테마다. 기본 테마는 data-theme 속성을 붙이지 않는다.
const THEMES = [
  { id: 'cyan', name: '시안' },
  { id: 'magenta', name: '마젠타' },
  { id: 'lime', name: '라임' },
];

function currentIndex() {
  const id = document.documentElement.dataset.theme;
  const idx = THEMES.findIndex((t) => t.id === id);
  return idx === -1 ? 0 : idx;
}

function applyTheme(idx) {
  const root = document.documentElement;
  if (idx === 0) delete root.dataset.theme;
  else root.dataset.theme = THEMES[idx].id;
}

function updateButton(button) {
  const now = THEMES[currentIndex()];
  const next = THEMES[(currentIndex() + 1) % THEMES.length];
  button.innerHTML = `<span class="theme-dot" aria-hidden="true"></span><span class="theme-name">${now.name}</span>`;
  button.setAttribute('aria-label', `네온 색 바꾸기 (현재 ${now.name}, 누르면 ${next.name})`);
  button.title = button.getAttribute('aria-label');
}

export function initTheme() {
  const button = document.querySelector('.theme-toggle');
  if (!button) return;

  // 예전 버전의 'dark'/'light' 같은 알 수 없는 값은 기본 테마로 되돌린다.
  applyTheme(currentIndex());
  updateButton(button);

  button.addEventListener('click', () => {
    const next = (currentIndex() + 1) % THEMES.length;
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, THEMES[next].id);
    } catch {
      // 저장이 안 되는 환경(시크릿 모드 등)에서는 이번 방문에만 적용
    }
    updateButton(button);
  });
}
