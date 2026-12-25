import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { JwtPayload } from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import type {
  GoogleAuthDTO,
  LoginDTO,
  ResetPasswordDTO,
  SendOTPDTO,
  SignupDTO,
  VerifyOTPDTO,
} from './auth.dto.js';
import {
  type ILoginRes,
  type IAuthRes,
  type IRegisterRes,
  LOGOUT_MODE,
  IGoogleAuthRes,
  IGoogleTokenRes,
} from './auth.interface.js';
import { UserRepository } from '../user/user.repo.js';
import { CryptoService } from '../../common/security/crypto.service.js';
import { AUTH_PROVIDER, USER_ROLE } from '../user/user.interface.js';
import { OTPService } from '../../common/security/otp.service.js';
import { RedisService } from '../../common/redis/redis.service.js';
import type { IBasicResponse } from '../../common/interfaces/response.interface.js';
import { OTP_SUBJECT } from '../../common/interfaces/otp.interface.js';
import type { TUserHydratedDoc } from '../user/user.schema.js';
import { UserService } from '../user/user.service.js';
import { JwtService } from '../../common/jwt/jwt.service.js';
import { AppConfigService } from '../../config/app-config.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userService: UserService,
    private readonly cryptoService: CryptoService,
    private readonly otpService: OTPService,
    private readonly redisService: RedisService,
    private readonly jwtService: JwtService,
    private readonly googleClient: OAuth2Client,
    private readonly configService: AppConfigService,
  ) {}

  async signup(userData: SignupDTO): Promise<IRegisterRes> {
    const user = await this.userRepository.exists({ email: userData.email });

    if (user) {
      throw new ConflictException('Email already exists');
    }

    const newUser = await this.userRepository.create(userData);

    if (!newUser) {
      throw new InternalServerErrorException('Failed to create new user');
    }

    this.otpService.sendOTP({
      subject: OTP_SUBJECT.CONFIRMATION,
      user: { id: newUser.id, email: newUser.email, name: newUser.name },
    });

    return { message: 'User created successfully', data: { id: newUser.id } };
  }

  async login(userData: LoginDTO): Promise<ILoginRes> {
    const { email, password } = userData;

    const user = await this.userRepository.findOne({ email });
    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    if (!user.emailConfirmed) {
      throw new BadRequestException(
        'Email is not confirmed. Please confirm your email before logging in.',
      );
    }

    const {
      password: userPassword,
      name,
      role = USER_ROLE.USER,
      provider = AUTH_PROVIDER.LOCAL,
      id,
    } = user;

    const maxTrials = 5;
    const bannedFor = 5 * 60;
    const trialsKey = this.redisService.buildUserKey(id, 'login:trials');

    await this.otpService.checkTrials(trialsKey, maxTrials);

    if (provider !== AUTH_PROVIDER.LOCAL) {
      throw new BadRequestException('Invalid email or password');
    }

    const match = await this.cryptoService.compare(
      password,
      userPassword || '',
    );
    if (!match) {
      const trials = await this.redisService.incrBy(trialsKey, 1);

      if (trials === maxTrials) {
        await this.redisService.expire(trialsKey, bannedFor);
      }

      throw new BadRequestException('Invalid email or password');
    }

    if (user.twoStepVerificationEnabled === true) {
      await this.otpService.resendOTP({
        user: { id, email, name },
        subject: OTP_SUBJECT.LOGIN_VERIFICATION,
      });

      return {
        message: 'Two-Step Verification OTP sent successfully',
        twoStepVerificationEnabled: true,
      };
    }

    const tokens = this.jwtService.signTokens({ sub: id, role });

    return {
      message: 'User logged in successfully',
      data: tokens,
      twoStepVerificationEnabled: false,
    };
  }

  async verifyOTP(
    data: VerifyOTPDTO,
    subject: OTP_SUBJECT,
  ): Promise<IBasicResponse | IAuthRes> {
    const user = await this.userRepository.findOne({ email: data.email });

    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    switch (subject) {
      case OTP_SUBJECT.CONFIRMATION:
        return this.confirmEmail(user, data);
      case OTP_SUBJECT.VERIFICATION:
        return this.enableTwoStepVerification(user, data);
      case OTP_SUBJECT.LOGIN_VERIFICATION:
        return this.verifyLogin(user, data);
      case OTP_SUBJECT.RESET_PASSWORD:
        return this.verifyPasswordOTP(data);
      default:
        throw new BadRequestException('Invalid subject for OTP verification');
    }
  }

  async sendOTP(
    { email }: SendOTPDTO,
    subject: OTP_SUBJECT,
  ): Promise<IBasicResponse> {
    const user = await this.userRepository.findOne({ email });

    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    switch (subject) {
      case OTP_SUBJECT.CONFIRMATION:
        return this.resendEmail(user);
      case OTP_SUBJECT.VERIFICATION:
        return this.twoStepVerification(user);
      case OTP_SUBJECT.RESET_PASSWORD:
        return this.forgotPassword(user);
      default:
        throw new BadRequestException('Invalid subject for sending OTP');
    }
  }

  private async verifyLogin(
    user: TUserHydratedDoc,
    { otp }: VerifyOTPDTO,
  ): Promise<IAuthRes> {
    if (!user.twoStepVerificationEnabled) {
      throw new BadRequestException(
        'Two-Step Verification is not enabled for this user',
      );
    }

    await this.otpService.verifyOTP({
      userId: user.id,
      otp,
      subject: OTP_SUBJECT.LOGIN_VERIFICATION,
    });

    const tokens = this.jwtService.signTokens({
      sub: user.id,
      role: user.role ?? USER_ROLE.USER,
    });

    return { message: 'User logged in successfully', data: tokens };
  }

  private async confirmEmail(
    user: TUserHydratedDoc,
    { email, otp }: VerifyOTPDTO,
  ): Promise<IBasicResponse> {
    if (user.emailConfirmed === true) {
      throw new BadRequestException('Email is already confirmed');
    }

    await this.otpService.verifyOTP({
      userId: user.id,
      otp,
      subject: OTP_SUBJECT.CONFIRMATION,
    });

    await this.userRepository.updateOne({ email }, { emailConfirmed: true });

    return { message: 'Email confirmed successfully' };
  }

  private async resendEmail(user: TUserHydratedDoc): Promise<IBasicResponse> {
    if (user.emailConfirmed === true) {
      throw new BadRequestException('Email is already confirmed');
    }

    await this.otpService.resendOTP({
      user: { id: user.id, name: user.name, email: user.email },
      subject: OTP_SUBJECT.CONFIRMATION,
    });

    return { message: 'Email confirmation sent successfully' };
  }

  private async twoStepVerification(
    user: TUserHydratedDoc,
  ): Promise<IBasicResponse> {
    if (user.twoStepVerificationEnabled === true) {
      throw new BadRequestException('Two-Step Verification is already enabled');
    }

    await this.otpService.resendOTP({
      user: { id: user.id, name: user.name, email: user.email },
      subject: OTP_SUBJECT.VERIFICATION,
    });

    return { message: 'Two-Step Verification OTP sent successfully' };
  }

  private async enableTwoStepVerification(
    user: TUserHydratedDoc,
    { email, otp }: VerifyOTPDTO,
  ): Promise<IBasicResponse> {
    if (user.twoStepVerificationEnabled === true) {
      throw new BadRequestException('Two-Step Verification is already enabled');
    }

    await this.otpService.verifyOTP({
      userId: user.id,
      otp,
      subject: OTP_SUBJECT.VERIFICATION,
    });

    await this.userRepository.updateOne(
      { email },
      {
        twoStepVerificationEnabled: true,
        emailConfirmed: true, // Mark email as confirmed when enabling two-step verification
      },
    );

    return { message: 'Two-Step Verification enabled successfully' };
  }

  private async forgotPassword(
    user: TUserHydratedDoc,
  ): Promise<IBasicResponse> {
    if (!user.emailConfirmed) {
      throw new BadRequestException(
        'Email is not confirmed. Please confirm your email before resetting password.',
      );
    }

    await this.otpService.resendOTP({
      user: { id: user.id, name: user.name, email: user.email },
      subject: OTP_SUBJECT.RESET_PASSWORD,
    });

    return { message: 'Password reset OTP sent successfully' };
  }

  private async verifyPasswordOTP(
    { email, otp }: VerifyOTPDTO,
    returnId = false,
  ): Promise<IBasicResponse<{ userId?: string }>> {
    const user = await this.userRepository.findOne({ email });

    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    if (!user.emailConfirmed) {
      throw new BadRequestException(
        'Email is not confirmed. Please confirm your email before resetting password.',
      );
    }

    await this.otpService.verifyOTP(
      {
        userId: user.id,
        otp,
        subject: OTP_SUBJECT.RESET_PASSWORD,
      },
      false,
    );

    return {
      message: 'Password reset OTP verified successfully',
      userId: returnId ? user.id : undefined,
    };
  }

  async resetPassword({
    email,
    otp,
    password,
  }: ResetPasswordDTO): Promise<IBasicResponse> {
    const { userId } = await this.verifyPasswordOTP({ email, otp }, true);

    await this.userRepository.updateOne({ email }, { password });

    await this.userService.deleteUserResources(userId!);

    return { message: 'Password reset successfully' };
  }

  async refreshTokens(user: JwtPayload): Promise<IAuthRes> {
    const tokens = this.jwtService.refreshTokens(user);

    return { message: 'Tokens refreshed successfully', data: tokens };
  }

  async logout(user: JwtPayload, mode: LOGOUT_MODE): Promise<IBasicResponse> {
    if (mode === LOGOUT_MODE.ALL) {
      await this.userService.deleteUserResources(user.id);

      return { message: 'User logged out successfully' };
    }

    await this.jwtService.revokeToken(user);

    return { message: 'User logged out successfully' };
  }

  private async verifyGoogleIdToken(token: string): Promise<IGoogleTokenRes> {
    const ticket = await this.googleClient.verifyIdToken({
      idToken: token,
      audience: this.configService.getOrThrow('googleClient.webIds'),
    });

    const payload = ticket.getPayload();

    if (!payload) {
      throw new BadRequestException('Invalid credentials');
    }

    const { email, email_verified, name, picture } = payload;

    if (!email_verified) {
      throw new BadRequestException('Unverified email address');
    }

    return { email: email!, name, image: picture ?? null };
  }

  async handleGoogleAuth({
    credential,
  }: GoogleAuthDTO): Promise<IGoogleAuthRes> {
    const { email, name, image } = await this.verifyGoogleIdToken(credential);

    const user = await this.userRepository.findOne({ email });
    const role = USER_ROLE.USER;

    let sub: string,
      isNew = true;
    if (!user) {
      const newUser = await this.userRepository.create({
        email,
        name: name ?? '',
        image: image ?? undefined,
        provider: AUTH_PROVIDER.GOOGLE,
        emailConfirmed: true,
        role,
      });

      sub = newUser.id;
    } else if (user.provider !== AUTH_PROVIDER.GOOGLE) {
      throw new ConflictException(
        'An account already exists with this email, log in with your password instead',
      );
    } else {
      sub = user.id;
      isNew = false;
    }

    const tokens = this.jwtService.signTokens({ sub, role });

    return {
      message: `User ${isNew ? 'created' : 'logged in'} successfully`,
      data: tokens,
      isNew,
    };
  }
}
