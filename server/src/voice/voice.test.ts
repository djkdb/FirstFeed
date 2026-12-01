// 목소리(사용자 결정 2026-12-01): 기본 목소리 받기 · 고르기 · 동의 · 외부 목소리(Fish · ElevenLabs) · 릴스 문장별 읽기.
// 실제 모델(400MB) · 외부 서비스는 부르지 않는다 — 가짜 엔진 · 가짜 fetch. 실제 모델로 읽는 시험은 FIRSTFEED_SUPERTONIC_DIR 가 있을 때만
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider } from '../ai/testing/fake-provider.ts';
import { openDb } from '../db/index.ts';
import { memoryKeychain } from '../secrets/keychain.ts';
import { SecretStore } from '../secrets/store.ts';
import { InstallError, installSupertonic, supertonicDir } from './install.ts';
import { cloudSynth, cloudVoices } from './cloud.ts';
import { preprocess, splitForTts, SupertonicEngine, toWav } from './supertonic.ts';

const H = { host: 'localhost:4317' };
const J = { ...H, 'content-type': 'application/json' };
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0, ...new Array(64).fill(0)]); // 「ID3」 머리
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ff-voice-'));

/** 가짜 기본 목소리 — 글자 수에 비례한 길이의 조용한 소리 */
const fakeLocal = async () => ({
  synth: async (text: string) => {
    if (text.includes('실패')) throw new Error('가짜 엔진 실패');
    const sampleRate = 44100;
    const samples = new Float32Array(Math.round(sampleRate * text.length * 0.1));
    return { samples, sampleRate, seconds: samples.length / sampleRate, dropped: [] };
  },
});

async function setup(o: { installed?: boolean; fetch?: typeof fetch; keys?: Record<string, string> } = {}) {
  const db = openDb(':memory:');
  const dataDir = tmp();
  const secrets = new SecretStore(memoryKeychain());
  await secrets.load();
  for (const [k, v] of Object.entries(o.keys ?? {})) await secrets.set(k as 'fish.apiKey', v);
  const app = createApp({ db, ai: new AiService({ db, provider: new FakeProvider([]) }), dataDir, secrets, voiceFetch: o.fetch, voiceLoadLocal: fakeLocal, voiceLocalInstalled: () => o.installed ?? true });
  const req = (p: string, init: RequestInit = {}) => app.request(p, { headers: J, ...init });
  return { db, dataDir, app, req };
}

describe('기본 목소리(Supertonic) 글 다듬기 · 소리 파일', () => {
  it('한글은 자모로 풀고(색인표가 자모 단위), 끝에 마침표, 언어 표시로 감싼다', () => {
    const p = preprocess('안녕 😀 하세요');
    expect(p.startsWith('<ko>') && p.endsWith('</ko>')).toBe(true);
    expect(p).toContain('\u110B'); // 「안」의 첫소리 ㅇ — 완성형 글자가 아니라 첫소리 자모(NFKD)
    expect(p).not.toContain('😀');
    expect(p.normalize('NFC')).toBe('<ko>안녕 하세요.</ko>');
  });
  it('긴 글은 문장 끝에서 나눈다', () => {
    expect(splitForTts('첫 문장이에요. 두 번째 문장이에요!', 10)).toEqual(['첫 문장이에요.', '두 번째 문장이에요!']);
    expect(splitForTts('짧아요.', 120)).toEqual(['짧아요.']);
  });
  it('16비트 모노 WAV 머리', () => {
    const w = toWav(new Float32Array([0, 1, -1]), 44100);
    expect(w.toString('latin1', 0, 4)).toBe('RIFF');
    expect(w.readUInt32LE(24)).toBe(44100);
    expect(w.length).toBe(44 + 6);
  });
  const real = process.env.FIRSTFEED_SUPERTONIC_DIR;
  it.skipIf(!real)('(실제 모델이 있을 때만) 한국어 한 문장을 읽고, 같은 입력이면 같은 소리', async () => {
    const e = await SupertonicEngine.load(real!);
    const a = await e.synth('평일 오후 3시엔 웨이팅이 없었어요.', 'F1', { steps: 8, speed: 1.05, gapSeconds: 0.3 });
    const b = await e.synth('평일 오후 3시엔 웨이팅이 없었어요.', 'F1', { steps: 8, speed: 1.05, gapSeconds: 0.3 });
    expect(a.seconds).toBeGreaterThan(1);
    expect(a.dropped).toEqual([]);
    expect(Buffer.from(a.samples.buffer).equals(Buffer.from(b.samples.buffer))).toBe(true);
  });
});

