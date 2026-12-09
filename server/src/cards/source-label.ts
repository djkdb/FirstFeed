// 출처 상자(시안 R)에 쓸 짧은 출처 — 소재 원문에 실제로 있는 것만: 첫 주소의 도메인, 없으면 첫 @아이디. 둘 다 없으면 null(칸을 그리지 않는다).
// AI 에게 출처를 쓰게 하지 않는 이유: 원문 밖 출처를 지어낼 수 있고, 근거 규칙은 영문 이름을 부분 문자열로만 본다(CLAUDE.md 알려진 한계)

const URL_RE = /https?:\/\/(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i;
const HANDLE_RE = /(?:^|[\s(])@([A-Za-z0-9_][A-Za-z0-9_.]{1,29})/;

export function sourceLabel(body: string, ownHandle: string | null = null): string | null {
  const u = URL_RE.exec(body);
  if (u) return u[1]!.toLowerCase();
  const h = HANDLE_RE.exec(body);
  const name = h?.[1]!.replace(/\.+$/, '');
  // 내 글 끝의 서명(@내아이디)은 출처가 아니다 — 실제 생성에서 모든 카드에 「출처 @나」 가 찍혔다(2026-12-10)
  return name && name.toLowerCase() !== ownHandle?.replace(/^@/, '').toLowerCase() ? `@${name}` : null;
}
