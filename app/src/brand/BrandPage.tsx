// 브랜딩 키트 (FR-BR-1~4). 글(아이디·이름·바이오)과 시각(팔레트·폰트·그림 프롬프트)을 따로 만든다 — 결정 2026-10-14.
// 후보를 누르면 바로 저장된다(이력으로 남음). 생성은 몇 분 걸려서 진행·취소를 보여 주고,
// 새로고침해도 진행 중이던 작업을 이어서 보도록 작업 ID 를 이 브라우저에 임시 저장한다.
import { Icon, type IconName } from '../ui/Icon.tsx';
import { PageHead, SecHead, Tag, TimeTag } from '../ui/kit.tsx';
import { HighlightUpload } from './HighlightUpload.tsx';
import { loadError } from '../loadError.ts';
import { useCallback, useEffect, useState } from 'react';
import type { InferResponseType } from 'hono/client';
import { api } from '../api.ts';
import { useJob } from '../useJob.ts';
import { loadBrandFonts } from './loadFonts.ts';
import { ProfileImage } from './ProfileImage.tsx';
import { FontPicker } from './FontPicker.tsx';
import { LitlyPanel } from '../blog/LitlyPanel.tsx';
import { PremadeBadge } from '../premade.tsx';
import { countNote } from './countNote.ts';
import { StageLine } from '../StageLine.tsx';
import { CharacterBuilder } from './CharacterBuilder.tsx';
import { notifyChanged } from '../changed.ts';
import { NextStep } from '../NextStep.tsx';
import { withPalette } from '../../../server/src/cards/imageName.ts';
import { artStyle, MAX_ART_STYLES, withStyle } from '../../../server/src/brand/artStyle.ts';
import { StylePicker } from './StylePicker.tsx';
import { BrandPreview } from './BrandPreview.tsx';

type BrandState = InferResponseType<typeof api.api.brand.$get>;
type Kind = 'words' | 'visual';
type Patch = Parameters<typeof api.api.brand.selection.$put>[0]['json'];

const RUN_LABEL: Record<string, string> = { generate: '생성', json_retry: 'JSON 재요청', rewrite: '재작성', review: '자기 평가' };
// 시간은 측정값(tests/results/2026-10-14-brand-v1-v1.md, 3명 × 2회 평균: 글 58~82초, 시각 37~44초)
const COST: Record<Kind, { time: string; hint: string }> = {
  words: { time: '1~1.5분', hint: 'AI 2번(규칙에 걸리면 더)' },
  visual: { time: '40초', hint: 'AI 1번(규칙에 걸리면 더)' },
};
const jobKey = (k: Kind) => `firstfeed.brandJob.${k}`;

function readJob(k: Kind): string | null {
  try {
    return localStorage.getItem(jobKey(k));
  } catch {
    return null;
  }
}
function writeJob(k: Kind, id: string | null) {
  try {
    if (id) localStorage.setItem(jobKey(k), id);
    else localStorage.removeItem(jobKey(k));
  } catch {
    /* 임시 저장 없이 동작 */
  }
}

async function fetchBrand(): Promise<BrandState> {
  const r = await api.api.brand.$get();
  return r.json();
}

/** 인스타 칸 글자 수 — 서버(limits.ts instagramLength)와 같은 방식으로 엄하게 센다 */
function igLength(s: string): number {
  const g = [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(s)].length;
  return Math.max(g, s.length);
}

