// 발표 자료의 숫자 — 한 곳. 장마다 이것만 읽는다. 발표 직전에 다시 세서 여기만 고친다.
// 지어내지 않는다: 확인한 숫자만 confirmed: true. false 면 화면에 「예상」 표시가 붙는다.
export const NUMBERS = {
  // 인스타 @zun_it_ 팔로워 — 발표일에 Metricool(또는 인스타 앱)로 본 실제 숫자로 바꾸고 confirmed: true, asOf 에 날짜.
  // 지금 값 6,000 은 운영자 예상(2026-12-02 사용자 말). 마지막 확인은 「5,000명 넘음」(2026-11-30, insta_auto notes/5000명_기념_초안.md)
  followers: { value: 6000, confirmed: false, asOf: '발표일', how: 'Metricool · 인스타 @zun_it_' },
  // 첫 게시물(insta_auto notes/5000명_기념_초안.md — Metricool 2026-11-30 조회)
  firstPost: '2026-08-01',
  // 쌓이는 큐브 한 칸이 몇 명인가(그림 표시용 — 큐브 수 = 팔로워 ÷ 이 값, 반올림)
  perCube: 500,

  // 만든 과정 — 셈 명령은 장 안에 같이 보인다
  commits: { value: 491, asOf: '2026-12-02', how: 'git rev-list --count HEAD' },
  devlog: { value: 62, asOf: '2026-12-02', how: 'ls docs/devlog/2026-*.md' },
  errors: { value: 34, asOf: '2026-12-02', how: 'docs/errors.md 의 항목 수' },

  // 범위(docs/process/status.md 우선순위별 집계) — M 은 중간 평가까지의 필수
  mustDone: { value: 19, total: 21, asOf: '2026-11-30', how: 'docs/process/status.md' },
  frDone: { value: 33, total: 77, asOf: '2026-11-30', how: 'docs/process/status.md' },

  // 트러블슈팅 사례 1(docs/contest/트러블슈팅-사례.md)
  caseSeconds: 4172,
  caseLimit: 360,
};
