import { Injectable } from '@nestjs/common';
import { S3Service } from './common/s3/s3.service.js';
import { IGetPresignedUrlParams } from './common/s3/s3.interface.js';

@Injectable()
export class AppService {
  constructor(private readonly s3Service: S3Service) {}

  getHello(): string {
    return 'E-commerce API is running';
  }

  getAsset(key: string) {
    return this.s3Service.getAsset(key);
  }

  getAssetPresignedUrl(data: IGetPresignedUrlParams) {
    return this.s3Service.getPresignedGetUrl(data);
  }
}
