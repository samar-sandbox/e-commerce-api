import { diskStorage, memoryStorage } from 'multer';
import { MULTER_STORAGE } from '../interfaces/multer.interface.js';
import { tmpdir } from 'node:os';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js';

export function getMulterOptions(
  storage: MULTER_STORAGE = MULTER_STORAGE.MEMORY,
  fileSizeMB: number = 5,
): MulterOptions {
  const storageEngine =
    storage === MULTER_STORAGE.DISK
      ? diskStorage({
          destination: (_req, _file, cb) => cb(null, tmpdir()),
          filename: (_req, file, cb) => cb(null, file.originalname),
        })
      : memoryStorage();

  return {
    storage: storageEngine,
    limits: { fileSize: fileSizeMB * 1024 * 1024 },
  };
}
