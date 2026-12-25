import { OTP_SUBJECT } from '../interfaces/otp.interface.js';

export const MAIL_TITLE: Record<string, string> = {
  [OTP_SUBJECT.CONFIRMATION]: 'Confirm your email',
  [OTP_SUBJECT.RESET_PASSWORD]: 'Reset your password',
  [OTP_SUBJECT.VERIFICATION]: 'Enable two-step verification',
  [OTP_SUBJECT.LOGIN_VERIFICATION]: 'Your sign-in verification code',
};
