import nodemailer, { type Transporter } from 'nodemailer';
import type { NotificationEmailWorkerConfig } from './notification-email-worker.config.js';

export type NotificationEmailTemplate = 'notification' | 'admin-news';
export type NotificationEmailOutcome =
    { state: 'accepted'; providerReference: string } | { state: 'deferred' | 'failed' | 'unknown'; errorCode: string };
const escape = (value: string) =>
    value.replace(
        /[&<>"']/g,
        (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
    );
export function renderNotificationEmail(
    origin: string,
    template: NotificationEmailTemplate,
    version: number,
    variables: Record<string, unknown>,
) {
    if (version !== 1) throw new Error('UNSUPPORTED_TEMPLATE_VERSION');
    const title = (typeof variables.title === 'string' ? variables.title : 'Новое уведомление').slice(0, 160);
    const newsId = typeof variables.newsId === 'string' ? variables.newsId : '';
    const href = template === 'admin-news' ? `/news/${encodeURIComponent(newsId)}` : '/notifications';
    const link = new URL(href, origin).toString();
    return {
        subject: title,
        text: `${title}\n\nОткрыть: ${link}`,
        html: `<p>${escape(title)}</p><p><a href="${escape(link)}">Открыть</a></p>`,
    };
}
export class SmtpNotificationEmailProvider {
    private readonly transport: Transporter;
    constructor(
        private readonly config: NotificationEmailWorkerConfig,
        transport?: Transporter,
    ) {
        this.transport =
            transport ??
            nodemailer.createTransport({
                host: config.SMTP_HOST,
                port: config.SMTP_PORT,
                secure: config.SMTP_SECURE,
                requireTLS: true,
                auth: { user: config.SMTP_USERNAME, pass: config.smtpPassword },
                connectionTimeout: config.SMTP_CONNECTION_TIMEOUT_MS,
                socketTimeout: config.SMTP_SOCKET_TIMEOUT_MS,
                tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
            });
    }
    async send(input: {
        recipient: string;
        template: NotificationEmailTemplate;
        version: number;
        variables: Record<string, unknown>;
        messageId: string;
    }): Promise<NotificationEmailOutcome> {
        try {
            const result = await this.transport.sendMail({
                from: this.config.SMTP_FROM,
                ...(this.config.SMTP_REPLY_TO ? { replyTo: this.config.SMTP_REPLY_TO } : {}),
                to: input.recipient,
                messageId: input.messageId,
                ...renderNotificationEmail(this.config.FRONTEND_ORIGIN, input.template, input.version, input.variables),
            });
            if (!Array.isArray(result.accepted) || result.accepted.length < 1)
                return { state: 'failed', errorCode: 'SMTP_NOT_ACCEPTED' };
            return { state: 'accepted', providerReference: String(result.messageId || input.messageId).slice(0, 500) };
        } catch (error) {
            const item =
                error && typeof error === 'object' ? (error as { code?: unknown; responseCode?: unknown }) : {};
            const response = typeof item.responseCode === 'number' ? item.responseCode : 0;
            const code =
                typeof item.code === 'string' && /^[A-Z0-9_]{1,32}$/.test(item.code) ? item.code : 'SMTP_UNKNOWN';
            if (response >= 500) return { state: 'failed', errorCode: `SMTP_${response}` };
            if (response >= 400 || ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED'].includes(code))
                return { state: 'deferred', errorCode: response ? `SMTP_${response}` : code };
            return { state: 'unknown', errorCode: code };
        }
    }
}
