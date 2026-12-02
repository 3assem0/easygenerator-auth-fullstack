import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AUTH_COOKIE_NAME } from '../auth.constants';
import type { AuthenticatedRequest } from '../current-user.decorator';
import type { JwtPayload } from '../jwt-payload';

/**
 * Reads the access token from the httpOnly cookie and verifies it.
 * A small custom guard instead of Passport: one strategy does not need the extra layer.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = (request.cookies as Record<string, string | undefined>)?.[AUTH_COOKIE_NAME];

    if (!token) throw new UnauthorizedException('Not authenticated');

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      // Expired, tampered or signed with another secret: all mean "sign in again".
      throw new UnauthorizedException('Session is invalid or has expired');
    }

    return true;
  }
}
