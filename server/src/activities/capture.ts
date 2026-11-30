// 공지 캡처 → 글 옮기기(FR-OP-2 · 결정 2026-11-30). AI 가 옮긴 글은 원문과 코드로 대조할 수 없다(원문이 그림이라) —
// 그래서 읽은 글을 「확인 전」 공지로 두고, 사용자가 캡처 옆에서 고치거나 「맞아요」를 눌러야 그 글로 할 일을 뽑는다.
// 읽기가 실패하면 공지를 만들지 않고 올린 그림도 지운다(반쯤 된 상태를 남기지 않게)
import fs from 'node:fs';
import { z } from 'zod';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { assetPath } from '../brand/assets.ts';
import { getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import type { Issue } from '../rules/types.ts';
import { addNotice } from './store.ts';

export const ReadSchema = z.object({ text: z.string() });

export type ReadResult = { status: 'read'; noticeId: number; empty: boolean } | { status: 'failed'; errors: string[] };

export async function readCapture(ai: AiService, brandId: number, activityId: number, dataDir: string, imageFile: string, job?: JobContext): Promise<ReadResult> {
  const db = ai.db;
  const file = assetPath(dataDir, imageFile);
  if (!file) throw new FlowError('올린 캡처를 찾지 못했어요.', '캡처를 다시 올려 주세요.');
  const max = getSetting(db, 'activities.noticeMaxChars');
  const prompt = loadPrompt(db, 'notice_read', { max_chars: String(max) });
  const tooLong = (d: z.infer<typeof ReadSchema>): Issue[] =>
    [...d.text].length > max ? [{ level: 'error', code: 'text_too_long', where: 'text', message: `옮긴 글이 ${max}자를 넘습니다. 공지 본문만 옮기세요.`, from: 'rule' }] : [];
  try {
    const r = await generateChecked(ai, { task: 'notice_read', prompt: prompt.text, promptRef: prompt.ref, schema: ReadSchema, images: [file], rules: [tooLong], selfReview: false, signal: job?.signal }, job);
    if (!r.ok) {
      fs.rmSync(file, { force: true });
      return { status: 'failed', errors: r.errors.map((e) => e.message) };
    }
    const text = r.data.text.trim();
    // 작성일은 그림에서 짐작하지 않는다 — 사용자가 확인할 때 넣는다(상대 날짜를 푸는 기준이라 틀리면 마감이 틀린다)
    const noticeId = addNotice(db, brandId, activityId, { body: text, writtenOn: null, source: 'capture', imageFile, confirmed: false });
    return { status: 'read', noticeId, empty: text.length === 0 };
  } catch (e) {
    fs.rmSync(file, { force: true });
    throw e;
  }
}
