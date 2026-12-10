// 카드뉴스 소재 찾기(2026-12-09, 사용자 「만든 글이 아니라 주제 리서치를 붙여」 · 「rss도」).
// 주제 → 웹 검색으로 모은 사실(출처 링크) / RSS 피드의 최근 글 → 고른 것만 「카드로 만들 글」에 넣는다.
// 찾은 것은 바로 카드가 되지 않는다 — 고른 뒤 글을 보고 고칠 수 있고, 카드의 숫자 · 이름은 그 글로 코드가 대조한다
import { useEffect, useState } from 'react';
import { blogCall } from '../blog/useBlogJob.tsx';
import { StageLine } from '../StageLine.tsx';
import { Icon } from '../ui/Icon.tsx';
import { TimeTag } from '../ui/kit.tsx';
import { useJob } from '../useJob.ts';

interface Fact {
  text: string;
  snippet: string;
  url: string;
  host: string;
  title: string;
  date: string | null;
}
interface Feed {
  id: number;
  url: string;
  title: string | null;
}
interface FeedItem {
  feedId: number;
  feedTitle: string;
  title: string;
  url: string | null;
  date: string | null;
  text: string;
}
interface Piece {
  text: string;
  quote?: string | null;
  title: string;
  url: string;
  date?: string | null;
}

export type SourceMode = 'topic' | 'rss';

