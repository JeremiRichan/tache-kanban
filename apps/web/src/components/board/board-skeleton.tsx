import { TASK_STATUSES } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/constants';

export function BoardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3" aria-label="Chargement du tableau" aria-busy="true">
      {TASK_STATUSES.map((status) => (
        <div key={status} className="rounded-2xl bg-slate-100/70 p-3">
          <div className="flex items-center justify-between px-1 pb-3">
            <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-6 animate-pulse rounded-full bg-slate-200" />
          </div>
          <span className="sr-only">{STATUS_LABELS[status]}</span>
          <div className="space-y-3">
            {[0, 1].map((index) => (
              <div key={index} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 h-3 w-full animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="mt-4 flex items-center gap-2">
                  <div className="h-6 w-6 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
