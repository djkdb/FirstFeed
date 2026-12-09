// 화면 공통 부품(UI v3, 2026-12-09) — 글 대신 모양으로 나누려고: 색 타일 머리 · 아이콘 칸 제목 · 뱃지 · 다음 단계 띠
import type { CSSProperties, ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';

export type Area = 'home' | 'identity' | 'brand' | 'template' | 'make' | 'reels' | 'preview' | 'insights' | 'activities' | 'settings';

/** 화면마다 아이콘 — 왼쪽 메뉴와 화면 머리가 같은 것을 쓴다 */
export const AREA_ICON: Record<Area, IconName> = {
  home: 'house',
  identity: 'fingerprint',
  brand: 'palette',
  template: 'layout-template',
  make: 'gallery-vertical-end',
  reels: 'clapperboard',
  preview: 'calendar-days',
  insights: 'chart-line',
  activities: 'trophy',
  settings: 'settings',
};

const tileStyle = (area: Area): CSSProperties => ({ ['--tile' as string]: `var(--hue-${area})`, ['--tile-soft' as string]: `var(--hue-${area}-soft)` });

/** 화면 머리 — 색 타일 + 제목 + 한 줄 부제(문장 하나만) + 오른쪽 동작 */
export function PageHead({ area, title, sub, actions, icon }: { area: Area; title: ReactNode; sub?: ReactNode; actions?: ReactNode; icon?: IconName }) {
  return (
    <div className="page-head">
      <span className="page-tile" style={tileStyle(area)} aria-hidden="true">
        <Icon name={icon ?? AREA_ICON[area]} size={24} />
      </span>
      <div className="page-head-text">
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </div>
  );
}

/** 칸 제목 — 아이콘 + 제목 + 오른쪽(뱃지 · 단추) */
export function SecHead({ icon, title, children }: { icon?: IconName; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="sec-head">
      {icon && <Icon name={icon} size={17} />}
      <h3>{title}</h3>
      <span className="grow" />
      {children}
    </div>
  );
}

type Tone = 'accent' | 'ok' | 'warn' | 'error' | 'line';
/** 뱃지 — 짧은 사실 하나. 길게 설명할 것은 hint(마우스를 올리면)로 */
export function Tag({ icon, tone, hint, children }: { icon?: IconName; tone?: Tone; hint?: string; children: ReactNode }) {
  return (
    <span className={`tag${tone ? ` ${tone}` : ''}`} title={hint}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

/** AI 작업 길이 뱃지 — 「보통 1~2분 · AI 2번(규칙에 걸리면 더)」 같은 문장을 ⏱ 하나로 */
export function TimeTag({ time, hint }: { time: string; hint?: string }) {
  return (
    <Tag icon="clock" hint={hint}>
      {time}
    </Tag>
  );
}

/** 다음 단계 띠 — 화살표 단추 한 개 */
export function NextBanner({ href, label, hint }: { href: string; label: ReactNode; hint?: ReactNode }) {
  return (
    <a className="next-banner" href={href}>
      <span className="next-tile" aria-hidden="true">
        <Icon name="arrow-right" size={18} />
      </span>
      <span className="next-text">
        <small>다음 단계</small>
        <b>{label}</b>
      </span>
      {hint && <span className="tags">{hint}</span>}
    </a>
  );
}
