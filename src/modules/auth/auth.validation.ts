import { z } from 'zod';

export const signupSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(150, 'Name must not exceed 150 characters'),
  email: z
    .email('Invalid email address')
    .trim()
    .max(255, 'Email must not exceed 255 characters')
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required'),
  role: z
    .enum(['attendee', 'organizer'], {
      error: "Role must be either 'attendee' or 'organizer'",
    })
    .default('attendee'),
});

export const loginSchema = z.object({
  email: z
    .email('Invalid email address')
    .trim()
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
