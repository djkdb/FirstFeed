// 설정의 유일한 출처.
// 기본값은 이 파일 한 곳에만 두고, 사용자가 화면에서 바꾼 값만 DB(settings 테이블)에 덮어쓴다.
// 설정을 읽을 때는 반드시 getSetting() 하나만 쓴다 — 기본값과 사용자 값이 어긋나는 곳이 생기지 않게.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** 환경에 따라 달라지는 값 (개발자용). 환경 변수는 이 파일에서만 읽는다. */
export const env = {
  repoRoot: REPO_ROOT,
  // 패키징 전까지는 레포 안 data/ 를 쓴다 (.gitignore 로 막혀 있음)
  dataDir: process.env.FIRSTFEED_DATA_DIR ?? path.join(REPO_ROOT, 'data'),
  promptsDir: path.join(REPO_ROOT, 'prompts'),
  // 같은 네트워크의 다른 기기가 이 서버로 사용자 구독의 AI 호출을 일으키지 못하게 이 컴퓨터 안에서만 연다
  host: '127.0.0.1',
  port: Number(process.env.FIRSTFEED_PORT ?? 4317),
};

/** AI 모델 별칭. CLI 의 --model 에 그대로 넘긴다 (`claude --help`: 'sonnet', 'opus' 같은 별칭 허용). */
export type ModelAlias = 'sonnet' | 'opus' | 'fable' | 'haiku';

/** CLI 의 --effort 단계 (`claude --help`: low, medium, high, xhigh, max) */
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

/**
 * 사용자가 바꿀 수 있는 설정의 기본값.
 * 키를 더할 때는 여기에만 더한다. DB 에는 이 중 사용자가 바꾼 키만 저장된다.
 */
/**
 * 릴스 대본의 뼈대 규칙(2026-12-09 고도화 — 대본 v2 가 비트 · 장면을 낼 때만 건다). 근거와 정한 이유는 docs/service/릴스-계획.md 14장.
 * - minPoints: 핵심 문장 최소 개수 — 정보형 릴스라 「말할 거리」가 둘은 있어야 끝까지 볼 이유가 생긴다
 * - maxTension: 문제 · 긴장 문장 최대 — 길면 본론이 늦어진다
 * - maxSecondsToPoint: 첫 핵심 문장이 시작되기까지 읽는 시간(초, 추정) — 훅 뒤 바로 값을 주게. 처음 8 은 감이었고, v2 측정(2026-12-09, 8회)에서
 *   저장된 대본은 3.8~6.2초 · 이 규칙으로 다시 쓴 회차 0 — 결과를 바꾸지 않아 8 그대로(더 조이면 재작성만 는다)
 * - shotMax: 장면 지시 한 줄 글자 수
 */
const REEL_STRUCTURE = { minPoints: 2, maxTension: 2, maxSecondsToPoint: 8, shotMax: 60 };

