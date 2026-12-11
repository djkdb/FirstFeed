---
name: firstfeed-reels
description: FirstFeed 릴스(Remotion 컴포지션 · 모션 규칙 · 영상 뽑기 · ffmpeg 음량 · 자동 릴스 · 출처 화면)를 고칠 때 먼저 읽는 이 레포 전용 규칙. remotion-best-practices · remotion-render · remotion-captions · ffmpeg 스킬과 부딪히면 이 문서가 이긴다. "릴스", "Remotion", "영상 뽑기", "모션", "자막", "ffmpeg", "음량", "자동 릴스" 작업이면 이 스킬을 먼저 쓸 것.
---

# FirstFeed 릴스 — 이 레포에서만 지킬 것

공식 Remotion 스킬(`remotion-best-practices` · `remotion-render` · `remotion-captions`)과 `ffmpeg` 스킬은 **새 Remotion 프로젝트**를 기준으로 쓰여 있다.
FirstFeed 는 이미 정해 둔 것이 있어서, 아래와 부딪히면 **아래가 이긴다**(근거: `docs/decisions.md` 2026-11-06 · 2026-10-15).

## 공식 스킬과 다르게 하는 것

| 공식 스킬이 말하는 것 | 이 레포 |
|---|---|
| Remotion 이 브라우저를 직접 받게 둬라, `browserExecutable` 을 넘기지 마라(remotion-render) | **앱은 브라우저를 받지 않는다.** `npx playwright install chromium` 이 깐 것을 `remotionBrowser()`(`server/src/reels/render.ts`)로 넘긴다 |
| `npx remotion studio` 로 미리보기를 열어라 | Studio 를 쓰지 않는다. 미리보기는 편집 화면의 `@remotion/player`(`app/src/reels/Stage.tsx`) — **편집 화면 = 굽는 영상**(같은 컴포지션 `app/src/reels/video/Reel.tsx`) |
| `npx create-video` · 새 프로젝트 · Tailwind | 새 프로젝트를 만들지 않는다. 컴포지션은 하나(`Reel.tsx`), 장면은 데이터(`ReelDoc`, `server/src/reels/model.ts`) |
| 버전 올리기(remotion-upgrade) · 최신 문서 버전(4.0.549) | **Remotion 4.0.541 고정**(app · server 모두 같은 판). 올릴 때는 결정을 먼저 적고 `render.browser.test.ts` 로 확인 |
| `@remotion/transitions` · light leaks 등 패키지 | 쓰지 않는다 — 전환 · 움직임도 우리 함수(`server/src/reels/motion.ts`)로 그려야 규칙 검사(`motionCheck.ts`)와 같은 계산이 된다 |
| 자막: Whisper 받아쓰기 → `Caption` JSON(remotion-captions) | 받아쓰기는 선택(`pip install faster-whisper` 한 사람만, `transcribe.ts`). 자막은 대본 문장 = 자막 한 줄(`scriptTimeline.ts`) |
| ffmpeg 로 이것저것 미리 변환 | ffmpeg 는 **있을 때만** 쓴다 — 없으면 원래 파일 그대로 + 이유를 화면에(음량 −14 LUFS 두 번 재기, `render.ts`). ffmpeg 를 필수로 만들지 않는다 |

## 어디에 무엇이

- 문서 모델 · 기본값: `server/src/reels/model.ts` · 설정값은 `server/src/config.ts`(`reels.*`) 한 곳
- 대본 → 타임라인: `scriptTimeline.ts` · 레이아웃(틀): `layouts.ts` · 배경 테마: `themed.ts`
- 모션 규칙(코드): `motionCheck.ts` — 자막 등장 ≤ 8 · 퇴장 ≤ 6 프레임, 강조 ≤ 2, **사진 · 영상 위 색 강조는 오류(`emphasis_unknown_bg`) → 형광펜(highlight)**, 글자는 안전 영역 `{x:0, y:240, w:1080, h:1440}` 안
- 자동 릴스(2026-12-11): `auto.ts`(주제 → 조사 → 훅 → 대본 → 출처 화면) · `faceless.ts`(얼굴 없는 정보 릴스 틀: 문장 → 컷 1~4개) · `sourceShot.ts`(원문 페이지에 형광펜 → 폰 크기 캡처)
- 장면 소품 `Scene.prop`(입력창 · 목록 · 숫자 · 낱말 카드): 고르기 · 움직임은 `server/src/reels/props.ts`(순수 함수), 그리기는 `app/src/reels/video/Props.tsx`. 소품 글자는 대본 문장에서만 잘라 온다
- 목표 숫자(운영자가 재 둔 AI 정보 릴스 6편): 장면 평균 1.4~1.8초 · 첫 컷 1초 안팎 — 글자만 바뀌는 슬라이드는 사용자가 「정말 별로」
- 영상 뽑기: `render.ts`(`@remotion/bundler` + `@remotion/renderer`), 720 · 1080 · 4K

## 고친 뒤 확인

1. `npx vitest run server/src/reels` — 단위 테스트(모션 규칙 · 타임라인 · 자동 릴스)
2. **영상 뽑기는 서버를 켤 때 화면 코드를 한 번만 묶는다**(`render.ts` bundleOnce) — `app/src/reels/video` 를 고쳤으면 서버를 다시 켠 뒤 뽑는다
3. 굽기를 건드렸으면 `npx vitest run server/src/reels/render.browser.test.ts`(실제 브라우저)
4. **눈으로 본다** — 편집 화면을 열어 장면마다 찍어 보고, 뽑은 영상은 프레임 판(`ffmpeg -i out.mp4 -vf "fps=1,scale=270:-1,tile=5x2" sheet.png`)으로 글자 잘림 · 겹침 · 가림을 본다
5. 프롬프트(`reel_script` · `reel_hooks` · `reel_motion`)를 바꿀 때는 기존 파일을 고치지 않고 `prompts/<이름>/vN.md` 새 판
