import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { ConfigService } from '@nestjs/config';

export function getRequiredWebOrigin(configService: ConfigService): string {
  const origin = configService.get<string>('WEB_ORIGIN')?.trim() ?? '';
  if (origin.length === 0) {
    throw new Error('Missing required environment variable WEB_ORIGIN.');
  }
  return origin;
}

export function buildStrictCorsOptions(webOrigin: string): CorsOptions {
  return {
    origin: [webOrigin],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

