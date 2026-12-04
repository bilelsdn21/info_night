import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnv } from '../../config/env.js';
import type { MailContent } from './mail.templates.js';

/** Transport d'envoi (Nodemailer en exécution, enregistreur en test). */
export interface MailTransport {
  sendMail(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

export const MAIL_TRANSPORT = Symbol('MAIL_TRANSPORT');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: MailTransport,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  /** Envoie un message ; renvoie false sans lever d'erreur si l'envoi échoue (journalisé). */
  async send(to: string, content: MailContent): Promise<boolean> {
    try {
      await this.transport.sendMail({
        from: this.config.get('MAIL_FROM', { infer: true }),
        to,
        subject: content.subject,
        text: content.text,
      });
      return true;
    } catch (error) {
      this.logger.error(`Échec d'envoi d'un e-mail : ${String(error)}`);
      return false;
    }
  }
}
