import { INestApplication, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Category, Prisma, Role, SubCategory } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { APP_FILTER } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';
import { CategoriesService } from '../categories/categories.service';
import { getRequiredWebOrigin } from '../common/config/cors.helper';
import { AllExceptionsFilter } from '../common/filters/all-exceptions.filter';
import { configureApp } from '../main';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsModule } from './products.module';
import { ProductResponse, ProductWithSubCategory } from './products.types';

const TEST_JWT_SECRET = 'products-test-jwt-secret-hs256';
const TEST_WEB_ORIGIN = 'http://localhost:3001';
const ISO_NO_MILLIS_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_UPC_1 = '010433218194';
const VALID_UPC_2 = '795106933306';
const VALID_UPC_3 = '778100434956';
const INVALID_CHECK_UPC = '600133890832';

const CATEGORIES: Category[] = [{ code: 'BEB' }, { code: 'LAC' }];
const SUBCATEGORIES: SubCategory[] = [
  { code: 'BEB-AGU', categoryCode: 'BEB' },
  { code: 'BEB-ENE', categoryCode: 'BEB' },
  { code: 'LAC-LEC', categoryCode: 'LAC' },
];

interface StoredProduct {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
  sourceId: number | null;
}

function attachSubCategory(stored: StoredProduct): ProductWithSubCategory {
  const sub = SUBCATEGORIES.find(
    (item) => item.code === stored.subCategoryCode,
  );
  if (!sub) {
    throw new Error(`Missing test subcategory ${stored.subCategoryCode}`);
  }
  return {
    ...stored,
    subCategory: { categoryCode: sub.categoryCode },
  };
}

