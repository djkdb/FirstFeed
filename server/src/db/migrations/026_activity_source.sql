-- 활동을 채운 공고 주소(결정 2026-11-30 · 공고 찾아 채우기). 사람이 나중에 다시 열어 보려고 — 모르면 NULL
ALTER TABLE activities ADD COLUMN source_url TEXT;
