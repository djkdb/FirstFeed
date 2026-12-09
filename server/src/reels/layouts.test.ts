import { describe, expect, it } from 'vitest';
import { applyLayout, LAYOUT_IDS, LAYOUTS, placeTitles, REF_SAFE, sceneMarks } from './layouts.ts';
import { defaultTextStyle, estimateTextBox, newReelDoc, STYLE_PRESETS, type ReelDoc, type Scene, type TextClip } from './model.ts';
import { scriptToTimeline } from './scriptTimeline.ts';
import { toneBehind, textColor, titlePanel } from './textColor.ts';
import { contrast } from './color.ts';

const pal = { primary: '#3b5bdb', secondary: '#a5d8ff', accent: '#ffd43b', background: '#f8f9fa', text: '#212529' };
const text = (id: string, start: number, t: string, title: boolean): TextClip => ({
  id,
  start,
  duration: 60,
  text: t,
  subtitle: !title,
  style: { ...defaultTextStyle(), ...(title ? STYLE_PRESETS.title.style : {}) },
});
const scene = (id: string, start: number, name: string): Scene => ({ id, name, start, duration: 60, media: null, bg: null });
const docWith = (texts: TextClip[], scenes: Scene[] = []): ReelDoc => ({ ...newReelDoc('시험'), texts, scenes, original: {} });

