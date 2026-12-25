import { createTransport, type Mail } from 'nodemailer';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import { type ISendMail, type ITemplate } from './mail.interface.js';
import {
  confirmationTemplate,
  loginVerificationTemplate,
  resetPasswordTemplate,
  twoStepVerificationTemplate,
} from './mail.template.js';
import { OTP_SUBJECT } from '../interfaces/otp.interface.js';
import { MAIL_TITLE } from './mail.const.js';

@Injectable()
export class MailService {
  private readonly transporter: Mail;
  private readonly mailUser: string;

  constructor(configService: AppConfigService) {
    this.mailUser = configService.getOrThrow('googleMail.user');

    this.transporter = createTransport({
      service: 'gmail',
      auth: {
        user: this.mailUser,
        pass: configService.getOrThrow('googleMail.password'),
      },
    });

    console.log('Mail server is ready to take our messages');
  }

  private getTemplate({ subject, name, otp, expiresIn }: ITemplate) {
    const title = MAIL_TITLE[subject];
    const templateData = { title, name, otp, expiresIn };

    switch (subject) {
      case OTP_SUBJECT.CONFIRMATION:
        return {
          subject: title,
          html: confirmationTemplate(templateData),
        };
      case OTP_SUBJECT.RESET_PASSWORD:
        return {
          subject: title,
          html: resetPasswordTemplate(templateData),
        };
      case OTP_SUBJECT.VERIFICATION:
        return {
          subject: title,
          html: twoStepVerificationTemplate(templateData),
        };
      case OTP_SUBJECT.LOGIN_VERIFICATION:
        return {
          subject: title,
          html: loginVerificationTemplate(templateData),
        };
      default:
        throw new Error(`Unsupported email subject: ${subject}`);
    }
  }

  async sendMail({ email, ...template }: ISendMail) {
    try {
      const info = await this.transporter.sendMail({
        from: `"E-Commerce" <${this.mailUser}>`,
        to: email,
        ...this.getTemplate(template),
      });

      console.log('Message sent ', info.messageId);
    } catch (err) {
      console.error('Error while sending mail:', err);
    }
  }
}
