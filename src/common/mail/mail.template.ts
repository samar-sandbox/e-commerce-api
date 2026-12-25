import type {
  IMailBody,
  IMailLayout,
  ITemplateData,
} from './mail.interface.js';

const COLORS = {
  background: '#F6F9FD',
  card: '#FFFFFF',
  foreground: '#141A29',
  muted: '#5B6375',
  border: '#DFE3EB',
  primary: '#555DE3',
  primaryForeground: '#FBFCFF',
  accent: '#E5EAFF',
  accentForeground: '#2B3077',
};

const FONT_STACK =
  "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function mailLayout({ title, header, bodyHtml }: IMailLayout) {
  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light" />
          <title>${title}</title>
      </head>

      <body style="margin:0; padding:0; background:${COLORS.background}; font-family:${FONT_STACK};">
          <div style="display:none; max-height:0; overflow:hidden; opacity:0;">${header}</div>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.background}; padding:40px 16px;">
              <tr>
                  <td align="center">
                      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px; width:100%; background:${COLORS.card}; border:1px solid ${COLORS.border}; border-radius:16px; overflow:hidden;">
                          <tr>
                            <td style="padding:32px 32px 0 32px;">
                              <table role="presentation" cellpadding="0" cellspacing="0">
                                <tr>
                                  <td align="center" width="32" height="32" style="width:32px; height:32px; background:${COLORS.primary}; border-radius:8px; color:${COLORS.primaryForeground}; font-family:${FONT_STACK}; font-size:16px; font-weight:700; line-height:32px;">
                                    E
                                  </td>
                                  <td style="padding-left:10px; font-family:${FONT_STACK}; font-size:18px; font-weight:600; letter-spacing:-0.2px; color:${COLORS.foreground};">
                                    E-Commerce
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <tr>
                            <td style="padding:24px 32px 36px 32px; color:${COLORS.foreground}; font-family:${FONT_STACK}; font-size:15px; line-height:1.6;">
                              ${bodyHtml}
                            </td>
                          </tr>

                          <tr>
                            <td style="padding:20px 32px; border-top:1px solid ${COLORS.border}; background:${COLORS.background}; color:${COLORS.muted}; font-family:${FONT_STACK}; font-size:12px; text-align:center;">
                              Sent by E-Commerce. Never share your verification codes with anyone.
                            </td>
                          </tr>
                      </table>
                  </td>
              </tr>
          </table>
      </body>
    </html>
  `;
}

function otpBlock(otp: string) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:24px 0;">
      <tr>
        <td align="center" style="background:${COLORS.accent}; border-radius:12px; padding:18px 0;">
          <span style="font-family:'SFMono-Regular', Consolas, 'Courier New', monospace; font-size:30px; letter-spacing:8px; color:${COLORS.primary}; font-weight:bold;">
            ${otp}
          </span>
        </td>
      </tr>
    </table>
  `;
}

function mailBody({ title, name, intro, otp, expiresIn, note }: IMailBody) {
  return `
    <p style="margin:0 0 16px 0; font-size:22px; font-weight:600; letter-spacing:-0.3px; color:${COLORS.foreground};">
      ${title}
    </p>

    <p style="margin:0 0 4px 0; color:${COLORS.muted};">Hi ${name},</p>
    <p style="margin:0;">${intro}</p>

    ${otpBlock(otp)}

    <p style="margin:0; color:${COLORS.muted}; font-size:13px;">
      This code expires in ${expiresIn / 60} minutes. ${note}
    </p>
  `;
}

export function confirmationTemplate(data: ITemplateData) {
  return mailLayout({
    title: data.title,
    header: `Your confirmation code is ${data.otp}`,
    bodyHtml: mailBody({
      ...data,
      intro:
        'Use the code below to confirm your email address and finish setting up your account.',
      note: "Didn't create an E-Commerce account? You can ignore this email.",
    }),
  });
}

export function resetPasswordTemplate(data: ITemplateData) {
  return mailLayout({
    title: data.title,
    header: `Your password reset code is ${data.otp}`,
    bodyHtml: mailBody({
      ...data,
      intro:
        'Someone requested a password reset for your account. Use this code to continue.',
      note: "If you didn't request this, your password is still safe &mdash; no action needed.",
    }),
  });
}

export function twoStepVerificationTemplate(data: ITemplateData) {
  return mailLayout({
    title: data.title,
    header: `Your verification code is ${data.otp}`,
    bodyHtml: mailBody({
      ...data,
      intro: 'Enter this code to enable 2-step verification.',
      note: "If this wasn't you, change your password immediately.",
    }),
  });
}

export function loginVerificationTemplate(data: ITemplateData) {
  return mailLayout({
    title: data.title,
    header: `Your sign-in verification code is ${data.otp}`,
    bodyHtml: mailBody({
      ...data,
      intro: 'Enter this code to finish signing in to your E-Commerce account.',
      note: "If this wasn't you, change your password immediately.",
    }),
  });
}
