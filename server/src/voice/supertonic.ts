// 기본 목소리 — Supertonic 3(Supertone, 코드 MIT · 가중치 BigScience OpenRAIL-M). 이 컴퓨터에서 onnxruntime-node 로 돈다(파이썬 없음, CPU).
// 추론 순서와 글 다듬기는 공식 Node 예제(supertone-inc/supertonic nodejs/helper.js, MIT)를 읽고 TypeScript 로 다시 썼다(사용자 결정 2026-12-01).
// 예제와 다른 점: ① 중첩 배열 대신 Float32Array ② 같은 글 · 같은 목소리면 같은 소리(잡음 씨앗 고정 — 「같은 입력 = 같은 결과」)
// ③ 색인표에 없는 글자는 -1 을 그대로 넣지 않고 빼고 알린다
// 라이선스 조건(OpenRAIL-M Attachment A (e)): 만든 소리가 기계로 만든 것임을 밝히지 않고 퍼뜨리면 안 된다 — 앱은 쓰기 전 동의와 업로드 안내로 넘긴다
import fs from 'node:fs';
import path from 'node:path';
import * as ort from 'onnxruntime-node';

export const SUPERTONIC_VOICES = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'] as const;
export type SupertonicVoice = (typeof SUPERTONIC_VOICES)[number];

interface Cfg {
  ae: { sample_rate: number; base_chunk_size: number };
  ttl: { chunk_compress_factor: number; latent_dim: number };
}
interface StyleJson {
  style_ttl: { dims: number[]; data: unknown };
  style_dp: { dims: number[]; data: unknown };
}

