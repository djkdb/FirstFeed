// 계획 칸을 실제 표지로 그린다 (FR-BR-6 확장 · devlog 2026-10-22-02). 카드 표지와 같은 렌더링 경로(renderFrame) ·
// 같은 넘침 규칙이고 AI 는 부르지 않는다. 넘치면 그 칸은 PNG 를 만들지 않고 이유를 돌려준다(화면은 자리표시로 남긴다).
// 결과는 [제목 · 축 이름 · 고정 템플릿 판] 이 같으면 다시 쓴다 — 칸 하나를 고치면 그 칸만 다시 그려진다.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { activeProfile } from '../identity/store.ts';
import { draftById } from '../templates/index.ts';
import { resolveLook } from '../templates/look.ts';
import { coverLook, renderFrame, renderPhotoFrame } from '../templates/render-frame.ts';
import { assetPath, MIME, type ImageType } from '../brand/assets.ts';
import { fixedTemplate } from '../templates/store.ts';
import { latestPlan } from './plan.ts';
import { pillarIndexOf, surfaceColor } from '../templates/variant.ts';
import { postOrderOf } from './post-order.ts';

export type PlanCover = { ok: true; file: string; cached: boolean } | { ok: false; reason: string; cached: boolean };

export const previewDir = (dataDir: string) => path.join(dataDir, 'previews');
/** 화면이 파일을 달라고 할 때 이 모양만 내준다 */
export const PLAN_FILE = /^plan-[0-9a-f]{16}\.png$/;

// 브라우저 한 개를 돌려 쓰므로 한 번에 하나씩 그린다(화면이 9칸을 한꺼번에 물어도)
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
};

export async function planCover(db: DatabaseSync, dataDir: string, brandId: number, idx: number): Promise<PlanCover> {
  const plan = latestPlan(db, brandId);
  const slot = plan?.slots[idx];
  if (!slot) return { ok: false, reason: `${idx + 1}번 계획 칸이 없어요.`, cached: false };
  const fixed = fixedTemplate(db, brandId);
  const draft = fixed ? draftById(fixed.draftId) : undefined;
  if (!fixed || !draft) return { ok: false, reason: '고정한 템플릿이 없어 표지로 그릴 수 없어요.', cached: false };
  const pillars = activeProfile(db, brandId)?.pillars ?? [];
  const chip = pillars.find((p) => p.id === slot.pillarId)?.name ?? null;
  // 표지 색 규칙(render.coverColorRule): 실제 카드 표지와 같은 자리(축 번호 · 게시 순번) · 같은 함수.
  // 그릴 표지 바탕색을 열쇠에 넣는다 — 규칙을 바꾸거나 앞에 세트가 생겨 순번 홀짝이 바뀌면 다시 그린다
  const place = { pillarIndex: pillarIndexOf(pillars, slot.pillarId), postIndex: postOrderOf(db, brandId).ofSlot(idx) };
  const content = { kind: 'cover' as const, headline: slot.title, sub: null, chip };
  const look = resolveLook(fixed.look, dataDir);
  const tone = surfaceColor(draft.id, coverLook(db, draft, look, content, place));
  // 칸에 올린 그림: 시안 F(그림 바탕 표지)일 때만 바탕으로 깐다 — 카드 세트의 그림 바탕 표지와 같은 함수(글자 뒤 명암비를 재서 띠 진하기를 고른다)
  const imageFile = slot.image && draft.id === 'F' ? assetPath(dataDir, slot.image) : null;
  const image = imageFile && fs.existsSync(imageFile) ? imageFile : null;
  const key = crypto.createHash('sha256').update(JSON.stringify([slot.title, chip, fixed.id, tone, image ? slot.image : null])).digest('hex').slice(0, 16);
  const dir = previewDir(dataDir);
  const png = path.join(dir, `plan-${key}.png`);
  const failed = path.join(dir, `plan-${key}.json`);
  if (fs.existsSync(png)) return { ok: true, file: path.basename(png), cached: true };
  if (fs.existsSync(failed)) return { ok: false, reason: (JSON.parse(fs.readFileSync(failed, 'utf8')) as { reason: string }).reason, cached: true };

  return serial(async () => {
    const dataUrl = image ? `data:${MIME[image.split('.').pop() as ImageType]};base64,${fs.readFileSync(image).toString('base64')}` : null;
    const fr = dataUrl ? await renderPhotoFrame(db, draft, look, content, dataUrl, place) : await renderFrame(db, draft, look, content, place);
    fs.mkdirSync(dir, { recursive: true });
    if (fr.ok && fr.png) {
      fs.writeFileSync(png, fr.png);
      return { ok: true as const, file: path.basename(png), cached: false };
    }
    const reason = fr.shorten[0]?.message ?? fr.problems[0]?.message ?? '표지 틀에 들어가지 않아요.';
    fs.writeFileSync(failed, JSON.stringify({ reason }));
    return { ok: false as const, reason, cached: false };
  });
}
