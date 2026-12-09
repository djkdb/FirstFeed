-- 마무리(CTA) 카드 그림 바탕(시안 F) — 카드뉴스의 캐릭터는 표지 · 마무리 배경에만(사용자 결정 2026-12-09).
-- 표지 그림(cover_image)과 같은 모양: data/brand-assets 안 파일 이름, 없으면 NULL
ALTER TABLE card_sets ADD COLUMN closing_image TEXT;
