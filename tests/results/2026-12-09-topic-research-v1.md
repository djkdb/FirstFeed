# 주제 리서치 v1 실제 측정 (2026-12-09)

- 갈래: **실제 · 공개**(공개 웹 검색 결과). 주제 3개 × 2회, `topic_research` v1 · sonnet · 검색 도구만, 스크래치 데이터 복사본 서버로 호출
- 사실 문장 · 출처 · 검색 요약 앞부분을 그대로 옮긴다. 출처 페이지를 실제로 열어 대조한 것은 아래 「사람 확인」에만 적는다

| 주제 | 회 | 시간 | 결과 | 사실 수 | 출처 사이트 수 |
|---|---|---|---|---|---|
| Claude Code 처음 쓰는 법 | 1 | 24초 | found | 8 | 1 |
| Claude Code 처음 쓰는 법 | 2 | 21초 | found | 7 | 1 |
| 인스타그램 릴스 알고리즘 2026 | 1 | 30초 | found | 5 | 1 |
| 인스타그램 릴스 알고리즘 2026 | 2 | 21초 | found | 3 | 3 |
| 노션 AI 기능 | 1 | 21초 | found | 8 | 6 |
| 노션 AI 기능 | 2 | 21초 | found | 2 | 1 |

## Claude Code 처음 쓰는 법 · 1회
- macOS·Linux·WSL에서는 curl -fsSL https://claude.ai/install.sh | bash 한 줄로 설치하는 네이티브 설치 방식이 공식 퀵스타트에 안내돼 있다.  
  ↳ code.claude.com — 「The official quickstart recommends a native installer. Per the docs, you can run curl -fsSL https://claude.ai/install.sh」
- Windows에서는 WinGet 명령 winget install Anthropic.ClaudeCode 로도 설치할 수 있다.  
  ↳ code.claude.com — 「Windows: WinGet으로 설치할 수 있으며 명령어는 winget install Anthropic.ClaudeCode입니다.」
- 무료 Claude.ai 플랜에는 Claude Code 이용 권한이 포함되지 않고, Pro, Max, Team, Enterprise 또는 Console 계정이 필요하다.  
  ↳ code.claude.com — 「공식 설정 문서에 따르면 Pro, Max, Team, Enterprise 또는 Console 계정이 필요하며, 무료 Claude.ai 플랜에는 Claude Code 액세스가 포함되지 않습니다.」
