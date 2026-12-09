import { useEffect, useState } from 'react';
import { SettingsPage } from './settings/SettingsPage.tsx';
import { onChanged } from './changed.ts';
import { api } from './api.ts';
import { AiConnection } from './AiConnection.tsx';
import { SmokeTest } from './SmokeTest.tsx';
import { DemoMode } from './premade.tsx';
import { IdentityPage } from './identity/IdentityPage.tsx';
import { BrandPage } from './brand/BrandPage.tsx';
import { TemplatePage } from './templates/TemplatePage.tsx';
import { MakePage } from './cards/MakePage.tsx';
import { PreviewPage } from './preview/PreviewPage.tsx';
import { HomePage } from './home/HomePage.tsx';
import { ReelsPage } from './reels/ReelsPage.tsx';
import { InsightsPage } from './insights/InsightsPage.tsx';
import { ActivitiesPage } from './activities/ActivitiesPage.tsx';
import { DeadlineLine } from './home/DeadlineLine.tsx';
import { ConsoleFab, ConsolePanel, type Feed } from './console/ConsolePanel.tsx';
import { useTheme, type ThemeChoice } from './theme.ts';
import { Icon, type IconName } from './ui/Icon.tsx';
import { AREA_ICON } from './ui/kit.tsx';

const THEMES: Array<{ id: ThemeChoice; label: string }> = [
  { id: 'system', label: '시스템' },
  { id: 'light', label: '밝게' },
  { id: 'dark', label: '어둡게' },
];

type ServerState = { kind: 'checking' } | { kind: 'ok'; brandName: string | null } | { kind: 'error'; message: string };

type Tab = 'home' | 'identity' | 'brand' | 'template' | 'make' | 'reels' | 'preview' | 'insights' | 'activities' | 'settings' | 'check';
const TABS: Tab[] = ['home', 'identity', 'brand', 'template', 'make', 'reels', 'preview', 'insights', 'activities', 'settings', 'check'];
// 「#/make?slot=3」처럼 뒤에 값이 붙어도 그 탭으로. 첫 화면은 「오늘 올릴 것」(설계서 1장 — 계획이 없으면 그 화면이 할 일을 안내)
const tabFromHash = (): Tab => TABS.find((t) => window.location.hash.split('?')[0] === `#/${t}`) ?? 'home';

// 스크린샷(insta_auto) 처럼 왼쪽 묶음 메뉴 — 순서는 실제 흐름(정체성 → 브랜드 → 템플릿 → 만들기)
const NAV: Array<{
  group: string | null;
  items: Array<{ tab: Tab; label: string; step?: string }>;
}> = [
  { group: null, items: [{ tab: 'home', label: '오늘 올릴 것' }] },
  {
    group: '시작하기',
    items: [
      { tab: 'identity', label: '정체성', step: '1' },
      { tab: 'brand', label: '브랜드', step: '2' },
      { tab: 'template', label: '템플릿', step: '3' },
    ],
  },
  {
    group: '만들기',
    items: [
      { tab: 'make', label: '카드뉴스 만들기', step: '4' },
      { tab: 'reels', label: '릴스 만들기' },
      { tab: 'preview', label: '30일 뒤 미리보기' },
      { tab: 'insights', label: '성과' },
      { tab: 'activities', label: '대외활동' },
    ],
  },
  { group: '설정', items: [{ tab: 'settings', label: '설정' }, { tab: 'check', label: '점검' }] },
];

const TAB_ICON: Record<Tab, IconName> = { ...AREA_ICON, check: 'stethoscope' };
/** 처음 다섯 단계 — 왼쪽 위 진행 막대가 센다 */
const STEPS = ['identity', 'brand', 'template', 'make'] as const;

