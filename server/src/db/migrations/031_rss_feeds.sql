-- 소재 찾기 · RSS 피드(사용자 요청 2026-12-09 「rss도」, PRD FR-DS-3 일부를 앞당김).
-- 사용자가 넣은 피드 주소만 — 글은 저장하지 않고 「새 글 불러오기」 때마다 받아 온다(오래된 사본이 원문 행세를 하지 않게)
CREATE TABLE rss_feeds (
  id          INTEGER PRIMARY KEY,
  brand_id    INTEGER NOT NULL REFERENCES brands(id),
  url         TEXT NOT NULL,
  title       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (brand_id, url)
);
