import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { READ_ONLY_HTTP_METHODS, ROLES_KEY } from '../auth.constants';
import { AuthenticatedRequest } from '../auth.types';
import { isPublicRoute } from './jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    if (isPublicRoute(this.reflector, context)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.includes(user.role)
    ) {
      throw new ForbiddenException('Insufficient permissions for this action.');
    }

    if (user.role === Role.admin) {
      return true;
    }

    const httpMethod = request.method.toUpperCase();
    if (!READ_ONLY_HTTP_METHODS.has(httpMethod)) {
      throw new ForbiddenException(
        'Managers are only allowed to perform read-only queries.',
      );
    }

    return true;
  }
}