export function App() {
  const [server, setServer] = useState<ServerState>({ kind: 'checking' });
  const [theme, setTheme] = useTheme();
  const [tab, setTab] = useState<Tab>(tabFromHash);
  // 좁은 화면에서 작업 콘솔을 덮개로 열었는가(넓은 화면에선 늘 오른쪽에 있다)
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [running, setRunning] = useState(0);
  // 단계마다 끝냈는가(작업 콘솔이 같이 읽어 온다) — 끝낸 단계는 번호 대신 ✓
  const [progress, setProgress] = useState<Feed['progress'] | null>(null);
  const [changedAt, setChangedAt] = useState(0);
  // 왼쪽 위 계정 칸 — 브랜딩 키트에서 고른 이름 · 아이디 · 프로필 사진(없으면 첫 글자). 탭을 옮길 때마다 다시 읽어 방금 고른 것이 바로 보이게
  const [account, setAccount] = useState<{
    name: string | null;
    handle: string | null;
    image: string | null;
  } | null>(null);
  useEffect(() => {
    api.api.brand
      .$get()
      .then((r) => r.json())
      .then((b) =>
        setAccount({
          name: b.selection.displayName ?? null,
          handle: b.selection.handle ?? null,
          image: b.selection.profileImage ?? null,
        }),
      )
      .catch(() => setAccount(null));
  }, [tab, changedAt]);
  // 다른 화면에서 고른 것이 왼쪽 계정 칸에 바로 보이게(탭을 옮기지 않아도)
  useEffect(() => onChanged(() => setChangedAt(Date.now())), []);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    api.api.health
      .$get()
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();
        setServer({ kind: 'ok', brandName: body.brand?.name ?? null });
      })
      .catch((err: unknown) => {
        setServer({
          kind: 'error',
          message: err instanceof Error ? err.message : String(err),
        });
      });
  }, []);

  return (
    // 릴스 편집 화면은 넓게 — 작업 콘솔은 단추로 여는 덮개로 접는다(좁은 화면과 같은 모양)
    <div className={`layout${tab === 'reels' ? ' wide' : ''}`}>
      <aside className="sidebar">
        <a href="#/home" className="account">
          {account?.image ? <img className="account-avatar" src={`/api/brand/assets/${account.image}`} alt="" /> : <span className="account-avatar empty">{(account?.name ?? '퍼').slice(0, 1)}</span>}
          <span className="account-text">
            <b>{account?.name ?? '퍼스트피드'}</b>
            <span className="muted small">{account?.handle ? `@${account.handle}` : '아직 브랜드 없음'}</span>
          </span>
        </a>
        {progress && (() => {
          const done = STEPS.filter((k) => progress[k as keyof Feed['progress']]).length;
          return done < STEPS.length ? (
            <div className="side-progress" title="정체성 → 브랜드 → 템플릿 → 첫 카드뉴스">
              <div className="side-progress-top">
                <span>시작하기</span>
                <b>
                  {done}/{STEPS.length}
                </b>
              </div>
              <div className="bar">
                <span style={{ width: `${(done / STEPS.length) * 100}%` }} />
              </div>
            </div>
          ) : null;
        })()}
        <nav className="side-nav" aria-label="화면">
          {NAV.map((g) => (
            <div key={g.group ?? 'top'} className="side-group">
              {g.group && <div className="side-label">{g.group}</div>}
              {g.items.map((it) => (
                <a key={it.tab} href={`#/${it.tab}`} className={tab === it.tab ? 'on' : ''} aria-current={tab === it.tab ? 'page' : undefined}>
                  <Icon name={TAB_ICON[it.tab]} size={18} />
                  {it.label}
                  {it.step &&
                    (progress?.[it.tab as keyof Feed['progress']] ? (
                      <span className="side-done" aria-label="끝냄">
                        <Icon name="check" size={12} />
                      </span>
                    ) : (
                      <span className="side-num">{it.step}</span>
                    ))}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          {/* 작업 기록은 메뉴 아래 — 오른쪽 아래에 떠 있던 알약이 메뉴 · 본문과 따로 놀았다(2026-12-09 사용자 지적) */}
          <ConsoleFab running={running} onOpen={() => setConsoleOpen(true)} inSidebar />
          <div className="theme-switch" role="radiogroup" aria-label="화면 밝기">
            {THEMES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={theme === t.id ? 'on' : ''} onClick={() => setTheme(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </aside>
      <main className="shell">
        {server.kind === 'error' && (
          <p className="status error">
            서버에 연결하지 못했습니다 ({server.message}). 터미널에서 <code>npm run dev</code> 가 실행 중인지 확인한 뒤 새로고침하세요.
          </p>
        )}
        {tab === 'home' && (
          <>
            <DeadlineLine />
            <HomePage />
          </>
        )}
        {tab === 'identity' && <IdentityPage />}
        {tab === 'brand' && <BrandPage />}
        {tab === 'template' && <TemplatePage />}
        {tab === 'make' && <MakePage />}
        {tab === 'reels' && <ReelsPage />}
        {tab === 'preview' && <PreviewPage />}
        {tab === 'insights' && <InsightsPage />}
        {tab === 'activities' && <ActivitiesPage />}
        {tab === 'settings' && <SettingsPage theme={theme} setTheme={setTheme} />}
        {tab === 'check' && (
          <>
            <section className="card" aria-live="polite">
              <h2>점검</h2>
              <p className="muted">이 컴퓨터에서 앱이 제대로 도는지 봐요 — 로컬 서버 · Claude Code 연결 · AI 시험 호출.</p>
              {server.kind === 'checking' && <p>연결 확인 중…</p>}
              {server.kind === 'ok' && (
                <p className="status ok">
                  서버 연결됨 · 브랜드: <strong>{account?.name ?? (account?.handle ? `@${account.handle}` : null) ?? server.brandName ?? '(없음)'}</strong>
                </p>
              )}
            </section>
            <AiConnection />
            <DemoMode />
            <SmokeTest />
          </>
        )}
      </main>
      <ConsolePanel open={consoleOpen} onClose={() => setConsoleOpen(false)} onRunning={setRunning} onProgress={setProgress} />
      {consoleOpen && <div className="console-scrim" onClick={() => setConsoleOpen(false)} aria-hidden="true" />}
      <ConsoleFab running={running} onOpen={() => setConsoleOpen(true)} />
    </div>
  );
}
