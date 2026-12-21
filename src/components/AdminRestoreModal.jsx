import {
  Clock,
  History,
  MessageSquare,
  RotateCcw,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const BACKUP_META = {
  menu_item: { badge: 'Menu Item', color: 'bg-primary-container text-primary', Icon: UtensilsCrossed },
  menu_reset: { badge: 'Menu Reset', color: 'bg-accent-container text-on-accent-container', Icon: UtensilsCrossed },
  brand_reset: { badge: 'Brand Reset', color: 'bg-surface-container-high text-on-surface', Icon: Store },
  stall_location_reset: { badge: 'Location Reset', color: 'bg-surface-container-high text-on-surface', Icon: Store },
  analytics_reset: { badge: 'Views Reset', color: 'bg-[#DBEAFE] text-[#1E3A8A]', Icon: History },
  review: { badge: 'Review', color: 'bg-accent-container text-on-accent-container', Icon: Star },
  reviews_reset: { badge: 'Reviews Reset', color: 'bg-accent-container text-on-accent-container', Icon: Star },
  feedback: { badge: 'Feedback', color: 'bg-surface-container-high text-on-surface', Icon: MessageSquare },
};

export default function AdminRestoreModal({ isOpen, onClose, onRestored }) {
  const { deletedBackups, restoreBackup, clearDeletedBackups } = useStore();

  if (!isOpen) return null;

  const list = Array.isArray(deletedBackups) ? deletedBackups : [];

  const handleRestore = (backup) => {
    const result = restoreBackup(backup.id);
    if (result?.ok && typeof onRestored === 'function') {
      onRestored(result.message);
    }
  };

  const handleClearAll = () => {
    if (
      window.confirm(
        'Permanently clear the Recycle Bin history? You will not be able to undo past deletions after this.'
      )
    ) {
      clearDeletedBackups();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-restore-title"
      className="fixed inset-0 z-50 bg-on-surface/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container rounded-2xl border border-outline-variant shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-accent-container text-on-accent-container shrink-0">
              <History className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h2
                id="admin-restore-title"
                className="font-headline text-headline-sm text-primary"
              >
                Undo &amp; Restore (Recycle Bin)
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Accidentally deleted or reset something? Tap <strong>Restore</strong> to bring it back immediately for all customers.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close restore history"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Backup List */}
        {list.length === 0 ? (
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-6 text-center flex flex-col items-center gap-2">
            <History className="w-8 h-8 text-on-surface-variant/60" aria-hidden="true" />
            <p className="font-title text-title-md text-primary font-bold">
              Nothing in Recycle Bin yet
            </p>
            <p className="font-body text-body-sm text-on-surface-variant max-w-md">
              Whenever you delete a menu item, reset the menu, delete a review, delete feedback, or reset views, a safety backup is saved here automatically (last 25 actions).
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
            {list.map((entry) => {
              const meta = BACKUP_META[entry.type] || {
                badge: 'Backup',
                color: 'bg-surface-container-high text-on-surface',
                Icon: History,
              };
              const Icon = meta.Icon;
              const timeText = entry.deletedAtMs
                ? new Date(entry.deletedAtMs).toLocaleString()
                : '';

              return (
                <div
                  key={entry.id}
                  className="bg-surface-container-low rounded-xl border border-outline-variant p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${meta.color}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-[10px] font-bold uppercase tracking-wide ${meta.color}`}
                        >
                          {meta.badge}
                        </span>
                        {timeText && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-on-surface-variant">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            <span>{timeText}</span>
                          </span>
                        )}
                      </div>
                      <p className="font-label text-body-sm font-semibold text-primary break-words">
                        {entry.label}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRestore(entry)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold hover:opacity-95 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <span className="font-body text-label-sm text-on-surface-variant">
            Saved automatically to cloud (keeps last 25 actions)
          </span>
          <div className="flex items-center gap-2">
            {list.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-variant hover:border-error text-on-surface-variant hover:text-error font-label text-label-sm"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-1.5 rounded-full bg-surface-container-high text-primary font-label text-label-sm font-bold hover:opacity-90"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
