import { Module } from '@nestjs/common';
import { registerUserHooks, User, userSchema } from './user.schema.js';
import { UserRepository } from './user.repo.js';
import { MongooseModule } from '@nestjs/mongoose';
import { SecurityService } from '../../common/services/security.service.js';
import { CommonModule } from '../../common/common.module.js';

@Module({
  imports: [
    MongooseModule.forFeatureAsync([
      {
        name: User.name,
        imports: [CommonModule],
        inject: [SecurityService],
        useFactory: (securityService: SecurityService) =>
          registerUserHooks(userSchema, securityService),
      },
    ]),
  ],
  exports: [UserRepository],
  providers: [UserRepository],
})
export class UserModule {}
