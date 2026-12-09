// 카드뉴스 API (FR-MK-1). AI 단계(표지 후보·본문)는 작업 ID 를 먼저 돌려주고 화면이 상태를 묻는다(취소 가능).
// 고른 표지·직접 줄일 초안은 화면이 보낸 내용이 아니라 서버가 기억한 작업 결과에서 꺼낸다
import fs from 'node:fs';
import { accountCharacter } from '../brand/characterStore.ts';
import path from 'node:path';
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import type { AiService } from '../ai/adapter.ts';
import type { JobStore } from '../ai/jobs.ts';
import { env, getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { activeProfile } from '../identity/store.ts';
import { draftById } from '../templates/index.ts';
import { fixedTemplate, getTemplateVersion } from '../templates/store.ts';
import { finishWithEdits, generateBody, type BodyResult } from './body.ts';
import { generateCovers, type CoversResult } from './covers.ts';
import { checkGloss, editGloss, GlossError } from './gloss-check.ts';
import { applyCoverImage, CoverImageError } from './cover-image.ts';
import { applyBodyPhoto, CardPhotoError } from './card-photo.ts';
import { applyCta, CtaError } from './cta.ts';
import { AssetError } from '../brand/assets.ts';
import { addSource, getSet, getSource, listSets, rendersDir, setJobIds } from './store.ts';
import { rewriteHistory } from '../ai/history.ts';
import { applyChat, CHAT_PNG, ChatError, discardChat, listChat, proposeChat, revertChat } from './chat.ts';

const BRAND_ID = 1;
const bad = (error: string) => ({ error });

export function cardRoutes(ai: AiService, jobs: JobStore, dataDir = env.dataDir) {
  const db = ai.db;
  const range = () => [getSetting(db, 'cards.bodyMin'), getSetting(db, 'cards.bodyMax')] as const;
  return new Hono()
    .get('/', (c) => {
      const fixed = fixedTemplate(db, BRAND_ID);
      return c.json({
        ready: { profile: activeProfile(db, BRAND_ID) !== null, template: fixed ? { draftId: fixed.draftId, version: fixed.version } : null },
        range: range(),
        sets: listSets(db, BRAND_ID),
      });
    })
    .post(
      '/sources',
      validator('json', (v, c) => {
        const b = z.object({ body: z.string().trim().min(20).max(20_000), title: z.string().trim().max(100).nullable().optional(), memo: z.string().trim().max(2000).nullable().optional() }).safeParse(v);
        return b.success ? b.data : c.json(bad('소재는 20자 이상 2만 자 이하로 붙여 넣으세요.'), 400);
      }),
      (c) => {
        const { body, title, memo } = c.req.valid('json');
        return c.json({ sourceId: addSource(db, BRAND_ID, body, title || null, memo || null) });
      },
    )
    .post(
      '/covers',
      validator('json', (v, c) => {
        const [min, max] = range();
        const b = z.object({ sourceId: z.number().int(), requested: z.number().int().min(min).max(max).nullable() }).safeParse(v);
        return b.success ? b.data : c.json(bad(`본문 카드 수는 비워 두거나 ${min}~${max} 사이로 정하세요.`), 400);
      }),
      (c) => {
        const { sourceId, requested } = c.req.valid('json');
        if (!getSource(db, sourceId)) return c.json(bad('소재를 찾지 못했습니다. 다시 붙여 넣으세요.'), 404);
        return c.json({ jobId: jobs.start('cover_titles', (job) => generateCovers(ai, BRAND_ID, sourceId, requested, job, dataDir)) });
      },
    )
    .post(
      '/body',
      validator('json', (v, c) => {
        const b = z.object({ coverJobId: z.string(), index: z.number().int().min(0) }).safeParse(v);
        return b.success ? b.data : c.json(bad('표지를 다시 골라 주세요.'), 400);
      }),
      (c) => {
        const { coverJobId, index } = c.req.valid('json');
        const job = jobs.get(coverJobId);
        const result = job?.phase === 'done' ? (job.result as CoversResult) : null;
        const chosen = result?.candidates.find((x) => x.index === index);
        if (!result || !chosen) return c.json(bad('표지 후보를 찾지 못했습니다. 서버가 다시 시작됐다면 표지 후보를 다시 만드세요.'), 404);
        const input = {
          sourceId: result.sourceId,
          cover: { headline: chosen.headline, sub: chosen.sub, pillarId: chosen.pillarId, chip: chosen.chip },
          requested: result.requested,
          coverJobId,
        };
        return c.json({ jobId: jobs.start('card_body', (j) => generateBody(ai, BRAND_ID, input, j, dataDir)) });
      },
    )
    // 넘친 칸을 사용자가 직접 줄여 저장 — 초안은 서버가 기억한 본문 작업 결과에서
    .post(
      '/finish',
      validator('json', (v, c) => {
        const Edit = z.object({ where: z.string(), title: z.string().trim().min(1).max(60).optional(), text: z.string().trim().min(1).max(600).optional(), headline: z.string().trim().min(1).max(80).optional(), sub: z.string().trim().max(80).nullable().optional() });
        const b = z.object({ bodyJobId: z.string(), edits: z.array(Edit).min(1).max(20) }).safeParse(v);
        return b.success ? b.data : c.json(bad('고친 글의 형식이 맞지 않습니다. 빈 칸이 없는지 확인하세요.'), 400);
      }),
      async (c) => {
        const { bodyJobId, edits } = c.req.valid('json');
        const job = jobs.get(bodyJobId);
        const result = job?.phase === 'done' ? (job.result as BodyResult) : null;
        if (!result || result.status !== 'needs_edit') return c.json(bad('줄일 초안을 찾지 못했습니다. 서버가 다시 시작됐다면 본문을 다시 만드세요.'), 404);
        try {
          return c.json(await finishWithEdits(ai, BRAND_ID, result.input, result.draft, edits, bodyJobId, dataDir));
        } catch (err) {
          if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
          throw err;
        }
      },
    )
    .get('/sets/:id', (c) => {
      const set = getSet(db, Number(c.req.param('id')));
      if (!set) return c.json(bad('카드 세트를 찾지 못했습니다.'), 404);
      return c.json({ set, source: getSource(db, set.sourceId), draftId: getTemplateVersion(db, set.templateVersionId)?.draftId ?? null, bodyPhoto: draftById(getTemplateVersion(db, set.templateVersionId)?.draftId ?? '')?.bodyPhoto === true, photoCover: draftById(getTemplateVersion(db, set.templateVersionId)?.draftId ?? '')?.photoCover === true, character: accountCharacter(db, BRAND_ID) });
    })
    // 재작성 기록(결정 2026-10-21 · C): 이 세트를 만든 표지 · 본문 작업에서 걸린 규칙과 바뀐 칸 전/후
    .get('/sets/:id/rewrites', (c) => {
      const ids = setJobIds(db, Number(c.req.param('id')));
      if (!ids) return c.json(bad('카드 세트를 찾지 못했습니다.'), 404);
      return c.json({ cover: ids.cover ? rewriteHistory(db, ids.cover) : [], body: ids.body ? rewriteHistory(db, ids.body) : [] });
    })
    .get('/sets/:id/png/:file', (c) => {
      const file = c.req.param('file');
      if (!/^\d{2}-(cover|body|closing)\.png$/.test(file)) return c.json(bad('파일 이름이 맞지 않습니다.'), 400);
      const p = path.join(rendersDir(dataDir, Number(c.req.param('id'))), file);
      if (!fs.existsSync(p)) return c.json(bad('그림을 찾지 못했습니다.'), 404);
      return c.body(fs.readFileSync(p), 200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
    })
    // 채팅으로 고치기(FR-MK-3): 지시 → AI 제안(작업 ID) → 전/후 보고 적용 · 버리기 · 되돌리기
    .get('/sets/:id/chat', (c) => c.json({ items: listChat(db, Number(c.req.param('id'))) }))
    .post(
      '/sets/:id/chat',
      validator('json', (v, c) => {
        const b = z.object({ message: z.string().trim().min(2).max(500), targets: z.array(z.number().int().min(0).max(20)).max(20).nullable().optional() }).safeParse(v);
        return b.success ? b.data : c.json(bad('고칠 내용을 2자 이상 500자 이하로 써 주세요.'), 400);
      }),
      (c) => {
        const setId = Number(c.req.param('id'));
        if (!getSet(db, setId)) return c.json(bad('카드 세트를 찾지 못했습니다.'), 404);
        const { message, targets } = c.req.valid('json');
        return c.json({ jobId: jobs.start('card_chat', (j) => proposeChat(ai, BRAND_ID, setId, message, targets?.length ? targets : null, j, dataDir)) });
      },
    )
    .post('/sets/:id/chat/:cid/:action', (c) => {
      const setId = Number(c.req.param('id'));
      const cid = Number(c.req.param('cid'));
      try {
        const a = c.req.param('action');
        if (a === 'apply') applyChat(db, dataDir, setId, cid);
        else if (a === 'discard') discardChat(db, setId, cid);
        else if (a === 'revert') revertChat(db, dataDir, setId, cid);
        else return c.json(bad('알 수 없는 동작입니다.'), 400);
        return c.json({ ok: true });
      } catch (err) {
        if (err instanceof ChatError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    .get('/sets/:id/chat-png/:file', (c) => {
      const file = c.req.param('file');
      if (!CHAT_PNG.test(file)) return c.json(bad('파일 이름이 맞지 않습니다.'), 400);
      const p = path.join(rendersDir(dataDir, Number(c.req.param('id'))), file);
      if (!fs.existsSync(p)) return c.json(bad('그림을 찾지 못했습니다.'), 404);
      return c.body(fs.readFileSync(p), 200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
    })
    // 그림 바탕 표지(시안 F)에 그림 올리기 — 본문은 파일 바이트 그대로. 받으면 표지만 다시 그린다
    .post('/sets/:id/cover-image', async (c) => {
      try {
        return c.json(await applyCoverImage(db, dataDir, Number(c.req.param('id')), new Uint8Array(await c.req.arrayBuffer())));
      } catch (err) {
        if (err instanceof AssetError) return c.json(bad(`${err.message} ${err.hint}`), 400);
        if (err instanceof CoverImageError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    // 마무리(CTA) 카드 그림 바탕(시안 F) — 표지 그림과 같은 길. 받으면 마무리만 다시 그린다(2026-12-09)
    .post('/sets/:id/closing-image', async (c) => {
      try {
        return c.json(await applyCoverImage(db, dataDir, Number(c.req.param('id')), new Uint8Array(await c.req.arrayBuffer()), 'closing'));
      } catch (err) {
        if (err instanceof AssetError) return c.json(bad(`${err.message} ${err.hint}`), 400);
        if (err instanceof CoverImageError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    // 댓글 키워드 마무리(결정 2026-12-10) — 사용자가 적은 키워드 · 보낼 것으로 코드가 마무리 문장을 만들어 마무리만 다시 그린다. DELETE = 원래 마무리로
    .post(
      '/sets/:id/cta',
      validator('json', (v, c) => {
        const b = z.object({ keyword: z.string().max(40), offer: z.string().max(80) }).safeParse(v);
        return b.success ? b.data : c.json(bad('키워드와 보낼 것을 적어 주세요.'), 400);
      }),
      async (c) => {
        try {
          return c.json(await applyCta(db, dataDir, Number(c.req.param('id')), c.req.valid('json')));
        } catch (err) {
          if (err instanceof CtaError) return c.json(bad(err.message), 400);
          throw err;
        }
      },
    )
    .delete('/sets/:id/cta', async (c) => {
      try {
        return c.json(await applyCta(db, dataDir, Number(c.req.param('id')), null));
      } catch (err) {
        if (err instanceof CtaError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    // 본문 카드 사진 칸(사진 칸 시안 G · I · J) — 본문은 파일 바이트 그대로, 빼기는 DELETE. 받으면 그 카드만 다시 그린다
    .post('/sets/:id/cards/:idx/photo', async (c) => {
      try {
        return c.json(await applyBodyPhoto(db, dataDir, Number(c.req.param('id')), Number(c.req.param('idx')), new Uint8Array(await c.req.arrayBuffer())));
      } catch (err) {
        if (err instanceof AssetError) return c.json(bad(`${err.message} ${err.hint}`), 400);
        if (err instanceof CardPhotoError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    .delete('/sets/:id/cards/:idx/photo', async (c) => {
      try {
        return c.json(await applyBodyPhoto(db, dataDir, Number(c.req.param('id')), Number(c.req.param('idx')), null));
      } catch (err) {
        if (err instanceof CardPhotoError) return c.json(bad(err.message), 400);
        throw err;
      }
    })
    // 표시된 풀이 문장 확인 (결정 2026-10-18): 모두 확인하거나 고치기 전엔 업로드 폴더를 만들 수 없다. 체크는 저장돼 다시 열어도 유지
    .post(
      '/sets/:id/glosses/check',
      validator('json', (v, c) => {
        const b = z.object({ idx: z.number().int().min(0), sentence: z.string().min(1).max(200), checked: z.boolean() }).safeParse(v);
        return b.success ? b.data : c.json(bad('확인할 풀이를 다시 골라 주세요.'), 400);
      }),
      (c) => {
        const { idx, sentence, checked } = c.req.valid('json');
        try {
          return c.json({ glosses: checkGloss(db, Number(c.req.param('id')), idx, sentence, checked) });
        } catch (err) {
          if (err instanceof GlossError) return c.json(bad(err.message), 404);
          throw err;
        }
      },
    )
    // 풀이 문장을 직접 고치기 — 사용자 글이라 근거 규칙은 걸지 않고 같은 틀로 다시 그려 넘침만 본다
    .post(
      '/sets/:id/glosses/edit',
      validator('json', (v, c) => {
        const b = z.object({ idx: z.number().int().min(0), sentence: z.string().min(1).max(200), replacement: z.string().max(300) }).safeParse(v);
        return b.success ? b.data : c.json(bad('고친 문장을 300자 안으로 써 주세요.'), 400);
      }),
      async (c) => {
        const { idx, sentence, replacement } = c.req.valid('json');
        try {
          return c.json(await editGloss(db, dataDir, Number(c.req.param('id')), idx, sentence, replacement));
        } catch (err) {
          if (err instanceof GlossError) return c.json(bad(err.message), 404);
          throw err;
        }
      },
    );
}
