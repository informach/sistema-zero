-- Application data is additive; the complete commercial definition cannot be overwritten.
CREATE FUNCTION members.guard_purchase_fulfillment_contract()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF ROW(NEW.source_kind,NEW.source_id,NEW.account_id,NEW.contract_hash,NEW.fulfillment,
        NEW.access_policy,NEW.terms_version,NEW.billing_interval_months,NEW.purchased_at,NEW.captured_at)
      IS DISTINCT FROM ROW(OLD.source_kind,OLD.source_id,OLD.account_id,OLD.contract_hash,OLD.fulfillment,
        OLD.access_policy,OLD.terms_version,OLD.billing_interval_months,OLD.purchased_at,OLD.captured_at) THEN
      RAISE EXCEPTION 'Purchase contract definition is immutable'
        USING ERRCODE='23514', CONSTRAINT='purchase_contract_immutable';
    END IF;
    IF OLD.fulfilled_at IS NOT NULL AND NEW.fulfilled_at IS DISTINCT FROM OLD.fulfilled_at THEN
      RAISE EXCEPTION 'Purchase fulfillment receipt is immutable'
        USING ERRCODE='23514', CONSTRAINT='purchase_contract_receipt_immutable';
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:' || NEW.account_id::text,0));
  IF EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) THEN
    RAISE EXCEPTION 'Purchase account is fenced'
      USING ERRCODE='23514', CONSTRAINT='purchase_contract_account_fenced';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.fulfilled_at IS NOT NULL THEN
      RAISE EXCEPTION 'Purchase fulfillment must follow its entitlement writes'
        USING ERRCODE='23514', CONSTRAINT='purchase_contract_items_missing';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM members.purchase_fulfillment_contracts
        WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id)
      AND EXISTS (SELECT 1 FROM members.entitlements
        WHERE source_kind::text=NEW.source_kind AND lower(source_id)=NEW.source_id::text) THEN
      RAISE EXCEPTION 'Existing legacy source cannot acquire a different contract'
        USING ERRCODE='23514', CONSTRAINT='purchase_contract_legacy_source';
    END IF;
  ELSIF OLD.fulfilled_at IS NULL AND NEW.fulfilled_at IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(NEW.fulfillment->'items') AS items(item)
      WHERE NOT EXISTS (
        SELECT 1 FROM members.entitlements AS e
        WHERE e.user_id=NEW.account_id AND e.product_id::text=item->>'productId'
          AND e.source_kind::text=NEW.source_kind AND e.source_id=NEW.source_id::text
          AND e.snapshot->'purchaseContract'->>'contractHash'=NEW.contract_hash
          AND e.snapshot->'purchaseContract'->>'termsVersion'=NEW.terms_version
          AND e.snapshot->'purchaseContract'->'version'='2'::jsonb
          AND e.snapshot->'schemaVersion'='2'::jsonb
          AND e.snapshot->'fulfillment'=item->'fulfillment'
          AND e.snapshot->'accessPolicy'=NEW.access_policy
          AND e.offer_id::text=NEW.fulfillment->>'offerId'
          AND e.snapshot->>'offerSlug'=NEW.fulfillment->>'offerSlug'
          AND e.snapshot->>'productId'=item->>'productId'
          AND e.access_type::text=item->'fulfillment'->>'accessType'
          AND e.course_ref IS NOT DISTINCT FROM item->'fulfillment'->>'courseRef'
      )
    ) THEN
      RAISE EXCEPTION 'Purchase fulfillment is incomplete'
        USING ERRCODE='23514', CONSTRAINT='purchase_contract_items_missing';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER purchase_fulfillment_contract_guard
BEFORE INSERT OR UPDATE ON members.purchase_fulfillment_contracts
FOR EACH ROW EXECUTE FUNCTION members.guard_purchase_fulfillment_contract();
