import type { TFile } from '../interfaces/multer.interface.js';

export interface IGetFileKey {
  filename: string;
  fieldname: string;
  dist: string;
}

interface IUploadParams {
  dist: string; // Directory within the bucket where the file will be stored
  multipart?: boolean;
}

export interface IMultipartUploadParams {
  file: TFile;
  key: string;
}

export interface IUploadAssetParams extends IUploadParams {
  file: TFile;
}

export interface IUploadAssetsParams extends IUploadParams {
  files: TFile[];
}

export interface IDeleteAssetsResult {
  deleted: string[];
  errors: { key: string; message: string }[];
}

export interface IGetAssetResult {
  body: NodeJS.ReadableStream;
  contentType: string | undefined;
}

export interface IGetPresignedUrlParams {
  filename?: string;
  key: string;
  download: boolean;
  expiresInSec?: number;
}

export interface IUploadPresignedUrlParams {
  fieldname: string;
  dist: string;
  filename: string;
  expiresInSec?: number;
}
