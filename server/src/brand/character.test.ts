// 개성 캐릭터 프롬프트 기계(2026-11-08): 조립 · 반영 확인 · 규칙 · 추천(가짜 AI) · 저장 · 계정 캐릭터로 쓰기
import { describe, expect, it } from 'vitest';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider } from '../ai/testing/fake-provider.ts';
import { createApp } from '../app.ts';
import { openDb } from '../db/index.ts';
import { saveProfileVersion } from '../identity/store.ts';
import type { ProfileContent } from '../identity/model.ts';
import { CHARACTER_OPTIONS, characterIssues, characterPrompts, defaultCharacter, normalizeCharacter, hasHair, type CharacterSpec } from './character.ts';
import { presenceFor } from './characterStore.ts';
import { saveSelection } from './store.ts';
import { cardPeopleRule, imagePromptIssues } from './visual.ts';

const palette = { primary: '#10b981', secondary: '#1e293b', accent: '#fde047', background: '#0b1220', text: '#e2e8f0' };
const H = { host: 'localhost:4317', 'content-type': 'application/json' };

describe('캐릭터 프롬프트 조립', () => {
  it('고른 값이 모두 프롬프트에 들어간다(반영 확인) · 이름은 프롬프트에 넣지 않는다', () => {
    const s: CharacterSpec = { ...defaultCharacter(), name: 'Coco', accessories: ['laptop', 'headphones'], extra: 'tiny star on the hoodie' };
    const p = characterPrompts(s, palette);
    for (const part of p.parts.filter((x) => x.phrase)) expect(p.main).toContain(part.phrase);
    expect(p.main).toContain('#10b981');
    expect(p.main).not.toContain('Coco');
    expect(p.sheet).toContain(p.dna);
    expect(p.dna).not.toMatch(/waving|plain solid/); // 고정 설명에는 포즈 · 배경이 없다
  });
  it('어떤 조합이든 만든 프롬프트는 카드 그림 규칙(실사 사람 · 사진 표현 · 실존 인물 · no text)을 통과한다', () => {
    const C = CHARACTER_OPTIONS;
    for (const kind of C.kind) {
      for (const species of C.species[kind.id as CharacterSpec['kind']]) {
        for (const style of C.style) {
          const s: CharacterSpec = { ...defaultCharacter(), kind: kind.id as CharacterSpec['kind'], species: species.id, style: style.id, hair: hasHair(kind.id) ? 'curly' : 'none', look: hasHair(kind.id) ? 'feminine' : 'any' };
          const p = characterPrompts(s, palette);
          for (const text of [p.main, p.sheet]) {
            const codes = imagePromptIssues('x', { prompt: text, filename: 'character.png' }, [], 'illustrated')
              .map((i) => i.code)
              // 머리 모양 같은 생김새는 사용자가 고른 것이라 이 기계에서는 허용(카드 그림의 「지어낸 외모」 규칙과 다른 경우)
              .filter((c) => c !== 'prompt_age_appearance');
            expect(codes, `${kind.id}/${species.id}/${style.id}`).toEqual([]);
          }
        }
      }
    }
  });
});

describe('캐릭터 규칙', () => {
  const codes = (p: Partial<CharacterSpec>) => characterIssues({ ...defaultCharacter(), name: 'Coco', ...p }).map((i) => `${i.level}:${i.code}`);
  it('사진 표현 · 작가 화풍 · 실존 인물 이름 · 민감한 말 · 한글은 덧붙인 말에 쓸 수 없다', () => {
    expect(codes({ extra: 'photorealistic fur' })).toContain('error:extra_photo');
    expect(codes({ extra: 'in the style of a famous painter' })).toContain('error:extra_named');
    expect(codes({ extra: 'looks like Steve Jobs' })).toContain('error:extra_named');
    expect(codes({ extra: 'sexy pose' })).toContain('error:extra_sensitive');
    expect(codes({ extra: '별무늬 후드' })).toContain('error:extra_not_english');
    expect(codes({ extra: 'tiny star on the hoodie' })).toEqual([]);
  });
  it('이름은 영문 한 낱말 · 소품 · 성격은 2개까지', () => {
    expect(codes({ name: '코코' })).toContain('error:bad_name');
    expect(codes({ name: 'Coco Bean' })).toContain('error:bad_name');
    expect(codes({ accessories: ['laptop', 'cap', 'book'] })).toContain('error:too_many_accessories');
    expect(codes({ name: '' })).toEqual(['warn:no_name']);
  });
});

