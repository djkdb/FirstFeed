// 업로드 폴더 만들기 (FR-PB-1 · 결정 2026-10-18). 수용 기준: 업로드 창에서 전체 선택하면 순서가 맞는다.
// <업로드 루트>/<날짜>_<표지 제목>/업로드/01_cover.png … + 캡션.txt · 그림-프롬프트.txt · 확인한-설명.txt
// - 인스타 업로드 순서는 공식 설명이 없어서(결정 2026-10-18) 이름 순·시간 순 어느 쪽으로 정렬해도 같은 순서가 되게:
//   이름은 앞자리 0 을 붙인 번호 + 밑줄(01_, 02_ …), 수정 시각도 카드 순서대로 1초씩
// - 캐러셀 최대 장수(확인됨, 설정 publish.maxCarousel)를 넘는 세트는 만들지 않는다
// - 올릴 그림만 업로드/ 에 — 전체 선택에 글 파일이 섞이지 않게
// - 이름은 두 자리 번호(이름순 = 카드 순서), 수정 시각도 카드 순서대로 1초씩(휴대폰 사진 앱은 날짜순)
// - 같은 이름 폴더가 있으면 덮어쓰지 않고 -2, -3 … · 서버는 업로드 루트 밖에 쓰지 않는다
// - 표시된 풀이 문장(카드·캡션)을 모두 확인하기 전엔 만들지 않는다
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { uncheckedGlosses } from '../cards/gloss-check.ts';
import { getSet, rendersDir } from '../cards/store.ts';
import { addExport, captionText, getCaption, getExport } from './store.ts';
import { accountCharacter } from '../brand/characterStore.ts';
import { cardBackgroundName, cardImageName, withCharacter } from '../cards/imageName.ts';

const BRAND_ID = 1; // 브랜드 여러 개(FR-AC-3)는 F 범위

export class ExportError extends Error {}

/** 설정의 업로드 루트(「~」 는 홈 폴더)를 절대 경로로 */
export function uploadRoot(db: Db): string {
  const raw = getSetting(db, 'publish.uploadRoot').trim();
  const p = raw === '~' || raw.startsWith('~/') ? path.join(os.homedir(), raw.slice(1)) : raw;
  if (!path.isAbsolute(p)) throw new ExportError(`업로드 폴더 위치 "${raw}" 가 절대 경로가 아닙니다. 「~/Downloads/FirstFeed」 처럼 적어 주세요.`);
  return path.normalize(p);
}

/** 폴더 이름에 쓸 수 있게: 강조·줄바꿈을 지우고, 운영체제가 못 쓰는 글자를 빼고, 공백은 하이픈 */
export function folderSlug(title: string): string {
  const s = title
    .replace(/\*\*/g, '')
    // 줄바꿈도 공백이라 먼저 하이픈으로 — 제어 문자를 먼저 지우면 「1.2」 와 「바뀐」 이 붙는다(테스트로 발견)
    .replace(/\s+/g, '-')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\p{Cc}/gu, '')
    .replace(/^[-.]+|[-.]+$/g, '');
  return [...s].slice(0, 40).join('') || '카드뉴스';
}

const localDate = () => new Date().toLocaleDateString('sv-SE');
/** 사용자가 여는 파일에 적는 시각은 현지 시각(저장은 ISO·UTC) — 처음엔 ISO 그대로 적어 9시간 어긋나 보였다(화면 확인에서 발견) */
const localStamp = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('sv-SE').slice(0, 16) : '');

/** 이름이 겹치면 -2, -3 … (덮어쓰지 않는다) */
function freeDir(root: string, name: string): string {
  let dir = path.join(root, name);
  for (let n = 2; fs.existsSync(dir); n++) dir = path.join(root, `${name}-${n}`);
  return dir;
}

export interface ExportResult {
  id: number;
  dir: string;
  files: string[];
}

