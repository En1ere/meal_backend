-- Staff-bound media reservations and link-local moderation.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE meal.media_upload_reservations
  ADD COLUMN staff_context boolean NOT NULL DEFAULT false,
  ADD COLUMN governed_resource_type varchar(32),
  ADD COLUMN governed_resource_key varchar(200);

ALTER TABLE meal.media_upload_reservations DROP CONSTRAINT ck_media_reservation_target_binding;
ALTER TABLE meal.media_upload_reservations DROP CONSTRAINT media_upload_reservations_purpose_check;
ALTER TABLE meal.media_upload_reservations ADD CONSTRAINT media_upload_reservations_purpose_check CHECK (purpose IN (
  'diary_photo','support_attachment','allergen_icon','governed_icon','receipt_source','inventory_source',
  'export_file','billing_document','community_media','profile_avatar'
));
ALTER TABLE meal.media_asset_bindings DROP CONSTRAINT media_asset_bindings_purpose_check;
ALTER TABLE meal.media_asset_bindings ADD CONSTRAINT media_asset_bindings_purpose_check CHECK (purpose IN (
  'diary_photo','support_attachment','allergen_icon','governed_icon','receipt_source','inventory_source',
  'export_file','billing_document','community_media','profile_avatar'
));

ALTER TABLE meal.media_upload_reservations ADD CONSTRAINT ck_media_reservation_target_binding CHECK (
  (target_binding_version=0
    AND num_nonnulls(intake_id,diary_entry_id,support_message_id,avatar_user_id,governed_resource_key)=0
    AND governed_resource_type IS NULL AND target_slot IS NULL AND target_position IS NULL AND NOT staff_context)
  OR
  (target_binding_version=1 AND (
    (purpose IN ('receipt_source','inventory_source') AND intake_id IS NOT NULL
      AND num_nonnulls(diary_entry_id,support_message_id,avatar_user_id,governed_resource_key)=0 AND governed_resource_type IS NULL)
    OR (purpose='diary_photo' AND diary_entry_id IS NOT NULL
      AND num_nonnulls(intake_id,support_message_id,avatar_user_id,governed_resource_key)=0 AND governed_resource_type IS NULL)
    OR (purpose='support_attachment' AND support_message_id IS NOT NULL
      AND num_nonnulls(intake_id,diary_entry_id,avatar_user_id,governed_resource_key)=0 AND governed_resource_type IS NULL)
    OR (purpose='profile_avatar' AND avatar_user_id IS NOT NULL
      AND num_nonnulls(intake_id,diary_entry_id,support_message_id,governed_resource_key)=0 AND governed_resource_type IS NULL)
    OR (purpose IN ('allergen_icon','governed_icon') AND governed_resource_key IS NOT NULL
      AND governed_resource_type IN ('allergen','category','tag','achievement')
      AND num_nonnulls(intake_id,diary_entry_id,support_message_id,avatar_user_id)=0 AND staff_context)
    OR (purpose IN ('export_file','billing_document','community_media')
      AND num_nonnulls(intake_id,diary_entry_id,support_message_id,avatar_user_id,governed_resource_key)=0
      AND governed_resource_type IS NULL)
  ) AND target_slot IS NOT NULL AND btrim(target_slot)<>'' AND target_position BETWEEN 0 AND 99)
);

ALTER TABLE meal.media_upload_reservations DROP CONSTRAINT ck_media_reservation_bound_images;
ALTER TABLE meal.media_upload_reservations ADD CONSTRAINT ck_media_reservation_bound_images CHECK (
  target_binding_version=0 OR (
    (purpose IN ('allergen_icon','governed_icon') AND declared_mime IN ('image/png','image/webp')
      AND declared_size<=1048576)
    OR (purpose NOT IN ('allergen_icon','governed_icon')
      AND (num_nonnulls(intake_id,diary_entry_id,support_message_id,avatar_user_id)=0
        OR (declared_mime IN ('image/jpeg','image/png','image/webp')
          AND declared_size<=CASE WHEN purpose='profile_avatar' THEN 5242880 ELSE 10485760 END)))
  )
);

