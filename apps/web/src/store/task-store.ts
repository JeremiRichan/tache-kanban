import { create } from 'zustand';
import { api } from '@/lib/api';
import { ALL_ASSIGNEES, UNASSIGNED } from '@/lib/constants';
import type { CreateTaskInput, Task, TaskStatus, UpdateTaskInput, User } from '@/lib/types';

export interface TaskFilters {
  search: string;
  /** 'all', 'unassigned' ou un identifiant utilisateur. */
  assigneeId: string;
}

interface TaskStore {
  // Données serveur
  tasks: Task[];
  users: User[];

  // État client
  filters: TaskFilters;
  isLoading: boolean;
  isSaving: boolean;
  hasLoaded: boolean;
  /** Mutations optimistes en cours, pour éviter qu'un double clic ne crée une course. */
  pendingTaskIds: string[];
  error: string | null;
  formError: string | null;
  isFormOpen: boolean;
  /** Identifiant seulement : la tâche est relue depuis `tasks` par sélecteur (pas de copie). */
  editingTaskId: string | null;
  deleteTargetId: string | null;

  // Actions exigées par le sujet
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<boolean>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<boolean>;
  moveTask: (id: string, status: TaskStatus) => Promise<void>;
  assignTask: (id: string, assigneeId: string | null) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Actions de confort
  fetchInitialData: () => Promise<void>;
  setSearch: (search: string) => void;
  setAssigneeFilter: (assigneeId: string) => void;
  resetFilters: () => void;
  openCreateForm: () => void;
  openEditForm: (task: Task) => void;
  closeForm: () => void;
  requestDelete: (task: Task) => void;
  cancelDelete: () => void;
  clearError: () => void;
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Une erreur inattendue est survenue.';
}

const emptyFilters: TaskFilters = { search: '', assigneeId: ALL_ASSIGNEES };

