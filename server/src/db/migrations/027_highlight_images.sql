-- 하이라이트 커버 그림(FR-BR-4 · 2026-11-30): 하이라이트 이름(축 이름) → 올린 그림 파일 이름. JSON 객체, 없으면 NULL(= 아직 안 올림)
-- 그림 자체는 프로필 사진과 같은 brand-assets 폴더에 둔다
ALTER TABLE brand_kit_selections ADD COLUMN highlight_images_json TEXT;
