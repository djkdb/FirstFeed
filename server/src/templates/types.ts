// 템플릿(FR-TP) 모양. 시안 하나 = 카드 표지·본문·마무리(1080×1350) + 릴스 표지(1080×1920) 네 틀.
export type FrameKind = 'cover' | 'body' | 'closing' | 'reel_cover';

export interface BrandLook {
  palette: { name?: string; primary: string; secondary: string; accent: string; background: string; text: string };
  /** brand/fonts.ts 의 id */
  titleFont: string;
  bodyFont: string;
  /** 포인트 손글씨(한글) · 영문 필기체 id — 손글씨 시안만 쓴다. 이 칸이 생기기 전에 고정한 판에는 없다(시안 기본값) */
  accentFont?: string | null;
  scriptFont?: string | null;
  handle: string | null;
  displayName: string | null;
  /** 렌더링 페이지에서 쓸 주소(data: 주소). 없으면 글자형 */
  profileImage: string | null;
}

// 글에는 **강조** 와 줄바꿈(\n = 단락)만 쓴다 — 템플릿이 HTML 로 바꾼다
export interface CoverContent {
  kind: 'cover';
  headline: string;
  sub?: string | null;
  chip?: string | null;
}
export interface BodyContent {
  kind: 'body';
  title: string;
  text: string;
  page: number;
  total: number;
  chip?: string | null;
  /** 소재 원문에 있던 출처(주소의 도메인 · @아이디) — 출처 상자가 있는 시안(R)만 그린다. 없으면 칸이 없다 */
  source?: string | null;
}
export interface ClosingContent {
  kind: 'closing';
  headline: string;
  sub?: string | null;
}
export interface ReelCoverContent {
  kind: 'reel_cover';
  headline: string;
  chip?: string | null;
}
export type FrameContent = CoverContent | BodyContent | ClosingContent | ReelCoverContent;

export const FRAME_SIZE: Record<FrameKind, { width: number; height: number; safe: 'feed' | 'reel' | null }> = {
  // 격자에 보이는 것은 표지·릴스 표지뿐이라 안전 영역(격자 자르기)은 그 둘에만 건다
  cover: { width: 1080, height: 1350, safe: 'feed' },
  body: { width: 1080, height: 1350, safe: null },
  closing: { width: 1080, height: 1350, safe: null },
  reel_cover: { width: 1080, height: 1920, safe: 'reel' },
};

/**
 * 그림 옵션. 표지 · 릴스 표지: 그림 바탕 시안(F)만 — 바탕 그림(data: 주소)과 글자 뒤 어두운 띠의 진하기(0~1).
 * 본문: 사진 칸이 있는 시안(bodyPhoto)만 — 사진 칸에 넣을 그림. 그 밖의 시안은 무시한다
 */
export interface PhotoOpts {
  background?: string | null;
  shade?: number;
  /**
   * 그림 위 글자 모양: dark = 어두운 띠 + 흰 글자(지금까지) · light = 밝은 막 + 팔레트의 어두운 글자.
   * 밝은 그림(캐릭터 배경처럼 옅은 바탕)에 어두운 띠를 70% 깔면 카드가 탁한 회색이 됐다(2026-12-09 실제 캐릭터 배경으로 확인)
   */
  mode?: 'dark' | 'light';
}

export const DRAFT_IDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'] as const;
export type DraftId = (typeof DRAFT_IDS)[number];

export interface Draft {
  id: DraftId;
  name: string;
  description: string;
  /** 본문 카드에 사진 칸이 있는가 (결정 2026-11-19) — 사진이 없으면 글만 있는 모양으로 그린다 */
  bodyPhoto?: boolean;
  /** 표지 · 릴스 표지가 그림 바탕인가(시안 F · F 표지를 쓰는 R) — 「표지 그림 올리기」 · 30일 격자 그림이 이 시안에서만 된다. 마무리 그림은 F 만 */
  photoCover?: boolean;
  /** scale: 넘칠 때 글자 크기를 줄이는 비율 (1 = 원래 크기) */
  html(look: BrandLook, content: FrameContent, scale: number, photo?: PhotoOpts): string;
}
