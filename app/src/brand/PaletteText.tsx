// 팔레트를 색 코드로 직접 고치기 — 사용자 2026-12-10 「카드뉴스 팔레트 만들 때도 텍스트로 수정할 수 있게」.
// AI 후보에서 고르기만 하면 한 색만 바꾸고 싶을 때 다시 만들어야 했다. 다섯 칸에 색 코드를 쓰거나 한 번에 붙여 넣고,
// 바로 보이는 견본 · 명암비를 보고 저장한다. 저장 규칙(글자/배경 명암비)은 서버가 다시 본다.
import { useState } from 'react';
import { contrast, PALETTE_ROLES, parseHex, parsePaste, type PaletteColors, type PaletteRole } from './paletteText.ts';

type Saved = { name: string; colors: PaletteColors; why: string };

export function PaletteText({ current, min, save }: { current: Saved | null; min: number; save: (x: { palette: Saved }) => Promise<boolean> }) {
  const start: PaletteColors = current?.colors ?? { primary: '#007EEC', secondary: '#699EFE', accent: '#A7C2FE', background: '#FFFFFF', text: '#111111' };
  const [text, setText] = useState<Record<PaletteRole, string>>({ ...start });
  const [paste, setPaste] = useState('');
  const [pasteNote, setPasteNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = Object.fromEntries(PALETTE_ROLES.map(([k]) => [k, parseHex(text[k])])) as Record<PaletteRole, string | null>;
  const ok = PALETTE_ROLES.every(([k]) => parsed[k] !== null);
  const c = ok ? (parsed as PaletteColors) : null;
  const tb = c ? contrast(c.text, c.background) : null;
  const onPrimary = c ? Math.max(contrast(c.text, c.primary), contrast(c.background, c.primary)) : null;
  const onPrimaryInk = c ? (contrast(c.text, c.primary) >= contrast(c.background, c.primary) ? c.text : c.background) : undefined;
  const changed = c !== null && PALETTE_ROLES.some(([k]) => c[k] !== current?.colors[k]?.toUpperCase());

  const applyPaste = (v: string) => {
    setPaste(v);
    const got = parsePaste(v);
    const n = Object.keys(got).length;
    if (n === 0) return setPasteNote(v.trim() ? '색 코드(#RRGGBB)를 찾지 못했어요.' : null);
    setText((t) => ({ ...t, ...got }));
    setPasteNote(`${n}칸을 채웠어요${n < 5 ? ' — 나머지는 그대로예요' : ''}.`);
  };

  const submit = async () => {
    if (!c) return;
    setBusy(true);
    const base = current?.name?.replace(/ \(고침\)$/, '') ?? '직접 고른 색';
    await save({ palette: { name: `${base} (고침)`.slice(0, 30), colors: c, why: '색 코드로 직접 고침' } });
    setBusy(false);
  };

  return (
    <details className="palette-text">
      <summary>색 코드로 직접 고치기</summary>
      <p className="muted small">한 색만 바꾸고 싶을 때 — 칸에 색 코드를 쓰거나 아래에 다섯 색을 한 번에 붙여 넣어요. 카드뉴스 · 30일 뒤 표지가 이 색으로 그려져요.</p>
      <div className="pt-grid">
        {PALETTE_ROLES.map(([k, label]) => {
          const v = parsed[k];
          return (
            <label key={k} className="pt-row">
              <span className="pt-label">{label}</span>
              {/* 색 고르개도 같이 — 글자로 쓰는 것이 기본, 눈으로 고르고 싶을 때만 */}
              <input type="color" className="pt-swatch" value={(v ?? '#000000').toLowerCase()} onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value.toUpperCase() }))} aria-label={`${label} 색 고르기`} />
              <input
                className="pt-code"
                value={text[k]}
                onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))}
                onBlur={() => v && setText((t) => ({ ...t, [k]: v }))}
                spellCheck={false}
                aria-invalid={v === null}
                placeholder="#RRGGBB"
              />
              {v === null && <span className="pt-bad small">#RRGGBB 꼴로</span>}
            </label>
          );
        })}
      </div>
      <label className="pt-paste">
        <span className="small">한 번에 붙여 넣기</span>
        <textarea rows={2} value={paste} onChange={(e) => applyPaste(e.target.value)} placeholder={'#007EEC, #699EFE, #A7C2FE, #FFFFFF, #111111\n또는 줄마다 「배경: #FFFFFF」'} />
        {pasteNote && <span className="muted small">{pasteNote}</span>}
      </label>
      {c && (
        <div className="pt-preview">
          <div className="sample" style={{ background: c.background, color: c.text }}>
            <span>배경 위 글자</span>
            <span className="sample-band" style={{ background: c.primary, color: onPrimaryInk }}>
              주색 위 글자
            </span>
            <span style={{ color: c.accent, fontWeight: 700 }}>강조색 글자</span>
          </div>
          <p className="small">
            글자/배경 <b className={tb! < min ? 'pt-bad' : undefined}>{tb!.toFixed(2)}:1</b> · 주색 위 <b className={onPrimary! < min ? 'pt-warn' : undefined}>{onPrimary!.toFixed(2)}:1</b> <span className="muted">(기준 {min}:1)</span>
          </p>
          {tb! < min && <p className="pt-bad small">글자와 배경의 명암비가 {min}:1 보다 낮아 저장할 수 없어요 — 글자를 더 진하게 하거나 배경을 더 밝게(또는 반대로) 바꿔 보세요.</p>}
          {tb! >= min && onPrimary! < min && <p className="muted small">주색 위에 올릴 글자가 잘 안 읽혀요. 저장은 되지만 주색 띠 위 글자가 흐릴 수 있어요.</p>}
        </div>
      )}
      <div className="actions">
        <button type="button" className="primary" disabled={!c || tb! < min || !changed || busy} onClick={() => void submit()}>
          {busy ? '저장하는 중' : '이 색으로 저장'}
        </button>
        <button type="button" disabled={busy} onClick={() => (setText({ ...start }), setPaste(''), setPasteNote(null))}>
          지금 색으로 되돌리기
        </button>
      </div>
    </details>
  );
}
