import type { RedisClientType } from 'redis';
import { Inject, Injectable } from '@nestjs/common';
import { REDIS_CLIENT } from './redis.const.js';

@Injectable()
export class RedisService {
  constructor(@Inject(REDIS_CLIENT) private readonly client: RedisClientType) {}

  buildUserKey(userId: string, path?: string) {
    let key = `user:${userId}`;

    if (path) {
      key += `:${path}`;
    }

    return key;
  }

  async set(key: string, value: string, ttl: number) {
    return this.client.set(key, value, {
      expiration: {
        type: 'EX',
        value: ttl,
      },
    });
  }

  async get(key: string) {
    return this.client.get(key);
  }

  async getNum(key: string) {
    const value = await this.get(key);
    return value ? parseInt(value) : 0;
  }

  async setJson(key: string, value: Record<string, unknown>, ttl: number) {
    const jsonValue = JSON.stringify(value);
    return this.set(key, jsonValue, ttl);
  }

  async getJson(key: string) {
    const value = await this.get(key);
    if (!value) {
      return value;
    }
    return JSON.parse(value);
  }

  async del(key: string | string[]) {
    return this.client.del(key);
  }

  async exists(key: string) {
    const res = await this.client.exists(key);
    return res === 1;
  }

  async expire(key: string, seconds: number) {
    return this.client.expire(key, seconds);
  }

  async keys(prefix: string) {
    return this.client.keys(`${prefix}*`);
  }

  async incrBy(key: string, increment = 1) {
    return this.client.incrBy(key, increment);
  }

  async ttl(key: string) {
    return this.client.ttl(key);
  }

  async sAdd(key: string, value: string) {
    return this.client.sAdd(key, value);
  }

  async sMembers(key: string) {
    return this.client.sMembers(key);
  }

  async sRem(key: string, values: string[]) {
    return this.client.sRem(key, values);
  }
}
