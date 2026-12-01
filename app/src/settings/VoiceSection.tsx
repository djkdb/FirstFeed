// 설정 → 목소리(사용자 결정 2026-12-01). 기본은 이 컴퓨터에서 도는 Supertonic 3(무료 · 10목소리), 원하면 Fish Audio · ElevenLabs(내 키).
// 엔진마다 조건을 읽고 동의해야 부른다(FR-AC-7) — 기본 목소리는 「AI 목소리임을 밝히기」(OpenRAIL-M), 외부는 「글이 그 서비스로 보내짐 · 무료 계정은 상업 사용 불가」
import { useCallback, useEffect, useRef, useState } from 'react';
import { blogCall } from '../blog/useBlogJob.tsx';

type Engine = 'local' | 'fish' | 'elevenlabs';
interface VoiceStatus {
  choice: { engine: Engine; localVoice: string; fishVoiceId: string | null; elevenVoiceId: string | null };
  consent: Record<Engine, string | null>;
  local: { name: string; license: string; licenseUrl: string; installed: boolean; bytes: number; voices: Array<{ id: string; name: string }> };
  keys: { fish: boolean; elevenlabs: boolean };
  ready: { ok: true } | { ok: false; message: string; hint: string };
  install: { running: boolean; progress: { doneBytes: number; totalBytes: number; file: string } | null; error: { message: string; hint: string } | null };
}

const ENGINES: Array<{ id: Engine; label: string; note: string }> = [
  { id: 'local', label: '기본 목소리', note: '무료 · 이 컴퓨터에서만 돌아요(글이 밖으로 나가지 않음)' },
  { id: 'fish', label: 'Fish Audio', note: '내 Fish Audio 키로' },
  { id: 'elevenlabs', label: 'ElevenLabs', note: '내 ElevenLabs 키로' },
];
/** 엔진마다 동의할 조건 — 공식 약관 · 가격 페이지(2026-12-01 확인)에서 사용자가 알아야 할 것만 */
const TERMS: Record<Engine, string[]> = {
  local: ['만든 소리는 AI 로 만든 목소리예요. 올릴 때 AI 로 만들었다는 것을 밝혀야 해요(모델 라이선스 OpenRAIL-M 의 조건) — 인스타에선 「AI 정보」 표시를 켜 주세요.', '다른 사람 흉내 · 남을 속이는 데 쓰면 안 돼요.'],
  fish: ['대본 문장이 Fish Audio 로 보내져요. Fish 약관상 보낸 글이 모델 개선에 쓰일 수 있어요.', '무료 계정 결과는 개인 · 비상업 용도만 — 협찬 · 광고 릴스엔 유료 플랜이 필요해요.', '모델은 무료 판(s2.1-pro-free)으로 고정해요. 앱이 유료 모델로 바꾸지 않아요.'],
  elevenlabs: ['대본 문장이 ElevenLabs 로 보내져요.', '무료 플랜 결과는 상업 사용이 안 되고, 올릴 때 제목에 「elevenlabs.io」를 넣어야 해요. 무료로 쓸 수 있는 글자 수도 적어요(달마다).'],
};
/** 요청 실패의 이유 + 할 일(서버는 { error, hint }) */
const why = (d: { error?: string | null }, fallback: string) => `${d.error ?? fallback} ${(d as { hint?: string }).hint ?? ''}`.trim();
const mb = (n: number) => `${Math.round(n / 1024 / 1024)}MB`;

