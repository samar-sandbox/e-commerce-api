import {
  CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '../jwt/jwt.service.js';
import { UserRepository } from '../../modules/user/user.repo.js';
import { Reflector } from '@nestjs/core';
import { TokenType } from '../decorators/token-type.decorator.js';
import { type AuthRequest, TOKEN_TYPE } from '../interfaces/auth.interface.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly userRepository: UserRepository,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();

    const [, token] = req.headers.authorization?.split(' ') ?? [];

    if (!token) {
      throw new UnauthorizedException('Token not found');
    }

    try {
      const tokenType = this.reflector.getAllAndOverride(TokenType, [
        context.getHandler(),
        context.getClass(),
      ]);

      const payload = this.jwtService.validateToken(
        token,
        tokenType === TOKEN_TYPE.ACCESS,
      );

      const user = await this.userRepository.findById(payload.sub!, {
        firstName: 1,
        lastName: 1,
        image: 1,
        tokensValidAfter: 1,
      });
      if (!user) {
        throw new UnauthorizedException('Invalid token: user not found');
      }

      const isRevoked = await this.jwtService.isRevokedToken(
        payload,
        user.tokensValidAfter,
      );
      if (isRevoked) {
        throw new UnauthorizedException('Invalid token: token expired');
      }

      req.user = {
        ...payload,
        id: payload.sub!,
        email: payload.email,
        sub: payload.sub!,
        role: payload.role,
      };

      return true;
    } catch (error) {
      throw error;
    }
  }
}
