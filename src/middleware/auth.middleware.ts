import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AuthUserPayload, UserRole } from '../types/express.js';
import { AppError } from '../utils/appError.js';

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(new AppError(401, 'Unauthorized: No token provided'));
  }

  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token || token.includes(' ')) {
    return next(new AppError(401, 'Unauthorized: Invalid token format'));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as Partial<AuthUserPayload>;

    if (
      typeof decoded.id !== 'number' ||
      (decoded.role !== 'attendee' && decoded.role !== 'organizer')
    ) {
      return next(new AppError(401, 'Unauthorized: Invalid token'));
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    next(new AppError(401, 'Unauthorized: Invalid or expired token'));
  }
};

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Unauthorized'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden: Access denied'));
    }

    next();
  };
};