export const DEFAULTS = {
  /** 사용할 AI 공급자. 지금은 Claude Code CLI 하나 (Codex·Gemini 는 11월) */
  'ai.provider': 'claude' as const,

  /**
   * 과제별 모델. 왕복이 잦거나 단순한 과제는 빠른 sonnet, 품질이 결과를 좌우하는 과제는 opus.
   * 여기에 없는 과제는 'default' 를 쓴다.
   */
  'ai.taskModels': {
    default: 'sonnet',
    // sonnet — 인터뷰 왕복·사실 추출·스모크
    smoke_extract: 'sonnet',
    smoke_context_probe: 'sonnet',
    identity_followup: 'sonnet',
    task_extract: 'sonnet',
    // 공지 캡처 글 옮기기(이미지 읽기 도구만) — 읽은 글은 사용자가 확인한다
    notice_read: 'sonnet',
    // 공고 찾기(웹 검색만) · 공고 글에서 활동 칸 채우기(결정 2026-11-30)
    activity_search: 'sonnet',
    activity_fill: 'sonnet',
    // 카드뉴스 소재 · 주제 리서치(웹 검색만, 2026-12-09) — 찾은 사실은 사용자가 고른 뒤에야 소재 원문이 된다
    topic_research: 'sonnet',
    insight_read: 'sonnet',
    // opus — 정체성 프로필·브랜딩·카피 생성·자기 평가
    identity_profile: 'opus',
    identity_alternatives: 'opus',
    // 브랜딩 키트는 글·시각 두 호출 (결정 2026-10-14 · 브랜딩 키트 설계)
    brand_words: 'opus',
    brand_visual: 'opus',
    // 개성 캐릭터 추천 3안(2026-11-08) — 브랜딩과 같은 모델. 고르는 값은 표 안에서만, 자기 평가 없음
    character_suggest: 'opus',
    cover_titles: 'opus',
    // 30일 뒤 미리보기의 시리즈 계획 — 제목 카피라 표지 제목과 같은 모델 (FR-BR-6)
    series_plan: 'opus',
    card_body: 'opus',
    // 카드뉴스 채팅으로 고치기(FR-MK-3) — 카드 글을 다시 쓰는 일이라 본문과 같은 모델
    card_chat: 'opus',
    reel_script: 'opus',
    // 릴스 훅 후보(원형 4) — 짧고 사람이 고르므로 sonnet · 자기 평가 없음(2026-11-30)
    reel_hooks: 'sonnet',
    // 릴스 모션그래픽(결정 2026-11-08) — 사용자가 「오퍼스 5.5로」라고 지정. 별칭 opus 가 지금 Opus 5.5 로 간다(11-04 토큰 측정의 실제 모델 이름)
    reel_motion: 'opus',
    caption_set: 'opus',
    // 중간 발표용 최소 캡션 (결정 2026-10-18 · FR-PB-1)
    caption_min: 'opus',
    // 성과 표 → 다음에 더 할 것 / 줄일 것(FR-IN-5 · 결정 2026-11-22). 숫자는 받기만 하고 만들지 않는다 — 표의 값만 인용(코드 규칙)
    insight_suggest: 'opus',
    self_review: 'opus',
  } as Record<string, ModelAlias>,

  /**
   * 과제별 노력 단계(--effort). 여기에 없으면 CLI 기본값.
   * 앱 호출은 --safe-mode 라 사용자 설정의 effort 를 읽지 않는다. 값은 실측(scripts/ai-effort-probe.ts)으로 정한다.
   */
  'ai.taskEffort': {} as Record<string, Effort>,
  /** JSON·스키마가 깨졌을 때 다시 요청하는 횟수 */
  'ai.maxJsonRetries': 1,
  /** 코드 규칙 위반·자기 평가의 사실 오류/깨짐으로 재작성하는 횟수 (성공 지표 "재작성 2회 이내") */
  'ai.maxRewrites': 2,
  /**
   * 자기 평가 호출이 실패했을 때(시간 초과 · 형식 깨짐 등) 자기 평가만 다시 부르는 횟수. 그래도 실패하면 결과를 저장하지 않는다.
   * 사용량 한도 · 취소는 다시 부르지 않고 바로 멈춘다(사용자 결정 2026-12-01 — 전에는 확인 없이 결과를 살렸다)
   */
  'ai.reviewRetries': 1,
  /** 동시에 돌릴 AI 호출 수. CLI 하나가 구독 사용량을 같이 쓰므로 기본은 하나씩 */
  'ai.concurrency': 1,
  /** 일반 호출 제한 시간(ms) */
  'ai.timeoutMs': 180_000,
  /**
   * 과제별 제한 시간(ms). 여기에 없으면 ai.timeoutMs.
   * opus 과제는 응답 시간이 크게 흔들려(2026-10-13 실측: 프로필 생성 27~149초, 자기 평가 18~74초)
   * 재작성처럼 프롬프트가 길어지면 180초를 넘을 수 있어서 늘린다.
   */
  'ai.taskTimeoutsMs': {
    identity_profile: 360_000,
    // 다른 방향은 프로필 두 개를 한 번에 써서 출력이 두 배
    identity_alternatives: 480_000,
    self_review: 240_000,
    brand_words: 300_000,
    brand_visual: 300_000,
    cover_titles: 300_000,
    // 본문은 카드 N장 + 그림 프롬프트를 한 번에 써서 출력이 길다
    card_body: 480_000,
    card_chat: 360_000,
    caption_min: 240_000,
    insight_suggest: 240_000,
    // 긴 공지에서 할 일 여러 개를 인용과 함께 쓴다(sonnet)
    task_extract: 240_000,
    reel_script: 300_000,
    activity_fill: 240_000,
  } as Record<string, number>,
  /** 웹 검색 호출 제한 시간(ms) — 검색은 1~3분 걸린다 (PRD 6-3) */
  'ai.webTimeoutMs': 300_000,
  /** 로그인(구독) 확인 결과를 기억하는 시간(ms). 실행 직전 확인을 매번 하면 호출마다 1초 남짓 느려진다 */
  'ai.authCacheMs': 60_000,
  /**
   * Claude Code 의 기본(코딩용) 시스템 프롬프트 대신 짧은 앱 전용 시스템 프롬프트(prompts/_system/app)를 쓴다.
   * 기본 프롬프트가 호출마다 약 1,340 토큰을 더했다(tests/results/2026-11-04-tokens-baseline.md). 끄면 CLI 기본 프롬프트 — 전/후 비교용
   */
  'ai.appSystemPrompt': true,
  /** 인터뷰 최소 질문 수 — 이보다 적으면 AI 가 "충분하다"고 해도 계속 묻는다 (CLAUDE.md 결정 5) */
  'identity.minTurns': 3,
  /** 인터뷰 최대 질문 수 — 여기서 멈춘다 */
  'identity.maxTurns': 10,
  /**
   * 프로필 만들기가 「근거 있는 축 3개 미만」으로 돌아온 뒤, 다시 만들 수 있게 되기까지 받아야 할 새 답 수.
   * AI 가상 사용자 테스트(2026-11-28 A0 ①)에서 돌아온 직후 버튼이 그대로 보여, 3문항 더 답하고 눌렀다가 또 71초 기다린 뒤 같은 이유로 돌아왔다
   */
  'identity.retryMinNewAnswers': 2,
  /** 지난 질문과 글자 유사도가 이 값 이상이면 같은 질문으로 본다. 임시값 — 테스트 세트로 재서 정한다 (결정 7) */
  'identity.duplicateQuestionThreshold': 0.6,
  /**
   * 인터뷰 다양화(2026-11-08, 꼬리질문 v3) — 각도를 아는 최근 질문 window 개 안에서 각도 minDistinctLenses 가지 이상,
   * 각도를 아는 질문이 formatBy 개가 될 때까지 모두 글로 답하기면 다른 방식을 하나 섞게. 첫 값은 감 — 측정 뒤 바꾼다
   */
  'identity.variety': { window: 5, minDistinctLenses: 4, formatBy: 4 },
  /** 축끼리 글자 유사도가 이 값 이상이면 겹친다고 본다. 임시값 — 테스트 세트로 재서 정한다 (결정 7) */
  'identity.pillarOverlapThreshold': 0.5,
  /** 인용 최소 글자 수(공백·문장부호 제외). 너무 짧은 조각은 근거가 약해서 (CLAUDE.md 근거 규칙의 알려진 한계) */
  'identity.minQuoteChars': 4,
  /**
   * 인스타 글자 제한. 외부 자료가 서로 일치하지만 공식 원문 미확인 — 사용자가 실제 앱에서 확인하면 확정 (CLAUDE.md 결정 2026-10-14 · 브랜딩 키트 설계)
   */
  'brand.handleMax': 30,
  'brand.displayNameMax': 30,
  'brand.bioMax': 150,
  /**
   * 인스타가 실제로 글자 수를 어떻게 세는지(숫자 30·150 과 이모지 세기) 사용자가 앱에서 확인했는가. 확인 전(false)에는
   * 글자 수 옆에 「확인 대기」를 보인다(PRD v0.2 FR-BR-1). 확인하면 CLAUDE.md 결정에 결과를 남기고 true 로 (결정 2026-10-14 · 2026-10-18 · D)
   */
  'brand.instagramCountConfirmed': false,
  /** 바이오에 남길 링크 안내 문구 자리 (바이오 상한 = bioMax − 이 값). 0 이면 150자를 다 쓴다 */
  'brand.bioLinkReserve': 20,
  /** 글자/배경 최소 명암비 (FR-BR-2, WCAG AA 본문) */
  'brand.minContrast': 4.5,
  /**
   * 근거 대조(숫자·영문 이름)에서 통과시킬 흔한 영문 약어. 공용 규칙이라 바이오·카드 문구 등 모든 생성에 적용된다.
   * 항목마다 이유 필수, 실제로 걸린 것만 넣고 짧게 유지. "대문자 몇 자 이하" 같은 일반 규칙은 쓰지 않는다 — GPT 같은 이름까지 통과시켜서
   * (결정 2026-10-14 · 브랜딩 키트 다듬기)
   */
  'grounding.commonEnglish': [
    { term: 'DM', reason: '인스타 다이렉트 메시지를 부르는 흔한 말. 이름이 아니다 — 2026-10-14 바이오 "협업 제안은 DM" 이 english_not_in_source 로 걸림' },
  ] as Array<{ term: string; reason: string }>,
  /**
   * 카드 렌더링 브라우저 (결정 2026-10-15 · FR-TP). auto = Playwright Chromium(기준 브라우저) → 설치된 Chrome → 없으면 설치 명령 안내.
   * 앱은 브라우저를 내려받지 않는다
   */
  'render.browser': 'auto' as 'auto' | 'chromium' | 'chrome',
  /**
   * 대체 글꼴로 찍혀도 실패로 보지 않는 글꼴 — 이모지 전용. 앱에 넣은 OFL 폰트에는 이모지 글리프가 없어서 이모지는 늘 OS 이모지 글꼴로 찍힌다
   * (그래서 이모지 모양은 OS 마다 다르다 — 글자 폰트와 달리 막을 방법이 없다)
   */
  'render.emojiFonts': ['Apple Color Emoji', 'Noto Color Emoji', 'Segoe UI Emoji'] as string[],
  /** 본문 카드 수 범위 — 표지에 개수 표현이 없고 사용자가 정하지 않았을 때 AI 가 이 안에서 정한다 (FR-MK-1 "소재 양에 따라 자동, 지정 가능") */
  'cards.bodyMin': 3,
  'cards.bodyMax': 7,
  /** 표지 제목 후보: 보여 줄 수(PRD: 6개)와 넉넉히 받을 수 — 규칙·렌더링에 걸린 것을 빼고 보여 준다 */
  'cards.coverShow': 6,
  'cards.coverAsk': 8,
  /** 본문 카드 근거 인용의 최소 글자 수(공백·문장부호 제외) — 너무 짧은 조각은 근거가 약해서 */
  'cards.minQuoteChars': 8,
  /** 넘칠 때 글자 크기를 줄여 보는 단계 (FR-TP-4). 마지막 단계에서도 넘치면 원고를 줄이라고 되돌린다 */
  /**
   * 표지 바탕색 규칙(templates/variant.ts). 고정 판은 그대로, 계획 칸 · 실제 카드 표지 · 공유 이미지 · 소개 페이지 내보내기 모두 같은 함수.
   * - checker(기본, 2026-11-04 사용자 지시): 게시 순번 홀짝으로 바탕색 / 주색 바둑판 — 축 색 변형은 축 순서가 불규칙해 격자 색이 무작위로 보였다
   * - single: 모든 표지가 고정 판 그대로 · pillar: 축마다 팔레트의 다른 색(2026-10-25 축 색 변형)
   */
  'render.coverColorRule': 'checker' as 'checker' | 'single' | 'pillar',
  'render.scaleSteps': [1, 0.94, 0.88, 0.82] as number[],
  /**
   * 인스타 프로필 격자에서 잘리는 자리를 뺀 안전 영역 — **확인됨(운영자가 실제 계정 @zun_it_ 의 웹·앱 프로필 격자에서 확인, 2026-10-18)**.
   * 격자 칸이 3:4 썸네일이라 4:5 카드(1080×1350)는 좌우가, 9:16 릴스 표지(1080×1920)는 위아래가 잘린다(9:16 릴스 표지 맨 위 요소가
   * 실제로 잘리는 것을 봄). 1350×3/4=1012.5 → 좌우 34px, 1080×4/3=1440 → 위아래 240px. 처음엔 외부 자료·레퍼런스 주석으로 넣은 값(2026-10-15)
   */
  'render.safeArea': {
    feed: { x: 34, y: 0, w: 1012, h: 1350 },
    reel: { x: 0, y: 240, w: 1080, h: 1440 },
  } as Record<'feed' | 'reel', { x: number; y: number; w: number; h: number }>,
  /**
   * 그림 바탕 표지(시안 F)의 글자 뒤 명암비 (결정 2026-10-18). 글자를 지운 화면에서 글자 줄 사각형 안 화소 밝기의 이 분위값을
   * 바탕 밝기로 본다 — 0.95 면 가장 밝은 5% 경계(밝은 글자 기준). 평균을 쓰면 밝은 점이 섞인 그림에서 글자 일부가 안 읽혀도 통과한다
   */
  'render.photoContrastQuantile': 0.95,
  /** 그림 위 글자에 요구하는 명암비 — 본문 글자 기준(WCAG AA 4.5:1), 브랜딩 팔레트와 같은 값 */
  'render.photoMinContrast': 4.5,
  /**
   * 글자 뒤 어두운 띠의 진하기 단계(0~1). 앞에서부터 그려 보고 명암비를 넘는 첫 단계를 쓴다.
   * 테스트 그림 3장 × 브랜드 3개 × 표지·릴스 표지로 0~1 을 0.05 씩 잰 값(devlog 2026-10-18-01): 어두운 그림은 0 에서도 8.8:1 이상,
   * 밝은·복잡한 그림은 0.65(me)~0.7(doyun·seoyeon)부터 4.5:1. 그래서 옅은 0.3 부터 문턱 0.7 을 지나 1.0 까지
   */
  'render.photoShadeSteps': [0.3, 0.5, 0.7, 0.85, 1] as number[],
  /**
   * 업로드 폴더를 만들 곳 (결정 2026-10-18 · FR-PB-1). 사용자가 찾기 쉬운 곳 — 앱의 data/ 는 기본값으로 쓰지 않는다.
   * 「~」 는 홈 폴더. 화면에서 바꾸면 DB 에 저장
   */
  'publish.uploadRoot': '~/Downloads/FirstFeed',
  /**
   * 캡션 해시태그 상한 — 코드가 자른다(재작성 사유 아님). **공식 발표 · 도움말 원문 미확인**(결정 2026-10-18): 인스타 공식 @creators 의
   * Threads 발표(2025-12-18, 게시물·릴스 캡션 5개로 점진 적용) + 보도 여럿. 넘겼을 때 막는지·자르는지·댓글 해시태그도 세는지는 공식 설명 없음
   */
  'publish.maxHashtags': 5,
  /**
   * 캡션 마지막 줄을 댓글 유도 질문으로(FR-MK-7 · 2026-11-30) — 코드 규칙(commentPromptIssues)을 켠다. caption_min v2 와 짝이다:
   * v1 프롬프트는 질문을 요구하지 않아 이것을 켜면 재작성만 늘어난다(측정 때 v1 은 꺼서 잰다)
   */
  'publish.captionCommentPrompt': true,
  /**
   * 폰으로 받기(FR-PB-5 · 결정 2026-10-24) 서버가 열려 있는 시간(분). 지나면 저절로 닫힌다 — 같은 네트워크에 여는 서버라 짧게.
   * 사용자 지시 「10분 뒤 자동 종료」
   */
  'publish.phoneShareMinutes': 10,
  /**
   * 발표용 「미리 만든 결과」 기준 시각(ISO, UTC) — 이 시각 이전에 만든 프로필·키트·카드 세트에 화면이 배지를 붙인다(결정 2026-10-18).
   * null 이면 표시 안 함. 「점검」 탭에서 켜고 끈다
   */
  'demo.premadeBefore': null as string | null,
  /** 30일 뒤 미리보기 격자 칸 수 = 처음 계획할 게시물 수. 인스타 프로필 격자 3열 × 3줄(사용자 지시 「첫 9개」, 결정 2026-10-21) */
  'preview.gridCells': 9,
  /**
   * 계획을 만들 때 같은 축이 같은 열에 이어지지 않게 칸 순서를 맞출지(preview/arrange.ts, 결정 2026-10-25 · 줄무늬).
   * 축 색 변형 때문에 생긴 것이라, 표지 색이 위치 바둑판(checker)이 된 뒤로는 색과 상관없어 기본 끔(2026-11-04). 켜면 「칸 순서 맞추기」 버튼도 보인다
   */
  'preview.arrangeByPillar': false,
  /**
   * 「오늘 올릴 것」 올리는 간격(결정 2026-10-24): every3 = 3일마다 1개(기본) · twice = 주 2회(3일 · 4일 번갈아) · thrice = 주 3회(2 · 2 · 3일).
   * 화면에서 바꾸면 DB
   */
  'home.cadence': 'every3' as 'every3' | 'twice' | 'thrice',
  /** 「오늘 올릴 것」 계획 시작일(YYYY-MM-DD). null 이면 홈을 처음 연 날로 정해 저장한다 */
  'home.startDate': null as string | null,
  /**
   * 계획 제목끼리 · 이미 만든 카드 표지와 「거의 같은 제목」 기준 — 글자 두 개 묶음 겹침(rules/similarity.ts, 자카드) 이 값 이상이면 재작성 사유.
   * 데모 격자(site/data/demo.json, 2026-10-22) 36쌍 + 공개 fixture me 의 v1·v2·v3 계획 각 36쌍에서 잼(devlog 2026-10-24-01):
   * 거의 같은 쌍 「…이틀 헤맨 이야기 / …이틀 헤맨 순서」 0.643, 그다음이 0.150(「…만든 첫 웹페이지 / …만든 페이지」 — 다른 소재),
   * 「내 말로」만 겹친 3·6번 0.111, me 의 다른 소재 쌍 최대 0.105. 두 낱말 표현 하나만 겹쳐도 0.1~0.15 라 그 아래로는 다른 소재와
   * 가를 수 없어서, 표현 반복은 프롬프트(v4)에 맡기고 코드는 거의 같은 제목만 잡는다 — 0.15 와 0.643 사이의 0.4
   */
  'preview.titleOverlapThreshold': 0.4,
  /** 캐러셀 최대 장수 — **확인됨**: 인스타 도움말 원문 "You can upload up to 20 photos and videos … as a single post"(help.instagram.com/269314186824048). 넘으면 업로드 폴더를 안 만든다(결정 2026-10-18) */
  'publish.maxCarousel': 20,
  /**
   * 티스토리 · 리틀리 브라우저 발행(사용자 결정 2026-11-20 — 티스토리 완전 자동 발행, 리틀리 자동 입력 · 저장은 사용자).
   * 공식 API 가 없어(티스토리 글쓰기 API 2024 종료, 리틀리 공개 API 못 찾음) 사용자 컴퓨터의 브라우저 창을 열어 사용자가 직접 로그인한 뒤 앱이 화면을 채운다.
   * 앱은 비밀번호를 받지 않고, 로그인은 이 앱 전용 브라우저 프로필(data 폴더)에만 남는다
   */
  /** 티스토리 블로그 이름 — 「이름.tistory.com」 의 이름. null 이면 화면이 먼저 묻는다 */
  'blog.tistory.name': null as string | null,
  /** 발행할 때 공개 범위 — public(공개) · private(비공개). 화면에서 바꾸면 DB */
  'blog.tistory.visibility': 'public' as 'public' | 'private',
  /** 티스토리 태그 최대 개수 — 캡션 해시태그에서 앞에서부터 */
  'blog.tistory.maxTags': 10,
  /** 리틀리 편집 화면 주소 */
  'blog.litly.adminUrl': 'https://litt.ly/admin',
  /** 열린 창에서 사용자가 로그인하기를 기다리는 시간(분) — 지나면 그만두고 다시 하라고 알린다 */
  'blog.loginWaitMinutes': 5,
  /** 브라우저 창을 띄우지 않고 돌릴지 — 테스트에서만 true(사용자는 창에서 로그인해야 해서 false) */
  'blog.headless': false,
  /** 릴스에 올리는 영상 · 사진 · 소리 한 개의 최대 크기 — 휴대폰 세로 영상 1분이 보통 100~300MB 라 넉넉히 */
  'reels.maxUploadBytes': 2 * 1024 * 1024 * 1024,
  /**
   * 뽑은 릴스의 최종 음량 목표(LUFS, ffmpeg loudnorm). **외부 자료 등급** — 「인스타 기준 약 −14」는 공식 원문을 확인 못 함(결정 2026-11-05 · 0-10).
   * ffmpeg 가 없거나 소리가 없으면 맞추지 않고 그대로 둔다
   */
  'reels.targetLufs': -14,
  /**
   * 영상 뽑기에서 Remotion 이 번들 페이지를 열었는데 「Visited … but got no response」가 나면 다시 해 보는 횟수.
   * 컴퓨터가 바쁠 때 여러 탭이 동시에 페이지를 열면 생긴다(2026-12-09 부하 재현, docs/errors.md) — 다시 할 때는 탭 1개로 찍는다.
   * Remotion 은 이 경우를 스스로 다시 하지 않는다. 다른 오류는 다시 하지 않는다
   */
  'reels.renderNoResponseRetries': 2,
  /**
   * 릴스 대본(FR-MK-4 · 2026-11-30). 길이 15~30초 · 문장 4~10개는 계획(docs/service/릴스-계획.md 4장 2). charsPerSec 6.5 는 감 —
   * 한국어 낭독은 초당 5~7음절이라는 통념에서 가운데를 잡았다. 실제 TTS · 녹음 길이로 재서 바꾼다(검사 길이는 「추정」이라고 화면에 쓴다)
   */
  /**
   * 목소리(TTS, 사용자 결정 2026-12-01): 기본은 이 컴퓨터에서 도는 Supertonic 3(무료 · 10목소리), 원하면 Fish Audio · ElevenLabs(사용자 키).
   * choice 는 사용자가 설정 화면에서 고른 것, consent 는 엔진마다 동의한 때(ISO 시각) — 동의 전엔 부르지 않는다(FR-AC-7)
   */
  'voice.choice': { engine: 'local', localVoice: 'F1', fishVoiceId: null, elevenVoiceId: null } as { engine: 'local' | 'fish' | 'elevenlabs'; localVoice: string; fishVoiceId: string | null; elevenVoiceId: string | null },
  'voice.consent': { local: null, fish: null, elevenlabs: null } as Record<'local' | 'fish' | 'elevenlabs', string | null>,
  /** 기본 목소리 — steps(다듬기 횟수) · speed 는 공식 예제 기본값(8 · 1.05), gapSeconds 는 긴 글을 나눌 때 사이 쉼 */
  'voice.local': { steps: 8, speed: 1.05, gapSeconds: 0.3 },
  /** 외부 목소리 모델 — Fish 는 무료 판 고정(모르는 값은 유료로 떨어진다는 문서 내용, 결정 2026-11-05), ElevenLabs 는 한국어를 읽는 다국어 모델 */
  'voice.cloud': { fishModel: 's2.1-pro-free', elevenModel: 'eleven_multilingual_v2', fishSpeed: 1 },
  /** 릴스에 넣을 때 문장 사이 쉼(초) */
  'voice.reelGapSeconds': 0.2,
  /**
   * 주제로 자동 릴스(2026-12-11, 사용자 「주제 리서치 → 대본 → 자동 릴스, 얼굴 없는 AI 정보 크리에이터처럼」 · 「주제만 넣고 끝까지」).
   * - maxShots: 출처 화면을 찍을 사실 수(장면이 너무 같은 꼴로 반복되지 않게 · 찍는 시간이 길어지지 않게) — 감으로 정한 첫 값
   * - shotTimeoutMs: 출처 페이지 한 곳을 여는 데 기다리는 최대 시간
   * - shotViewport: 폰 크기로 열어 세로(9:16) 화면 그대로 찍는다 — 2배로 찍어 1080×1920
   * - minMatch: 문장과 사실이 이만큼(숫자 · 영문 · 두 글자 이상 낱말) 겹쳐야 그 문장 장면에 그 사실의 출처 화면을 쓴다
   * - shotTokenRatio: 요약이 원문을 풀어 쓴 경우 요약 낱말의 이 비율 이상이 한 문단에 함께 있어야 그 문단을 칠한다
   *   (2026-12-11 code.claude.com 세 건으로 잼 — 맞는 두 문단은 7/8 · 11/12, 다른 기능을 설명한 한국어 요약은 0.6 을 넘는 문단이 없어 버림.
   *   세 건뿐이라 기준값으로는 약하다 — 측정을 늘리면 다시 잰다)
   */
  'reels.auto': { maxShots: 3, shotTimeoutMs: 15_000, shotViewport: { w: 540, h: 960 }, minMatch: 2, shotTokenRatio: 0.6 },
  'reels.script': { minSentences: 4, maxSentences: 10, minSeconds: 15, maxSeconds: 30, charsPerSec: 6.5, sayMax: 60, hookSayMax: 40, screenMax: 16, coverMax: 24, ...REEL_STRUCTURE },
  /**
   * 릴스 모션 규칙(결정 2026-11-08). 단위는 프레임(30fps).
   * - minHoldFrames: 등장이 끝나고 퇴장이 시작되기 전, 글자가 다 보이는 시간의 최소 — 0.4초. 읽을 틈 없이 움직이기만 하면 모션이 글을 가린다
   * - subtitleMaxEnter · subtitleMaxExit: 자막은 말과 같이 가야 해서 등장 · 퇴장을 짧게(0.27초 · 0.2초)
   * - maxEnterFrames · maxExitFrames · maxTransitionFrames: 1초 · 0.67초 · 0.67초 — 그보다 길면 릴스 속도에 비해 늘어진다
   * - maxEmphasis: 글자 하나에 강조 낱말 수
   * 감으로 정한 첫 값이다 — 측정(tests/results/2026-11-08-reel-motion.md) 뒤 바꾼다
   */
  'reels.motion': { minHoldFrames: 12, subtitleMaxEnter: 8, subtitleMaxExit: 6, maxEnterFrames: 30, maxExitFrames: 20, maxTransitionFrames: 20, maxEmphasis: 2 },
  /** 선택 기능 받아쓰기(faster-whisper) 모델 — 클수록 정확하고 느리다(결정 2026-11-06) */
  'reels.whisperModel': 'small',
  /** 받아쓰기 프로그램이 「없음」이었을 때 다시 확인하기까지(초) — 확인마다 python3 를 띄워서, 릴스 화면을 열 때마다 하지 않는다. 「있음」은 다시 확인하지 않는다 */
  'reels.whisperRecheckSeconds': 30,
  /**
   * 성과 분석(FR-IN-2~6 · 사용자 결정 2026-11-22). 숫자는 앱이 Metricool 공식 MCP 서버에서 직접 받는다(AI 를 거치지 않음).
   * mcpUrl 은 2026-11-22 에 확인한 주소(인증 없이 POST → 401 + resource_metadata). 인증 서버 주소는 실행할 때 메타데이터에서 읽는다
   */
  'insights.metricool.mcpUrl': 'https://ai.metricool.com/mcp',
  /** 쓸 Metricool 브랜드 ID. null 이면 브랜드가 하나일 때 그것을 쓰고, 여럿이면 설정 탭에서 고르게 한다 */
  'insights.metricool.brandId': null as string | null,
  /**
   * Metricool 측정 항목 ID — 2026-11-22 Metricool 커넥터의 getAnalyticsAvailableMetrics(instagram · posts / reels)로 확인.
   * 지원 끝난 항목(IGPO09 · 11 · 16 · 18 · 20 · 21, IGRE13 · 15)은 쓰지 않는다. 릴스에는 종류 칸이 없어 종류를 REELS 로 적는다.
   * 실제 계정의 행 값 모양(날짜 YYYYMMDDHHMMSS 등)은 피드 게시물만 커넥터로 본 것 — 릴스 행은 아직 실제로 받아 보지 못했다
   */
  'insights.metricool.postFields': {
    publishedAt: 'IGPO02',
    content: 'IGPO03',
    id: 'IGPO04',
    url: 'IGPO06',
    type: 'IGPO07',
    comments: 'IGPO08',
    likes: 'IGPO13',
    reach: 'IGPO14',
    saved: 'IGPO15',
    shares: 'IGPO27',
    views: 'IGPO28',
  } as Record<string, string>,
  'insights.metricool.reelFields': {
    publishedAt: 'IGRE02',
    content: 'IGRE03',
    id: 'IGRE04',
    url: 'IGRE06',
    comments: 'IGRE07',
    likes: 'IGRE10',
    reach: 'IGRE11',
    saved: 'IGRE12',
    shares: 'IGRE21',
    views: 'IGRE23',
  } as Record<string, string>,
  /** 불러올 기간(일). FirstFeed 를 쓰기 시작한 날(첫 세트 · 홈 시작일)이 더 앞이면 그날 − 잇기 범위까지 늘린다 */
  'insights.fetchDays': 90,
  /** Metricool 요청 하나의 제한 시간(ms) */
  'insights.fetchTimeoutMs': 60_000,
  /** 로그인 창에서 돌아오기를 기다리는 시간(분) — 지나면 그 연결 시도(state)는 버린다 */
  'insights.oauthStateMinutes': 10,
  /** 접근 토큰이 끝나기 이만큼(초) 전에 미리 새로 받는다 */
  'insights.tokenRefreshMarginSec': 60,
  /** 잇기 후보: 「올렸어요」 날짜 앞뒤 이 날수 안에 올라간 게시물만 */
  'insights.matchWindowDays': 3,
  /** 게시 뒤 이 시간이 지나야 분석에 쓴다(FR-IN-3). 그 전에는 「집계 중」 */
  'insights.matureHours': 48,
  /** 묶음의 사용 가능한 표본이 이보다 적으면 결론을 내지 않는다(FR-IN-4) */
  'insights.minSamples': 3,
  /** 수락한 성과 변경이 프로필에 머무는 날수(FR-IN-6 「3주」) — 지나면 생성 입력에서 빠진다 */
  'insights.acceptDays': 21,
  /** 제안 최대 개수(FR-IN-5) */
  'insights.maxSuggestions': 3,
  /** 제안 한 문장의 최대 글자 수 */
  'insights.suggestionMaxChars': 80,
  /** 프로필에 더할 규칙 한 줄의 최대 글자 수(말투 규칙 · 피할 것 한 줄) */
  'insights.ruleMaxChars': 80,
  // ---------- 대외활동 · 협찬(FR-OP-1·2·4·5 · 결정 2026-11-30) ----------
  /** 공지 하나에서 뽑는 할 일 최대 개수 — 공지 하나에 제출물이 이보다 많으면 공지를 나눠 넣는다 */
  'activities.maxTasks': 20,
  /** 붙여넣는 공지 원문 최대 글자 수 — 긴 모집 공지(약 3천~6천 자)를 넉넉히 */
  'activities.noticeMaxChars': 20_000,
  /** 홈 「다가오는 마감」 · 대시보드 강조에 쓰는 남은 날 수(D-3 이내) — PRD FR-OP-5 */
  'activities.dueSoonDays': 3,
  /** 한 주(월~일)에 마감이 이 개수 이상이면 「마감 몰린 주」 경고. 첫 값 3 은 감 — 써 보고 바꾼다 */
  'activities.crowdedWeek': 3,
  /** 「공고 찾기」 후보 최대 개수 */
  'activities.searchMax': 3,
  /**
   * 앱이 공고 페이지를 직접 받아 와도 되는 사이트(호스트 이름 그대로, 예: 'www.example.go.kr').
   * **사람이 그 사이트의 이용약관 · robots.txt 를 읽고 자동 접속이 허용될 때만 넣는다**(결정 2026-11-30 — 링커리어는 약관이 금지).
   * 여기 없는 사이트는 사용자가 링크를 열어 공고 글을 붙여넣는다. 첫 값은 비어 있다(아직 확인한 사이트 없음)
   */
  'activities.fetchAllowedHosts': [] as string[],
  /** 받아 오는 공고 페이지 최대 크기 · 제한 시간 */
  'activities.fetchMaxBytes': 3 * 1024 * 1024,
  'activities.fetchTimeoutMs': 15_000,
  /** 카드뉴스 소재 · 주제 리서치(웹 검색)로 모을 사실 최대 개수 */
  'sources.researchMax': 8,
  /** RSS 피드: 등록 최대 개수 · 피드마다 보여 줄 최근 글 수 · 글 한 개에서 소재로 옮길 최대 글자 수 */
  'sources.rssMaxFeeds': 20,
  'sources.rssItemsPerFeed': 10,
  'sources.rssExcerptChars': 2000,
  /** RSS 피드 받기 최대 크기 · 제한 시간 */
  'sources.rssMaxBytes': 3 * 1024 * 1024,
  'sources.rssTimeoutMs': 10_000,
  /** 올리는 그림(프로필 사진 등) 최대 크기. 1080×1080 PNG 가 보통 1~3MB 라 넉넉히 */
  'brand.maxUploadBytes': 8 * 1024 * 1024,
  /**
   * 과제별 프롬프트 활성 버전. 없으면 v1.
   * self_review v2: 프로필의 축 겹침을 broken 으로 잡는다 (전후 측정 tests/results/2026-10-14-identity-v1-review-*.md, 결정 2026-10-14)
   * identity_profile v2 · identity_followup v2: 전후 측정 tests/results/2026-10-14-identity-{profile,followup}-v*.md (devlog 2026-10-14-01)
   * brand_visual v2 · brand_words_review v2: 전후 측정 tests/results/2026-10-14-brand-visualv{1,2}-reviewv{1,2}.md (devlog 2026-10-14-04)
   */
  'prompts.activeVersions': {
    self_review: 'v2',
    // identity_followup v2 → v4 · identity_profile v2 → v3 (인터뷰 다양화, 사용자 지시 2026-11-08). 가상 응답자 시뮬레이션(AI 생성 답) 4명:
    // 각도 5~6가지 · 방식 3가지(v2 는 글만) · 질문끼리 최대 유사도 낮음, 앱처럼 모자라면 더 묻게 하니 프로필 저장 v2 3/4(minji 10턴 실패) · v4 4/4(minji 8턴).
    // 6턴 한 번만 재면 v3 · v4 가 needs_more 1/4 저장이라 흔들림이 크다(1회씩) — tests/results/2026-11-08-interview-sim-*.md, devlog 2026-11-08-02
    identity_profile: 'v3',
    // ~~v4~~ → v5(사용자 시뮬레이션 2026-11-09): 「왜 묻나요?」가 사용자를 「이 사람」으로 불렀다. 가상 응답자 4명 × 6질문에서
    // v4 는 why_third_person 재작성 5번(질문 24개) · v5 는 0번(재작성 0) — tests/results/2026-11-09-interview-sim-why-v*.md
    identity_followup: 'v5',
    brand_visual: 'v2',
    brand_words_review: 'v2',
    // 첫 실제 실행에서 v1 의 "인용 밖 사실 = fact" 가 소재의 다른 곳에 있는 사실까지 막아 세트가 실패 (devlog 2026-10-15-02)
    // ~~card_body_review v2~~ → v3, card_body v1 → v2: 소재 밖 용어 풀이 표시(결정 2026-10-15 · 카드 풀이·그림 사람 규칙).
    // 측정 tests/results/2026-10-15-cards-gloss-v1-v2.md — v2 풀이 4개 모두 표시, 자기 평가 v3 고정 입력 8/8 (devlog 2026-10-15-04)
    // card_body v2 → v3 · card_body_review v3 → v4 · caption_min_review v1 → v2 (결정 2026-10-18 · A·B·C).
    // ~~측정 tests/results/2026-10-20-cards-real-v3.md(실제 소재 저장 6/6, 10-18 은 5/1)~~ — 그 회차는 옛 판으로 돈 측정이었다(파일 9줄 정정 메모).
    // 새 판으로 다시 잰 것: 2026-10-21-cards-real-v3.md · -gen-v3.md — 세트 저장/실패 실제 소재 5/1(옛 판 6/0) · AI 생성 6/0(옛 판 5/1),
    // 표지 약속 빠짐은 0 으로(목적 달성), 실제 소재에서 이어 붙인 인용이 늘어 원인은 확인 못 함 — 활성 판은 그대로 둔다(devlog 2026-10-18-03).
    // 감상: 2026-10-20-feeling-review*.md(v3·v1 놓침 → v4·v2 잡음, 과잉 0)
    // card_body v3 → v4(2026-12-09, 사용자 결정): 본문 그림에 계정 캐릭터를 넣지 않는다 — 캐릭터는 표지 · 마무리 배경에만(코드가 프롬프트를 만든다)
    // 측정 tests/results/2026-12-09-cards-char-v3.md · -v4.md — 첫 생성에서 캐릭터를 부른 본문 그림 v3 2건 → v4 0, 저장 2/2 · 재작성 3 같음
    card_body: 'v4',
    card_body_review: 'v4',
    // v1 → v2(2026-11-30, FR-MK-7 댓글 유도): AI 생성 가상 사용자의 카드 세트 2개(3회 + 2회) — 마지막 줄이 질문 v1 0/5 · v2 5/5, 재작성 1 → 0, 미끼 0.
    // 규칙 publish.captionCommentPrompt 와 짝(tests/results/2026-11-30-caption-comment-v1-v2.md · -set2.md)
    caption_min: 'v2',
    caption_min_review: 'v2',
    // series_plan v1 → v3(사용자 결정 2026-10-22): v2 가 표지 제목답게 끌었지만 프로필에 없는 「자격증」이 나와, v3 에 근거 없는 사실(자격·경력·경험·성과) 금지 한 줄.
    // 같은 공개 fixture(me) 1회씩 — 규칙 첫 통과, v3 제목 9개에 지어낸 사실 없음(사람이 읽고 판정, devlog 2026-10-22-04)
    // ~~v3~~ → v4(사용자 결정 2026-10-24): 이미 만든 세트의 표지 제목을 넣고 같은 소재·표현 반복 금지. 데모 브랜드 v3 · v4 1회씩 — 겹침 규칙
    // (preview.titleOverlapThreshold) 위반 둘 다 0, 사람이 읽고 만든 카드 소재 반복 v3 1 → v4 0 (devlog 2026-10-24-01)
    series_plan: 'v4',
    reel_motion: 'v1',
    // 성과 제안(2026-11-22) — 첫 판. 실제 AI 로는 아직 재지 않았다(devlog 2026-11-22-01)
    insight_suggest: 'v2',
    insight_suggest_review: 'v1',
    // 대외활동 할 일 뽑기(2026-11-30) — 첫 판. 실제 AI 로는 아직 재지 않았다
    task_extract: 'v1',
    notice_read: 'v1',
    // v1 → v2(2026-11-30): 같은 이름 3개 × 2회 실제 검색에서 v1 후보 13개 중 「모집 공고로 보임」 2 · 보도 · 기사 4 · 제목 없음 7,
    // v2 는 9개 중 9개가 모집 공고로 보임(그중 LG 글로벌 챌린저는 2회 모두 후보 0 — 보도 자료를 넣지 않음). tests/results/2026-11-30-activities-search-v*.md
    activity_search: 'v2',
    // 카드뉴스 소재 · 주제 리서치(2026-12-09) — 첫 판
    topic_research: 'v1',
    // v1 → v2(2026-12-09, 사용자 「개인화 · 개성 고도화」): 상징(motifs) · 3D/2D 섞기. 같은 날 3명(me 실제·공개 · doyun · seoyeon AI 생성) × 1회:
    // 통과 v1 3/3 · v2 3/3, 재작성 1 · 2(둘 다 설명 글의 근거 없는 말), v2 는 세트마다 3D 1안 이상 · 상징이 축과 맞음(code · chart · food) — tests/results/2026-12-09-character-suggest-v*-1209.md
    // 종류 6가지(사람 · 애니 · 로봇 더함)로 선택지 표가 바뀐 뒤 v2 다시: 3/3 통과 · 재작성 0, 로봇 1안 — tests/results/2026-12-09-character-suggest-v2-kinds-1209.md
    character_suggest: 'v2',
    activity_fill: 'v1',
    // 릴스 대본(2026-11-30) — 첫 판
    // v2(2026-12-09): 원형 9 · 훅 = 첫 프레임 헤드라인 — 측정 tests/results/2026-12-09-reel-script-v2-1209
    reel_hooks: 'v2',
    // v2(2026-12-09): 비트 · 장면 지시 — 저장 8/8 · 뼈대 8/8 · 사실 오류 재작성 11 → 6(v1 같은 날 측정 대비)
    reel_script: 'v2',
    // v1 → v3(2026-11-30, 사용자 요청 「조건 빠진 문장도 재작성」): 소재의 때 · 곳 · 회사 · 전제를 빼서 참 · 거짓이 달라지면 fact(재작성).
    // 고정 입력 8개 × 2회: 조건 빠짐을 잡음 v1 0/10 · v2 10/10(정답 밖 지적 17) · v3 10/10(정답 밖 0). 실제 생성 4소재 × 2회: 저장 v1 8/8 · v2 5/8 · v3 8/8,
    // 재작성 0 · 15 · 6, AI 호출 16 · 41 · 27. tests/results/2026-11-30-reel-review-*.md · reel-script-review-v*.md
    // v3 → v4(2026-12-01, 사용자 요청 「놓친 것도 잡게」): 조건 다섯 종류(때 · 지금은 바뀐 일의 시점 · 곳/회사 · 「~하면」 · 해당 범위)와 칸별 판단 순서.
    // 고정 입력 16개 × 3회: 처음 정답 v3 15/15 · v4 15/15, 더한 정답(「처음엔」 · 「같은 가게」) v3 2/21 · v4 21/21, 정답 밖 지적 1 · 3.
    // 실제 생성 4소재 × 2회: 저장 8/8 · 8/8, 재작성 6 · 10, AI 호출 27 · 34. tests/results/2026-12-01-reel-review-v*-ab.md · reel-script-review-v4.md
    // v4 → v5(2026-12-01, 사용자 요청 「부작용 두 개도 고쳐서」): 때 조건은 소재가 견준 갈래까지만 · 어순만 바꾼 옮김은 fact 아님 · 숫자를 붙여 다른 뜻이면 broken
    // (+ 코드 규칙 reads_as_clock). 고정 입력 27개 × 3회: 잡지 말 곳(「주말 대기 40분」 · 「settings.json … 세 가지」) v4 6/9 · v5 0/12,
    // 정답 v5 처음 12/12 · 더함 20/21 · 부작용 · 대조 8/9. 실제 생성: 저장 8/8, 재작성 10, AI 호출 32(v4 34). tests/results/2026-12-01-reel-review-v5-abcd.md
    // v5 → v7(2026-12-01, 사용자 요청 「놓친 것 두 개도 잡게」): 소재 표현 예외는 붙은 조건까지 옮겼을 때만 · 첫 장면 화면 글자도 같이 본다(v6) ·
    // 표지가 두 뜻으로 읽히고 넓은 뜻이 거짓이면 fact · 해당 범위는 「같은 · 그 · ~만」뿐(v7). 고정 입력 27개 × 3회: 정답 v5 40/42 · v7 42/42(매번 잡음 14/15곳, 나머지 1곳은
    // 코드 규칙이 먼저 잡음), 잡지 말 곳 0/12 그대로. 대신 실제 생성 저장 8/8 → 7/8, AI 호출 32 → 40. tests/results/2026-12-01-reel-review-v7-abcd.md
    reel_script_review: 'v7',
  } as Record<string, string>,
};

