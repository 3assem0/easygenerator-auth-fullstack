import { Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import type { JwtPayload } from './jwt-payload';

export interface AuthResult {
  user: UserResponseDto;
  accessToken: string;
}

const INVALID_CREDENTIALS = 'Invalid email or password';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  /**
   * Hash of a random value, verified when the email does not exist so that
   * "unknown email" and "wrong password" take the same time to answer.
   */
  private dummyHash: string;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await argon2.hash(`dummy-${Date.now()}-${Math.random()}`);
  }

  async signUp(dto: SignUpDto): Promise<AuthResult> {
    // argon2id with the library defaults (OWASP-recommended memory-hard settings).
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const user = await this.usersService.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
    });

    this.logger.log(`User signed up: ${user.id}`);
    return this.buildAuthResult(UserResponseDto.fromDocument(user));
  }

  async signIn(dto: SignInDto): Promise<AuthResult> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    const passwordMatches = await argon2.verify(user?.passwordHash ?? this.dummyHash, dto.password);

    if (!user || !passwordMatches) {
      // One message for both cases, so the API cannot be used to discover registered emails.
      this.logger.warn('Failed sign-in attempt');
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    this.logger.log(`User signed in: ${user.id}`);
    return this.buildAuthResult(UserResponseDto.fromDocument(user));
  }

  private async buildAuthResult(user: UserResponseDto): Promise<AuthResult> {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);
    return { user, accessToken };
  }
}
