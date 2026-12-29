-- A registered financial source may only be changed by its current receiver or a recorded admin action.
-- Read only head metadata. A 2 MiB snapshot must not be decompressed for every delivered item.
CREATE FUNCTION members.financial_head_for_entitlement(_kind text,_id text)
RETURNS TABLE(source_kind text,source_id uuid,account_id uuid,event_id uuid,source_version bigint,input_hash text,deletion_fenced_at timestamptz)
LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $$
BEGIN
  IF _kind NOT IN ('payment','subscription') OR _id IS NULL
      OR _id !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN
    RETURN;
  END IF;
  RETURN QUERY SELECT h.source_kind,h.source_id,h.account_id,h.event_id,h.source_version,h.input_hash,h.deletion_fenced_at
    FROM members.financial_entitlement_source_heads AS h WHERE h.source_kind=_kind AND h.source_id=_id::uuid;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION members.same_entitlement_definition(_a members.entitlements,_b members.entitlements)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
  SELECT ROW((_a).id,(_a).user_id,(_a).product_id,(_a).product_kind,(_a).access_type,(_a).course_ref,
    (_a).offer_id,(_a).snapshot,(_a).source_kind,(_a).source_id,(_a).subscription_id,(_a).granted_at,
    (_a).idempotency_key,(_a).created_at)
  IS NOT DISTINCT FROM ROW((_b).id,(_b).user_id,(_b).product_id,(_b).product_kind,(_b).access_type,(_b).course_ref,
    (_b).offer_id,(_b).snapshot,(_b).source_kind,(_b).source_id,(_b).subscription_id,(_b).granted_at,
    (_b).idempotency_key,(_b).created_at);
$$;
--> statement-breakpoint
CREATE FUNCTION members.is_natural_entitlement_expiration(_old members.entitlements,_new members.entitlements)
RETURNS boolean LANGUAGE sql VOLATILE SET search_path=pg_catalog AS $$
  SELECT COALESCE(members.same_entitlement_definition(_old,_new)
    AND (_new).version::bigint=(_old).version::bigint+1
    AND (_old).status='active' AND (_new).status='expired'
    AND (_old).expires_at IS NOT NULL AND (_old).expires_at<=clock_timestamp()
    AND (_new).expires_at IS NOT DISTINCT FROM (_old).expires_at
    AND (_new).revoked_at IS NOT DISTINCT FROM (_old).revoked_at,false);
$$;
--> statement-breakpoint
CREATE FUNCTION members.guard_financial_entitlement_writer()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE head record;
BEGIN
  IF TG_OP='INSERT' THEN
    SELECT * INTO head FROM members.financial_head_for_entitlement(NEW.source_kind::text,NEW.source_id);
  ELSE
    SELECT * INTO head FROM members.financial_head_for_entitlement(OLD.source_kind::text,OLD.source_id);
    IF TG_OP='UPDATE' AND head.account_id IS NULL THEN
      SELECT * INTO head FROM members.financial_head_for_entitlement(NEW.source_kind::text,NEW.source_id);
    END IF;
  END IF;
  IF head.account_id IS NULL THEN
    IF TG_OP='DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP='DELETE' THEN
    IF EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id=head.account_id) THEN RETURN OLD; END IF;
    RAISE EXCEPTION 'Financial source history requires the owner deletion fence'
      USING ERRCODE='23514',CONSTRAINT='financial_entitlement_delete_fenced';
  END IF;
  IF TG_OP='UPDATE' AND (NOT members.same_entitlement_definition(OLD,NEW)
      OR NEW.version::bigint<>OLD.version::bigint+1) THEN
    RAISE EXCEPTION 'Financial entitlement identity and version are immutable'
      USING ERRCODE='23514',CONSTRAINT='financial_entitlement_identity';
  END IF;
  -- Natural expiration only reduces access at an already recorded, elapsed deadline.
  IF TG_OP='UPDATE' AND members.is_natural_entitlement_expiration(OLD,NEW) THEN RETURN NEW; END IF;
  IF NEW.user_id<>head.account_id OR head.deletion_fenced_at IS NOT NULL
      OR EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id=head.account_id) THEN
    RAISE EXCEPTION 'Financial entitlement owner is fenced or mismatched'
      USING ERRCODE='23514',CONSTRAINT='financial_entitlement_owner';
  END IF;
  IF NULLIF(current_setting('members.financial_source_event_id',true),'')=head.event_id::text
      OR NULLIF(current_setting('members.entitlement_admin_action_id',true),'') IS NOT NULL THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Financial source requires its verified writer'
    USING ERRCODE='23514',CONSTRAINT='financial_writer_required';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER financial_entitlement_writer_guard
BEFORE INSERT OR UPDATE OR DELETE ON members.entitlements
FOR EACH ROW EXECUTE FUNCTION members.guard_financial_entitlement_writer();
--> statement-breakpoint
CREATE FUNCTION members.require_financial_entitlement_writer_receipt()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE head record; financial_event text; admin_action text;
BEGIN
  SELECT * INTO head FROM members.financial_head_for_entitlement(NEW.source_kind::text,NEW.source_id);
  IF head.account_id IS NULL THEN RETURN NULL; END IF;
  IF TG_OP='UPDATE' AND members.is_natural_entitlement_expiration(OLD,NEW) THEN RETURN NULL; END IF;
  financial_event:=NULLIF(current_setting('members.financial_source_event_id',true),'');
  admin_action:=NULLIF(current_setting('members.entitlement_admin_action_id',true),'');
  IF NEW.user_id<>head.account_id OR head.deletion_fenced_at IS NOT NULL
      OR EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id=head.account_id) THEN
    RAISE EXCEPTION 'Financial entitlement owner is fenced or mismatched'
      USING ERRCODE='23514',CONSTRAINT='financial_entitlement_owner';
  END IF;
  IF financial_event=head.event_id::text THEN
    IF NOT EXISTS (SELECT 1 FROM members.hosting_inbox AS receipt
        WHERE receipt.event_id=head.event_id AND receipt.source='payments.entitlement-source'
          AND receipt.aggregate_id=head.source_kind || ':' || head.source_id::text
          AND receipt.source_version=head.source_version AND receipt.payload_hash=head.input_hash
          AND receipt.processed_at IS NOT NULL AND receipt.outcome='applied') THEN
      RAISE EXCEPTION 'Financial writer must commit with its applied receipt'
        USING ERRCODE='23514',CONSTRAINT='financial_writer_receipt_missing';
    END IF;
    RETURN NULL;
  END IF;
  IF admin_action IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM members.entitlement_admin_actions AS action
        WHERE action.id::text=admin_action AND action.entitlement_id=NEW.id
          AND ROW(action.owner_id,action.product_id,action.source_kind,action.source_id,
            action.resulting_version,action.resulting_status,action.resulting_expires_at,action.resulting_revoked_at)
          IS NOT DISTINCT FROM ROW(NEW.user_id,NEW.product_id,NEW.source_kind::text,NEW.source_id,
            NEW.version,NEW.status::text,NEW.expires_at,NEW.revoked_at)) THEN
      RAISE EXCEPTION 'Administrative writer must commit with its actual matching action'
        USING ERRCODE='23514',CONSTRAINT='financial_admin_receipt_missing';
    END IF;
    RETURN NULL;
  END IF;
  RAISE EXCEPTION 'Financial source requires its verified writer'
    USING ERRCODE='23514',CONSTRAINT='financial_writer_required';
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER financial_entitlement_writer_receipt
AFTER INSERT OR UPDATE ON members.entitlements
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION members.require_financial_entitlement_writer_receipt();
