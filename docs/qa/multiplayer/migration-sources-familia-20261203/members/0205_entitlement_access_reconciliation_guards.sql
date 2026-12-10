-- Bookkeeping refers to the current business head without making the physical CAS a new authority.
ALTER TABLE members.entitlement_access_reconciliations ALTER CONSTRAINT entitlement_access_reconciliation_head_fk DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
CREATE FUNCTION members.entitlement_access_reconciliation_state(_record members.entitlement_access_reconciliations)
RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog AS $$
  SELECT jsonb_build_object('version',(_record).record_version,'entitlementId',(_record).entitlement_id,
    'accountId',(_record).account_id,'productId',(_record).product_id,
    'source',jsonb_build_object('kind',(_record).source_kind,'id',(_record).source_id),
    'entitlementVersion',(_record).entitlement_version,'status',(_record).status,
    'expiresAt',to_char((_record).expires_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'revokedAt',to_char((_record).revoked_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'originalSnapshotHash',(_record).original_snapshot_hash,
    'access',jsonb_build_object('revision',(_record).access_revision,'snapshotHash',(_record).access_snapshot_hash));
$$;
--> statement-breakpoint
CREATE FUNCTION members.guard_entitlement_access_reconciliation() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; head members.entitlement_access_heads%ROWTYPE; expected_hash text;
BEGIN
  IF TG_OP='DELETE' THEN
    IF NOT EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.account_id) THEN
      RAISE EXCEPTION 'Access reconciliation requires terminal deletion authority' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_retained';
    END IF;
    RETURN OLD;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  SELECT * INTO item FROM members.entitlements WHERE id=NEW.entitlement_id AND user_id=NEW.account_id FOR UPDATE;
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id;
  IF item.id IS NULL OR head.entitlement_id IS NULL OR EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id)
    OR ROW(NEW.account_id,NEW.product_id,NEW.source_kind,NEW.source_id::text,NEW.entitlement_version,NEW.status,NEW.expires_at,NEW.revoked_at)
      IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,item.version,item.status::text,item.expires_at,item.revoked_at)
    OR ROW(NEW.account_id,NEW.product_id,NEW.original_snapshot_hash,NEW.access_revision,NEW.access_snapshot_hash)
      IS DISTINCT FROM ROW(head.account_id,head.product_id,head.original_snapshot_hash,head.revision,head.snapshot_hash)
    OR NEW.original_snapshot_hash<>members.entitlement_access_digest(item.snapshot)
    OR NEW.recorded_at<head.updated_at THEN
    RAISE EXCEPTION 'Reconciliation must observe the real row and current head' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_actual';
  END IF;
  expected_hash:=members.entitlement_access_digest(jsonb_build_array('members.entitlement-access-reconciliation',1,members.entitlement_access_reconciliation_state(NEW)));
  IF NEW.state_hash<>expected_hash THEN
    RAISE EXCEPTION 'Reconciliation state fingerprint is inconsistent' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_hash';
  END IF;
  IF TG_OP='UPDATE' AND (
    ROW(NEW.entitlement_id,NEW.record_version,NEW.account_id,NEW.product_id,NEW.source_kind,NEW.source_id,NEW.original_snapshot_hash)
      IS DISTINCT FROM ROW(OLD.entitlement_id,OLD.record_version,OLD.account_id,OLD.product_id,OLD.source_kind,OLD.source_id,OLD.original_snapshot_hash)
    OR NEW.entitlement_version<OLD.entitlement_version OR NEW.access_revision<OLD.access_revision OR NEW.recorded_at<OLD.recorded_at) THEN
    RAISE EXCEPTION 'Reconciliation identity and watermarks cannot regress' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_sequence';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_access_reconciliation_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.entitlement_access_reconciliations FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_access_reconciliation();
--> statement-breakpoint
-- Resolve physical subscription visitor receipts through their explicit original parent.
CREATE FUNCTION members.financial_head_for_entitlement_receipt(_item members.entitlements)
RETURNS TABLE(source_kind text,source_id uuid,account_id uuid,event_id uuid,source_version bigint,input_hash text,deletion_fenced_at timestamptz)
LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $$
DECLARE access_head members.entitlement_access_heads%ROWTYPE; parts text[]; kind text; identity text;
BEGIN
  SELECT * INTO access_head FROM members.entitlement_access_heads WHERE entitlement_id=(_item).id;
  IF access_head.entitlement_id IS NOT NULL THEN
    kind:=access_head.source_kind; identity:=access_head.source_id::text;
  ELSE
    parts:=string_to_array((_item).idempotency_key,':');
    IF (_item).source_kind::text='payment' AND (_item).product_id='00000000-0000-0000-0000-000000000002'::uuid
      AND cardinality(parts)=3 AND parts[1]='subscription-visitor' AND parts[3]=(_item).product_id::text
      AND parts[2] ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN
      kind:='subscription'; identity:=parts[2];
    ELSE kind:=(_item).source_kind::text; identity:=(_item).source_id;
    END IF;
  END IF;
  RETURN QUERY SELECT * FROM members.financial_head_for_entitlement(kind,identity);
