// 릴스 틀 고르기 — 썸네일은 지금 릴스를 그 틀로 바꾼 모습(같은 컴포지션 Reel.tsx, 화면 = 영상)
import { Thumbnail } from '@remotion/player';
import { FPS, H, totalFrames, W, type ReelDoc } from '../../../../server/src/reels/model.ts';
import { applyLayout, LAYOUT_IDS, LAYOUTS, sceneMarks, type LayoutId } from '../../../../server/src/reels/layouts.ts';
import { useRef } from 'react';
import { useCtx } from '../context.ts';
import { useUpload } from './FilesTab.tsx';
import { Reel } from '../video/Reel.tsx';

/** 그 틀이 드러나는 프레임 — 표시가 붙는 첫 장면(번호 · ✕ · 전/후), 없으면 첫 화면(훅) */
function showFrame(doc: ReelDoc): number {
  const marks = sceneMarks(doc);
  const s = [...doc.scenes].sort((a, b) => a.start - b.start).find((x) => marks.has(x.id));
  return s ? s.start + Math.min(15, Math.max(0, s.duration - 1)) : 0;
}

export function LayoutPicker() {
  const c = useCtx();
  const now = c.p.layout ?? 'full';
  const visuals = c.p.assets.filter((a) => a.kind !== 'audio');
  const pick = (id: LayoutId) => c.ed.update((q) => applyLayout(q, id));
  const { upload, busy, err } = useUpload();
  const file = useRef<HTMLInputElement | null>(null);
  const putBubble = async (files: File[]) => {
    const [a] = files[0] ? await upload([files[0]]) : [];
    if (!a || a.kind === 'audio') return;
    c.ed.update((q) => ({ ...q, bubble: { src: c.media(a.file), kind: a.kind === 'video' ? 'video' : 'image', trim: 0 } }));
  };
  return (
    <div className="layout-picker">
      <div className="layout-grid">
        {LAYOUT_IDS.map((id) => {
          const doc = applyLayout(c.p, id);
          const dur = totalFrames(doc);
          return (
            <button key={id} className={`layout-card${now === id ? ' on' : ''}`} aria-pressed={now === id} title={LAYOUTS[id].fits} onClick={() => pick(id)}>
              <Thumbnail
                component={Reel}
                inputProps={{ doc, brand: c.brand, guide: c.guide, mediaBase: '' }}
                compositionWidth={W}
                compositionHeight={H}
                durationInFrames={dur}
                fps={FPS}
                frameToDisplay={Math.min(dur - 1, showFrame(doc))}
                style={{ width: '100%' }}
              />
              <span>{LAYOUTS[id].emoji} {LAYOUTS[id].label}</span>
            </button>
          );
        })}
      </div>
      <p className="small muted">{LAYOUTS[now].fits}. 틀을 바꾸면 큰 제목 · 자막이 그 자리로 옮겨져요(되돌리기 가능).</p>
      {now === 'bubble' && (
        <label className="small">
          동그라미에 넣을 얼굴 · 캐릭터{' '}
          <select
            value={c.p.bubble?.src ?? ''}
            onChange={(e) => {
              const a = visuals.find((x) => c.media(x.file) === e.target.value);
              c.ed.update((q) => ({ ...q, bubble: a ? { src: c.media(a.file), kind: a.kind === 'video' ? 'video' : 'image', trim: 0 } : null }));
            }}
          >
            <option value="">비움</option>
            {visuals.map((a) => (
              <option key={a.file} value={c.media(a.file)}>{a.name}</option>
            ))}
          </select>
        </label>
      )}
      {now === 'bubble' && (
        <>
          <input ref={file} type="file" accept="video/*,image/*" hidden onChange={(e) => void putBubble([...(e.target.files ?? [])])} />
          <button className="xs" onClick={() => file.current?.click()} disabled={busy}>{busy ? '올리는 중…' : '⬆ 얼굴 · 캐릭터 올리기'}</button>
          {err && <p className="error small">{err}</p>}
        </>
      )}
    </div>
  );
}
