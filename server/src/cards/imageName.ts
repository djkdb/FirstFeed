// 카드 그림 파일 이름을 화면 카드 번호에 맞춘다 — AI 가 본문 순서로 「card-03」이라 지어 「4번 카드」 아래 보이는 일이 있었다(사용자 시뮬레이션 2026-11-09).
// 저장된 이름은 그대로 두고 보일 때 · 업로드 폴더에 쓸 때만 바꾼다(화면 · 영상 = 같은 함수)
export function cardImageName(idx: number, filename: string): string {
  const no = String(idx + 1).padStart(2, '0');
  const rest = filename.replace(/^card-\d+-?/, '');
  return `card-${no}${rest && rest !== '.png' ? `-${rest.replace(/^-/, '')}` : '.png'}`;
}

/**
 * 계정 캐릭터의 고정 설명을 앞에 붙인 프롬프트 — 그림 도구는 캐릭터 이름만으로는 생김새를 모른다.
 * 프롬프트가 캐릭터 이름을 부를 때만 붙인다: 카드뉴스의 캐릭터는 표지 · 마무리 배경에만(2026-12-09) — 본문 그림 프롬프트에 붙이면 캐릭터가 다시 끼어든다.
 * 옛 세트(card_body v3)의 본문 그림은 이름을 불러서 그대로 붙는다
 */
export function withCharacter(prompt: string, character: { name: string; dna: string } | null): string {
  if (!character || !new RegExp(`\\b${character.name}\\b`).test(prompt)) return prompt;
  return `${character.name}: ${character.dna} ${prompt}`;
}

/** 카드뉴스 배경 그림 파일 이름 — 표지(01) · 마무리(끝 번호) */
export const cardBackgroundName = (idx: number, kind: 'cover' | 'closing') => `card-${String(idx + 1).padStart(2, '0')}-${kind}-bg.png`;

/**
 * 고른 브랜드 팔레트 색을 그림 프롬프트 끝에 붙인다(2026-12-09 — 처음 쓰는 사람으로 뽑아 보니 프로필 · 하이라이트 그림이
 * 팔레트(민트 · 초록 · 주황)와 상관없는 남색 · 파랑으로 나왔다). 시각 후보는 팔레트와 프롬프트를 한 번에 내고 사용자는 팔레트를 그 뒤에 고르므로
 * 프롬프트가 색을 모른다 — 보일 때 · 복사할 때 코드가 붙인다. 이미 색 코드(#RRGGBB)가 든 프롬프트는 그대로
 */
export function withPalette(prompt: string, colors: { primary: string; secondary: string; accent: string; background: string; text: string } | null): string {
  if (!colors || /#[0-9a-f]{6}\b/i.test(prompt)) return prompt;
  return `${prompt.trim().replace(/[.\s]*$/, '')}. Use only this brand color palette: background ${colors.background}, main ${colors.primary}, light ${colors.secondary}, accent ${colors.accent}, dark details ${colors.text}.`;
}

