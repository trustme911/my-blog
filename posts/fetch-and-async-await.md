---
title: fetch와 async/await로 글 불러오기
date: 2026-11-29
tags: [개발, JavaScript]
description: 이 블로그가 마크다운 파일을 어떻게 불러오는지 따라가며 fetch, Promise, async/await를 정리했습니다.
---

어제 정리한 글에서 JavaScript가 `posts/` 폴더의 마크다운 파일을 불러온다고 한 줄로 적고 넘어갔습니다. 오늘은 그 한 줄이 실제로 어떻게 돌아가는지 코드를 따라가 봤습니다.

## 파일을 "기다려야" 하는 이유

브라우저가 파일을 불러오는 데는 시간이 걸립니다. 그동안 페이지 전체가 멈춰 있으면 곤란하겠죠. 그래서 JavaScript는 "다 되면 알려 줄게"라는 약속을 먼저 돌려줍니다. 이 약속이 **Promise**입니다.

`fetch`는 바로 이 Promise를 돌려주는 함수입니다.

```js
const promise = fetch('posts/index.json');
// 아직 파일 내용이 아니라 "나중에 응답이 올 거라는 약속"이다
```

## async/await: 기다리는 코드를 읽기 쉽게

Promise를 그대로 쓰면 `.then()`이 줄줄이 이어집니다. `async`/`await`를 쓰면 위에서 아래로 읽히는 평범한 코드처럼 쓸 수 있습니다.

이 블로그의 `js/posts.js`에 있는 함수가 딱 그 예입니다.

```js
async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url} 을(를) 불러오지 못했습니다 (${res.status})`);
  return res.text();
}
```

- `async`를 붙인 함수 안에서만 `await`를 쓸 수 있습니다.
- `await fetch(...)`는 응답이 올 때까지 이 함수 안에서만 기다립니다. 페이지는 멈추지 않습니다.
- `res.ok`로 성공했는지 확인합니다. 파일이 없어서 404가 와도 `fetch`는 실패로 치지 않기 때문에 직접 확인해야 한다는 점이 의외였습니다.

## 여러 글을 한꺼번에 불러오기

글 목록을 만들려면 `index.json`에 적힌 파일을 모두 읽어야 합니다. 하나씩 차례로 기다리면 느리니까, 한꺼번에 요청하고 전부 끝나기를 기다립니다.

```js
const results = await Promise.allSettled(slugs.map(loadPost));
```

`Promise.all` 대신 `Promise.allSettled`를 쓴 이유도 알게 됐습니다.

| | 하나가 실패하면 |
| --- | --- |
| `Promise.all` | 전체가 실패한다 |
| `Promise.allSettled` | 성공한 것만 골라 쓸 수 있다 |

글 하나에 문제가 있다고 블로그 목록 전체가 안 보이면 안 되니까, `allSettled`로 성공한 글만 걸러서 보여 줍니다.

## 정리

> `fetch`는 약속(Promise)을 주고, `await`는 그 약속이 지켜질 때까지 기다린다.

- 불러오기는 시간이 걸리니 Promise로 다룬다.
- `async`/`await`로 쓰면 순서대로 읽히는 코드가 된다.
- `fetch`는 404를 실패로 보지 않으니 `res.ok`를 꼭 확인한다.
- 여러 개를 동시에 불러올 때 하나의 실패가 전체를 막지 않게 하려면 `Promise.allSettled`.

다음에는 불러온 마크다운 글이 어떻게 HTML로 바뀌는지, 마크다운 변환기 코드를 들여다볼 생각입니다.
