// 발표 자료의 숫자 — 한 곳. 화면에 나오는 숫자는 지어내기 비교(8/27)와 4,172초뿐이다.
// 팔로워는 화면에 쓰지 않는다(사용자 2026-12-02 「인스타가 결과가 아니라, 하면서 겪은 고민과 경험을 녹여낸 것」) — 발표자 노트에서 말할 때만
// 지어내지 않는다: 확인한 숫자만 confirmed: true. false 면 화면에 「예상치」 표시가 붙는다.
export const NUMBERS = {
  // 인스타 @zun_it_ 팔로워 — 발표일에 Metricool(또는 인스타 앱)로 본 실제 숫자로 바꾸고 confirmed: true, asOf 에 날짜.
  // 지금 값 6,000 은 운영자 예상(2026-12-02 사용자 말). 마지막 확인은 「5,000명 넘음」(2026-11-30, insta_auto notes/5000명_기념_초안.md)
  followers: { value: 6000, confirmed: false, asOf: '발표일' },
  // 첫 게시물(insta_auto notes/5000명_기념_초안.md — Metricool 2026-11-30 조회)
  firstPost: '2026. 08. 01',
  // 같은 인터뷰 답으로 세 번 받은 게시물 제목 27개 중, 내가 말한 적 없는 개수가 붙은 것(tests/results/2026-11-04-plain-ai-compare.md)
  plainAi: { value: 8, total: 27 },
  // 트러블슈팅 사례 1(docs/contest/트러블슈팅-사례.md)
  caseSeconds: 4172,
  caseLimit: 360,
};
