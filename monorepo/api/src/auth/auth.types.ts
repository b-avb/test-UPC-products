import { Role } from '@prisma/client';
import { Request } from 'express';

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: Role;
}

export interface JwtPayload extends AuthenticatedUser {
  iat?: number;
  exp?: number;
}

export interface LoginResponse {
  accessToken: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