export function VoiceSection({ keysVersion }: { keysVersion: unknown }) {
  const [v, setV] = useState<VoiceStatus | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [list, setList] = useState<{ engine: Engine; voices: Array<{ id: string; name: string }>; note: string | null } | null>(null);
  const [manual, setManual] = useState('');
  const audio = useRef<HTMLAudioElement | null>(null);

  const load = useCallback(() => void blogCall<VoiceStatus>('GET', '/api/voice').then((r) => r.ok && setV(r.data)), []);
  useEffect(load, [load, keysVersion]);
  // 받는 동안은 1초마다 진행률
  useEffect(() => {
    if (!v?.install.running) return;
    const t = setInterval(load, 1000);
    return () => clearInterval(t);
  }, [v?.install.running, load]);

  const put = async (url: string, body: unknown) => {
    const r = await blogCall<VoiceStatus>('PUT', url, body);
    if (r.ok) setV(r.data);
    else setMsg({ ok: false, text: why(r.data, '저장하지 못했어요.') });
  };
  const post = async (url: string) => {
    const r = await blogCall<VoiceStatus>('POST', url);
    if (r.ok) setV(r.data);
    else setMsg({ ok: false, text: why(r.data, '하지 못했어요.') });
  };
  const preview = async (engine: Engine, voice?: string) => {
    setMsg(null);
    setPlaying(`${engine}:${voice ?? ''}`);
    try {
      const r = await fetch('/api/voice/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine, voice }) });
      if (!r.ok) {
        const e = (await r.json().catch(() => ({}))) as { error?: string; hint?: string };
        setMsg({ ok: false, text: `${e.error ?? '미리 듣기를 하지 못했어요.'} ${e.hint ?? ''}` });
        return;
      }
      audio.current?.pause();
      audio.current = new Audio(URL.createObjectURL(await r.blob()));
      // 단추는 소리를 만드는 동안만 막는다 — 재생이 끝났다는 신호가 안 오는 브라우저에서도 다시 누를 수 있게
      setPlaying(null);
      await audio.current.play();
    } catch {
      setMsg({ ok: false, text: '미리 듣기를 하지 못했어요. 서버가 켜져 있는지 · 소리가 켜져 있는지 확인해 주세요.' });
    }
    setPlaying(null);
  };
  const loadList = async (engine: 'fish' | 'elevenlabs') => {
    const r = await blogCall<{ voices: Array<{ id: string; name: string }>; note: string | null }>('GET', `/api/voice/voices/${engine}`);
    if (r.ok) setList({ engine, ...r.data });
    else setMsg({ ok: false, text: why(r.data, '목록을 불러오지 못했어요.') });
  };

  if (!v) return null;
  const e = v.choice.engine;
  const agreed = !!v.consent[e];
  const p = v.install.progress;

  return (
    <section id="set-voice" className="card set-group">
      <h2>목소리</h2>
      <div className="set-row">
        <div>
          <div className="set-title">
            릴스 읽어 주기 {v.ready.ok ? <span className="badge badge-on">준비됨</span> : <span className="badge badge-off">준비 전</span>}
          </div>
          <p className="set-desc">릴스 대본을 문장마다 소리로 읽고, 자막 시간을 실제 소리 길이에 맞춰요. 기본 목소리는 무료로 이 컴퓨터에서 돌고, 원하면 내 키로 Fish Audio · ElevenLabs 를 쓸 수 있어요.</p>
          {!v.ready.ok && <p className="set-desc">{v.ready.message} {v.ready.hint}</p>}
        </div>
        <div className="set-control" role="radiogroup" aria-label="목소리 엔진">
          {ENGINES.map((x) => (
            <label key={x.id} className="voice-engine">
              <input type="radio" name="voice-engine" checked={e === x.id} onChange={() => (setList(null), void put('/api/voice/choice', { engine: x.id }))} />
              <span>
                <b>{x.label}</b> <span className="muted small">{x.note}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="set-row">
        <div>
          <div className="set-title">사용 조건 — {ENGINES.find((x) => x.id === e)!.label}</div>
          <ul className="set-desc">
            {TERMS[e].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {e === 'local' && (
            <p className="set-desc">
              모델: {v.local.name} · 라이선스 {v.local.license}(
              <a href={v.local.licenseUrl} target="_blank" rel="noreferrer">
                원문
              </a>
              )
            </p>
          )}
        </div>
        <div className="set-control">
          <label className="voice-consent">
            <input type="checkbox" checked={agreed} onChange={(ev) => void put(`/api/voice/consent/${e}`, { agree: ev.target.checked })} /> 조건을 읽었고 지킬게요
          </label>
        </div>
      </div>

      {e === 'local' && (
        <>
          <div className="set-row">
            <div>
              <div className="set-title">
                기본 목소리 모델 {v.local.installed ? <span className="badge badge-on">받아 둠</span> : <span className="badge badge-off">아직 안 받음</span>}
              </div>
              <p className="set-desc">한 번만 받으면 돼요(약 {mb(v.local.bytes)}). 받은 파일은 공식 파일과 하나하나 맞춰 보고, 다르면 버려요.</p>
              {v.install.running && p && (
                <div className="voice-progress" role="progressbar" aria-valuenow={Math.round((p.doneBytes / p.totalBytes) * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${(p.doneBytes / p.totalBytes) * 100}%` }} />
                  <em className="small">
                    {mb(p.doneBytes)} / {mb(p.totalBytes)}
                  </em>
                </div>
              )}
              {v.install.error && <p className="set-desc error">{v.install.error.message} {v.install.error.hint}</p>}
            </div>
            <div className="set-actions">
              {v.install.running ? (
                <button onClick={() => void post('/api/voice/local/install/cancel')}>멈추기</button>
              ) : v.local.installed ? (
                <button className="ghost" onClick={() => confirm('기본 목소리 모델을 지울까요? 다시 쓰려면 또 받아야 해요.') && void blogCall<VoiceStatus>('DELETE', '/api/voice/local').then((r) => r.ok && setV(r.data))}>
                  지우기
                </button>
              ) : (
                <button className="primary" disabled={!v.consent.local} title={v.consent.local ? undefined : '먼저 위 조건에 동의해 주세요'} onClick={() => void post('/api/voice/local/install')}>
                  기본 목소리 받기
                </button>
              )}
            </div>
          </div>
          <div className="set-row">
            <div>
              <div className="set-title">목소리 고르기</div>
              <p className="set-desc">▶ 를 누르면 같은 문장을 그 목소리로 읽어 줘요(이 컴퓨터에서 약 1초).</p>
            </div>
            <div className="voice-grid" role="radiogroup" aria-label="기본 목소리">
              {v.local.voices.map((x) => (
                <div key={x.id} className={`voice-pick${v.choice.localVoice === x.id ? ' on' : ''}`}>
                  <label>
                    <input type="radio" name="local-voice" checked={v.choice.localVoice === x.id} onChange={() => void put('/api/voice/choice', { localVoice: x.id })} /> {x.name}
                  </label>
                  <button className="xs" aria-label={`${x.name} 미리 듣기`} disabled={!v.ready.ok || playing !== null} onClick={() => void preview('local', x.id)}>
                    {playing === `local:${x.id}` ? '…' : '▶'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {e !== 'local' && (
        <div className="set-row">
          <div>
            <div className="set-title">{e === 'fish' ? 'Fish Audio' : 'ElevenLabs'} 목소리</div>
            <p className="set-desc">
              {v.keys[e] ? '목록을 불러와 고르거나, 그 사이트의 목소리 ID 를 직접 넣어요.' : `먼저 위 「API 키」에 ${e === 'fish' ? 'Fish Audio' : 'ElevenLabs'} 키를 넣어 주세요.`}
              {e === 'fish' && ' 비워 두면 Fish 기본 목소리로 읽어요.'}
              {e === 'elevenlabs' && ' ElevenLabs 는 목소리를 꼭 골라야 해요.'}
            </p>
            <p className="set-desc">
              지금: <b>{(e === 'fish' ? v.choice.fishVoiceId : v.choice.elevenVoiceId) ?? (e === 'fish' ? 'Fish 기본 목소리' : '아직 안 고름')}</b>
            </p>
            {list?.engine === e && list.note && <p className="set-desc">{list.note}</p>}
          </div>
          <div className="set-control">
            <button disabled={!v.keys[e]} onClick={() => void loadList(e)}>
              목록 불러오기
            </button>
            {list?.engine === e && list.voices.length > 0 && (
              <select aria-label="목소리 목록" value={(e === 'fish' ? v.choice.fishVoiceId : v.choice.elevenVoiceId) ?? ''} onChange={(ev) => void put('/api/voice/choice', e === 'fish' ? { fishVoiceId: ev.target.value || null } : { elevenVoiceId: ev.target.value || null })}>
                <option value="">{e === 'fish' ? '(Fish 기본 목소리)' : '(고르기)'}</option>
                {list.voices.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
            <div className="set-inline">
              <input aria-label="목소리 ID 직접 넣기" placeholder="목소리 ID" value={manual} onChange={(ev) => setManual(ev.target.value)} />
              <button disabled={!manual.trim()} onClick={() => (void put('/api/voice/choice', e === 'fish' ? { fishVoiceId: manual.trim() } : { elevenVoiceId: manual.trim() }), setManual(''))}>
                넣기
              </button>
            </div>
            <button disabled={!v.ready.ok || playing !== null} onClick={() => void preview(e)}>
              {playing ? '읽는 중…' : '▶ 미리 듣기(그 서비스 사용량이 들어요)'}
            </button>
          </div>
        </div>
      )}
      {msg && <p className={`status small ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</p>}
    </section>
  );
}
