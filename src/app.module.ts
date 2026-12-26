import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppConfigModule } from './config/app-config.module.js';
import { DatabaseModule } from './database/db.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UserModule } from './modules/user/user.module.js';
import { S3Module } from './common/s3/s3.module.js';

@Module({
  imports: [AppConfigModule, DatabaseModule, AuthModule, UserModule, S3Module],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
