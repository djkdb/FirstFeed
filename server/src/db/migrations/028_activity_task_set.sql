-- 대외활동 할 일 → 카드 세트(FR-OP-6 원고로 바로 · 2026-11-30): 그 할 일로 만든 세트. 업로드 준비 때 필수 표기 검사(FR-PB-3)가 이 연결로 표기를 찾는다
-- 세트를 지우면 연결만 비운다
ALTER TABLE activity_tasks ADD COLUMN set_id INTEGER REFERENCES card_sets(id) ON DELETE SET NULL;
