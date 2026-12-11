// 장면 소품 그리기(2026-12-11, 얼굴 없는 정보 릴스) — 움직임은 server/src/reels/props.ts 의 순수 함수(화면 = 영상).
// 색은 브랜딩 키트 팔레트(강조 = accent), 글꼴은 브랜딩 키트. 소품은 격자 안전 영역(y 240~1680) 가운데 위쪽(자막 자리 1440 위)에만 그린다.
import type { CSSProperties } from 'react';
import { readableOn, shade } from '../../../../server/src/reels/color.ts';
import { fontFamily, type Prop, type ReelBrand } from '../../../../server/src/reels/model.ts';
import { countUp, cursorOn, easeOut, listLit, popScale, typedCount } from '../../../../server/src/reels/props.ts';

/** 소품 가운데 높이 — 자막(1440) 위 · 격자 윗줄(240) 아래의 가운데쯤 */
const CY = 800;

const center = (w: number): CSSProperties => ({ position: 'absolute', left: (1080 - w) / 2, top: CY, width: w, transform: 'translateY(-50%)' });

export function PropView({ prop, f, brand }: { prop: Prop; f: number; brand: ReelBrand }) {
  const p = brand.palette;
  const title = fontFamily('title', brand);
  const body = fontFamily('body', brand);
  const settled = !!prop.settled;
  const pop = settled ? 1 : popScale(f);
  const fadeIn = settled ? 1 : easeOut(f / 5);

  if (prop.kind === 'card') {
    if (prop.tone === 'hook') {
      // 훅: 판 없이 아주 큰 글자가 쾅 — 1.35배에서 6프레임 만에 제자리(첫 프레임에도 글자는 다 보인다)
      const slam = settled ? 1 : 1 + 0.35 * (1 - easeOut(f / 6));
      return (
        // 폭을 좁혀 두 줄로 쌓는다 — 한 줄로 길게 두면 「확 당기기」 컷에서 양옆이 잘렸다(2026-12-11 프레임 판)
        <div style={{ ...center(760), transform: `translateY(-50%) scale(${slam})`, textAlign: 'center' }}>
          <div style={{ fontFamily: title, fontWeight: 800, fontSize: 112, lineHeight: 1.12, letterSpacing: '-0.04em', color: '#fff', wordBreak: 'keep-all', textShadow: '0 6px 30px rgba(0,0,0,.45)' }}>{prop.text}</div>
          <div style={{ margin: '34px auto 0', width: 220 * (settled ? 1 : easeOut((f - 4) / 8)), height: 14, borderRadius: 99, background: p.accent }} />
        </div>
      );
    }
    const win = prop.tone === 'win';
    const bg = win ? p.accent : '#ffffff';
    const ink = readableOn(bg);
    const badge = prop.tone === 'ask' ? '?' : win ? '✓' : prop.tone === 'do' ? '👉' : null;
    return (
      <div style={{ ...center(860), transform: `translateY(-50%) rotate(-2.2deg) scale(${pop})`, opacity: fadeIn }}>
        <div style={{ position: 'relative', background: bg, color: ink, borderRadius: 40, padding: '64px 56px', boxShadow: '0 30px 80px rgba(0,0,0,.45)', textAlign: 'center' }}>
          {/* 메모지 테이프 — 「물건」으로 보이게 */}
          <div style={{ position: 'absolute', top: -26, left: '50%', width: 190, height: 52, marginLeft: -95, background: 'rgba(255,255,255,.55)', transform: 'rotate(3deg)', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,.15)' }} />
          {badge && (
            <div style={{ position: 'absolute', top: -46, right: -30, width: 112, height: 112, borderRadius: '50%', background: win ? '#141418' : p.accent, color: win ? '#fff' : readableOn(p.accent), display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: title, fontWeight: 800, fontSize: 62, transform: 'rotate(8deg)', boxShadow: '0 10px 26px rgba(0,0,0,.3)' }}>
              {badge}
            </div>
          )}
          <div style={{ fontFamily: title, fontWeight: 800, fontSize: 92, lineHeight: 1.15, letterSpacing: '-0.035em', wordBreak: 'keep-all' }}>{prop.text}</div>
        </div>
      </div>
    );
  }

  if (prop.kind === 'type') {
    const shown = [...prop.text].slice(0, typedCount(f, prop.text, settled)).join('');
    const done = shown.length === [...prop.text].length;
    // 명령도 브랜드 글꼴로 — 앱 글꼴 목록(OFL)에 고정폭 글꼴이 없고, 시스템 글꼴로 바뀌면 컴퓨터마다 다른 영상이 된다
    return (
      <div style={{ ...center(900), transform: `translateY(-50%) scale(${pop})`, opacity: fadeIn }}>
        <div style={{ background: '#0d1017', borderRadius: 34, overflow: 'hidden', boxShadow: `0 30px 90px rgba(0,0,0,.55), 0 0 0 2px ${shade(p.accent, 0.35)}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '26px 32px', background: '#161a23' }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
              <div key={c} style={{ width: 24, height: 24, borderRadius: '50%', background: c }} />
            ))}
            {/* 한국어 이름표는 고정폭 글꼴을 쓰지 않는다(결정 2026-12-01) */}
            <div style={{ marginLeft: 18, color: '#9aa3b5', fontFamily: body, fontSize: 34, fontWeight: 700 }}>{prop.label}</div>
          </div>
          <div style={{ padding: '58px 48px 66px', fontFamily: body, fontSize: 80, fontWeight: 700, color: '#f2f4f8', display: 'flex', alignItems: 'center', minHeight: 120 }}>
            <span style={{ color: p.accent, marginRight: 28 }}>›</span>
            <span>{shown}</span>
            <span style={{ display: 'inline-block', width: 40, height: 84, marginLeft: 8, background: done && !cursorOn(f) ? 'transparent' : p.accent }} />
          </div>
        </div>
      </div>
    );
  }

  if (prop.kind === 'stat') {
    return (
      <div style={{ ...center(980), transform: `translateY(-50%) scale(${pop})`, opacity: fadeIn, textAlign: 'center' }}>
        <div style={{ fontFamily: title, fontWeight: 800, fontSize: 220, lineHeight: 1, letterSpacing: '-0.05em', color: p.accent, textShadow: '0 10px 40px rgba(0,0,0,.4)', fontVariantNumeric: 'tabular-nums' }}>{countUp(f, prop.value, settled)}</div>
        {prop.label && <div style={{ marginTop: 34, fontFamily: title, fontWeight: 700, fontSize: 62, color: '#fff', wordBreak: 'keep-all' }}>{prop.label}</div>}
      </div>
    );
  }

  // 목록 — 켜진 항목은 흰 글자, 지금 항목은 강조색 판, 아직 안 켜진 항목은 흐리게
  const lit = listLit(f, prop.active, settled);
  return (
    <div style={{ ...center(880), opacity: fadeIn }}>
      {prop.items.map((it, j) => {
        const on = j <= lit;
        const now = j === lit;
        const inF = settled || j < lit ? 1 : easeOut((f - j * 5) / 6);
        return (
          <div
            key={j}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 30,
              margin: '0 0 26px',
              padding: '26px 34px',
              borderRadius: 30,
              background: now ? p.accent : on ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.05)',
              color: now ? readableOn(p.accent) : '#fff',
              opacity: on ? 1 : 0.38,
              transform: now ? `scale(${1 + 0.04 * inF}) translateX(${(1 - inF) * 40}px)` : undefined,
              boxShadow: now ? '0 16px 40px rgba(0,0,0,.35)' : undefined,
            }}
          >
            <div style={{ width: 76, height: 76, flex: 'none', borderRadius: '50%', background: now ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: title, fontWeight: 800, fontSize: 42 }}>{j + 1}</div>
            <div style={{ fontFamily: title, fontWeight: 800, fontSize: 64, letterSpacing: '-0.03em', wordBreak: 'keep-all' }}>{it}</div>
          </div>
        );
      })}
    </div>
  );
}
