// 사용자가 원할 때만 쓰는 외부 목소리 — Fish Audio · ElevenLabs(사용자 결정 2026-12-01). 키는 사용자 것(OS 키체인), 글은 그 서비스에만 보낸다.
// 주소 · 헤더는 공식 문서로 확인(2026-12-01): Fish `POST https://api.fish.audio/v1/tts`(Authorization: Bearer, 헤더 model, 본문 text · reference_id · format) ·
// 목록 `GET https://api.fish.audio/model` / ElevenLabs `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}`(xi-api-key, model_id, output_format) ·
// 목록 `GET https://api.elevenlabs.io/v2/voices`.
// **실제 응답은 아직 받아 보지 못했다**(키 없음) — 그래서 응답은 짐작해 믿지 않는다: 소리 바이트인지는 파일 머리(매직 바이트)로, 목록은 필요한 칸만 골라 읽고
// 모양이 다르면 「목소리 ID 를 직접 넣으세요」로 돌린다(겪은 오류 「바깥 서비스 값의 모양을 짐작하지 않는다」)
import { FlowError } from '../identity/flow.ts';
import { sniffMedia } from '../reels/media.ts';

export type CloudEngine = 'fish' | 'elevenlabs';
export interface CloudVoice {
  id: string;
  name: string;
}

const failMessage = (who: string, status: number, body: string): FlowError => {
  const tail = body.replace(/\s+/g, ' ').slice(0, 160);
  if (status === 401 || status === 403) return new FlowError(`${who} 키가 맞지 않아요(${status}).`, `설정 → API 키에서 ${who} 키를 다시 넣어 주세요.`);
  if (status === 402 || status === 429) return new FlowError(`${who} 사용량 · 요금 한도에 걸렸어요(${status}).`, `${who} 사이트에서 남은 양 · 요금제를 확인하거나, 설정에서 기본 목소리로 바꿔 주세요. (${tail})`);
  return new FlowError(`${who} 가 목소리를 만들지 못했어요(${status}).`, `잠시 뒤 다시 해 보세요. 계속되면 설정에서 기본 목소리로 바꿔 주세요. (${tail})`);
};

/** 받은 바이트가 정말 소리(mp3 · wav …)인지 머리로 확인 — 오류 JSON 을 소리 파일로 저장하지 않게 */
function audioOrFail(who: string, bytes: Uint8Array): { bytes: Uint8Array; ext: string } {
  const t = sniffMedia(bytes);
  if (!t || t.kind !== 'audio') throw new FlowError(`${who} 가 소리 대신 다른 것을 돌려줬어요.`, `잠시 뒤 다시 해 보세요. (${new TextDecoder().decode(bytes.slice(0, 160))})`);
  return { bytes, ext: t.ext };
}

export async function cloudSynth(
  engine: CloudEngine,
  key: string,
  text: string,
  o: { voiceId: string | null; fishModel: string; elevenModel: string; speed: number },
  f: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<{ bytes: Uint8Array; ext: string }> {
  if (engine === 'fish') {
    // 모델은 헤더로 — 모르는 값은 유료 s2.1-pro 로 떨어진다는 문서 내용 때문에 설정값을 그대로 보낸다(앱이 바꾸지 않음, 결정 2026-11-05)
    const res = await f('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', model: o.fishModel },
      body: JSON.stringify({ text, format: 'mp3', ...(o.voiceId ? { reference_id: o.voiceId } : {}), prosody: { speed: o.speed } }),
      signal,
    });
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (!res.ok) throw failMessage('Fish Audio', res.status, new TextDecoder().decode(bytes.slice(0, 400)));
    return audioOrFail('Fish Audio', bytes);
  }
  if (!o.voiceId) throw new FlowError('ElevenLabs 목소리를 아직 고르지 않았어요.', '설정 → 목소리에서 ElevenLabs 목소리를 골라 주세요.');
  const res = await f(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(o.voiceId)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    // 속도(voice_settings)는 문서로 확인하지 못해 보내지 않는다 — 모르는 칸으로 요청이 거절되지 않게
    body: JSON.stringify({ text, model_id: o.elevenModel }),
    signal,
  });
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!res.ok) throw failMessage('ElevenLabs', res.status, new TextDecoder().decode(bytes.slice(0, 400)));
  return audioOrFail('ElevenLabs', bytes);
}

/** 고를 수 있는 목소리 목록. 모양이 예상과 다르면 빈 목록 + 이유(부르는 쪽은 ID 직접 넣기를 보인다) */
export async function cloudVoices(engine: CloudEngine, key: string, f: typeof fetch = fetch): Promise<{ voices: CloudVoice[]; note: string | null }> {
  const pick = (items: unknown, id: string, name: string): CloudVoice[] =>
    Array.isArray(items)
      ? items.flatMap((x) => {
          const r = x as Record<string, unknown>;
          return typeof r[id] === 'string' && typeof r[name] === 'string' ? [{ id: r[id] as string, name: r[name] as string }] : [];
        })
      : [];
  if (engine === 'fish') {
    // 내 목소리(self) 먼저, 그다음 한국어 공개 목소리
    const get = async (q: string) => {
      const res = await f(`https://api.fish.audio/model?${q}`, { headers: { authorization: `Bearer ${key}` } });
      if (!res.ok) throw failMessage('Fish Audio', res.status, await res.text());
      return pick(((await res.json()) as { items?: unknown }).items, '_id', 'title');
    };
    const voices = [...(await get('self=true&page_size=50')), ...(await get('language=ko&page_size=50&sort_by=task_count'))];
    return { voices: [...new Map(voices.map((v) => [v.id, v])).values()], note: voices.length ? null : '목록을 읽지 못했어요 — fish.audio 목소리 페이지의 ID 를 직접 넣어 주세요.' };
  }
  const res = await f('https://api.elevenlabs.io/v2/voices?page_size=100', { headers: { 'xi-api-key': key } });
  if (!res.ok) throw failMessage('ElevenLabs', res.status, await res.text());
  const voices = pick(((await res.json()) as { voices?: unknown }).voices, 'voice_id', 'name');
  return { voices, note: voices.length ? null : '목록을 읽지 못했어요 — ElevenLabs 목소리 ID 를 직접 넣어 주세요.' };
}
