import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type {
  IDeleteAssetsResult,
  IGetAssetResult,
  IGetFileKey,
  IGetPresignedUrlParams,
  IMultipartUploadParams,
  IUploadAssetParams,
  IUploadAssetsParams,
  IUploadPresignedUrlParams,
} from './s3.interface.js';
import { AppConfigService } from '../../config/app-config.service.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class S3Service {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(configService: AppConfigService) {
    const region = configService.getOrThrow('awsS3.region');
    const accessKeyId = configService.getOrThrow('awsS3.accessKeyId');
    const secretAccessKey = configService.getOrThrow('awsS3.secretAccessKey');

    this.client = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });

    this.bucket = configService.getOrThrow('awsS3.bucket');
  }

  private getFileKey({ filename, fieldname, dist }: IGetFileKey): string {
    return `${dist}/${fieldname}/${filename}`;
  }

  private async multipartUpload({
    file,
    key,
  }: IMultipartUploadParams): Promise<[string, string]> {
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
    });

    upload.on('httpUploadProgress', ({ loaded, total }) => {
      console.log(
        `Upload ${key} progress: ${((loaded as number) / (total as number)) * 100} %`,
      );
    });

    await upload.done();

    return [file.fieldname, key];
  }

  async uploadAsset({
    dist,
    file,
    multipart = false,
  }: IUploadAssetParams): Promise<[string, string]> {
    const key = this.getFileKey({
      filename: file.filename ?? file.originalname,
      fieldname: file.fieldname,
      dist,
    });

    if (multipart) {
      return this.multipartUpload({ file, key });
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await this.client.send(command);

    return [file.fieldname, key];
  }

  async uploadAssets({
    dist,
    files,
    multipart = false,
  }: IUploadAssetsParams): Promise<Record<string, string[]>> {
    if (files.length === 0) {
      return {};
    }

    const res = await Promise.all(
      files.map((file) => this.uploadAsset({ dist, file, multipart })),
    );

    const paths = res.reduce(
      (acc, [fieldname, path]) => {
        if (!acc[fieldname]) {
          acc[fieldname] = [];
        }

        acc[fieldname].push(path);
        return acc;
      },
      {} as Record<string, string[]>,
    );

    return paths;
  }

  async deleteAsset(key: string) {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    await this.client.send(command);
  }

  async deleteAssets(keys: string[]): Promise<IDeleteAssetsResult> {
    if (keys.length === 0) {
      return { deleted: [], errors: [] };
    }

    const deleted: string[] = [];
    const errors: IDeleteAssetsResult['errors'] = [];
    for (let i = 0; i < keys.length; i += 1000) {
      const command = new DeleteObjectsCommand({
        Bucket: this.bucket,
        Delete: {
          Objects: keys.slice(i, i + 1000).map((key) => ({ Key: key })),
        },
      });

      const { Deleted = [], Errors = [] } = await this.client.send(command);
      deleted.push(...Deleted.map((d) => d.Key || ''));
      errors.push(
        ...Errors.map((e) => ({
          key: e.Key || '',
          message: e.Message || '',
        })),
      );
    }

    return { deleted, errors };
  }

  async listObjects(prefix: string): Promise<string[]> {
    const keys: string[] = [];

    let continuationToken: string | undefined;
    do {
      const command = new ListObjectsV2Command({
        Bucket: this.bucket,
        Prefix: prefix,
        ...(continuationToken && { ContinuationToken: continuationToken }),
      });

      const {
        Contents = [],
        IsTruncated,
        NextContinuationToken,
      } = await this.client.send(command);

      keys.push(
        ...Contents.map((c) => c.Key).filter((key): key is string => !!key),
      );

      if (IsTruncated && !NextContinuationToken) {
        throw new Error(
          'S3 returned a truncated listing without a continuation token',
        );
      }

      continuationToken = IsTruncated ? NextContinuationToken : undefined;
    } while (continuationToken);

    return keys;
  }

  async deleteDirContent(prefix: string): Promise<IDeleteAssetsResult> {
    const keys = await this.listObjects(prefix);

    return this.deleteAssets(keys);
  }

  async getAsset(key: string): Promise<IGetAssetResult> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    const { Body, ContentType } = await this.client.send(command);

    return { body: Body as NodeJS.ReadableStream, contentType: ContentType };
  }

  async getPresignedGetUrl({
    key,
    download,
    filename,
    expiresInSec = 60 * 60, // Default 1 hour
  }: IGetPresignedUrlParams): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentDisposition: download
        ? `attachment; filename="${filename || key.split('/').pop()}"`
        : undefined,
    });

    return getSignedUrl(this.client, command, { expiresIn: expiresInSec });
  }

  async getPresignedPutUrl({
    fieldname,
    filename,
    dist,
    expiresInSec = 60 * 60, // Default 1 hour
  }: IUploadPresignedUrlParams): Promise<string> {
    const key = this.getFileKey({
      dist,
      fieldname,
      filename,
    });

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn: expiresInSec });
  }
}
