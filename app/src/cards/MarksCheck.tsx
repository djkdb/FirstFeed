// 업로드 준비 때 필수 표기 검사(FR-PB-3 · 2026-11-30) — 대외활동 할 일로 만든 세트만. 그 활동 · 할 일의 해시태그 · 협찬 문구 · 계정 태그가
// 캡션에 들어갔는지 코드가 본다(AI 없음). 빠졌으면 알리고, 누르면 캡션에 넣는다
import { useEffect, useState } from 'react';
import { notifyChanged } from '../changed.ts';

interface Marks {
  marks: Array<{ text: string; from: string; present: boolean }>;
  hasCaption: boolean;
}

export function MarksCheck({ setId, captionText }: { setId: number; captionText: string | null }) {
  const [m, setM] = useState<Marks | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // 캡션이 바뀌면(만들기 · 고치기 · 넣기) 다시 본다
  useEffect(() => {
    fetch(`/api/activities/sets/${setId}/marks`)
      .then((r) => r.json() as Promise<Marks>)
      .then(setM)
      .catch(() => setM(null));
  }, [setId, captionText]);
  if (!m || m.marks.length === 0) return null;
  const missing = m.marks.filter((x) => !x.present);
  const apply = async () => {
    setBusy(true);
    setMsg(null);
    const r = await fetch(`/api/activities/sets/${setId}/marks/apply`, { method: 'POST' });
    const b = (await r.json().catch(() => ({ error: '서버가 응답하지 않아요.' }))) as Marks & { added?: string[]; cut?: string[]; error?: string };
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: b.error ?? '넣지 못했어요.' });
    setM(b);
    setMsg({ ok: true, text: `캡션에 넣었어요: ${b.added?.join(' · ')}${b.cut?.length ? ` (해시태그 상한 때문에 뺀 것: ${b.cut.join(' ')})` : ''}` });
    notifyChanged();
  };
  return (
    <div className="marks-check">
      <p className="small">
        <strong>대외활동 필수 표기</strong> — {missing.length === 0 ? <span className="status ok small">모두 캡션에 있어요.</span> : <span className="status error small">{m.hasCaption ? `캡션에 빠진 표기 ${missing.length}개` : '캡션을 만들면 표기가 들어갔는지 확인해요'}</span>}
      </p>
      <ul className="marks-list">
        {m.marks.map((x) => (
          <li key={x.text} className={x.present ? 'ok' : 'miss'}>
            <span aria-hidden="true">{x.present ? '✓' : '·'}</span> <b>{x.text}</b> <span className="muted small">{x.from}</span>
            <span className="sr-only">{x.present ? '(캡션에 있음)' : '(캡션에 없음)'}</span>
          </li>
        ))}
      </ul>
      {m.hasCaption && missing.length > 0 && (
        <button type="button" className="small" disabled={busy} onClick={() => void apply()}>
          빠진 표기를 캡션에 넣기
        </button>
      )}
      {msg && <p className={`status ${msg.ok ? 'ok' : 'error'} small`}>{msg.text}</p>}
    </div>
  );
}
