import { ApiError, httpClient } from '../api/httpClient';
import type { NewTaskDto, Task, UpdateTaskDto } from '../types/task';

interface ApiTodo {
  id: number;
  todo: string;
  completed: boolean;
  userId: number;
}

interface TodosResponse {
  todos: ApiTodo[];
  total: number;
  skip: number;
  limit: number;
}

interface DeleteTodoResponse extends ApiTodo {
  isDeleted: boolean;
  deletedOn: string;
}

export interface PaginatedTasksResult {
  tasks: Task[];
  total: number;
  skip: number;
  limit: number;
}

// DummyJSON симулює POST /todos/add (завжди повертає id: 255 і не зберігає його на сервері).
// Тримаємо реєстр створених у поточній сесії завдань, щоб їх можна було переглядати, редагувати і видаляти без 404.
const clientCreatedTasks = new Map<number, Task>();
let nextClientTaskId = 255;

function buildClientOwnedDate(seedId: number): string {
  // Client-owned metadata: детермінована дата для завдань із DummyJSON, бо сервер не повертає createdAt
  const baseDate = new Date('2026-11-01T10:00:00Z');
  baseDate.setDate(baseDate.getDate() + (seedId % 25));
  return baseDate.toISOString();
}

function toTask(apiTodo: ApiTodo): Task {
  return {
    id: apiTodo.id,
    title: apiTodo.todo,
    description: '',
    completed: apiTodo.completed,
    priority: 'medium',
    category: 'General',
    // Client-owned metadata (API не повертає ці поля; заповнюються на стороні клієнта)
    createdBy: `Користувач #${apiTodo.userId}`,
    createdAt: buildClientOwnedDate(apiTodo.id),
  };
}

export const taskRepository = {
  async getAll(params: {
    limit: number;
    skip: number;
    signal?: AbortSignal;
  }): Promise<PaginatedTasksResult> {
    const { limit, skip, signal } = params;
    const data = await httpClient.get<TodosResponse>(
      `/todos?limit=${limit}&skip=${skip}`,
      { signal },
    );

    return {
      tasks: data.todos.map(toTask),
      total: data.total,
      skip: data.skip,
      limit: data.limit,
    };
  },

  async getById(id: number, signal?: AbortSignal): Promise<Task> {
    try {
      const data = await httpClient.get<ApiTodo>(`/todos/${id}`, { signal });
      return toTask(data);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 404 &&
        clientCreatedTasks.has(id)
      ) {
        return clientCreatedTasks.get(id)!;
      }
      throw error;
    }
  },

  async create(dto: NewTaskDto, signal?: AbortSignal): Promise<Task> {
    const data = await httpClient.post<ApiTodo>(
      '/todos/add',
      {
        todo: dto.title,
        completed: false,
        userId: 1,
      },
      { signal, requiresAuth: true },
    );

    const uniqueId =
      clientCreatedTasks.has(data.id) || data.id < nextClientTaskId
        ? nextClientTaskId
        : data.id;
    nextClientTaskId = Math.max(nextClientTaskId + 1, uniqueId + 1);

    // Client-owned metadata: DummyJSON не зберігає description, priority, category, createdBy, createdAt
    const createdTask: Task = {
      ...toTask(data),
      id: uniqueId,
      description: dto.description,
      priority: dto.priority,
      category: dto.category,
      createdBy: dto.createdBy ?? 'Авторизований користувач',
      createdAt: new Date().toISOString(),
    };

    clientCreatedTasks.set(createdTask.id, createdTask);
    return createdTask;
  },

  async update(
    id: number,
    updates: UpdateTaskDto,
    signal?: AbortSignal,
  ): Promise<Partial<Task> & { id: number }> {
    const apiPayload: Record<string, unknown> = {};
    if (updates.title !== undefined) {
      apiPayload.todo = updates.title;
    }
    if (updates.completed !== undefined) {
      apiPayload.completed = updates.completed;
    }

    try {
      const data = await httpClient.patch<ApiTodo>(`/todos/${id}`, apiPayload, {
        signal,
        requiresAuth: true,
      });

      return {
        id: data.id,
        title: data.todo,
        completed: data.completed,
        ...(updates.description !== undefined && {
          description: updates.description,
        }),
        ...(updates.priority !== undefined && { priority: updates.priority }),
        ...(updates.category !== undefined && { category: updates.category }),
      };
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 404 &&
        clientCreatedTasks.has(id)
      ) {
        const existing = clientCreatedTasks.get(id)!;
        const merged: Task = { ...existing, ...updates, id };
        clientCreatedTasks.set(id, merged);
        return merged;
      }
      throw error;
    }
  },

  async delete(id: number, signal?: AbortSignal): Promise<void> {
    try {
      await httpClient.delete<DeleteTodoResponse>(`/todos/${id}`, {
        signal,
        requiresAuth: true,
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 404 &&
        clientCreatedTasks.has(id)
      ) {
        clientCreatedTasks.delete(id);
        return;
      }
      throw error;
    }
  },
};
