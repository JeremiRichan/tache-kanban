'use client';

import { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { TASK_STATUSES, type CreateTaskInput, type Task, type TaskStatus } from '@/lib/types';
import {
  selectDeleteTarget,
  selectEditingTask,
  selectFilteredTasks,
  selectHasActiveFilters,
  useTaskStore,
} from '@/store/task-store';
import { Avatar } from '@/components/ui/avatar';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ErrorBanner } from '@/components/ui/error-banner';
import { PlusIcon } from '@/components/ui/icons';
import { BoardColumn } from './board-column';
import { BoardSkeleton } from './board-skeleton';
import { FiltersBar } from './filters-bar';
import { TaskFormModal } from './task-form-modal';

/** Au-delà de ce délai, on explique que l'API se réveille (hébergement gratuit). */
const SLOW_LOADING_DELAY_MS = 4_000;

export function Board() {
  const filteredTasks = useTaskStore(useShallow(selectFilteredTasks));
  const hasActiveFilters = useTaskStore(selectHasActiveFilters);

  const users = useTaskStore((state) => state.users);
  const filters = useTaskStore((state) => state.filters);
  const taskCount = useTaskStore((state) => state.tasks.length);
  const isLoading = useTaskStore((state) => state.isLoading);
  const hasLoaded = useTaskStore((state) => state.hasLoaded);
  const isSaving = useTaskStore((state) => state.isSaving);
  const error = useTaskStore((state) => state.error);
  const formError = useTaskStore((state) => state.formError);
  const isFormOpen = useTaskStore((state) => state.isFormOpen);
  const editingTaskId = useTaskStore((state) => state.editingTaskId);
  const editingTask = useTaskStore(selectEditingTask);
  const deleteTarget = useTaskStore(selectDeleteTarget);

  const fetchInitialData = useTaskStore((state) => state.fetchInitialData);
  const addTask = useTaskStore((state) => state.addTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const moveTask = useTaskStore((state) => state.moveTask);
  const assignTask = useTaskStore((state) => state.assignTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const setSearch = useTaskStore((state) => state.setSearch);
  const setAssigneeFilter = useTaskStore((state) => state.setAssigneeFilter);
  const resetFilters = useTaskStore((state) => state.resetFilters);
  const openCreateForm = useTaskStore((state) => state.openCreateForm);
  const openEditForm = useTaskStore((state) => state.openEditForm);
  const closeForm = useTaskStore((state) => state.closeForm);
  const requestDelete = useTaskStore((state) => state.requestDelete);
  const cancelDelete = useTaskStore((state) => state.cancelDelete);
  const clearError = useTaskStore((state) => state.clearError);

  const [isSlowLoading, setIsSlowLoading] = useState(false);

  useEffect(() => {
    void fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (!isLoading) {
      return;
    }

    const slowLoadingTimer = setTimeout(() => setIsSlowLoading(true), SLOW_LOADING_DELAY_MS);

    return () => {
      clearTimeout(slowLoadingTimer);
      setIsSlowLoading(false);
    };
  }, [isLoading]);

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
    };

    for (const task of filteredTasks) {
      grouped[task.status].push(task);
    }

    return grouped;
  }, [filteredTasks]);

  const handleSubmit = (input: CreateTaskInput) =>
    editingTaskId ? updateTask(editingTaskId, input) : addTask(input);

  const showSkeleton = !hasLoaded;
  const isRefreshing = isLoading && hasLoaded;
  const showGlobalEmpty = hasLoaded && !error && taskCount === 0;
  const showNoResults = hasLoaded && !error && taskCount > 0 && filteredTasks.length === 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            Tableau de tâches
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mini Kanban
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organisez le travail de l’équipe et suivez l’avancement en un coup d’œil.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {users.length > 0 && (
            <div
              className="hidden items-center sm:flex"
              role="group"
              aria-label="Membres de l’équipe"
            >
              {users.slice(0, 4).map((user) => (
                <span key={user.id} className="-ml-2 first:ml-0">
                  <Avatar user={user} size="md" />
                </span>
              ))}
              {users.length > 4 && (
                <span className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-600 ring-2 ring-white">
                  +{users.length - 4}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
          >
            <PlusIcon className="h-4 w-4" />
            Nouvelle tâche
          </button>
        </div>
      </header>

      <div className="mt-6 space-y-4">
        <FiltersBar
          filters={filters}
          users={users}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={setSearch}
          onAssigneeChange={setAssigneeFilter}
          onReset={resetFilters}
        />

        {isSlowLoading && (
          <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700">
            Le serveur de démonstration se réveille, le premier chargement peut prendre jusqu’à une
            minute…
          </p>
        )}

        {isRefreshing && !isSlowLoading && (
          <p role="status" className="text-xs text-slate-400">
            Actualisation du tableau…
          </p>
        )}

        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => void fetchInitialData()}
            onDismiss={clearError}
          />
        )}

        {showSkeleton ? (
          <BoardSkeleton />
        ) : showGlobalEmpty ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-slate-800">Aucune tâche pour le moment</h2>
            <p className="mt-1 text-sm text-slate-500">
              Créez votre première tâche pour démarrer le tableau.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <PlusIcon className="h-4 w-4" />
              Créer une tâche
            </button>
          </div>
        ) : showNoResults ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-slate-800">Aucun résultat</h2>
            <p className="mt-1 text-sm text-slate-500">
              Aucune tâche ne correspond à votre recherche ou au filtre sélectionné.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 text-sm font-semibold text-indigo-600 hover:underline"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {TASK_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                status={status}
                tasks={tasksByStatus[status]}
                users={users}
                onEdit={openEditForm}
                onDelete={requestDelete}
                onMove={(id, nextStatus) => void moveTask(id, nextStatus)}
                onAssign={(id, assigneeId) => void assignTask(id, assigneeId)}
              />
            ))}
          </div>
        )}
      </div>

      {/* La `key` remonte le formulaire à chaque ouverture : ses champs repartent de la tâche. */}
      <TaskFormModal
        key={isFormOpen ? (editingTaskId ?? 'new') : 'closed'}
        open={isFormOpen}
        task={editingTask}
        users={users}
        isSaving={isSaving}
        error={formError}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        task={deleteTarget}
        onCancel={cancelDelete}
        onConfirm={(id) => void deleteTask(id)}
      />
    </div>
  );
}