END $$;
--> statement-breakpoint
CREATE FUNCTION members.assert_entitlement_access_reconciled(_id uuid,_allow_natural boolean)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; head members.entitlement_access_heads%ROWTYPE; receipt members.entitlement_access_reconciliations%ROWTYPE;
BEGIN
  SELECT * INTO item FROM members.entitlements WHERE id=_id;
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=_id;
  SELECT * INTO receipt FROM members.entitlement_access_reconciliations WHERE entitlement_id=_id;
  IF item.id IS NULL OR head.entitlement_id IS NULL OR receipt.entitlement_id IS NULL
    OR ROW(receipt.account_id,receipt.product_id,receipt.source_kind,receipt.source_id::text,receipt.original_snapshot_hash,receipt.access_revision,receipt.access_snapshot_hash)
      IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,head.original_snapshot_hash,head.revision,head.snapshot_hash)
    OR head.account_id<>item.user_id OR head.product_id<>item.product_id THEN
    RAISE EXCEPTION 'Financial entitlement requires its complete current reconciliation' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_required';
  END IF;
  IF ROW(receipt.entitlement_version,receipt.status,receipt.expires_at,receipt.revoked_at)
      IS NOT DISTINCT FROM ROW(item.version,item.status::text,item.expires_at,item.revoked_at) THEN RETURN; END IF;
  IF _allow_natural AND receipt.status='active' AND item.status::text='expired'
    AND item.version::bigint=receipt.entitlement_version::bigint+1
    AND receipt.expires_at IS NOT NULL AND receipt.expires_at<=clock_timestamp()
    AND item.expires_at IS NOT DISTINCT FROM receipt.expires_at AND item.revoked_at IS NOT DISTINCT FROM receipt.revoked_at THEN RETURN; END IF;
  RAISE EXCEPTION 'Physical financial mutation must reconcile its access' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_current';
END $$;
--> statement-breakpoint
CREATE FUNCTION members.require_entitlement_access_reconciliation() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE current_item members.entitlements%ROWTYPE; finance record;
BEGIN
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.user_id) THEN RETURN NULL; END IF;
  IF TG_OP='UPDATE' AND members.is_natural_entitlement_expiration(OLD,NEW) THEN RETURN NULL; END IF;
  SELECT * INTO current_item FROM members.entitlements WHERE id=NEW.id;
  IF current_item.id IS NULL THEN
    SELECT * INTO finance FROM members.financial_head_for_entitlement_receipt(NEW);
    IF finance.account_id IS NULL THEN RETURN NULL; END IF;
    RAISE EXCEPTION 'Financial receipt vanished without terminal authority' USING ERRCODE='23514',CONSTRAINT='entitlement_access_reconciliation_required';
  END IF;
  SELECT * INTO finance FROM members.financial_head_for_entitlement_receipt(current_item);
  IF finance.account_id IS NULL THEN RETURN NULL; END IF;
  PERFORM members.assert_entitlement_access_reconciled(current_item.id,false);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_access_reconciliation_required AFTER INSERT OR UPDATE
  ON members.entitlements DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_entitlement_access_reconciliation();
--> statement-breakpoint
CREATE FUNCTION members.require_access_head_reconciliation() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) THEN RETURN NULL; END IF;
  PERFORM members.assert_entitlement_access_reconciled(NEW.entitlement_id,false);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_access_head_reconciliation_required AFTER INSERT OR UPDATE
  ON members.entitlement_access_heads DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_access_head_reconciliation();
--> statement-breakpoint
CREATE FUNCTION members.assert_financial_source_access_reconciled(_kind text,_source_id uuid)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE finance members.financial_entitlement_source_heads%ROWTYPE; contract members.purchase_fulfillment_contracts%ROWTYPE;
  entry jsonb; item record; audience text; visitor_product text; visitor_key text; total integer:=0;
