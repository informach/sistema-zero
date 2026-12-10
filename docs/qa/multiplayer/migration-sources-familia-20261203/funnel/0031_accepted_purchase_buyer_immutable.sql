CREATE FUNCTION funil.guard_accepted_purchase_buyer()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.buyer_account_id IS NOT NULL OR NEW.buyer_registered_at IS NOT NULL
      OR NEW.buyer_is_new IS NOT NULL OR NEW.members_granted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Buyer must be attached after financial correlation'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_buyer_order';
    END IF;
  ELSE
    IF OLD.buyer_account_id IS NOT NULL AND
      ROW(NEW.buyer_account_id,NEW.buyer_registered_at,NEW.buyer_is_new)
      IS DISTINCT FROM ROW(OLD.buyer_account_id,OLD.buyer_registered_at,OLD.buyer_is_new) THEN
      RAISE EXCEPTION 'Confirmed buyer cannot be replaced'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_buyer_immutable';
    END IF;
    IF OLD.members_granted_at IS NOT NULL AND NEW.members_granted_at IS DISTINCT FROM OLD.members_granted_at THEN
      RAISE EXCEPTION 'Delivery receipt cannot be replaced'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_grant_immutable';
    END IF;
    IF OLD.buyer_account_id IS NULL AND NEW.members_granted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Buyer attachment must precede delivery receipt'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_grant_order';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER accepted_purchase_buyer_guard
BEFORE INSERT OR UPDATE ON funil.accepted_purchase_contracts
FOR EACH ROW EXECUTE FUNCTION funil.guard_accepted_purchase_buyer();
