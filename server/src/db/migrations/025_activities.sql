-- 대외활동 · 협찬 (FR-OP-1·2·4·5 · 결정 2026-11-30, 계획 docs/service/대외활동-계획.md)
-- 모르는 칸은 NULL(PRD 5장). 날짜는 YYYY-MM-DD 달력 날짜(그 지역 날짜 — 시간대 변환 없이 사람이 읽은 그대로)

-- 활동 하나 = 서포터즈 · 기자단 · 협찬 하나. 색은 브랜드 팔레트 칸 이름(primary 등) — 팔레트를 바꾸면 따라간다
CREATE TABLE activities (
  id          INTEGER PRIMARY KEY,
  brand_id    INTEGER NOT NULL REFERENCES brands(id),
  name        TEXT NOT NULL,
  org         TEXT,
  starts_on   TEXT,
  ends_on     TEXT,
  contact     TEXT,
  -- 필수 표기(해시태그 · 협찬 문구 · 계정 태그) 여러 줄 — JSON 글 배열
  marks_json  TEXT NOT NULL DEFAULT '[]',
  color       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX activities_brand ON activities(brand_id, id);

-- 공지 하나. body 가 할 일을 뽑는 원문이다. 캡처는 AI 가 읽은 글을 사용자가 확인해야(confirmed_at) 원문이 된다 —
-- 붙여넣기는 사용자가 직접 넣은 글이라 넣는 순간 확인됨. written_on 은 공지 작성일(상대 날짜 「내일」을 풀 기준, 모르면 NULL)
CREATE TABLE activity_notices (
  id            INTEGER PRIMARY KEY,
  activity_id   INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  body          TEXT NOT NULL,
  written_on    TEXT,
  source        TEXT NOT NULL CHECK (source IN ('paste', 'capture')),
  image_file    TEXT,
  confirmed_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX activity_notices_activity ON activity_notices(activity_id, id);

-- 할 일 하나. *_quote 는 공지 원문 조각(코드가 원문에 있는지 확인한 것만). 마감 날짜는 코드가 deadline_quote 에서 읽은 것 —
-- 못 읽으면 deadline_on NULL(「마감 확인 필요」). checked_at NULL = 「확인 전」(사람이 원문 인용을 보고 확인해야 확인됨).
-- 사용자가 직접 넣거나 고친 할 일은 notice_id 가 없거나 edited = 1 이고, 그때 인용은 비울 수 있다
CREATE TABLE activity_tasks (
  id                 INTEGER PRIMARY KEY,
  activity_id        INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  notice_id          INTEGER REFERENCES activity_notices(id) ON DELETE SET NULL,
  title              TEXT NOT NULL,
  deadline_on        TEXT,
  deadline_time      TEXT,
  deadline_quote     TEXT,
  deadline_how       TEXT CHECK (deadline_how IN ('absolute', 'relative', 'user')),
  deliverable        TEXT,
  deliverable_quote  TEXT,
  format             TEXT,
  format_quote       TEXT,
  -- 필수 표기 [{text, quote}] — 공지에 적힌 이 할 일만의 표기
  marks_json         TEXT NOT NULL DEFAULT '[]',
  link               TEXT,
  link_quote         TEXT,
  checked_at         TEXT,
  edited             INTEGER NOT NULL DEFAULT 0,
  done_at            TEXT,
  job_id             TEXT,
  created_at         TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX activity_tasks_activity ON activity_tasks(activity_id, id);
CREATE INDEX activity_tasks_deadline ON activity_tasks(deadline_on);
