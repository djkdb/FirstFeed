// 목소리 설정 API(사용자 결정 2026-12-01) — 고르기 · 동의 · 기본 목소리 받기(진행률) · 미리 듣기 · 외부 목소리 목록
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import { getSetting, setSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { InstallError, installSupertonic, removeSupertonic, type InstallProgress } from './install.ts';
import type { VoiceService } from './service.ts';

const bad = (error: string, hint?: string) => ({ error, hint });
/** 미리 듣기 기본 문장 — 숫자 · 물음표를 넣어 읽는 모양을 바로 들어 보게 */
const SAMPLE = '안녕하세요, 오늘은 3분 만에 끝나는 정리법을 알려 드릴게요. 끝까지 보실 거죠?';

export function voiceRoutes(voice: VoiceService, deps: { db: import('node:sqlite').DatabaseSync; dataDir: string; fetch?: typeof fetch }) {
  const { db, dataDir } = deps;
  // 받기는 한 번에 하나 — 진행률은 상태 조회로 보인다(400MB 라 몇 분 걸릴 수 있다)
  let install: { running: boolean; progress: InstallProgress | null; error: { message: string; hint: string } | null; abort: AbortController | null } = { running: false, progress: null, error: null, abort: null };
  const view = () => ({ ...voice.status(), ready: voice.readiness(), install: { running: install.running, progress: install.progress, error: install.error } });

  return new Hono()
    .get('/', (c) => c.json(view()))
    .put(
      '/choice',
      validator('json', (v, c) => {
        const b = z
          .object({ engine: z.enum(['local', 'fish', 'elevenlabs']).optional(), localVoice: z.string().max(10).optional(), fishVoiceId: z.string().max(120).nullable().optional(), elevenVoiceId: z.string().max(120).nullable().optional() })
          .safeParse(v);
        return b.success ? b.data : c.json(bad('고른 값을 읽지 못했어요.'), 400);
      }),
      (c) => {
        setSetting(db, 'voice.choice', { ...getSetting(db, 'voice.choice'), ...c.req.valid('json') });
        return c.json(view());
      },
    )
    .put(
      '/consent/:engine',
      validator('json', (v, c) => {
        const b = z.object({ agree: z.boolean() }).safeParse(v);
        return b.success ? b.data : c.json(bad('동의 여부를 읽지 못했어요.'), 400);
      }),
      (c) => {
        const engine = c.req.param('engine');
        if (engine !== 'local' && engine !== 'fish' && engine !== 'elevenlabs') return c.json(bad('모르는 목소리 엔진이에요.'), 404);
        setSetting(db, 'voice.consent', { ...getSetting(db, 'voice.consent'), [engine]: c.req.valid('json').agree ? new Date().toISOString() : null });
        return c.json(view());
      },
    )
    // 기본 목소리 받기 — 조건에 동의한 뒤에만(라이선스 조건을 보고 누르게)
    .post('/local/install', (c) => {
      if (!getSetting(db, 'voice.consent').local) return c.json(bad('먼저 기본 목소리 사용 조건에 동의해 주세요.', '조건을 읽고 체크한 뒤 다시 눌러 주세요.'), 400);
      if (install.running) return c.json(view());
      const abort = new AbortController();
      install = { running: true, progress: null, error: null, abort };
      installSupertonic(dataDir, { fetch: deps.fetch, signal: abort.signal, onProgress: (p) => (install.progress = p) })
        .then(() => voice.reset())
        .catch((e: unknown) => {
          install.error = e instanceof InstallError ? { message: e.message, hint: e.hint } : { message: '기본 목소리를 받지 못했어요.', hint: e instanceof Error ? e.message : String(e) };
        })
        .finally(() => {
          install.running = false;
          install.abort = null;
        });
      return c.json(view());
    })
    .post('/local/install/cancel', (c) => {
      install.abort?.abort();
      return c.json(view());
    })
    .delete('/local', (c) => {
      if (install.running) return c.json(bad('받는 중에는 지울 수 없어요.', '멈춘 뒤 지워 주세요.'), 409);
      removeSupertonic(dataDir);
      voice.reset();
      return c.json(view());
    })
    // 미리 듣기 — 소리 파일을 바로 돌려준다(기본 목소리 약 1초 · 외부는 그 서비스 사용량이 든다)
    .post(
      '/preview',
      validator('json', (v, c) => {
        const b = z.object({ engine: z.enum(['local', 'fish', 'elevenlabs']).optional(), voice: z.string().max(120).optional(), text: z.string().max(200).optional() }).safeParse(v);
        return b.success ? b.data : c.json(bad('미리 들을 값을 읽지 못했어요.'), 400);
      }),
      async (c) => {
        const b = c.req.valid('json');
        try {
          const s = await voice.speak(b.text?.trim() || SAMPLE, { engine: b.engine, voice: b.voice });
          return new Response(new Uint8Array(s.bytes), { headers: { 'content-type': s.ext === 'wav' ? 'audio/wav' : 'audio/mpeg', 'cache-control': 'no-store' } });
        } catch (e) {
          if (e instanceof FlowError) return c.json(bad(e.message, e.hint), 400);
          throw e;
        }
      },
    )
    .get('/voices/:engine', async (c) => {
      const engine = c.req.param('engine');
      if (engine !== 'fish' && engine !== 'elevenlabs') return c.json(bad('목록이 있는 엔진이 아니에요.'), 404);
      try {
        return c.json(await voice.voices(engine));
      } catch (e) {
        if (e instanceof FlowError) return c.json(bad(e.message, e.hint), 400);
        throw e;
      }
    });
}
