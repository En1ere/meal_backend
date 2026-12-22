CREATE TABLE meal.mail_worker_heartbeats (
  worker_kind varchar(40) PRIMARY KEY CHECK (worker_kind IN ('account_mail','notification_email')),
  owner_id varchar(64) NOT NULL,
  state varchar(16) NOT NULL CHECK (state IN ('ok','degraded')),
  observed_at timestamptz NOT NULL,
  last_cycle_at timestamptz NOT NULL,
  last_accepted_at timestamptz,
  processed_count bigint NOT NULL DEFAULT 0 CHECK (processed_count >= 0),
  failed_count bigint NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
  version bigint NOT NULL DEFAULT 1 CHECK (version > 0)
);

CREATE TABLE meal.account_mail_reconciliations (
  id uuid PRIMARY KEY,
  delivery_id uuid NOT NULL REFERENCES meal.account_mail_deliveries(id) ON DELETE RESTRICT,
  decision varchar(32) NOT NULL CHECK (decision IN ('confirmed_accepted','confirmed_failed')),
  reason varchar(500) NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 500),
  idempotency_key uuid NOT NULL UNIQUE,
  request_hash char(64) NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  before_status varchar(24) NOT NULL CHECK (before_status = 'unknown'),
  after_status varchar(24) NOT NULL CHECK (after_status IN ('accepted','failed')),
  actor_id uuid NOT NULL REFERENCES meal.users(id) ON DELETE RESTRICT,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_account_mail_reconciliation_delivery ON meal.account_mail_reconciliations(delivery_id);

CREATE TABLE meal.notification_email_jobs (
  id uuid PRIMARY KEY,
  dedup_key varchar(500) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES meal.users(id) ON DELETE RESTRICT,
  notification_id uuid REFERENCES meal.notifications(id) ON DELETE RESTRICT,
  announcement_id uuid REFERENCES meal.announcements(id) ON DELETE RESTRICT,
  recipient varchar(320) NOT NULL CHECK (recipient = lower(recipient) AND recipient LIKE '%@%'),
  category varchar(50) NOT NULL,
  priority varchar(20) NOT NULL CHECK (priority IN ('critical','important','informational','marketing')),
  template_id varchar(80) NOT NULL CHECK (template_id IN ('notification','admin-news')),
  template_version integer NOT NULL CHECK (template_version = 1),
  template_variables jsonb NOT NULL CHECK (jsonb_typeof(template_variables) = 'object' AND pg_column_size(template_variables) <= 8192),
  is_test boolean NOT NULL DEFAULT false,
  state varchar(24) NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','processing','deferred','accepted','unknown','failed','skipped','delivered','bounced','complained')),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 8),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  lease_owner varchar(64),
  lease_token uuid,
  lease_until timestamptz,
  message_id varchar(500) NOT NULL UNIQUE,
  provider_reference varchar(500),
  last_error_code varchar(80),
  accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
  CHECK (notification_id IS NOT NULL OR announcement_id IS NOT NULL),
  CHECK ((state = 'processing') = (lease_token IS NOT NULL AND lease_until IS NOT NULL AND lease_owner IS NOT NULL))
);
CREATE INDEX ix_notification_email_jobs_due ON meal.notification_email_jobs(next_attempt_at,id)
  WHERE state IN ('queued','deferred');
CREATE INDEX ix_notification_email_jobs_lease ON meal.notification_email_jobs(lease_until,id)
  WHERE state='processing';

CREATE TABLE meal.notification_email_attempts (
  id uuid PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES meal.notification_email_jobs(id) ON DELETE RESTRICT,
  attempt integer NOT NULL CHECK (attempt BETWEEN 1 AND 8),
  outcome varchar(24) NOT NULL CHECK (outcome IN ('accepted','deferred','unknown','failed','skipped')),
  error_code varchar(80),
  provider_reference varchar(500),
  started_at timestamptz NOT NULL,
  finished_at timestamptz NOT NULL,
  UNIQUE(job_id,attempt)
);

CREATE TABLE meal.notification_email_webhook_events (
  id uuid PRIMARY KEY,
  provider varchar(80) NOT NULL,
  provider_event_id varchar(500) NOT NULL,
  job_id uuid NOT NULL REFERENCES meal.notification_email_jobs(id) ON DELETE RESTRICT,
  event_type varchar(24) NOT NULL CHECK (event_type IN ('delivered','bounced','complained','failed')),
  reason_code varchar(80),
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider,provider_event_id)
);

CREATE TRIGGER require_serializable BEFORE INSERT OR UPDATE OR DELETE ON meal.account_mail_reconciliations
  FOR EACH STATEMENT EXECUTE FUNCTION meal.require_serializable();
CREATE TRIGGER require_serializable BEFORE INSERT OR UPDATE OR DELETE ON meal.notification_email_jobs
  FOR EACH STATEMENT EXECUTE FUNCTION meal.require_serializable();
CREATE TRIGGER require_serializable BEFORE INSERT OR UPDATE OR DELETE ON meal.notification_email_attempts
  FOR EACH STATEMENT EXECUTE FUNCTION meal.require_serializable();
CREATE TRIGGER require_serializable BEFORE INSERT OR UPDATE OR DELETE ON meal.notification_email_webhook_events
  FOR EACH STATEMENT EXECUTE FUNCTION meal.require_serializable();

COMMENT ON TABLE meal.mail_worker_heartbeats IS 'Durable, secret-free liveness evidence for isolated mail workers.';
COMMENT ON TABLE meal.account_mail_reconciliations IS 'Audited one-way operator readback for terminal unknown account mail; reconciliation never resends.';
COMMENT ON TABLE meal.notification_email_jobs IS 'Generic notification email queue, deliberately separate from account security mail.';
COMMENT ON TABLE meal.notification_email_webhook_events IS 'Verified provider events; ingestion stays disabled until a provider signature adapter is configured.';
