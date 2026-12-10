// 만든 카드 세트 보기 — 카드 PNG · 풀이 확인 · 재작성 기록 · 표지 그림 · 본문 사진 · 그림 프롬프트, 그 아래 채팅 고치기 · 업로드 · 티스토리
import { useCallback, useEffect, useState } from 'react';
import type { InferResponseType } from 'hono/client';
import { api } from '../api.ts';
import { notifyChanged } from '../changed.ts';
import { cardBackgroundName, cardImageName, withCharacter } from '../../../server/src/cards/imageName.ts';
import { PremadeBadge } from '../premade.tsx';
import { Icon } from '../ui/Icon.tsx';
import { TistoryPanel } from '../blog/TistoryPanel.tsx';
import { PublishPanel } from './PublishPanel.tsx';
import { ChatPanel } from './ChatPanel.tsx';
import { fieldOf, reasonLines, wordDiff } from './rewriteText.ts';
import { quoteInSources } from '../../../server/src/rules/grounding.ts';

/** 카드 아래 표시된 풀이 문장: 「확인했어요」 체크(저장돼 다시 열어도 유지) 또는 직접 고치기(그 카드만 다시 그림) — 결정 2026-10-18 */
function GlossItem({ setId, idx, gloss, onChanged }: { setId: number; idx: number; gloss: { sentence: string; term: string; checkedAt?: string | null }; onChanged: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (path: string, body: unknown) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/cards/sets/${setId}/glosses/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const b = (await r.json()) as { error?: string; ok?: boolean; problems?: string[] };
      if (b.error) throw new Error(b.error);
      if (b.ok === false) throw new Error(`다시 그리니 넘쳐요: ${(b.problems ?? []).join(' ')}`);
      setDraft(null);
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    // 카드 아래를 덮던 상자를 뱃지로 줄였다(사용자 요청 2026-12-09) — 누르면 문장 · 확인 · 고치기가 펼쳐진다. 고치는 중이거나 오류가 있으면 펼친 채로
    <details className={`gloss small${gloss.checkedAt ? ' checked' : ''}`} open={draft !== null || !!err || undefined}>
      <summary className="gloss-badge" title={`「${gloss.term}」 풀이 · 소재에 없는 설명 — 올리기 전에 맞는지 확인하세요`}>
        {gloss.checkedAt ? '✓' : '!'} 「{gloss.term}」 {gloss.checkedAt ? '확인함' : '확인 필요'}
      </summary>
      <mark>{gloss.sentence}</mark>
      <br />
      <span className="muted">소재에 없는 풀이예요 — 맞는지 확인하세요</span>
      {draft === null ? (
        <div className="actions">
          <label>
            <input type="checkbox" checked={!!gloss.checkedAt} disabled={busy} onChange={(e) => void send('check', { idx, sentence: gloss.sentence, checked: e.target.checked })} /> 확인했어요
          </label>
          <button type="button" className="link" disabled={busy} onClick={() => setDraft(gloss.sentence)}>
            고치기
          </button>
        </div>
      ) : (
        <div className="actions">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="button" disabled={busy} onClick={() => void send('edit', { idx, sentence: gloss.sentence, replacement: draft })}>
            {busy ? '다시 그리는 중…' : '저장(비우면 문장을 지워요)'}
          </button>
          <button type="button" disabled={busy} onClick={() => setDraft(null)}>
            그만두기
          </button>
        </div>
      )}
      {err && <span className="status error">{err}</span>}
    </details>
  );
}

type Rewrites = Extract<InferResponseType<(typeof api.api.cards.sets)[':id']['rewrites']['$get']>, { body: unknown }>;

/** 재작성 기록 한 줄(결정 2026-10-21 · C) — 펼치면 걸린 규칙 · 이유와 바뀐 칸 전/후. 기록은 2026-10-21 이후 만든 세트부터 남는다 */
/** 재작성 기록을 남기기 시작한 날(결정 2026-10-21 · C) — 그 전에 만든 세트만 「기록이 없을 수 있다」고 적는다 */
const REWRITE_LOG_SINCE = '2026-10-21';

