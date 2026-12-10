-- Explicit derived receipts keep their physical payment identity and depend on the original parent financial head.
CREATE OR REPLACE FUNCTION members.guard_entitlement_access_snapshot() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE
  head members.entitlement_access_heads%ROWTYPE;
  prior members.entitlement_access_snapshots%ROWTYPE;
  item members.entitlements%ROWTYPE; anchor members.entitlements%ROWTYPE;
  finance members.financial_entitlement_source_heads%ROWTYPE;
  contract members.purchase_fulfillment_contracts%ROWTYPE;
  licensed members.entitlement_access_definitions%ROWTYPE;
  manual members.entitlement_access_definitions%ROWTYPE;
  proposal jsonb; binding jsonb; deps jsonb; dep jsonb; mark jsonb; old_mark jsonb;
  derivation jsonb; expected_binding jsonb; anchor_item jsonb; visitor_snapshot jsonb; receipt_policy jsonb;
  audience text; full_ref text; visitor_ref text; visitor_product uuid; visitor_name text; expected_key text;
  expected_id text; expected_kind text; i integer; actual_admin_version bigint; actual_admin_hash text;
  policy jsonb; policy_valid boolean; policy_hash text; expected_policy_version bigint; normalizer_hash text;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Access history is immutable' USING ERRCODE='23514', CONSTRAINT='entitlement_access_history_immutable';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  PERFORM pg_advisory_xact_lock(hashtextextended('members-financial-source:'||NEW.source_kind||':'||NEW.source_id::text,0));
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) THEN
    RAISE EXCEPTION 'Deleted account cannot obtain access' USING ERRCODE='23514', CONSTRAINT='entitlement_access_deleted';
  END IF;
  SELECT * INTO item FROM members.entitlements WHERE id=NEW.entitlement_id FOR UPDATE;
  SELECT * INTO finance FROM members.financial_entitlement_source_heads WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id;
  SELECT * INTO contract FROM members.purchase_fulfillment_contracts WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id;
  IF item.id IS NULL OR item.user_id<>NEW.account_id OR item.product_id<>NEW.product_id
    OR finance.source_id IS NULL OR finance.account_id<>NEW.account_id OR finance.deletion_fenced_at IS NOT NULL
    OR finance.source_version<>NEW.financial_version OR finance.input_hash<>NEW.financial_input_hash
    OR contract.source_id IS NULL OR contract.account_id<>NEW.account_id OR contract.fulfilled_at IS NULL
    OR contract.contract_hash<>NEW.contract_hash OR finance.contract_hash<>NEW.contract_hash
    OR members.entitlement_access_digest(item.snapshot)<>NEW.original_snapshot_hash THEN
    RAISE EXCEPTION 'Access proof does not match the owned receipt and current financial source' USING ERRCODE='23514', CONSTRAINT='entitlement_access_authority';
  END IF;
  proposal := NEW.snapshot->'proposal'; binding := proposal->'binding'; deps := proposal->'dependencies';
  expected_binding := jsonb_build_object('entitlementId',NEW.entitlement_id,'accountId',NEW.account_id,
    'productId',NEW.product_id,'source',jsonb_build_object('kind',item.source_kind,'id',item.source_id),
    'snapshotHash',NEW.original_snapshot_hash,'contractHash',NEW.contract_hash);
  receipt_policy := contract.access_policy;
  IF binding ? 'derivation' THEN
    derivation := binding->'derivation';
    -- Same audience precedence as original grants: Kids first when both full Murals are items.
    SELECT CASE WHEN bool_or(value->>'kind'='community' AND value#>>'{fulfillment,accessType}'='community'
        AND value#>>'{fulfillment,courseRef}'='mural-dos-criadores') THEN 'kids'
      WHEN bool_or(value->>'kind'='community' AND value#>>'{fulfillment,accessType}'='community'
        AND value#>>'{fulfillment,courseRef}'='adult-mural-dos-criadores') THEN 'adult' END
      INTO audience FROM jsonb_array_elements(contract.fulfillment->'items');
    IF audience IS NULL OR NOT (contract.access_policy->>'mode'='fixed'
        OR (NEW.source_kind='subscription' AND contract.access_policy->>'mode'='billing_cycle' AND audience='kids')) THEN
      RAISE EXCEPTION 'Original contract does not include this visitor bonus' USING ERRCODE='23514', CONSTRAINT='entitlement_access_visitor_rule';
    END IF;
    full_ref := CASE audience WHEN 'kids' THEN 'mural-dos-criadores' ELSE 'adult-mural-dos-criadores' END;
    visitor_ref := CASE audience WHEN 'kids' THEN 'mural-dos-criadores-visitante' ELSE 'adult-mural-dos-criadores-visitante' END;
    visitor_product := CASE audience WHEN 'kids' THEN '00000000-0000-0000-0000-000000000002'::uuid ELSE '00000000-0000-0000-0000-000000000005'::uuid END;
    visitor_name := CASE audience WHEN 'kids' THEN 'Visita ao Mural dos Criadores' ELSE 'Visita ao Mural dos Criadores (adultos)' END;
    expected_key := CASE NEW.source_kind WHEN 'subscription' THEN 'subscription-visitor:' ELSE 'payment:' END||NEW.source_id::text||':'||visitor_product::text;
    SELECT * INTO anchor FROM members.entitlements WHERE id=(derivation->>'anchorEntitlementId')::uuid
      AND user_id=NEW.account_id AND source_kind::text=NEW.source_kind AND source_id=NEW.source_id::text FOR UPDATE;
    SELECT value INTO anchor_item FROM jsonb_array_elements(contract.fulfillment->'items')
      WHERE value->>'productId'=anchor.product_id::text;
    receipt_policy := jsonb_build_object('mode','lifetime','durationValue',NULL,'durationUnit',NULL);
    visitor_snapshot := jsonb_build_object('offerId',contract.fulfillment->>'offerId','offerSlug',contract.fulfillment->>'offerSlug',
      'productId',visitor_product,'sku',visitor_ref,'name',visitor_name,'kind','community','accessType','community','courseRef',visitor_ref,
      'fulfillment',jsonb_build_object('accessType','community','courseRef',visitor_ref,
        'studioHosting',jsonb_build_object('version',1,'singlePlayer',false,'multiplayer',false)),
      'resolvedAt',to_char(item.granted_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'accessPolicy',receipt_policy);
    IF item.source_kind::text<>'payment' OR item.subscription_id IS NOT NULL OR item.product_id<>visitor_product
      OR item.idempotency_key<>expected_key OR item.offer_id::text IS DISTINCT FROM contract.fulfillment->>'offerId'
      OR (NEW.source_kind='payment' AND item.source_id<>NEW.source_id::text)
      OR item.snapshot IS DISTINCT FROM visitor_snapshot
      OR anchor.id IS NULL OR anchor.id=item.id OR anchor.user_id<>NEW.account_id
      OR anchor.source_kind::text<>NEW.source_kind OR anchor.source_id<>NEW.source_id::text
      OR anchor.subscription_id IS DISTINCT FROM (CASE WHEN NEW.source_kind='subscription' THEN NEW.source_id::text ELSE NULL END)
      OR anchor.offer_id::text IS DISTINCT FROM contract.fulfillment->>'offerId'
      OR anchor_item IS NULL OR anchor_item->>'kind' IS DISTINCT FROM 'community'
      OR anchor_item#>>'{fulfillment,accessType}' IS DISTINCT FROM 'community' OR anchor_item#>>'{fulfillment,courseRef}' IS DISTINCT FROM full_ref
      OR anchor.snapshot->'schemaVersion' IS DISTINCT FROM '2'::jsonb
      OR anchor.snapshot#>'{purchaseContract,version}' IS DISTINCT FROM '2'::jsonb
      OR anchor.snapshot#>>'{purchaseContract,contractHash}' IS DISTINCT FROM contract.contract_hash
      OR anchor.snapshot#>>'{purchaseContract,termsVersion}' IS DISTINCT FROM contract.terms_version
      OR anchor.snapshot->>'productId' IS DISTINCT FROM anchor.product_id::text
      OR anchor.snapshot->>'offerId' IS DISTINCT FROM contract.fulfillment->>'offerId'
      OR anchor.snapshot->>'offerSlug' IS DISTINCT FROM contract.fulfillment->>'offerSlug'
      OR anchor.snapshot->>'sku' IS DISTINCT FROM anchor_item->>'sku'
      OR anchor.snapshot->>'name' IS DISTINCT FROM anchor_item->>'name'
      OR anchor.snapshot->>'kind' IS DISTINCT FROM anchor_item->>'kind'
      OR anchor.snapshot->'fulfillment' IS DISTINCT FROM anchor_item->'fulfillment'
      OR anchor.snapshot->'accessPolicy' IS DISTINCT FROM contract.access_policy
      OR anchor.snapshot->>'resolvedAt' IS DISTINCT FROM to_char(anchor.granted_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      OR derivation IS DISTINCT FROM jsonb_build_object('version',1,'kind','mural-visitor','audience',audience,
        'parentSource',jsonb_build_object('kind',NEW.source_kind,'id',NEW.source_id),
        'anchorEntitlementId',anchor.id,'anchorSnapshotHash',members.entitlement_access_digest(anchor.snapshot)) THEN
      RAISE EXCEPTION 'Visitor derivation requires its exact owned receipt and original full Mural anchor' USING ERRCODE='23514', CONSTRAINT='entitlement_access_visitor_binding';
    END IF;
    expected_binding := expected_binding||jsonb_build_object('derivation',derivation);
  ELSIF item.source_kind::text<>NEW.source_kind OR item.source_id<>NEW.source_id::text
    OR item.product_id IN ('00000000-0000-0000-0000-000000000002'::uuid,'00000000-0000-0000-0000-000000000005'::uuid) THEN
    RAISE EXCEPTION 'A derived visitor cannot be treated as an independent purchase' USING ERRCODE='23514', CONSTRAINT='entitlement_access_visitor_binding';
  END IF;
  IF binding IS DISTINCT FROM expected_binding
    OR proposal->'financial' IS DISTINCT FROM jsonb_build_object('inputHash',NEW.financial_input_hash,'reference',
      jsonb_build_object('version',1,'eventId',finance.event_id,'consumerId',finance.consumer_id,
        'source',jsonb_build_object('kind',NEW.source_kind,'id',NEW.source_id),'sourceVersion',NEW.financial_version,'snapshotHash',finance.snapshot_hash))
    OR members.entitlement_access_digest(binding) IS DISTINCT FROM NEW.binding_hash
    OR members.entitlement_access_digest(deps) IS DISTINCT FROM NEW.dependency_hash
    OR members.entitlement_access_digest(proposal) IS DISTINCT FROM NEW.content_hash
    OR members.entitlement_access_digest(jsonb_build_array('members.entitlement-access-snapshot',1,NEW.snapshot-'snapshotHash')) IS DISTINCT FROM NEW.snapshot_hash
    OR NEW.snapshot->>'bindingHash' IS DISTINCT FROM NEW.binding_hash
    OR NEW.snapshot->>'dependencyHash' IS DISTINCT FROM NEW.dependency_hash
    OR NEW.snapshot->>'contentHash' IS DISTINCT FROM NEW.content_hash
    OR (NEW.snapshot->>'recordedAt')::timestamptz IS DISTINCT FROM NEW.recorded_at THEN
    RAISE EXCEPTION 'Access history does not match its full proof' USING ERRCODE='23514', CONSTRAINT='entitlement_access_snapshot_content';
  END IF;
  SELECT * INTO licensed FROM members.entitlement_access_definitions WHERE definition_hash=NEW.licensed_definition_hash;
  IF NOT coalesce(licensed.sealed,false) OR proposal->'licensed' IS DISTINCT FROM jsonb_build_object('hash',licensed.definition_hash,'status',licensed.status,'intervalCount',licensed.interval_count) THEN
    RAISE EXCEPTION 'Licensed pointer requires the exact sealed definition' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
  END IF;
  IF binding ? 'derivation' AND licensed.interval_count>0 AND (
    (finance.snapshot->'facts') ? 'unavailable' OR NOT EXISTS(
      SELECT 1 FROM jsonb_array_elements(finance.snapshot#>'{facts,captures}') capture
      WHERE capture->>'paymentId'=item.source_id AND capture->'ledgerConfirmed'='true'::jsonb
        AND capture->>'state' IN ('PAID','REFUNDED') AND jsonb_typeof(capture->'paidAt')='string')) THEN
    RAISE EXCEPTION 'Positive visiting requires the exact confirmed origin in its parent source' USING ERRCODE='23514', CONSTRAINT='entitlement_access_visitor_origin';
  END IF;
  IF NEW.manual_definition_hash IS NULL THEN
    IF proposal->'manual' IS DISTINCT FROM 'null'::jsonb THEN
      RAISE EXCEPTION 'Manual pointer is inconsistent' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
    END IF;
  ELSE
    SELECT * INTO manual FROM members.entitlement_access_definitions WHERE definition_hash=NEW.manual_definition_hash;
    IF NOT coalesce(manual.sealed,false) OR proposal->'manual' IS DISTINCT FROM jsonb_build_object('hash',manual.definition_hash,'status',manual.status,'intervalCount',manual.interval_count) THEN
      RAISE EXCEPTION 'Manual pointer requires the exact sealed definition' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
    END IF;
  END IF;
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id FOR UPDATE;
  IF head.entitlement_id IS NULL THEN
    IF NEW.revision<>1 OR EXISTS(SELECT 1 FROM members.entitlement_access_snapshots WHERE entitlement_id=NEW.entitlement_id) THEN
      RAISE EXCEPTION 'Initial access revision must be one and cannot revive deleted history' USING ERRCODE='23514', CONSTRAINT='entitlement_access_sequence';
    END IF;
  ELSE
    SELECT * INTO prior FROM members.entitlement_access_snapshots WHERE entitlement_id=head.entitlement_id AND revision=head.revision;
    IF NEW.revision<>head.revision+1 OR NEW.recorded_at<head.updated_at OR NEW.binding_hash<>head.binding_hash
      OR binding IS DISTINCT FROM prior.snapshot#>'{proposal,binding}' OR NEW.dependency_hash=head.dependency_hash THEN
      RAISE EXCEPTION 'Access revision, identity or dependency sequence is inconsistent' USING ERRCODE='23514', CONSTRAINT='entitlement_access_sequence';
    END IF;
    IF NEW.financial_version=head.financial_version AND proposal->'financial' IS DISTINCT FROM prior.snapshot#>'{proposal,financial}' THEN
      RAISE EXCEPTION 'Financial evidence cannot change in place' USING ERRCODE='23514', CONSTRAINT='entitlement_access_financial_version';
    END IF;
  END IF;
  IF jsonb_typeof(deps) IS DISTINCT FROM 'array' OR jsonb_array_length(deps)<>4
    OR jsonb_typeof(NEW.snapshot->'watermarks') IS DISTINCT FROM 'array' OR jsonb_array_length(NEW.snapshot->'watermarks')<>4 THEN
    RAISE EXCEPTION 'Access dependencies are incomplete' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependencies';
  END IF;
  SELECT coalesce(max(resulting_version),0),members.entitlement_access_digest(coalesce(jsonb_agg(jsonb_build_object('id',id,'payloadHash',payload_hash) ORDER BY resulting_version),'[]'::jsonb))
    INTO actual_admin_version,actual_admin_hash FROM members.entitlement_admin_actions WHERE entitlement_id=NEW.entitlement_id;
  policy := item.snapshot->'courseAccessPolicy';
  IF jsonb_typeof(policy)='object' THEN
    policy_valid := coalesce(policy->'version'='1'::jsonb AND (policy-array['version','subscriptionGraceDays'])='{}'::jsonb
      AND CASE WHEN jsonb_typeof(policy->'subscriptionGraceDays')='number' THEN
        (policy->>'subscriptionGraceDays')::numeric BETWEEN 0 AND 9007199254740991
        AND mod((policy->>'subscriptionGraceDays')::numeric,1)=0 ELSE false END,false);
  ELSE policy_valid := false;
  END IF;
  IF receipt_policy->>'mode'<>'billing_cycle' THEN policy := 'null'::jsonb; expected_policy_version := 0;
  ELSIF policy_valid THEN expected_policy_version := 0;
  ELSE policy := 'null'::jsonb; expected_policy_version := NULL;
  END IF;
  policy_hash := members.entitlement_access_digest(jsonb_build_array('members.entitlement-course-policy',1,
    jsonb_build_object('version',1,'accessPolicy',receipt_policy,'policy',policy)));
  normalizer_hash := encode(sha256(convert_to('["members.entitlement-access-normalizer",2,"separate-cash-license-manual","original-grace-before-cuts","disjoint-indexed-periods","current-financial-and-admin-heads","known-zero-without-course-policy","derived-mural-visitor-parent-source"]','UTF8')),'hex');
  IF NEW.course_policy_version IS DISTINCT FROM expected_policy_version OR NEW.normalizer_version<>2 OR NEW.normalizer_hash<>normalizer_hash THEN
    RAISE EXCEPTION 'Access policy must be proven by the original receipt' USING ERRCODE='23514', CONSTRAINT='entitlement_access_course_policy';
  END IF;
  FOR i IN 0..3 LOOP
    dep := deps->i; mark := NEW.snapshot->'watermarks'->i; old_mark := prior.snapshot->'watermarks'->i;
    expected_kind := (ARRAY['admin','course-policy','normalizer','payments'])[i+1];
    expected_id := CASE expected_kind WHEN 'normalizer' THEN 'members.entitlement-access' WHEN 'payments' THEN NEW.source_kind||':'||NEW.source_id::text ELSE NEW.entitlement_id::text END;
    IF dep->>'kind' IS DISTINCT FROM expected_kind OR dep->>'id' IS DISTINCT FROM expected_id
      OR mark->>'kind' IS DISTINCT FROM expected_kind OR mark->>'id' IS DISTINCT FROM expected_id
      OR (dep->>'hash' ~ '^[a-f0-9]{64}$') IS NOT TRUE THEN
      RAISE EXCEPTION 'Access dependency identity mismatch' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependencies';
    END IF;
    IF expected_kind='payments' AND (dep->'version' IS DISTINCT FROM to_jsonb(NEW.financial_version) OR dep->>'hash' IS DISTINCT FROM NEW.financial_input_hash)
      OR expected_kind='course-policy' AND (dep->'version' IS DISTINCT FROM coalesce(to_jsonb(NEW.course_policy_version),'null'::jsonb) OR dep->>'hash' IS DISTINCT FROM policy_hash)
      OR expected_kind='normalizer' AND (dep->'version' IS DISTINCT FROM to_jsonb(NEW.normalizer_version) OR dep->>'hash' IS DISTINCT FROM normalizer_hash)
      OR expected_kind='admin' AND dep->'version' IS DISTINCT FROM coalesce(to_jsonb(NEW.admin_version),'null'::jsonb) THEN
      RAISE EXCEPTION 'Access dependency does not match its real proof' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependency_proof';
    END IF;
    IF expected_kind='admin' THEN
      IF NEW.admin_version IS NULL THEN
        IF licensed.status<>'review' OR manual.status IS DISTINCT FROM 'review' THEN
          RAISE EXCEPTION 'Unknown Admin cannot grant access' USING ERRCODE='23514', CONSTRAINT='entitlement_access_admin_unknown';
        END IF;
      ELSIF NEW.admin_version<>actual_admin_version OR dep->>'hash' IS DISTINCT FROM actual_admin_hash OR (NEW.admin_version=0 AND NEW.manual_definition_hash IS NOT NULL) THEN
        RAISE EXCEPTION 'Access depends on stale administrative history' USING ERRCODE='23514', CONSTRAINT='entitlement_access_admin_current';
      END IF;
    END IF;
    IF dep->'version'='null'::jsonb THEN
      IF (prior.entitlement_id IS NOT NULL AND mark IS DISTINCT FROM old_mark)
        OR (prior.entitlement_id IS NULL AND (mark->'version' IS DISTINCT FROM 'null'::jsonb OR mark->'hash' IS DISTINCT FROM 'null'::jsonb)) THEN
        RAISE EXCEPTION 'Unknown proof cannot erase its watermark' USING ERRCODE='23514', CONSTRAINT='entitlement_access_watermark';
      END IF;
    ELSE
      IF jsonb_typeof(dep->'version') IS DISTINCT FROM 'number' OR (dep->>'version' ~ '^(0|[1-9][0-9]{0,15})$') IS NOT TRUE
        OR (dep->>'version')::numeric>9007199254740991 OR mark->'version' IS DISTINCT FROM dep->'version' OR mark->'hash' IS DISTINCT FROM dep->'hash'
        OR (old_mark->'version' IS NOT NULL AND old_mark->'version'<>'null'::jsonb AND
          ((dep->>'version')::numeric<(old_mark->>'version')::numeric OR
            ((dep->>'version')::numeric=(old_mark->>'version')::numeric AND dep->'hash' IS DISTINCT FROM old_mark->'hash'))) THEN
        RAISE EXCEPTION 'Access proof regressed or changed at the same version' USING ERRCODE='23514', CONSTRAINT='entitlement_access_watermark';
      END IF;
    END IF;
  END LOOP;
  IF NEW.course_policy_version IS NULL AND licensed.interval_count>0 THEN
    RAISE EXCEPTION 'Positive licensed periods require the original course policy' USING ERRCODE='23514', CONSTRAINT='entitlement_access_course_policy';
  END IF;
  RETURN NEW;
END $$;
