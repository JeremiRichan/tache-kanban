'use client';

import { ALL_ASSIGNEES, UNASSIGNED } from '@/lib/constants';
import type { User } from '@/lib/types';
import type { TaskFilters } from '@/store/task-store';
import { SearchIcon } from '../ui/icons';

interface FiltersBarProps {
  filters: TaskFilters;
  users: User[];
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onAssigneeChange: (value: string) => void;
  onReset: () => void;
}

export function FiltersBar({
  filters,
  users,
  hasActiveFilters,
  onSearchChange,
  onAssigneeChange,
  onReset,
}: FiltersBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
      <label className="relative flex-1">
        <span className="sr-only">Rechercher une tâche par titre</span>
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={filters.search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Rechercher par titre…"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
        />
      </label>

      <div className="flex items-center gap-2">
        <label htmlFor="assignee-filter" className="whitespace-nowrap text-sm text-slate-500">
          Assigné à
        </label>
        <select
          id="assignee-filter"
          value={filters.assigneeId}
          onChange={(event) => onAssigneeChange(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 sm:min-w-40"
        >
          <option value={ALL_ASSIGNEES}>Toute l’équipe</option>
          <option value={UNASSIGNED}>Non assigné</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
        >
          Réinitialiser
        </button>
      )}
    </div>
  );
}
