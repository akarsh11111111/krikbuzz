'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, LogOut, Shield, Sparkles, UserRound } from 'lucide-react';
import type { TabId } from '@/lib/nav';
import { TABS } from '@/lib/nav';
import { useAuth } from '@/lib/useAuth';
import { useMatch } from '@/lib/useMatch';
import { clock } from '@/lib/format';
import { AdminDrawer } from '@/components/AdminDrawer';
import { AskTab } from '@/components/AskTab';
import { AuthModal } from '@/components/AuthModal';
import { BottomNav } from '@/components/BottomNav';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { ChatTab } from '@/components/ChatTab';
import { ConnectionPill } from '@/components/ConnectionPill';
import { DataSourcePill } from '@/components/DataSourcePill';
import { LeaderboardCard } from '@/components/LeaderboardCard';
import { LiveTab } from '@/components/LiveTab';
import { PredictTab } from '@/components/PredictTab';
import { QuickPredict } from '@/components/QuickPredict';
import { Scoreboard } from '@/components/Scoreboard';
import { ScorecardTab } from '@/components/ScorecardTab';

export default function HomePage() {
  const auth = useAuth();
  const m = useMatch(auth.token);
  const [tab, setTab] = useState<TabId>('live');
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const match = m.scorecard?.match;
  const isAdmin = auth.user?.role === 'admin';

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-turf focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-obsidian">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-obsidian/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-turf text-sm font-black text-obsidian" aria-hidden="true">
              K
            </span>
            <div className="min-w-0 leading-none">
              <p className="truncate text-sm font-black tracking-tight">
                KRIKBUZZ <span className="text-turf">LIVE</span>
              </p>
              <p className="mt-0.5 truncate text-[10px] font-medium text-muted tnum">
                {match ? `${match.battingTeam.code} v ${match.bowlingTeam.code} · ${match.format}` : 'AI Cricket Match Centre'}
              </p>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <DataSourcePill />
            <ConnectionPill status={m.connection} />
            <button
              type="button"
              onClick={() => {
                void m.toggleNotifications().then((enabled) => {
                  if (enabled) showToast('Wicket alerts on — you will get a push when a wicket falls.');
                  else if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
                    showToast('Notifications are blocked in your browser settings.');
                  } else showToast('Wicket alerts off.');
                });
              }}
              aria-pressed={m.notificationsEnabled}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                m.notificationsEnabled ? 'border-gold/40 bg-gold/10 text-gold' : 'border-white/10 bg-white/[0.03] text-muted hover:text-ink'
              }`}
              title={m.notificationsEnabled ? 'Wicket push notifications on' : 'Alert me on wickets'}
              aria-label={m.notificationsEnabled ? 'Turn off wicket notifications' : 'Alert me on wickets'}
            >
              {m.notificationsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            </button>

            {auth.user ? (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-crimson/30 bg-crimson/10 px-2 text-[11px] font-bold text-crimson transition hover:bg-crimson/20"
                    aria-label="Open admin simulation panel"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Admin</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    auth.logout();
                    showToast('Signed out.');
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[11px] font-semibold text-ink/90 transition hover:bg-white/[0.08]"
                  title={`Signed in as ${auth.user.email} — click to sign out`}
                >
                  <UserRound className="h-3.5 w-3.5" />
                  <span className="hidden max-w-[80px] truncate sm:inline">{auth.user.name}</span>
                  <LogOut className="h-3.5 w-3.5 text-muted" />
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAuthOpen(true)} className="btn-primary h-8 rounded-lg px-3 py-0 text-xs">
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <Scoreboard scorecard={m.scorecard} balls={m.balls} onRefresh={() => void m.refresh()} />
      <CelebrationOverlay celebration={m.celebration} />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4 lg:pb-10">
        <nav className="mb-4 hidden w-fit items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 lg:flex" aria-label="Sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === item.id ? 'bg-turf text-obsidian' : 'text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="min-w-0">
            {/* Plain keyed div: tab content must mount even when the browser
                pauses animations (reduced motion, background tab, preview). */}
            <div key={tab}>
                {tab === 'live' && (
                  <LiveTab
                    scorecard={m.scorecard}
                    balls={m.balls}
                    predictions={m.myPredictions}
                    predictionLock={m.predictionLock}
                    isLoggedIn={Boolean(auth.user)}
                    onNeedAuth={() => setAuthOpen(true)}
                    onPredict={m.predict}
                    onToast={showToast}
                    celebration={m.celebration}
                  />
                )}
                {tab === 'scorecard' && <ScorecardTab scorecard={m.scorecard} />}
                {tab === 'predict' && (
                  <PredictTab
                    scorecard={m.scorecard}
                    predictions={m.myPredictions}
                    leaderboard={m.leaderboard}
                    predictionLock={m.predictionLock}
                    isLoggedIn={Boolean(auth.user)}
                    currentUserId={auth.user?.id}
                    onNeedAuth={() => setAuthOpen(true)}
                    onPredict={m.predict}
                    onToast={showToast}
                  />
                )}
                {tab === 'chat' && (
                  <ChatTab
                    messages={m.chat}
                    currentUserId={auth.user?.id}
                    isLoggedIn={Boolean(auth.user)}
                    onNeedAuth={() => setAuthOpen(true)}
                    onSend={m.sendChat}
                  />
                )}
                {tab === 'ask' && <AskTab onAsk={m.ask} />}
            </div>
          </div>

          <aside className="hidden space-y-4 lg:block" aria-label="Match command centre">
            <QuickPredict
              scorecard={m.scorecard}
              predictions={m.myPredictions}
              predictionLock={m.predictionLock}
              isLoggedIn={Boolean(auth.user)}
              onNeedAuth={() => setAuthOpen(true)}
              onPredict={m.predict}
              onToast={showToast}
              compact
            />
            <LeaderboardCard rows={m.leaderboard} currentUserId={auth.user?.id} limit={5} />
            <section className="glass p-4" aria-labelledby="rail-chat-title">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="rail-chat-title" className="flex items-center gap-1.5 text-sm font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-turf" /> From the stands
                </h2>
                <button type="button" onClick={() => setTab('chat')} className="text-[11px] font-semibold text-turf hover:underline">
                  Open chat
                </button>
              </div>
              {m.chat.length === 0 ? (
                <p className="text-xs text-muted">No messages yet. Be the first voice in the crowd.</p>
              ) : (
                <ul className="space-y-2">
                  {m.chat.slice(-3).map((message) => (
                    <li key={message.id} className="text-xs">
                      <span className="font-semibold text-ink/80">{message.name}</span>
                      <span className="ml-1.5 text-[10px] text-muted tnum">{clock(message.createdAt)}</span>
                      <p className="truncate text-muted">{message.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </main>

      <BottomNav tab={tab} onChange={setTab} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={auth.login}
        onSignup={auth.signup}
        onToast={showToast}
      />
      <AdminDrawer
        open={adminOpen && isAdmin}
        onClose={() => setAdminOpen(false)}
        paused={Boolean(match?.paused)}
        speedMs={match?.speedMs ?? 3000}
        onAction={m.admin}
        onToast={showToast}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-8"
            role="status"
          >
            <div className="rounded-xl border border-turf/30 bg-[#0C1322]/95 px-4 py-2 text-sm font-medium shadow-card backdrop-blur">
              {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div aria-live="polite" className="sr-only">{m.liveRegion}</div>
      <div aria-live="assertive" className="sr-only">
        {m.celebration?.kind === 'wicket' ? `${m.celebration.ball.batsman} is out.` : ''}
      </div>
    </div>
  );
}
