import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  ApiError,
  isAbortError,
  normalizeHttpError,
} from '../api/httpClient';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TaskFormDialog } from '../components/TaskFormDialog';
import { Toast } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { taskRepository } from '../repositories/taskRepository';
import type { TaskFormData } from '../schemas/taskSchema';
import type { AsyncStatus, Priority, Task, ToastMessage } from '../types/task';
import './TaskDetailsPage.scss';

const PRIORITY_TEXT: Record<Priority, string> = {
  high: 'Високий',
  medium: 'Середній',
  low: 'Низький',
};

function formatDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export const TaskDetailsPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const routeFallback = (location.state as { task?: Task } | null)?.task;
  const numericId = Number(taskId);
  const isValidId = Number.isInteger(numericId) && numericId > 0;

  const [task, setTask] = useState<Task | null>(null);
  const [status, setStatus] = useState<AsyncStatus>(
    isValidId ? 'loading' : 'error',
  );
  const [error, setError] = useState<string | null>(
    isValidId ? null : 'Некоректний ідентифікатор завдання',
  );
  const [reloadTick, setReloadTick] = useState(0);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      setToast({ id: Date.now(), text, type, durationMs: 3000 });
    },
    [],
  );

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), toast.durationMs);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isValidId) {
      return;
    }

    const controller = new AbortController();
    let isCancelled = false;

    const loadDetails = async () => {
      setStatus('loading');
      setError(null);

      try {
        const fetched = await taskRepository.getById(
          numericId,
          controller.signal,
        );
        if (!isCancelled) {
          setTask({
            ...fetched,
            description: routeFallback?.description || fetched.description,
            priority: routeFallback?.priority ?? fetched.priority,
            category: routeFallback?.category ?? fetched.category,
            createdBy: routeFallback?.createdBy ?? fetched.createdBy,
            createdAt: routeFallback?.createdAt ?? fetched.createdAt,
          });
          setStatus('success');
        }
      } catch (err) {
        if (isCancelled || isAbortError(err)) {
          return;
        }
        setError(normalizeHttpError(err).message);
        setStatus('error');
      }
    };

    void loadDetails();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [numericId, isValidId, reloadTick, routeFallback]);

  const requireAuthOrRedirect = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location,
          message: 'Увійдіть у систему, щоб редагувати або видаляти завдання.',
        },
      });
      return false;
    }
    return true;
  };

  const handleEditSubmit = async (data: TaskFormData) => {
    if (!task) {
      return;
    }
    if (!isAuthenticated) {
      throw new ApiError('Потрібна авторизація', { status: 401 });
    }

    const updated = await taskRepository.update(task.id, data);
    setTask((prev) => (prev ? { ...prev, ...updated } : prev));
    setIsEditOpen(false);
    showToast(`Завдання «${data.title}» оновлено`, 'success');
  };

  const handleConfirmDelete = async () => {
    if (!task || !requireAuthOrRedirect()) {
      return;
    }

    setIsDeleting(true);
    try {
      await taskRepository.delete(task.id);
      navigate('/tasks', { replace: true });
    } catch (err) {
      showToast(normalizeHttpError(err).message, 'error');
      setIsDeleting(false);
    }
  };

  return (
    <div className="task-details-page">
      <Link to="/tasks" className="task-details-page__back-link">
        ← Назад до списку завдань
      </Link>

      {status === 'loading' && (
        <div className="task-list__state" aria-busy="true">
          <div className="task-list__spinner" aria-hidden="true" />
          <h2 className="task-list__state-title">Завантаження деталей...</h2>
          <p className="task-list__state-subtitle">
            Запит до REST API для завдання #{taskId}
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="task-list__state task-list__state--error" role="alert">
          <h2 className="task-list__state-title">Помилка завантаження</h2>
          <p className="task-list__state-subtitle">
            {error ?? 'Не вдалося завантажити деталі завдання.'}
          </p>
          {isValidId && (
            <button
              type="button"
              className="task-list__retry-btn"
              onClick={() => setReloadTick((prev) => prev + 1)}
            >
              Спробувати ще
            </button>
          )}
        </div>
      )}

      {status === 'success' && task && (
        <article className="task-details-page__card">
          <div className="task-details-page__header">
            <div>
              <span className="task-details-page__id">Завдання #{task.id}</span>
              <h1 className="task-details-page__title">{task.title}</h1>
            </div>

            <div className="task-details-page__actions">
              <button
                type="button"
                className="task-details-page__edit-btn"
                onClick={() => {
                  if (requireAuthOrRedirect()) {
                    setIsEditOpen(true);
                  }
                }}
              >
                Редагувати
              </button>
              <button
                type="button"
                className="task-details-page__delete-btn"
                onClick={() => {
                  if (requireAuthOrRedirect()) {
                    setIsDeleteOpen(true);
                  }
                }}
              >
                Видалити
              </button>
            </div>
          </div>

          <div className="task-details-page__meta-grid">
            <div className="task-details-page__meta-item">
              <span className="task-details-page__meta-label">
                Стан виконання
              </span>
              <span
                className={`task-details-page__meta-value ${
                  task.completed
                    ? 'task-details-page__meta-value--done'
                    : 'task-details-page__meta-value--active'
                }`}
              >
                {task.completed ? 'Виконано' : 'У процесі'}
              </span>
            </div>

            <div className="task-details-page__meta-item">
              <span className="task-details-page__meta-label">Пріоритет</span>
              <span className="task-details-page__meta-value">
                {PRIORITY_TEXT[task.priority]}
              </span>
            </div>

            <div className="task-details-page__meta-item">
              <span className="task-details-page__meta-label">Категорія</span>
              <span className="task-details-page__meta-value">
                {task.category}
              </span>
            </div>

            <div className="task-details-page__meta-item">
              <span className="task-details-page__meta-label">
                Хто створив
              </span>
              <span className="task-details-page__meta-value">
                {task.createdBy}
              </span>
            </div>

            <div className="task-details-page__meta-item">
              <span className="task-details-page__meta-label">
                Дата створення
              </span>
              <span className="task-details-page__meta-value">
                {formatDate(task.createdAt)}
              </span>
            </div>
          </div>

          <div className="task-details-page__description-box">
            <span className="task-details-page__meta-label">
              Опис / Нотатки
            </span>
            <p className="task-details-page__description-text">
              {task.description || 'Опис не вказано (client-owned metadata)'}
            </p>
          </div>
        </article>
      )}

      {task && (
        <TaskFormDialog
          open={isEditOpen}
          mode="edit"
          task={task}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleEditSubmit}
        />
      )}

      {task && isDeleteOpen && (
        <ConfirmDialog
          title="Підтвердження видалення"
          message={`Ви справді хочете видалити завдання «${task.title}»?`}
          isSubmitting={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setIsDeleteOpen(false)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
