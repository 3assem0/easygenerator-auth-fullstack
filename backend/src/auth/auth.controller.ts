import { Body, Controller, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { type EnvironmentVariables, NodeEnv } from '../config/env.validation';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AUTH_COOKIE_NAME } from './auth.constants';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

// Stricter than the global limit: these endpoints are the brute-force target.
const AUTH_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('auth')
@ApiTooManyRequestsResponse({ description: 'Too many attempts, try again later' })
@Controller('auth')
export class AuthController {
  private readonly cookieOptions: CookieOptions;

  constructor(
    private readonly authService: AuthService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    const isProduction = config.get('NODE_ENV', { infer: true }) === NodeEnv.Production;
    this.cookieOptions = {
      httpOnly: true, // not readable from JavaScript, so an XSS bug cannot steal the session
      secure: config.get('COOKIE_SECURE', { infer: true }) ?? isProduction,
      sameSite: 'strict', // not sent on cross-site requests: the main CSRF defence
      path: '/',
      maxAge: config.get('JWT_EXPIRES_IN', { infer: true }) * 1000,
    };
  }

  @Post('signup')
  @Throttle(AUTH_THROTTLE)
  @ApiCreatedResponse({ type: UserResponseDto, description: 'Account created and session started' })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiConflictResponse({ description: 'Email already registered' })
  async signUp(
    @Body() dto: SignUpDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponseDto> {
    const { user, accessToken } = await this.authService.signUp(dto);
    res.cookie(AUTH_COOKIE_NAME, accessToken, this.cookieOptions);
    return user;
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @Throttle(AUTH_THROTTLE)
  @ApiOkResponse({ type: UserResponseDto, description: 'Signed in, session cookie set' })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  async signIn(
    @Body() dto: SignInDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponseDto> {
    const { user, accessToken } = await this.authService.signIn(dto);
    res.cookie(AUTH_COOKIE_NAME, accessToken, this.cookieOptions);
    return user;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Session cookie cleared' })
  logout(@Res({ passthrough: true }) res: Response): void {
    // maxAge must not be passed to clearCookie (Express 5 warns about it).
    const { maxAge: _maxAge, ...clearOptions } = this.cookieOptions;
    res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  }
}