describe('릴스 틀', () => {
  // 실제 릴스 3 의 글자 길이(훅 10자 · 제목 11자 · 자막 36자 = 세 줄)로 잰다 — 가림 값은 외부 참고값(미확인)
  const samples = [text('h', 0, '검색창에 뭘 쓰면?', true), text('t', 90, '모아 1.2 · 일주일', true), text('s', 90, '모아 1.2를 일주일 써 보니 회의록 찾을 때 제일 많이 쓴 기능이에요.', false)];
  it.each(LAYOUT_IDS)('%s: 훅 · 큰 제목 · 자막이 UI 가림 참고값 안쪽(위 270 · 아래 670 · 옆 65 · 오른쪽 아래 버튼 칸)', (id) => {
    const doc = applyLayout(docWith(samples), id);
    expect(doc.layout).toBe(id);
    for (const t of doc.texts) {
      const b = estimateTextBox(t);
      expect(b.y, `${t.id} 위`).toBeGreaterThanOrEqual(REF_SAFE.top);
      expect(b.y + b.h, `${t.id} 아래`).toBeLessThanOrEqual(REF_SAFE.bottom);
      expect(b.x, `${t.id} 왼쪽`).toBeGreaterThanOrEqual(REF_SAFE.side);
      expect(b.x + b.w, `${t.id} 오른쪽`).toBeLessThanOrEqual(1080 - REF_SAFE.side);
      if (b.y + b.h > REF_SAFE.rightCorner.y) expect(b.x + b.w, `${t.id} 버튼 칸`).toBeLessThanOrEqual(REF_SAFE.rightCorner.x);
    }
  });

  it('얼굴 버블 · 제목 띠 칸이 글자와 겹치지 않거나(버블) 띠 안에 제목이 앉는다(띠)', () => {
    const b = LAYOUTS.bubble.bubble!;
    for (const t of applyLayout(docWith(samples), 'bubble').texts) {
      const box = estimateTextBox(t);
      expect(box.x + box.w < b.cx - b.r || box.y > b.cy + b.r || box.y + box.h < b.cy - b.r, t.id).toBe(true);
    }
    const band = LAYOUTS.titlebar.band!;
    for (const t of applyLayout(docWith(samples), 'titlebar').texts.filter((x) => !x.subtitle)) {
      const box = estimateTextBox(t);
      expect(box.y).toBeGreaterThanOrEqual(band.y);
      expect(box.y + box.h).toBeLessThanOrEqual(band.y + band.h);
    }
  });

  it.each(['list', 'fix'] as const)('%s: 장면 표시가 두 줄 큰 제목과 겹치지 않는다', (id) => {
    const l = LAYOUTS[id];
    const t = applyLayout(docWith([text('t', 90, '"어제" 검색해 보기', true)]), id).texts[0]!;
    const b = estimateTextBox(t);
    // 번호 동그라미 150px · 칩 높이 약 96px(Reel.tsx MarkChip)
    const half = id === 'list' ? 75 : 48;
    expect(l.mark!.y + half).toBeLessThan(b.y);
    expect(l.mark!.y - half).toBeGreaterThanOrEqual(REF_SAFE.top);
  });

  it('제목 띠 위 글자는 띠 색 기준으로 고른 색 — 흰 글자 4.5:1', () => {
    const doc = applyLayout(docWith(samples), 'titlebar');
    const t = doc.texts.find((x) => x.id === 't')!;
    const behind = toneBehind(doc, t, pal);
    expect(behind).toBe(titlePanel(pal));
    expect(contrast(textColor(t, pal, behind), behind!)).toBeGreaterThanOrEqual(4.5);
  });

  it('틀 바꾸기는 큰 제목 · 자막 자리만 — 다른 글자 · 장면은 그대로, 기본으로 돌리면 기본 자리', () => {
    const other: TextClip = { ...text('o', 0, '@moa', false), subtitle: false, style: { ...defaultTextStyle(), preset: 'plain', x: 200, y: 300 } };
    const doc = docWith([...samples, other], [scene('a', 0, '1. 훅 · 화면')]);
    const moved = applyLayout(doc, 'bubble');
    expect(moved.texts.find((t) => t.id === 'o')).toEqual(other);
    expect(moved.scenes).toEqual(doc.scenes);
    expect(moved.texts.find((t) => t.id === 'h')!.style.x).toBe(LAYOUTS.bubble.hook.x);
    const back = applyLayout(moved, 'full');
    expect(back.texts.find((t) => t.id === 'h')!.style).toMatchObject({ x: 540, y: LAYOUTS.full.hook.y, size: 104 });
    expect(back.texts.find((t) => t.id === 't')!.style).toMatchObject({ y: 520, size: 120 });
  });

  it('장면 표시는 장면 이름의 비트로 — 번호는 「핵심」만 세고, ✕ 는 긴장, 전/후는 결과와 그 앞 장면', () => {
    const scenes = [scene('1', 0, '1. 훅 · 질문'), scene('2', 60, '2. 문제 · 헤맴'), scene('3', 120, '3. 핵심 · 검색'), scene('4', 180, '4. 핵심 · 필터'), scene('5', 240, '5. 결과 · 찾음'), scene('6', 300, '직접 넣은 장면')];
    const base = docWith([], scenes);
    expect([...sceneMarks({ ...base, layout: 'list' })]).toEqual([
      ['3', { kind: 'number', text: '1/2' }],
      ['4', { kind: 'number', text: '2/2' }],
    ]);
    const fix = sceneMarks({ ...base, layout: 'fix' });
    expect(fix.get('2')).toEqual({ kind: 'wrong', text: '✕ 흔한 실수' });
    expect(fix.get('5')!.kind).toBe('right');
    expect(fix.has('1') || fix.has('6')).toBe(false);
    expect([...sceneMarks({ ...base, layout: 'split' })]).toEqual([['5', { kind: 'split', before: '4' }]]);
    expect(sceneMarks(base).size).toBe(0);
  });

  it('「편집 화면에 넣기」는 고른 틀의 자리에 큰 제목을 둔다', () => {
    const doc = { ...newReelDoc('시험'), layout: 'titlebar' as const };
    const r = scriptToTimeline(doc, [{ say: '검색창에 뭘 쓰면 돼요?', on_screen: '검색창에 뭘 쓰면?' }, { say: '모아를 써 봤어요.', on_screen: '모아 · 일주일' }], { totalSeconds: 6 });
    const titles = r.doc.texts.filter((t) => !t.subtitle && t.style.preset === 'title');
    expect(titles.map((t) => t.style.y)).toEqual([LAYOUTS.titlebar.hook.y, LAYOUTS.titlebar.title.y]);
    expect(placeTitles(titles, LAYOUTS.full)[0]!.style.y).toBe(LAYOUTS.full.hook.y);
  });
});
