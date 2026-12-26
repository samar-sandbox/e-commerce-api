import { Module } from '@nestjs/common';
import { registerUserHooks, User } from './user.schema.js';
import { UserRepository } from './user.repo.js';
import { MongooseModule } from '@nestjs/mongoose';
import { SecurityModule } from '../../common/security/security.module.js';
import { CryptoService } from '../../common/security/crypto.service.js';
import { UserService } from './user.service.js';
import { RedisModule } from '../../common/redis/redis.module.js';
import { UserController } from './user.controller.js';
import { JwtModule } from '../../common/jwt/jwt.module.js';
import { S3Module } from '../../common/s3/s3.module.js';

@Module({
  imports: [
    MongooseModule.forFeatureAsync([
      {
        name: User.name,
        imports: [SecurityModule],
        inject: [CryptoService],
        useFactory: registerUserHooks,
      },
    ]),
    RedisModule,
    SecurityModule,
    JwtModule,
    S3Module,
  ],
  providers: [UserRepository, UserService],
  controllers: [UserController],
  exports: [UserRepository, UserService],
})
export class UserModule {}
