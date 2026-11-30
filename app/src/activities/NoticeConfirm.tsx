// 캡처 공지 확인(FR-OP-2 · 결정 2026-11-30) — AI 가 옮긴 글을 캡처 옆에 보이고, 사용자가 고치거나 「맞아요」를 눌러야
// 그 글을 원문으로 할 일을 뽑는다. 날짜 · 숫자를 잘못 읽은 채 마감이 되는 일을 막으려고
import { useState } from 'react';
import type { View } from './activitiesShared.tsx';

type Notice = View['notices'][number];

export function NoticeConfirm({ n, today, busy, onConfirm, onDelete }: { n: Notice; today: string; busy: boolean; onConfirm: (body: string, writtenOn: string | null) => void; onDelete: () => void }) {
  const [body, setBody] = useState(n.body);
  // 작성일은 그림에서 짐작하지 않는다 — 사용자가 넣는다(처음 값은 오늘, 모르면 비움)
  const [writtenOn, setWrittenOn] = useState(today);
  return (
    <div className="act-confirm">
      {n.imageFile && (
        <a className="act-confirm-img" href={`/api/brand/assets/${n.imageFile}`} target="_blank" rel="noreferrer">
          <img src={`/api/brand/assets/${n.imageFile}`} alt="올린 공지 캡처" />
        </a>
      )}
      <form
        className="ins-form act-confirm-form"
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(body, writtenOn || null);
        }}
      >
        <p className="eyebrow">읽은 글 확인 · 확인 전</p>
        <p className="muted small">
          AI 가 캡처에서 옮긴 글이에요. 날짜 · 시각 · 숫자 · 주소 · 해시태그를 캡처와 하나씩 대조해 고친 뒤 「맞아요」를 누르세요 — 이 글로 할 일을 뽑아요.
          {body.includes('[읽을 수 없음]') && ' 「[읽을 수 없음]」 자리는 캡처를 보고 채우거나 지워 주세요.'}
        </p>
        {n.body.trim() === '' && <p className="note small">캡처에서 공지 글을 찾지 못했어요. 직접 옮겨 적거나 캡처를 지우세요.</p>}
        <label>
          공지 글
          <textarea required rows={10} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <label>
          공지 작성일 — 「내일까지」 같은 마감을 이 날짜로 풀어요. 모르면 비우세요
          <input type="date" value={writtenOn} onChange={(e) => setWrittenOn(e.target.value)} />
        </label>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy || !body.trim()}>
            맞아요 · 할 일 뽑기
          </button>
          <button type="button" className="ghost" disabled={busy} onClick={onDelete}>
            캡처 지우기
          </button>
        </div>
      </form>
    </div>
  );
}
