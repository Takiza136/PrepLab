import { ArrowRight, Clock, FileSpreadsheet, Trash2, X } from 'lucide-react';
import type { CopyDictionary } from '../i18n/copy.ts';
import type { StoredSessionRecord } from '../store/historyDb.ts';
import { formatBytes } from '../utils/fileLoader.ts';

export function formatRelativeTime(timestamp: number, t: CopyDictionary): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return t.history.justNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t.history.minutesAgo(diffMin);
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return t.history.hoursAgo(diffHr);
  const diffDay = Math.floor(diffHr / 24);
  return t.history.daysAgo(diffDay);
}

interface HistoryDrawerProps {
  open: boolean;
  sessions: StoredSessionRecord[];
  activeSessionId: string | null;
  t: CopyDictionary;
  onClose: () => void;
  onResume: (record: StoredSessionRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  open,
  sessions,
  activeSessionId,
  t,
  onClose,
  onResume,
  onDelete,
  onClearAll,
}: HistoryDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label={t.history.closeAria}
        onClick={onClose}
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.history.drawerTitle}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.history.drawerTitle}
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {t.history.drawerSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.history.closeAria}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {sessions.length === 0 ? (
            <div className="studio-card px-5 py-10 text-center">
              <Clock className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                {t.history.emptyTitle}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.history.emptyHint}</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {sessions.map((item) => {
                const isActive = item.id === activeSessionId;
                const enabledSteps = item.steps.filter((s) => s.enabled !== false).length;
                return (
                  <li key={item.id} className="studio-card p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          <p
                            title={item.fileName}
                            className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]"
                          >
                            {item.fileName}
                          </p>
                          {isActive && (
                            <span className="shrink-0 rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                              {t.history.activeBadge}
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          <span>
                            {item.rowCount.toLocaleString()}×{item.colCount}
                          </span>
                          <span>·</span>
                          <span>{formatBytes(item.fileSize)}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(item.updatedAt, t)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        title={t.history.deleteAria}
                        aria-label={t.history.deleteAria}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                          {t.history.scoreDiff(item.beforeScore, item.afterScore)}
                        </span>
                        {enabledSteps > 0 && (
                          <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                            {t.history.stepsBadge(enabledSteps)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onResume(item);
                          onClose();
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                      >
                        <span>{t.history.resumeCta}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-50 dark:text-rose-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/40"
            >
              {t.history.clearAllBtn}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