/** 공식 예제의 글 다듬기를 옮긴 것(한국어에 쓰는 부분만 — 영어 약어 바꾸기는 뺐다). NFKD 로 한글을 자모로 푼다: 색인표가 자모 단위다 */
export function preprocess(text: string, lang = 'ko'): string {
  let t = text.normalize('NFKD');
  t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, '');
  const rep: Record<string, string> = { '–': '-', '‑': '-', '—': '-', _: ' ', '“': '"', '”': '"', '‘': "'", '’': "'", '´': "'", '`': "'", '[': ' ', ']': ' ', '|': ' ', '/': ' ', '#': ' ', '→': ' ', '←': ' ', '@': ' at ' };
  for (const [k, v] of Object.entries(rep)) t = t.replaceAll(k, v);
  t = t.replace(/[♥☆♡©\\]/g, '');
  t = t.replace(/ ([,.!?;:'])/g, '$1');
  t = t.replace(/"{2,}/g, '"').replace(/'{2,}/g, "'");
  t = t.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(t)) t += '.';
  return `<${lang}>${t}</${lang}>`;
}

/** 같은 입력이면 같은 잡음 — 글 · 목소리로 씨앗을 만든다(mulberry32) */
function seededRandom(seedText: string): () => number {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const f32 = (data: Float32Array, dims: number[]) => new ort.Tensor('float32', data, dims);
const i64 = (data: number[], dims: number[]) => new ort.Tensor('int64', BigInt64Array.from(data.map((x) => BigInt(x))), dims);

export interface Synth {
  /** -1 ~ 1 모노 */
  samples: Float32Array;
  sampleRate: number;
  seconds: number;
  /** 색인표에 없어 뺀 글자(있으면 발음이 빠질 수 있다 — 부르는 쪽이 알린다) */
  dropped: string[];
}

export class SupertonicEngine {
  private readonly cfg: Cfg;
  private readonly indexer: number[];
  private readonly styles = new Map<string, { ttl: ort.Tensor; dp: ort.Tensor }>();
  private readonly dir: string;
  private readonly s: { dp: ort.InferenceSession; enc: ort.InferenceSession; est: ort.InferenceSession; voc: ort.InferenceSession };

  private constructor(dir: string, cfg: Cfg, indexer: number[], s: SupertonicEngine['s']) {
    this.dir = dir;
    this.cfg = cfg;
    this.indexer = indexer;
    this.s = s;
  }

  /** dir = 모델 폴더(onnx/ · voice_styles/). 세션 넷을 한 번 읽어 둔다(읽기에 몇 초) */
  static async load(dir: string): Promise<SupertonicEngine> {
    const onnx = (n: string) => ort.InferenceSession.create(path.join(dir, 'onnx', `${n}.onnx`));
    const [dp, enc, est, voc] = await Promise.all([onnx('duration_predictor'), onnx('text_encoder'), onnx('vector_estimator'), onnx('vocoder')]);
    const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'onnx', 'tts.json'), 'utf8')) as Cfg;
    const indexer = JSON.parse(fs.readFileSync(path.join(dir, 'onnx', 'unicode_indexer.json'), 'utf8')) as number[];
    return new SupertonicEngine(dir, cfg, indexer, { dp, enc, est, voc });
  }

  get sampleRate(): number {
    return this.cfg.ae.sample_rate;
  }

  private style(voice: SupertonicVoice) {
    const hit = this.styles.get(voice);
    if (hit) return hit;
    const j = JSON.parse(fs.readFileSync(path.join(this.dir, 'voice_styles', `${voice}.json`), 'utf8')) as StyleJson;
    const flat = (d: unknown) => Float32Array.from((d as unknown[]).flat(Infinity) as number[]);
    const s = { ttl: f32(flat(j.style_ttl.data), j.style_ttl.dims), dp: f32(flat(j.style_dp.data), j.style_dp.dims) };
    this.styles.set(voice, s);
    return s;
  }

  /** 한 덩어리(한국어 120자 안쪽) 소리 만들기 — 예제의 _infer 와 같은 순서: 길이 예측 → 글 부호화 → 잡음에서 steps 번 다듬기 → 보코더 */
  private async chunk(text: string, voice: SupertonicVoice, steps: number, speed: number): Promise<{ samples: Float32Array; dropped: string[] }> {
    const processed = preprocess(text);
    const ids: number[] = [];
    const dropped: string[] = [];
    for (const ch of processed) {
      const id = this.indexer[ch.charCodeAt(0)];
      if (id === undefined || id < 0) dropped.push(ch.normalize('NFC'));
      else ids.push(id);
    }
    const n = ids.length;
    const textIds = i64(ids, [1, n]);
    const textMask = f32(new Float32Array(n).fill(1), [1, 1, n]);
    const st = this.style(voice);

    const dur = (await this.s.dp.run({ text_ids: textIds, style_dp: st.dp, text_mask: textMask })).duration!.data as Float32Array;
    const seconds = dur[0]! / speed;
    const emb = (await this.s.enc.run({ text_ids: textIds, style_ttl: st.ttl, text_mask: textMask })).text_emb!;

    const sr = this.cfg.ae.sample_rate;
    const chunkSize = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor;
    const wavLen = Math.floor(seconds * sr);
    // 예제와 같게 소수 길이로 덩어리 수를 센다(정수로 먼저 자르면 경계에서 하나 모자랄 수 있다)
    const latentLen = Math.floor((seconds * sr + chunkSize - 1) / chunkSize);
    const latentDim = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
    const rand = seededRandom(`${voice}|${speed}|${steps}|${text}`);
    let latent = new Float32Array(latentDim * latentLen);
    for (let i = 0; i < latent.length; i++) {
      const u1 = Math.max(1e-10, rand());
      latent[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rand());
    }
    // 길이 하나짜리 묶음이라 가리개는 모두 1 — 예제의 latent_mask 곱하기는 바꾸는 값이 없다
    const latentMask = f32(new Float32Array(latentLen).fill(1), [1, 1, latentLen]);
    const total = f32(Float32Array.of(steps), [1]);
    for (let step = 0; step < steps; step++) {
      const out = await this.s.est.run({
        noisy_latent: f32(latent, [1, latentDim, latentLen]),
        text_emb: emb,
        style_ttl: st.ttl,
        text_mask: textMask,
        latent_mask: latentMask,
        total_step: total,
        current_step: f32(Float32Array.of(step), [1]),
      });
      latent = Float32Array.from(out.denoised_latent!.data as Float32Array);
    }
    const wav = (await this.s.voc.run({ latent: f32(latent, [1, latentDim, latentLen]) })).wav_tts!.data as Float32Array;
    return { samples: wav.slice(0, wavLen), dropped };
  }

  /**
   * 글 한 덩이를 소리로. 길면(한국어 120자 넘게) 문장 끝에서 나눠 만들고 사이에 쉼(gapSeconds)을 넣는다(예제와 같은 기준).
   * 릴스 대본은 문장마다 따로 부르므로 보통 한 덩어리다
   */
  async synth(text: string, voice: SupertonicVoice, opts: { steps: number; speed: number; gapSeconds: number }): Promise<Synth> {
    const parts = splitForTts(text, 120);
    const sr = this.sampleRate;
    const pieces: Float32Array[] = [];
    const dropped: string[] = [];
    for (const [i, p] of parts.entries()) {
      if (i > 0) pieces.push(new Float32Array(Math.floor(opts.gapSeconds * sr)));
      const c = await this.chunk(p, voice, opts.steps, opts.speed);
      pieces.push(c.samples);
      dropped.push(...c.dropped);
    }
    const samples = new Float32Array(pieces.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of pieces) {
      samples.set(p, o);
      o += p.length;
    }
    return { samples, sampleRate: sr, seconds: samples.length / sr, dropped: [...new Set(dropped)] };
  }
}

/** 문장 끝(. ! ? 다음 빈칸)에서 maxLen 안쪽 덩어리로 */
export function splitForTts(text: string, maxLen: number): string[] {
  const sentences = text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && cur.length + s.length + 1 > maxLen) {
      out.push(cur);
      cur = s;
    } else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out.length ? out : [text.trim()];
}

/** 16비트 PCM 모노 WAV */
export function toWav(samples: Float32Array, sampleRate: number): Buffer {
  const data = samples.length * 2;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data, 4);
  b.write('WAVE', 8);
  b.write('fmt ', 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(data, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.floor(Math.max(-1, Math.min(1, samples[i]!)) * 32767), 44 + i * 2);
  return b;
}
