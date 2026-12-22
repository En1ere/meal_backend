# Notification email

`NOTIFICATION_EMAIL_ENABLED=false` is the fail-closed default. Notification email uses its own `notification_email_jobs` queue, attempts, provider events, runtime login and worker; it never reads or retries `account_mail_deliveries`.

Activation requires an SMTP account, verified sender/domain and DNS policy, root-owned SMTP password and notification-worker database password, then `deploy/provision-notification-email-runtime.sh` and the `deploy/compose.notification-email.yml` overlay. The worker rechecks active account, verified current address, email preference, quiet hours, marketing consent and announcement state immediately before SMTP. Ambiguous SMTP outcomes become terminal `unknown` and are never automatically resent. Templates are code-owned, versioned and bounded (`notification@1`, `admin-news@1`); database content cannot inject HTML.

The provider-neutral webhook endpoint is intentionally unavailable while `EMAIL_DELIVERY_PROVIDER.status().configured` is false. A future provider adapter must verify the exact raw body and signature before returning a normalized event; enabling the route without raw-body preservation fails closed. No provider-specific signature or secret is implemented here.

Retention is bounded: terminal attempts/jobs are removed after 90 days and verified webhook events after 180 days in batches of 100. Operational readiness comes from the secret-free durable `mail_worker_heartbeats` projection and sanitized queue counts; SMTP credentials, recipients and template variables are never exposed by runtime settings.

Account-mail `unknown` can only be changed through the critical-admin reconciliation command with an explicit readback decision, reason and idempotency key. It writes immutable reconciliation and audit evidence and never queues or resends a message.