describe('Products CRUD, Error Handling & CORS Traceability Suite', () => {
  let app: INestApplication<App>;
  let categoriesService: CategoriesService;
  let adminToken: string;
  let secondAdminToken: string;
  let managerToken: string;
  let productsStore: StoredProduct[];
  let nextId: number;
  let simulateCreateP2002: boolean;
  let simulateFindAllCrash: boolean;

  beforeAll(async () => {
    productsStore = [];
    nextId = 1;
    simulateCreateP2002 = false;
    simulateFindAllCrash = false;

    const prismaMock = {
      category: {
        findMany: jest.fn((): Promise<Category[]> =>
          Promise.resolve([...CATEGORIES]),
        ),
        findUnique: jest.fn(
          ({ where }: { where: { code: string } }): Promise<Category | null> =>
            Promise.resolve(
              CATEGORIES.find((item) => item.code === where.code) ?? null,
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
              SUBCATEGORIES.filter(
                (item) => item.categoryCode === where.categoryCode,
              ),
            ),
        ),
      },
      product: {
        findMany: jest.fn((): Promise<ProductWithSubCategory[]> => {
          if (simulateFindAllCrash) {
            return Promise.reject(
              new Error('Sensitive SQL connection crash details'),
            );
          }
          const ordered = [...productsStore].sort((a, b) => a.id - b.id);
          return Promise.resolve(ordered.map(attachSubCategory));
        }),
        findUnique: jest.fn(
          ({
            where,
          }: {
            where: { id?: number; upcCode?: string };
          }): Promise<ProductWithSubCategory | { id: number } | null> => {
            if (where.id !== undefined) {
              const found = productsStore.find((item) => item.id === where.id);
              return Promise.resolve(found ? attachSubCategory(found) : null);
            }
            if (where.upcCode !== undefined) {
              const found = productsStore.find(
                (item) => item.upcCode === where.upcCode,
              );
              return Promise.resolve(found ? { id: found.id } : null);
            }
            return Promise.resolve(null);
          },
        ),
        create: jest.fn(
          ({
            data,
          }: {
            data: Omit<StoredProduct, 'id' | 'sourceId'>;
          }): Promise<ProductWithSubCategory> => {
            if (simulateCreateP2002) {
              return Promise.reject(
                new Prisma.PrismaClientKnownRequestError(
                  'Unique constraint failed on the fields: (`upc_code`)',
                  { code: 'P2002', clientVersion: '6.19.3' },
                ),
              );
            }
            const created: StoredProduct = {
              id: nextId,
              upcCode: data.upcCode,
              upcDescription: data.upcDescription,
              subCategoryCode: data.subCategoryCode,
              dateAdded: data.dateAdded,
              updatedDate: data.updatedDate,
              addedBy: data.addedBy,
              modifiedBy: data.modifiedBy,
              sourceId: null,
            };
            nextId += 1;
            productsStore.push(created);
            return Promise.resolve(attachSubCategory(created));
          },
        ),
        update: jest.fn(
          ({
            where,
            data,
          }: {
            where: { id: number };
            data: Partial<StoredProduct>;
          }): Promise<ProductWithSubCategory> => {
            const target = productsStore.find((item) => item.id === where.id);
            if (!target) {
              throw new Error('Unexpected missing product in mock update');
            }
            if (data.upcCode !== undefined) {
              target.upcCode = data.upcCode;
            }
            if (data.upcDescription !== undefined) {
              target.upcDescription = data.upcDescription;
            }
            if (data.subCategoryCode !== undefined) {
              target.subCategoryCode = data.subCategoryCode;
            }
            if (data.updatedDate !== undefined) {
              target.updatedDate = data.updatedDate;
            }
            if (data.modifiedBy !== undefined) {
              target.modifiedBy = data.modifiedBy;
            }
            return Promise.resolve(attachSubCategory(target));
          },
        ),
        delete: jest.fn(
          ({ where }: { where: { id: number } }): Promise<StoredProduct> => {
            const idx = productsStore.findIndex((item) => item.id === where.id);
            const [removed] = productsStore.splice(idx, 1);
            return Promise.resolve(removed);
          },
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
          load: [
            () => ({
              JWT_SECRET: TEST_JWT_SECRET,
              WEB_ORIGIN: TEST_WEB_ORIGIN,
            }),
          ],
        }),
        PrismaModule,
        AuthModule,
        CategoriesModule,
        ProductsModule,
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
    const configService = app.get(ConfigService);
    configureApp(app, { webOrigin: getRequiredWebOrigin(configService) });
    await app.init();

    categoriesService = moduleRef.get(CategoriesService);
    const jwtService = moduleRef.get(JwtService);
    [adminToken, secondAdminToken, managerToken] = await Promise.all([
      jwtService.signAsync({
        id: 1,
        email: 'admin@prueba.local',
        role: Role.admin,
      }),
      jwtService.signAsync({
        id: 3,
        email: 'editor@prueba.local',
        role: Role.admin,
      }),
      jwtService.signAsync({
        id: 2,
        email: 'manager@prueba.local',
        role: Role.manager,
      }),
    ]);
  });

  afterEach(() => {
    simulateCreateP2002 = false;
    simulateFindAllCrash = false;
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates, reads, updates, and deletes products for admin, setting audit fields from token and formatting dates without milliseconds', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        upcDescription: '  Agua Mineral 1.5L  ',
        categoryCode: 'beb',
        subCategoryCode: 'beb-agu',
      })
      .expect(201);

    const created = createResponse.body as ProductResponse;
    expect(Object.keys(created)).toEqual([
      'id',
      'upcDescription',
      'upcCode',
      'categoryCode',
      'subCategoryCode',
      'dateAdded',
      'updatedDate',
      'addedBy',
      'modifiedBy',
    ]);
    expect(created.upcCode).toBe(VALID_UPC_1);
    expect(created.upcDescription).toBe('Agua Mineral 1.5L');
    expect(created.categoryCode).toBe('BEB');
    expect(created.subCategoryCode).toBe('BEB-AGU');
    expect(created.addedBy).toBe('admin@prueba.local');
    expect(created.modifiedBy).toBe('admin@prueba.local');
    expect(created.dateAdded).toMatch(ISO_NO_MILLIS_REGEX);
    expect(created.updatedDate).toMatch(ISO_NO_MILLIS_REGEX);

    const listResponse = await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(listResponse.body).toEqual([created]);

    const detailResponse = await request(app.getHttpServer())
      .get(`/products/${created.id}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(detailResponse.body).toEqual(created);

    const updateResponse = await request(app.getHttpServer())
      .put(`/products/${created.id}`)
      .set('Authorization', `Bearer ${secondAdminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        upcDescription: 'Agua Mineral Sin Gas 1.5L',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
      })
      .expect(200);

    const updated = updateResponse.body as ProductResponse;
    expect(updated.upcDescription).toBe('Agua Mineral Sin Gas 1.5L');
    expect(updated.subCategoryCode).toBe('BEB-ENE');
    expect(updated.addedBy).toBe('admin@prueba.local');
    expect(updated.dateAdded).toBe(created.dateAdded);
    expect(updated.modifiedBy).toBe('editor@prueba.local');
    expect(updated.updatedDate).toMatch(ISO_NO_MILLIS_REGEX);

    await request(app.getHttpServer())
      .delete(`/products/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/products/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('enforces 403 when manager tries to create, update, or delete products', async () => {
    const payload = {
      upcCode: VALID_UPC_2,
      upcDescription: 'Bebida',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-ENE',
    };

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${managerToken}`)
      .send(payload)
      .expect(403);

    await request(app.getHttpServer())
      .put('/products/1')
      .set('Authorization', `Bearer ${managerToken}`)
      .send(payload)
      .expect(403);

    await request(app.getHttpServer())
      .delete('/products/1')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(403);
  });

  it('responds 400 naming missing mandatory fields (upcCode, categoryCode, subCategoryCode) on POST and PUT', async () => {
    const missingUpc = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' })
      .expect(400);
    expect(JSON.stringify(missingUpc.body)).toContain('upcCode');

    const missingCategory = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ upcCode: VALID_UPC_1, subCategoryCode: 'BEB-AGU' })
      .expect(400);
    expect(JSON.stringify(missingCategory.body)).toContain('categoryCode');

    const missingSubCategory = await request(app.getHttpServer())
      .put('/products/1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ upcCode: VALID_UPC_1, categoryCode: 'BEB' })
      .expect(400);
    expect(JSON.stringify(missingSubCategory.body)).toContain(
      'subCategoryCode',
    );
  });

  it('responds 400 when upcCode fails 12-digit or UPC-A check digit validation, or when subcategory does not belong to category via CategoriesService', async () => {
    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: '12345',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: INVALID_CHECK_UPC,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
      })
      .expect(400);

    const spy = jest.spyOn(
      categoriesService,
      'findSubCategoriesByCategoryCode',
    );

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        categoryCode: 'BEB',
        subCategoryCode: 'LAC-LEC',
      })
      .expect(400);

    expect(spy).toHaveBeenCalledWith('BEB');

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        categoryCode: 'UNKNOWN',
        subCategoryCode: 'LAC-LEC',
      })
      .expect(400);
  });

  it('rejects client-sent audit fields (dateAdded, addedBy, updatedDate, modifiedBy) with 400', async () => {
    for (const forbiddenField of [
      { dateAdded: '2026-01-01T00:00:00Z' },
      { addedBy: 'spoof@prueba.local' },
      { updatedDate: '2026-01-01T00:00:00Z' },
      { modifiedBy: 'spoof@prueba.local' },
    ]) {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          upcCode: VALID_UPC_1,
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-AGU',
          ...forbiddenField,
        })
        .expect(400);
    }
  });

  it('responds 409 when upcCode already belongs to another product AND when DB unique index throws P2002, and 404 on missing id', async () => {
    const first = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_2,
        upcDescription: 'Producto A',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
      })
      .expect(201);

    const second = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_3,
        upcDescription: 'Producto B',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
      })
      .expect(201);

    const conflictOnCreate = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_2,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
      })
      .expect(409);
    expect(JSON.stringify(conflictOnCreate.body)).toContain('already exists');

    const secondBody = second.body as ProductResponse;
    await request(app.getHttpServer())
      .put(`/products/${secondBody.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_2,
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
      })
      .expect(409);

    simulateCreateP2002 = true;
    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
      })
      .expect(409);

    await request(app.getHttpServer())
      .get('/products/99999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .put('/products/99999')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        upcCode: VALID_UPC_1,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
      })
      .expect(404);

    await request(app.getHttpServer())
      .delete('/products/99999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    const firstBody = first.body as ProductResponse;
    await request(app.getHttpServer())
      .delete(`/products/${firstBody.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
    await request(app.getHttpServer())
      .delete(`/products/${secondBody.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });

  it('responds 500 with generic message and errorId on unexpected errors while logging full detail only on server, and restricts CORS to WEB_ORIGIN', async () => {
    const loggerSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    simulateFindAllCrash = true;
    const errorResponse = await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(500);

    const errorBody = errorResponse.body as {
      statusCode: number;
      message: string;
      errorId: string;
    };
    expect(errorBody.statusCode).toBe(500);
    expect(errorBody.message).toBe('Internal server error.');
    expect(errorBody.errorId).toMatch(UUID_REGEX);
    expect(JSON.stringify(errorBody)).not.toContain('Sensitive SQL');
    expect(loggerSpy).toHaveBeenCalledWith(
      expect.stringContaining('Sensitive SQL connection crash details'),
    );

    simulateFindAllCrash = false;

    const allowedCors = await request(app.getHttpServer())
      .get('/products')
      .set('Origin', TEST_WEB_ORIGIN)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(allowedCors.headers['access-control-allow-origin']).toBe(
      TEST_WEB_ORIGIN,
    );

    const blockedCors = await request(app.getHttpServer())
      .get('/products')
      .set('Origin', 'http://unauthorized.example.com')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(blockedCors.headers['access-control-allow-origin']).toBeUndefined();
  });
});