export const useTaskStore = create<TaskStore>()((set, get) => ({
  tasks: [],
  users: [],
  filters: { ...emptyFilters },
  isLoading: false,
  isSaving: false,
  hasLoaded: false,
  pendingTaskIds: [],
  error: null,
  formError: null,
  isFormOpen: false,
  editingTaskId: null,
  deleteTargetId: null,

  // Évite le double appel de React Strict Mode (et les doubles clics sur « Réessayer »).
  fetchInitialData: async () => {
    if (get().isLoading) {
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const [tasks, users] = await Promise.all([api.getTasks(), api.getUsers()]);
      set({ tasks, users, isLoading: false, hasLoaded: true });
    } catch (error) {
      set({ isLoading: false, hasLoaded: true, error: extractErrorMessage(error) });
    }
  },

  fetchTasks: async () => {
    if (get().isLoading) {
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const tasks = await api.getTasks();
      set({ tasks, isLoading: false, hasLoaded: true });
    } catch (error) {
      set({ isLoading: false, hasLoaded: true, error: extractErrorMessage(error) });
    }
  },

  addTask: async (input) => {
    if (get().isSaving) {
      return false;
    }

    set({ isSaving: true, formError: null, error: null });

    try {
      const task = await api.createTask(input);
      set((state) => ({
        tasks: [task, ...state.tasks],
        isSaving: false,
        isFormOpen: false,
        editingTaskId: null,
      }));
      return true;
    } catch (error) {
      set({ isSaving: false, formError: extractErrorMessage(error) });
      return false;
    }
  },

  updateTask: async (id, input) => {
    if (get().isSaving) {
      return false;
    }

    set({ isSaving: true, formError: null, error: null });

    try {
      const updatedTask = await api.updateTask(id, input);
      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? updatedTask : task)),
        isSaving: false,
        isFormOpen: false,
        editingTaskId: null,
      }));
      return true;
    } catch (error) {
      set({ isSaving: false, formError: extractErrorMessage(error) });
      return false;
    }
  },

  // Optimiste : la carte bouge immédiatement et revient en arrière si l'API échoue.
  moveTask: async (id, status) => {
    const previousTask = get().tasks.find((task) => task.id === id);

    if (!previousTask || previousTask.status === status || get().pendingTaskIds.includes(id)) {
      return;
    }

    set((state) => ({
      tasks: state.tasks.map((task) => (task.id === id ? { ...task, status } : task)),
      pendingTaskIds: [...state.pendingTaskIds, id],
      error: null,
    }));

    try {
      const updatedTask = await api.updateTask(id, { status });
      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? updatedTask : task)),
      }));
    } catch (error) {
      set((state) => ({
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, status: previousTask.status } : task,
        ),
        error: extractErrorMessage(error),
      }));
    } finally {
      set((state) => ({
        pendingTaskIds: state.pendingTaskIds.filter((pendingId) => pendingId !== id),
      }));
    }
  },

  // Même logique optimiste pour l'assigné, utilisée par le sélecteur de la carte.
  assignTask: async (id, assigneeId) => {
    const { tasks, users } = get();
    const previousTask = tasks.find((task) => task.id === id);

    if (
      !previousTask ||
      (previousTask.assignee?.id ?? null) === assigneeId ||
      get().pendingTaskIds.includes(id)
    ) {
      return;
    }

    const nextAssignee = assigneeId ? (users.find((user) => user.id === assigneeId) ?? null) : null;

    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, assignee: nextAssignee } : task,
      ),
      pendingTaskIds: [...state.pendingTaskIds, id],
      error: null,
    }));

    try {
      const updatedTask = await api.updateTask(id, { assigneeId });
      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? updatedTask : task)),
      }));
    } catch (error) {
      set((state) => ({
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, assignee: previousTask.assignee } : task,
        ),
        error: extractErrorMessage(error),
      }));
    } finally {
      set((state) => ({
        pendingTaskIds: state.pendingTaskIds.filter((pendingId) => pendingId !== id),
      }));
    }
  },

  // Suppression optimiste, restaurée à sa position d'origine si l'API échoue.
  deleteTask: async (id) => {
    const { tasks } = get();
    const removedIndex = tasks.findIndex((task) => task.id === id);

    if (removedIndex === -1) {
      return;
    }

    const removedTask = tasks[removedIndex];

    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== id),
      deleteTargetId: null,
      error: null,
    }));

    try {
      await api.deleteTask(id);
    } catch (error) {
      set((state) => {
        const restoredTasks = [...state.tasks];
        restoredTasks.splice(Math.min(removedIndex, restoredTasks.length), 0, removedTask);
        return { tasks: restoredTasks, error: extractErrorMessage(error) };
      });
    }
  },

  setSearch: (search) => {
    set((state) => ({ filters: { ...state.filters, search } }));
  },

  setAssigneeFilter: (assigneeId) => {
    set((state) => ({ filters: { ...state.filters, assigneeId } }));
  },

  resetFilters: () => {
    set({ filters: { ...emptyFilters } });
  },

  openCreateForm: () => {
    set({ isFormOpen: true, editingTaskId: null, formError: null });
  },

  openEditForm: (task) => {
    set({ isFormOpen: true, editingTaskId: task.id, formError: null });
  },

  closeForm: () => {
    set({ isFormOpen: false, editingTaskId: null, formError: null, isSaving: false });
  },

  requestDelete: (task) => {
    set({ deleteTargetId: task.id });
  },

  cancelDelete: () => {
    set({ deleteTargetId: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));

/**
 * Le filtrage vit dans un sélecteur : les tâches ne sont stockées qu'une fois et
 * la liste visible est toujours dérivée de `tasks + filters`, jamais dupliquée.
 */
export const selectFilteredTasks = (state: TaskStore): Task[] => {
  const search = state.filters.search.trim().toLocaleLowerCase('fr');
  const { assigneeId } = state.filters;

  return state.tasks.filter((task) => {
    if (search && !task.title.toLocaleLowerCase('fr').includes(search)) {
      return false;
    }

    if (assigneeId === UNASSIGNED) {
      return task.assignee === null;
    }

    if (assigneeId !== ALL_ASSIGNEES) {
      return task.assignee?.id === assigneeId;
    }

    return true;
  });
};

export const selectHasActiveFilters = (state: TaskStore): boolean =>
  state.filters.search.trim().length > 0 || state.filters.assigneeId !== ALL_ASSIGNEES;

function findTaskById(tasks: Task[], id: string | null): Task | null {
  if (id === null) {
    return null;
  }

  return tasks.find((task) => task.id === id) ?? null;
}

/** Tâche ouverte dans le formulaire, toujours lue dans sa version la plus récente. */
export const selectEditingTask = (state: TaskStore): Task | null =>
  findTaskById(state.tasks, state.editingTaskId);

/** Tâche dont la suppression attend une confirmation. */
export const selectDeleteTarget = (state: TaskStore): Task | null =>
  findTaskById(state.tasks, state.deleteTargetId);
