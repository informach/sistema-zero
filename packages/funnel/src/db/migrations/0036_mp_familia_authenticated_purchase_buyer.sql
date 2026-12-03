CREATE FUNCTION funil.guard_authenticated_purchase_buyer()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.context ? 'buyerAccountId' THEN
    IF jsonb_typeof(NEW.context->'buyerAccountId') IS DISTINCT FROM 'string'
      OR (NEW.context->>'buyerAccountId') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      OR (NEW.buyer_account_id IS NOT NULL
        AND NEW.buyer_account_id::text IS DISTINCT FROM NEW.context->>'buyerAccountId') THEN
      RAISE EXCEPTION 'Authenticated purchase belongs to its original account'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_authenticated_buyer';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER accepted_purchase_authenticated_buyer_guard
BEFORE INSERT OR UPDATE ON funil.accepted_purchase_contracts
FOR EACH ROW EXECUTE FUNCTION funil.guard_authenticated_purchase_buyer();
