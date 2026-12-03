import { z } from 'zod';

const dateStringSchema = z
  .string({ error: 'Date is required' })
  .trim()
  .min(1, 'Date is required')
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'Invalid date format',
  });

export const createEventSchema = z.object({
  title: z
    .string({ error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  description: z
    .string({ error: 'Description is required' })
    .trim()
    .min(1, 'Description is required'),
  category: z
    .string({ error: 'Category is required' })
    .trim()
    .min(1, 'Category is required')
    .max(100, 'Category must not exceed 100 characters'),
  date: dateStringSchema,
  location: z
    .string({ error: 'Location is required' })
    .trim()
    .min(1, 'Location is required')
    .max(255, 'Location must not exceed 255 characters'),
  total_seats: z
    .number({ error: 'Total seats must be a number' })
    .int('Total seats must be an integer')
    .positive('Total seats must be greater than 0'),
  price: z
    .number({ error: 'Price must be a number' })
    .finite('Price must be a valid number')
    .nonnegative('Price must be 0 or greater'),
});

export const updateEventSchema = z
  .object({
    title: z
      .string({ error: 'Title must be a string' })
      .trim()
      .min(1, 'Title cannot be empty')
      .max(255, 'Title must not exceed 255 characters')
      .optional(),
    description: z
      .string({ error: 'Description must be a string' })
      .trim()
      .min(1, 'Description cannot be empty')
      .optional(),
    category: z
      .string({ error: 'Category must be a string' })
      .trim()
      .min(1, 'Category cannot be empty')
      .max(100, 'Category must not exceed 100 characters')
      .optional(),
    date: dateStringSchema.optional(),
    location: z
      .string({ error: 'Location must be a string' })
      .trim()
      .min(1, 'Location cannot be empty')
      .max(255, 'Location must not exceed 255 characters')
      .optional(),
    total_seats: z
      .number({ error: 'Total seats must be a number' })
      .int('Total seats must be an integer')
      .positive('Total seats must be greater than 0')
      .optional(),
    price: z
      .number({ error: 'Price must be a number' })
      .finite('Price must be a valid number')
      .nonnegative('Price must be 0 or greater')
      .optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: 'At least one updatable field is required' }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