CREATE OR REPLACE FUNCTION meal.protect_media_upload_reservation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.asset_id IS DISTINCT FROM OLD.asset_id OR NEW.uploader_id IS DISTINCT FROM OLD.uploader_id
     OR NEW.purpose IS DISTINCT FROM OLD.purpose OR NEW.file_name IS DISTINCT FROM OLD.file_name
     OR NEW.declared_mime IS DISTINCT FROM OLD.declared_mime OR NEW.declared_size IS DISTINCT FROM OLD.declared_size
     OR NEW.retention_class IS DISTINCT FROM OLD.retention_class OR NEW.object_key IS DISTINCT FROM OLD.object_key
     OR NEW.request_hash IS DISTINCT FROM OLD.request_hash OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
     OR NEW.access_key_id IS DISTINCT FROM OLD.access_key_id OR NEW.token_nonce IS DISTINCT FROM OLD.token_nonce
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.target_binding_version IS DISTINCT FROM OLD.target_binding_version OR NEW.intake_id IS DISTINCT FROM OLD.intake_id
     OR NEW.diary_entry_id IS DISTINCT FROM OLD.diary_entry_id OR NEW.support_message_id IS DISTINCT FROM OLD.support_message_id
     OR NEW.avatar_user_id IS DISTINCT FROM OLD.avatar_user_id OR NEW.target_slot IS DISTINCT FROM OLD.target_slot
     OR NEW.target_position IS DISTINCT FROM OLD.target_position OR NEW.staff_context IS DISTINCT FROM OLD.staff_context
     OR NEW.governed_resource_type IS DISTINCT FROM OLD.governed_resource_type
     OR NEW.governed_resource_key IS DISTINCT FROM OLD.governed_resource_key THEN
    RAISE EXCEPTION 'media upload reservation identity is immutable' USING ERRCODE='23514';
  END IF;
  IF NOT (NEW.state=OLD.state
    OR (OLD.state='reserved' AND NEW.state IN ('uploading','expired','failed','deleted'))
    OR (OLD.state='uploading' AND NEW.state IN ('quarantined','expired','failed','deleted'))
    OR (OLD.state IN ('quarantined','expired','failed') AND NEW.state='deleted')) THEN
    RAISE EXCEPTION 'invalid media upload reservation transition % -> %',OLD.state,NEW.state USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION meal.check_media_reservation_target() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  reservation meal.media_upload_reservations%ROWTYPE;
  target_asset uuid := COALESCE(NEW.asset_id,OLD.asset_id);
  matching_links integer; all_links integer; matching_sources integer; all_sources integer;
BEGIN
  SELECT * INTO reservation FROM meal.media_upload_reservations WHERE asset_id=target_asset;
  IF NOT FOUND OR reservation.target_binding_version=0 THEN RETURN NULL; END IF;
  IF reservation.intake_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM meal.media_intakes i
    WHERE i.id=reservation.intake_id AND i.user_id=reservation.uploader_id
      AND ((reservation.purpose='receipt_source' AND i.kind='receipt_photo')
        OR (reservation.purpose='inventory_source' AND i.kind='inventory_scan'))) THEN
    RAISE EXCEPTION 'media intake target does not match reservation' USING ERRCODE='23514'; END IF;
  IF reservation.diary_entry_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM meal.diary_entries d
    WHERE d.id=reservation.diary_entry_id AND d.owner_id=reservation.uploader_id) THEN
    RAISE EXCEPTION 'media diary target does not match reservation' USING ERRCODE='23514'; END IF;
  IF reservation.support_message_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM meal.support_messages m JOIN meal.support_tickets t ON t.id=m.ticket_id
    WHERE m.id=reservation.support_message_id AND (
      (NOT reservation.staff_context AND m.author_id=reservation.uploader_id
        AND m.internal=false AND t.requester_id=reservation.uploader_id)
      OR (reservation.staff_context AND EXISTS(SELECT 1 FROM meal.staff_role_assignments r
        WHERE r.user_id=reservation.uploader_id AND r.role IN ('admin','moderator') AND r.revoked_at IS NULL)))) THEN
    RAISE EXCEPTION 'media support target does not match reservation' USING ERRCODE='23514'; END IF;
  IF reservation.avatar_user_id IS NOT NULL AND reservation.avatar_user_id<>reservation.uploader_id THEN
    RAISE EXCEPTION 'media avatar target does not match reservation' USING ERRCODE='23514'; END IF;
  IF reservation.governed_resource_key IS NOT NULL AND NOT reservation.staff_context THEN
    RAISE EXCEPTION 'governed media requires staff context' USING ERRCODE='23514'; END IF;

  SELECT count(*)::integer INTO all_links FROM meal.media_links WHERE asset_id=target_asset;
  SELECT count(*)::integer INTO matching_links FROM meal.media_links l WHERE l.asset_id=target_asset
    AND l.slot=reservation.target_slot AND l.position=reservation.target_position
    AND l.receipt_id IS NULL AND l.note_id IS NULL AND l.recipe_revision_id IS NULL
    AND l.chat_message_id IS NULL AND l.comment_id IS NULL AND l.catalog_proposal_id IS NULL
    AND l.announcement_id IS NULL AND l.product_id IS NULL AND l.batch_id IS NULL
    AND l.diary_entry_id IS NOT DISTINCT FROM reservation.diary_entry_id
    AND l.support_message_id IS NOT DISTINCT FROM reservation.support_message_id
    AND l.avatar_user_id IS NOT DISTINCT FROM reservation.avatar_user_id;
  SELECT count(*)::integer INTO all_sources FROM meal.media_intake_sources s WHERE s.asset_id=target_asset;
  SELECT count(*)::integer INTO matching_sources FROM meal.media_intake_sources s WHERE s.asset_id=target_asset
    AND s.intake_id=reservation.intake_id AND s.slot=reservation.target_slot AND s.position=reservation.target_position;
  IF reservation.intake_id IS NOT NULL THEN
    IF all_links<>0 THEN RAISE EXCEPTION 'intake media must bind through its intake' USING ERRCODE='23514'; END IF;
    IF reservation.state IN ('quarantined','deleted') AND (all_sources<>1 OR matching_sources<>1) THEN
      RAISE EXCEPTION 'completed intake reservation requires one exact source' USING ERRCODE='23514';
    ELSIF reservation.state NOT IN ('quarantined','deleted') AND all_sources<>0 THEN
      RAISE EXCEPTION 'media intake source exists before completion' USING ERRCODE='23514'; END IF;
  ELSIF reservation.diary_entry_id IS NOT NULL OR reservation.support_message_id IS NOT NULL
     OR reservation.avatar_user_id IS NOT NULL THEN
    IF reservation.state IN ('quarantined','deleted') AND (all_links<>1 OR matching_links<>1) THEN
      RAISE EXCEPTION 'completed media reservation requires one exact domain link' USING ERRCODE='23514';
    ELSIF reservation.state NOT IN ('quarantined','deleted') AND all_links<>0 THEN
      RAISE EXCEPTION 'media link exists before durable upload completion' USING ERRCODE='23514'; END IF;
  ELSIF reservation.governed_resource_key IS NOT NULL AND all_links<>0 THEN
    RAISE EXCEPTION 'governed media must not bind through generic media links' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;

