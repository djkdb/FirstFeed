// 업로드 준비 때 필수 표기 검사(FR-PB-3 · 2026-11-30). 대외활동 할 일로 만든 세트는 그 활동 · 할 일의 필수 표기(해시태그 · 협찬 문구 · 계정 태그)가
// 캡션에 들어갔는지 코드가 본다 — AI 없음. 빠졌으면 알리고, 사용자가 누르면 캡션에 넣는다(사용자 고치기와 같은 길)
import type { Db } from '../db/index.ts';
import { FlowError } from '../identity/flow.ts';
import { editCaption } from '../publish/caption.ts';
import { getCaption } from '../publish/store.ts';
import { getActivity, tasksForSet } from './store.ts';

export interface RequiredMark {
  text: string;
  /** 어느 활동 · 할 일에서 왔나 — 화면에 보인다 */
  from: string;
  present: boolean;
}

/**
 * 공백 · 대소문자 · 둘러싼 따옴표(「」『』"'“”)를 무시하고 비교 — 「#달빛 청년기자단」을 「#달빛청년기자단」과, 공지의 「「달빛구청 지원」 문구」를 「달빛구청 지원」과 같게 본다
 * (시뮬레이션 2026-11-30: 활동에 「…」째 적은 표기와 할 일의 표기가 두 번 보였다). 화면에 보이는 글은 따옴표를 뺀 것
 */
export const markKey = (s: string) => s.normalize('NFC').replace(/[\s「」『』"'“”‘’]+/g, '').toLowerCase();
const norm = markKey;
const bare = (s: string) => s.trim().replace(/^[「『"'“‘]+|[」』"'”’]+$/g, '').trim();

export function requiredMarks(db: Db, brandId: number, setId: number): { marks: RequiredMark[]; hasCaption: boolean } {
  const tasks = tasksForSet(db, brandId, setId);
  const cap = getCaption(db, setId);
  const text = cap ? norm([cap.hook, ...cap.lines, ...cap.hashtags].join(' ')) : '';
  const seen = new Map<string, RequiredMark>();
  for (const t of tasks) {
    const a = getActivity(db, brandId, t.activityId);
    for (const m of [...a.marks.map((x) => ({ text: x, from: a.name })), ...t.marks.map((x) => ({ text: x.text, from: `${a.name} · ${t.title}` }))]) {
      const k = norm(m.text);
      if (!k || seen.has(k)) continue;
      seen.set(k, { text: bare(m.text), from: m.from, present: text.includes(k) });
    }
  }
  return { marks: [...seen.values()], hasCaption: cap !== null };
}

/**
 * 빠진 표기를 캡션에 넣는다. 해시태그는 해시태그 목록 **앞에**(개수 상한으로 잘릴 때 필수가 남게), 그 밖의 문구(협찬 표시 · 계정 태그)는
 * 첫 줄(훅) 바로 아래 줄로 — 광고 표시는 「더 보기」 전에 보여야 해서. 사용자가 누른 것이라 사용자 고치기로 저장한다(근거 규칙을 다시 걸지 않음)
 */
export function applyMissingMarks(db: Db, brandId: number, setId: number): { added: string[]; cut: string[] } {
  const cap = getCaption(db, setId);
  if (!cap) throw new FlowError('캡션이 아직 없어요.', '「캡션 만들기」로 캡션을 만든 뒤 다시 누르세요.');
  const missing = requiredMarks(db, brandId, setId).marks.filter((m) => !m.present).map((m) => m.text);
  if (missing.length === 0) return { added: [], cut: [] };
  const tags = missing.filter((m) => /^#[^\s#]+$/.test(m));
  const phrases = missing.filter((m) => !tags.includes(m));
  const { cut } = editCaption(db, setId, { hook: cap.hook, lines: phrases.length ? [phrases.join(' · '), ...cap.lines] : cap.lines, hashtags: [...tags, ...cap.hashtags] });
  return { added: missing, cut };
}
