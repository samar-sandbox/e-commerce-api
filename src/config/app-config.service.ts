import { Injectable } from '@nestjs/common';
import { ConfigService, type Path } from '@nestjs/config';
import type { IConfig } from './config.interface.js';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<IConfig, true>) {}

  get<T extends Path<IConfig>>(key: T) {
    return this.configService.get(key, { infer: true });
  }

  getOrThrow<T extends Path<IConfig>>(key: T) {
    return this.configService.getOrThrow(key, { infer: true });
  }
}