export function SourceFinder({ mode, disabled, onPick }: { mode: SourceMode; disabled: boolean; onPick: (text: string, note: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const compose = async (heading: string, pieces: Piece[], note: string) => {
    setError(null);
    const r = await blogCall<{ text: string }>('POST', '/api/sources/compose', { heading, pieces });
    if (!r.ok) return setError(r.data.error ?? '글로 묶지 못했어요.');
    onPick(r.data.text, note);
  };
  return (
    <div className="src-finder">
      {mode === 'topic' ? <TopicResearch disabled={disabled} onCompose={compose} onError={setError} /> : <RssPicker disabled={disabled} onCompose={compose} onError={setError} />}
      {error && <p className="status error small">{error}</p>}
    </div>
  );
}

type Compose = (heading: string, pieces: Piece[], note: string) => Promise<void>;

function TopicResearch({ disabled, onCompose, onError }: { disabled: boolean; onCompose: Compose; onError: (e: string | null) => void }) {
  const [topic, setTopic] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [found, setFound] = useState<{ topic: string; facts: Fact[] } | null>(null);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [info, setInfo] = useState<string | null>(null);
  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      const r = j.result as { status?: string; topic?: string; facts?: Fact[]; errors?: string[] } | null;
      if (j.phase === 'failed') return onError(`${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      if (j.phase === 'cancelled') return onError('멈췄어요.');
      if (r?.status === 'failed') return onError('검색 결과로 확인되는 사실만 남기지 못했어요. 주제를 조금 더 구체적으로 바꿔 다시 찾아 보세요.');
      if (r?.facts) {
        setFound({ topic: r.topic ?? topic, facts: r.facts });
        setOff(new Set());
        setInfo(r.facts.length === 0 ? '쓸 만한 사실을 찾지 못했어요. 다른 말로 다시 찾아 보세요.' : null);
      }
    },
    () => setJobId(null),
  );
  const start = async () => {
    onError(null);
    setInfo(null);
    const r = await blogCall<{ jobId: string }>('POST', '/api/sources/research', { topic });
    if (!r.ok) return onError(r.data.error ?? '시작하지 못했어요.');
    setFound(null);
    setJobId(r.data.jobId);
  };
  const picked = found ? found.facts.filter((_, i) => !off.has(i)) : [];
  return (
    <>
      <div className="src-row">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="예) Claude Code 처음 쓰는 법" aria-label="찾을 주제" disabled={disabled || jobId !== null} onKeyDown={(e) => e.key === 'Enter' && topic.trim().length >= 2 && !jobId && void start()} />
        {jobId ? (
          <button type="button" onClick={() => void cancel()}>
            멈추기
          </button>
        ) : (
          <button type="button" className="primary" disabled={disabled || topic.trim().length < 2} onClick={() => void start()}>
            <Icon name="search" size={16} /> 웹에서 찾기
          </button>
        )}
        <TimeTag time="1~2분" hint="AI 가 웹 검색 결과만 보고 사실을 모아요(페이지는 열지 않아요). 사실 문장의 숫자 · 영문 이름이 검색 요약에 없으면 코드가 다시 쓰게 해요" />
      </div>
      {jobId && <StageLine stage={job?.stage} startedAt={job?.startedAt} />}
      {info && <p className="muted small">{info}</p>}
      {found && found.facts.length > 0 && (
        <>
          <ul className="src-list">
            {found.facts.map((f, i) => (
              <li key={`${f.url}-${i}`} className={off.has(i) ? 'off' : ''}>
                <label>
                  <input type="checkbox" checked={!off.has(i)} onChange={() => setOff((s) => (s.has(i) ? new Set([...s].filter((x) => x !== i)) : new Set([...s, i])))} />
                  <span className="src-text">{f.text}</span>
                </label>
                <span className="src-meta">
                  <a href={f.url} target="_blank" rel="noreferrer noopener" title={f.snippet}>
                    {f.host}
                  </a>
                  {f.date && <> · {f.date}</>}
                  <span className="src-check" title="앱은 이 페이지를 열어 보지 않았어요 — 눌러서 정말 그렇게 쓰여 있는지 확인해 주세요">출처 확인</span>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="primary" disabled={disabled || picked.length === 0} onClick={() => void onCompose(`주제 리서치 · ${found.topic}`, picked.map((f) => ({ text: f.text, quote: f.snippet, title: f.title, url: f.url, date: f.date })), `웹에서 찾은 사실 ${picked.length}개를 넣었어요 — 출처를 확인하고, 고쳐도 돼요.`)}>
            고른 {picked.length}개로 카드 만들기
          </button>
        </>
      )}
    </>
  );
}

function RssPicker({ disabled, onCompose, onError }: { disabled: boolean; onCompose: Compose; onError: (e: string | null) => void }) {
  const [feeds, setFeeds] = useState<Feed[] | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const [feedErrors, setFeedErrors] = useState<{ feed: string; message: string }[]>([]);
  const [on, setOn] = useState<Set<number>>(new Set());
  const loadFeeds = async () => {
    const r = await blogCall<{ feeds: Feed[] }>('GET', '/api/sources/feeds');
    if (r.ok) setFeeds(r.data.feeds);
  };
  // 처음 한 번 목록을 받는다 — setState 는 응답이 온 뒤(비동기)에만
  useEffect(() => {
    let alive = true;
    void blogCall<{ feeds: Feed[] }>('GET', '/api/sources/feeds').then((r) => {
      if (alive && r.ok) setFeeds(r.data.feeds);
    });
    return () => {
      alive = false;
    };
  }, []);
  const run = async (f: () => Promise<void>) => {
    onError(null);
    setBusy(true);
    try {
      await f();
    } finally {
      setBusy(false);
    }
  };
  const add = () =>
    run(async () => {
      const r = await blogCall<Feed>('POST', '/api/sources/feeds', { url });
      if (!r.ok) return onError(r.data.error ?? '피드를 넣지 못했어요.');
      setUrl('');
      await loadFeeds();
    });
  const remove = (id: number) =>
    run(async () => {
      await blogCall('DELETE', `/api/sources/feeds/${id}`);
      await loadFeeds();
    });
  const load = () =>
    run(async () => {
      const r = await blogCall<{ items: FeedItem[]; errors: { feed: string; message: string }[] }>('POST', '/api/sources/feeds/items');
      if (!r.ok) return onError(r.data.error ?? '새 글을 불러오지 못했어요.');
      setItems(r.data.items);
      setFeedErrors(r.data.errors);
      setOn(new Set());
    });
  const picked = items ? items.filter((_, i) => on.has(i)) : [];
  return (
    <>
      <div className="src-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="블로그 · 뉴스의 RSS 주소 (보통 /feed · /rss 로 끝나요)" aria-label="RSS 주소" disabled={disabled || busy} />
        <button type="button" disabled={disabled || busy || !url.trim()} onClick={() => void add()}>
          <Icon name="plus" size={16} /> 넣기
        </button>
      </div>
      {feeds && feeds.length > 0 && (
        <div className="src-feeds">
          {feeds.map((f) => (
            <span key={f.id} className="chip" title={f.url}>
              {f.title ?? f.url}
              <button type="button" className="src-x" aria-label={`${f.title ?? f.url} 빼기`} disabled={busy} onClick={() => void remove(f.id)}>
                <Icon name="x" size={12} />
              </button>
            </span>
          ))}
          <button type="button" className="primary small" disabled={disabled || busy} onClick={() => void load()}>
            <Icon name="refresh-cw" size={14} /> {busy ? '불러오는 중…' : '새 글 불러오기'}
          </button>
        </div>
      )}
      {feeds && feeds.length === 0 && <p className="muted small">자주 보는 블로그 · 뉴스의 RSS 주소를 넣어 두면, 새 글을 골라 그 글 그대로 카드로 만들 수 있어요.</p>}
      {feedErrors.map((e) => (
        <p key={e.feed} className="status error small">
          {e.feed}: {e.message}
        </p>
      ))}
      {items && items.length === 0 && <p className="muted small">불러온 글이 없어요.</p>}
      {items && items.length > 0 && (
        <>
          <ul className="src-list">
            {items.map((it, i) => (
              <li key={`${it.feedId}-${it.url ?? it.title}-${i}`} className={on.has(i) ? '' : 'off'}>
                <label>
                  <input type="checkbox" checked={on.has(i)} onChange={() => setOn((s) => (s.has(i) ? new Set([...s].filter((x) => x !== i)) : new Set([...s, i])))} />
                  <span className="src-text">
                    <b>{it.title}</b>
                    <span className="src-excerpt">{it.text.slice(0, 140)}{it.text.length > 140 ? '…' : ''}</span>
                  </span>
                </label>
                <span className="src-meta">
                  {it.feedTitle}
                  {it.date && <> · {it.date}</>}
                  {it.url && (
                    <>
                      {' · '}
                      <a href={it.url} target="_blank" rel="noreferrer noopener">
                        원문
                      </a>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="primary" disabled={disabled || picked.length === 0} onClick={() => void onCompose(picked.length === 1 ? `RSS · ${picked[0]!.title}` : `RSS · 글 ${picked.length}개`, picked.map((it) => ({ text: `${it.title}\n${it.text}`, title: it.feedTitle, url: it.url ?? '(링크 없음)', date: it.date })), `RSS 글 ${picked.length}개를 그대로 넣었어요 — 필요 없는 부분은 지워도 돼요.`)}>
            고른 {picked.length}개로 카드 만들기
          </button>
        </>
      )}
    </>
  );
}
