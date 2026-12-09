-- 포인트 글꼴(2026-12-09): 손글씨 시안(줄노트 · 스크랩북 · 체크리스트)의 짧은 장식에만 쓰는 글꼴 두 칸.
-- accent_font = 한글 손글씨(동그라미 옆 한마디 · 사진 설명), script_font = 영문 필기체(아이디 · note 같은 고정 영문).
-- 둘 다 server/src/brand/fonts.ts 의 id, 안 골랐으면 NULL(시안이 기본값 — 나눔손글씨 펜 · Caveat — 으로 그린다)
ALTER TABLE brand_kit_selections ADD COLUMN accent_font TEXT;
ALTER TABLE brand_kit_selections ADD COLUMN script_font TEXT;
