import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Pagination } from '../components/Pagination';
import { TaskFilters } from '../components/TaskFilters';
import { TaskFormDialog } from '../components/TaskFormDialog';
import { TaskList } from '../components/TaskList';
import { TaskStats } from '../components/TaskStats';
import { Toast } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { useTasks } from '../hooks/useTasks';
import type { TaskFormData } from '../schemas/taskSchema';
import type {
  FilterStatus,
  Priority,
  PriorityFilter,
  SortOrder,
  Task,
  ToastMessage,
  ToastType,
} from '../types/task';
import './TasksPage.scss';

const PAGE_SIZE = 10;

const PRIORITY_WEIGHTS: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function parseStatus(value: string | null): FilterStatus {
  if (value === 'completed' || value === 'uncompleted') {
    return value;
  }
  return 'all';
}

function parsePriority(value: string | null): PriorityFilter {
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'all';
}

function parseSort(value: string | null): SortOrder {
  if (value === 'priority-desc' || value === 'priority-asc') {
    return value;
  }
  return 'default';
}

function parsePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export const TasksPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Фільтри та пагінація зберігаються безпосередньо в URL query params
  const filter = parseStatus(searchParams.get('status'));
  const priorityFilter = parsePriority(searchParams.get('priority'));
  const sortOrder = parseSort(searchParams.get('sort'));
  const page = parsePage(searchParams.get('page'));

  const [dialogState, setDialogState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    task?: Task;
  }>({ open: false, mode: 'create' });

  const [deleteCandidate, setDeleteCandidate] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, type: ToastType = 'info') => {
    setToast({
      id: Date.now(),
      text,
      type,
      durationMs: 3000,
    });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setToast(null);
    }, toast.durationMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [toast]);

  const {
    tasks,
    total,
    status,
    error,
    retry,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
  } = useTasks({
    page,
    pageSize: PAGE_SIZE,
    onNotify: showToast,
  });

  const totalOnPage = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const uncompletedCount = totalOnPage - completedCount;

  useEffect(() => {
    document.title = `Study Planner — ${uncompletedCount} active tasks`;
  }, [uncompletedCount]);

  const displayedTasks = useMemo(() => {
    let result = tasks;

    if (filter === 'completed') {
      result = result.filter((t) => t.completed);
    } else if (filter === 'uncompleted') {
      result = result.filter((t) => !t.completed);
    }

    if (priorityFilter !== 'all') {
      result = result.filter((t) => t.priority === priorityFilter);
    }

    if (sortOrder === 'priority-desc') {
      result = [...result].sort(
        (a, b) => PRIORITY_WEIGHTS[b.priority] - PRIORITY_WEIGHTS[a.priority],
      );
    } else if (sortOrder === 'priority-asc') {
      result = [...result].sort(
        (a, b) => PRIORITY_WEIGHTS[a.priority] - PRIORITY_WEIGHTS[b.priority],
      );
    }

    return result;
  }, [tasks, filter, priorityFilter, sortOrder]);

  const updateQueryParam = useCallback(
    (key: string, value: string, defaultValue: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === defaultValue) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const requireAuthOrRedirect = useCallback(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location,
          message: 'Увійдіть, щоб створювати, редагувати або видаляти завдання.',
        },
      });
      return false;
    }
    return true;
  }, [isAuthenticated, navigate, location]);

  const handleOpenCreate = () => {
    if (!requireAuthOrRedirect()) {
      return;
    }
    setDialogState({ open: true, mode: 'create' });
  };

  const handleOpenEdit = (task: Task) => {
    if (!requireAuthOrRedirect()) {
      return;
    }
    setDialogState({ open: true, mode: 'edit', task });
  };

  const handleRequestDelete = (task: Task) => {
    if (!requireAuthOrRedirect()) {
      return;
    }
    setDeleteCandidate(task);
  };

  const handleToggle = async (id: number) => {
    if (!requireAuthOrRedirect()) {
      return;
    }
    await toggleTask(id);
  };

  const handleDialogSubmit = async (data: TaskFormData) => {
    if (!requireAuthOrRedirect()) {
      return;
    }

    if (dialogState.mode === 'edit' && dialogState.task) {
      await updateTask(dialogState.task.id, data);
    } else {
      await createTask(data);
    }

    setDialogState({ open: false, mode: 'create' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate || !requireAuthOrRedirect()) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteTask(deleteCandidate.id);
      setDeleteCandidate(null);
    } catch {
      // Повідомлення про помилку вже показано через Toast
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="tasks-page">
      <TaskStats
        total={totalOnPage}
        completed={completedCount}
        uncompleted={uncompletedCount}
      />

      <div className="tasks-page__toolbar">
        <button
          type="button"
          className="tasks-page__create-btn"
          onClick={handleOpenCreate}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>+ Додати завдання</span>
        </button>

        <button
          type="button"
          className="tasks-page__refresh-btn"
          disabled={status === 'loading'}
          onClick={retry}
        >
          {status === 'loading' ? 'Завантаження...' : 'Оновити з API'}
        </button>
      </div>

      {!isAuthenticated && (
        <p className="tasks-page__auth-hint">
          Режим гостя: перегляд доступний без входу. Для створення, редагування
          чи видалення завдань потрібно авторизуватися.
        </p>
      )}

      <section className="study-planner__list-section">
        <div className="study-planner__list-header">
          <h1 className="study-planner__list-title">Список завдань</h1>
          <span className="study-planner__list-count">
            На сторінці: {displayedTasks.length} з {totalOnPage}
          </span>
        </div>

        <TaskFilters
          currentFilter={filter}
          onFilterChange={(val) => updateQueryParam('status', val, 'all')}
          currentPriority={priorityFilter}
          onPriorityChange={(val) => updateQueryParam('priority', val, 'all')}
          totalCount={totalOnPage}
          completedCount={completedCount}
          uncompletedCount={uncompletedCount}
          currentSort={sortOrder}
          onSortChange={(val) => updateQueryParam('sort', val, 'default')}
        />

        <TaskList
          tasks={displayedTasks}
          totalOnPage={totalOnPage}
          status={status}
          error={error}
          onRetry={retry}
          onToggle={handleToggle}
          onEdit={handleOpenEdit}
          onRequestDelete={handleRequestDelete}
        />

        <Pagination
          currentPage={page}
          totalItems={total}
          pageSize={PAGE_SIZE}
          isLoading={status === 'loading'}
          onPageChange={(nextPage) =>
            updateQueryParam('page', String(nextPage), '1')
          }
        />
      </section>

      <TaskFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        task={dialogState.task}
        onClose={() => setDialogState({ open: false, mode: 'create' })}
        onSubmit={handleDialogSubmit}
      />

      {deleteCandidate && (
        <ConfirmDialog
          title="Підтвердження видалення"
          message={`Ви справді хочете видалити завдання «${deleteCandidate.title}»?`}
          isSubmitting={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
