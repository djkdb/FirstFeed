// 팔레트를 색 코드(글자)로 고칠 때 쓰는 도우미 — 사용자 2026-12-10 「카드뉴스 팔레트 만들 때도 텍스트로 수정할 수 있게」.
// 저장 규칙(#RRGGBB · 글자/배경 명암비)은 서버(server/src/brand/routes.ts)가 다시 본다. 여기는 입력을 그 모양으로 맞추고 미리 보여 주기만.

export const PALETTE_ROLES = [
  ['primary', '주색'],
  ['secondary', '보조색'],
  ['accent', '강조색'],
  ['background', '배경'],
  ['text', '글자'],
] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number][0];
export type PaletteColors = Record<PaletteRole, string>;

/** 「#0e1116」 · 「0E1116」 · 「#abc」 → 「#0E1116」 꼴. 색 코드가 아니면 null */
export function parseHex(raw: string): string | null {
  const s = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(s)) return `#${[...s].map((ch) => ch + ch).join('').toUpperCase()}`;
  return null;
}

const ROLE_WORDS: Array<[PaletteRole, RegExp]> = [
  ['primary', /주색|primary|메인/i],
  ['secondary', /보조|secondary/i],
  ['accent', /강조|포인트|accent/i],
  ['background', /배경|background|bg/i],
  ['text', /글자|글씨|텍스트|text/i],
];

/**
 * 붙여 넣은 글에서 색 코드를 꺼낸다. 줄에 역할 이름(「배경: #fff」)이 있으면 그 칸에,
 * 없으면 주색 · 보조색 · 강조색 · 배경 · 글자 순서로 채운다. 못 찾은 칸은 비워 둔다(지어 채우지 않음)
 */
export function parsePaste(text: string): Partial<PaletteColors> {
  const out: Partial<PaletteColors> = {};
  const loose: string[] = [];
  for (const line of text.split(/\n|;/)) {
    const named = ROLE_WORDS.find(([, re]) => re.test(line))?.[0];
    // # 없는 세 자리(「222」)는 보통 숫자와 헷갈려서, 역할 이름이 있는 줄에서만 색으로 읽는다
    const pattern = named ? /#?\b[0-9a-fA-F]{6}\b|#?\b[0-9a-fA-F]{3}\b/g : /#?\b[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
    const codes = [...line.matchAll(pattern)].map((m) => parseHex(m[0])).filter((c): c is string => c !== null);
    if (codes.length === 0) continue;
    const role = codes.length === 1 ? named : undefined;
    if (role && !out[role]) out[role] = codes[0]!;
    else loose.push(...codes);
  }
  for (const [role] of PALETTE_ROLES) {
    if (out[role] || loose.length === 0) continue;
    out[role] = loose.shift()!;
  }
  return out;
}

/** WCAG 명암비 — 서버 limits.ts 와 같은 식 */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}
