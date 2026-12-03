import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import { AppError } from '../utils/appError.js';

export const validateBody = (schema: z.ZodType) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body ?? {});

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError(400, 'Validation Error', errors));
    }

    req.body = parsed.data;
    next();
  };
};

export const parseId = (rawId: string | string[] | undefined): number => {
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idStr || !/^\d+$/.test(idStr)) {
    throw new AppError(400, 'Invalid ID parameter');
  }

  const id = Number(idStr);
  if (id <= 0 || !Number.isSafeInteger(id)) {
    throw new AppError(400, 'Invalid ID parameter');
  }

  return id;
};
