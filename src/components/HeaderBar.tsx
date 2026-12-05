import {
  Wifi,
  WifiOff,
  History,
  ShieldCheck,
  TestTube2,
} from "lucide-react";

interface HeaderBarProps {
  step: 1 | 2 | 3;
  onStepClick: (s: 1 | 2 | 3) => void;
  canAccessStep3: boolean;
  isOnline: boolean;
  simulateOffline: boolean;
  onToggleSimulateOffline: () => void;
  savedCount: number;
  queuedCount: number;
  onOpenLog: () => void;
}

export function HeaderBar({
  step,
  onStepClick,
  canAccessStep3,
  isOnline,
  simulateOffline,
  onToggleSimulateOffline,
  savedCount,
  queuedCount,
  onOpenLog,
}: HeaderBarProps) {
  const effectiveOnline = isOnline && !simulateOffline;

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-[#12372A] text-white shadow-sm no-print">
      <div className="mx-auto max-w-xl px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight">
                FasalGuard Bihar
              </h1>
              <p className="text-[11px] text-emerald-200/90">
                Crop Health Triage &amp; Exact Katha Dosage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenLog}
              className="relative flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              title="Field Log & Offline Queue"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log</span>
              {(savedCount > 0 || queuedCount > 0) && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-900">
                  {savedCount + queuedCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Network Status + Demo Offline Toggle */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/20 px-2.5 py-1.5 text-xs">
          <div className="flex items-center gap-1.5">
            {effectiveOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-300" />
                <span className="font-medium text-emerald-200">
                  Online · AI + Offline Engine Ready
                </span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-medium text-amber-200">
                  {simulateOffline
                    ? "Simulated Offline · 0 kbps Local Engine"
                    : "No Signal · Running Local Offline Engine"}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSimulateOffline}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
              simulateOffline
                ? "bg-amber-400 text-slate-900"
                : "bg-white/10 text-emerald-100 hover:bg-white/20"
            }`}
          >
            <TestTube2 className="h-3 w-3" />
            {simulateOffline ? "Exit Offline Test" : "Test Offline Mode"}
          </button>
        </div>

        {/* 3-Step Stepper */}
        <nav className="mt-2.5 grid grid-cols-3 gap-1.5" aria-label="Progress">
          {[
            { num: 1 as const, label: "1. Plot & Unit" },
            { num: 2 as const, label: "2. Symptoms" },
            { num: 3 as const, label: "3. Safe Dose" },
          ].map((item) => {
            const active = step === item.num;
            const disabled = item.num === 3 && !canAccessStep3;
            return (
              <button
                key={item.num}
                type="button"
                disabled={disabled}
                onClick={() => onStepClick(item.num)}
                className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition ${
                  active
                    ? "bg-amber-400 text-slate-950 shadow-sm"
                    : disabled
                    ? "cursor-not-allowed bg-white/5 text-white/35"
                    : "bg-white/10 text-emerald-100 hover:bg-white/20"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
