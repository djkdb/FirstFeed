// 하이라이트 커버 그림 올리기(FR-BR-4) — 프롬프트로 만든 그림을 하이라이트 이름마다 올려 적용한다. 프로필 사진과 같은 길(매직 바이트 · 서버가 이름)
import { useState } from 'react';
import { upload } from './ProfileImage.tsx';

export function HighlightUpload({ label, images, save }: { label: string; images: Record<string, string>; save: (patch: { highlightImages: Record<string, string> }) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = images[label] ?? null;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const apply = (file: File) => run(async () => save({ highlightImages: { ...images, [label]: await upload(file) } }));
  const remove = () =>
    run(async () => {
      const next = { ...images };
      delete next[label];
      return save({ highlightImages: next });
    });
  return (
    <div className="hl-upload">
      {current ? <img className="hl-thumb" src={`/api/brand/assets/${current}`} alt={`하이라이트 「${label}」 커버`} /> : <span className="hl-thumb empty" aria-hidden="true" />}
      <label className="small">
        {current ? '다른 그림으로 바꾸기' : '만든 그림 올리기'} (PNG·JPG·WEBP):{' '}
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => e.target.files?.[0] && void apply(e.target.files[0])} />
      </label>
      {current && (
        <button type="button" className="small ghost" disabled={busy} onClick={() => void remove()}>
          빼기
        </button>
      )}
      {error && <p className="status error small">{error}</p>}
    </div>
  );
}
