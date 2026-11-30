# 대외활동 할 일 뽑기 측정 — search-v1 (2026-11-30)

입력: `tests/fixtures/generated/activities/notices.json`(AI 생성) · 2회 · 프롬프트 task_extract v1 · 기준 오늘 2026-11-30
마감 날짜는 AI 가 아니라 코드(server/src/activities/dates.ts)가 AI 의 마감 인용에서 읽은 것. 정답은 사람이 정했다(fixture 의 expected).

(--only-lookup — 할 일 뽑기는 돌리지 않았다)

## 실제 웹 검색 — activity_search v1(검색 도구만, 페이지는 열지 않음)

후보 분류는 제목 · 주소만 보고 한 거친 표시(스크립트의 낱말 규칙). 맞는 공고인지는 사람이 열어 봐야 안다.

| 분류 | 후보 수 |
|---|---|
| 보도 · 기사로 보임 | 4 |
| 제목 없음 | 7 |
| 모집 공고로 보임 | 2 |

### 검색 1회 「LG 글로벌 챌린저」 — found · 12초 · 후보 1

- [보도 · 기사로 보임] LG 대학생 해외탐방 지원, ‘LG글로벌챌린저’ 선발 — `www.lg.co.kr` (붙여넣기)

### 검색 1회 「KB국민은행 대학생 홍보대사」 — found · 23초 · 후보 3

- [제목 없음] www.superookie.com — `www.superookie.com` (붙여넣기)
- [제목 없음] opcl.kr — `opcl.kr` (붙여넣기)
- [제목 없음] thinkyou.co.kr — `thinkyou.co.kr` (붙여넣기)

### 검색 1회 「한국관광공사 대학생 기자단」 — found · 13초 · 후보 1

- [모집 공고로 보임] 대한민국 구석구석 대학생 기자단 '트래블리더' 18기 모집 — `thinkyou.co.kr` (붙여넣기)

### 검색 2회 「LG 글로벌 챌린저」 — found · 13초 · 후보 3

- [보도 · 기사로 보임] LG 대학생 해외탐방 지원, ‘LG글로벌챌린저’ 선발 — `www.lg.co.kr` (붙여넣기)
- [보도 · 기사로 보임] LG, 대학생 해외탐방 프로그램 'LG글로벌챌린저' 시상식 개최 — `www.lg.co.kr` (붙여넣기)
- [제목 없음] thinkyou.co.kr — `thinkyou.co.kr` (붙여넣기)

### 검색 2회 「KB국민은행 대학생 홍보대사」 — found · 16초 · 후보 3

- [보도 · 기사로 보임] 2026년 06월 26일(금) — `www.insight.co.kr` (붙여넣기)
- [제목 없음] www.superookie.com — `www.superookie.com` (붙여넣기)
- [제목 없음] thinkyou.co.kr — `thinkyou.co.kr` (붙여넣기)

### 검색 2회 「한국관광공사 대학생 기자단」 — found · 14초 · 후보 2

- [모집 공고로 보임] 대한민국 구석구석 대학생 기자단 '트래블리더' 18기 모집 — `thinkyou.co.kr` (붙여넣기)
- [제목 없음] www.superookie.com — `www.superookie.com` (붙여넣기)
