import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import {
  BEARER_PREFIX_REGEX,
  IS_PUBLIC_KEY,
  JWT_ALGORITHM,
} from '../auth.constants';
import { AuthenticatedRequest, JwtPayload } from '../auth.types';
import { getRequiredJwtSecret } from '../jwt-secret.helper';

export function isPublicRoute(
  reflector: Reflector,
  context: ExecutionContext,
): boolean {
  return (
    reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? false
  );
}

export function extractBearerToken(
  authorizationHeader: string | undefined,
): string {
  if (!authorizationHeader) {
    throw new UnauthorizedException(
      'Missing Authorization Bearer token in header.',
    );
  }

  const match = BEARER_PREFIX_REGEX.exec(authorizationHeader.trim());
  if (!match) {
    throw new UnauthorizedException(
      'Invalid Authorization header format. Expected Bearer <token>.',
    );
  }

  return match[1];
}

export function isValidJwtPayload(
  payload: Partial<JwtPayload>,
): payload is JwtPayload {
  const hasValidRole =
    payload.role === Role.admin || payload.role === Role.manager;

  return (
    typeof payload.id === 'number' &&
    Number.isInteger(payload.id) &&
    typeof payload.email === 'string' &&
    payload.email.length > 0 &&
    hasValidRole
  );
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly jwtSecret: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    configService: ConfigService,
  ) {
    this.jwtSecret = getRequiredJwtSecret(configService);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (isPublicRoute(this.reflector, context)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);
    const payload = await this.verifyToken(token);

    request.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };

    return true;
  }

  private async verifyToken(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<Partial<JwtPayload>>(
        token,
        {
          secret: this.jwtSecret,
          algorithms: [JWT_ALGORITHM],
        },
      );

      if (!isValidJwtPayload(payload)) {
        throw new UnauthorizedException('Invalid token payload.');
      }

      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }
}