const sugg = (over: Record<string, unknown> = {}) => ({
  name: 'Coco',
  concept: '노트북을 든 호기심 많은 고양이',
  why: '만든 것을 보여 주는 축에 맞춰',
  kind: 'animal',
  species: 'cat',
  style: 'flat',
  line: 'clean',
  shading: 'cel',
  eyes: 'round',
  hair: 'none',
  marking: 'blush',
  outfit: 'hoodie',
  accessories: ['laptop'],
  personality: ['curious'],
  expression: 'smile',
  pose: 'wave',
  body_color: 'primary',
  accent_color: 'accent',
  ...over,
});

const profile: ProfileContent = {
  accountLine: 'AI 도구를 직접 써 보고 정리하는 계정',
  accountLineOrigin: 'interview',
  audience: 'AI 를 막 시작한 학생',
  audienceOrigin: 'interview',
  pillars: [{ id: 'p1', name: '써 본 도구', description: '직접 써 본 AI 도구', evidence: [], origin: 'interview', expiresAt: null }],
  dropped: [],
  voiceRules: [{ text: '쉽게 말한다', origin: 'interview', expiresAt: null }],
  avoid: [],
  unknown: [],
  presence: { text: '안 한다', source: 'S6', origin: 'interview' },
};

describe('캐릭터 추천 · 저장 · 계정 캐릭터로 쓰기(API)', () => {
  it('추천: 표 밖 · 종류에 안 맞는 값 · 겹치는 후보는 재작성, 통과한 3안만', async () => {
    const db = openDb(':memory:');
    saveSelection(db, 1, null, { palette: { name: '시험', colors: palette, why: '' }, titleFont: 'suit', bodyFont: 'pretendard', handle: 'test.id' });
    saveProfileVersion(db, 1, profile, { reason: 'interview', sessionId: null, basedOn: null, jobId: null, activate: true });
    const bad = { candidates: [sugg(), sugg({ name: 'Mochi' }), sugg({ name: 'Bolt', kind: 'object', species: 'cat' })] };
    const good = { candidates: [sugg(), sugg({ name: 'Mochi', species: 'rabbit', style: 'neon3d', motifs: ['code'] }), sugg({ name: 'Bolt', kind: 'object', species: 'robot', style: 'pixel' })] };
    const provider = new FakeProvider([{ structured: bad }, { structured: good }]);
    const app = createApp({ db, ai: new AiService({ db, provider }) });
    const { jobId } = (await (await app.request('/api/brand/characters/suggest', { method: 'POST', headers: H })).json()) as { jobId: string };
    let job: { phase: string; result: { candidates: unknown[]; rewrites: number } | null } = { phase: 'running', result: null };
    for (let i = 0; i < 50 && job.phase === 'running'; i++) {
      await new Promise((r) => setTimeout(r, 20));
      job = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as typeof job;
    }
    expect(job.phase).toBe('done');
    expect(job.result!.candidates).toHaveLength(3);
    expect(job.result!.rewrites).toBe(1);
    expect(provider.calls[1]!.prompt).toMatch(/species_kind|same_candidate/);
    expect(provider.calls[0]!.prompt).toContain('cat(고양이)'); // 선택지 표가 프롬프트에
  });
  it('저장 → 계정 캐릭터로 쓰기: 프로필 새 판의 「보여 주는 방식」이 캐릭터가 되고 카드 그림 규칙이 캐릭터로 바뀐다', async () => {
    const db = openDb(':memory:');
    saveProfileVersion(db, 1, profile, { reason: 'interview', sessionId: null, basedOn: null, jobId: null, activate: true });
    const app = createApp({ db, ai: new AiService({ db, provider: new FakeProvider([]) }) });
    const noName = await app.request('/api/brand/characters', { method: 'POST', headers: H, body: JSON.stringify({ spec: { ...defaultCharacter(), name: '' } }) });
    expect(noName.status).toBe(400);
    const badExtra = await app.request('/api/brand/characters', { method: 'POST', headers: H, body: JSON.stringify({ spec: { ...defaultCharacter(), name: 'Coco', extra: 'cinematic photo' } }) });
    expect(badExtra.status).toBe(400);
    const r = (await (await app.request('/api/brand/characters', { method: 'POST', headers: H, body: JSON.stringify({ spec: { ...defaultCharacter(), name: 'Coco' } }) })).json()) as { id: number };
    const used = (await (await app.request(`/api/brand/characters/${r.id}/use`, { method: 'POST', headers: H })).json()) as { profileId: number };
    expect(used.profileId).toBeGreaterThan(0);
    const brand = (await (await app.request('/api/brand', { headers: H })).json()) as { activeProfile: { presence: string } };
    expect(brand.activeProfile.presence).toBe(`${presenceFor('Coco')} · 사진은 안 한다`);
    expect(cardPeopleRule(brand.activeProfile.presence)).toBe('character');
  });
});

