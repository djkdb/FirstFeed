// AI 대기 단계 표시 (결정 2026-10-24): 서버가 알려 준 「지금 실제로 들어선 단계」(server/src/ai/adapter.ts JobStage)만 사람 말로 옮긴다.
// 진행 막대 · 남은 시간 짐작은 만들지 않는다 — 루프가 어디에 있는지 모르는 것을 아는 척하지 않으려고
export interface Stage {
  step: 'queued' | 'generate' | 'rules' | 'late' | 'review' | 'rewrite' | 'json_retry';
  task: string;
  call: number;
  since: string;
  reasons: string[];
}

/** 과제 이름 — 작업 콘솔 한 줄의 제목 */
export const TASK_LABEL: Record<string, string> = {
  identity_profile: '정체성 프로필 만들기',
  identity_followup: '인터뷰 꼬리질문',
  identity_alternatives: '다른 방향 두 개',
  brand_words: '아이디 · 이름 · 바이오 후보',
  brand_visual: '색 · 글꼴 · 그림 프롬프트',
  character_suggest: '개성 캐릭터 추천',
  cover_titles: '표지 제목 후보',
  card_body: '카드뉴스 본문',
  card_chat: '채팅으로 고치기',
  caption_min: '캡션',
  series_plan: '첫 9개 게시물 계획',
  reel_motion: '릴스 모션 제안',
  reel_hooks: '릴스 훅 후보',
  reel_script: '릴스 대본',
  insight_suggest: '다음에 할 것 제안',
  task_extract: '대외활동 할 일 뽑기',
  notice_read: '공지 캡처 읽기',
  activity_search: '대외활동 공고 찾기',
  activity_fill: '공고 글에서 활동 칸 채우기',
  smoke_extract: 'AI 시험 호출',
};
export const taskLabel = (task: string) => TASK_LABEL[task] ?? task;

/** 처음 쓸 때 과제마다 무엇을 하는지 */
const WRITING: Record<string, string> = {
  identity_profile: '답변에서 축 찾는 중',
  identity_followup: '다음 질문 고르는 중',
  identity_alternatives: '다른 방향 두 개 찾는 중',
  brand_words: '아이디 · 이름 · 바이오 후보 쓰는 중',
  brand_visual: '색 · 글꼴 · 그림 프롬프트 고르는 중',
  character_suggest: '프로필에 맞는 캐릭터 세 가지 고르는 중',
  cover_titles: '표지 제목 후보 쓰는 중',
  card_body: '본문 카드 쓰는 중',
  card_chat: '말한 대로 카드 고치는 중',
  caption_min: '캡션 쓰는 중',
  series_plan: '첫 9개 게시물 제목 계획하는 중',
  reel_motion: '글자 · 장면마다 움직임 고르는 중',
  reel_hooks: '첫 1초 훅을 원형마다 쓰는 중',
  reel_script: '고른 훅으로 문장 = 장면 대본 쓰는 중',
  insight_suggest: '성과 표에서 더 할 것 · 줄일 것 고르는 중',
  task_extract: '공지에서 내가 낼 할 일 뽑는 중',
  notice_read: '캡처의 공지 글 옮겨 적는 중',
  activity_search: '웹 검색으로 공고 찾는 중(페이지는 열지 않아요)',
  activity_fill: '공고 글에서 이름 · 기관 · 기간 · 표기 찾는 중',
  smoke_extract: '원문에서 사실 뽑는 중',
};

/** 코드 규칙 단계에서 과제마다 무엇을 대조하는지 */
const CHECKING: Record<string, string> = {
  identity_profile: '근거 확인 중 — 축마다 붙은 인용이 내 답에 실제로 있는지',
  brand_visual: '규칙 확인 중 — 명암비 · 앱에 있는 글꼴 · 그림 프롬프트 규칙',
  character_suggest: '규칙 확인 중 — 선택지 표 안인지 · 이름 · 세 안이 서로 다른지 · 설명의 숫자 근거',
  identity_followup: '규칙 확인 중 — 앞 질문과 겹치지 않는지 · 각도 · 답하는 방식',
  series_plan: '규칙 확인 중 — 글자 수 · 축 · 숫자 근거 · 거의 같은 제목',
  reel_motion: '규칙 확인 중 — 프레임마다 격자 가이드 안인지 · 읽을 틈 · 강조 명암비',
  insight_suggest: '규칙 확인 중 — 인용한 값이 표와 같은지 · 표에 없는 숫자 · 표본 부족 묶음',
  task_extract: '규칙 확인 중 — 인용 · 필수 표기 · 제출 주소가 공지에 그대로 있는지 · 공지에 없는 숫자',
};

/** 이유 한 줄은 이만큼만 — 화면 한 줄에 들어가게 */
const REASON_MAX = 80;
const clip = (s: string) => ([...s].length > REASON_MAX ? `${[...s].slice(0, REASON_MAX - 1).join('')}…` : s);

export interface StageText {
  text: string;
  reasons: string[];
}

export function stageText(stage: Stage | null | undefined): StageText | null {
  if (!stage) return null;
  const nth = stage.call > 0 ? ` (${stage.call}번째 AI 호출)` : '';
  const reasons = stage.reasons.slice(0, 3).map(clip);
  switch (stage.step) {
    case 'queued':
      return { text: '앞 작업이 끝나기를 기다리는 중 — AI 는 한 번에 하나씩 불러요', reasons: [] };
    case 'generate':
      return { text: `${WRITING[stage.task] ?? 'AI 가 쓰는 중'}${nth}`, reasons: [] };
    case 'rules':
      return { text: CHECKING[stage.task] ?? '근거 확인 중 — 숫자 · 영문 이름이 답 · 원문에 있는지 코드가 대조', reasons: [] };
    case 'late':
      return { text: '카드에 그려 보고 글이 넘치지 않는지 확인 중', reasons: [] };
    case 'review':
      return { text: `다른 눈으로 다시 읽는 중 — 사실 오류 · 깨진 곳이 없는지(자기 평가)${nth}`, reasons: [] };
    case 'rewrite':
      return { text: `다시 쓰는 중${nth} — 걸린 이유:`, reasons };
    case 'json_retry':
      return { text: `답 형식이 깨져 다시 요청하는 중${nth}`, reasons };
  }
}
