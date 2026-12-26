import {
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  Query,
  Res,
} from '@nestjs/common';
import { AppService } from './app.service.js';
import type { Response } from 'express';
import { AssetQuery } from './app.dto.js';
import { pipeline } from 'node:stream';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('/assets/*path')
  async getAsset(
    @Param('path') path: string[],
    @Query() { presigned = false, download = false, filename }: AssetQuery,
    @Res() res: Response,
  ) {
    const key = path.join('/');

    if (presigned) {
      const url = await this.appService.getAssetPresignedUrl({
        key,
        download,
        filename,
      });

      return res.json({
        success: true,
        message: 'Presigned URL generated successfully',
        data: { url },
      });
    }

    const { body, contentType } = await this.appService.getAsset(key);

    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }

    // helmet defaults to same-origin, which stops the frontend (another origin) from rendering <img> assets
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    if (download) {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename || path[path.length - 1]}"`,
      );
    }

    return pipeline(body, res, (err) => {
      if (err) {
        console.error(`Error streaming asset: ${err}`);

        res.status(500).end();
      }
    });
  }
}