describe('계정 캐릭터로 쓰기 — 원래 보여 주는 방식을 남긴다', () => {
  it('촬영 방식은 뒤에 남기고, 다른 캐릭터로 바꾸면 캐릭터 부분만 바뀐다 · 100자를 넘지 않는다', async () => {
    const { presenceWithCharacter } = await import('./characterStore.ts');
    const a = presenceWithCharacter('Puff', '일부만(손·뒷모습) — 손이랑 컵만 나오게');
    expect(a).toBe(`${presenceFor('Puff')} · 사진은 일부만(손·뒷모습) — 손이랑 컵만 나오게`);
    expect(cardPeopleRule(a)).toBe('character');
    expect(presenceWithCharacter('Mochi', a)).toBe(`${presenceFor('Mochi')} · 사진은 일부만(손·뒷모습) — 손이랑 컵만 나오게`);
    expect([...presenceWithCharacter('Puff', '가'.repeat(200))].length).toBeLessThanOrEqual(100);
    expect(presenceWithCharacter('Puff', null)).toBe(presenceFor('Puff'));
  });
});

describe('그림 스타일 · 상징 · 새긴 글자 · 프로필 사진용(2026-12-09)', () => {
  it('3D 스타일은 선 · 채색 구절을 넣지 않고 「입체 캐릭터」로 끝난다 · 2D 는 그대로', () => {
    const d3 = characterPrompts({ ...defaultCharacter(), style: 'neon3d', line: 'bold', shading: 'grain' }, palette);
    expect(d3.main).not.toMatch(/thick bold outlines|paper grain/);
    expect(d3.main).toContain('Stylized 3D character');
    expect(d3.main).toContain(`${palette.primary} neon rim light`);
    const d2 = characterPrompts({ ...defaultCharacter(), style: 'flat', line: 'bold' }, palette);
    expect(d2.main).toContain('thick bold outlines');
    expect(d2.main).toContain('Illustrated character');
  });
  it('바탕을 「스타일에 맞춘 바탕」으로 두면 스타일의 바탕 하나만 — 어두운 스타일은 팔레트의 어두운 칸', () => {
    const light = { ...palette, background: '#f7f9ff', text: '#1a1f36' };
    const p = characterPrompts({ ...defaultCharacter(), style: 'neon3d', background: 'style' }, light);
    expect(p.main).toContain('deep dark #1a1f36 background');
    expect(p.main).not.toContain('plain solid');
    const plain = characterPrompts({ ...defaultCharacter(), style: 'neon3d', background: 'plain' }, light);
    expect(plain.main).toContain('a plain solid #f7f9ff background');
    expect(plain.main).not.toContain('deep dark');
  });
  it('상징 · 새긴 글자는 한 장 · 고정 설명 모두에 들어가고, 글자가 있으면 「그 밖의 글자 없음」', () => {
    const p = characterPrompts({ ...defaultCharacter(), motifs: ['code', 'cloud'], printText: 'ZUN' }, palette);
    for (const t of [p.main, p.dna]) {
      expect(t).toContain('code bracket </> symbols and cloud icons');
      expect(t).toContain('the letters "ZUN" printed boldly on the front of its outfit');
    }
    expect(p.main).toContain('no other text or letters besides "ZUN"');
    expect(p.main).not.toMatch(/no text, no letters/);
  });
  it('새긴 글자 · 상징 규칙', () => {
    const codes = (over: Partial<CharacterSpec>) => characterIssues({ ...defaultCharacter(), name: 'Coco', ...over }).map((i) => i.code);
    expect(codes({ printText: 'ZUN' })).toEqual([]);
    expect(codes({ printText: 'zun' })).toContain('bad_print_text');
    expect(codes({ printText: 'TOOLONGTEXT' })).toContain('bad_print_text');
    expect(codes({ printText: '준' })).toContain('bad_print_text');
    expect(codes({ motifs: ['code', 'cloud', 'music'] })).toContain('too_many_motifs');
    expect(codes({ style: 'nope' })).toContain('bad_style');
  });
  it('프로필 사진용: 1:1 · 1080x1080 · 원 안 가운데 상반신 · 고정 설명 포함', () => {
    const p = characterPrompts({ ...defaultCharacter(), style: 'neon3d' }, palette);
    expect(p.profile).toContain(p.dna);
    expect(p.profile).toMatch(/1:1.*1080x1080/);
    expect(p.profile).toContain('small circular crop');
    expect(p.profile).not.toContain('full body visible');
  });
  it('카드뉴스 배경: 표지 · 마무리만, 글 자리를 비우고 카드 그림 규칙(4:5 · 1080x1350 · no text)을 지킨다', () => {
    for (const printText of ['', 'ZUN']) {
      const p = characterPrompts({ ...defaultCharacter(), style: 'flat', printText }, palette);
      for (const x of [p.cardCover, p.cardClosing]) {
        expect(x).toContain(p.dna);
        expect(x).toMatch(/4:5/);
        expect(x).toContain('1080x1350');
        expect(x).toMatch(/\bno text\b/);
        expect(x).not.toMatch(/[가-힣]/);
      }
      expect(p.cardCover).toMatch(/lower-left half calm/);
      expect(p.cardClosing).toMatch(/center, the upper part/);
    }
  });
  it('저장해 둔 옛 캐릭터(상징 · 글자 칸 없음 · 옛 그림체 id)도 읽는다', () => {
    const old = { ...defaultCharacter(), style: 'watercolor' } as Partial<CharacterSpec>;
    delete old.motifs;
    delete old.printText;
    const n = normalizeCharacter(old);
    expect(n.style).toBe('storybook');
    expect(n.motifs).toEqual([]);
    expect(n.printText).toBe('');
    expect(characterIssues({ ...n, name: 'Coco' })).toEqual([]);
    expect(normalizeCharacter({ style: 'gone' }).style).toBe('flat');
  });
});

