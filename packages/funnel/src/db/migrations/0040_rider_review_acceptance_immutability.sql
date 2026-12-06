CREATE FUNCTION "funil"."protect_rider_review_acceptance"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'rider review acceptance is immutable' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "rider_review_acceptance_immutable"
BEFORE UPDATE OR DELETE ON "funil"."rider_review_acceptances"
FOR EACH ROW EXECUTE FUNCTION "funil"."protect_rider_review_acceptance"();
--> statement-breakpoint
CREATE FUNCTION "funil"."protect_rider_review_acceptance_truncate"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "funil"."rider_review_acceptances") THEN
    RAISE EXCEPTION 'rider review acceptance is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "rider_review_acceptance_no_truncate"
BEFORE TRUNCATE ON "funil"."rider_review_acceptances"
FOR EACH STATEMENT EXECUTE FUNCTION "funil"."protect_rider_review_acceptance_truncate"();
