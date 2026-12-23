import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { compare, genSalt, hash } from 'bcrypt';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';

@Injectable()
export class SecurityService {
  private readonly ALGORITHM = 'aes-256-cbc';
  private readonly CIPHER_KEY: Buffer;

  constructor(configService: AppConfigService) {
    const encKey = configService.getOrThrow('encryptionKey');
    this.CIPHER_KEY = Buffer.from(encKey, 'hex');
  }

  encrypt(text: string) {
    const iv = randomBytes(16);
    const ivHex = iv.toString('hex');

    const cipher = createCipheriv(this.ALGORITHM, this.CIPHER_KEY, iv);

    let result = cipher.update(text, 'utf-8', 'hex');
    result += cipher.final('hex');

    return `${ivHex}:${result}`;
  }

  decrypt(text: string) {
    const [ivHex, encrypted] = text.split(':') as [string, string];

    const iv = Buffer.from(ivHex, 'hex');

    const decipher = createDecipheriv(this.ALGORITHM, this.CIPHER_KEY, iv);

    let result = decipher.update(encrypted, 'hex', 'utf-8');
    result += decipher.final('utf-8');

    return result;
  }

  async hash(
    plaintext: string,
    saltRounds: number = 10,
    minor: 'a' | 'b' = 'b',
  ): Promise<string> {
    const salt = await genSalt(saltRounds, minor);
    return hash(plaintext, salt);
  }

  async compare(data: string, hash: string): Promise<boolean> {
    return compare(data, hash);
  }
}
