// 「이렇게 나와요」 — 소재를 넣기 전에 고정한 틀의 표지 · 본문 예시를 보인다(2026-12-09 — 외부 평가: 입력 후 어떤 결과가 나오는지 확신하기 어렵다).
// 그림은 템플릿 탭과 같은 미리 보기(예시 원고 · 지금 브랜드) — 서버가 기억해 두 번째부터 바로 온다. AI 를 부르지 않는다
import { useEffect, useState } from 'react';
import { api } from '../api.ts';

type Frame = { kind: string; png: string | null; photo?: boolean };

export function TemplateSample() {
  const [frames, setFrames] = useState<Frame[] | null>(null);
  useEffect(() => {
    let stop = false;
    void (async () => {
      const st = (await (await api.api.templates.$get()).json().catch(() => null)) as { fixed?: { draftId: string } | null } | null;
      const draftId = st?.fixed?.draftId;
      if (!draftId) return;
      const r = await api.api.templates.preview.$post({ json: { draftId: draftId as never } });
      const b = (await r.json().catch(() => null)) as { frames?: Frame[] } | null;
      if (!stop && b?.frames) setFrames(b.frames.filter((f) => !f.photo && (f.kind === 'cover' || f.kind === 'body') && f.png));
    })().catch(() => {});
    return () => {
      stop = true;
    };
  }, []);
  if (!frames?.length) return null;
  return (
    <figure className="template-sample">
      <div>
        {frames.map((f) => (
          <img key={f.kind} src={f.png!} alt={f.kind === 'cover' ? '표지 예시' : '본문 예시'} />
        ))}
      </div>
      <figcaption className="muted small">이렇게 나와요 — 고정한 틀 · 내 브랜드 색 · 글꼴(글은 예시). 내 소재의 내용으로 표지 1장 · 본문 · 마무리가 만들어져요.</figcaption>
    </figure>
  );
}
