import { ConfigService } from '@nestjs/config';

export function getRequiredJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET')?.trim() ?? '';
  if (secret.length === 0) {
    throw new Error('Missing required environment variable JWT_SECRET.');
  }
  return secret;
}

