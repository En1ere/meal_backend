// Generated from database/type-source-v1.json plus migrations 002/004/005/006/007/008/009/010/012/013/014/016/017/018/019/020/021/022/024/025/026/029/030/031/032/033/034/037/041/043/044/045 overlays.
import type { ColumnType, Generated } from 'kysely';
type Timestamp = ColumnType<Date, Date | string, Date | string>;
type Int64 = ColumnType<string, string | number | bigint, string | number | bigint>;
type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
type OptionalInsert<T> =
    T extends ColumnType<infer S, infer I, infer U> ? ColumnType<S, I | undefined, U> : Generated<T>;
export interface DatabaseSchema {
    recipe_tags: {
        id: string;
        code: string;
        label: string;
        description: string | null;
        icon_metadata: JsonValue;
        sort_order: OptionalInsert<number>;
        enabled: OptionalInsert<boolean>;
        published_release_id: string;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_operation_attempts: {
        id: string;
        operation_id: string;
        attempt_no: number;
        state: 'prepared' | 'submitted' | 'polling' | 'succeeded' | 'failed' | 'unknown' | 'reconciled';
        client_request_id: string;
        lease_token: string;
        provider_request_id: string | null;
        requested_model: string;
        actual_model: string | null;
        service_tier: string | null;
        input_tokens: number | null;
        output_tokens: number | null;
        reasoning_tokens: number | null;
        estimated_cost: string | null;
        actual_cost: string | null;
        error_category: string | null;
        error_code: string | null;
        started_at: Timestamp;
        submitted_at: Timestamp | null;
        finished_at: Timestamp | null;
        latency_ms: number | null;
        created_at: OptionalInsert<Timestamp>;
    };
    web_push_policies: {
        id: OptionalInsert<number>;
        quiet_start: OptionalInsert<string>;
        quiet_end: OptionalInsert<string>;
        critical_ttl: OptionalInsert<number>;
        important_ttl: OptionalInsert<number>;
        informational_ttl: OptionalInsert<number>;
        marketing_ttl: OptionalInsert<number>;
        updated_at: OptionalInsert<Timestamp>;
        updated_by: string | null;
        version: OptionalInsert<Int64>;
    };
    runtime_setting_previews: {
        id: string;
        actor_id: string;
        actor_session_id: string;
        setting_key: string;
        expected_version: Int64;
        payload: JsonValue;
        payload_hash: string;
        expires_at: Timestamp;
        consumed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
    };
    web_push_jobs: {
        id: string;
        notification_id: string;
        subscription_id: string;
        state: OptionalInsert<'queued' | 'processing' | 'deferred' | 'accepted' | 'unknown' | 'gone' | 'failed'>;
        attempt_count: OptionalInsert<number>;
        next_attempt_at: OptionalInsert<Timestamp>;
        lease_token: string | null;
        lease_until: Timestamp | null;
        topic: string;
        ttl_seconds: number;
        urgency: 'very-low' | 'low' | 'normal' | 'high';
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    web_push_attempts: {
        id: string;
        job_id: string;
        attempt: number;
        outcome: 'accepted' | 'deferred' | 'unknown' | 'gone' | 'failed';
        http_status: number | null;
        error_code: string | null;
        retry_at: Timestamp | null;
        occurred_at: OptionalInsert<Timestamp>;
    };
    media_upload_reservations: {
        asset_id: string;
        uploader_id: string;
        purpose:
            | 'diary_photo'
            | 'support_attachment'
            | 'allergen_icon'
            | 'governed_icon'
            | 'receipt_source'
            | 'inventory_source'
            | 'export_file'
            | 'billing_document'
            | 'community_media'
            | 'profile_avatar';
        file_name: string;
        declared_mime: string;
        declared_size: Int64;
        retention_class: string;
        object_key: string;
        state: 'reserved' | 'uploading' | 'quarantined' | 'expired' | 'failed' | 'deleted';
        request_hash: string;
        idempotency_key: string;
        access_key_id: string;
        token_nonce: string;
        expires_at: Timestamp;
        completed_at: Timestamp | null;
        failure_code: string | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
        target_binding_version: OptionalInsert<number>;
        intake_id: string | null;
        diary_entry_id: string | null;
        support_message_id: string | null;
        avatar_user_id: string | null;
        target_slot: string | null;
        target_position: number | null;
        staff_context: OptionalInsert<boolean>;
        governed_resource_type: 'allergen' | 'category' | 'tag' | 'achievement' | null;
        governed_resource_key: string | null;
    };
    media_asset_bindings: {
        asset_id: string;
        purpose:
            | 'diary_photo'
            | 'support_attachment'
            | 'allergen_icon'
            | 'governed_icon'
            | 'receipt_source'
            | 'inventory_source'
            | 'export_file'
            | 'billing_document'
            | 'community_media'
            | 'profile_avatar';
        storage_provider: 's3-compatible';
        key_reference: string;
        key_version: number;
        algorithm: 'aes-256-gcm';
        nonce: string;
        authentication_tag: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_intakes: {
        id: string;
        kind: 'inventory_scan' | 'receipt_photo';
        state: OptionalInsert<
            'awaiting_upload' | 'processing' | 'review_required' | 'completed' | 'failed' | 'cancelled'
        >;
        user_id: string;
        scope_id: string | null;
        idempotency_key: string;
        request_hash: string;
        failure_code: string | null;
        completed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_intake_sources: {
        id: string;
        intake_id: string;
        asset_id: string;
        slot: string;
        position: number;
        created_at: OptionalInsert<Timestamp>;
    };
    media_processing_jobs: {
        id: string;
        kind: 'malware_scan' | 'image_cdr' | 'ocr';
        status: 'queued' | 'processing' | 'succeeded' | 'failed' | 'manual_review' | 'cancelled';
        asset_id: string;
        intake_id: string | null;
        policy_version: string;
        source_checksum: string;
        attempt_count: OptionalInsert<number>;
        available_at: OptionalInsert<Timestamp>;
        lease_owner: string | null;
        lease_token: string | null;
        lease_until: Timestamp | null;
        result_code: string | null;
        result_evidence: JsonValue | null;
        completed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_worker_heartbeats: {
        worker_kind: 'image_cdr' | 'malware_scanner';
        owner_id: string;
        state: 'ok' | 'degraded';
        observed_at: Timestamp;
        version: OptionalInsert<Int64>;
    };
    media_variant_bindings: {
        variant_id: string;
        processing_job_id: string;
        source_checksum: string;
        variant_checksum: string;
        key_reference: string;
        key_version: number;
        algorithm: 'aes-256-gcm';
        nonce: string;
        authentication_tag: string;
        transformation_policy: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_variant_evidence: {
        id: string;
        variant_id: string;
        processing_job_id: string;
        kind: 'decode' | 'metadata_strip' | 'sanitize' | 'encode';
        outcome: 'passed' | 'failed' | 'manual_review';
        policy_version: string;
        evidence: JsonValue;
        recorded_at: OptionalInsert<Timestamp>;
    };
    recognition_review_snapshots: {
        id: string;
        job_id: string;
        revision: number;
        decision: 'confirmed' | 'rejected' | 'applied';
        fields: JsonValue;
        source_checksum: string;
        reviewed_by: string;
        reviewed_at: Timestamp;
        idempotency_key: string;
        previous_snapshot_id: string | null;
        created_at: OptionalInsert<Timestamp>;
    };
    media_reconciliation_attempts: {
        id: string;
        asset_id: string;
        provider_outcome: 'present' | 'missing' | 'unknown';
        database_outcome: 'absent' | 'complete' | 'partial' | 'mismatch';
        action: 'confirm_quarantined' | 'confirm_failed' | 'defer' | 'manual_review';
        reason: string;
        observed_content_length: Int64 | null;
        evidence_hash: string | null;
        policy_version: string;
        worker_owner: string;
        attempted_at: OptionalInsert<Timestamp>;
    };
    account_mail_deliveries: {
        id: string;
        account_token_id: string;
        user_id: string;
        recipient: string;
        kind: 'verify' | 'reset' | 'email-confirm' | 'email-cancel';
        change_id: string | null;
        status: 'queued' | 'processing' | 'accepted' | 'retry_scheduled' | 'unknown' | 'failed' | 'skipped';
        attempts: OptionalInsert<number>;
        available_at: OptionalInsert<Timestamp>;
        lease_owner: string | null;
        lease_token: string | null;
        lease_until: Timestamp | null;
        message_id: string;
        provider_reference: string | null;
        last_error_code: string | null;
        accepted_at: Timestamp | null;
        completed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    account_mail_attempts: {
        id: string;
        delivery_id: string;
        attempt_no: number;
        outcome: 'accepted' | 'retry_scheduled' | 'unknown' | 'failed' | 'skipped';
        message_id: string;
        error_code: string | null;
        started_at: Timestamp;
        finished_at: Timestamp;
        created_at: OptionalInsert<Timestamp>;
    };
    mail_worker_heartbeats: {
        worker_kind: 'account_mail' | 'notification_email';
        owner_id: string;
        state: 'ok' | 'degraded';
        observed_at: Timestamp;
        last_cycle_at: Timestamp;
        last_accepted_at: Timestamp | null;
        processed_count: OptionalInsert<Int64>;
        failed_count: OptionalInsert<Int64>;
        version: OptionalInsert<Int64>;
    };
    account_mail_reconciliations: {
        id: string;
        delivery_id: string;
        decision: 'confirmed_accepted' | 'confirmed_failed';
        reason: string;
        idempotency_key: string;
        request_hash: string;
        before_status: 'unknown';
        after_status: 'accepted' | 'failed';
        actor_id: string;
        occurred_at: OptionalInsert<Timestamp>;
    };
    notification_email_jobs: {
        id: string;
        dedup_key: string;
        user_id: string;
        notification_id: string | null;
        announcement_id: string | null;
        recipient: string;
        category: string;
        priority: 'critical' | 'important' | 'informational' | 'marketing';
        template_id: 'notification' | 'admin-news';
        template_version: number;
        template_variables: JsonValue;
        is_test: OptionalInsert<boolean>;
        state: OptionalInsert<
            | 'queued'
            | 'processing'
            | 'deferred'
            | 'accepted'
            | 'unknown'
            | 'failed'
            | 'skipped'
            | 'delivered'
            | 'bounced'
            | 'complained'
        >;
        attempt_count: OptionalInsert<number>;
        next_attempt_at: OptionalInsert<Timestamp>;
        lease_owner: string | null;
        lease_token: string | null;
        lease_until: Timestamp | null;
        message_id: string;
        provider_reference: string | null;
        last_error_code: string | null;
        accepted_at: Timestamp | null;
        completed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    notification_email_attempts: {
        id: string;
        job_id: string;
        attempt: number;
        outcome: 'accepted' | 'deferred' | 'unknown' | 'failed' | 'skipped';
        error_code: string | null;
        provider_reference: string | null;
        started_at: Timestamp;
        finished_at: Timestamp;
    };
    notification_email_webhook_events: {
        id: string;
        provider: string;
        provider_event_id: string;
        job_id: string;
        event_type: 'delivered' | 'bounced' | 'complained' | 'failed';
        reason_code: string | null;
        occurred_at: Timestamp;
        received_at: OptionalInsert<Timestamp>;
    };
    acceptance_test_runs: {
        id: string;
        catalog_version: string;
        catalog_published_on: string;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    acceptance_test_results: {
        run_id: string;
        case_id: string;
        source_checksum: string;
        status: 'not_tested' | 'passed' | 'partial' | 'failed';
        comment: OptionalInsert<string>;
        checked_by: string | null;
        checked_at: Timestamp | null;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    acceptance_test_events: {
        id: string;
        run_id: string;
        case_id: string;
        source_checksum: string;
        action: 'updated' | 'reset';
        before_status: 'not_tested' | 'passed' | 'partial' | 'failed';
        after_status: 'not_tested' | 'passed' | 'partial' | 'failed';
        before_comment_hash: string;
        after_comment_hash: string;
        result_version: Int64;
        actor_id: string;
        occurred_at: OptionalInsert<Timestamp>;
        request_id: string;
        idempotency_key: string;
    };
    legal_document_publications: {
        document_id: string;
        content_release_id: string;
        publish_event_id: string;
        public_url: string;
        locale: string;
        jurisdiction: string;
        approved_at: Timestamp | null;
        retired_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    agreement_acceptance_events: {
        id: string;
        user_id: string;
        agreement_kind: 'offer';
        action: 'accepted';
        document_id: string;
        document_version: Int64;
        body_hash: string;
        content_release_id: string;
        publish_event_id: string;
        occurred_at: Timestamp;
        request_id: string;
        evidence_mode: 'approved' | 'demonstration';
        created_at: OptionalInsert<Timestamp>;
    };
    legal_acknowledgement_events: {
        id: string;
        user_id: string;
        document_kind: 'privacy_notice';
        action: 'acknowledged';
        document_id: string;
        document_version: Int64;
        body_hash: string;
        content_release_id: string;
        publish_event_id: string;
        occurred_at: Timestamp;
        request_id: string;
        evidence_mode: 'approved' | 'demonstration';
        created_at: OptionalInsert<Timestamp>;
    };
    legal_consent_events: {
        id: string;
        user_id: string;
        kind: 'ai_data_access' | 'special_category' | 'dissemination' | 'marketing';
        action: 'accepted' | 'revoked';
        revision: Int64;
        document_snapshot: JsonValue | null;
        occurred_at: Timestamp;
        request_id: string;
        idempotency_key: string;
        evidence_mode: 'approved' | 'demonstration';
        created_at: OptionalInsert<Timestamp>;
    };
    worker_leases: {
        task: string;
        owner_id: string;
        lease_id: string;
        fencing_token: Int64;
        acquired_at: Timestamp;
        expires_at: Timestamp;
        updated_at: Timestamp;
        version: OptionalInsert<Int64>;
    };
    scheduled_sanction_effects: {
        id: string;
        sanction_id: string;
        kind: 'family_plus_transfer';
        recipient_user_id: string | null;
        status: 'scheduled' | 'applied' | 'skipped' | 'failed';
        failure_reason: string | null;
        applied_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    user_critical_grants: {
        id: string;
        user_id: string;
        session_id: string;
        token_hash: string;
        purpose: 'export' | 'account_lifecycle';
        expires_at: Timestamp;
        used_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    export_previews: {
        id: string;
        user_id: string;
        scope_id: string | null;
        selection: JsonValue;
        manifest: JsonValue;
        expires_at: Timestamp;
        consumed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_mentions: {
        id: string;
        message_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_policy: {
        id: string;
        submission_daily_limit: number;
        comment_hourly_limit: number;
        report_daily_limit: number;
        version: OptionalInsert<Int64>;
        updated_at: OptionalInsert<Timestamp>;
    };
    recipe_action_events: { id: string; user_id: string; kind: string; occurred_at: OptionalInsert<Timestamp> };
    auth_rate_limits: { key_hash: string; window_started_at: Timestamp; attempts: number };
    admin_session_unlocks: {
        id: string;
        session_id: string;
        token_hash: string;
        created_at: OptionalInsert<Timestamp>;
        expires_at: Timestamp;
    };
    admin_error_events: {
        id: string;
        occurred_at: Timestamp;
        source: 'frontend' | 'backend' | 'api' | 'worker';
        severity: 'error' | 'warning' | 'critical';
        environment: 'development' | 'test' | 'production';
        app_version: string | null;
        code: string;
        message: string;
        stack_summary: string | null;
        request_id: string | null;
        job_id: string | null;
        pseudonymous_id: string | null;
        version: OptionalInsert<Int64>;
    };
    admin_metric_events: {
        id: string;
        occurred_at: Timestamp;
        event_name: string;
        metric_value: string;
        unit: 'count' | 'milliseconds';
        environment: 'development' | 'test' | 'production';
        app_version: string | null;
        plan_code: 'free' | 'plus' | 'pro' | null;
        feature_flag: string | null;
        version: OptionalInsert<Int64>;
    };
    admin_notification_settings: {
        id: string;
        user_id: string;
        settings: JsonValue;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    admin_incident_states: {
        id: string;
        event_id: string;
        status: 'new' | 'in_progress' | 'resolved' | 'ignored';
        ignored_until: Timestamp | null;
        reason: string;
        assigned_to: string | null;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    preserve_containers: {
        id: string;
        preserve_id: string;
        label: string;
        initial_quantity: string | null;
        remaining_quantity: string | null;
        opened_at: Timestamp | null;
        opened_on: string | null;
        depleted_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recommendation_issuances: {
        id: string;
        user_id: string;
        recommendation_id: string;
        entity_type: 'recipe' | 'author';
        entity_key: string;
        algorithm: 'personalized-v1';
        surface: 'home' | 'recipes' | 'authors';
        position: number;
        reason_codes: JsonValue;
        created_at: OptionalInsert<Timestamp>;
        expires_at: Timestamp;
        version: OptionalInsert<Int64>;
    };
    recommendation_events: {
        id: string;
        user_id: string;
        recommendation_id: string;
        event_kind: 'impression' | 'open' | 'not_interested' | 'not_suitable';
        entity_type: 'recipe' | 'author';
        entity_key: string;
        algorithm: 'personalized-v1';
        surface: 'home' | 'recipes' | 'authors';
        position: number | null;
        reason_codes: OptionalInsert<JsonValue>;
        payload_hash: string;
        idempotency_key: string;
        occurred_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    allergen_icons: {
        id: string;
        allergen_id: string;
        state: 'fallback' | 'ready' | 'unavailable' | 'rejected';
        fallback_key: string;
        alt_text: string;
        asset_id: string | null;
        updated_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    allergen_mappings: {
        id: string;
        allergen_id: string;
        ingredient_id: string | null;
        variant_id: string | null;
        product_id: string | null;
        status: 'contains' | 'may_contain' | 'unknown';
        source: string;
        created_by: string;
        removed_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    allergen_reports: {
        id: string;
        user_id: string;
        recipe_id: string;
        revision_id: string;
        unknown_ingredient_ids: JsonValue;
        note: string;
        ticket_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    announcement_versions: {
        id: string;
        announcement_id: string;
        revision: number;
        content: JsonValue;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    announcement_reads: {
        id: string;
        announcement_id: string;
        announcement_version_id: string;
        user_id: string;
        idempotency_key: string;
        read_at: OptionalInsert<Timestamp>;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    content_releases: {
        id: string;
        name: string;
        status: 'draft' | 'published';
        revision: OptionalInsert<number>;
        source_release_id: string | null;
        rolled_back_from_event_id: string | null;
        client_revision: Int64 | null;
        client_checksum: string | null;
        created_by: string;
        published_by: string | null;
        published_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    content_release_patches: {
        id: string;
        release_id: string;
        ordinal: number;
        resource_type:
            | 'achievement'
            | 'reputation_title'
            | 'legal_text'
            | 'product_description'
            | 'content_document'
            | 'dictionary_entry';
        action: 'create' | 'update' | 'retire';
        resource_key: string;
        expected_version: Int64;
        payload: JsonValue | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    content_release_events: {
        id: string;
        release_id: string;
        kind: 'published' | 'rolled_back';
        snapshot: JsonValue;
        inverse_snapshot: JsonValue;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    content_resource_heads: {
        resource_type:
            | 'achievement'
            | 'reputation_title'
            | 'legal_text'
            | 'product_description'
            | 'content_document'
            | 'dictionary_entry';
        resource_key: string;
        payload: JsonValue | null;
        retired: OptionalInsert<boolean>;
        published_release_id: string;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    reputation_titles: {
        id: string;
        level: number;
        threshold: Int64;
        title: string;
        published_release_id: string;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    product_descriptions: {
        product_id: string;
        description: string;
        published_release_id: string;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    reputation_rule_versions: {
        id: string;
        code: string;
        revision: number;
        points: number;
        per_subject_cap: number | null;
        condition: JsonValue;
        enabled: boolean;
        published_release_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_provider_dispatches: {
        operation_id: string;
        client_request_id: string;
        profile_version: string;
        requested_model: string;
        state:
            | 'prepared'
            | 'submit_claimed'
            | 'accepted'
            | 'read_claimed'
            | 'queued'
            | 'running'
            | 'read_unknown'
            | 'succeeded'
            | 'failed'
            | 'cancelled'
            | 'incomplete'
            | 'rejected'
            | 'unknown_without_identity';
        submit_outcome: 'accepted' | 'rejected' | 'unknown_without_identity' | null;
        read_outcome: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'incomplete' | 'unknown' | null;
        provider_response_id: string | null;
        estimated_cost_rub: string;
        actual_cost_rub: string | null;
        input_tokens: number | null;
        output_tokens: number | null;
        cached_input_tokens: number | null;
        reasoning_tokens: number | null;
        error_category: string | null;
        lease_owner: string | null;
        lease_token: string | null;
        lease_until: Timestamp | null;
        read_count: OptionalInsert<number>;
        next_read_at: Timestamp | null;
        created_at: OptionalInsert<Timestamp>;
        updated_at: OptionalInsert<Timestamp>;
        terminal_at: Timestamp | null;
        version: OptionalInsert<number>;
    };
    users: {
        id: string;
        login: string;
        display_name: string;
        email_normalized: string;
        status: string;
        archived_at: Timestamp | null;
        email_verified_at: Timestamp | null;
        is_test_account: OptionalInsert<boolean>;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    password_credentials: {
        id: string;
        password_hash: string;
        changed_at: Timestamp;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    sessions: {
        admin_critical_until: OptionalInsert<Timestamp | null>;
        admin_mfa_failures: OptionalInsert<number>;
        auth_context: 'user' | 'admin' | 'moderator' | null;
        id: string;
        kind: string;
        token_hash: string;
        expires_at: Timestamp;
        revoked_at: Timestamp | null;
        authenticated_at: Timestamp;
        mfa_verified_at: Timestamp | null;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    auth_challenges: {
        auth_context: 'user' | 'admin' | 'moderator' | null;
        factor_id: string | null;
        revoked_at: Timestamp | null;
        id: string;
        purpose: string;
        token_hash: string;
        expires_at: Timestamp;
        used_at: Timestamp | null;
        operation_digest: string | null;
        attempts: number | null;
        user_id: string | null;
        session_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    mfa_factors: {
        id: string;
        kind: string;
        secret_ciphertext: string;
        verified_at: Timestamp | null;
        revoked_at: Timestamp | null;
        last_accepted_step: Int64 | null;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    mfa_recovery_codes: {
        id: string;
        code_hash: string;
        used_at: Timestamp | null;
        generation: Int64;
        factor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    staff_grants: {
        id: string;
        permission: string;
        scope: string;
        valid_until: Timestamp | null;
        revoked_at: Timestamp | null;
        user_id: string;
        granted_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    staff_role_assignments: {
        id: string;
        role: string;
        assigned_at: Timestamp;
        revoked_at: Timestamp | null;
        user_id: string;
        assigned_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    legal_documents: {
        id: string;
        kind: string;
        version: Int64;
        body_hash: string;
        effective_at: Timestamp;
        content: string;
        created_at: OptionalInsert<Timestamp>;
    };
    user_consents: {
        id: string;
        accepted_at: Timestamp;
        withdrawn_at: Timestamp | null;
        evidence: JsonValue | null;
        user_id: string;
        document_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    user_settings: {
        id: string;
        timezone: string;
        locale: string;
        theme: string | null;
        onboarding_state: JsonValue | null;
        expiry_control: boolean | null;
        inventory_reminders: boolean | null;
        preferences: JsonValue | null;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    families: {
        id: string;
        name: string;
        status: string;
        archived_at: Timestamp | null;
        owner_membership_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_profiles: {
        id: string;
        name: string;
        age_group: string | null;
        portion_size: string | null;
        preferences: JsonValue | null;
        archived_at: Timestamp | null;
        family_id: string;
        linked_user_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_memberships: {
        id: string;
        joined_at: Timestamp;
        left_at: Timestamp | null;
        stable_order: Int64;
        family_id: string;
        user_id: string;
        profile_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_invitations: {
        id: string;
        recipient_binding: JsonValue;
        token_hash: string;
        status: string;
        expires_at: Timestamp;
        approved_at: Timestamp | null;
        accepted_at: Timestamp | null;
        family_id: string;
        proposed_by: string;
        approved_by: string | null;
        accepted_membership_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ownership_transfers: {
        id: string;
        mode: string;
        status: string;
        accepted_at: Timestamp | null;
        applied_at: Timestamp | null;
        reason: string | null;
        family_id: string;
        from_membership_id: string;
        to_membership_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    data_scopes: {
        id: string;
        kind: string;
        user_id: string | null;
        family_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_access_leases: {
        id: string;
        validated_at: Timestamp;
        validated_until: Timestamp;
        revoked_at: Timestamp | null;
        signature_key_id: string;
        membership_id: string;
        session_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_notes: {
        id: string;
        title: string | null;
        body: string;
        format: string;
        archived_at: Timestamp | null;
        family_id: string;
        author_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    note_revisions: {
        id: string;
        revision: number;
        content_snapshot: JsonValue;
        recorded_at: Timestamp;
        note_id: string;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    note_items: {
        id: string;
        position: number;
        text: string;
        checked: boolean;
        checked_at: Timestamp | null;
        note_id: string;
        checked_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    note_links: {
        id: string;
        note_id: string;
        recipe_id: string | null;
        batch_id: string | null;
        ingredient_id: string | null;
        product_id: string | null;
        preserve_id: string | null;
        shopping_list_id: string | null;
        plan_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    billing_products: {
        id: string;
        code: string;
        kind: string;
        features: JsonValue;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    price_versions: {
        id: string;
        amount_minor: Int64;
        currency: string;
        period: string;
        valid_from: Timestamp;
        valid_until: Timestamp | null;
        product_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    billing_orders: {
        id: string;
        status: string;
        amount_minor: Int64;
        currency: string;
        confirmed_preview: JsonValue;
        accepted_at: Timestamp | null;
        payer_id: string;
        recipient_id: string;
        price_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    payment_attempts: {
        request_hash: string | null;
        checkout_url: string | null;
        provider_occurred_at: Timestamp | null;
        id: string;
        provider: string;
        external_id: string | null;
        status: string;
        amount_minor: Int64;
        idempotency_key: string;
        order_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    payment_events: {
        id: string;
        provider: string;
        external_event_id: string;
        occurred_at: Timestamp;
        received_at: Timestamp;
        processed_at: Timestamp | null;
        payload_redacted: JsonValue;
        attempt_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    payment_reconciliations: {
        id: string;
        status: string | null;
        requested_at: Timestamp | null;
        result: JsonValue | null;
        reason: string | null;
        attempt_id: string;
        requested_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    payment_refunds: {
        idempotency_key: string | null;
        request_hash: string | null;
        access_effect: OptionalInsert<'preserve' | 'terminate'>;
        access_target_kind: 'subscription_period' | 'ai_package' | null;
        access_target_id: string | null;
        provider_event_id: string | null;
        consequence_applied_at: Timestamp | null;
        id: string;
        amount_minor: Int64;
        status: string;
        provider_ref: string | null;
        reason: string;
        attempt_id: string;
        requested_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    billing_documents: {
        id: string;
        kind: string | null;
        provider_ref: string | null;
        issued_at: Timestamp | null;
        amount_minor: Int64 | null;
        order_id: string;
        file_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    subscriptions: {
        id: string;
        status: string;
        auto_renew: boolean;
        billing_anchor: Timestamp;
        billing_timezone: string;
        owner_id: string;
        product_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    subscription_periods: {
        id: string;
        starts_at: Timestamp;
        ends_at: Timestamp;
        grant_kind: string;
        price_snapshot: JsonValue | null;
        subscription_id: string;
        order_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    subscription_changes: {
        id: string;
        kind: string;
        status: string;
        preview: JsonValue | null;
        scheduled_at: Timestamp | null;
        applied_at: Timestamp | null;
        reason: string;
        subscription_id: string;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    subscription_combinations: {
        id: string;
        status: string;
        preview: JsonValue;
        applied_at: Timestamp | null;
        source_end_1: Timestamp;
        source_end_2: Timestamp;
        family_id: string;
        first_subscription_id: string;
        second_subscription_id: string;
        result_subscription_id: string | null;
        recipient_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    combination_consents: {
        id: string;
        role: string;
        accepted_at: Timestamp;
        preview_hash: string;
        revoked_at: Timestamp | null;
        combination_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_coverages: {
        id: string;
        reason: string;
        starts_at: Timestamp;
        ends_at: Timestamp | null;
        selected_at: Timestamp | null;
        family_id: string;
        subscription_id: string;
        combination_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    family_slot_grants: {
        id: string;
        seats: number;
        accepted_at: Timestamp | null;
        revoked_at: Timestamp | null;
        holder_id: string;
        order_id: string;
        family_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    billing_gifts: {
        id: string;
        kind: string;
        status: string;
        accepted_at: Timestamp | null;
        expires_at: Timestamp | null;
        order_id: string;
        recipient_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    grace_incidents: {
        id: string;
        starts_at: Timestamp;
        ends_at: Timestamp;
        extended_at: Timestamp | null;
        reason: string;
        subscription_id: string;
        attempt_id: string | null;
        extended_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    trial_claims: {
        id: string;
        claimed_at: Timestamp;
        eligibility_evidence: JsonValue;
        user_id: string;
        period_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    promotion_offers: {
        id: string;
        code: string;
        starts_at: Timestamp;
        expires_at: Timestamp;
        redeemed_at: Timestamp | null;
        terms_snapshot: JsonValue;
        user_id: string;
        price_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    categories: {
        description: OptionalInsert<string | null>;
        icon_metadata: OptionalInsert<JsonValue | null>;
        sort_order: OptionalInsert<number>;
        enabled: OptionalInsert<boolean>;
        published_release_id: OptionalInsert<string | null>;
        updated_at: OptionalInsert<Timestamp>;
        id: string;
        code: string;
        name: string;
        parent_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    units: {
        id: string;
        code: string;
        dimension: string;
        factor: string | null;
        approximate: boolean;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ingredients: {
        id: string;
        name: string;
        aliases: JsonValue | null;
        status: string;
        default_storage_type: string | null;
        primary_category_id: string;
        default_unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ingredient_categories: {
        id: string;
        ingredient_id: string;
        category_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ingredient_variants: {
        id: string;
        name: string;
        attributes: JsonValue | null;
        status: string;
        ingredient_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    brands: {
        id: string;
        name: string;
        country_code: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    brand_products: {
        id: string;
        name: string;
        package_quantity: string | null;
        status: string;
        variant_id: string;
        brand_id: string | null;
        package_unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    product_barcodes: {
        id: string;
        code: string;
        format: string;
        verified_at: Timestamp | null;
        provenance: JsonValue;
        product_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    composition_versions: {
        id: string;
        revision: number;
        composition_text: string | null;
        kcal: string | null;
        protein: string | null;
        fat: string | null;
        carbs: string | null;
        basis_quantity: string;
        source: string;
        confidence: string | null;
        dietary_flags: JsonValue | null;
        ingredient_id: string | null;
        variant_id: string | null;
        product_id: string | null;
        basis_unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    allergens: {
        id: string;
        code: string;
        name: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    composition_allergens: {
        id: string;
        status: string;
        source: string;
        confidence: string | null;
        composition_id: string;
        allergen_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    unit_conversions: {
        id: string;
        factor_min: string;
        factor_max: string;
        precision: string;
        source: string;
        revision: number;
        ingredient_id: string | null;
        product_id: string | null;
        from_unit_id: string;
        to_unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    catalog_proposals: {
        id: string;
        status: string;
        draft: JsonValue;
        provenance: JsonValue;
        submitted_at: Timestamp | null;
        author_id: string;
        product_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    catalog_proposal_revisions: {
        id: string;
        revision: number;
        draft_snapshot: JsonValue;
        provenance: JsonValue;
        created_at: OptionalInsert<Timestamp>;
        proposal_id: string;
        author_id: string;
        version: OptionalInsert<Int64>;
    };
    catalog_merges: {
        id: string;
        kind: string;
        status: string;
        preview: JsonValue;
        applied_at: Timestamp | null;
        reason: string | null;
        source_ingredient_id: string | null;
        target_ingredient_id: string | null;
        source_product_id: string | null;
        target_product_id: string | null;
        actor_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    storage_locations: {
        id: string;
        type: string;
        name: string;
        archived_at: Timestamp | null;
        scope_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    inventory_batches: {
        metadata: OptionalInsert<JsonValue>;
        id: string;
        kind: string;
        name: string;
        quantity: string | null;
        quantity_known: boolean;
        precision: string;
        package_state: string;
        opened_at: Timestamp | null;
        purchased_on: string | null;
        expiry_on: string | null;
        barcode_snapshot: string | null;
        archived_at: Timestamp | null;
        scope_id: string;
        unit_id: string | null;
        location_id: string | null;
        ingredient_id: string | null;
        variant_id: string | null;
        product_id: string | null;
        composition_id: string | null;
        parent_batch_id: string | null;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    inventory_operations: {
        id: string;
        kind: string;
        effective_at: Timestamp;
        recorded_at: Timestamp;
        status: string;
        idempotency_key: string;
        preview_hash: string | null;
        scope_id: string;
        actor_id: string | null;
        compensates_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    inventory_movements: {
        id: string;
        quantity_delta: string | null;
        before_snapshot: JsonValue;
        after_snapshot: JsonValue;
        base_version: Int64 | null;
        operation_id: string;
        batch_id: string;
        unit_id: string;
        compensates_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    stocktakes: {
        id: string;
        status: string;
        measured_at: Timestamp;
        scope_id: string;
        actor_id: string;
        operation_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    stocktake_lines: {
        id: string;
        observed_quantity: string | null;
        quantity_known: boolean;
        reason: string | null;
        base_version: Int64;
        stocktake_id: string;
        batch_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    stock_reservations: {
        id: string;
        quantity: string;
        status: string;
        expires_at: Timestamp | null;
        batch_id: string;
        plan_entry_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    preserve_details: {
        created_on: string;
        ingredients_snapshot: OptionalInsert<JsonValue>;
        id: string;
        type: string;
        shelf_life_days: number | null;
        volume_per_unit: string | null;
        notes: string | null;
        tags: JsonValue | null;
        batch_id: string;
        recipe_revision_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    qr_labels: {
        id: string;
        payload: JsonValue;
        revision: number;
        issued_at: Timestamp;
        revoked_at: Timestamp | null;
        preserve_id: string;
        file_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipes: {
        id: string;
        title: string;
        status: string;
        archived_at: Timestamp | null;
        author_id: string;
        scope_id: string;
        base_recipe_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_revisions: {
        description: OptionalInsert<string | null>;
        category: OptionalInsert<string | null>;
        image_url: OptionalInsert<string | null>;
        tags: OptionalInsert<string[]>;
        id: string;
        revision: number;
        title: string;
        portions: number;
        method: string;
        nutrition_snapshot: JsonValue | null;
        timing: JsonValue | null;
        change_kind: string | null;
        recipe_id: string;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_ingredients: {
        id: string;
        position: number;
        quantity: string | null;
        optional: boolean;
        requirements: JsonValue | null;
        substitution_rules: JsonValue | null;
        revision_id: string;
        ingredient_id: string | null;
        variant_id: string | null;
        product_id: string | null;
        source_recipe_id: string | null;
        unit_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_steps: {
        id: string;
        position: number;
        text: string;
        duration_seconds: number | null;
        temperature: string | null;
        equipment_requirements: JsonValue | null;
        revision_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cooking_attempts: {
        id: string;
        status: string;
        started_at: Timestamp;
        completed_at: Timestamp | null;
        recipe_snapshot: JsonValue;
        output_snapshot: JsonValue | null;
        confirmed_duration: number | null;
        private_note: string | null;
        scope_id: string;
        actor_id: string;
        revision_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cooking_steps: {
        id: string;
        position: number;
        status: string;
        started_at: Timestamp | null;
        ended_at: Timestamp | null;
        timer_deadline: Timestamp | null;
        timer_paused_seconds: number | null;
        private_note: string | null;
        attempt_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cooking_inputs: {
        container_id: OptionalInsert<string | null>;
        id: string;
        quantity: string;
        composition_snapshot: JsonValue;
        precision: string;
        attempt_id: string;
        batch_id: string;
        movement_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cooking_outputs: {
        id: string;
        quantity: string;
        yield_snapshot: JsonValue;
        attempt_id: string;
        batch_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cooking_time_reviews: {
        id: string;
        status: string;
        rule_version: string;
        reason: string | null;
        scale_snapshot: JsonValue;
        attempt_id: string;
        reviewed_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    meal_plans: {
        id: string;
        name: string;
        archived_at: Timestamp | null;
        scope_id: string;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    plan_revisions: {
        id: string;
        revision: number;
        starts_on: string;
        ends_on: string;
        timezone: string;
        status: string;
        plan_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    plan_rules: {
        id: string;
        rule: JsonValue;
        exceptions: JsonValue | null;
        portions: number;
        starts_on: string;
        ends_on: string;
        revision_id: string;
        recipe_revision_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    plan_entries: {
        id: string;
        date: string;
        meal: string;
        portions: number;
        substitutions: JsonValue | null;
        manual: boolean;
        locked: boolean;
        revision_id: string;
        rule_id: string | null;
        recipe_revision_id: string | null;
        batch_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    plan_portions: {
        id: string;
        portions: string;
        size: string;
        entry_id: string;
        user_id: string | null;
        profile_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    plan_previews: {
        id: string;
        input_versions: JsonValue;
        result_snapshot: JsonValue;
        accepted_at: Timestamp | null;
        applied_at: Timestamp | null;
        expires_at: Timestamp;
        revision_id: string;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    shopping_lists: {
        archived_from: OptionalInsert<'active' | 'completed' | null>;
        id: string;
        title: string;
        status: string;
        scope_id: string;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    shopping_items: {
        position: OptionalInsert<number>;
        estimated_price_minor: OptionalInsert<Int64 | null>;
        origin_snapshot: OptionalInsert<JsonValue>;
        id: string;
        name: string;
        quantity: string | null;
        requirements: JsonValue;
        allow_analog: boolean;
        manual: boolean;
        status: string;
        list_id: string;
        ingredient_id: string | null;
        product_id: string | null;
        unit_id: string | null;
        assigned_membership_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    shopping_contributions: {
        id: string;
        quantity: string;
        portions: number;
        substitutions: JsonValue;
        item_id: string;
        entry_id: string | null;
        recipe_revision_id: string | null;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    shopping_allocations: {
        id: string;
        quantity: string;
        item_id: string;
        purchase_line_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    stores: {
        id: string;
        name: string;
        external_ref: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    receipts: {
        linked_purchase_id: OptionalInsert<string | null>;
        id: string;
        status: string;
        fiscal_fingerprint: string | null;
        purchased_at: Timestamp | null;
        raw_review_snapshot: JsonValue;
        scope_id: string;
        created_by: string;
        store_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    receipt_lines: {
        id: string;
        position: number;
        raw_name: string;
        quantity: string | null;
        amount_minor: Int64 | null;
        discount_minor: Int64 | null;
        is_food: boolean;
        provenance: JsonValue;
        receipt_id: string;
        product_id: string | null;
        ingredient_id: string | null;
        unit_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    purchases: {
        id: string;
        purchased_at: Timestamp;
        status: string;
        source: string;
        scope_id: string;
        actor_id: string;
        store_id: string | null;
        receipt_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    purchase_lines: {
        shopping_item_id: OptionalInsert<string | null>;
        id: string;
        name: string;
        quantity: string | null;
        amount_minor: Int64 | null;
        original_amount_minor: Int64 | null;
        is_food: boolean;
        purchase_id: string;
        receipt_line_id: string | null;
        ingredient_id: string | null;
        product_id: string | null;
        unit_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    stock_intakes: {
        id: string;
        quantity: string;
        purchase_line_id: string;
        batch_id: string;
        movement_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    purchase_returns: {
        id: string;
        quantity: string;
        amount_minor: Int64 | null;
        reason: string;
        returned_at: Timestamp;
        purchase_line_id: string;
        operation_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    expenses: {
        id: string;
        kind: string;
        amount_minor: Int64;
        currency: string;
        occurred_at: Timestamp;
        finance_consent_at: Timestamp;
        scope_id: string;
        purchase_line_id: string | null;
        return_id: string | null;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    budgets: {
        id: string;
        amount_minor: Int64;
        currency: string;
        starts_on: string;
        ends_on: string;
        scope_id: string;
        category_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    price_observations: {
        id: string;
        amount_minor: Int64;
        quantity: string;
        observed_at: Timestamp;
        provenance: JsonValue;
        eligible_for_aggregate: boolean;
        scope_id: string;
        ingredient_id: string;
        purchase_line_id: string | null;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    price_aggregates: {
        id: string;
        median_minor: Int64;
        calculated_at: Timestamp;
        sample_count: number;
        method_version: string;
        source_window: JsonValue;
        ingredient_id: string;
        unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    cost_allocations: {
        id: string;
        amount_minor: Int64;
        precision: string;
        source_snapshot: JsonValue;
        movement_id: string;
        purchase_line_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    nutrition_profiles: {
        id: string;
        restrictions: JsonValue | null;
        likes: JsonValue | null;
        dislikes: JsonValue | null;
        allergen_mode: string;
        profile_data: JsonValue | null;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    profile_allergens: {
        id: string;
        severity: string | null;
        note: string | null;
        nutrition_profile_id: string | null;
        family_profile_id: string | null;
        allergen_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    equipment: {
        id: string;
        code: string;
        name: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    profile_equipment: {
        id: string;
        availability: string;
        scope_id: string;
        equipment_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    nutrition_targets: {
        id: string;
        starts_on: string;
        ends_on: string | null;
        targets: JsonValue;
        source: string;
        profile_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    portion_proposals: {
        id: string;
        allocation_key: string;
        available_at: Timestamp;
        due_at: Timestamp;
        state: string;
        decision_at: Timestamp | null;
        confirmation_method: string | null;
        nutrition_snapshot: JsonValue;
        quantity_snapshot: JsonValue;
        recipient_id: string;
        attempt_id: string;
        output_id: string | null;
        profile_id: string | null;
        allocation_operation_id: string;
        issued_quantity: string;
        issued_unit_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    diary_entries: {
        id: string;
        eaten_at: Timestamp;
        meal: string;
        state: string;
        confirmation_method: string;
        note: string | null;
        nutrition_snapshot: JsonValue;
        owner_id: string;
        proposal_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    diary_components: {
        id: string;
        quantity: string | null;
        food_snapshot: JsonValue;
        nutrition_snapshot: JsonValue;
        entry_id: string;
        batch_id: string | null;
        movement_id: string | null;
        unit_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_rule_versions: {
        id: string;
        kind: string;
        version: Int64;
        config: JsonValue;
        effective_at: Timestamp;
        created_at: OptionalInsert<Timestamp>;
    };
    ai_conversations: {
        id: string;
        title: string;
        archived_at: Timestamp | null;
        user_id: string;
        scope_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_tasks: {
        content_purged_at: OptionalInsert<Timestamp | null>;
        contract_version: OptionalInsert<number>;
        task_code: OptionalInsert<string | null>;
        task_mode: OptionalInsert<string | null>;
        execution_route: OptionalInsert<'backend' | 'economy' | 'balanced' | null>;
        task_policy_version: OptionalInsert<string | null>;
        context_policy_version: OptionalInsert<string | null>;
        routing_policy_version: OptionalInsert<string | null>;
        price_policy_version: OptionalInsert<string | null>;
        result_schema_version: OptionalInsert<string | null>;
        safety_policy_version: OptionalInsert<string | null>;
        cache_policy_version: OptionalInsert<string | null>;
        provider_profile_version: OptionalInsert<string | null>;
        provider_cost_ceiling_minor: OptionalInsert<number | null>;
        source_snapshot_hash: OptionalInsert<string | null>;
        id: string;
        goal: string;
        status: string;
        preview: JsonValue;
        accepted_at: Timestamp | null;
        accepted_cost: Int64;
        agreement_snapshot: JsonValue;
        conversation_id: string;
        rule_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_intervals: {
        id: string;
        starts_at: Timestamp;
        ends_at: Timestamp;
        clarifications_used: Int64;
        cost: number;
        status: string;
        task_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_messages: {
        content_purged_at: OptionalInsert<Timestamp | null>;
        id: string;
        role: string;
        body: string;
        created_at: OptionalInsert<Timestamp>;
        client_message_key: string;
        conversation_id: string;
        interval_id: string | null;
        version: OptionalInsert<Int64>;
    };
    ai_operations: {
        user_id: OptionalInsert<string>;
        task_id: OptionalInsert<string>;
        contract_version: OptionalInsert<number>;
        command_kind: OptionalInsert<'initial' | 'continuation'>;
        request_hash: OptionalInsert<string>;
        lifecycle_state: OptionalInsert<
            'accepted' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'unknown'
        >;
        financial_state: OptionalInsert<'none' | 'reserved' | 'captured' | 'released' | 'reconciliation_hold'>;
        failure_category: OptionalInsert<string | null>;
        failure_retryable: OptionalInsert<boolean | null>;
        queued_at: OptionalInsert<Timestamp>;
        next_attempt_at: OptionalInsert<Timestamp>;
        lease_owner: OptionalInsert<string | null>;
        lease_token: OptionalInsert<string | null>;
        lease_until: OptionalInsert<Timestamp | null>;
        attempt_count: OptionalInsert<number>;
        provider_client_request_id: OptionalInsert<string | null>;
        provider_request_id: OptionalInsert<string | null>;
        requested_model: OptionalInsert<string | null>;
        actual_model: OptionalInsert<string | null>;
        token_usage: OptionalInsert<JsonValue | null>;
        service_tier: OptionalInsert<string | null>;
        task_policy_version: OptionalInsert<string>;
        context_manifest_version: OptionalInsert<string>;
        provider_profile_version: OptionalInsert<string | null>;
        execution_route: OptionalInsert<'backend' | 'economy' | 'balanced' | null>;
        routing_policy_version: OptionalInsert<string | null>;
        price_policy_version: OptionalInsert<string | null>;
        result_schema_version: OptionalInsert<string | null>;
        safety_policy_version: OptionalInsert<string | null>;
        cache_policy_version: OptionalInsert<string | null>;
        provider_cost_state: OptionalInsert<'none' | 'estimated_hold' | 'actual' | 'released' | null>;
        provider_cost_currency: OptionalInsert<string | null>;
        updated_at: OptionalInsert<Timestamp>;
        expires_at: OptionalInsert<Timestamp>;
        content_purged_at: OptionalInsert<Timestamp | null>;
        id: string;
        status: string;
        result_snapshot: JsonValue | null;
        started_at: Timestamp | null;
        finished_at: Timestamp | null;
        provider_cost: string | null;
        idempotency_key: string;
        interval_id: string;
        message_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_quota_periods: {
        id: string;
        starts_at: Timestamp;
        ends_at: Timestamp;
        granted_actions: Int64;
        allocation_snapshot: JsonValue;
        subscription_id: string | null;
        family_coverage_id: string | null;
        trial_claim_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_buckets: {
        id: string;
        kind: string;
        granted: Int64;
        expires_at: Timestamp | null;
        balance_projection: Int64;
        user_id: string | null;
        family_id: string | null;
        quota_period_id: string | null;
        order_id: string | null;
        reserved_projection: OptionalInsert<Int64>;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_ledger: {
        id: string;
        kind: string;
        delta: Int64;
        reserved_delta: Int64;
        recorded_at: Timestamp;
        idempotency_key: string;
        bucket_id: string;
        operation_id: string | null;
        compensates_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_transfers: {
        id: string;
        amount: Int64;
        status: string;
        accepted_at: Timestamp | null;
        expires_at: Timestamp;
        from_bucket_id: string;
        to_bucket_id: string;
        donor_id: string;
        recipient_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_reserve_consents: {
        id: string;
        accepted_at: Timestamp;
        actions: Int64;
        preview_hash: string;
        user_id: string;
        task_id: string;
        bucket_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    ai_safety_events: {
        id: string;
        kind: string;
        confidence: string | null;
        evidence: JsonValue;
        occurred_at: Timestamp;
        revoked_at: Timestamp | null;
        user_id: string;
        operation_id: string | null;
        rule_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_threads: {
        id: string;
        kind: string;
        created_at: OptionalInsert<Timestamp>;
        family_id: string | null;
        recipient_id: string | null;
        version: OptionalInsert<Int64>;
    };
    chat_messages: {
        id: string;
        body: string;
        sent_at: Timestamp;
        edited_at: Timestamp | null;
        removed_for_all_at: Timestamp | null;
        album_key: string | null;
        thread_id: string;
        author_id: string;
        reply_to_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_revisions: {
        id: string;
        body: string;
        revision: number;
        recorded_at: Timestamp;
        message_id: string;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_reactions: {
        id: string;
        reaction: string;
        message_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_receipts: {
        id: string;
        delivered_at: Timestamp | null;
        read_at: Timestamp | null;
        message_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_pins: {
        id: string;
        pinned_at: Timestamp;
        unpinned_at: Timestamp | null;
        message_id: string;
        actor_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    chat_drafts: {
        id: string;
        body: string;
        updated_at: Timestamp | null;
        thread_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    support_tickets: {
        id: string;
        public_number: string;
        category: string;
        status: string;
        subject: string;
        created_at: OptionalInsert<Timestamp>;
        closed_at: Timestamp | null;
        requester_id: string;
        assignee_id: string | null;
        thread_id: string | null;
        version: OptionalInsert<Int64>;
    };
    support_events: {
        id: string;
        kind: string;
        before_snapshot: JsonValue;
        after_snapshot: JsonValue;
        reason: string | null;
        recorded_at: Timestamp;
        ticket_id: string;
        actor_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    support_messages: {
        id: string;
        body: string;
        created_at: OptionalInsert<Timestamp>;
        internal: boolean;
        ticket_id: string;
        author_id: string;
        version: OptionalInsert<Int64>;
    };
    helper_applications: {
        id: string;
        name: string;
        contribution: string;
        availability: string;
        status: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    notification_preferences: {
        id: string;
        category: string;
        channel: string;
        enabled: boolean;
        quiet_hours: JsonValue;
        timezone: string;
        urgent_opt_in: boolean;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    push_subscriptions: {
        endpoint_hash: string;
        expiration_time: Timestamp | null;
        updated_at: OptionalInsert<Timestamp>;
        id: string;
        endpoint_encrypted: string;
        keys_encrypted: string;
        revoked_at: Timestamp | null;
        user_id: string;
        session_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    notifications: {
        id: string;
        category: string;
        priority: string;
        payload_minimized: JsonValue;
        dedup_key: string;
        available_at: Timestamp;
        read_at: Timestamp | null;
        fullscreen_seen_at: Timestamp | null;
        user_id: string;
        ownership_transfer_id: string | null;
        announcement_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    notification_deliveries: {
        id: string;
        channel: string;
        status: string;
        scheduled_at: Timestamp;
        sent_at: Timestamp | null;
        provider_ref: string | null;
        attempt_no: number;
        notification_id: string;
        campaign_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    announcements: {
        id: string;
        kind: string;
        revision: number;
        pages: JsonValue;
        status: string;
        publish_at: Timestamp | null;
        author_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    mail_campaigns: {
        id: string;
        kind: string;
        status: string;
        scheduled_at: Timestamp | null;
        audience_snapshot: JsonValue;
        test_result: JsonValue | null;
        announcement_id: string;
        created_by: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_publications: {
        id: string;
        recipe_id: string;
        published_at: Timestamp;
        unpublished_at: Timestamp | null;
        revision_id: string;
        decision_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_ratings: {
        id: string;
        value: number;
        confirmed_at: Timestamp;
        recipe_id: string;
        user_id: string;
        attempt_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recipe_comments: {
        id: string;
        body: string;
        edited_at: Timestamp | null;
        removed_at: Timestamp | null;
        recipe_id: string;
        author_id: string;
        attempt_id: string;
        reply_to_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    comment_revisions: {
        id: string;
        body: string;
        revision: number;
        recorded_at: Timestamp;
        comment_id: string;
        author_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    comment_reactions: {
        id: string;
        reaction: string;
        comment_id: string;
        user_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    author_follows: {
        removed_at: OptionalInsert<Timestamp | null>;
        id: string;
        created_at: OptionalInsert<Timestamp>;
        follower_id: string;
        author_id: string;
        version: OptionalInsert<Int64>;
    };
    recipe_bookmarks: {
        removed_at: OptionalInsert<Timestamp | null>;
        id: string;
        created_at: OptionalInsert<Timestamp>;
        user_id: string;
        recipe_id: string;
        version: OptionalInsert<Int64>;
    };
    achievement_rules: {
        title: string | null;
        description: string | null;
        icon_metadata: JsonValue | null;
        reputation_delta: OptionalInsert<number>;
        secret: OptionalInsert<boolean>;
        retired_at: Timestamp | null;
        published_release_id: string | null;
        id: string;
        code: string;
        revision: number;
        condition: JsonValue;
        category: string;
        enabled: boolean;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    achievement_awards: {
        achievement_key: string;
        id: string;
        awarded_at: Timestamp;
        revoked_at: Timestamp | null;
        evidence: JsonValue;
        user_id: string;
        rule_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    reputation_events: {
        id: string;
        delta: Int64;
        rule_version: string;
        reason: string;
        evidence: JsonValue;
        recorded_at: Timestamp;
        user_id: string;
        reverses_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    moderation_cases: {
        id: string;
        kind: string;
        status: string;
        reason: string;
        submitted_at: Timestamp;
        queue_priority: number;
        evidence: JsonValue;
        reporter_id: string | null;
        recipe_revision_id: string | null;
        catalog_proposal_revision_id: string | null;
        comment_id: string | null;
        asset_id: string | null;
        assigned_to: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    moderation_correspondence: {
        id: string;
        kind: string;
        body: string;
        created_at: OptionalInsert<Timestamp>;
        internal: boolean;
        idempotency_key: string;
        case_id: string;
        author_id: string;
        reply_to_id: string | null;
        version: OptionalInsert<Int64>;
    };
    moderation_claims: {
        id: string;
        claimed_at: Timestamp;
        lease_until: Timestamp;
        released_at: Timestamp | null;
        outcome: string | null;
        case_id: string;
        staff_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    moderation_decisions: {
        id: string;
        action: string;
        reason: string;
        decided_at: Timestamp;
        before_snapshot: JsonValue;
        after_snapshot: JsonValue;
        case_id: string;
        actor_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    sanctions: {
        category: OptionalInsert<string | null>;
        private_note: OptionalInsert<string | null>;
        id: string;
        scope: string;
        starts_at: Timestamp;
        ends_at: Timestamp | null;
        reason: string;
        revoked_at: Timestamp | null;
        rule_version: string;
        user_id: string;
        issued_by: string | null;
        case_id: string | null;
        safety_event_id: string | null;
        approved_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    appeals: {
        id: string;
        body: string;
        status: string;
        submitted_at: Timestamp;
        resolved_at: Timestamp | null;
        decision: JsonValue | null;
        user_id: string;
        sanction_id: string | null;
        moderation_decision_id: string | null;
        ticket_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_assets: {
        id: string;
        object_key: string;
        mime: string;
        size_bytes: Int64;
        checksum: string;
        status: string;
        alt_text: string | null;
        retention_class: string;
        uploader_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_variants: {
        id: string;
        kind: string;
        object_key: string;
        mime: string;
        size_bytes: Int64;
        width: number | null;
        height: number | null;
        duration: number | null;
        asset_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    media_processing_runs: {
        id: string;
        kind: string;
        status: string;
        provider: string | null;
        policy_version: string;
        result: JsonValue | null;
        created_at: OptionalInsert<Timestamp>;
        asset_id: string;
        job_id: string | null;
        version: OptionalInsert<Int64>;
    };
    media_links: {
        moderation_state: OptionalInsert<'visible' | 'hidden'>;
        moderation_reason: string | null;
        moderated_at: Timestamp | null;
        moderated_by: string | null;
        id: string;
        position: number;
        slot: string;
        asset_id: string;
        receipt_id: string | null;
        note_id: string | null;
        recipe_revision_id: string | null;
        diary_entry_id: string | null;
        chat_message_id: string | null;
        support_message_id: string | null;
        comment_id: string | null;
        catalog_proposal_id: string | null;
        announcement_id: string | null;
        product_id: string | null;
        batch_id: string | null;
        avatar_user_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recognition_jobs: {
        intake_id: string | null;
        id: string;
        kind: string;
        status: string;
        provider_policy: string;
        external_consent_at: Timestamp | null;
        result_snapshot: JsonValue | null;
        user_id: string;
        scope_id: string;
        receipt_id: string | null;
        proposal_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recognition_sources: {
        id: string;
        slot: string;
        source_url: string | null;
        captured_at: Timestamp | null;
        job_id: string;
        asset_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    recognition_fields: {
        id: string;
        path: string;
        raw_value: JsonValue;
        confidence: string | null;
        reviewed_value: JsonValue | null;
        reviewed_at: Timestamp | null;
        conflict: boolean;
        job_id: string;
        source_id: string | null;
        reviewed_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    import_jobs: {
        id: string;
        format: string;
        status: string;
        input_hash: string;
        preview: JsonValue;
        commit_policy: string;
        user_id: string;
        scope_id: string;
        asset_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    import_sheets: {
        id: string;
        source_key: string;
        name: string;
        position: number;
        header_row: number | null;
        mapping: JsonValue;
        selected: boolean;
        job_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    import_rows: {
        id: string;
        row_number: number;
        raw: JsonValue;
        normalized: JsonValue;
        errors: JsonValue;
        status: string;
        sheet_id: string;
        operation_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    export_jobs: {
        idempotency_key: string | null;
        id: string;
        kind: string;
        format: string;
        period: string;
        status: string;
        manifest: JsonValue;
        requested_at: Timestamp;
        expires_at: Timestamp | null;
        user_id: string;
        scope_id: string | null;
        file_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    audit_events: {
        id: string;
        action: string;
        target_type: string;
        target_id: string;
        effective_at: Timestamp;
        recorded_at: Timestamp;
        reason: string | null;
        before_redacted: JsonValue | null;
        after_redacted: JsonValue | null;
        request_id: string;
        actor_id: string | null;
        scope_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    compensation_requests: {
        id: string;
        mode: string;
        status: string;
        preview: JsonValue;
        reason: string;
        applied_at: Timestamp | null;
        requested_by: string;
        scope_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    compensation_items: {
        id: string;
        status: string;
        dependency_snapshot: JsonValue;
        result: JsonValue;
        request_id: string;
        source_event_id: string;
        result_event_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    idempotency_records: {
        id: string;
        operation: string;
        target_binding: string;
        key: string;
        request_hash: string;
        status: string;
        response_snapshot: JsonValue | null;
        expires_at: Timestamp;
        user_id: string | null;
        scope_id: string | null;
        actor_namespace: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    outbox_events: {
        id: string;
        type: string;
        payload_minimized: JsonValue;
        occurred_at: Timestamp;
        published_at: Timestamp | null;
        attempts: number;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    background_jobs: {
        id: string;
        kind: string;
        status: string;
        run_at: Timestamp;
        lease_until: Timestamp | null;
        dedup_key: string;
        payload_minimized: JsonValue;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    job_attempts: {
        id: string;
        attempt_no: number;
        started_at: Timestamp;
        finished_at: Timestamp | null;
        error_redacted: JsonValue | null;
        job_id: string;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    sync_conflicts: {
        id: string;
        entity_type: string;
        entity_id: string;
        base_version: Int64;
        server_snapshot: JsonValue;
        client_snapshot: JsonValue;
        status: string;
        user_id: string;
        scope_id: string;
        idempotency_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    user_hidden_objects: {
        id: string;
        hidden_at: Timestamp;
        user_id: string;
        note_id: string | null;
        batch_id: string | null;
        recipe_id: string | null;
        chat_message_id: string | null;
        comment_id: string | null;
        receipt_id: string | null;
        purchase_id: string | null;
        plan_id: string | null;
        membership_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    feature_rule_versions: {
        id: string;
        key: string;
        version: Int64;
        enabled: boolean;
        rules: JsonValue;
        effective_at: Timestamp;
        changed_by: string;
        created_at: OptionalInsert<Timestamp>;
    };
    legal_requests: {
        idempotency_key: string | null;
        requested_at: OptionalInsert<Timestamp>;
        cancel_until: Timestamp | null;
        cancelled_at: Timestamp | null;
        finalization_not_before: Timestamp | null;
        policy_version: string | null;
        blocker_snapshot: OptionalInsert<JsonValue>;
        id: string;
        kind: string;
        status: string;
        scope_snapshot: JsonValue;
        retention_basis: JsonValue;
        approved_at: Timestamp | null;
        executed_at: Timestamp | null;
        user_id: string;
        handled_by: string | null;
        export_id: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
    legal_request_steps: {
        id: string;
        kind: string;
        status: string;
        evidence: JsonValue;
        completed_at: Timestamp | null;
        request_id: string;
        approved_by: string | null;
        created_at: OptionalInsert<Timestamp>;
        version: OptionalInsert<Int64>;
    };
}
