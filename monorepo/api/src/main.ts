import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  buildStrictCorsOptions,
  getRequiredWebOrigin,
} from './common/config/cors.helper';

  export interface ConfigureAppOptions {
    webOrigin?: string;
  }

  export function configureApp(
    app: INestApplication,
    options?: ConfigureAppOptions,
  ): void {
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    if (options?.webOrigin) {
      app.enableCors(buildStrictCorsOptions(options.webOrigin));
    }
  }

  async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    const configService = app.get(ConfigService);
    const webOrigin = getRequiredWebOrigin(configService);

    configureApp(app, { webOrigin });

    const port = Number(configService.get<string>('PORT') ?? 3000);
    await app.listen(port);
  }

  if (require.main === module) {
    void bootstrap();
  }
