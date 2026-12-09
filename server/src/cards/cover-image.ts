// 그림 바탕 표지(시안 F)에 그림 올리기 → 표지만 다시 그리기 (결정 2026-10-18 · 그림 바탕 표지).
// 올리기는 브랜딩 그림과 같은 함수(매직 바이트로 형식 확인 · 서버가 이름 · data 폴더). 사용자가 올린 그림이라 사람 규칙은 걸지 않는다(프롬프트에만).
// 글자 뒤 명암비가 가장 진한 띠로도 모자라거나 넘치면 저장하지 않고 이유를 돌려준다(올린 파일도 지운다)
import fs from 'node:fs';
import { getSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { assetPath, MIME, saveAsset, type ImageType } from '../brand/assets.ts';
import { draftById } from '../templates/index.ts';
import { getTemplateVersion } from '../templates/store.ts';
import { getSet, setClosingImage, setCoverImage } from './store.ts';
import { redrawClosing, redrawCover } from './recolor.ts';

export class CoverImageError extends Error {}

/** which: 표지 또는 마무리(CTA) — 카드뉴스의 캐릭터 배경은 이 두 장에만(사용자 결정 2026-12-09). 마무리도 같은 길(형식 확인 · 명암비 · 실패하면 지움) */
export async function applyCoverImage(db: Db, dataDir: string, setId: number, bytes: Uint8Array, which: 'cover' | 'closing' = 'cover'): Promise<{ ok: true; shade: number | null } | { ok: false; problems: string[] }> {
  const set = getSet(db, setId);
  if (!set) throw new CoverImageError('카드 세트를 찾지 못했습니다.');
  const tv = getTemplateVersion(db, set.templateVersionId);
  const draft = tv ? draftById(tv.draftId) : undefined;
  if (!tv || !draft) throw new CoverImageError('이 세트를 그린 템플릿 판을 찾지 못했습니다.');
  // 표지 그림은 그림 표지 시안(F · R), 마무리 그림은 F 만 — R 의 마무리는 운영 계정 틀대로 어두운 단색
  if (which === 'cover' ? !draft.photoCover : draft.id !== 'F')
    throw new CoverImageError(`이 세트는 시안 ${draft.id} 로 그렸습니다. 그림 바탕 ${which === 'cover' ? '표지는 그림 표지 시안(F · R)' : '마무리는 시안 F'}로 고정한 뒤 만든 세트에만 올릴 수 있어요.`);
  const name = saveAsset(dataDir, bytes, getSetting(db, 'brand.maxUploadBytes'), which);
  const file = assetPath(dataDir, name)!;
  const type = name.split('.').pop() as ImageType;
  const dataUrl = `data:${MIME[type]};base64,${fs.readFileSync(file).toString('base64')}`;
  // 표지 색 규칙의 자리(축 번호 · 게시 순번)는 표지 색 다시 맞추기와 같은 길(recolor.ts)
  const r = which === 'cover' ? await redrawCover(db, dataDir, setId, dataUrl) : await redrawClosing(db, dataDir, setId, dataUrl);
  if (!r.ok || !r.png) {
    fs.rmSync(file, { force: true });
    return { ok: false, problems: [...r.shorten.map((x) => x.message), ...r.problems.map((x) => x.message)].slice(0, 3) };
  }
  if (which === 'cover') setCoverImage(db, setId, name);
  else setClosingImage(db, setId, name);
  return { ok: true, shade: r.shade };
}
