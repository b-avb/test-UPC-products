import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from '../auth/auth.module';
import { AllExceptionsFilter } from '../common/filters/all-exceptions.filter';
import { configureApp } from '../main';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { HealthModule } from './health.module';
import { ComponentStatus, HealthStatus } from './health.types';

const TEST_JWT_SECRET = 'health-test-jwt-secret-hs256';

describe('Public Health Endpoint Traceability Suite', () => {
  let app: INestApplication<App>;
  let queryRawMock: jest.Mock<Promise<Array<{ '?column?': number }>>, []>;

  beforeAll(async () => {
    queryRawMock = jest.fn((): Promise<Array<{ '?column?': number }>> =>
      Promise.resolve([{ '?column?': 1 }]),
    );

    const prismaMock = {
      $queryRaw: queryRawMock,
      user: {
        findUnique: jest.fn(),
      },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: TEST_JWT_SECRET })],
        }),
        PrismaModule,
        AuthModule,
        HealthModule,
      ],
      providers: [
        {
          provide: APP_FILTER,
          useClass: AllExceptionsFilter,
        },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(() => {
    queryRawMock.mockReset();
    queryRawMock.mockResolvedValue([{ '?column?': 1 }]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health is public (no Bearer token required) and responds 200 when SELECT 1 succeeds', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(queryRawMock).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({
      status: HealthStatus.Ok,
      api: ComponentStatus.Up,
      database: ComponentStatus.Up,
    });
  });

  it('GET /health responds 503 when database SELECT 1 fails', async () => {
    queryRawMock.mockRejectedValueOnce(new Error('Connection refused'));

    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(503);

    expect(queryRawMock).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({
      status: HealthStatus.Unavailable,
      api: ComponentStatus.Up,
      database: ComponentStatus.Down,
    });
  });
});

