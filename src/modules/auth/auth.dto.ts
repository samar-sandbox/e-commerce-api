import {
  IsString,
  MinLength,
  IsEmail,
  IsStrongPassword,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsEnum,
  ValidateIf,
  Matches,
} from 'class-validator';
import {
  AUTH_PROVIDER,
  USER_GENDER,
  USER_ROLE,
} from '../user/user.interface.js';
import { IsMatch } from '../../common/decorators/is-match.decorator.js';
import { Type } from 'class-transformer';

export class SignupDTO {
  @MinLength(3)
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsStrongPassword(
    { minLength: 6 },
    {
      message:
        'Password must be at least 6 characters long and contain at least one uppercase letter, one lowercase letter, one digit, and one special character',
    },
  )
  @ValidateIf(
    (data: SignupDTO) =>
      !data.provider || data.provider === AUTH_PROVIDER.LOCAL,
  )
  password?: string | undefined;

  @IsMatch('password')
  @ValidateIf((data: SignupDTO) => !!data.password)
  confirmPassword?: string;

  @Matches(/^01[0125][0-9]{8}$/, {
    message:
      'Phone number must be a valid Egyptian number starting with 010, 011, 012, or 015 and followed by 8 digits',
  })
  @ValidateIf(
    (data: SignupDTO) =>
      !data.provider || data.provider === AUTH_PROVIDER.LOCAL,
  )
  phone?: string | undefined;

  @Max(60)
  @Min(18)
  @IsInt()
  @IsOptional()
  age?: number | undefined;

  @IsEnum(USER_ROLE)
  @IsOptional()
  role?: USER_ROLE | undefined;

  @IsEnum(USER_GENDER)
  @IsOptional()
  gender?: USER_GENDER;

  @IsString()
  @IsOptional()
  image?: string | undefined;

  @IsEnum(AUTH_PROVIDER)
  @IsOptional()
  provider?: AUTH_PROVIDER | undefined;
}

export class LoginDTO {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class VerifyOTPDTO {
  @IsEmail()
  email: string;

  @Matches(/^\d{6}$/, { message: 'Invalid OTP' })
  @Type(() => String)
  otp: string;
}

export class SendOTPDTO {
  @IsEmail()
  email: string;
}

export class ResetPasswordDTO extends VerifyOTPDTO {
  @IsStrongPassword(
    { minLength: 6 },
    {
      message:
        'Password must be at least 6 characters long and contain at least one uppercase letter, one lowercase letter, one digit, and one special character',
    },
  )
  password: string;

  @IsMatch('password')
  confirmPassword: string;
}

export class GoogleAuthDTO {
  @IsString()
  credential: string;
}
