-- Proveniência durável por domínio: INSERT-only inclusive quando a relação está vazia.
-- Não existe exceção por GUC, sessão, usuário, job ou estado da replicação.
CREATE FUNCTION members.guard_subject_domain_origins() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID NOT IN (
    'members.subject_domain_origins'::regclass,
    'members.subject_domain_review_receipts'::regclass
  ) THEN
    RAISE EXCEPTION 'Subject domain relation is not registered' USING ERRCODE='23514';
  END IF;
  RAISE EXCEPTION 'Subject domain origin records are immutable' USING ERRCODE='23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER subject_domain_origins_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.subject_domain_origins
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_subject_domain_origins();
--> statement-breakpoint
CREATE TRIGGER subject_domain_reviews_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.subject_domain_review_receipts
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_subject_domain_origins();
--> statement-breakpoint
ALTER TABLE members.subject_domain_origins ENABLE ALWAYS TRIGGER subject_domain_origins_immutable;
--> statement-breakpoint
ALTER TABLE members.subject_domain_review_receipts ENABLE ALWAYS TRIGGER subject_domain_reviews_immutable;
