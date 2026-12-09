// 브랜딩 키트 오른쪽 「이렇게 보여요」 — 지금 고른 아이디 · 이름 · 바이오 · 사진 · 색 · 글꼴을 인스타 프로필 모양 하나에 모은다(화면 틀 v5 두 칸, 2026-12-09).
// 후보를 누르는 즉시 저장 → 다시 읽기라 따로 상태를 두지 않고 저장된 값만 그린다(30일 뒤 미리보기와 같은 출처)
import type { InferResponseType } from 'hono/client';
import type { api } from '../api.ts';

type BrandState = InferResponseType<typeof api.api.brand.$get>;

export function BrandPreview({ state }: { state: BrandState }) {
  const { selection, fonts, visual } = state;
  const font = (id: string | null) => (id ? fonts.find((f) => f.id === id) : undefined);
  const title = font(selection.titleFont);
  const body = font(selection.bodyFont);
  const c = selection.palette?.colors ?? null;
  // 하이라이트는 올린 그림이 먼저, 없으면 후보 프롬프트의 이름만 빈 동그라미로
  const uploaded = Object.entries(selection.highlightImages);
  const planned = (visual?.candidates.imagePrompts ?? []).filter((p) => p.target === 'highlight' && !(p.label in selection.highlightImages)).map((p) => p.label);
  const highlights: Array<[string, string | null]> = [...uploaded.map(([l, f]) => [l, f] as [string, string]), ...planned.map((l) => [l, null] as [string, null])].slice(0, 5);
  const initial = (selection.displayName ?? selection.handle ?? '?').trim().slice(0, 1).toUpperCase();
  const missing = [!selection.handle && '아이디', !selection.bio && '바이오', !c && '색', !title && '글꼴'].filter(Boolean) as string[];
  return (
    <div className="work-preview brand-preview">
      <div className="work-preview-head">
        <b>이렇게 보여요</b>
        <span className="muted small">고르면 바로 바뀌어요</span>
      </div>
      <div className="bp-phone">
        <div className="bp-top">
          <b>{selection.handle ?? '아이디'}</b>
        </div>
        <div className="bp-row">
          <span className="bp-avatar" style={c ? { background: c.primary, color: c.background } : undefined}>
            {selection.profileImage ? <img src={`/api/brand/assets/${selection.profileImage}`} alt="" /> : initial}
          </span>
          <span className="bp-stats">
            <span><b>0</b>게시물</span>
            <span><b>–</b>팔로워</span>
            <span><b>–</b>팔로잉</span>
          </span>
        </div>
        <p className="bp-name">{selection.displayName ?? <span className="bp-empty">표시 이름</span>}</p>
        <p className="bp-bio">{selection.bio ?? <span className="bp-empty">계정 소개(바이오)</span>}</p>
        {highlights.length > 0 && (
          <div className="bp-highlights">
            {highlights.map(([label, file]) => (
              <span key={label} className="bp-hl">
                <span className="bp-hl-img" style={!file && c ? { background: c.secondary } : undefined}>
                  {file && <img src={`/api/brand/assets/${file}`} alt="" />}
                </span>
                <small>{label}</small>
              </span>
            ))}
          </div>
        )}
      </div>
      {/* 카드에 쓰일 색 · 글꼴 — 프로필에는 안 보이지만 같이 고르는 것이라 같은 칸에 */}
      <div className="bp-card" style={c ? { background: c.background, color: c.text } : undefined}>
        <span className="bp-card-title" style={{ fontFamily: title?.family, fontWeight: title?.weights.at(-1), color: c?.primary }}>
          카드 제목은 이렇게
        </span>
        <span className="bp-card-body" style={{ fontFamily: body?.family, fontWeight: body?.weights[0] }}>
          본문은 이 글꼴 · 이 색으로 나와요
        </span>
        {c && (
          <span className="bp-swatches" aria-label="팔레트">
            {(['primary', 'secondary', 'accent', 'background', 'text'] as const).map((k) => (
              <i key={k} style={{ background: c[k] }} title={`${k} ${c[k]}`} />
            ))}
          </span>
        )}
      </div>
      <dl className="work-meta">
        <div>
          <dt>글꼴</dt>
          <dd>{title && body ? `${title.name} + ${body.name}` : '아직 안 고름'}</dd>
        </div>
        <div>
          <dt>팔레트</dt>
          <dd>{selection.palette?.name ?? '아직 안 고름'}</dd>
        </div>
      </dl>
      {missing.length > 0 && <p className="muted small">아직 고를 것: {missing.join(' · ')}</p>}
    </div>
  );
}
