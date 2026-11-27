import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { taskSchema, type TaskFormData } from '../schemas/taskSchema';
import type { Task } from '../types/task';
import './TaskFormDialog.scss';

export type TaskFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  task?: Task;
  onClose: () => void;
  onSubmit: (data: TaskFormData) => Promise<void>;
};

const CATEGORY_SUGGESTIONS = [
  'React',
  'TypeScript',
  'Веб-системи',
  'Архітектура ПЗ',
  'General',
  'Інше',
];

export const TaskFormDialog: React.FC<TaskFormDialogProps> = ({
  open,
  mode,
  task,
  onClose,
  onSubmit,
}) => {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      category: task?.category ?? 'React',
      priority: task?.priority ?? 'medium',
    },
  });

  // Скидання полів та автофокус при відкритті або зміні режиму/завдання
  useEffect(() => {
    if (!open) {
      return;
    }

    reset({
      title: mode === 'edit' ? (task?.title ?? '') : '',
      description: mode === 'edit' ? (task?.description ?? '') : '',
      category: mode === 'edit' ? (task?.category ?? 'General') : 'React',
      priority: mode === 'edit' ? (task?.priority ?? 'medium') : 'medium',
    });

    const timer = window.setTimeout(() => {
      setFocus('title');
    }, 0);

    return () => window.clearTimeout(timer);
  }, [open, mode, task, reset, setFocus]);

  // Закриття по Escape (доступність)
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isSubmitting, onClose]);

  if (!open) {
    return null;
  }

  const handleFormSubmit = async (data: TaskFormData) => {
    setSubmitError(null);
    try {
      await onSubmit(data);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Не вдалося зберегти завдання',
      );
    }
  };

  return (
    <div
      className="task-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-dialog-heading"
      onClick={() => !isSubmitting && onClose()}
    >
      <div className="task-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="task-dialog__header">
          <h2 id="task-dialog-heading" className="task-dialog__heading">
            {mode === 'edit' ? 'Редагувати завдання' : 'Нове завдання'}
          </h2>
          <button
            type="button"
            className="task-dialog__close-btn"
            aria-label="Закрити діалог"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
          <div className="task-dialog__grid">
            <div className="task-dialog__field task-dialog__field--full">
              <label className="task-dialog__label" htmlFor="dialog-task-title">
                Назва завдання <span className="task-dialog__required">*</span>
              </label>
              <input
                id="dialog-task-title"
                type="text"
                className={`task-dialog__input ${
                  errors.title ? 'task-dialog__input--invalid' : ''
                }`}
                placeholder="Наприклад: Реалізувати маршрутизацію"
                disabled={isSubmitting}
                {...register('title')}
              />
              {errors.title && (
                <span className="task-dialog__error">
                  {errors.title.message}
                </span>
              )}
            </div>

            <div className="task-dialog__field">
              <label
                className="task-dialog__label"
                htmlFor="dialog-task-category"
              >
                Категорія <span className="task-dialog__required">*</span>
              </label>
              <input
                id="dialog-task-category"
                type="text"
                list="dialog-categories-list"
                className={`task-dialog__input ${
                  errors.category ? 'task-dialog__input--invalid' : ''
                }`}
                disabled={isSubmitting}
                {...register('category')}
              />
              <datalist id="dialog-categories-list">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {errors.category && (
                <span className="task-dialog__error">
                  {errors.category.message}
                </span>
              )}
            </div>

            <div className="task-dialog__field">
              <label
                className="task-dialog__label"
                htmlFor="dialog-task-priority"
              >
                Пріоритет
              </label>
              <select
                id="dialog-task-priority"
                className="task-dialog__select"
                disabled={isSubmitting}
                {...register('priority')}
              >
                <option value="low">Низький</option>
                <option value="medium">Середній</option>
                <option value="high">Високий</option>
              </select>
            </div>

            <div className="task-dialog__field task-dialog__field--full">
              <label
                className="task-dialog__label"
                htmlFor="dialog-task-description"
              >
                Опис / Нотатки
              </label>
              <textarea
                id="dialog-task-description"
                className="task-dialog__textarea"
                rows={3}
                placeholder="Деталі, нотатки до завдання..."
                disabled={isSubmitting}
                {...register('description')}
              />
              {errors.description && (
                <span className="task-dialog__error">
                  {errors.description.message}
                </span>
              )}
            </div>
          </div>

          {submitError && (
            <div className="task-dialog__server-error" role="alert">
              {submitError}
            </div>
          )}

          <div className="task-dialog__actions">
            <button
              type="button"
              className="task-dialog__cancel-btn"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="task-dialog__submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Збереження...'
                : mode === 'edit'
                  ? 'Зберегти зміни'
                  : 'Створити завдання'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
