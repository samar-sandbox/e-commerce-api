import { Module } from '@nestjs/common';
import { CryptoService } from './crypto.service.js';
import { RedisModule } from '../redis/redis.module.js';
import { OTPService } from './otp.service.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [RedisModule, MailModule],
  providers: [CryptoService, OTPService],
  exports: [CryptoService, OTPService],
})
export class SecurityModule {}
