import { ArrowLeft, History, Moon, ShieldCheck, Sun, Upload } from 'lucide-react';
import { PrepLabLogo } from './PrepLabLogo.tsx';
import type { CopyDictionary, Lang } from '../i18n/copy.ts';
import type { ThemeMode } from '../hooks/useTheme.ts';

interface TopBarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  hasDataset: boolean;
  historyCount: number;
  onOpenHistory: () => void;
  backLabel: string;
  onStepBack: () => void;
  onResetDataset: () => void;
  t: CopyDictionary;
}

export function TopBar({
  lang,
  onLangChange,
  theme,
  onToggleTheme,
  hasDataset,
  historyCount,
  onOpenHistory,
  backLabel,
  onStepBack,
  onResetDataset,
  t,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#F7F7F5]/90 backdrop-blur-md dark:bg-[#141517]/90">
      <div className="relative flex h-14 w-full items-center">
        {hasDataset && (
          <button
            type="button"
            onClick={onStepBack}
            title={backLabel}
            aria-label={backLabel}
            className="ml-3 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100 sm:ml-4 min-[1420px]:absolute min-[1420px]:left-4 min-[1420px]:ml-0"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </button>
        )}

        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={hasDataset ? onResetDataset : undefined}
            className={`flex items-center gap-2.5 text-left ${
              hasDataset ? 'cursor-pointer hover:opacity-85 transition-opacity' : 'cursor-default'
            }`}
          >
            <PrepLabLogo size={28} />
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                PrepLab
              </span>
              <span className="hidden text-xs text-[var(--text-muted)] md:inline">
                {t.brandTagline}
              </span>
            </div>
          </button>

          <span className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {t.privacyPill}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.actions.historyBtn}</span>
            {historyCount > 0 && (
              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)] tabular-nums">
                {historyCount}
              </span>
            )}
          </button>

          {hasDataset && (
            <button
              type="button"
              onClick={onResetDataset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.actions.newDataset}</span>
            </button>
          )}

          {/* EN / ID Language Toggle */}
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`cursor-pointer rounded-md px-2 py-1 transition-colors ${
                lang === 'en'
                  ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLangChange('id')}
              className={`cursor-pointer rounded-md px-2 py-1 transition-colors ${
                lang === 'id'
                  ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              ID
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.actions.switchThemeLight : t.actions.switchThemeDark}
            title={theme === 'dark' ? t.actions.switchThemeLight : t.actions.switchThemeDark}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        </div>
      </div>
    </header>
  );
}
