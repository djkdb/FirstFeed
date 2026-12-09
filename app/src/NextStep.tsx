// 다음 단계 안내 — 한 단계를 끝낸 자리에서 어디로 가면 되는지(사용자 시뮬레이션 2026-11-09: 프로필 확정 · 템플릿 고정 뒤 다음 할 일이 안 보였다)
import { Icon } from './ui/Icon.tsx';
import { AREA_ICON } from './ui/kit.tsx';
// gain = 그 단계를 끝내면 손에 쥐는 것 — 홈의 「지금 할 한 가지」가 할 일보다 얻는 것을 먼저 말하게(외부 평가 2026-12-09)
const STEPS = [
  { key: 'identity', href: '#/identity', label: '정체성 찾기', what: '설문과 인터뷰로 계정의 축 · 말투를 정해요', gain: '내 계정이 다룰 주제 갈래와 말투가 정해져요' },
  { key: 'brand', href: '#/brand', label: '브랜드 만들기', what: '아이디 · 바이오 · 색 · 글꼴을 골라요', gain: '아이디 · 바이오 · 색 · 글꼴이 생겨요' },
  { key: 'template', href: '#/template', label: '템플릿 고정', what: '카드가 나올 틀 하나를 골라 고정해요', gain: '앞으로 모든 카드가 같은 틀로 나와요' },
  { key: 'make', href: '#/make', label: '첫 카드뉴스 만들기', what: '소재를 붙여 넣으면 카드 세트가 나와요', gain: '바로 올릴 수 있는 카드 세트와 캡션이 생겨요' },
  { key: 'preview', href: '#/preview', label: '30일 뒤 미리보기', what: '첫 9개 게시물 계획을 세워 홈에 일정이 생겨요', gain: '홈에 날짜별 「오늘 올릴 것」이 생겨요' },
] as const;
export type StepKey = (typeof STEPS)[number]['key'];

/** after 단계를 막 끝냈을 때 보일 다음 단계 띠 — 줄 전체가 링크(AI 가상 사용자 테스트 2026-11-28 ④) */
export function NextStep({ after }: { after: StepKey }) {
  const i = STEPS.findIndex((s) => s.key === after);
  const next = STEPS[i + 1];
  if (!next) return null;
  return (
    <a className="next-banner next-step-banner" href={next.href} title={next.what}>
      <span className="next-tile" aria-hidden="true">
        <Icon name={AREA_ICON[next.key]} size={18} />
      </span>
      <span className="next-text">
        <small>다음 단계</small>
        <b>{next.label}</b>
      </span>
      <Icon name="arrow-right" size={18} />
    </a>
  );
}

/**
 * 홈(계획 없음)의 맨 위 — 다음 단계 하나만 크게: 색 타일 · 이름 · 얻는 것 한 줄 · 단추 하나(외부 평가 2026-12-09).
 * 걸리는 시간은 적지 않는다 — 다음 단계는 아직 해 본 적이 없어 이 컴퓨터에 잰 값이 없다
 */
export function NextAction({ progress }: { progress: Partial<Record<StepKey, boolean>> | null }) {
  const next = STEPS.find((s) => !progress?.[s.key]);
  if (!next) return null;
  const first = !progress?.identity;
  const n = STEPS.indexOf(next) + 1;
  return (
    <div className="next-action" style={{ ['--tile' as string]: `var(--hue-${next.key})`, ['--tile-soft' as string]: `var(--hue-${next.key}-soft)` }}>
      <span className="page-tile next-action-tile" aria-hidden="true">
        <Icon name={AREA_ICON[next.key]} size={28} />
      </span>
      <div className="next-action-body">
        <span className="tags">
          <span className="tag accent">{first ? '여기서 시작' : `${n}단계`}</span>
        </span>
        <p className="next-action-title">{next.label}</p>
        <p className="next-action-gain">
          <Icon name="sparkles" size={16} /> {next.gain}
        </p>
      </div>
      <a className="button primary big" href={next.href}>
        {first ? '시작하기' : '하러 가기'} <Icon name="arrow-right" size={18} />
      </a>
    </div>
  );
}

/** 홈(계획 없음)의 아래 — 다섯 단계를 이어진 점으로(끝낸 것 ✓ · 지금 것 강조). 실제로 끝낸 단계만 센다 */
export function StepLine({ progress }: { progress: Partial<Record<StepKey, boolean>> | null }) {
  const firstTodo = STEPS.find((s) => !progress?.[s.key]);
  const done = STEPS.filter((s) => progress?.[s.key]).length;
  return (
    <nav className="step-track" aria-label={`시작 단계 ${STEPS.length}개 중 ${done}개 끝`}>
      {STEPS.map((s) => {
        const state = progress?.[s.key] ? 'done' : s === firstTodo ? 'now' : '';
        return (
          <a key={s.key} href={s.href} className={state} aria-current={state === 'now' ? 'step' : undefined} title={s.what}>
            <span className="step-dot" aria-hidden="true">
              <Icon name={state === 'done' ? 'check' : AREA_ICON[s.key]} size={state === 'done' ? 16 : 18} />
            </span>
            <span className="step-name">{s.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