function RewriteLine({ setId, createdAt }: { setId: number; createdAt: string }) {
  const [r, setR] = useState<Rewrites | null>(null);
  useEffect(() => {
    api.api.cards.sets[':id'].rewrites
      .$get({ param: { id: String(setId) } })
      .then(async (res) => {
        const b = (await res.json()) as Rewrites | { error: string };
        if ('body' in b) setR(b);
      })
      .catch(() => setR(null));
  }, [setId]);
  if (!r) return null;
  // 사람 말로(결정 2026-10-25): 규칙 코드 · 칸 경로 · 마크다운 기호를 보이지 않는다 — 문장은 rewriteText.ts 한 곳
  const steps = [...r.cover.map((x) => ({ ...x, part: 'cover' as const })), ...r.body.map((x) => ({ ...x, part: 'body' as const }))];
  return (
    <details className="small rewrites">
      {/* 다시 쓴 횟수와 고친 곳 수가 달라 「고친 곳 1개」 아래 세 줄이 보였다(사용자 시뮬레이션 2026-11-09) — 횟수로 센다 */}
      <summary className={`rewrite-summary${steps.length > 0 ? ' has' : ''}`}>
        <Icon name={steps.length > 0 ? 'rotate-ccw' : 'circle-check'} size={15} />
        {/* 처음 쓰는 사람에게 「기록 기능 전에 만든 세트」 같은 개발 사정을 보이지 않는다(시뮬레이션 2026-11-30) */}
        {steps.length === 0 ? (createdAt.slice(0, 10) < REWRITE_LOG_SINCE ? 'AI 가 다시 쓴 기록 없음 (기록을 남기기 전에 만든 세트)' : 'AI 가 다시 쓴 것 없음 — 한 번에 규칙을 통과했어요') : `AI 가 규칙에 걸려 다시 쓴 것 ${steps.length}번 · 고친 곳 ${steps.reduce((n, st) => n + reasonLines(st.issues, st.part).length, 0)}곳`}
      </summary>
      <ul>
        {steps.map((st, i) => (
          <li key={i}>
            <b>{st.part === 'cover' ? '표지 후보' : '본문'}</b>
            {/* 이유는 고친 칸 바로 옆에(조사 2026-12-10 · Caveat: 경고는 해당 출력 옆에). 칸이 없는 이유만 위 목록에 남긴다 */}
            {(() => {
              const lines = reasonLines(st.issues, st.part);
              const places = new Set(st.changes.map((ch) => fieldOf(ch.path, st.part).split(' · ')[0]));
              const loose = lines.filter((l) => !places.has(l.place));
              return (
                loose.length > 0 && (
                  <ul className="rewrite-reasons">
                    {loose.map((l) => (
                      <li key={`${l.place}${l.reason}`}>
                        <b>{l.place}</b> · {l.reason}
                      </li>
                    ))}
                  </ul>
                )
              );
            })()}
            <ul className="rewrite-changes">
              {st.changes.map((ch, ci) => (
                <li key={ch.path}>
                  <span className="rewrite-where">
                    <span className="muted">{fieldOf(ch.path, st.part)}</span>
                    {/* 이유는 카드 단위라 그 카드의 첫 칸에만 — 제목 · 글에 같은 칩이 두 번 붙었다 */}
                    {reasonLines(st.issues, st.part)
                      .filter((l) => l.place === fieldOf(ch.path, st.part).split(' · ')[0] && st.changes.findIndex((x) => fieldOf(x.path, st.part).split(' · ')[0] === l.place) === ci)
                      .map((l) => (
                        <span key={l.reason} className="rewrite-chip">
                          {l.reason}
                        </span>
                      ))}
                  </span>
                  <span className="rewrite-diff">
                    {wordDiff(ch.before, ch.after).map((sg, k) =>
                      sg.kind === 'del' ? <del key={k}>{sg.text}</del> : sg.kind === 'add' ? <ins key={k}>{sg.text}</ins> : <span key={k}>{sg.text}</span>,
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {!st.passedAfter && <span className="muted">(다시 쓴 것도 또 걸려 다음 단계로)</span>}
          </li>
        ))}
      </ul>
      <p className="muted">지운 것은 취소선, 더한 것은 밑줄이에요.</p>
    </details>
  );
}

export function SetView({ setId }: { setId: number }) {
  const [set, setSet] = useState<{
    coverImage: string | null;
    closingImage?: string | null;
    cta?: { keyword: string; offer: string } | null;
    createdAt: string;
    cards: Array<{ idx: number; kind: string; pngFile: string; edited: boolean; evidence: string | null; photo?: string | null; image: { prompt: string; filename: string } | null; glosses: Array<{ sentence: string; term: string; checkedAt?: string | null }> | null; render: { scale: number; browser: string; reference: boolean } }>;
  } | null>(null);
  /** 계정 캐릭터(있으면) — 표지 · 마무리 배경 프롬프트(카드뉴스의 캐릭터는 이 두 장에만, 2026-12-09). 옛 세트 본문 그림이 이름을 부르면 고정 설명도 앞에 */
  const [character, setCharacter] = useState<{ name: string; dna: string; cardCover: string; cardClosing: string } | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [photoCover, setPhotoCover] = useState(false);
  /** 이 세트의 시안에 본문 사진 칸이 있는가 (G · I · J) */
  const [bodyPhoto, setBodyPhoto] = useState(false);
  /** 소재 원문(+ 메모) — 카드의 근거 인용을 화면에서 다시 대조한다(서버가 저장 전에 한 것과 같은 함수) */
  const [sourceTexts, setSourceTexts] = useState<string[]>([]);
  // 같은 주소의 PNG 를 다시 그렸을 때 화면이 옛 그림을 보이지 않게
  const [rev, setRev] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api.api.cards.sets[':id']
        .$get({ param: { id: String(setId) } })
        .then((r) => r.json() as Promise<{ set?: unknown; draftId?: string | null; bodyPhoto?: boolean; photoCover?: boolean; source?: { body?: string | null; memo?: string | null } | null }>)
        .then((b) => {
          setSet((b.set as never) ?? null);
          setCharacter((b as { character?: { name: string; dna: string; cardCover: string; cardClosing: string } | null }).character ?? null);
          setDraftId(b.draftId ?? null);
          setPhotoCover(b.photoCover === true);
          setBodyPhoto(b.bodyPhoto === true);
          setSourceTexts([b.source?.body, b.source?.memo].filter((x): x is string => !!x));
          setRev((n) => n + 1);
        }),
    [setId],
  );
  useEffect(() => {
    void load();
  }, [load]);
  // 그림 바탕 표지(시안 F): 그림 프롬프트로 만든 그림을 올리면 표지만 다시 그린다. 본문은 파일 바이트라 RPC 대신 fetch
  // 마무리(CTA)도 같은 길 — 카드뉴스의 캐릭터 배경은 표지 · 마무리에만(2026-12-09)
  const uploadCover = async (file: File, which: 'cover' | 'closing' = 'cover') => {
    setBusy(true);
    setMsg(null);
    const label = which === 'cover' ? '표지' : '마무리 카드';
    try {
      const r = await fetch(`/api/cards/sets/${setId}/${which}-image`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
      const b = (await r.json()) as { ok?: boolean; shade?: number | null; problems?: string[]; error?: string };
      if (b.ok) setMsg({ ok: true, text: `${label}를 그림 바탕으로 다시 그렸어요${b.shade ? ` (글자 뒤 띠 진하기 ${Math.round(b.shade * 100)}%)` : ''}.` });
      else setMsg({ ok: false, text: b.error ?? b.problems?.join(' ') ?? `${label}를 다시 그리지 못했습니다.` });
      await load();
    } finally {
      setBusy(false);
    }
  };
  // 댓글 키워드 마무리(결정 2026-12-10): 내가 적은 키워드 · 보낼 것으로 마무리 카드 문장을 앱이 만든다. null = 원래 마무리로
  const applyCta = async (cta: { keyword: string; offer: string } | null) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/cards/sets/${setId}/cta`, cta ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cta) } : { method: 'DELETE' });
      const b = (await r.json()) as { ok?: boolean; problems?: string[]; error?: string };
      if (b.ok) setMsg({ ok: true, text: cta ? '마무리 카드를 댓글 키워드 문장으로 다시 그렸어요. 캡션을 새로 만들면 마지막 줄에도 붙어요.' : '마무리 카드를 원래 문장으로 되돌렸어요.' });
      else setMsg({ ok: false, text: b.error ?? (b.problems?.length ? `마무리에 넣으면 글이 넘쳐요: ${b.problems.join(' ')}` : '마무리를 다시 그리지 못했습니다.') });
      await load();
      notifyChanged();
    } finally {
      setBusy(false);
    }
  };
  // 본문 사진 칸: 카드 한 장만 다시 그린다. file 이 null 이면 사진을 빼고 글만 있는 모양으로
  const cardPhoto = async (idx: number, file: File | null) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/cards/sets/${setId}/cards/${idx}/photo`, file ? { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file } : { method: 'DELETE' });
      const b = (await r.json()) as { ok?: boolean; problems?: string[]; error?: string };
      if (b.ok) setMsg({ ok: true, text: file ? `${idx + 1}번 카드에 사진을 넣어 다시 그렸어요.` : `${idx + 1}번 카드의 사진을 뺐어요.` });
      else setMsg({ ok: false, text: b.error ?? (b.problems?.length ? `사진을 넣으면 글이 넘쳐요: ${b.problems.join(' ')}` : '카드를 다시 그리지 못했습니다.') });
      await load();
      notifyChanged();
    } finally {
      setBusy(false);
    }
  };
  if (!set) return <p className="muted">불러오는 중…</p>;
  const glossCount = set.cards.reduce((n, c) => n + (c.glosses?.length ?? 0), 0);
  // 원문 근거 — 본문 카드마다 「코드가 원문에서 그대로 찾은 문장」. 채팅 고치기 · 직접 고침 뒤에도 지금 다시 대조한다(외부 평가 2026-12-09: 차별점이 결과 화면에서 보여야)
  const withEvidence = set.cards.filter((c) => c.evidence);
  const grounded = withEvidence.filter((c) => quoteInSources(c.evidence!, sourceTexts)).length;
  return (
    <>
      <PremadeBadge createdAt={set.createdAt} />
      {msg && <p className={`status ${msg.ok ? 'ok' : 'error'} small`}>{msg.text}</p>}
      {withEvidence.length > 0 && sourceTexts.length > 0 && (
        <p className={`evidence-summary small${grounded < withEvidence.length ? ' warn' : ''}`}>
          <b>
            원문 근거 {grounded}/{withEvidence.length}장 확인
          </b>{' '}
          · 숫자 · 이름은 원문에 있는 것만{grounded < withEvidence.length && ' · 못 찾은 카드는 아래 「확인 필요」'}
        </p>
      )}
      {/* 검증 두 줄을 카드 바로 위에 나란히 — 「원문 근거」와 「규칙이 되돌린 것」이 이 앱의 차별점이라 접힌 글자 한 줄로 두지 않는다(2026-12-10) */}
      <RewriteLine setId={setId} createdAt={set.createdAt} />
      {glossCount > 0 && (
        <p className="gloss-summary small">
          소재에 없는 설명 {glossCount}곳 — 맞는지 코드로 확인할 수 없어 표시했어요. 아래 카드에서 <mark>강조한 문장</mark>을 올리기 전에 확인하세요.
        </p>
      )}
      <div className="frames">
        {set.cards.map((c) => (
          <figure key={c.idx} className="frame">
            <img src={`/api/cards/sets/${setId}/png/${c.pngFile}?v=${rev}`} alt={`${c.idx + 1}번 카드`} />
            <figcaption className="small">
              {c.idx + 1}. {c.kind === 'cover' ? '표지' : c.kind === 'closing' ? '마무리' : '본문'}
              {c.render.scale < 1 && <span className="muted"> · 글자 {Math.round(c.render.scale * 100)}%</span>}
              {c.edited && <span className="tag">직접 고침</span>}
            </figcaption>
            {bodyPhoto && c.kind === 'body' && (
              <div className="card-photo small">
                <label className="file-button">
                  {c.photo ? '사진 바꾸기' : '사진 넣기'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => (e.target.files?.[0] && void cardPhoto(c.idx, e.target.files[0]), (e.target.value = ''))} />
                </label>
                {c.photo && (
                  <button type="button" className="small" disabled={busy} onClick={() => void cardPhoto(c.idx, null)}>
                    빼기
                  </button>
                )}
              </div>
            )}
            {c.evidence && sourceTexts.length > 0 && (
              <details className={`evidence small${quoteInSources(c.evidence, sourceTexts) ? '' : ' warn'}`}>
                <summary>{quoteInSources(c.evidence, sourceTexts) ? '✓ 원문 근거' : '⚠ 원문 근거 확인 필요'}</summary>
                <blockquote>{c.evidence}</blockquote>
                <span className="muted">{quoteInSources(c.evidence, sourceTexts) ? '소재 원문에 이 문장이 그대로 있어요.' : '이 문장을 지금 소재 원문에서 찾지 못했어요 — 올리기 전에 맞는지 확인하세요.'}</span>
              </details>
            )}
            {c.glosses?.map((g) => (
              <GlossItem key={g.sentence} setId={setId} idx={c.idx} gloss={g} onChanged={() => (void load(), notifyChanged())} />
            ))}
            {character && (c.kind === 'cover' || c.kind === 'closing') && (
              <details className="small">
                <summary>
                  캐릭터 배경 프롬프트 · {cardBackgroundName(c.idx, c.kind)}
                </summary>
                <pre>{c.kind === 'cover' ? character.cardCover : character.cardClosing}</pre>
                <p className="muted">
                  캐릭터 {character.name} 은 표지 · 마무리 배경에만 넣어요. 글 자리는 비워 두게 했어요 — 만든 그림을 {photoCover ? '위 「그림 올리기」로 올리면 배경으로 깔려요' : '그림 표지 시안(F · R)으로 고정한 세트에서 배경으로 올릴 수 있어요'}.
                </p>
                <button type="button" className="small" onClick={() => void navigator.clipboard.writeText(c.kind === 'cover' ? character.cardCover : character.cardClosing).then(() => setMsg({ ok: true, text: '배경 프롬프트를 복사했어요.' }))}>
                  복사
                </button>
              </details>
            )}
            {c.image && (
              <details className="small">
                <summary>그림 프롬프트 · {cardImageName(c.idx, c.image.filename)}</summary>
                <pre>{withCharacter(c.image.prompt, character)}</pre>
                {character && withCharacter(c.image.prompt, character) !== c.image.prompt && <p className="muted">캐릭터 {character.name} 의 고정 설명을 앞에 붙였어요 — 그림 도구가 생김새를 알게. 캐릭터 시트 그림이 있으면 참고 그림으로 같이 넣으세요.</p>}
                <button type="button" className="small" onClick={() => void navigator.clipboard.writeText(withCharacter(c.image!.prompt, character)).then(() => setMsg({ ok: true, text: '그림 프롬프트를 복사했어요.' }))}>
                  복사
                </button>
              </details>
            )}
          </figure>
        ))}
      </div>
      {/* 어느 브라우저로 그렸는지는 기준 브라우저가 아닐 때만 — 평소엔 만드는 사람 말이라 화면에 두지 않는다(2026-12-10) */}
      {set.cards[0] && !set.cards[0].render.reference && <p className="muted small">기준 브라우저가 아닌 곳에서 그렸어요 — 글자 자리가 조금 다를 수 있어요({set.cards[0].render.browser})</p>}
      <div className="set-extras">
      {photoCover && (
        <div className="actions small">
          <label className="file-button" title="그림 프롬프트로 만든 PNG · JPG">
            <Icon name="upload" size={14} /> {set.coverImage ? '표지 그림 바꾸기' : '표지 그림 올리기'}
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => e.target.files?.[0] && void uploadCover(e.target.files[0])} />
          </label>
          <span className="muted">{set.coverImage ? '그림 바탕 표지예요. 다른 그림을 올리면 바꿔요.' : '아직 그림이 없어 단색 표지예요.'}</span>
        </div>
      )}
      {draftId === 'F' && (
        <div className="actions small">
          <label className="file-button">
            <Icon name="upload" size={14} /> {set.closingImage ? '마무리 그림 바꾸기' : '마무리 그림 올리기'}
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => (e.target.files?.[0] && void uploadCover(e.target.files[0], 'closing'), (e.target.value = ''))} />
          </label>
          <span className="muted">{set.closingImage ? '그림 바탕 마무리예요.' : '마무리는 글만 있는 카드예요.'}</span>
        </div>
      )}
      <CtaForm key={`${set.cta?.keyword ?? ''}:${set.cta?.offer ?? ''}`} cta={set.cta ?? null} busy={busy} onApply={(c) => void applyCta(c)} />
      </div>
      <ChatPanel setId={setId} cardCount={set.cards.length} pngOf={(i) => `/api/cards/sets/${setId}/png/${set.cards[i]?.pngFile}?v=${rev}`} onChanged={() => (void load(), notifyChanged())} />
      <PublishPanel setId={setId} cardUnchecked={set.cards.reduce((n, c) => n + (c.glosses?.filter((g) => !g.checkedAt).length ?? 0), 0)} onChanged={() => void load()} />
      <TistoryPanel setId={setId} unchecked={set.cards.reduce((n, c) => n + (c.glosses?.filter((g) => !g.checkedAt).length ?? 0), 0)} />
    </>
  );
}