ALTER TABLE meal.media_links
  ADD COLUMN moderation_state varchar(16) NOT NULL DEFAULT 'visible' CHECK (moderation_state IN ('visible','hidden')),
  ADD COLUMN moderation_reason varchar(500),
  ADD COLUMN moderated_at timestamptz,
  ADD COLUMN moderated_by uuid REFERENCES meal.users(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT ck_media_link_moderation CHECK (
    (moderation_state='visible' AND moderation_reason IS NULL AND moderated_at IS NULL AND moderated_by IS NULL)
    OR (moderation_state='hidden' AND moderation_reason IS NOT NULL AND btrim(moderation_reason)<>''
      AND moderated_at IS NOT NULL AND moderated_by IS NOT NULL)
  );

CREATE OR REPLACE FUNCTION meal.protect_bound_media_link() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_asset uuid := COALESCE(NEW.asset_id,OLD.asset_id);
BEGIN
  IF EXISTS (SELECT 1 FROM meal.media_upload_reservations r WHERE r.asset_id=target_asset
             AND r.target_binding_version=1
             AND num_nonnulls(r.diary_entry_id,r.support_message_id,r.avatar_user_id)=1) THEN
    IF TG_OP='DELETE' THEN RAISE EXCEPTION 'bound media link is append-only' USING ERRCODE='23514'; END IF;
    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.position IS DISTINCT FROM OLD.position OR NEW.slot IS DISTINCT FROM OLD.slot
       OR NEW.asset_id IS DISTINCT FROM OLD.asset_id OR NEW.receipt_id IS DISTINCT FROM OLD.receipt_id
       OR NEW.note_id IS DISTINCT FROM OLD.note_id OR NEW.recipe_revision_id IS DISTINCT FROM OLD.recipe_revision_id
       OR NEW.diary_entry_id IS DISTINCT FROM OLD.diary_entry_id OR NEW.chat_message_id IS DISTINCT FROM OLD.chat_message_id
       OR NEW.support_message_id IS DISTINCT FROM OLD.support_message_id OR NEW.comment_id IS DISTINCT FROM OLD.comment_id
       OR NEW.catalog_proposal_id IS DISTINCT FROM OLD.catalog_proposal_id
       OR NEW.announcement_id IS DISTINCT FROM OLD.announcement_id OR NEW.product_id IS DISTINCT FROM OLD.product_id
       OR NEW.batch_id IS DISTINCT FROM OLD.batch_id OR NEW.avatar_user_id IS DISTINCT FROM OLD.avatar_user_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'bound media link identity is immutable' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TABLE meal.media_worker_heartbeats (
  worker_kind varchar(32) PRIMARY KEY CHECK (worker_kind IN ('image_cdr','malware_scanner')),
  owner_id varchar(64) NOT NULL CHECK (owner_id ~ '^[a-z][a-z0-9-]{2,63}$'),
  state varchar(16) NOT NULL CHECK (state IN ('ok','degraded')),
  observed_at timestamptz NOT NULL,
  version bigint NOT NULL DEFAULT 1 CHECK (version>0)
);

CREATE INDEX ix_media_reservation_governed_resource
  ON meal.media_upload_reservations(governed_resource_type,governed_resource_key,state,asset_id)
  WHERE governed_resource_key IS NOT NULL;
CREATE INDEX ix_media_links_support_moderation
  ON meal.media_links(support_message_id,moderation_state,position,id) WHERE support_message_id IS NOT NULL;

COMMENT ON COLUMN meal.media_upload_reservations.staff_context IS
  'True only for a reservation authorized by a current admin session; never inferred from a browser field.';
COMMENT ON COLUMN meal.media_links.moderation_state IS
  'Link-local visibility. Hiding a support attachment does not delete or mutate the shared encrypted asset.';
