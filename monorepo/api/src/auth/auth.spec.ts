import {
  Controller,
  Delete,
  Get,
  INestApplication,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppController } from '../app.controller';
import { AppService } from '../app.service';
import { configureApp } from '../main';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { JWT_EXPIRES_IN_SECONDS } from './auth.constants';
import { AuthModule } from './auth.module';
import { AuthenticatedUser, JwtPayload, LoginResponse } from './auth.types';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';

const TEST_JWT_SECRET = 'unit-test-super-secret-hs256-key-2026';
const ADMIN_PLAIN_PASSWORD = 'Admin123!';
const MANAGER_PLAIN_PASSWORD = 'Manager123!';

@Controller('protected-resources')
class ProtectedResourcesTestController {
  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser): { user: AuthenticatedUser } {
    return { user };
  }

  @Get('admin-report')
  @Roles(Role.admin)
  adminOnlyQuery(): { ok: boolean } {
    return { ok: true };
  }

  @Post()
  create(): { action: string } {
    return { action: 'created' };
  }

  @Patch(':id')
  update(@Param('id') id: string): { action: string; id: string } {
    return { action: 'updated', id };
  }

  @Put(':id')
  replace(@Param('id') id: string): { action: string; id: string } {
    return { action: 'replaced', id };
  }

  @Delete(':id')
  remove(@Param('id') id: string): { action: string; id: string } {
    return { action: 'deleted', id };
  }
}

interface DecodedJwtHeader {
  alg: string;
  typ: string;
}

function decodeJwtParts(token: string): {
  header: DecodedJwtHeader;
  payload: JwtPayload;
} {
  const [rawHeader, rawPayload] = token.split('.');
  const header = JSON.parse(
    Buffer.from(rawHeader, 'base64url').toString('utf8'),
  ) as DecodedJwtHeader;
  const payload = JSON.parse(
    Buffer.from(rawPayload, 'base64url').toString('utf8'),
  ) as JwtPayload;

  return { header, payload };
}

describe('Authentication & RBAC Traceability Suite', () => {
  let app: INestApplication<App>;
  let usersByEmail: Map<string, User>;

  beforeAll(async () => {
    const [adminHash, managerHash] = await Promise.all([
      bcrypt.hash(ADMIN_PLAIN_PASSWORD, 10),
      bcrypt.hash(MANAGER_PLAIN_PASSWORD, 10),
    ]);

    usersByEmail = new Map<string, User>([
      [
        'admin@prueba.local',
        {
          id: 1,
          email: 'admin@prueba.local',
          passwordHash: adminHash,
          role: Role.admin,
        },
      ],
      [
        'manager@prueba.local',
        {
          id: 2,
          email: 'manager@prueba.local',
          passwordHash: managerHash,
          role: Role.manager,
        },
      ],
    ]);

    const prismaMock = {
      user: {
        findUnique: jest.fn(
          ({ where }: { where: { email: string } }): Promise<User | null> =>
            Promise.resolve(usersByEmail.get(where.email) ?? null),
        ),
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
      ],
      controllers: [AppController, ProtectedResourcesTestController],
      providers: [AppService],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  async function loginAndGetToken(
    email: string,
    password: string,
  ): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const body = response.body as LoginResponse;
    return body.accessToken;
  }

  it('1 & 2. POST /auth/login returns { accessToken } signed with HS256 containing id, email, role and 8h expiration', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: '  ADMIN@prueba.local  ', password: ADMIN_PLAIN_PASSWORD })
      .expect(200);

    const body = response.body as LoginResponse;
    expect(Object.keys(body)).toEqual(['accessToken']);
    expect(typeof body.accessToken).toBe('string');

    const { header, payload } = decodeJwtParts(body.accessToken);
    expect(header.alg).toBe('HS256');
    expect(payload.id).toBe(1);
    expect(payload.email).toBe('admin@prueba.local');
    expect(payload.role).toBe(Role.admin);
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(
      JWT_EXPIRES_IN_SECONDS,
    );
  });

  it('3. fails fast at module initialization if JWT_SECRET is missing or empty', async () => {
    await expect(
      Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            isGlobal: true,
            ignoreEnvFile: true,
            load: [() => ({ JWT_SECRET: '   ' })],
          }),
          PrismaModule,
          AuthModule,
        ],
      })
        .overrideProvider(PrismaService)
        .useValue({ user: { findUnique: jest.fn() } })
        .compile(),
    ).rejects.toThrow('Missing required environment variable JWT_SECRET.');
  });

  it('4. POST /auth/login responds 401 when user does not exist or password is wrong', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'unknown@prueba.local', password: ADMIN_PLAIN_PASSWORD })
      .expect(401);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@prueba.local', password: 'WrongPassword!' })
      .expect(401);
  });

  it('5 & 6. enforces global guard on all endpoints except /auth/login and accepts token ONLY in Authorization Bearer header', async () => {
    const adminToken = await loginAndGetToken(
      'admin@prueba.local',
      ADMIN_PLAIN_PASSWORD,
    );

    await request(app.getHttpServer()).get('/').expect(401);

    await request(app.getHttpServer())
      .post('/protected-resources')
      .send({ accessToken: adminToken })
      .expect(401);

    await request(app.getHttpServer())
      .get('/protected-resources')
      .set('Authorization', `Basic ${adminToken}`)
      .expect(401);

    const wrongSecretJwt = new JwtService({ secret: 'different-secret' });
    const forgedToken = await wrongSecretJwt.signAsync(
      { id: 1, email: 'admin@prueba.local', role: Role.admin },
      { algorithm: 'HS256', expiresIn: '8h' },
    );
    await request(app.getHttpServer())
      .get('/protected-resources')
      .set('Authorization', `Bearer ${forgedToken}`)
      .expect(401);

    const expiredJwt = new JwtService({ secret: TEST_JWT_SECRET });
    const expiredToken = await expiredJwt.signAsync(
      { id: 1, email: 'admin@prueba.local', role: Role.admin },
      { algorithm: 'HS256', expiresIn: -10 },
    );
    await request(app.getHttpServer())
      .get('/protected-resources')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect('Hello World!');
  });

  it('7. allows admin all actions while allowing manager only GET queries and returning 403 on create, edit, or delete', async () => {
    const [adminToken, managerToken] = await Promise.all([
      loginAndGetToken('admin@prueba.local', ADMIN_PLAIN_PASSWORD),
      loginAndGetToken('manager@prueba.local', MANAGER_PLAIN_PASSWORD),
    ]);

    const managerQuery = await request(app.getHttpServer())
      .get('/protected-resources')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);

    expect(managerQuery.body).toEqual({
      user: {
        id: 2,
        email: 'manager@prueba.local',
        role: Role.manager,
      },
    });

    await request(app.getHttpServer())
      .post('/protected-resources')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({})
      .expect(403);

    await request(app.getHttpServer())
      .patch('/protected-resources/10')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({})
      .expect(403);

    await request(app.getHttpServer())
      .put('/protected-resources/10')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({})
      .expect(403);

    await request(app.getHttpServer())
      .delete('/protected-resources/10')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/protected-resources/admin-report')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/protected-resources')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
      .expect(201);

    await request(app.getHttpServer())
      .patch('/protected-resources/10')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
      .expect(200);

    await request(app.getHttpServer())
      .put('/protected-resources/10')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
      .expect(200);

    await request(app.getHttpServer())
      .delete('/protected-resources/10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/protected-resources/admin-report')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