/**
 * 댓글 키워드 마무리 — 약속은 계정 주인만 할 수 있어 AI 가 쓰지 않는다(결정 2026-12-10). 두 칸을 다 적어야 켜지고,
 * 마무리 카드 문장 · 캡션 마지막 줄은 이 두 값으로 앱이 만든다
 */
function CtaForm({ cta, busy, onApply }: { cta: { keyword: string; offer: string } | null; busy: boolean; onApply: (c: { keyword: string; offer: string } | null) => void }) {
  const [keyword, setKeyword] = useState(cta?.keyword ?? '');
  const [offer, setOffer] = useState(cta?.offer ?? '');
  const ready = keyword.trim() !== '' && offer.trim() !== '';
  return (
    <details className="actions small" open={cta !== null}>
      <summary>댓글 키워드 마무리 {cta ? `— 댓글에 '${cta.keyword}' → ${cta.offer}` : '(선택)'}</summary>
      <p className="muted">댓글에 키워드를 남긴 사람에게 내가 직접 보낼 것이 있을 때만 켜세요. 마무리 카드와 캡션 마지막 줄의 약속 문장을 앱이 이 두 칸으로 만들어요.</p>
      <label>
        키워드 <input value={keyword} maxLength={12} placeholder="예: 페이블" disabled={busy} onChange={(e) => setKeyword(e.target.value)} />
      </label>{' '}
      <label>
        보낼 것 <input value={offer} maxLength={24} placeholder="예: 원본 6개 + 해 볼 링크" disabled={busy} onChange={(e) => setOffer(e.target.value)} />
      </label>{' '}
      <button type="button" className="primary" disabled={busy || !ready} onClick={() => onApply({ keyword, offer })}>
        {cta ? '바꾸기' : '마무리에 넣기'}
      </button>{' '}
      {cta && (
        <button type="button" disabled={busy} onClick={() => onApply(null)}>
          빼기
        </button>
      )}
    </details>
  );
}
