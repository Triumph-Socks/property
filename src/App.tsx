import { Component, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './lib/store';
import { AlertsSheet, BottomNav, SideRail, TopBar } from './components/nav';
import { ToastHost } from './components/ui';
import { buildAlerts } from './lib/engine';
import Dashboard from './screens/Dashboard';
import Units from './screens/Units';
import Rent from './screens/Rent';
import Utilities from './screens/Utilities';
import Ops from './screens/Ops';
import Lease from './screens/Lease';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-mist p-6">
          <div className="card max-w-sm p-6 text-center">
            <p className="font-display text-lg font-bold">Something went wrong</p>
            <p className="mt-2 text-[13px] text-slate-500">{this.state.error.message}</p>
            <button
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  /* ignore */
                }
                window.location.reload();
              }}
              className="mt-4 rounded-lg bg-pine px-4 py-2.5 text-[13px] font-bold text-emerald-50 transition hover:bg-pine-deep active:scale-95"
            >
              Reset data & reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Shell() {
  const { tab, toasts, state } = useApp();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alerts = buildAlerts(state);

  return (
    <div className="app-root min-h-screen bg-mist text-ink">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-dots opacity-60" />
        <div className="absolute -top-32 right-[-10%] h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="absolute bottom-[-20%] left-[-10%] h-[28rem] w-[28rem] rounded-full bg-emerald-300/25 blur-3xl" />
      </div>

      <TopBar onAlerts={() => setAlertsOpen(true)} alertCount={alerts.length} />

      <div className="relative z-10 mx-auto flex max-w-6xl gap-6 px-4 pb-28 pt-5 md:pb-10">
        <SideRail />
        <main className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {tab === 'pulse' && <Dashboard />}
              {tab === 'units' && <Units />}
              {tab === 'rent' && <Rent />}
              {tab === 'bills' && <Utilities />}
              {tab === 'ops' && <Ops />}
              {tab === 'lease' && <Lease />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav />
      <AlertsSheet open={alertsOpen} onClose={() => setAlertsOpen(false)} />
      <ToastHost toasts={toasts} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Shell />
      </AppProvider>
    </ErrorBoundary>
  );
}
