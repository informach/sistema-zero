-- Scheduling metadata is not financial authority. Preserve its received identity and
-- source ownership so a retry/old worker cannot silently retarget a notification.
CREATE FUNCTION members.guard_financial_notification_source() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND ROW(NEW.source_kind,NEW.source_id,NEW.consumer_id,NEW.created_at)
      IS DISTINCT FROM ROW(OLD.source_kind,OLD.source_id,OLD.consumer_id,OLD.created_at))
     OR octet_length(NEW.consumer_id) <> length(NEW.consumer_id) THEN
    RAISE EXCEPTION 'Financial notification source identity is immutable'
      USING ERRCODE='23514', CONSTRAINT='financial_notification_source_identity_guard';
  END IF;
  IF NEW.event_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM members.financial_source_notifications n
    WHERE n.event_id=NEW.event_id AND n.source_kind=NEW.source_kind
      AND n.source_id=NEW.source_id AND n.consumer_id=NEW.consumer_id AND n.state='pending'
  ) THEN
    RAISE EXCEPTION 'Financial notification lease does not belong to this pending source'
      USING ERRCODE='23514', CONSTRAINT='financial_notification_source_lease_guard';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER financial_notification_source_identity
BEFORE INSERT OR UPDATE ON members.financial_notification_sources
FOR EACH ROW EXECUTE FUNCTION members.guard_financial_notification_source();
--> statement-breakpoint
CREATE FUNCTION members.guard_financial_notification_identity() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF octet_length(NEW.consumer_id) <> length(NEW.consumer_id)
    OR (TG_OP='UPDATE' AND (
      ROW(NEW.event_id,NEW.source_kind,NEW.source_id,NEW.consumer_id,NEW.source_version,NEW.snapshot_hash,NEW.received_at)
        IS DISTINCT FROM ROW(OLD.event_id,OLD.source_kind,OLD.source_id,OLD.consumer_id,OLD.source_version,OLD.snapshot_hash,OLD.received_at)
      OR NEW.attempts<OLD.attempts OR NEW.updated_at<OLD.updated_at
      OR (OLD.state='completed' AND NEW IS DISTINCT FROM OLD)
    )) THEN
    RAISE EXCEPTION 'Financial notification received identity and completion are immutable'
      USING ERRCODE='23514', CONSTRAINT='financial_notification_identity_guard';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER financial_notification_received_identity
BEFORE INSERT OR UPDATE ON members.financial_source_notifications
FOR EACH ROW EXECUTE FUNCTION members.guard_financial_notification_identity();
