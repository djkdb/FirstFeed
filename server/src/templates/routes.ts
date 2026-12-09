// 템플릿 API (FR-TP-1·3). 시안 3개를 지금 브랜드(키트 선택)로 그려 보여 주고, 하나를 고정한다
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import { env, getSetting, setSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { staleCovers } from '../cards/recolor.ts';
import { RenderError } from '../render/browser.ts';
import { measureBudget } from './budget.ts';
import { DRAFTS, draftById } from './index.ts';
import { lookFromSelection, resolveLook } from './look.ts';
import { renderFrame, renderPhotoFrame } from './render-frame.ts';
import { SAMPLE_CONTENT } from './sample.ts';
import { fixedTemplate, fixTemplate, getTemplateVersion, listTemplateVersions } from './store.ts';
import { DRAFT_IDS, type BrandLook, type Draft } from './types.ts';

const BRAND_ID = 1;
const DraftBody = z.object({ draftId: z.enum(DRAFT_IDS) });

/** 미리 보기용 예시 사진: 브랜드 팔레트 색 도형만 그린 SVG(글자 · 사람 없음) */
function samplePhoto(look: BrandLook): string {
  const p = look.palette;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="${p.secondary}"/><circle cx="880" cy="300" r="230" fill="${p.accent}"/><rect x="140" y="420" width="560" height="360" rx="40" fill="${p.primary}"/><circle cx="330" cy="250" r="90" fill="${p.background}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/**
 * 시안 미리 보기 캐시 — 템플릿 탭을 열 때마다 시안 10개를 Playwright 로 다시 그려 9~10초씩 「그리는 중」이었다
 * (외부 평가 2026-12-09: 「시안이 모두 그리는 중으로 보여 미완성처럼 보인다」). 같은 시안 · 같은 브랜드 모양 · 같은 표지 색 규칙이면
 * 그림이 같으니 서버가 기억한다. 열쇠에 모양 전체가 들어가 브랜드를 바꾸면 새로 그린다. 서버를 다시 켜면 비운다
 */
const previewCache = new Map<string, Awaited<ReturnType<typeof drawPreviewFrames>>>();
const PREVIEW_CACHE_MAX = 40;
async function previewFrames(db: Db, draft: Draft, look: BrandLook, dataDir: string) {
  const key = `${draft.id}|${getSetting(db, 'render.coverColorRule')}|${JSON.stringify(look)}`;
  const hit = previewCache.get(key);
  if (hit) return hit;
  const frames = await drawPreviewFrames(db, draft, look, dataDir);
  // 실패한 칸이 있으면 기억하지 않는다(브라우저가 잠깐 없었던 것일 수 있다)
  if (frames.every((f) => f.ok)) {
    if (previewCache.size >= PREVIEW_CACHE_MAX) previewCache.delete(previewCache.keys().next().value!);
    previewCache.set(key, frames);
  }
  return frames;
}

async function drawPreviewFrames(db: Db, draft: Draft, look: BrandLook, dataDir: string) {
  const resolved = resolveLook(look, dataDir);
  const frames = [];
  for (const c of SAMPLE_CONTENT) {
    const r = await renderFrame(db, draft, resolved, c);
    frames.push({
      kind: c.kind,
      ok: r.ok,
      png: r.png ? `data:image/png;base64,${r.png.toString('base64')}` : null,
      problems: r.problems.map((p) => p.message),
      shorten: r.shorten.map((s) => s.message),
      scale: r.scale,
      browser: `${r.browser.kind} ${r.browser.version}`,
      reference: r.browser.reference,
      photo: false,
    });
  }
  // 사진 칸 시안: 본문에 예시 그림(팔레트 색 도형 — 사람이 올린 그림 자리)을 넣은 모양도 하나
  const body = SAMPLE_CONTENT.find((c) => c.kind === 'body');
  if (draft.bodyPhoto && body) {
    const r = await renderPhotoFrame(db, draft, resolved, body, samplePhoto(resolved));
    frames.push({ kind: body.kind, ok: r.ok, png: r.png ? `data:image/png;base64,${r.png.toString('base64')}` : null, problems: r.problems.map((p) => p.message), shorten: r.shorten.map((s) => s.message), scale: r.scale, browser: `${r.browser.kind} ${r.browser.version}`, reference: r.browser.reference, photo: true });
  }
  return frames;
}

const renderFail = (err: unknown) => (err instanceof RenderError ? { error: `${err.message} ${err.hint}` } : null);

export function templateRoutes(db: Db, dataDir = env.dataDir) {
  // stale = 지금 규칙의 색과 다른 표지 수 — 0 이면 「다시 맞추기」를 보이지 않는다(카드가 없는 처음 사용자에게 「표지 0개를 다시 그렸어요」가 나왔다, 시뮬레이션 2026-11-30)
  const options = () => ({ coverColorRule: getSetting(db, 'render.coverColorRule'), arrangeByPillar: getSetting(db, 'preview.arrangeByPillar'), stale: staleCovers(db, dataDir, BRAND_ID).length });
  return new Hono()
    // 표지 바탕색 규칙(2026-11-04: 바둑판 기본 · 한 톤 · 축 색 변형) · 계획 칸 순서 맞추기 켜고 끄기 — 고정 판은 그대로(templates/variant.ts)
    .get('/options', (c) => c.json(options()))
    .put(
      '/options',
      validator('json', (v, c) => {
        const b = z.object({ coverColorRule: z.enum(['checker', 'single', 'pillar']).optional(), arrangeByPillar: z.boolean().optional() }).safeParse(v);
        return b.success ? b.data : c.json({ error: '표지 색 규칙을 다시 골라 주세요.' }, 400);
      }),
      (c) => {
        const b = c.req.valid('json');
        if (b.coverColorRule) setSetting(db, 'render.coverColorRule', b.coverColorRule);
        if (b.arrangeByPillar !== undefined) setSetting(db, 'preview.arrangeByPillar', b.arrangeByPillar);
        return c.json(options());
      },
    )
    .get('/', (c) => {
      const { missing } = lookFromSelection(db, BRAND_ID);
      const fixed = fixedTemplate(db, BRAND_ID);
      return c.json({
        drafts: DRAFTS.map((d) => ({ id: d.id, name: d.name, description: d.description, bodyPhoto: d.bodyPhoto === true })),
        missing,
        fixed: fixed ? { id: fixed.id, version: fixed.version, draftId: fixed.draftId, budget: fixed.budget, browser: fixed.browser, createdAt: fixed.createdAt } : null,
        versions: listTemplateVersions(db, BRAND_ID).map((v) => ({ id: v.id, version: v.version, draftId: v.draftId, createdAt: v.createdAt, palette: v.look.palette.name ?? null })),
      });
    })
    // 시안 하나를 지금 브랜드로 그린다 (네 틀, 예시 원고)
    .post(
      '/preview',
      validator('json', (v, c) => {
        const b = DraftBody.safeParse(v);
        return b.success ? b.data : c.json({ error: '시안을 다시 골라 주세요.' }, 400);
      }),
      async (c) => {
        const { look, missing } = lookFromSelection(db, BRAND_ID);
        if (!look) return c.json({ error: `브랜드 탭에서 ${missing.join('·')}을(를) 먼저 고르세요.` }, 400);
        try {
          return c.json({ frames: await previewFrames(db, draftById(c.req.valid('json').draftId)!, look, dataDir) });
        } catch (err) {
          const f = renderFail(err);
          if (f) return c.json(f, 500);
          throw err;
        }
      },
    )
    // 고정: 지금 브랜드 모양 + 칸별 글자 수를 잰 새 판, 바로 고정
    .post(
      '/fix',
      validator('json', (v, c) => {
        const b = DraftBody.safeParse(v);
        return b.success ? b.data : c.json({ error: '시안을 다시 골라 주세요.' }, 400);
      }),
      async (c) => {
        const { look, missing, selectionId } = lookFromSelection(db, BRAND_ID);
        if (!look) return c.json({ error: `브랜드 탭에서 ${missing.join('·')}을(를) 먼저 고르세요.` }, 400);
        const draft = draftById(c.req.valid('json').draftId)!;
        try {
          const { budget, browser } = await measureBudget(db, draft, resolveLook(look, dataDir));
          const id = fixTemplate(db, BRAND_ID, draft.id, look, budget, `${browser.kind} ${browser.version}`, selectionId);
          return c.json({ id, version: getTemplateVersion(db, id)!.version, budget });
        } catch (err) {
          const f = renderFail(err);
          if (f) return c.json(f, 500);
          throw err;
        }
      },
    )
    // 고정한(또는 옛) 판으로 다시 그리기 — 판에 남은 모양 그대로(키트를 바꿨어도)
    .post('/versions/:id/preview', async (c) => {
      const v = getTemplateVersion(db, Number(c.req.param('id')));
      if (!v) return c.json({ error: '템플릿 판을 찾지 못했습니다.' }, 404);
      try {
        return c.json({ frames: await previewFrames(db, draftById(v.draftId)!, v.look, dataDir) });
      } catch (err) {
        const f = renderFail(err);
        if (f) return c.json(f, 500);
        throw err;
      }
    });
}
