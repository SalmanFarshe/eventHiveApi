import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db.js';
import { env } from '../../config/env.js';
import type { UserRole } from '../../types/express.js';
import { AppError } from '../../utils/appError.js';
import type { LoginInput, SignupInput } from './auth.validation.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export const signup = async (data: SignupInput) => {
  const existing = await pool.query(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
    [data.email]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, 'Email already registered');
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const result = await pool.query<Omit<UserRow, 'password'>>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [data.name, data.email, hashedPassword, data.role]
  );

  return result.rows[0];
};

export const login = async (data: LoginInput) => {
  const result = await pool.query<UserRow>(
    'SELECT id, name, email, password, role FROM users WHERE LOWER(email) = LOWER($1)',
    [data.email]
  );

  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(data.password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password');
  }

  const expiresIn = env.jwtExpiresIn as Exclude<
    jwt.SignOptions['expiresIn'],
    undefined
  >;

  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
