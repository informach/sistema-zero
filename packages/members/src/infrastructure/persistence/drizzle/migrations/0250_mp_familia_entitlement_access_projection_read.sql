-- Read only bounded current metadata. No financial capture JSON, definition bodies or legacy grant inference.
CREATE FUNCTION members.inspect_entitlement_access_projection(_account_id uuid,_entitlement_id uuid,_as_of timestamptz)
RETURNS TABLE(classification text,licensed_hash text,licensed_status text,licensed_current boolean,
  manual_hash text,manual_status text,manual_current boolean,reason text)
LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; head members.entitlement_access_heads%ROWTYPE;
  receipt members.entitlement_access_reconciliations%ROWTYPE; action members.entitlement_admin_actions%ROWTYPE;
  licensed members.entitlement_access_definitions%ROWTYPE; manual members.entitlement_access_definitions%ROWTYPE;
  finance record; contract record; physical_current boolean; admin_revision bigint; expected_normalizer text;
BEGIN
  classification:='missing'; licensed_status:='none'; manual_status:='none';
  licensed_current:=false; manual_current:=false; reason:='entitlement-not-found';
  IF _as_of IS NULL OR NOT isfinite(_as_of) OR _as_of<'0100-01-01T00:00:00Z'::timestamptz
    OR _as_of>='10000-01-01T00:00:00Z'::timestamptz THEN
    classification:='invalid'; reason:='invalid-access-clock'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO item FROM members.entitlements WHERE id=_entitlement_id AND user_id=_account_id;
  IF item.id IS NULL THEN RETURN NEXT; RETURN; END IF;
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=_account_id) THEN
    classification:='terminal'; reason:='account-deleted'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=item.id;
  SELECT * INTO receipt FROM members.entitlement_access_reconciliations WHERE entitlement_id=item.id;
  SELECT f.source_kind,f.source_id,f.account_id,f.source_version,f.input_hash,f.contract_hash,f.deletion_fenced_at
    INTO finance FROM members.financial_head_for_entitlement_receipt(item) link
    JOIN members.financial_entitlement_source_heads f ON f.source_kind=link.source_kind AND f.source_id=link.source_id;
  IF head.entitlement_id IS NULL AND receipt.entitlement_id IS NULL AND finance.source_id IS NULL THEN
    -- This is not a positive legacy fallback. Its independent original authority still needs qualification.
    classification:='unregistered'; reason:='original-authority-required'; RETURN NEXT; RETURN;
  END IF;
  classification:='financial'; licensed_status:='review'; manual_status:='review';
  IF finance.account_id=_account_id AND finance.deletion_fenced_at IS NOT NULL THEN
    classification:='terminal'; reason:='account-deleted'; RETURN NEXT; RETURN;
  END IF;
  IF head.entitlement_id IS NULL OR receipt.entitlement_id IS NULL THEN
    reason:='access-projection-unavailable'; RETURN NEXT; RETURN;
  END IF;
  expected_normalizer:=encode(sha256(convert_to('["members.entitlement-access-normalizer",2,"separate-cash-license-manual","original-grace-before-cuts","disjoint-indexed-periods","current-financial-and-admin-heads","known-zero-without-course-policy","derived-mural-visitor-parent-source"]','UTF8')),'hex');
  IF head.normalizer_version<>2 OR head.normalizer_hash<>expected_normalizer OR receipt.record_version<>1 THEN
    reason:='access-normalizer-unavailable'; RETURN NEXT; RETURN;
  END IF;
  IF ROW(receipt.account_id,receipt.product_id,receipt.source_kind,receipt.source_id::text,
      receipt.original_snapshot_hash,receipt.access_revision,receipt.access_snapshot_hash)
      IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,
        head.original_snapshot_hash,head.revision,head.snapshot_hash)
    OR head.account_id<>_account_id OR head.product_id<>item.product_id
    OR NOT EXISTS(SELECT 1 FROM members.entitlement_access_snapshots s WHERE s.entitlement_id=head.entitlement_id
      AND s.revision=head.revision AND s.snapshot_hash=head.snapshot_hash AND s.account_id=head.account_id
      AND s.product_id=head.product_id AND s.normalizer_version=head.normalizer_version AND s.normalizer_hash=head.normalizer_hash) THEN
    reason:='access-binding-unavailable'; RETURN NEXT; RETURN;
  END IF;
  IF head.created_at>head.updated_at OR receipt.recorded_at<head.updated_at
    OR head.updated_at>_as_of OR receipt.recorded_at>_as_of THEN
    reason:='access-observation-unavailable'; RETURN NEXT; RETURN;
  END IF;
  physical_current:=ROW(receipt.entitlement_version,receipt.status,receipt.expires_at,receipt.revoked_at)
    IS NOT DISTINCT FROM ROW(item.version,item.status::text,item.expires_at,item.revoked_at);
  IF NOT physical_current THEN
    physical_current:=receipt.status='active' AND item.status::text='expired'
      AND item.version::bigint=receipt.entitlement_version::bigint+1
      AND receipt.expires_at IS NOT NULL AND receipt.expires_at<=_as_of
      AND item.expires_at IS NOT DISTINCT FROM receipt.expires_at AND item.revoked_at IS NOT DISTINCT FROM receipt.revoked_at;
  END IF;
  IF NOT coalesce(physical_current,false) THEN
    reason:='physical-reconciliation-unavailable'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO action FROM members.entitlement_admin_actions WHERE entitlement_id=item.id ORDER BY resulting_version DESC LIMIT 1;
  admin_revision:=coalesce(action.resulting_version,0);
  IF head.admin_version IS DISTINCT FROM admin_revision OR (head.admin_version=0 AND head.manual_definition_hash IS NOT NULL)
    OR (action.id IS NOT NULL AND (
      ROW(action.owner_id,action.product_id,action.source_kind,action.source_id,action.snapshot_hash)
        IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,head.original_snapshot_hash)
      OR action.record_version NOT IN (1,2) OR action.resulting_version>item.version OR action.effective_at>_as_of
      OR (action.resulting_version=item.version AND ROW(action.resulting_status,action.resulting_expires_at,action.resulting_revoked_at)
        IS DISTINCT FROM ROW(item.status::text,item.expires_at,item.revoked_at)))) THEN
    reason:='administrative-proof-unavailable'; RETURN NEXT; RETURN;
  END IF;
  IF head.manual_definition_hash IS NULL THEN manual_status:='none'; manual_current:=true;
  ELSE
    SELECT * INTO manual FROM members.entitlement_access_definitions WHERE definition_hash=head.manual_definition_hash;
    IF coalesce(manual.sealed,false) THEN
      manual_hash:=manual.definition_hash; manual_status:=manual.status; manual_current:=true;
    END IF;
  END IF;
  SELECT * INTO licensed FROM members.entitlement_access_definitions WHERE definition_hash=head.licensed_definition_hash;
  IF coalesce(licensed.sealed,false) THEN licensed_hash:=licensed.definition_hash; licensed_status:=licensed.status;
  ELSE reason:='licensed-definition-unavailable'; RETURN NEXT; RETURN;
  END IF;
  SELECT c.account_id,c.contract_hash,c.fulfilled_at INTO contract FROM members.purchase_fulfillment_contracts c
    WHERE c.source_kind=head.source_kind AND c.source_id=head.source_id;
  -- Course licence follows durable current source version/hash, not the executable-hosting lease clock.
  licensed_current:=finance.source_id IS NOT NULL AND finance.deletion_fenced_at IS NULL
    AND ROW(finance.account_id,finance.source_kind,finance.source_id,finance.source_version,finance.input_hash,finance.contract_hash)
      IS NOT DISTINCT FROM ROW(head.account_id,head.source_kind,head.source_id,head.financial_version,head.financial_input_hash,head.contract_hash)
    AND contract.account_id=head.account_id AND contract.contract_hash=head.contract_hash
    AND contract.fulfilled_at IS NOT NULL AND contract.fulfilled_at<=_as_of
    AND NOT (head.course_policy_version IS NULL AND licensed.interval_count>0);
  licensed_current:=coalesce(licensed_current,false);
  reason:=CASE WHEN NOT licensed_current THEN 'financial-proof-unavailable'
    WHEN licensed_status='review' THEN coalesce(licensed.reason,'licensed-proof-unavailable')
    WHEN NOT manual_current THEN 'manual-definition-unavailable'
    WHEN manual_status='review' THEN coalesce(manual.reason,'administrative-proof-unavailable') ELSE NULL END;
  RETURN NEXT;
END $$;