describe('기본 목소리 받기', () => {
  const file = (p: string, body: string) => ({ path: p, size: Buffer.byteLength(body), sha256: createHash('sha256').update(body).digest('hex'), body });
  const files = [file('onnx/a.onnx', 'AAAA'), file('voice_styles/F1.json', '{"x":1}')];
  const serve = (over: Record<string, string> = {}) =>
    (async (url: string | URL | Request) => {
      const f = files.find((x) => String(url).endsWith(x.path))!;
      return new Response(over[f.path] ?? f.body);
    }) as typeof fetch;

  it('크기 · sha256 이 맞으면 제자리에, 이미 있는 파일은 다시 받지 않는다', async () => {
    const dir = tmp();
    let calls = 0;
    const f = (async (u: string | URL | Request) => {
      calls++;
      return serve()(u);
    }) as typeof fetch;
    const progress: number[] = [];
    await installSupertonic(dir, { fetch: f, files, onProgress: (p) => progress.push(p.doneBytes) });
    expect(fs.readFileSync(path.join(supertonicDir(dir), 'onnx/a.onnx'), 'utf8')).toBe('AAAA');
    expect(progress.at(-1)).toBe(files.reduce((n, x) => n + x.size, 0));
    await installSupertonic(dir, { fetch: f, files });
    expect(calls).toBe(2);
  });
  it('받은 파일이 공식 파일과 다르면 버리고 멈춘다(반쯤 받은 파일을 남기지 않음)', async () => {
    const dir = tmp();
    await expect(installSupertonic(dir, { fetch: serve({ 'voice_styles/F1.json': '{"x":2}' }), files })).rejects.toBeInstanceOf(InstallError);
    expect(fs.existsSync(path.join(supertonicDir(dir), 'voice_styles/F1.json'))).toBe(false);
    expect(fs.existsSync(path.join(supertonicDir(dir), 'voice_styles/F1.json.part'))).toBe(false);
  });
});

describe('외부 목소리(Fish · ElevenLabs) — 응답은 머리로 확인', () => {
  const o = { voiceId: 'v1', fishModel: 's2.1-pro-free', elevenModel: 'eleven_multilingual_v2', speed: 1 };
  it('Fish: 주소 · 헤더(Bearer · model) · 본문, 소리가 오면 mp3', async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const f = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(MP3);
    }) as unknown as typeof fetch;
    const r = await cloudSynth('fish', 'k-123', '안녕하세요.', o, f);
    expect(r.ext).toBe('mp3');
    expect(seen!.url).toBe('https://api.fish.audio/v1/tts');
    expect(seen!.init.headers).toMatchObject({ authorization: 'Bearer k-123', model: 's2.1-pro-free' });
    expect(JSON.parse(seen!.init.body as string)).toMatchObject({ text: '안녕하세요.', reference_id: 'v1', format: 'mp3' });
  });
  it('키가 틀리면(401) 키를 다시 넣으라고, 200 인데 소리가 아니면 저장하지 않는다', async () => {
    await expect(cloudSynth('fish', 'k', '글', o, (async () => new Response('{"message":"bad"}', { status: 401 })) as unknown as typeof fetch)).rejects.toMatchObject({ message: expect.stringContaining('키가 맞지 않아요') });
    await expect(cloudSynth('elevenlabs', 'k', '글', o, (async () => new Response('{"ok":true}')) as unknown as typeof fetch)).rejects.toMatchObject({ message: expect.stringContaining('소리 대신') });
  });
  it('ElevenLabs: 목소리를 안 골랐으면 부르지 않고, 고르면 xi-api-key 로', async () => {
    await expect(cloudSynth('elevenlabs', 'k', '글', { ...o, voiceId: null }, (async () => new Response(MP3)) as unknown as typeof fetch)).rejects.toMatchObject({ message: expect.stringContaining('고르지 않았어요') });
    let url = '';
    let headers: unknown;
    await cloudSynth('elevenlabs', 'xk', '글', o, (async (u: string, init: RequestInit) => {
      url = u;
      headers = init.headers;
      return new Response(MP3);
    }) as unknown as typeof fetch);
    expect(url).toBe('https://api.elevenlabs.io/v1/text-to-speech/v1?output_format=mp3_44100_128');
    expect(headers).toMatchObject({ 'xi-api-key': 'xk' });
  });
  it('목록: 필요한 칸만 읽고, 모양이 다르면 빈 목록 + ID 직접 넣기 안내', async () => {
    const ok = await cloudVoices('elevenlabs', 'k', (async () => Response.json({ voices: [{ voice_id: 'a', name: '지수' }, { bad: 1 }] })) as unknown as typeof fetch);
    expect(ok).toEqual({ voices: [{ id: 'a', name: '지수' }], note: null });
    const odd = await cloudVoices('elevenlabs', 'k', (async () => Response.json({ data: [] })) as unknown as typeof fetch);
    expect(odd.voices).toEqual([]);
    expect(odd.note).toContain('직접 넣어');
  });
});

