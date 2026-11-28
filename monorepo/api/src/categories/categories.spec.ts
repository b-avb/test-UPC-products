import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Category, Role, SubCategory } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from '../auth/auth.module';
import { configureApp } from '../main';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriesModule } from './categories.module';

const TEST_JWT_SECRET = 'categories-test-jwt-secret-hs256';

const SEEDED_CATEGORIES: Category[] = [
  { code: 'BEB' },
  { code: 'EMPTY' },
  { code: 'LAC' },
];

const SEEDED_SUBCATEGORIES: SubCategory[] = [
  { code: 'BEB-AGU', categoryCode: 'BEB' },
  { code: 'BEB-ENE', categoryCode: 'BEB' },
  { code: 'LAC-LEC', categoryCode: 'LAC' },
];

describe('Categories & SubCategories Traceability Suite', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let managerToken: string;

  beforeAll(async () => {
    const prismaMock = {
      category: {
        findMany: jest.fn((): Promise<Category[]> =>
          Promise.resolve([...SEEDED_CATEGORIES]),
        ),
        findUnique: jest.fn(
          ({ where }: { where: { code: string } }): Promise<Category | null> =>
            Promise.resolve(
              SEEDED_CATEGORIES.find((cat) => cat.code === where.code) ?? null,
            ),
        ),
      },
      subCategory: {
        findMany: jest.fn(
          ({
            where,
          }: {
            where: { categoryCode: string };
          }): Promise<SubCategory[]> =>
            Promise.resolve(
              SEEDED_SUBCATEGORIES.filter(
                (sub) => sub.categoryCode === where.categoryCode,
              ),
            ),
        ),
      },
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
        CategoriesModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const jwtService = moduleRef.get(JwtService);
    [adminToken, managerToken] = await Promise.all([
      jwtService.signAsync({
        id: 1,
        email: 'admin@prueba.local',
        role: Role.admin,
      }),
      jwtService.signAsync({
        id: 2,
        email: 'manager@prueba.local',
        role: Role.manager,
      }),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds 401 on GET /categories and GET /categories/:categoryCode/subcategories without Bearer token', async () => {
    await request(app.getHttpServer()).get('/categories').expect(401);
    await request(app.getHttpServer())
      .get('/categories/BEB/subcategories')
      .expect(401);
  });

  it('GET /categories responds 200 with ordered categories for both admin and manager', async () => {
    const adminResponse = await request(app.getHttpServer())
      .get('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(adminResponse.body).toEqual([
      { code: 'BEB' },
      { code: 'EMPTY' },
      { code: 'LAC' },
    ]);

    const managerResponse = await request(app.getHttpServer())
      .get('/categories')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);

    expect(managerResponse.body).toEqual(adminResponse.body);
  });

  it('GET /categories/:categoryCode/subcategories responds 200 with subcategories (normalizing case and returning [] when empty)', async () => {
    const bebResponse = await request(app.getHttpServer())
      .get('/categories/beb/subcategories')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);

    expect(bebResponse.body).toEqual([
      { code: 'BEB-AGU', categoryCode: 'BEB' },
      { code: 'BEB-ENE', categoryCode: 'BEB' },
    ]);

    const emptyCategoryResponse = await request(app.getHttpServer())
      .get('/categories/EMPTY/subcategories')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(emptyCategoryResponse.body).toEqual([]);
  });

  it('GET /categories/:categoryCode/subcategories responds 404 when category does not exist', async () => {
    await request(app.getHttpServer())
      .get('/categories/NON-EXISTENT/subcategories')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(404);
  });
});

