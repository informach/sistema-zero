-- Old rows retain record_version=1 and an unknown requested date. Never infer intent from result.
CREATE FUNCTION members.require_entitlement_admin_intent()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF NEW.record_version<>2 THEN
    RAISE EXCEPTION 'New administrative records require the explicit intent format'
      USING ERRCODE='23514',CONSTRAINT='entitlement_admin_intent_version';
  END IF;
  IF NEW.action='extend' THEN
    IF NEW.requested_expires_at IS NULL OR NOT isfinite(NEW.requested_expires_at)
        OR NEW.requested_expires_at<=NEW.effective_at
        OR NEW.requested_expires_at>='10000-01-01T00:00:00Z'::timestamptz THEN
      RAISE EXCEPTION 'Extension must preserve its actual requested deadline'
        USING ERRCODE='23514',CONSTRAINT='entitlement_admin_intent_required';
    END IF;
  ELSIF NEW.requested_expires_at IS NOT NULL THEN
    RAISE EXCEPTION 'Only an extension supplies a requested deadline'
      USING ERRCODE='23514',CONSTRAINT='entitlement_admin_intent_required';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER entitlement_admin_action_intent_guard
BEFORE INSERT ON members.entitlement_admin_actions
FOR EACH ROW EXECUTE FUNCTION members.require_entitlement_admin_intent();