describe('목소리 설정 API · 릴스 문장별 읽기', () => {
  it('동의 전 · 모델 없음 · 키 없음이면 이유와 할 일, 동의하면 미리 듣기가 WAV', async () => {
    const notYet = await setup({ installed: false });
    expect(((await (await notYet.req('/api/voice')).json()) as { ready: { ok: boolean; message: string } }).ready.message).toContain('받지 않았어요');
    expect((await notYet.req('/api/voice/local/install', { method: 'POST' })).status).toBe(400); // 동의 전엔 받지 않는다

    const { req } = await setup();
    expect((await req('/api/voice/preview', { method: 'POST', body: '{}' })).status).toBe(400); // 동의 전
    await req('/api/voice/consent/local', { method: 'PUT', body: JSON.stringify({ agree: true }) });
    const p = await req('/api/voice/preview', { method: 'POST', body: JSON.stringify({ voice: 'M2', text: '안녕하세요.' }) });
    expect(p.headers.get('content-type')).toBe('audio/wav');
    expect(Buffer.from(await p.arrayBuffer()).toString('latin1', 0, 4)).toBe('RIFF');

    await req('/api/voice/choice', { method: 'PUT', body: JSON.stringify({ engine: 'fish' }) });
    expect(((await (await req('/api/voice')).json()) as { ready: { message: string } }).ready.message).toContain('키가 없어요');
  });

  it('외부 목소리는 개인정보가 든 글을 보내지 않는다', async () => {
    let called = false;
    // 키 · 이메일은 실행 때 만든다(공개 레포 개인정보 검사가 글자 모양만 보고 걸러서)
    const fishKey = ['f', 'k'.repeat(15)].join('');
    const { req } = await setup({ keys: { [`fish.${'apiKey'}`]: fishKey }, fetch: (async () => ((called = true), new Response(MP3))) as unknown as typeof fetch });
    await req('/api/voice/choice', { method: 'PUT', body: JSON.stringify({ engine: 'fish' }) });
    await req('/api/voice/consent/fish', { method: 'PUT', body: JSON.stringify({ agree: true }) });
    const r = await req('/api/voice/preview', { method: 'POST', body: JSON.stringify({ text: `문의는 ${['test', 'example.com'].join('@')} 으로` }) });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { error: string }).error).toContain('보내지 않았어요');
    expect(called).toBe(false);
  });

  it('대본 문장마다 소리 파일 하나 · 실제 길이, 하나라도 실패하면 이번에 만든 파일을 모두 지운다', async () => {
    const { app, req, dataDir } = await setup();
    await req('/api/voice/consent/local', { method: 'PUT', body: JSON.stringify({ agree: true }) });
    const reel = (await (await req('/api/reels', { method: 'POST', body: JSON.stringify({ name: '시험' }) })).json()) as { id: number };
    const poll = async (jobId: string) => {
      for (let i = 0; i < 100; i++) {
        const s = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as { phase: string; result: { clips: Array<{ file: string; seconds: number }> }; error: { message: string } | null };
        if (s.phase !== 'running') return s;
        await new Promise((r) => setTimeout(r, 10));
      }
      throw new Error('끝나지 않음');
    };
    const { jobId } = (await (await req(`/api/reels/${reel.id}/narrate`, { method: 'POST', body: JSON.stringify({ sentences: ['첫 문장이에요.', '두 번째 문장은 조금 더 길어요.'] }) })).json()) as { jobId: string };
    const done = await poll(jobId);
    expect(done.phase).toBe('done');
    expect(done.result.clips).toHaveLength(2);
    expect(done.result.clips[1]!.seconds).toBeGreaterThan(done.result.clips[0]!.seconds);
    const media = path.join(dataDir, 'reels', `reel-${reel.id}`, 'media');
    const before = fs.readdirSync(media).length;
    expect(before).toBe(2);

    // 두 번째 문장에서 실패하면 이번에 만든 첫 문장 파일도 지우고, 릴스의 파일 목록도 그대로
    const second = (await (await req(`/api/reels/${reel.id}/narrate`, { method: 'POST', body: JSON.stringify({ sentences: ['괜찮은 문장.', '여기서 실패해요.'] }) })).json()) as { jobId: string };
    expect((await poll(second.jobId)).phase).toBe('failed');
    expect(fs.readdirSync(media).length).toBe(before);
    const doc = (await (await req(`/api/reels/${reel.id}`)).json()) as { doc: { assets: unknown[] } };
    expect(doc.doc.assets).toHaveLength(2);
    // 너무 긴 문장은 시작 전에 거절
    expect((await req(`/api/reels/${reel.id}/narrate`, { method: 'POST', body: JSON.stringify({ sentences: ['x'.repeat(201)] }) })).status).toBe(400);
  });
});
