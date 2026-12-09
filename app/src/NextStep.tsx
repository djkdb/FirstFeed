// 다음 단계 안내 — 한 단계를 끝낸 자리에서 어디로 가면 되는지(사용자 시뮬레이션 2026-11-09: 프로필 확정 · 템플릿 고정 뒤 다음 할 일이 안 보였다)
// gain = 그 단계를 끝내면 손에 쥐는 것 — 홈의 「지금 할 한 가지」가 할 일보다 얻는 것을 먼저 말하게(외부 평가 2026-12-09)
const STEPS = [
  { key: 'identity', href: '#/identity', label: '정체성 찾기', what: '설문과 인터뷰로 계정의 축 · 말투를 정해요', gain: '내 계정이 다룰 주제 갈래와 말투가 정해져요' },
  { key: 'brand', href: '#/brand', label: '브랜드 만들기', what: '아이디 · 바이오 · 색 · 글꼴을 골라요', gain: '아이디 · 바이오 · 색 · 글꼴이 생겨요' },
  { key: 'template', href: '#/template', label: '템플릿 고정', what: '카드가 나올 틀 하나를 골라 고정해요', gain: '앞으로 모든 카드가 같은 틀로 나와요' },
  { key: 'make', href: '#/make', label: '첫 카드뉴스 만들기', what: '소재를 붙여 넣으면 카드 세트가 나와요', gain: '바로 올릴 수 있는 카드 세트와 캡션이 생겨요' },
  { key: 'preview', href: '#/preview', label: '30일 뒤 미리보기', what: '첫 9개 게시물 계획을 세워 홈에 일정이 생겨요', gain: '홈에 날짜별 「오늘 올릴 것」이 생겨요' },
] as const;
export type StepKey = (typeof STEPS)[number]['key'];

/** after 단계를 막 끝냈을 때 보일 「다음: …」 한 줄 */
export function NextStep({ after }: { after: StepKey }) {
  const i = STEPS.findIndex((s) => s.key === after);
  const next = STEPS[i + 1];
  if (!next) return null;
  return (
    // 줄 전체가 링크 — 링크가 「브랜드 만들기 →」 글자뿐이라 줄 앞부분을 눌러도 아무 일이 없었다(AI 가상 사용자 테스트 2026-11-28 ④)
    <a className="next-step" href={next.href}>
      다음 단계 · <b>{next.label} →</b> <span className="muted small">{next.what}</span>
    </a>
  );
}

/**
 * 홈(계획 없음)의 맨 위 — 다음 단계 하나만 크게: 하면 얻는 것 · 단추 하나(외부 평가 2026-12-09: 「다음 행동보다 진행 단계와 설명이 강조됨」).
 * 걸리는 시간은 적지 않는다 — 다음 단계는 아직 해 본 적이 없어 이 컴퓨터에 잰 값이 없다
 */
export function NextAction({ progress }: { progress: Partial<Record<StepKey, boolean>> | null }) {
  const next = STEPS.find((s) => !progress?.[s.key]);
  if (!next) return null;
  const first = !progress?.identity;
  return (
    <div className="next-action">
      <p className="eyebrow">{first ? '처음이시죠? 여기서 시작해요' : '지금 할 한 가지'}</p>
      <p className="next-action-title">{next.label}</p>
      <p className="next-action-gain">
        끝내면 → <b>{next.gain}</b>
      </p>
      <p className="muted small">{next.what}</p>
      <a className="button primary big" href={next.href}>
        {first ? '정체성부터 시작하기' : `${next.label} 하러 가기`}
      </a>
    </div>
  );
}

/** 홈(계획 없음)의 아래 — 다섯 단계를 한 줄로(끝낸 것 ✓ · 지금 것 강조). 실제로 끝낸 단계만 센다 */
export function StepLine({ progress }: { progress: Partial<Record<StepKey, boolean>> | null }) {
  const firstTodo = STEPS.find((s) => !progress?.[s.key]);
  const done = STEPS.filter((s) => progress?.[s.key]).length;
  return (
    <nav className="step-line" aria-label={`시작 단계 ${STEPS.length}개 중 ${done}개 끝`}>
      {STEPS.map((s, i) => (
        <a key={s.key} href={s.href} className={progress?.[s.key] ? 'done' : s === firstTodo ? 'now' : ''} aria-current={s === firstTodo ? 'step' : undefined}>
          <span className="step-line-mark" aria-hidden="true">{progress?.[s.key] ? '✓' : i + 1}</span>
          {s.label}
        </a>
      ))}
    </nav>
  );
}

