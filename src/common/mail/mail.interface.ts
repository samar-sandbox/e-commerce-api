export interface IMailLayout {
  title: string;
  header: string;
  bodyHtml: string;
}

export interface ITemplate {
  subject: string;
  expiresIn: number;
  name: string;
  otp: string;
}

export interface ISendMail extends ITemplate {
  email: string;
}

export interface ITemplateData extends Omit<ITemplate, 'subject'> {
  title: string;
}

export interface IMailBody extends ITemplateData {
  intro: string;
  note: string;
}
