import { useState, useEffect, useCallback } from 'react';
import { API_URL, MESSAGES } from '../utils/constants';
import type { Task, TaskFormData, UseTasksReturn } from '../types';

export function useTasks(): UseTasksReturn {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const apiRequest = useCallback(
    async <T>(
      endpoint: string,
      options?: RequestInit
    ): Promise<T | null> => {
      try {
        const response = await fetch(endpoint, options);

        if (!response.ok) {
          let message = 'Erro na requisição';

          try {
            const errorData = await response.json();
            message = errorData.error || message;
          } catch {}

          throw new Error(message);
        }

        if (response.status === 204) {
          return null;
        }

        return await response.json();
      } catch (err) {
        console.error(err);
        throw err;
      }
    },
    []
  );

  const validateTask = useCallback(
    (taskData: TaskFormData): boolean => {
      if (!taskData.title.trim()) {
        setError(MESSAGES.ERROR_EMPTY_TITLE);
        return false;
      }

      return true;
    },
    []
  );

  const executeSubmit = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      setSubmitting(true);
      setError(null);

      try {
        await action();
        return true;
      } catch {
        setError(MESSAGES.ERROR_CONNECTION);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  const fetchTasks = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest<Task[]>(API_URL);

      if (data) {
        setTasks(data);
      }
    } catch {
      setError(MESSAGES.ERROR_LOAD);
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  const createTask = useCallback(
    async (taskData: TaskFormData): Promise<boolean> => {
      if (!validateTask(taskData)) return false;

      return executeSubmit(async () => {
        const newTask = await apiRequest<Task>(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...taskData,
            completed: false,
          }),
        });

        if (newTask) {
          setTasks((prev) => [...prev, newTask]);
        }
      });
    },
    [apiRequest, executeSubmit, validateTask]
  );

  const updateTask = useCallback(
    async (id: number, taskData: TaskFormData): Promise<boolean> => {
      if (!validateTask(taskData)) return false;

      return executeSubmit(async () => {
        const updatedTask = await apiRequest<Task>(
          `${API_URL}/${id}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData),
          }
        );

        if (updatedTask) {
          setTasks((prev) =>
            prev.map((task) =>
              task.id === id ? updatedTask : task
            )
          );
        }
      });
    },
    [apiRequest, executeSubmit, validateTask]
  );

  const toggleTask = useCallback(
    async (id: number): Promise<void> => {
      try {
        const updatedTask = await apiRequest<Task>(
          `${API_URL}/${id}/toggle`,
          {
            method: 'PATCH',
          }
        );

        if (updatedTask) {
          setTasks((prev) =>
            prev.map((task) =>
              task.id === id ? updatedTask : task
            )
          );
        }
      } catch {
        setError(MESSAGES.ERROR_UPDATE);
      }
    },
    [apiRequest]
  );

  const deleteTask = useCallback(
    async (id: number): Promise<void> => {
      try {
        await apiRequest(`${API_URL}/${id}`, {
          method: 'DELETE',
        });

        setTasks((prev) =>
          prev.filter((task) => task.id !== id)
        );
      } catch {
        setError(MESSAGES.ERROR_DELETE);
      }
    },
    [apiRequest]
  );

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    submitting,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
    fetchTasks,
  };
}