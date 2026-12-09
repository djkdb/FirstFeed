-- 그림 스타일(2026-12-09): 브랜드가 고른 스타일 id 목록(JSON 배열, 3개까지 · 첫 번째가 기본). 없으면 NULL(= 아직 안 고름)
-- 스타일 표는 코드(server/src/brand/artStyle.ts)에 있다 — 여기에는 id 만
ALTER TABLE brand_kit_selections ADD COLUMN art_styles_json TEXT;
