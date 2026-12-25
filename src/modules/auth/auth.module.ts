import { Module } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UserModule } from '../user/user.module.js';
import { SecurityModule } from '../../common/security/security.module.js';
import { RedisModule } from '../../common/redis/redis.module.js';
import { JwtModule } from '../../common/jwt/jwt.module.js';

@Module({
  imports: [UserModule, SecurityModule, RedisModule, JwtModule],
  controllers: [AuthController],
  providers: [AuthService, OAuth2Client],
})
export class AuthModule {}
