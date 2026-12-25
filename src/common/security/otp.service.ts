import { BadRequestException, Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import {
  ICheckOTP,
  ICheckOTPRes,
  IOTPKeys,
  IResendOTP,
  ISendOTP,
  IVerifyOTP,
} from '../interfaces/otp.interface.js';
import { CryptoService } from './crypto.service.js';
import { randomInt } from 'node:crypto';
import { MailService } from '../mail/mail.service.js';

@Injectable()
export class OTPService {
  constructor(
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly mailService: MailService,
  ) {}

  private generateOTP(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private buildOTPKeys(userId: string, subject: string): IOTPKeys {
    const otpKey = this.redisService.buildUserKey(userId, `OTP:${subject}`);
    const trialsKey = `${otpKey}:trials`;

    return { otpKey, trialsKey };
  }

  async checkTrials(trialsKey: string, maxTrials: number) {
    const trials = await this.redisService.getNum(trialsKey);

    if (trials === maxTrials) {
      const remainingTime = await this.redisService.ttl(trialsKey);
      throw new BadRequestException(
        `Maximum trials exceeded. Please try again later in ${remainingTime} seconds.`,
      );
    }
  }

  async checkOTP({
    userId,
    subject,
    maxTrials = 3,
  }: ICheckOTP): Promise<ICheckOTPRes> {
    const { otpKey, trialsKey } = this.buildOTPKeys(userId, subject);

    await this.checkTrials(trialsKey, maxTrials);

    const otp = await this.redisService.get(otpKey);

    return { otp, otpKey, trialsKey };
  }

  async createOTP(key: string, expiresIn: number): Promise<string> {
    const otp = this.generateOTP();
    const hashedOtp = await this.cryptoService.hash(otp);

    await this.redisService.set(key, hashedOtp, expiresIn);

    return otp;
  }

  async sendOTP({
    user: { id, name, email },
    subject,
    expiresIn = 3 * 60,
  }: ISendOTP) {
    const { otpKey } = this.buildOTPKeys(id, subject);

    const otp = await this.createOTP(otpKey, expiresIn);

    this.mailService.sendMail({ email, name, subject, otp, expiresIn });
  }

  async resendOTP({
    user: { id, name, email },
    subject,
    maxTrials = 3,
    expiresIn = 3 * 60,
  }: IResendOTP) {
    const { otpKey, otp: currentOtp } = await this.checkOTP({
      userId: id,
      subject,
      maxTrials,
    });

    if (currentOtp) {
      throw new BadRequestException(
        'An OTP has already been sent. Please check your email.',
      );
    }

    const otp = await this.createOTP(otpKey, expiresIn);

    this.mailService.sendMail({ email, name, subject, otp, expiresIn });
  }

  async verifyOTP(
    { userId, subject, otp, maxTrials = 3, bannedFor = 5 * 60 }: IVerifyOTP,
    deleteKeys = true,
  ) {
    const {
      otp: currentOtp,
      otpKey,
      trialsKey,
    } = await this.checkOTP({ userId, subject, maxTrials });

    if (!currentOtp) {
      throw new BadRequestException(
        'Invalid OTP. Please request a new one and try again.',
      );
    }

    const match = await this.cryptoService.compare(otp, currentOtp);
    if (!match) {
      const trials = await this.redisService.incrBy(trialsKey, 1);

      if (trials === maxTrials) {
        await this.redisService.expire(trialsKey, bannedFor);
      }

      throw new BadRequestException('Invalid OTP');
    }

    if (deleteKeys) {
      await this.redisService.del([otpKey, trialsKey]);
    }
  }
}
