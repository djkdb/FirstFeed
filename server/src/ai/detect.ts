// 첫 실행·설정 화면에서 쓰는 공급자 확인 (FR-AI-1).
import { ClaudeCodeProvider, detectUnsupported } from './providers/claude-code.ts';
import type { ProviderStatus } from './types.ts';

export interface DetectResult {
  providers: ProviderStatus[];
  /** 지금 쓸 수 있는 공급자가 하나도 없을 때의 안내 */
  hint: string | null;
}

export async function detectProviders(claude = new ClaudeCodeProvider()): Promise<DetectResult> {
  const providers = await Promise.all([
    claude.detect(),
    detectUnsupported('codex', 'Codex CLI', 'codex'),
    detectUnsupported('gemini', 'Gemini CLI', 'gemini'),
  ]);
  const usable = providers.some((p) => p.supported && p.installed && p.loggedIn);
  return {
    providers,
    hint: usable
      ? null
      : '지금 쓸 수 있는 AI 가 없습니다. Claude Code 를 설치하고 터미널에서 `claude` 로 claude.ai 계정에 로그인한 뒤 [다시 확인]을 누르세요. 설정 탭에 구독 토큰(`claude setup-token`)을 넣어도 돼요.',
  };
}