export function exportSet(db: Db, dataDir: string, setId: number, now: Date = new Date()): ExportResult {
  const set = getSet(db, setId);
  if (!set) throw new ExportError('카드 세트를 찾지 못했습니다.');
  const caption = getCaption(db, setId);
  const unchecked = uncheckedGlosses(set).length + (caption?.glosses.filter((g) => !g.checkedAt).length ?? 0);
  const max = getSetting(db, 'publish.maxCarousel');
  if (set.cards.length > max) throw new ExportError(`이 세트는 ${set.cards.length}장이라 인스타 캐러셀 최대 ${max}장을 넘습니다. 본문 카드를 줄여 다시 만들어 주세요.`);
  if (unchecked > 0) throw new ExportError(`확인하지 않은 「소재에 없는 설명」이 ${unchecked}곳 있습니다. 모두 「확인했어요」를 누르거나 직접 고친 뒤 만들어 주세요.`);
  const root = uploadRoot(db);
  const cover = set.cards.find((c) => c.kind === 'cover');
  const title = cover && 'headline' in cover.content ? cover.content.headline : `세트-${setId}`;
  const dir = freeDir(root, `${localDate()}_${folderSlug(title)}`);
  // 업로드 루트 밖으로 나가는 이름이 없게(이름은 위에서 만들지만 한 번 더)
  if (path.relative(root, dir).startsWith('..')) throw new ExportError('업로드 폴더 위치 밖에는 만들 수 없습니다.');
  const up = path.join(dir, '업로드');
  fs.mkdirSync(up, { recursive: true });
  const files: string[] = [];
  const base = Math.floor(now.getTime() / 1000) - set.cards.length;
  for (const [i, c] of set.cards.entries()) {
    const name = `${String(i + 1).padStart(2, '0')}_${c.kind}.png`;
    const to = path.join(up, name);
    fs.copyFileSync(path.join(rendersDir(dataDir, setId), c.pngFile), to);
    // 수정 시각을 카드 순서대로 1초씩 — 날짜순으로 보이는 곳(휴대폰 사진 앱 등)에서도 순서가 맞게
    fs.utimesSync(to, base + i, base + i);
    files.push(`업로드/${name}`);
  }
  if (caption) {
    fs.writeFileSync(path.join(dir, '캡션.txt'), `${captionText(caption)}\n`);
    files.push('캡션.txt');
  }
  // 파일 이름은 카드 번호에 맞추고, 옛 세트의 본문 그림이 캐릭터 이름을 부르면 고정 설명을 앞에 붙인다(그림 도구가 생김새를 알게).
  // 계정 캐릭터는 표지 · 마무리 배경에만 — 그 두 장의 배경 프롬프트를 맨 앞에(사용자 결정 2026-12-09)
  const character = accountCharacter(db, BRAND_ID);
  const no = (idx: number) => String(idx + 1).padStart(2, '0');
  const closing = set.cards.find((c) => c.kind === 'closing');
  const backgrounds = character
    ? [`${no(0)}번 카드(표지) 배경 · ${cardBackgroundName(0, 'cover')}\n${character.cardCover}\n`, ...(closing ? [`${no(closing.idx)}번 카드(마무리) 배경 · ${cardBackgroundName(closing.idx, 'closing')}\n${character.cardClosing}\n`] : [])]
    : [];
  const prompts = [...backgrounds, ...set.cards.filter((c) => c.image).map((c) => `${no(c.idx)}번 카드 · ${cardImageName(c.idx, c.image!.filename)}\n${withCharacter(c.image!.prompt, character)}\n`)];
  if (prompts.length) {
    const head = character ? `캐릭터 ${character.name} 은 표지 · 마무리 배경에만 넣어요 — 고정 설명이 프롬프트 앞에 있어 같은 캐릭터로 나와요. 캐릭터 시트 그림이 있으면 참고 그림으로 같이 넣으세요.\n\n` : '';
    fs.writeFileSync(path.join(dir, '그림-프롬프트.txt'), `# 카드 그림 프롬프트 — 그림 생성 도구에 붙여 넣어 만드세요\n${head ? `\n${head}` : '\n'}${prompts.join('\n')}`);
    files.push('그림-프롬프트.txt');
  }
  const checked = [
    ...set.cards.flatMap((c) => (c.glosses ?? []).map((g) => `${String(c.idx + 1).padStart(2, '0')}번 카드 · 「${g.term}」 ${g.sentence} (확인 ${localStamp(g.checkedAt)})`)),
    ...(caption?.glosses ?? []).map((g) => `캡션 · 「${g.term}」 ${g.sentence} (확인 ${localStamp(g.checkedAt)})`),
  ];
  if (checked.length) {
    fs.writeFileSync(path.join(dir, '확인한-설명.txt'), `# 소재에 없는 설명 — 올리기 전에 사람이 확인한 문장\n\n${checked.join('\n')}\n`);
    files.push('확인한-설명.txt');
  }
  const id = addExport(db, setId, dir, files.length, setFingerprint(db, dataDir, setId));
  return { id, dir, files };
}

/**
 * 세트 지문 — 업로드 폴더에 들어가는 것(카드 원고 · 그린 PNG · 그림 프롬프트 · 캡션)이 바뀌면 달라진다.
 * PNG 는 바이트를 다시 읽지 않고 크기 · 수정 시각으로(다시 그리면 같은 이름 파일을 새로 쓴다)
 */
export function setFingerprint(db: Db, dataDir: string, setId: number): string | null {
  const set = getSet(db, setId);
  if (!set) return null;
  const h = createHash('sha1');
  for (const c of set.cards) {
    h.update(JSON.stringify([c.idx, c.content, c.image]));
    try {
      const st = fs.statSync(path.join(rendersDir(dataDir, setId), c.pngFile));
      h.update(`${st.size}:${st.mtimeMs}`);
    } catch {
      h.update('missing');
    }
  }
  const caption = getCaption(db, setId);
  h.update(caption ? captionText(caption) : '');
  return h.digest('hex').slice(0, 16);
}

/** 「폴더 열기」 — 이 앱이 만든(exports 에 적힌) 폴더만. 셸을 거치지 않고 인자로 넘긴다 */
export function openExport(db: Db, id: number): void {
  const e = getExport(db, id);
  if (!e) throw new ExportError('만든 폴더 기록을 찾지 못했습니다.');
  if (!fs.existsSync(e.path)) throw new ExportError(`폴더가 없습니다(옮기거나 지웠을 수 있어요): ${e.path}`);
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  spawn(cmd, [e.path], { detached: true, stdio: 'ignore' }).unref();
}
