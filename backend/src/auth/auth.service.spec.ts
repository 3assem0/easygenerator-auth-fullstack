import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { UserDocument } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

// Real argon2, wrapped so calls can be counted (its exports are not spy-able directly).
jest.mock('argon2', () => {
  const actual = jest.requireActual<typeof import('argon2')>('argon2');
  return { ...actual, verify: jest.fn(actual.verify) };
});

const createdAt = new Date('2026-01-01T00:00:00Z');

function fakeUser(overrides: Partial<Record<string, unknown>> = {}): UserDocument {
  return {
    id: 'user-id-1',
    email: 'jane@example.com',
    name: 'Jane Doe',
    createdAt,
    ...overrides,
  } as unknown as UserDocument;
}

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'create' | 'findByEmailWithPassword'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;

  beforeEach(async () => {
    jest.clearAllMocks();
    usersService = { create: jest.fn(), findByEmailWithPassword: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    await service.onModuleInit();
  });

  describe('signUp', () => {
    it('stores an argon2 hash, never the plain password', async () => {
      usersService.create.mockResolvedValue(fakeUser());

      await service.signUp({
        email: 'jane@example.com',
        name: 'Jane Doe',
        password: 'Str0ng!Pass',
      });

      const saved = usersService.create.mock.calls[0][0];
      expect(saved.passwordHash).not.toBe('Str0ng!Pass');
      expect(saved.passwordHash.startsWith('$argon2id$')).toBe(true);
      await expect(argon2.verify(saved.passwordHash, 'Str0ng!Pass')).resolves.toBe(true);
    });

    it('returns the public user and a token signed with id and email only', async () => {
      usersService.create.mockResolvedValue(fakeUser());

      const result = await service.signUp({
        email: 'jane@example.com',
        name: 'Jane Doe',
        password: 'Str0ng!Pass',
      });

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).toEqual({
        id: 'user-id-1',
        email: 'jane@example.com',
        name: 'Jane Doe',
        createdAt,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 'user-id-1',
        email: 'jane@example.com',
      });
    });

    it('propagates a conflict when the email is taken', async () => {
      usersService.create.mockRejectedValue(new ConflictException());

      await expect(
        service.signUp({ email: 'jane@example.com', name: 'Jane Doe', password: 'Str0ng!Pass' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('signIn', () => {
    it('signs in with the right password', async () => {
      const passwordHash = await argon2.hash('Str0ng!Pass');
      usersService.findByEmailWithPassword.mockResolvedValue(fakeUser({ passwordHash }));

      const result = await service.signIn({ email: 'jane@example.com', password: 'Str0ng!Pass' });

      expect(result.user.email).toBe('jane@example.com');
      expect(result.accessToken).toBe('signed.jwt.token');
    });

    it('rejects a wrong password with a generic message', async () => {
      const passwordHash = await argon2.hash('Str0ng!Pass');
      usersService.findByEmailWithPassword.mockResolvedValue(fakeUser({ passwordHash }));

      await expect(
        service.signIn({ email: 'jane@example.com', password: 'Wr0ng!Pass' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rejects an unknown email with the same message, after still verifying a hash', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.signIn({ email: 'nobody@example.com', password: 'Str0ng!Pass' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
      // Same work as a real check, so response time does not reveal which emails exist.
      expect(argon2.verify).toHaveBeenCalledTimes(1);
      expect(argon2.verify).toHaveBeenCalledWith(expect.stringMatching(/^\$argon2/), 'Str0ng!Pass');
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});
