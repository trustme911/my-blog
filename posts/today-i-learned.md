---
title: 오늘 배운 것
date: 2026-11-29
tags: [개발, 웹 기초]
description: 클로드 코드로 블로그를 만들면서 HTML, CSS, JavaScript가 각각 무슨 일을 하는지 정리했습니다.
---

오늘 클로드 코드와 함께 이 블로그를 처음부터 만들었습니다. 프레임워크 없이 HTML, CSS, JavaScript만 썼더니 세 가지가 각자 어떤 일을 하는지 또렷하게 보였습니다.

한 문장으로 줄이면 이렇습니다.

> HTML은 **뼈대**, CSS는 **옷**, JavaScript는 **움직임**이다.

## HTML: 내용과 구조

HTML은 페이지에 **무엇이 있는지**를 정합니다. 제목, 문단, 링크, 버튼 같은 것들이요.

이 블로그에서는 `index.html`이 글 목록 페이지의 뼈대이고, `post.html`이 글 본문 페이지의 뼈대입니다. `<header>`, `<main>`, `<article>`, `<footer>`처럼 이름만 봐도 역할을 알 수 있는 태그(시맨틱 태그)를 쓰면 사람도 읽기 쉽고 화면 낭독기도 더 잘 이해한다는 것을 배웠습니다.

```html
<header class="site-header">
  <a class="site-title" href="./">My Blog</a>
  <button class="theme-toggle" type="button"></button>
</header>
```

## CSS: 모양과 배치

CSS는 HTML이 **어떻게 보일지**를 정합니다. 색, 글자 크기, 여백, 배치가 모두 CSS의 일입니다.

오늘 특히 인상 깊었던 것은 두 가지입니다.

- **CSS 변수로 다크 모드 만들기**: 색을 `--bg`, `--text` 같은 변수로 정해 두고, 다크 모드일 때 변수 값만 바꾸면 사이트 전체 색이 한 번에 바뀝니다.
- **미디어 쿼리로 반응형 만들기**: 휴대폰 화면을 기본으로 만들고, 화면이 넓어지면 글자와 여백을 키웁니다.

```css
:root { --bg: #ffffff; --text: #1f2328; }
:root[data-theme="dark"] { --bg: #111317; --text: #e4e6ea; }

body {
  background: var(--bg);
  color: var(--text);
}
```

## JavaScript: 동작과 데이터

JavaScript는 페이지가 **무엇을 할지**를 정합니다. HTML과 CSS만으로는 정해진 화면만 보여줄 수 있지만, JavaScript가 있으면 상황에 따라 화면을 바꿀 수 있습니다.

이 블로그에서 JavaScript가 하는 일은 이렇습니다.

1. `posts/` 폴더의 마크다운 파일을 불러옵니다 (`fetch`).
2. 마크다운을 HTML로 바꿉니다.
3. 바꾼 HTML을 페이지에 넣어 글 목록과 본문을 보여줍니다.
4. 해/달 버튼을 누르면 테마를 바꾸고, 그 선택을 브라우저에 기억합니다.

```js
button.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
});
```

## 세 가지를 한눈에

| | 맡은 일 | 이 블로그에서 |
| --- | --- | --- |
| HTML | 내용과 구조 | 헤더, 글 목록, 본문 자리 |
| CSS | 모양과 배치 | 글꼴, 색, 다크 모드, 반응형 |
| JavaScript | 동작과 데이터 | 글 불러오기, 마크다운 변환, 테마 전환 |

## 덤으로 배운 것

- 브라우저는 보안 때문에 `index.html`을 더블클릭해서 열면 다른 파일을 읽어 오지 못합니다. 그래서 `npx http-server` 같은 **로컬 서버**가 필요했습니다.
- 처음부터 코드를 짜기보다 **CLAUDE.md로 규칙을 정하고, 계획서를 검토한 뒤 구현**하니 결과물이 생각한 모습에 훨씬 가까웠습니다.

내일은 이 블로그에 글을 하나 더 써 보면서 마크다운에 익숙해지려고 합니다.
