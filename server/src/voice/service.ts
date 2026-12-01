// 목소리 하나로 묶기 — 고른 엔진(기본 · Fish · ElevenLabs)으로 글 한 문장을 소리 파일 하나로(사용자 결정 2026-12-01).
// 규칙: 동의 전엔 부르지 않는다(FR-AC-7) · 외부로 보낼 글은 먼저 개인정보 검사(이메일 · 전화 · 키 모양이 있으면 보내지 않음) ·
// 실패하면 이유와 할 일을 알리고 다른 엔진으로 저절로 바꾸지 않는다(유료로 저절로 바꾸지 않음 — 결정 2026-11-05)
import type { DatabaseSync } from 'node:sqlite';
import { getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { findSensitive, labelOf } from '../lib/redact.ts';
import type { SecretName, SecretStore } from '../secrets/store.ts';
import { cloudSynth, cloudVoices, type CloudEngine } from './cloud.ts';
import { supertonicDir, supertonicInstalled } from './install.ts';
import { SUPERTONIC, supertonicTotalBytes } from './manifest.ts';
import { SUPERTONIC_VOICES, SupertonicEngine, toWav, type SupertonicVoice } from './supertonic.ts';

export type VoiceEngine = 'local' | 'fish' | 'elevenlabs';
/** 키체인 이름(「fish.apiKey」 · 「elevenlabs.apiKey」) — 엔진 이름에서 만든다 */
const keyOf = (e: CloudEngine) => `${e}.apiKey` as SecretName;
export const ENGINE_LABEL: Record<VoiceEngine, string> = { local: '기본 목소리(Supertonic)', fish: 'Fish Audio', elevenlabs: 'ElevenLabs' };
/** 기본 목소리 이름 — 모델이 이름을 주지 않아 화면에 보일 말만 붙인다(F = 여성 · M = 남성, 모델 파일 이름 그대로) */
export const LOCAL_VOICE_LABEL: Record<SupertonicVoice, string> = { F1: '여성 1', F2: '여성 2', F3: '여성 3', F4: '여성 4', F5: '여성 5', M1: '남성 1', M2: '남성 2', M3: '남성 3', M4: '남성 4', M5: '남성 5' };

export interface Spoken {
  bytes: Uint8Array;
  ext: string;
  /** 기본 목소리는 만든 길이 그대로, 외부는 모름(null — 저장 뒤 ffprobe 로 잰다) */
  seconds: number | null;
  engine: VoiceEngine;
  voice: string;
}

export class VoiceService {
  private engine: Promise<SupertonicEngine> | null = null;
  private readonly db: DatabaseSync;
  private readonly dataDir: string;
  private readonly secrets: SecretStore;
  private readonly fetchFn: typeof fetch;
  /** 테스트용 — 실제 모델 대신 가짜 엔진 */
  private readonly loadLocal: (dir: string) => Promise<Pick<SupertonicEngine, 'synth'>>;
  /** 테스트용 — 400MB 모델 없이 「받아 둠」으로 */
  private readonly installed: () => boolean;
  constructor(deps: { db: DatabaseSync; dataDir: string; secrets: SecretStore; fetch?: typeof fetch; loadLocal?: (dir: string) => Promise<Pick<SupertonicEngine, 'synth'>>; localInstalled?: () => boolean }) {
    this.db = deps.db;
    this.dataDir = deps.dataDir;
    this.secrets = deps.secrets;
    this.fetchFn = deps.fetch ?? fetch;
    this.loadLocal = deps.loadLocal ?? ((dir) => SupertonicEngine.load(dir));
    this.installed = deps.localInstalled ?? (() => supertonicInstalled(this.dataDir));
  }

  status() {
    const choice = getSetting(this.db, 'voice.choice');
    const consent = getSetting(this.db, 'voice.consent');
    return {
      choice,
      consent,
      local: {
        name: SUPERTONIC.name,
        license: SUPERTONIC.license,
        licenseUrl: SUPERTONIC.licenseUrl,
        installed: this.installed(),
        bytes: supertonicTotalBytes,
        voices: SUPERTONIC_VOICES.map((id) => ({ id, name: LOCAL_VOICE_LABEL[id] })),
      },
      keys: { fish: !!this.secrets.get('fish.apiKey'), elevenlabs: !!this.secrets.get('elevenlabs.apiKey') },
    };
  }

  /** 지금 고른 엔진으로 글 하나를 읽을 수 있는가 — 안 되면 이유와 할 일 */
  readiness(engine: VoiceEngine = getSetting(this.db, 'voice.choice').engine): { ok: true } | { ok: false; message: string; hint: string } {
    const consent = getSetting(this.db, 'voice.consent')[engine];
    if (engine === 'local') {
      if (!this.installed()) return { ok: false, message: '기본 목소리를 아직 받지 않았어요.', hint: `설정 → 목소리에서 「기본 목소리 받기」를 눌러 주세요(약 ${Math.round(supertonicTotalBytes / 1024 / 1024)}MB, 한 번만).` };
      if (!consent) return { ok: false, message: '기본 목소리 사용 조건에 아직 동의하지 않았어요.', hint: '설정 → 목소리에서 조건(AI 목소리임을 밝히기)을 읽고 동의해 주세요.' };
      return { ok: true };
    }
    const label = ENGINE_LABEL[engine];
    if (!this.secrets.get(keyOf(engine as CloudEngine))) return { ok: false, message: `${label} 키가 없어요.`, hint: `설정 → API 키에 ${label} 키를 넣거나, 기본 목소리로 바꿔 주세요.` };
    if (!consent) return { ok: false, message: `${label} 사용 조건에 아직 동의하지 않았어요.`, hint: `설정 → 목소리에서 ${label} 조건(글이 그 서비스로 보내짐 · 무료 계정은 상업 사용 불가)을 읽고 동의해 주세요.` };
    return { ok: true };
  }

  private local(): Promise<SupertonicEngine> {
    // 세션 넷을 읽는 데 몇 초 — 처음 한 번만. 실패하면 다음에 다시 읽게 비운다
    this.engine ??= this.loadLocal(supertonicDir(this.dataDir)).catch((e: unknown) => {
      this.engine = null;
      throw new FlowError('기본 목소리를 불러오지 못했어요.', `설정 → 목소리에서 기본 목소리를 지우고 다시 받아 주세요. (${e instanceof Error ? e.message : String(e)})`);
    }) as Promise<SupertonicEngine>;
    return this.engine;
  }

  /** 글 한 문장 → 소리. voice 를 주면(미리 듣기) 그 목소리로, 없으면 설정에서 고른 것 */
  async speak(text: string, o: { engine?: VoiceEngine; voice?: string; signal?: AbortSignal } = {}): Promise<Spoken> {
    const choice = getSetting(this.db, 'voice.choice');
    const engine = o.engine ?? choice.engine;
    const ready = this.readiness(engine);
    if (!ready.ok) throw new FlowError(ready.message, ready.hint);
    const t = text.trim();
    if (!t) throw new FlowError('읽을 글이 비어 있어요.', '대본 문장을 확인해 주세요.');
    if (engine === 'local') {
      const voice = (o.voice ?? choice.localVoice) as SupertonicVoice;
      if (!SUPERTONIC_VOICES.includes(voice)) throw new FlowError(`기본 목소리 「${voice}」를 찾지 못했어요.`, '설정 → 목소리에서 다시 골라 주세요.');
      const r = await (await this.local()).synth(t, voice, getSetting(this.db, 'voice.local'));
      return { bytes: toWav(r.samples, r.sampleRate), ext: 'wav', seconds: r.seconds, engine, voice };
    }
    // 외부로 보내기 전에 개인정보 검사 — 보낼 글에 이메일 · 전화 · 키 모양이 있으면 보내지 않는다(릴스 계획 5장)
    const found = findSensitive(t);
    if (found.length) throw new FlowError(`보낼 글에 ${[...new Set(found.map((f) => labelOf(f.kind)))].join(' · ')}이(가) 있어 외부 목소리로 보내지 않았어요.`, '대본에서 그 부분을 지우거나, 기본 목소리(이 컴퓨터에서만 돎)로 읽어 주세요.');
    const key = this.secrets.get(keyOf(engine as CloudEngine))!;
    const cloud = getSetting(this.db, 'voice.cloud');
    const voiceId = o.voice ?? (engine === 'fish' ? choice.fishVoiceId : choice.elevenVoiceId);
    const r = await cloudSynth(engine as CloudEngine, key, t, { voiceId, fishModel: cloud.fishModel, elevenModel: cloud.elevenModel, speed: cloud.fishSpeed }, this.fetchFn, o.signal);
    return { bytes: r.bytes, ext: r.ext, seconds: null, engine, voice: voiceId ?? '(기본)' };
  }

  async voices(engine: CloudEngine) {
    const key = this.secrets.get(keyOf(engine as CloudEngine));
    if (!key) throw new FlowError(`${ENGINE_LABEL[engine]} 키가 없어요.`, `설정 → API 키에 ${ENGINE_LABEL[engine]} 키를 먼저 넣어 주세요.`);
    return cloudVoices(engine, key, this.fetchFn);
  }

  /** 모델을 지우거나 새로 받았을 때 읽어 둔 엔진을 버린다 */
  reset(): void {
    this.engine = null;
  }
}
