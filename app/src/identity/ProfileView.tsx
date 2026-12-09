// 브랜드 프로필 초안 (FR-ID-4): 축마다 원문 인용과 출처. 근거 부족으로 뺀 축도 숨기지 않고 보여 준다.
import { useState } from 'react';
import { PremadeBadge } from '../premade.tsx';
import type { Profile } from './types.ts';
import { NextStep } from '../NextStep.tsx';
import { isoLocal } from '../time.ts';
import { Icon } from '../ui/Icon.tsx';
import { SecHead, Tag } from '../ui/kit.tsx';

export function ProfileView({ profile, active, busy, onConfirm }: { profile: Profile; active: boolean; busy: boolean; onConfirm: () => void }) {
  return (
    <div className="profile">
      {/* 요약 칸 — 계정 한 줄 · 뱃지 · 보는 사람 · 보여 주는 방식(라벨은 아이콘 뱃지로, 문장은 하나씩) */}
      <div className="profile-hero">
        <div className="profile-hero-main">
          <span className="tags">
            {active && (
              <Tag tone="ok" icon="circle-check" hint="내 답으로 AI 가 만든 방향이에요 — 카드 · 릴스 · 캡션을 만들 때 이걸 써요. 아래에서 직접 고치거나 다른 방향을 받아 볼 수 있어요">
                지금 쓰는 방향
              </Tag>
            )}
            <PremadeBadge createdAt={profile.createdAt} />
          </span>
          <h3 className="account-line">{profile.accountLine}</h3>
          <dl className="facts-grid">
            <div>
              <dt>
                <Icon name="target" size={15} /> 보는 사람
              </dt>
              <dd>{profile.audience}</dd>
            </div>
            {profile.presence && (
              <div>
                <dt>
                  <Icon name="user" size={15} /> 보여 주는 방식
                </dt>
                <dd>{profile.presence.text}</dd>
              </div>
            )}
          </dl>
        </div>
        {!active && (
          <button type="button" className="primary big" disabled={busy} onClick={onConfirm}>
            <Icon name="check" size={18} /> 이 프로필로 확정
          </button>
        )}
      </div>

      {active && <NextStep after="identity" />}

      <SecHead icon="list-checks" title="주로 올릴 내용">
        <Tag>{profile.pillars.length}개</Tag>
      </SecHead>
      <div className="pillars">
        {profile.pillars.map((p, i) => (
          <div key={p.name} className="pillar">
            <div className="pillar-top">
              <span className="pillar-n">{i + 1}</span>
              <strong>{p.name}</strong>
            </div>
            <p>{p.description}</p>
            <span className="tags">
              {p.origin === 'edit' && <Tag icon="pencil">직접 추가</Tag>}
              {p.edited && p.edited.length > 0 && <Tag icon="pencil">직접 고침</Tag>}
            </span>
            {/* 근거 인용은 접어 둔다 — 펼치면 원문 그대로와 출처(근거 기반은 유지, 첫눈의 글 양만 줄인다) */}
            <details className="evidence-fold">
              <summary>
                <Tag icon="message-circle" tone="line" hint="내 설문 · 인터뷰 답에서 이 주제를 고른 이유">
                  추천 이유 {p.evidence.length}
                </Tag>
              </summary>
              {p.evidence.map((e, j) => (
                <blockquote key={j}>
                  “{e.quote}”
                  <span className="source">
                    {e.sourceLabel}
                    {e.weight === 'supporting' && <Tag tone="warn">보조</Tag>}
                  </span>
                </blockquote>
              ))}
            </details>
          </div>
        ))}
      </div>

      {profile.dropped.length > 0 && (
        <details className="dropped-fold">
          <summary>
            <Tag tone="warn" icon="triangle-alert">
              근거 부족으로 뺀 축 {profile.dropped.length}
            </Tag>
          </summary>
          <ul className="dropped">
            {profile.dropped.map((d) => (
              <li key={d.name}>
                <strong>{d.name}</strong> — {d.description} <span className="muted">({d.reason})</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="profile-lists">
        <div className="list-card tone-accent">
          <SecHead icon="message-circle" title="이런 말투로" />
          <ul>{profile.voiceRules.map((v) => <li key={v.text}>{v.text}<InsightTag item={v} /></li>)}</ul>
        </div>
        <div className="list-card tone-error">
          <SecHead icon="x" title="이건 안 올려요" />
          <ul>{profile.avoid.map((v) => <li key={v.text}>{v.text}<InsightTag item={v} /></li>)}</ul>
        </div>
        {profile.unknown.length > 0 && (
          <div className="list-card tone-warn">
            <SecHead icon="circle-dashed" title="아직 안 정한 것" />
            <ul>{profile.unknown.map((v) => <li key={v}>{v}</li>)}</ul>
          </div>
        )}
      </div>
    </div>
  );
}

/** 성과에서 온 변경(FR-IN-6) — 만료일이 지나면 생성 입력에서 빠진다(서버 for-generation.ts) */
function InsightTag({ item }: { item: { origin: string; expiresAt: string | null } }) {
  // 화면을 연 때 기준 — 렌더링마다 시계를 읽지 않게
  const [now] = useState(() => Date.now());
  if (item.origin !== 'insight') return null;
  const expired = item.expiresAt !== null && Date.parse(item.expiresAt) <= now;
  return <Tag tone="warn" icon="chart-line" hint={expired ? '만료되어 생성에 쓰지 않아요' : undefined}>{expired ? '성과에서 · 만료' : `성과에서 · ${item.expiresAt ? `${isoLocal(item.expiresAt, false)}까지` : '계속'}`}</Tag>;
}