- 설치가 끝나면 새 터미널에서 claude --version 을 실행해 버전이 나오는지로 설치 성공을 확인한다.  
  ↳ code.claude.com — 「After installing, open a new terminal and run `claude --version` to confirm the install worked (the command prints a ver」
- claude: command not found 오류가 나면 설치 위치가 PATH에 아직 잡히지 않은 것이다.  
  ↳ code.claude.com — 「If you get a "command not found" error, the install directory probably isn't on your PATH yet (If you see command not fo」
- 프로젝트 폴더에서 claude 를 입력하고 Enter 를 누르면 로그인 안내가 나오고, 브라우저에서 인증하면 자연어로 작업을 시킬 수 있다.  
  ↳ code.claude.com — 「터미널에서 프로젝트 폴더로 이동한 뒤 claude를 입력하고 Enter를 누르면 계정 로그인 안내가 나오며, 브라우저 창이 열려 인증을 마치면 됩니다. 로그인 후에는 자연어로 원하는 작업을 입력하면 됩니다.」
- 기본 조작은 /help 로 명령 확인, Esc 로 실행 중단, exit 또는 Ctrl + D 로 종료이며, Claude Code 는 파일을 수정하기 전에 항상 권한을 요청한다.  
  ↳ code.claude.com — 「사용 가능한 명령 확인: /help / 실행 중 중단: Esc / 종료: exit 입력 또는 Ctrl + D ... Claude Code는 파일을 수정하기 전에 항상 권한을 요청합니다.」
- 터미널이 낯설다면 Claude Desktop 앱의 "Code" 탭에서 추가 설치 없이 쓸 수 있다.  
  ↳ code.claude.com — 「Claude Desktop 앱: Claude Desktop을 다운로드하고 유료 플랜으로 로그인한 후 "Code" 탭을 열면 됩니다. Claude Desktop에 Claude Code가 포함되어 있어 추가 설치가 필요」

## Claude Code 처음 쓰는 법 · 2회
- 처음 실행하면 로그인을 요구하며, 프로젝트 폴더에서 claude 를 실행하면 된다. 계정은 Claude Pro, Max, Team, Enterprise 가 권장된다.  
  ↳ code.claude.com — 「Log in: Run claude in your project folder, and you'll be prompted to log in on first use. Accepted account types include」
- Homebrew(brew install --cask claude-code)와 WinGet(winget install Anthropic.ClaudeCode)으로도 설치할 수 있다.  
  ↳ code.claude.com — 「Other options are Homebrew (brew install --cask claude-code) and WinGet (winget install Anthropic.ClaudeCode).」
- 설치 후 새 터미널 창에서 claude --version 을 실행해 버전 번호가 나오면 설치가 된 것이다.  
  ↳ code.claude.com — 「Verify: Open a new terminal window, run claude --version, and a version number should print if the install worked.」
- 시스템 요구사항은 macOS 13.0 이상, Windows 10 version 1809 이상이다.  
  ↳ code.claude.com — 「System requirements: macOS 13.0 or later and Windows 10 version 1809 or later.」
- Homebrew 로 설치하면 자동 업데이트되지 않아 brew upgrade 를 직접 실행해야 한다.  
  ↳ code.claude.com — 「Homebrew updates: Homebrew installs do not update automatically; run brew upgrade for the cask you installed.」
- Claude Code 는 파일을 수정하기 전에 항상 권한을 요청하며, 개별 변경을 승인하거나 세션 단위로 모두 수락 모드를 켤 수 있다.  
  ↳ code.claude.com — 「파일을 수정하기 전에 항상 권한을 요청하며, 개별 변경을 승인하거나 세션 단위로 "모두 수락" 모드를 켤 수 있습니다.」
- Claude Code 는 필요에 따라 파일을 읽으므로 업로드하거나 첨부할 것이 없고, 첫 질문은 프로젝트를 설명해 달라는 간단한 것이 좋다.  
  ↳ code.claude.com — 「Claude Code는 필요에 따라 파일을 읽으므로 업로드하거나 첨부할 것이 없습니다. (현재 프로젝트를 설명해 달라고 해보세요.)」

## 인스타그램 릴스 알고리즘 2026 · 1회
- 인스타그램은 하나의 알고리즘이 있는 것이 아니라 피드·스토리·탐색·릴스·검색마다 각각 자기 알고리즘을 쓴다고 밝혔다.  
  ↳ www.socialmediatoday.com — 「Instagram says it has no single algorithm. Each part of the app, including Feed, Stories, Explore, Reels, and Search, us」
- 릴스 순위는 재미(entertainment) 쪽에 무게를 두며, 워터마크가 있거나 해상도가 낮은 릴스는 도달이 줄어든다.  
  ↳ www.socialmediatoday.com — 「Reels: Ranking leans toward entertainment value. Reels that are watermarked or low resolution get less reach, and muted 」
- 소리가 꺼진 릴스, 테두리가 있는 릴스, 대부분 글자로만 된 릴스도 순위가 낮아진다.  
  ↳ www.socialmediatoday.com — 「muted Reels, ones with borders, or mostly text are also downranked.」
- 릴스 순위에는 내 활동, 게시자와의 상호작용 기록, 릴스 자체의 정보, 게시자의 인기도가 신호로 쓰인다.  
  ↳ www.socialmediatoday.com — 「Relevant signals include your activity, your history with the poster, information about the reel, and popularity of the 」
- 릴스 피드 오른쪽 위의 슬라이더 아이콘을 누르면 'Your Algorithm' 설정으로 들어가 내 알고리즘을 조절할 수 있다.  
  ↳ www.socialmediatoday.com — 「One report says the "Your Algorithm" controls are reached by tapping the top-right slider icon within the Reels feed.」

## 인스타그램 릴스 알고리즘 2026 · 2회
- 릴스 업로드 직후 초기 시청자가 영상을 건너뛰지 않고 시청하면, 팔로워 밖의 더 많은 시청자에게 노출된다고 설명하는 글이 있다.  
  ↳ 1point.kr — 「릴스 업로드 직후 초기 시청자들이 대부분의 영상을 건너뛰지 않고 시청할 경우, 알고리즘은 해당 콘텐츠를 매력적인 것으로 식별하여 팔로워 기반을 넘어 더 많은 잠재 시청자에게 푸시합니다.」
- 2026년에는 해시태그 팔로우 기능이 지원되지 않아, 캡션과 화면 텍스트의 키워드가 해시태그보다 발견에 효과적이라는 설명이 있다.  
  ↳ wikidocs.net — 「2026년에는 해시태그 팔로우 기능이 더 이상 지원되지 않으므로, 키워드 사용이 해시태그보다 발견에 더 효과적입니다.」
- 한 글은 2026년 알고리즘이 단순한 참여율을 넘어 조회수와 공유(Sends)를 최우선 지표로 삼는 방향으로 바뀌었다고 설명한다.  
  ↳ maily.so — 「단순한 참여율을 넘어 '조회수(Views)'와 '공유(Sends)'를 최우선 지표로 삼는 방향으로 전환되었습니다.」

## 노션 AI 기능 · 1회
- 노션 AI는 문서 안에 내장되어 초안 작성, 요약, 확장, 톤 변경, 번역을 돕는다.  
  ↳ wikidocs.net — 「노션 문서 안에 내장된 AI로, 초안 작성, 요약, 확장, 톤 변경, 번역 등을 돕습니다.」
- 문서에서 "/summarize"를 입력하거나 텍스트를 선택해 'Ask AI'로 요약할 수 있다.  
  ↳ clickup.com — 「사용자는 "/summarize"를 입력하거나 텍스트를 선택해 'Ask AI'로 요약할 수 있습니다.」
- AI 속성을 설정하면 회의 메모에서 요약을 만들거나 작업 제목에서 설명을 생성하는 식의 데이터베이스 자동화가 가능하다.  
  ↳ devstarsj.github.io — 「AI 속성을 설정해 회의 메모에서 요약을 만들거나, 작업 제목에서 설명을 생성하는 식의 자동화가 가능합니다.」
- 커스텀 에이전트는 프롬프트 입력 없이 트리거나 시간 일정에 따라 작업을 자동으로 수행한다.  
  ↳ www.cio.com — 「커스텀 에이전트: 프롬프트 입력 없이 트리거나 시간 일정에 따라 작업을 자동 수행합니다.」
- 노션은 AI 모델 학습에 고객 데이터를 사용하지 않는다고 밝혔다.  
  ↳ www.notion.com — 「노션은 AI 모델 학습에 고객 데이터를 사용하지 않는다고 밝혔습니다.」
- 무료·플러스 요금제는 AI를 체험 수준으로만 쓸 수 있고, 무제한 사용은 비즈니스 요금제부터라는 설명이 있다.  
  ↳ wikidocs.net — 「무료·플러스 요금제는 AI를 제한적으로 체험할 수 있고, 무제한 AI와 에이전트는 비즈니스 요금제부터 제공됩니다.」
- 커스텀 에이전트는 2026년 5월 4일 일반 공개되었고, 같은 날부터 실행 시 Notion 크레딧을 소모하는 방식으로 바뀌었다.  
  ↳ slite.com · 2026-05-04 — 「공유 가능한 커스텀 에이전트(예약 실행 가능, 2026년 5월 4일 일반 공개) ... 커스텀 에이전트는 2026년 5월 4일부터 Notion 크레딧을 소모하는 방식으로 바뀌었습니다.」
- 노션 AI 커넥터로 Slack, Google Drive, GitHub, Linear, Jira, Notion Mail과 연결할 수 있다.  
  ↳ slite.com — 「커넥터: Slack, Google Drive, GitHub, Linear, Jira, Notion Mail과 연결할 수 있습니다.」

## 노션 AI 기능 · 2회
- 노션은 프롬프트를 직접 입력하지 않아도 트리거나 시간 기반 스케줄에 따라 AI가 자동으로 작업을 수행하는 커스텀 에이전트(Custom Agents)를 도입했다.  
  ↳ www.cio.com — 「커스텀 에이전트(Custom Agents)를 도입했다. 사용자가 프롬프트를 직접 입력하지 않아도 트리거나 시간 기반 스케줄에 따라 AI가 자동으로 작업을 수행하는 기능이다.」
- 노션은 AI 커넥터 기능으로 슬랙, 마이크로소프트, 세일즈포스, 팀즈 등 외부 도구의 내용을 불러와 분석에 활용할 수 있게 했다.  
  ↳ www.cio.com — 「AI 커넥터 기능을 제공한다. 슬랙, 마이크로소프트, 세일즈포스, 팀즈 등 외부 도구에서 관련 내용을 불러와 분석에 활용할 수 있도록 설계됐다.」

## 사람 확인 · 알게 된 것
- 6회 모두 통과(재작성 이력은 작업 로그). 사실 수는 2~8개로 회차마다 차이가 크다(노션 1회 8개 · 2회 2개)
- 출처 페이지를 직접 받아 대조: code.claude.com 설정 문서에 「macOS 13.0+」 · 「1809+」 · 「brew upgrade claude-code」가 실제로 있음 — 「Claude Code 2회」의 시스템 요구사항 · Homebrew 사실과 맞음. 나머지는 대조 못 함
- **「검색 요약」은 검색 도구의 원문이 아니라 AI 가 옮긴 글이다** — 영어 페이지인데 한국어 요약(clickup.com · slite.com)이 붙어 온다. 코드 대조는 「사실 문장 ↔ AI 가 보고한 요약」이라, 요약까지 지어내면 못 잡는다. 그래서 화면에서 사실마다 「출처 확인」 링크를 두고, 고른 뒤에야 소재 원문이 된다
- 같은 사이트에만 몰리는 회차가 있다(Claude Code 2회 모두 code.claude.com 하나, 릴스 1회 socialmediatoday 하나). 출처 다양성 규칙은 아직 없음
- 릴스 2회 · 노션 1회는 블로그 · 정리 글(1point.kr · wikidocs · maily.so · devstarsj)이 섞임 — 프롬프트가 「~라는 설명이 있다」로 쓰게 해 단정은 피했지만, 공식 출처만 고르는 건 사용자 몫
