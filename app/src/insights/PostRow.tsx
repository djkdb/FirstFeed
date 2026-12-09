// 게시물 한 줄(표) — 날짜 · 형식 · 글 한 줄 · 도달 · 저장 · 공유 · 저장률 · 공유율. 줄을 누르면 아래에 세트 잇기 · 고치기 · 지우기.
// 예전엔 게시물마다 큰 카드(캡션 · 세트 잇기 · 수치 상자)라 100개면 화면이 2만 px 넘게 길었다(2026-12-09 UI 고도화)
import { Fragment } from 'react';
import { clip, formatName, pct, Val, type Post, type View } from './insightsShared.tsx';
import { isoLocal } from '../time.ts';

const SHORT: Record<string, string> = { FEED_CAROUSEL_ALBUM: '캐러셀', FEED_IMAGE: '사진', FEED_VIDEO: '영상', REELS: '릴스' };

export function PostRow({
  p,
  sets,
  setTitle,
  open,
  onToggle,
  onLink,
  onEdit,
  onDelete,
}: {
  p: Post;
  sets: View['sets'];
  setTitle: string | null;
  open: boolean;
  onToggle: () => void;
  onLink: (setId: number | null) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const when = p.publishedAt ? isoLocal(p.publishedAt).slice(0, 10) : '날짜 모름';
  return (
    <Fragment>
      <tr className={`ins-row${open ? ' open' : ''}${p.mature ? '' : ' immature'}`} onClick={onToggle} aria-expanded={open}>
        <td className="ins-when">{when}</td>
        <td>
          <span className="ins-type" title={formatName(p.type)}>
            {p.type ? (SHORT[p.type] ?? formatName(p.type)) : '—'}
          </span>
        </td>
        <td className="ins-title">
          <div className="ins-title-in">
            <span className="ins-title-text">{clip(p.content, 46) ?? <span className="muted">글 없음</span>}</span>
            {!p.mature && p.publishedAt && (
              <span className="badge badge-warn" title={p.refetch ? '다 집계되기 전에 받은 수치라 분석에 쓰지 않아요. 「Metricool 에서 불러오기」를 다시 누르면 바뀌어요.' : '게시 뒤 시간이 더 지나야 분석에 써요.'}>
                {p.refetch ? '집계 전' : '집계 중'}
              </span>
            )}
            {setTitle && (
              <span className="badge badge-off" title={setTitle}>
                세트
              </span>
            )}
          </div>
        </td>
        <td className="num">
          <Val v={p.reach} />
        </td>
        <td className="num">
          <Val v={p.saved} />
        </td>
        <td className="num">
          <Val v={p.shares} />
        </td>
        <td className="num">{pct(p.saveRate) ?? <span className="muted">—</span>}</td>
        <td className="num">{pct(p.shareRate) ?? <span className="muted">—</span>}</td>
      </tr>
      {open && (
        <tr className="ins-detail">
          <td colSpan={8}>
            <div className="ins-detail-body">
              <p className="small">
                {p.publishedAt ? isoLocal(p.publishedAt) : '날짜 모름'} · {formatName(p.type)} · {p.source === 'metricool' ? 'Metricool' : '직접 입력'}
                {p.refetch && ' · 다 집계되기 전에 받은 값이라 분석에 쓰지 않아요 — 「Metricool 에서 불러오기」로 다시 받으면 바뀌어요'}
                {p.url && (
                  <>
                    {' · '}
                    <a href={p.url} target="_blank" rel="noreferrer noopener">
                      게시물 열기
                    </a>
                  </>
                )}
              </p>
              {p.content && <p className="small muted">{clip(p.content, 200)}</p>}
              <div className="set-actions" style={{ justifyContent: 'flex-start' }}>
                {setTitle ? (
                  <span className="small">
                    이은 세트 <b>{clip(setTitle, 40)}</b>{' '}
                    <button type="button" className="link small" onClick={() => onLink(null)}>
                      끊기
                    </button>
                  </span>
                ) : (
                  <select aria-label="세트 잇기" value="" onChange={(e) => e.target.value && onLink(Number(e.target.value))}>
                    <option value="">세트 잇기…</option>
                    {sets
                      .filter((x) => !x.linked)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {clip(x.title, 30)}
                        </option>
                      ))}
                  </select>
                )}
                {p.source === 'manual' && (
                  <>
                    <button type="button" className="small ghost" onClick={onEdit}>
                      고치기
                    </button>
                    <button type="button" className="small ghost" onClick={onDelete}>
                      지우기
                    </button>
                  </>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
