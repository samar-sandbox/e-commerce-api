import {
  Body,
  Controller,
  ParseEnumPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import {
  GoogleAuthDTO,
  LoginDTO,
  ResetPasswordDTO,
  SendOTPDTO,
  SignupDTO,
  VerifyOTPDTO,
} from './auth.dto.js';
import { OTP_SUBJECT } from '../../common/interfaces/otp.interface.js';
import { LOGOUT_MODE } from './auth.interface.js';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { CurrentUser } from '../../common/decorators/user.decorator.js';
import type { JwtPayload } from 'jsonwebtoken';
import { TOKEN_TYPE } from '../../common/interfaces/auth.interface.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  signup(@Body() data: SignupDTO) {
    return this.authService.signup(data);
  }

  @Post('login')
  login(@Body() data: LoginDTO) {
    return this.authService.login(data);
  }

  @Post('/google')
  async googleAuth(
    @Body() data: GoogleAuthDTO,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { isNew, ...result } = await this.authService.handleGoogleAuth(data);

    res.status(isNew ? 201 : 200);

    return result;
  }

  // Verify OTP for email confirmation or two-step verification
  @Post('/verify-otp')
  verifyOTP(
    @Body() data: VerifyOTPDTO,
    @Query('subject', new ParseEnumPipe(OTP_SUBJECT)) subject: OTP_SUBJECT,
  ) {
    return this.authService.verifyOTP(data, subject);
  }

  // Send OTP for email confirmation or two-step verification
  @Post('/send-otp')
  sendOTP(
    @Body() data: SendOTPDTO,
    @Query('subject', new ParseEnumPipe(OTP_SUBJECT)) subject: OTP_SUBJECT,
  ) {
    return this.authService.sendOTP(data, subject);
  }

  @Post('/reset-password')
  resetPassword(@Body() data: ResetPasswordDTO) {
    return this.authService.resetPassword(data);
  }

  @Auth(TOKEN_TYPE.REFRESH)
  @Post('/refresh-token')
  refreshToken(@CurrentUser() user: JwtPayload) {
    return this.authService.refreshTokens(user);
  }

  @Auth()
  @Post('/logout')
  logout(
    @CurrentUser() user: JwtPayload,
    @Query('mode', new ParseEnumPipe(LOGOUT_MODE)) mode: LOGOUT_MODE,
  ) {
    return this.authService.logout(user, mode);
  }
}