export type Settings = typeof DEFAULTS;
export type SettingKey = keyof Settings;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * 설정 하나를 읽는다. DB 에 사용자 값이 있으면 그것을, 없으면 기본값을 돌려준다.
 * 객체 설정(과제별 모델 등)은 기본값 위에 사용자 값을 얕게 덮어쓴다 — 사용자가 과제 하나만 바꿔도 나머지는 기본값이 유지되게.
 */
export function getSetting<K extends SettingKey>(db: DatabaseSync | null, key: K, userId = 1): Settings[K] {
  const fallback = DEFAULTS[key];
  if (!db) return fallback;
  const row = db.prepare('SELECT value_json FROM settings WHERE user_id = ? AND key = ?').get(userId, key) as
    | { value_json: string }
    | undefined;
  if (!row) return fallback;
  const stored: unknown = JSON.parse(row.value_json);
  if (isPlainObject(fallback) && isPlainObject(stored)) {
    return { ...(fallback as object), ...stored } as Settings[K];
  }
  return stored as Settings[K];
}

/** 사용자가 바꾼 설정을 저장한다. 기본값과 타입이 다르면 저장하지 않는다. */
export function setSetting<K extends SettingKey>(db: DatabaseSync, key: K, value: Settings[K], userId = 1): void {
  const fallback = DEFAULTS[key];
  // 기본값이 null 인 설정(예: demo.premadeBefore)은 null 또는 문자열 — 처음엔 typeof null('object')과 비교해 문자열을 거절했다(화면 확인에서 500)
  const sameKind =
    fallback === null
      ? value === null || typeof value === 'string'
      : isPlainObject(fallback)
        ? isPlainObject(value)
        : Array.isArray(fallback)
          ? Array.isArray(value)
          : typeof value === typeof fallback;
  if (!sameKind) {
    throw new Error(
      `설정 "${key}" 의 값 형식이 맞지 않습니다 (기대: ${isPlainObject(fallback) ? '객체' : Array.isArray(fallback) ? '목록' : typeof fallback}). 값을 고쳐 다시 저장하세요.`,
    );
  }
  if (key === 'grounding.commonEnglish') {
    const bad = (value as Settings['grounding.commonEnglish']).filter((e) => !e?.term?.trim() || !e?.reason?.trim());
    if (bad.length) throw new Error(`영문 약어 허용 목록의 항목마다 약어와 이유 한 줄이 필요합니다 (${bad.length}개 빠짐). 이유를 적어 다시 저장하세요.`);
  }
  db.prepare(
    `INSERT INTO settings (user_id, key, value_json, updated_at) VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
  ).run(userId, key, JSON.stringify(value));
}

/** 과제에 쓸 모델. 과제별 설정에 없으면 default. */
export function modelForTask(db: DatabaseSync | null, task: string, userId = 1): ModelAlias {
  const models = getSetting(db, 'ai.taskModels', userId);
  return models[task] ?? models.default ?? 'sonnet';
}

/** 근거 대조에서 통과시킬 흔한 영문 약어 (설정 grounding.commonEnglish 의 약어만) */
export function commonEnglishTerms(db: DatabaseSync | null, userId = 1): string[] {
  return getSetting(db, 'grounding.commonEnglish', userId).map((e) => e.term);
}