BEGIN
  SELECT * INTO finance FROM members.financial_entitlement_source_heads WHERE source_kind=_kind AND source_id=_source_id;
  IF finance.source_id IS NULL OR finance.deletion_fenced_at IS NOT NULL
    OR EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=finance.account_id) THEN RETURN; END IF;
  SELECT * INTO contract FROM members.purchase_fulfillment_contracts WHERE source_kind=_kind AND source_id=_source_id;
  IF contract.source_id IS NULL OR contract.fulfilled_at IS NULL THEN RETURN; END IF;
  IF contract.account_id<>finance.account_id OR contract.contract_hash<>finance.contract_hash THEN
    RAISE EXCEPTION 'Fulfilled source requires its original owned contract' USING ERRCODE='23514',CONSTRAINT='entitlement_access_source_contract';
  END IF;
  FOR entry IN SELECT value FROM jsonb_array_elements(contract.fulfillment->'items') LOOP
    IF (SELECT count(*) FROM members.entitlements WHERE user_id=finance.account_id AND source_kind::text=_kind
        AND source_id=_source_id::text AND product_id=(entry->>'productId')::uuid)<>1 THEN
      RAISE EXCEPTION 'Each fulfilled product requires one real receipt' USING ERRCODE='23514',CONSTRAINT='entitlement_access_source_complete';
    END IF;
  END LOOP;
  SELECT CASE WHEN bool_or(value->>'kind'='community' AND value#>>'{fulfillment,accessType}'='community' AND value#>>'{fulfillment,courseRef}'='mural-dos-criadores') THEN 'kids'
    WHEN bool_or(value->>'kind'='community' AND value#>>'{fulfillment,accessType}'='community' AND value#>>'{fulfillment,courseRef}'='adult-mural-dos-criadores') THEN 'adult' END
    INTO audience FROM jsonb_array_elements(contract.fulfillment->'items');
  IF audience IS NOT NULL AND (contract.access_policy->>'mode'='fixed'
      OR (contract.access_policy->>'mode'='billing_cycle' AND audience='kids')) THEN
    visitor_product:=CASE audience WHEN 'kids' THEN '00000000-0000-0000-0000-000000000002' ELSE '00000000-0000-0000-0000-000000000005' END;
    visitor_key:=CASE _kind WHEN 'subscription' THEN 'subscription-visitor:' ELSE 'payment:' END||_source_id::text||':'||visitor_product;
    IF NOT EXISTS(SELECT 1 FROM members.entitlements WHERE idempotency_key=visitor_key AND user_id=finance.account_id AND product_id=visitor_product::uuid) THEN
      RAISE EXCEPTION 'Fulfilled Mural requires its original derived visitor receipt' USING ERRCODE='23514',CONSTRAINT='entitlement_access_source_complete';
    END IF;
  END IF;
  FOR item IN SELECT id FROM members.entitlements WHERE user_id=finance.account_id
    AND ((source_kind::text=_kind AND source_id=_source_id::text) OR idempotency_key=visitor_key)
    ORDER BY id LIMIT 131 LOOP
    total:=total+1;
    IF total>130 THEN RAISE EXCEPTION 'Financial access set exceeds its reviewed bound' USING ERRCODE='23514',CONSTRAINT='entitlement_access_source_bound'; END IF;
    PERFORM members.assert_entitlement_access_reconciled(item.id,true);
  END LOOP;
END $$;
--> statement-breakpoint
CREATE FUNCTION members.require_financial_source_access_reconciliation() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  PERFORM members.assert_financial_source_access_reconciled(NEW.source_kind,NEW.source_id);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER financial_source_access_reconciliation_required AFTER INSERT OR UPDATE
  ON members.financial_entitlement_source_heads DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_financial_source_access_reconciliation();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER fulfilled_source_access_reconciliation_required AFTER INSERT OR UPDATE
  ON members.purchase_fulfillment_contracts DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_financial_source_access_reconciliation();

--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.guard_financial_entitlement_writer()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE head record;
BEGIN
  IF TG_OP='INSERT' THEN
    SELECT * INTO head FROM members.financial_head_for_entitlement_receipt(NEW);
  ELSE
    SELECT * INTO head FROM members.financial_head_for_entitlement_receipt(OLD);
    IF TG_OP='UPDATE' AND head.account_id IS NULL THEN
      SELECT * INTO head FROM members.financial_head_for_entitlement_receipt(NEW);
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
CREATE OR REPLACE FUNCTION members.require_financial_entitlement_writer_receipt()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE head record; financial_event text; admin_action text;
BEGIN
  SELECT * INTO head FROM members.financial_head_for_entitlement_receipt(NEW);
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