function KitJob({ kind, label, onDone }: { kind: Kind; label: string; onDone: () => void }) {
  const [jobId, setJobId] = useState<string | null>(() => readJob(kind));
  const [error, setError] = useState<string | null>(null);
  const { job, cancel } = useJob(jobId, (j) => {
    writeJob(kind, null);
    setJobId(null);
    if (j.phase === 'failed') setError(`${j.error?.message ?? '실패했습니다.'} ${j.error?.hint ?? ''}`);
    if (j.phase === 'cancelled') setError('취소했습니다. 다시 하려면 버튼을 누르세요.');
    onDone();
  }, () => {
    writeJob(kind, null);
    setJobId(null);
  });
  const start = async () => {
    setError(null);
    const r = kind === 'words' ? await api.api.brand.words.$post() : await api.api.brand.visual.$post();
    const b = await r.json();
    writeJob(kind, b.jobId);
    setJobId(b.jobId);
  };
  return (
    <div>
      {!jobId ? (
        <div className="actions">
          <button type="button" className="primary" onClick={() => void start()}>
            <Icon name="sparkles" size={16} /> {label}
          </button>
          <TimeTag time={COST[kind].time} hint={COST[kind].hint} />
        </div>
      ) : (
        <div className="job">
          <p>
            만드는 중… {kind === 'words' ? '(생성 → 규칙 → 자기 평가)' : '(생성 → 명암비·폰트·프롬프트 규칙)'}
            <button type="button" onClick={() => void cancel()}>
              취소
            </button>
          </p>
          <StageLine stage={job?.stage} />
          {job && job.runs.length > 0 && (
            <ol className="runs muted small">
              {job.runs.map((r) => (
                <li key={r.attempt}>
                  {RUN_LABEL[r.kind] ?? r.kind} · {r.model} · {r.status === 'ok' ? '통과' : r.status} · {((r.duration_ms ?? 0) / 1000).toFixed(1)}초
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {error && <p className="status error">{error}</p>}
    </div>
  );
}

function Dropped({ items }: { items: Array<{ kind: string; value: string; reasons: string[] }> }) {
  if (items.length === 0) return null;
  return (
    <details className="small muted">
      <summary>규칙에 걸려 뺀 후보 {items.length}개</summary>
      <ul>
        {items.map((d, i) => (
          <li key={i}>
            <strong>{d.value}</strong> — {d.reasons.join(' / ')}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** 글 후보 하나의 목록: 누르면 바로 저장, 직접 고쳐 써서 저장할 수도 있다 */
const FIELD_ICON = { handle: 'hash', displayName: 'user', bio: 'file-text' } as const;

function TextPick({
  title,
  field,
  items,
  chosen,
  max,
  hint,
  multiline,
  countConfirmed,
  save,
}: {
  title: string;
  field: 'handle' | 'displayName' | 'bio';
  items: Array<{ value: string; why: string }>;
  chosen: string | null;
  max: number;
  hint?: string;
  multiline?: boolean;
  countConfirmed: boolean;
  save: (p: Patch) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const n = draft === null ? 0 : igLength(draft);
  const pending = countNote(countConfirmed);
  const chosenItem = items.find((c) => c.value === chosen) ?? null;
  const others = items.filter((c) => c !== chosenItem);
  const option = (c: { value: string; why: string }) => (
    <li key={c.value}>
      <button type="button" role="radio" aria-checked={chosen === c.value} className={chosen === c.value ? 'option on' : 'option'} title={c.why} onClick={() => void save({ [field]: c.value })}>
        <span className="option-dot" aria-hidden="true">{chosen === c.value && <Icon name="check" size={12} />}</span>
        <span className={`option-text${field === 'bio' ? ' pre' : ''}`}>{c.value}</span>
        <span className="option-count">{igLength(c.value)}자</span>
      </button>
      {/* 이유는 고른 후보에만 — 다른 후보는 마우스를 올리면 */}
      {chosen === c.value && <span className="muted small why">{c.why}</span>}
    </li>
  );
  return (
    <div className="pick">
      <SecHead icon={FIELD_ICON[field]} title={title}>
        <Tag hint={pending ? `${pending.note} — ${pending.detail}` : undefined}>최대 {max}자</Tag>
        {hint && (
          <Tag icon="info" tone="line" hint={hint}>
            참고
          </Tag>
        )}
      </SecHead>
      {/* 고른 뒤에는 고른 것만 크게, 나머지는 접는다 — 처음 쓰는 사람에게 후보 15개를 한꺼번에 보이면 지친다(GPT 초보 페르소나 2026-12-09) */}
      <ul className={chosenItem ? 'options picked' : 'options'}>{(chosenItem ? [chosenItem] : items).map(option)}</ul>
      {chosenItem && others.length > 0 && (
        <details className="more-options">
          <summary>
            <Tag icon="chevron-down" tone="line">
              다른 후보 {others.length}개
            </Tag>
          </summary>
          <ul className="options">{others.map(option)}</ul>
        </details>
      )}
      {draft === null ? (
        <button type="button" className="small" onClick={() => setDraft(chosen ?? items[0]?.value ?? '')}>
          <Icon name="pencil" size={14} /> 직접 고쳐 쓰기
        </button>
      ) : (
        <div className="editor">
          {multiline ? <textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} /> : <input value={draft} onChange={(e) => setDraft(e.target.value)} />}
          <div className="actions">
            <span className={n > max ? 'error-text small' : 'muted small'}>
              {n}/{max}자
            </span>
            <button type="button" className="primary" disabled={!draft.trim() || n > max} onClick={() => void save({ [field]: draft.trim() }).then((ok) => ok && setDraft(null))}>
              저장
            </button>
            <button type="button" onClick={() => setDraft(null)}>
              그만두기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type Palette = NonNullable<BrandState['visual']>['candidates']['palettes'][number];

function PaletteCard({ p, on, min, save }: { p: Palette; on: boolean; min: number; save: (x: Patch) => Promise<boolean> }) {
  const c = p.colors;
  // 주색 위 글자는 더 잘 읽히는 쪽 (규칙과 같은 기준)
  const onPrimary = contrast(c.text, c.primary) >= contrast(c.background, c.primary) ? c.text : c.background;
  return (
    <button type="button" className={on ? 'palette on' : 'palette'} onClick={() => void save({ palette: { name: p.name, colors: c, why: p.why } })}>
      <div className="swatches">
        {(['primary', 'secondary', 'accent', 'background', 'text'] as const).map((k) => (
          <span key={k} className="swatch" style={{ background: c[k] }} title={`${k} ${c[k]}`} />
        ))}
      </div>
      <div className="sample" style={{ background: c.background, color: c.text }}>
        <span>배경 위 글자</span>
        <span className="sample-band" style={{ background: c.primary, color: onPrimary }}>
          주색 위 글자
        </span>
      </div>
      <strong>{p.name}</strong>
      <span className="small">
        명암비 글자/배경 <b>{p.contrast.textOnBackground.toFixed(2)}:1</b> · 주색 위 <b>{p.contrast.bestOnPrimary.toFixed(2)}:1</b>{' '}
        <span className="muted">(기준 {min}:1)</span>
      </span>
      <span className="muted small">{p.why}</span>
    </button>
  );
}

// 화면 표시용 명암비 (서버 limits.ts 와 같은 식). 어느 색을 주색 위 글자로 보여 줄지 고르는 데만 쓴다
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

type BrandTab = 'words' | 'look' | 'images' | 'character' | 'litly';
const BRAND_TABS: Array<[BrandTab, string]> = [
  ['words', '아이디 · 바이오'],
  ['look', '색 · 글꼴'],
  ['images', '프로필 사진 · 하이라이트'],
  ['character', '내 캐릭터'],
  ['litly', '리틀리'],
];
const BRAND_TAB_ICON: Record<BrandTab, IconName> = { words: 'type', look: 'palette', images: 'image', character: 'smartphone', litly: 'share-2' };

export function BrandPage() {
  const [state, setState] = useState<BrandState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // 섹션 탭(2026-12-09 UI 고도화) — 한 화면에 다섯 묶음이 이어져 높이 6,900px · 단추 170개였다. 한 번에 한 묶음만
  const [tab, setTab] = useState<BrandTab>('words');
  // 프롬프트를 어느 스타일로 볼지 — 고른 스타일 사이를 바꿔 보며 비교한다(저장은 안 함, 기본은 첫 번째)
  const [viewStyle, setViewStyle] = useState<string | null>(null);

  const refresh = useCallback(
    () =>
      fetchBrand()
        .then(setState)
        .catch((e: unknown) => setError(loadError(e))),
    [],
  );

  useEffect(() => {
    void refresh();
    void loadBrandFonts();
  }, [refresh]);

  const save = async (patch: Patch): Promise<boolean> => {
    setNotice(null);
    setError(null);
    const r = await api.api.brand.selection.$put({ json: patch });
    const b = await r.json();
    if ('error' in b) {
      setError(b.error);
      return false;
    }
    setNotice('저장했어요.');
    await refresh();
    notifyChanged();
    return true;
  };

  if (!state) return <section className="card">{error ?? '불러오는 중…'}</section>;
  const { activeProfile, words, visual, selection, fonts, limits, wordsStale, visualStale } = state;
  const shownStyle = viewStyle && selection.artStyles.includes(viewStyle) ? viewStyle : (selection.artStyles[0] ?? null);
  const colors = selection.palette?.colors ?? null;
  /** 복사 · 보기에 같은 글 — 스타일(앞) + AI 프롬프트 + 팔레트(뒤). 팔레트를 먼저 붙인다: withPalette 는 색 코드가 이미 있으면 건너뛰는데 스타일 구절에 색 코드가 들어 있다 */
  const finalPrompt = (prompt: string) => withStyle(withPalette(prompt, colors), shownStyle, colors);
  const font = (id: string) => fonts.find((f) => f.id === id);

  return (
    <>
      <section className="card">
        <PageHead area="brand" title="브랜딩 키트" sub={activeProfile ? '정체성에서 정한 방향으로 만들어요' : '아이디 · 계정 소개 · 색 · 글꼴'} />
        {activeProfile ? null : (
          <p className="note">아직 적용 중인 프로필이 없어요. 「정체성」에서 프로필을 만들고 확정한 뒤 키트를 만들 수 있어요.</p>
        )}
        {notice && <p className="status ok small">{notice}</p>}
        {error && <p className="status error">{error}</p>}
        {selection.handle && selection.palette && selection.titleFont && <NextStep after="brand" />}
        <nav className="brand-tabs" aria-label="브랜딩 키트 묶음">
          {BRAND_TABS.map(([k, label]) => {
            const done = k === 'words' ? !!(selection.handle && selection.bio) : k === 'look' ? !!(selection.palette && selection.titleFont) : false;
            return (
              <button key={k} type="button" className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}>
                <Icon name={BRAND_TAB_ICON[k]} size={16} />
                {label}
                {done && (
                  <span className="brand-tab-done" aria-label="고름">
                    <Icon name="check" size={12} />
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </section>

      {/* 두 칸(화면 틀 v5): 글 · 색 · 그림 묶음은 왼쪽에서 고르고 오른쪽에 프로필 모양이 늘 — 고른 바이오가 실제 프로필에서 몇 줄인지 바로 보이게. 캐릭터 · 리틀리는 자기 미리보기가 있어 한 칸 */}
      {(tab === 'words' || tab === 'look' || tab === 'images') && (
      <div className="work-grid brand-grid">
      <div className="work-main">
      {tab === 'words' && (
      <section className="card">
        <SecHead icon="type" title="아이디 · 표시 이름 · 바이오">
          <PremadeBadge createdAt={words?.createdAt} />
        </SecHead>
        {wordsStale && <p className="note">계정 방향을 고쳤어요 — 전에 만든 후보는 지금 방향과 안 맞을 수 있어요. 새로 추천받아 보세요.</p>}
        <KitJob kind="words" label={words ? (wordsStale ? '새 방향으로 다시 추천받기' : '글 후보 다시 만들기') : '글 후보 만들기'} onDone={() => void refresh()} />
        {words && (
          <>
            <TextPick
              title="아이디"
              field="handle"
              items={words.candidates.handles}
              chosen={selection.handle}
              max={limits.handleMax}
              hint="이미 누가 쓰는 아이디인지는 앱이 알 수 없어요. 인스타 프로필 편집에서 직접 입력해 보고 확인하세요."
              countConfirmed={limits.countConfirmed}
              save={save}
            />
            <TextPick title="표시 이름" field="displayName" items={words.candidates.displayNames} chosen={selection.displayName} max={limits.displayNameMax} countConfirmed={limits.countConfirmed} save={save} />
            <TextPick
              title="계정 소개(바이오)"
              field="bio"
              items={words.candidates.bios}
              chosen={selection.bio}
              max={limits.bioUsable}
              hint={`인스타 바이오는 ${limits.bioMax}자 — 링크 안내 문구 자리로 ${limits.bioLinkReserve}자를 남겨요. 주소는 바이오가 아니라 링크 칸에 넣어요.`}
              multiline
              countConfirmed={limits.countConfirmed}
              save={save}
            />
            <Dropped items={words.dropped} />
          </>
        )}
      </section>
      )}
      {tab === 'images' && (
        <section className="card">
          <SecHead icon="image" title="그림 스타일">
            <Tag tone="accent">{MAX_ART_STYLES}개까지</Tag>
            <Tag icon="info" tone="line" hint="첫 번째가 기본이에요 — 프로필 · 하이라이트 프롬프트와 「내 캐릭터」가 이 스타일로 만들어져요. 여러 개 고르면 프롬프트를 스타일별로 바꿔 보며 비교할 수 있어요. 그림은 같은 샘플 캐릭터를 스타일마다 뽑은 예시예요.">
              첫 번째 = 기본
            </Tag>
          </SecHead>
          <StylePicker value={selection.artStyles} max={MAX_ART_STYLES} onChange={(ids) => void save({ artStyles: ids }).then((ok) => ok && setViewStyle(null))} />
          {selection.artStyles.length === 0 && <p className="note small">스타일을 고르지 않으면 프롬프트에 재질 · 빛 설명이 없어 그림이 밋밋하게 나오기 쉬워요.</p>}
        </section>
      )}
      {tab === 'images' && <ProfileImage selection={selection} fonts={fonts} save={save} />}

      {(tab === 'look' || tab === 'images') && (
      <section className="card">
        <SecHead icon={tab === 'look' ? 'palette' : 'bookmark'} title={tab === 'look' ? '색 · 글꼴' : '하이라이트 커버'}>
          <PremadeBadge createdAt={visual?.createdAt} />
        </SecHead>
        {visualStale && <p className="note">계정 방향을 고쳤어요 — 전에 만든 색 후보는 지금 방향과 안 맞을 수 있어요. 「색 · 글꼴」에서 새로 추천받아 보세요.</p>}
        {tab === 'look' && <KitJob kind="visual" label={visual ? '색 · 글꼴 후보 다시 만들기' : '색 · 글꼴 후보 만들기'} onDone={() => void refresh()} />}
        {tab === 'images' && !visual && <p className="empty-state">「색 · 글꼴」에서 시각 후보를 만들면 하이라이트 커버 그림 프롬프트가 같이 생겨요.</p>}
        {visual && tab === 'look' && (
          <>
            <h3>색 팔레트</h3>
            {/* 후보가 없어도(예: 직접 고른 팔레트만 있음) 제목만 덩그러니 남지 않게 — 지금 쓰는 것을 보이거나 할 일을 알린다 */}
            {visual.candidates.palettes.length === 0 ? (
              selection.palette ? (
                <div className="palettes">
                  <PaletteCard
                    p={{
                      ...selection.palette,
                      // 직접 고른 팔레트에는 서버가 잰 명암비가 없어 화면에서 같은 식으로 잰다(보이기만 — 저장 규칙은 서버가)
                      contrast: {
                        textOnBackground: contrast(selection.palette.colors.text, selection.palette.colors.background),
                        bestOnPrimary: Math.max(contrast(selection.palette.colors.text, selection.palette.colors.primary), contrast(selection.palette.colors.background, selection.palette.colors.primary)),
                      },
                    }}
                    on
                    min={limits.minContrast}
                    save={save}
                  />
                </div>
              ) : (
                <p className="empty-state">팔레트 후보가 없어요. 위 「색 · 글꼴 후보 다시 만들기」로 만들어 보세요.</p>
              )
            ) : (
              <div className="palettes">
                {visual.candidates.palettes.map((p) => (
                  <PaletteCard key={p.name} p={p} on={selection.palette?.name === p.name} min={limits.minContrast} save={save} />
                ))}
              </div>
            )}

            <h3>폰트 짝 (제목 + 본문)</h3>
            {visual.candidates.fontPairs.length === 0 && (
              <p className="empty-state">
                {selection.titleFont && selection.bodyFont
                  ? `지금 쓰는 짝: ${font(selection.titleFont)?.name ?? selection.titleFont} + ${font(selection.bodyFont)?.name ?? selection.bodyFont}. 다른 짝을 보려면 「색 · 글꼴 후보 다시 만들기」.`
                  : '폰트 짝 후보가 없어요. 위 「색 · 글꼴 후보 다시 만들기」로 만들어 보세요.'}
              </p>
            )}
            <div className="fontpairs">
              {visual.candidates.fontPairs.map((f) => {
                const t = font(f.title);
                const b = font(f.body);
                const on = selection.titleFont === f.title && selection.bodyFont === f.body;
                return (
                  <button key={`${f.title}+${f.body}`} type="button" className={on ? 'fontpair on' : 'fontpair'} onClick={() => void save({ titleFont: f.title, bodyFont: f.body })}>
                    <span className="font-title" style={{ fontFamily: t?.family, fontWeight: t?.weights.at(-1) }}>
                      {activeProfile?.accountLine ?? '제목 미리보기'}
                    </span>
                    <span className="font-body" style={{ fontFamily: b?.family, fontWeight: b?.weights[0] }}>
                      본문은 이렇게 보여요. 써 보고 정리한 내용을 한 장에 담습니다. 0123456789
                    </span>
                    <span className="muted small">
                      {t?.name} + {b?.name} · {f.why}
                    </span>
                    <span className="muted small">
                      라이선스: {[t, b].filter((x, i, a) => x && a.indexOf(x) === i).map((x) => `${x!.name} — ${x!.license.name}${x!.license.reservedFontName ? ` (예약 이름 "${x!.license.reservedFontName}")` : ''}`).join(' · ')}
                    </span>
                    {[...new Set([t?.noticeKo, b?.noticeKo].filter(Boolean))].map((n) => (
                      <span key={n} className="muted small">
                        {n}
                      </span>
                    ))}
                  </button>
                );
              })}
            </div>

            <FontPicker fonts={fonts} titleFont={selection.titleFont} bodyFont={selection.bodyFont} accentFont={selection.accentFont} scriptFont={selection.scriptFont} sample="본문은 이렇게 보여요. 써 보고 정리한 내용을 한 장에. 0123" save={save} />
            <Dropped items={visual.dropped} />
          </>
        )}
        {visual && tab === 'images' && (
          <>
            <p className="muted small">그림 생성 도구에 붙여 넣어 쓰세요. 프로필 사진은 아래 「프로필 사진」에서, 하이라이트 커버는 프롬프트마다 바로 올리면 적용돼요(30일 미리보기에 보여요).</p>
            {selection.artStyles.length > 1 && (
              <div className="style-switch">
                <span className="muted small">이 스타일로 보기</span>
                <div className="seg">
                  {selection.artStyles.map((id) => (
                    <button type="button" key={id} className={shownStyle === id ? 'on' : ''} onClick={() => setViewStyle(id)}>
                      {artStyle(id)?.ko ?? id}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* 결정 2026-10-14 · 다듬기: 프로필 사진의 사람은 본인이어야 해서 프롬프트는 사람 없는 대안만 만든다 */}
            {activeProfile?.presence?.startsWith('괜찮다') ? (
              <p className="note small">얼굴을 보여도 되는 계정이에요. 프로필 사진은 <strong>본인 사진</strong>을 쓰세요 — 아래 프로필 프롬프트는 본인 사진 대신 쓸 사람 없는 대안이에요.</p>
            ) : (
              <p className="muted small">프로필 사진 프롬프트에는 사람을 넣지 않아요. 사람이 나와야 한다면 본인 사진을 쓰세요.</p>
            )}
            <ul className="prompts">
              {visual.candidates.imagePrompts.map((p) => (
                <li key={p.filename}>
                  <div className="prompt-head">
                    <strong>{p.target === 'profile' ? '프로필 사진' : `하이라이트 커버 · ${p.label}`}</strong> <span className="muted small">{p.filename}</span>
                    <button type="button" className="small ghost" onClick={() => void navigator.clipboard.writeText(finalPrompt(p.prompt)).then(() => setNotice('프롬프트를 복사했어요.'))}>
                      복사
                    </button>
                  </div>
                  <details className="small">
                    <summary>프롬프트 보기</summary>
                    <pre>{finalPrompt(p.prompt)}</pre>
                  </details>
                  {p.target === 'highlight' && <HighlightUpload label={p.label} images={selection.highlightImages} save={save} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      )}
      </div>
      <aside className="work-side">
        <BrandPreview state={state} />
      </aside>
      </div>
      )}
      {tab === 'character' && <CharacterBuilder palette={selection.palette?.colors ?? null} hasProfile={!!activeProfile} brandStyle={selection.artStyles[0] ?? null} />}
      {tab === 'litly' && <LitlyPanel />}
    </>
  );
}
