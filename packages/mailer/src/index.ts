import nodemailer from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export interface MailConfig {
  driver: 'log' | 'smtp';
  from: string;
  smtpUrl?: string;
  /** Development only: print the message body (never enable in production). */
  logBody: boolean;
}

type Logger = (fields: Record<string, unknown>, msg: string) => void;

/** Hides most of an address in logs, e.g. j***@example.com (docs/05, SEC-093). */
export function maskEmail(address: string): string {
  const [local = '', domain = ''] = address.split('@');
  return `${local.slice(0, 1)}***@${domain}`;
}

export function createMailer(cfg: MailConfig, log: Logger): Mailer {
  if (cfg.driver === 'smtp') {
    if (!cfg.smtpUrl) throw new Error('MAIL_DRIVER=smtp requires SMTP_URL');
    const transport = nodemailer.createTransport(cfg.smtpUrl);
    return {
      async send(message) {
        await transport.sendMail({ from: cfg.from, to: message.to, subject: message.subject, text: message.text });
      },
    };
  }

  // Log driver: nothing leaves the machine. Used for local development and tests.
  return {
    async send(message) {
      log(
        { to: maskEmail(message.to), subject: message.subject, ...(cfg.logBody ? { body: message.text } : {}) },
        'mail captured by log driver (not delivered)',
      );
    },
  };
}
