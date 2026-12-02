import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

/**
 * Full request pipeline (validation, guards, cookies, filter) against a real,
 * in-memory MongoDB — no mocks between HTTP and the database.
 */
describe('Auth flow (e2e)', () => {
  let app: INestApplication<App>;

  const validUser = { email: 'Jane@Example.com', name: 'Jane Doe', password: 'Str0ng!Pass' };

  const cookieFrom = (res: request.Response): string => {
    const header = res.headers['set-cookie'] as unknown as string[] | undefined;
    const cookie = header?.find((c) => c.startsWith('access_token='));
    if (!cookie) throw new Error('No access_token cookie in response');
    return cookie;
  };

  beforeAll(async () => {
    // The in-memory MongoDB and env vars come from test/global-setup.ts.
    // Fail loudly if that ever stops being true, instead of writing to a real database.
    if (!process.env.MONGODB_URI?.startsWith('mongodb://127.0.0.1:')) {
      throw new Error(`e2e must run against the in-memory MongoDB, got ${process.env.MONGODB_URI}`);
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/signup', () => {
    it('creates the account, sets a hardened cookie and hides the password', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send(validUser)
        .expect(201);

      expect(res.body).toMatchObject({ email: 'jane@example.com', name: 'Jane Doe' });
      expect(res.body).toHaveProperty('id');
      expect(res.body).not.toHaveProperty('password');
      expect(res.body).not.toHaveProperty('passwordHash');

      const cookie = cookieFrom(res);
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Strict/i);
    });

    it('rejects a duplicate email (case-insensitive) with 409', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ ...validUser, email: 'JANE@example.com' })
        .expect(409);

      expect(res.body.message).toBe('An account with this email already exists');
    });

    it.each([
      ['email', { ...validUser, email: 'not-an-email' }],
      ['name', { ...validUser, name: 'Jo' }],
      ['password', { ...validUser, password: 'Sh0rt!' }],
      ['password', { ...validUser, password: 'NoNumbers!!' }],
      ['password', { ...validUser, password: 'NoSpecial123' }],
      ['password', { ...validUser, password: '12345678!' }],
    ])('returns 400 with a field error for an invalid %s', async (field, body) => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ ...body, email: field === 'email' ? body.email : `new-${Date.now()}@example.com` })
        .expect(400);

      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors[field]).toEqual(expect.any(Array));
    });

    it('rejects unknown fields so clients cannot set server-owned data', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({ ...validUser, email: 'extra@example.com', role: 'admin' })
        .expect(400);

      expect(res.body.errors).toHaveProperty('role');
    });
  });

  describe('POST /api/auth/signin', () => {
    it('signs in with valid credentials and sets the cookie', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .send({ email: 'jane@example.com', password: validUser.password })
        .expect(200);

      expect(res.body.email).toBe('jane@example.com');
      expect(cookieFrom(res)).toBeTruthy();
    });

    it('returns the same 401 for a wrong password and an unknown email', async () => {
      const wrongPassword = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .send({ email: 'jane@example.com', password: 'Wr0ng!Pass' })
        .expect(401);
      const unknownEmail = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .send({ email: 'nobody@example.com', password: 'Wr0ng!Pass' })
        .expect(401);

      expect(wrongPassword.body.message).toBe('Invalid email or password');
      expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
    });
  });

  describe('GET /api/users/me (protected)', () => {
    it('returns 401 without a session cookie', async () => {
      await request(app.getHttpServer()).get('/api/users/me').expect(401);
    });

    it('returns 401 for a forged token', async () => {
      await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Cookie', 'access_token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.forged')
        .expect(401);
    });

    it('returns the profile for a valid session', async () => {
      const signIn = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .send({ email: validUser.email, password: validUser.password })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Cookie', cookieFrom(signIn))
        .expect(200);

      expect(res.body).toMatchObject({ email: 'jane@example.com', name: 'Jane Doe' });
      expect(res.body).not.toHaveProperty('passwordHash');
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the session cookie', async () => {
      const res = await request(app.getHttpServer()).post('/api/auth/logout').expect(204);

      expect(cookieFrom(res)).toMatch(/access_token=;/);
      expect(cookieFrom(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    });
  });

  describe('GET /api/health', () => {
    it('reports the API and database as up', async () => {
      await request(app.getHttpServer())
        .get('/api/health')
        .expect(200, { status: 'ok', database: 'up' });
    });
  });
});
