// 기본 목소리 모델 받기 — 사용자가 설정 화면에서 라이선스 조건을 보고 동의한 뒤 단추를 눌렀을 때만(사용자 결정 2026-12-01).
// 「앱은 큰 파일을 저절로 내려받지 않는다」(브라우저 · ffmpeg)의 예외는 이 단추 하나. 파일마다 크기 · sha256 을 맞춰 보고, 다르면 버리고 멈춘다.
// 받는 중에는 .part 로 쓰고 다 맞을 때만 제자리로 옮긴다 — 반쯤 받은 모델을 「설치됨」으로 보지 않게(반쯤 만든 결과는 저장하지 않는다)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SUPERTONIC, supertonicUrl } from './manifest.ts';

export const supertonicDir = (dataDir: string) => path.join(dataDir, 'voice', `supertonic-3-${SUPERTONIC.revision.slice(0, 8)}`);

export class InstallError extends Error {
  readonly hint: string;
  constructor(message: string, hint: string) {
    super(message);
    this.hint = hint;
  }
}

/** 모든 파일이 제자리에 맞는 크기로 있으면 설치됨(sha256 은 받을 때 확인했다 — 매번 400MB 를 다시 읽지 않는다) */
export function supertonicInstalled(dataDir: string): boolean {
  const dir = supertonicDir(dataDir);
  return SUPERTONIC.files.every((f) => {
    try {
      return fs.statSync(path.join(dir, f.path)).size === f.size;
    } catch {
      return false;
    }
  });
}

export interface InstallProgress {
  doneBytes: number;
  totalBytes: number;
  file: string;
}

type FileSpec = { path: string; size: number; sha256: string };

export async function installSupertonic(
  dataDir: string,
  opts: { fetch?: typeof fetch; signal?: AbortSignal; onProgress?: (p: InstallProgress) => void; /** 테스트용 — 작은 가짜 파일 목록 */ files?: readonly FileSpec[] } = {},
): Promise<void> {
  const f = opts.fetch ?? fetch;
  const dir = supertonicDir(dataDir);
  const files = opts.files ?? SUPERTONIC.files;
  const totalBytes = files.reduce((n, x) => n + x.size, 0);
  let done = 0;
  for (const file of files) {
    const dest = path.join(dir, file.path);
    if (fs.existsSync(dest) && fs.statSync(dest).size === file.size) {
      done += file.size;
      opts.onProgress?.({ doneBytes: done, totalBytes, file: file.path });
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const part = `${dest}.part`;
    let res: Response;
    try {
      res = await f(supertonicUrl(file.path), { signal: opts.signal });
    } catch (e) {
      if (opts.signal?.aborted) throw new InstallError('받기를 멈췄어요.', '필요하면 다시 눌러 주세요 — 다 받은 파일은 건너뛰어요.');
      throw new InstallError(`모델 파일을 받지 못했어요(${file.path}).`, `인터넷 연결을 확인하고 다시 눌러 주세요. (${e instanceof Error ? e.message : String(e)})`);
    }
    if (!res.ok || !res.body) throw new InstallError(`모델 파일을 받지 못했어요(${file.path} · ${res.status}).`, '잠시 뒤 다시 눌러 주세요. 계속되면 Hugging Face 가 열리는지 브라우저로 확인해 주세요.');
    const hash = createHash('sha256');
    const out = fs.createWriteStream(part);
    let got = 0;
    try {
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        hash.update(chunk);
        got += chunk.byteLength;
        if (!out.write(chunk)) await new Promise<void>((r) => out.once('drain', () => r()));
        opts.onProgress?.({ doneBytes: done + got, totalBytes, file: file.path });
      }
    } finally {
      await new Promise<void>((r) => out.end(() => r()));
    }
    const sha = hash.digest('hex');
    if (got !== file.size || sha !== file.sha256) {
      fs.rmSync(part, { force: true });
      throw new InstallError(`받은 파일이 공식 파일과 달라요(${file.path}).`, '받는 중에 끊겼을 수 있어요. 다시 눌러 주세요. 계속 다르면 받지 말고 알려 주세요.');
    }
    fs.renameSync(part, dest);
    done += file.size;
  }
}

/** 기본 목소리 모델 지우기 — 400MB 를 돌려받고 싶을 때 */
export function removeSupertonic(dataDir: string): void {
  fs.rmSync(supertonicDir(dataDir), { recursive: true, force: true });
}
