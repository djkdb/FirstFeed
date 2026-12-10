import { useEffect, useRef, useState } from 'react';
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
import { useTheme } from './theme.ts';
import { Icon, type IconName } from './ui/Icon.tsx';
import { AREA_ICON } from './ui/kit.tsx';


type ServerState = { kind: 'checking' } | { kind: 'ok'; brandName: string | null } | { kind: 'error'; message: string };

type Tab = 'home' | 'identity' | 'brand' | 'template' | 'make' | 'reels' | 'preview' | 'insights' | 'activities' | 'settings' | 'check';
const TABS: Tab[] = ['home', 'identity', 'brand', 'template', 'make', 'reels', 'preview', 'insights', 'activities', 'settings', 'check'];
// 「#/make?slot=3」처럼 뒤에 값이 붙어도 그 탭으로. 첫 화면은 「오늘 올릴 것」(설계서 1장 — 계획이 없으면 그 화면이 할 일을 안내)
const tabFromHash = (): Tab => TABS.find((t) => window.location.hash.split('?')[0] === `#/${t}`) ?? 'home';

// 위쪽 한 줄 메뉴(화면 틀 v5, 2026-12-09 사용자 「ui 레이아웃 자체가 너무 별로야」 · GDWEB 수상작 리서치) — 묶음은 세로선으로만 나눈다.
// 순서는 실제 흐름(정체성 → 브랜드 → 템플릿 → 만들기 → 돌아보기). 설정 · 점검은 오른쪽 아이콘.
// 정체성 · 브랜드 · 템플릿은 처음에 한 번 끝내면 드물게 여는 화면이라 「내 브랜드 ▾」 하나로 묶는다(2026-12-09, 메뉴 10개 → 7개 — 좁은 창에서 뒤 메뉴가 가로 넘김 뒤로 숨던 문제)
const BRAND_MENU: Array<{ tab: 'identity' | 'brand' | 'template'; label: string; hint: string }> = [
  { tab: 'identity', label: '정체성', hint: '나는 누구고 무엇을 올리나' },
  { tab: 'brand', label: '브랜드', hint: '이름 · 바이오 · 색 · 글꼴' },
  { tab: 'template', label: '템플릿', hint: '카드뉴스 틀 고정' },
];
// 화면 틀 v6(2026-12-10, 사용자 「PC 화면이 너무 광활」 → 레퍼런스 24곳 → 「B로 가자」): 넓은 창은 왼쪽 세로 메뉴, 860px 이하는 위 v5 의 위쪽 한 줄 그대로.
// 무리 이름(내 브랜드 · 만들기 · 돌아보기)과 아이콘은 세로 메뉴에서만 보이고, 「내 브랜드 ▾」는 세로 메뉴에선 세 줄로 펼친다(자리가 있으니 묶을 까닭이 없다)
const NAV_SECTIONS = [null, '만들기', '돌아보기'] as const;
const NAV: Array<Array<{ tab: Tab; label: string; step?: boolean } | 'brand-menu'>> = [
  [{ tab: 'home', label: '오늘' }, 'brand-menu'],
  [
    { tab: 'make', label: '카드뉴스', step: true },
    { tab: 'reels', label: '릴스' },
    { tab: 'preview', label: '30일 뒤' },
  ],
  [
    { tab: 'insights', label: '성과' },
    { tab: 'activities', label: '대외활동' },
  ],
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
      <header className="topbar">
        {/* 왼쪽 위는 인스타 아이디(@…)로 — 이름은 길어 잘리고(「ZUN | 써 본 AI 도구…」), 인스타에서 나를 찾는 값은 아이디다(사용자 2026-12-10). 아이디를 아직 안 골랐으면 이름 */}
        <a href="#/home" className="account" title={account?.name ?? (account?.handle ? `@${account.handle}` : '아직 브랜드 없음')}>
          {account?.image ? <img className="account-avatar" src={`/api/brand/assets/${account.image}`} alt="" /> : <span className="account-avatar empty">{(account?.name ?? account?.handle ?? '퍼').slice(0, 1)}</span>}
          <b className="account-name">{account?.handle ? `@${account.handle}` : (account?.name ?? '퍼스트피드')}</b>
        </a>
        <nav className="top-nav" aria-label="화면">
          {NAV.map((g, gi) => (
            <div key={gi} className="top-group">
              {NAV_SECTIONS[gi] && <span className="nav-sec">{NAV_SECTIONS[gi]}</span>}
              {g.map((it) => it === 'brand-menu' ? (
                <span key="brand-menu" className="nav-brand">
                  <span className="nav-only-top">
                    <BrandMenu tab={tab} progress={progress} />
                  </span>
                  <span className="nav-sec nav-only-side">내 브랜드</span>
                  {BRAND_MENU.map((m) => (
                    <a key={m.tab} href={`#/${m.tab}`} className={`nav-only-side${tab === m.tab ? ' on' : ''}`} aria-current={tab === m.tab ? 'page' : undefined} title={m.hint}>
                      <Icon name={TAB_ICON[m.tab]} size={18} className="nav-ico" />
                      {m.label}
                      {progress?.[m.tab] && (
                        <span className="top-done" aria-label="끝냄">
                          <Icon name="check" size={10} />
                        </span>
                      )}
                    </a>
                  ))}
                </span>
              ) : (
                <a key={it.tab} href={`#/${it.tab}`} className={tab === it.tab ? 'on' : ''} aria-current={tab === it.tab ? 'page' : undefined}>
                  <Icon name={TAB_ICON[it.tab]} size={18} className="nav-ico" />
                  {it.label}
                  {it.step && progress?.[it.tab as keyof Feed['progress']] && (
                    <span className="top-done" aria-label="끝냄">
                      <Icon name="check" size={10} />
                    </span>
                  )}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="top-right">
          {progress && (() => {
            const done = STEPS.filter((k) => progress[k as keyof Feed['progress']]).length;
            return done < STEPS.length ? (
              <span className="top-progress" title="정체성 → 브랜드 → 템플릿 → 첫 카드뉴스">
                시작하기 <b>{done}/{STEPS.length}</b>
                <span className="bar">
                  <span style={{ width: `${(done / STEPS.length) * 100}%` }} />
                </span>
              </span>
            ) : null;
          })()}
          <ConsoleFab running={running} onOpen={() => setConsoleOpen(true)} inSidebar />
          <a href="#/settings" className={`top-icon${tab === 'settings' ? ' on' : ''}`} aria-label="설정" title="설정">
            <Icon name={TAB_ICON.settings} size={18} />
            <span className="nav-only-side">설정</span>
          </a>
          <a href="#/check" className={`top-icon${tab === 'check' ? ' on' : ''}`} aria-label="점검" title="점검">
            <Icon name={TAB_ICON.check} size={18} />
            <span className="nav-only-side">점검</span>
          </a>
        </div>
      </header>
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
    </div>
  );
}

/** 「내 브랜드 ▾」 — 정체성 · 브랜드 · 템플릿 묶음. 메뉴가 가로로 넘겨지는 상자(overflow) 안에 있어 펼친 목록은 화면 기준(fixed)으로 단추 아래에 띄운다 */
function BrandMenu({ tab, progress }: { tab: Tab; progress: Feed['progress'] | null }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 64 });
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const active = BRAND_MENU.find((m) => m.tab === tab);
  const done = BRAND_MENU.filter((m) => progress?.[m.tab]).length;
  // 바깥을 누르거나 Esc · 화면을 옮기면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !box.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const close = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
      window.removeEventListener('resize', close);
    };
  }, [open]);
  const toggle = () => {
    const r = btn.current?.getBoundingClientRect();
    if (r) setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - 296)), top: r.bottom });
    setOpen((o) => !o);
  };
  return (
    <>
      <button ref={btn} type="button" className={`top-menu-btn${active ? ' on' : ''}`} aria-expanded={open} aria-haspopup="true" onClick={toggle}>
        {/* 지금 묶음 안 화면을 보고 있으면 그 이름을 같이 — 어디 있는지 메뉴만 봐도 알게 */}
        내 브랜드{active && <span className="top-menu-sub">· {active.label}</span>}
        {progress && (done === BRAND_MENU.length ? (
          <span className="top-done" aria-label="세 단계 끝냄">
            <Icon name="check" size={10} />
          </span>
        ) : (
          <span className="top-menu-count" aria-label={`세 단계 중 ${done}개 끝냄`}>{done}/{BRAND_MENU.length}</span>
        ))}
        <span className="top-menu-chev">
          <Icon name="chevron-down" size={14} />
        </span>
      </button>
      {open && (
        <div ref={box} className="top-menu" style={{ left: pos.left, top: pos.top }}>
          {BRAND_MENU.map((m, i) => (
            <a key={m.tab} href={`#/${m.tab}`} className={tab === m.tab ? 'on' : ''} aria-current={tab === m.tab ? 'page' : undefined}>
              <span className="top-menu-icon">
                <Icon name={TAB_ICON[m.tab]} size={18} />
              </span>
              <span className="top-menu-text">
                <b>
                  {i + 1}. {m.label}
                </b>
                <small>{m.hint}</small>
              </span>
              {progress?.[m.tab] && (
                <span className="top-done" aria-label="끝냄">
                  <Icon name="check" size={10} />
                </span>
              )}
            </a>
          ))}
        </div>
      )}
    </>
  );
}
