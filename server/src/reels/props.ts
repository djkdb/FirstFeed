// 장면 소품의 움직임 · 고르기(2026-12-11, 얼굴 없는 정보 릴스) — 편집 화면 · 완성 미리보기 · 영상 뽑기가 이 함수들을 같이 쓴다(화면 = 영상).
// 고르기는 대본 문장 한 줄만 보고 코드가 정한다(새 AI 호출 없음). 소품에 들어가는 글자는 모두 대본 문장(규칙을 통과한 것)에서 잘라 온다 —
// 숫자 · 이름을 새로 만들지 않는다.
import type { Prop } from './model.ts';
import type { ScriptSentence } from './scriptTimeline.ts';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 빨리 들어와 부드럽게 멈춘다 */
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** 조금 넘쳤다 돌아오는 튀어나옴(메모지 · 카드) */
export function popScale(f: number, frames = 9): number {
  const t = clamp01(f / frames);
  const c = 1.7;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

/** 입력창에 쳐진 글자 수 — 4프레임 쉬고 프레임당 0.8글자(초당 24글자: 눈으로 따라 읽히는 빠르기) */
export function typedCount(f: number, text: string, settled?: boolean): number {
  const n = [...text].length;
  if (settled) return n;
  return Math.max(0, Math.min(n, Math.floor((f - 4) * 0.8)));
}

/** 커서 깜빡임 — 0.5초 켜짐 · 0.5초 꺼짐(초당 1번: 깜빡임 기준 초당 3번보다 느림) */
export const cursorOn = (f: number) => Math.floor(f / 15) % 2 === 0;

/** 숫자 올라가기 — 「24시간」 이면 0 → 24(18프레임), 숫자가 아니면 그대로. 쉼표 · 소수 자리는 원래 모양대로 */
export function countUp(f: number, value: string, settled?: boolean): string {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(value);
  if (!m || settled) return value;
  const target = Number(m[0].replace(/,/g, ''));
  const dec = m[0].includes('.') ? m[0].split('.')[1]!.length : 0;
  const now = target * easeOut(f / 18);
  let shown = dec ? now.toFixed(dec) : String(Math.round(now));
  if (m[0].includes(',')) shown = Number(shown).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return value.slice(0, m.index) + shown + value.slice(m.index + m[0].length);
}

/** 목록에서 몇 번째까지 켜졌나 — active 까지 5프레임 간격으로 하나씩 */
export function listLit(f: number, active: number, settled?: boolean): number {
  if (settled) return active;
  return Math.min(active, Math.floor(f / 5));
}

// ── 고르기 ──────────────────────────────────────────────

/** 명령 · 코드 — 「/usage」 · 「`claude mcp login`」 · 「--safe-mode」. 대본에 쓰인 그대로 */
export function commandIn(text: string): string | null {
  const tick = /`([^`]{2,40})`/.exec(text);
  if (tick) return tick[1]!;
  const slash = /(?:^|[\s(「'"])(\/[a-z][a-z0-9-]{1,24})/i.exec(text);
  if (slash) return slash[1]!;
  const flag = /(?:^|\s)(--[a-z][a-z0-9-]{1,24})/i.exec(text);
  return flag ? flag[1]! : null;
}

/** 쉼표로 늘어놓은 항목 — 셋 이상, 각 2~14글자, 말끝(~요 · ~다)이 붙은 조각은 뺀다 */
export function listItems(say: string): string[] | null {
  const parts = say.split(/[,，·、]/).map((x) => x.trim().replace(/[.!?。]$/, ''));
  if (parts.length < 3) return null;
  const items = parts.filter((x) => [...x].length >= 2 && [...x].length <= 14 && !/(요|다|죠|니다|세요)$/.test(x));
  return items.length >= 3 ? items.slice(0, 5) : null;
}

/** 숫자(단위 붙은 채) — 「24시간」 · 「1,500명」 · 「3배」 */
export function statIn(text: string): string | null {
  const m = /\d[\d,.]*\s?(?:%|배|개|명|원|초|분|시간|일|주|달|개월|년|만|억|천|가지|단계|번|위|GB|MB|TB|K|k|x)?/.exec(text);
  return m ? m[0].trim() : null;
}

/**
 * 문장 하나에 줄 소품. 차례: 명령(입력창) → 쉼표 목록 → 숫자 → 낱말 카드.
 * 「N가지」 처럼 개수만 말하는 숫자는 카드로 — 숫자가 올라가는 것보다 목록 · 카드가 뜻이 잘 보인다
 */
export function propFor(x: ScriptSentence, i: number, total: number): Prop {
  const screen = (x.on_screen ?? '').trim() || x.say.slice(0, 18);
  const beat = x.beat ?? (i === 0 ? 'hook' : i === total - 1 ? 'action' : 'point');
  if (beat === 'hook') return { kind: 'card', text: screen, tone: 'hook' };
  const cmd = commandIn(x.say) ?? commandIn(screen);
  if (cmd) return { kind: 'type', text: cmd, label: beat === 'action' ? '오늘 해 볼 것' : 'Terminal' };
  const items = listItems(x.say);
  if (items) return { kind: 'list', items, active: items.length - 1 };
  const stat = statIn(screen);
  if (stat && !/가지|단계|번째/.test(stat)) {
    // 설명은 화면 글자에서 숫자를 뺀 나머지 — 남는 것이 너무 짧으면(「지난 24시간 %」 → 「지난 %」) 화면 글자를 통째로 아래에 둔다
    const rest = screen.replace(stat, '').replace(/\s+/g, ' ').trim();
    const label = [...rest.replace(/[^가-힣A-Za-z0-9]/g, '')].length >= 4 ? rest : screen === stat ? '' : screen;
    return { kind: 'stat', value: stat, label };
  }
  const tone = beat === 'tension' ? 'ask' : beat === 'payoff' ? 'win' : beat === 'action' ? 'do' : 'plain';
  return { kind: 'card', text: screen, tone };
}
