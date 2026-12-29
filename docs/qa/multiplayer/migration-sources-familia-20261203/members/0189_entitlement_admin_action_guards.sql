-- Keep human intent separate from financial refresh and natural expiry.
CREATE FUNCTION members.guard_entitlement_admin_action()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
DECLARE prior_action members.entitlement_admin_actions%ROWTYPE;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'Recorded administrative intent is immutable'
      USING ERRCODE='23514', CONSTRAINT='entitlement_admin_action_immutable';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:' || NEW.owner_id::text,0));
  IF EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.owner_id) THEN
    RAISE EXCEPTION 'Deleted owner cannot acquire new administrative authority'
      USING ERRCODE='23514', CONSTRAINT='entitlement_admin_owner_fenced';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM members.entitlements AS e WHERE e.id=NEW.entitlement_id
      AND ROW(e.user_id,e.product_id,e.source_kind::text,e.source_id,e.version,e.status::text,e.expires_at,e.revoked_at)
        IS NOT DISTINCT FROM ROW(NEW.owner_id,NEW.product_id,NEW.source_kind,NEW.source_id,
          NEW.resulting_version,NEW.resulting_status,NEW.resulting_expires_at,NEW.resulting_revoked_at)
  ) THEN
    RAISE EXCEPTION 'Administrative action must match its actual entitlement mutation'
      USING ERRCODE='23514', CONSTRAINT='entitlement_admin_action_state';
  END IF;
  SELECT * INTO prior_action FROM members.entitlement_admin_actions
    WHERE entitlement_id=NEW.entitlement_id ORDER BY resulting_version DESC LIMIT 1;
  IF FOUND AND (
    prior_action.resulting_version >= NEW.resulting_version OR prior_action.effective_at > NEW.effective_at
    OR (prior_action.resulting_version=NEW.previous_version AND
      ROW(prior_action.resulting_status,prior_action.resulting_expires_at,prior_action.resulting_revoked_at)
        IS DISTINCT FROM ROW(NEW.previous_status,NEW.previous_expires_at,NEW.previous_revoked_at))
  ) THEN
    RAISE EXCEPTION 'Administrative intent cannot move backwards or rewrite its prior state'
      USING ERRCODE='23514', CONSTRAINT='entitlement_admin_action_order';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER entitlement_admin_action_guard
BEFORE INSERT OR UPDATE OR DELETE ON members.entitlement_admin_actions
FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_admin_action();
