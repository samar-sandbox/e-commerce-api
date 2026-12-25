import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { JwtPayload, SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { RedisService } from '../redis/redis.service.js';
import { AppConfigService } from '../../config/app-config.service.js';
import type { IJwtKeys, IPayload, ITokens } from './jwt.interface.js';
import { USER_ROLE } from '../../modules/user/user.interface.js';

@Injectable()
export class JwtService {
  constructor(
    private readonly redisService: RedisService,
    private readonly configService: AppConfigService,
  ) {}

  private signToken(
    payload: IPayload,
    secret: string,
    options: SignOptions,
  ): string {
    return jwt.sign(payload, secret, options);
  }

  private verifyToken(token: string, secret: string): JwtPayload {
    return jwt.verify(token, secret, { complete: false }) as JwtPayload;
  }

  private decodeToken(token: string): JwtPayload | null {
    return jwt.decode(token, { json: true });
  }

  private getSecrets(role: USER_ROLE): IJwtKeys {
    switch (role) {
      case USER_ROLE.ADMIN:
        return {
          accessKey: this.configService.getOrThrow('adminJwtKeys.accessKey'),
          refreshKey: this.configService.getOrThrow('adminJwtKeys.refreshKey'),
        };
      case USER_ROLE.USER:
      default:
        return {
          accessKey: this.configService.getOrThrow('userJwtKeys.accessKey'),
          refreshKey: this.configService.getOrThrow('userJwtKeys.refreshKey'),
        };
    }
  }

  signTokens(payload: IPayload): ITokens {
    const { accessKey, refreshKey } = this.getSecrets(payload.role);

    const jwtid = randomUUID();

    const { accessKey: accessKeyExp, refreshKey: refreshKeyExp } =
      this.configService.get('jwtExpiresIn');

    const accessToken = this.signToken(payload, accessKey, {
      expiresIn: accessKeyExp,
      jwtid,
    });
    const refreshToken = this.signToken(payload, refreshKey, {
      expiresIn: refreshKeyExp,
      jwtid,
    });

    return { accessToken, refreshToken };
  }

  validateToken(token: string, isAccessToken = true) {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded) {
        throw new UnauthorizedException('Token not found');
      }

      const { accessKey, refreshKey } = this.getSecrets(decoded.role);

      return this.verifyToken(token, isAccessToken ? accessKey : refreshKey);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid token');
    }
  }

  refreshTokens(userPayload: JwtPayload): ITokens {
    const { sub, role, iat } = userPayload;

    const elapsedSec = Math.floor(Date.now() / 1000) - iat!;
    const accessKeyExp = this.configService.get('jwtExpiresIn.accessKey');

    if (elapsedSec < accessKeyExp) {
      throw new BadRequestException(
        'Cannot refresh access token before expiration',
      );
    }

    return this.signTokens({ sub: sub!, role });
  }

  private buildRevokeKey(userId: string, jti: string) {
    return this.redisService.buildUserKey(userId, `revoke:${jti}`);
  }

  async isRevokedToken(payload: JwtPayload, tokensValidAfter?: Date) {
    if (
      tokensValidAfter &&
      Math.floor(new Date(tokensValidAfter).getTime() / 1000) >= payload.iat!
    ) {
      return true;
    }

    const key = this.buildRevokeKey(payload.sub!, payload.jti!);

    return this.redisService.exists(key);
  }

  async revokeToken(user: JwtPayload) {
    const refreshTokenExp = this.configService.get('jwtExpiresIn.refreshKey');
    const ttl = refreshTokenExp - (Math.floor(Date.now() / 1000) - user.iat!);

    const key = this.buildRevokeKey(user.id, user.jti!);

    if (ttl > 0) {
      await this.redisService.set(key, user.jti!, ttl);
    }
  }
}
