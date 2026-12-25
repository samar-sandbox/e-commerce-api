import { Module } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import { createClient } from 'redis';
import { REDIS_CLIENT } from './redis.const.js';
import { RedisService } from './redis.service.js';

@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [AppConfigService],
      useFactory: async (configService: AppConfigService) => {
        const client = createClient({ url: configService.get('redisURL') });

        client.on('error', (err) => console.log('Redis Client Error', err));

        await client.connect();

        console.log('Redis connected successfully');

        return client;
      },
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule {}
