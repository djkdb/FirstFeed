# FirstFeed 최종 발표 자료

이 폴더는 FirstFeed 서비스 코드와 독립적으로 실행되는 최종 발표 프로젝트입니다. 기존 발표 덱을 복구하거나 재활용하지 않고, 저장소의 실제 구현·개발 기록·측정 근거를 다시 확인해 처음부터 제작합니다.

## 실행

레포 루트가 아니라 이 폴더에서 실행합니다.

~~~bash
cd presentation
npm install
npm run dev
~~~

브라우저에서 http://127.0.0.1:4173 을 엽니다.

~~~bash
npm run build
npm run preview
~~~

Node.js 24 이상을 사용합니다. 이는 FirstFeed 루트 프로젝트의 Node 요구사항과 일치합니다.

## 기술 선택

- Vite 8.4.4: 로컬 개발 서버와 정적 빌드
- Three.js 0.187.0: 의미가 있는 장면에만 제한적으로 사용
- Vanilla JavaScript + HTML/CSS: 발표 전용 앱을 가볍고 독립적으로 유지
- 기본 화면 비율: 16:9, 1920×1080 기준
- 외부 CDN·외부 이미지·외부 폰트 호출은 금지합니다. 발표장 네트워크가 없어도 동작해야 합니다.

버전 확인 기준: 2026-12-17 npm 공개 패키지 정보. 설치 전 잠금 파일을 만들고, 패키지 변경이 있으면 실제 설치·빌드로 검증합니다.

## Claude Code 작업

1. 레포 루트의 CLAUDE.md와 docs/decisions.md를 먼저 읽습니다.
2. docs/contest 및 docs/devlog, prompts, tests/results, 실제 구현을 교차 확인합니다.
3. presentation/CLAUDE_PROMPT.md의 지시를 따라 증거 목록을 먼저 정리합니다.
4. 확인된 사실만 슬라이드에 사용하고, 제작 후 7~10분 리허설과 PDF 백업을 검증합니다.

## 키보드

- ← / → 또는 Space: 이전 / 다음 슬라이드
- Home / End: 처음 / 마지막
- F: 전체 화면

## 중요한 경계

- 기존 site/deck 디자인이나 코드를 되살리지 않습니다.
- 제품 코드(app/, server/, prompts/)는 수정하지 않습니다.
- 비공개 테스트 자료(tests/fixtures/private/)는 읽거나 발표에 사용하지 않습니다.
- 레포에 없는 대화·프롬프트·에러·수치·사용자 반응을 만들어 내지 않습니다.
