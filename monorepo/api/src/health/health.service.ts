import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ComponentStatus,
  HealthCheckResponse,
  HealthStatus,
} from './health.types';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async checkHealth(): Promise<HealthCheckResponse> {
    const databaseUp = await this.isDatabaseReachable();

    if (!databaseUp) {
      throw new ServiceUnavailableException({
        status: HealthStatus.Unavailable,
        api: ComponentStatus.Up,
        database: ComponentStatus.Down,
      });
    }

    return {
      status: HealthStatus.Ok,
      api: ComponentStatus.Up,
      database: ComponentStatus.Up,
    };
  }

  private async isDatabaseReachable(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}

