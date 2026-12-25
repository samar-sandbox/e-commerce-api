import { Module } from '@nestjs/common';
import { JwtService } from './jwt.service.js';
import { RedisModule } from '../redis/redis.module.js';

@Module({
  imports: [RedisModule],
  providers: [JwtService],
  exports: [JwtService],
})
export class JwtModule {}
