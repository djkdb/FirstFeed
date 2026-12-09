// 카드뉴스 소재 찾기 API(2026-12-09) — 주제 리서치(웹 검색, AI 작업) · RSS 피드(주소 저장 · 글 받기) · 고른 조각을 소재 원문으로
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import type { AiService } from '../ai/adapter.ts';
import type { JobStore } from '../ai/jobs.ts';
import { FlowError } from '../identity/flow.ts';
import { piecesToSource, researchTopic } from './research.ts';
import { addFeed, listFeeds, loadItems, removeFeed } from './rss.ts';

const BRAND_ID = 1;
const bad = (error: string) => ({ error });

const Piece = z.object({
  text: z.string().trim().min(1).max(5000),
  quote: z.string().max(1000).nullable().optional(),
  title: z.string().trim().min(1).max(300),
  url: z.string().trim().min(1).max(500),
  date: z.string().max(20).nullable().optional(),
});

export function sourceRoutes(ai: AiService, jobs: JobStore, opts: { fetch?: typeof fetch } = {}) {
  const db = ai.db;
  const flow = async <T>(c: { json: (b: unknown, s?: 400) => Response }, f: () => Promise<T> | T) => {
    try {
      return c.json(await f());
    } catch (err) {
      if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
      throw err;
    }
  };
  return new Hono()
    .post(
      '/research',
      validator('json', (v, c) => {
        const b = z.object({ topic: z.string().trim().min(2).max(100) }).safeParse(v);
        return b.success ? b.data : c.json(bad('찾을 주제를 두 글자 이상 넣어 주세요.'), 400);
      }),
      (c) => c.json({ jobId: jobs.start('topic_research', (job) => researchTopic(ai, c.req.valid('json').topic, job)) }),
    )
    .get('/feeds', (c) => c.json({ feeds: listFeeds(db, BRAND_ID) }))
    .post(
      '/feeds',
      validator('json', (v, c) => {
        const b = z.object({ url: z.string().trim().min(1).max(500) }).safeParse(v);
        return b.success ? b.data : c.json(bad('피드 주소를 넣어 주세요.'), 400);
      }),
      (c) => flow(c, () => addFeed(db, BRAND_ID, c.req.valid('json').url, opts.fetch)),
    )
    .delete('/feeds/:id', (c) => c.json({ removed: removeFeed(db, BRAND_ID, Number(c.req.param('id'))) }))
    .post('/feeds/items', (c) => flow(c, () => loadItems(db, BRAND_ID, opts.fetch)))
    // 고른 조각 → 「카드로 만들 글」. 서버에서 한 모양으로 묶어 두면 화면 · 테스트 · 측정이 같은 원문을 쓴다
    .post(
      '/compose',
      validator('json', (v, c) => {
        const b = z.object({ heading: z.string().trim().min(1).max(120), pieces: z.array(Piece).min(1).max(20) }).safeParse(v);
        return b.success ? b.data : c.json(bad('카드로 만들 조각을 하나 이상 골라 주세요.'), 400);
      }),
      (c) => {
        const b = c.req.valid('json');
        return c.json({ text: piecesToSource(b.heading, b.pieces) });
      },
    );
}
