import { randomUUID } from 'node:crypto';
import { sql, type Kysely } from 'kysely';
import type { DatabaseSchema } from '../../infrastructure/database/schema.generated.js';
import { nextQuietHoursEnd } from '../delivery-infrastructure/public.js';
import type { NotificationEmailWorkerConfig } from './notification-email-worker.config.js';
import type { NotificationEmailOutcome, SmtpNotificationEmailProvider } from './smtp-notification-email.js';

type Job = {
    id: string;
    user_id: string;
    recipient: string;
    category: string;
    priority: string;
    template_id: 'notification' | 'admin-news';
    template_version: number;
    template_variables: Record<string, unknown>;
    is_test: boolean;
    attempt_count: number;
    lease_token: string;
    message_id: string;
    quiet_hours: unknown;
    timezone: string | null;
    urgent_opt_in: boolean | null;
};

export class NotificationEmailProcessor {
    constructor(
        private readonly db: Kysely<DatabaseSchema>,
        private readonly config: NotificationEmailWorkerConfig,
        private readonly provider: SmtpNotificationEmailProvider,
    ) {}
    async enqueueNotifications() {
        await this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute((tx) =>
                sql`
          insert into meal.notification_email_jobs(id,dedup_key,user_id,notification_id,recipient,category,priority,
            template_id,template_version,template_variables,message_id)
          select gen_random_uuid(),'notification:'||n.id,n.user_id,n.id,u.email_normalized,n.category,n.priority,
            'notification',1,jsonb_build_object('title',left(coalesce(n.payload_minimized->>'title','Новое уведомление'),160)),
            '<notification-'||n.id||'@meal.local>'
          from meal.notifications n join meal.users u on u.id=n.user_id
          join meal.notification_preferences p on p.user_id=n.user_id and p.category=n.category and p.channel='email' and p.enabled
          where n.available_at<=now() and u.status='active' and u.archived_at is null and u.email_verified_at is not null
            and (n.priority<>'marketing' or coalesce((select e.action from meal.legal_consent_events e where e.user_id=u.id and e.kind='marketing' order by e.revision desc limit 1),'revoked')='accepted')
          on conflict(dedup_key) do nothing`.execute(tx),
            );
    }
    async claim(): Promise<Job[]> {
        return this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute(async (tx) => {
                const result = await sql<Job>`with due as (
              select j.id,p.quiet_hours,p.timezone,p.urgent_opt_in from meal.notification_email_jobs j
              left join meal.notification_preferences p on p.user_id=j.user_id and p.category=j.category and p.channel='email'
              where j.state in ('queued','deferred') and j.next_attempt_at<=now() and j.attempt_count<8
              order by j.next_attempt_at,j.id limit ${this.config.NOTIFICATION_EMAIL_WORKER_BATCH_SIZE} for update of j skip locked
            ) update meal.notification_email_jobs j set state='processing',attempt_count=attempt_count+1,
              lease_owner=${this.config.NOTIFICATION_EMAIL_WORKER_OWNER_ID},lease_token=gen_random_uuid(),
              lease_until=now()+${this.config.NOTIFICATION_EMAIL_WORKER_LEASE_SECONDS}*interval '1 second',updated_at=now(),version=version+1
              from due where j.id=due.id returning j.*,due.quiet_hours,due.timezone,due.urgent_opt_in`.execute(tx);
                return result.rows;
            });
    }
    private async allowed(job: Job) {
        const result = await sql<{ allowed: boolean }>`select (
          u.status='active' and u.archived_at is null and u.email_verified_at is not null and u.email_normalized=j.recipient
          and coalesce(p.enabled,false)
          and (j.priority<>'marketing' or coalesce((select e.action from meal.legal_consent_events e where e.user_id=u.id and e.kind='marketing' order by e.revision desc limit 1),'revoked')='accepted')
          and (j.announcement_id is null or j.is_test or a.status='published')) allowed
          from meal.notification_email_jobs j join meal.users u on u.id=j.user_id
          left join meal.notification_preferences p on p.user_id=j.user_id and p.category=j.category and p.channel='email'
          left join meal.announcements a on a.id=j.announcement_id
          where j.id=${job.id}::uuid and j.state='processing' and j.lease_token=${job.lease_token}::uuid`.execute(
            this.db,
        );
        return !!result.rows[0]?.allowed;
    }
    private async finish(
        job: Job,
        outcome: NotificationEmailOutcome | { state: 'skipped'; errorCode: string },
        started: Date,
    ) {
        await this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute(async (tx) => {
                const retry = outcome.state === 'deferred' && job.attempt_count < 8;
                const state = retry ? 'deferred' : outcome.state === 'deferred' ? 'failed' : outcome.state;
                const backoff = Math.min(3600, 30 * 2 ** Math.max(0, job.attempt_count - 1));
                const reference = outcome.state === 'accepted' ? outcome.providerReference : null;
                const error = outcome.state === 'accepted' ? null : outcome.errorCode;
                await sql`insert into meal.notification_email_attempts(id,job_id,attempt,outcome,error_code,provider_reference,started_at,finished_at)
              values(${randomUUID()}::uuid,${job.id}::uuid,${job.attempt_count},${state},${error},${reference},${started},now()) on conflict(job_id,attempt) do nothing`.execute(
                    tx,
                );
                await sql`update meal.notification_email_jobs set state=${state},next_attempt_at=case when ${retry} then now()+${backoff}*interval '1 second' else next_attempt_at end,
              lease_owner=null,lease_token=null,lease_until=null,provider_reference=${reference},last_error_code=${error},
              accepted_at=case when ${state}='accepted' then now() else accepted_at end,
              completed_at=case when ${state}<>'deferred' then now() else null end,updated_at=now(),version=version+1
              where id=${job.id}::uuid and state='processing' and lease_token=${job.lease_token}::uuid`.execute(tx);
            });
    }
    async process(job: Job) {
        const quietEnd = nextQuietHoursEnd(
            new Date(),
            job.timezone ?? 'Europe/Moscow',
            job.quiet_hours,
            '22:00',
            '08:00',
        );
        if (quietEnd && !(job.priority === 'critical' && job.urgent_opt_in)) {
            await this.db
                .transaction()
                .setIsolationLevel('serializable')
                .execute((tx) =>
                    sql`update meal.notification_email_jobs set state='deferred',attempt_count=greatest(0,attempt_count-1),next_attempt_at=${quietEnd},lease_owner=null,lease_token=null,lease_until=null,updated_at=now(),version=version+1 where id=${job.id}::uuid and lease_token=${job.lease_token}::uuid`.execute(
                        tx,
                    ),
                );
            return;
        }
        if (!(await this.allowed(job))) {
            await this.finish(job, { state: 'skipped', errorCode: 'SEND_TIME_POLICY_REVOKED' }, new Date());
            return;
        }
        let outcome: NotificationEmailOutcome;
        try {
            outcome = await this.provider.send({
                recipient: job.recipient,
                template: job.template_id,
                version: job.template_version,
                variables: job.template_variables,
                messageId: job.message_id,
            });
        } catch {
            outcome = { state: 'unknown', errorCode: 'WORKER_UNKNOWN' };
        }
        await this.finish(job, outcome, new Date());
    }
    async heartbeat(state: 'ok' | 'degraded', processed: number) {
        await this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute((tx) =>
                sql`insert into meal.mail_worker_heartbeats(worker_kind,owner_id,state,observed_at,last_cycle_at,processed_count,failed_count,last_accepted_at)
          values('notification_email',${this.config.NOTIFICATION_EMAIL_WORKER_OWNER_ID},${state},now(),now(),${processed},${state === 'degraded' ? 1 : 0},
            (select max(accepted_at) from meal.notification_email_jobs))
          on conflict(worker_kind) do update set owner_id=excluded.owner_id,state=excluded.state,observed_at=excluded.observed_at,last_cycle_at=excluded.last_cycle_at,
            processed_count=meal.mail_worker_heartbeats.processed_count+excluded.processed_count,failed_count=meal.mail_worker_heartbeats.failed_count+excluded.failed_count,
            last_accepted_at=excluded.last_accepted_at,version=meal.mail_worker_heartbeats.version+1`.execute(tx),
            );
    }
    async pruneRetention() {
        await this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute(async (tx) => {
                await sql`delete from meal.notification_email_webhook_events where id in (select id from meal.notification_email_webhook_events where received_at<now()-interval '180 days' order by received_at limit 100)`.execute(
                    tx,
                );
                await sql`delete from meal.notification_email_attempts where id in (select a.id from meal.notification_email_attempts a join meal.notification_email_jobs j on j.id=a.job_id where j.completed_at<now()-interval '90 days' order by a.finished_at limit 100)`.execute(
                    tx,
                );
                await sql`delete from meal.notification_email_jobs where id in (select j.id from meal.notification_email_jobs j where j.completed_at<now()-interval '90 days' and not exists(select 1 from meal.notification_email_attempts a where a.job_id=j.id) and not exists(select 1 from meal.notification_email_webhook_events e where e.job_id=j.id) order by j.completed_at limit 100)`.execute(
                    tx,
                );
            });
    }
    async runOnce() {
        await this.db
            .transaction()
            .setIsolationLevel('serializable')
            .execute(async (tx) => {
                await sql`insert into meal.notification_email_attempts(id,job_id,attempt,outcome,error_code,started_at,finished_at)
              select gen_random_uuid(),id,attempt_count,'unknown','LEASE_EXPIRED',now(),now() from meal.notification_email_jobs where state='processing' and lease_until<=now() on conflict(job_id,attempt) do nothing`.execute(
                    tx,
                );
                await sql`update meal.notification_email_jobs set state='unknown',lease_owner=null,lease_token=null,lease_until=null,last_error_code='LEASE_EXPIRED',completed_at=now(),updated_at=now(),version=version+1 where state='processing' and lease_until<=now()`.execute(
                    tx,
                );
            });
        await this.enqueueNotifications();
        const jobs = await this.claim();
        await Promise.all(jobs.map((job) => this.process(job)));
        await this.pruneRetention();
        await this.heartbeat('ok', jobs.length);
        return jobs.length;
    }
}