describe('캐릭터 종류(2026-12-09 사용자 「사람 · 애니 캐릭터 · 동물 등등」)', () => {
  it('사람 · 애니는 머리 · 인상을, 나머지는 무늬를 넣는다 — 인상은 고르지 않으면 넣지 않는다', () => {
    const anime = characterPrompts({ ...defaultCharacter(), kind: 'anime', species: 'slender', hair: 'long', look: 'masculine' }, palette);
    expect(anime.main).toContain('an original anime-style illustrated character');
    expect(anime.main).toContain('with tall slender anime proportions');
    expect(anime.main).toContain('long straight hair');
    expect(anime.main).toContain('a masculine look');
    expect(anime.main).not.toContain('rosy cheek blush'); // 무늬는 사람 · 애니에 안 들어간다
    const human = characterPrompts({ ...defaultCharacter(), kind: 'human', species: 'full', hair: 'short', look: 'any' }, palette);
    expect(human.main).not.toMatch(/feminine|masculine|androgynous/);
    const robot = characterPrompts({ ...defaultCharacter(), kind: 'robot', species: 'screen' }, palette);
    expect(robot.main).toContain('shaped like a robot with a screen face');
    expect(robot.main).toContain('rosy cheek blush');
  });
  it('옛 캐릭터(인상 칸 없음)는 「정하지 않음」으로 읽는다', () => {
    const old = { ...defaultCharacter(), kind: 'human' as const, species: 'round' } as Partial<CharacterSpec>;
    delete old.look;
    expect(normalizeCharacter(old).look).toBe('any');
  });
});
