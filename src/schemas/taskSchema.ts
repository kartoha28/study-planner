import { z } from 'zod';

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Назва завдання є обов'язковою")
    .min(3, 'Назва має містити щонайменше 3 символи'),
  description: z.string().trim(),
  category: z.string().trim().min(1, "Категорія є обов'язковою"),
  priority: z.enum(['low', 'medium', 'high']),
});

export type TaskFormData = z.infer<typeof taskSchema>;
