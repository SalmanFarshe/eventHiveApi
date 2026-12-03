import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/appError.js';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'Route not found'));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  ) {
    res.status(409).json({
      success: false,
      message: 'Resource already exists',
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
};
