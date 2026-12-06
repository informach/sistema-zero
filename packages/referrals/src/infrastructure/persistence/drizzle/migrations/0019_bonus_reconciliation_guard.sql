-- Custom SQL migration file, put your code below! --
-- No historical rows are rewritten. Old containers cannot mature/pay without the new frame.
CREATE FUNCTION referrals.check_bonus_acceptance_window_v1() RETURNS void LANGUAGE plpgsql AS $$
DECLARE checked timestamptz; deadline timestamptz; observed timestamptz := clock_timestamp();
BEGIN
  checked := NULLIF(current_setting('referrals.bonus_source_checked_at', true), '')::timestamptz;
  deadline := NULLIF(current_setting('referrals.bonus_source_valid_until', true), '')::timestamptz;
  IF checked IS NULL OR deadline IS NULL OR checked > observed OR deadline <= observed
     OR deadline <= checked OR deadline - checked > interval '2 seconds' THEN
    RAISE EXCEPTION 'bonus financial acceptance window closed' USING ERRCODE = '23514';
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION referrals.guard_bonus_immutability_v1() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.bonus_cents IS DISTINCT FROM OLD.bonus_cents
     OR (OLD.bonus_basis_context IS NOT NULL AND NEW.bonus_basis_context IS DISTINCT FROM OLD.bonus_basis_context)
     OR (OLD.paid_bonus_cents IS NOT NULL AND NEW.paid_bonus_cents IS DISTINCT FROM OLD.paid_bonus_cents) THEN
    RAISE EXCEPTION 'original bonus and paid amount are immutable' USING ERRCODE = '23514';
  END IF;
  IF OLD.paid_bonus_cents IS NOT NULL AND
     (NEW.paid_marked_at IS DISTINCT FROM OLD.paid_marked_at OR NEW.paid_marked_by IS DISTINCT FROM OLD.paid_marked_by OR NEW.note IS DISTINCT FROM OLD.note OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'qualified payout marker is immutable' USING ERRCODE = '23514';
  END IF;
  IF OLD.bonus_basis_context IS NOT NULL AND
     (NEW.payment_id IS DISTINCT FROM OLD.payment_id OR NEW.amount_cents IS DISTINCT FROM OLD.amount_cents
      OR NEW.ambassador_id IS DISTINCT FROM OLD.ambassador_id OR NEW.code_id IS DISTINCT FROM OLD.code_id) THEN
    RAISE EXCEPTION 'bonus payment coordinates are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER conversion_bonus_immutability BEFORE UPDATE ON referrals.conversions
FOR EACH ROW EXECUTE FUNCTION referrals.guard_bonus_immutability_v1();
--> statement-breakpoint
CREATE FUNCTION referrals.guard_bonus_entry_v1() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION 'bonus ledger is append only' USING ERRCODE = '23514'; END IF;
  IF (NEW.operation_id IS NULL) IS DISTINCT FROM (NEW.receipt IS NULL)
     OR (NEW.operation_id IS NOT NULL AND (NEW.data->>'operationId' IS DISTINCT FROM NEW.operation_id::text
       OR NEW.data->>'kind' NOT IN ('payment','settlement','legacy_review')))
     OR (NEW.operation_id IS NULL AND NEW.data->>'kind' NOT IN ('source','refund')) THEN
    RAISE EXCEPTION 'bonus receipt shape invalid' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER conversion_bonus_entry_immutable BEFORE INSERT OR UPDATE OR DELETE ON referrals.conversion_bonus_reconciliation_entries
FOR EACH ROW EXECUTE FUNCTION referrals.guard_bonus_entry_v1();
--> statement-breakpoint
CREATE FUNCTION referrals.guard_bonus_commit_v1() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'conversion_bonus_reconciliation_entries' THEN
    PERFORM referrals.check_bonus_acceptance_window_v1();
  ELSIF TG_OP = 'INSERT' THEN
    IF NEW.bonus_basis_context IS NOT NULL OR NEW.paid_bonus_cents IS NOT NULL OR NEW.status IN ('eligible','paid') THEN
      PERFORM referrals.check_bonus_acceptance_window_v1();
    END IF;
  ELSIF (NEW.status IN ('eligible','paid') AND NEW.status IS DISTINCT FROM OLD.status)
     OR NEW.bonus_basis_context IS DISTINCT FROM OLD.bonus_basis_context
     OR NEW.paid_bonus_cents IS DISTINCT FROM OLD.paid_bonus_cents THEN
    PERFORM referrals.check_bonus_acceptance_window_v1();
    IF NEW.status = 'paid' AND OLD.status <> 'paid' AND (NEW.paid_bonus_cents IS NULL OR NOT EXISTS (
      SELECT 1 FROM referrals.conversion_bonus_reconciliation_entries e
      WHERE e.conversion_id = NEW.id AND e.data->>'kind' = 'payment'
        AND (e.data->>'expectedBonusCents')::numeric = NEW.paid_bonus_cents
    )) THEN RAISE EXCEPTION 'qualified bonus payout receipt required' USING ERRCODE = '23514'; END IF;
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER conversion_bonus_commit AFTER INSERT OR UPDATE ON referrals.conversions
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION referrals.guard_bonus_commit_v1();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER conversion_bonus_entry_commit AFTER INSERT ON referrals.conversion_bonus_reconciliation_entries
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION referrals.guard_bonus_commit_v1();
