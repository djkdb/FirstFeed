-- 댓글 키워드 마무리(사용자 결정 2026-12-10 「직접 넣었을 때만」): 사용자가 적은 키워드 · 보낼 것.
-- 둘 다 있을 때만 마무리 카드 · 캡션 마지막 줄의 약속 문장을 코드가 만든다. cta_prev_closing = 덮기 전 마무리 원고(JSON) — 빼면 되돌린다
ALTER TABLE card_sets ADD COLUMN cta_keyword TEXT;
ALTER TABLE card_sets ADD COLUMN cta_offer TEXT;
ALTER TABLE card_sets ADD COLUMN cta_prev_closing TEXT;
