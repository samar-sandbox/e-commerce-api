export enum OTP_SUBJECT {
  CONFIRMATION = 'confirmation',
  RESET_PASSWORD = 'password',
  VERIFICATION = 'verification',
  LOGIN_VERIFICATION = 'login-verification',
}

export interface ICheckOTP {
  userId: string;
  subject: OTP_SUBJECT;
  maxTrials?: number;
}

export interface IVerifyOTP extends ICheckOTP {
  otp: string;
  bannedFor?: number;
}

export interface IOTPKeys {
  otpKey: string;
  trialsKey: string;
}

export interface ICheckOTPRes extends IOTPKeys {
  otp: string | null;
}

export interface ISendOTP {
  subject: OTP_SUBJECT;
  expiresIn?: number;
  user: { id: string; name: string; email: string };
}

export interface IResendOTP extends ISendOTP {
  maxTrials?: number;
}
