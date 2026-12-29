-- Custom migration scaffolded by drizzle-kit. No historical conversation is changed.
INSERT INTO members.conversation_source_controls (source, mode, version, operation_id)
VALUES ('teacher-conversations-v1', 'legacy', 0, NULL);
--> statement-breakpoint
CREATE FUNCTION members.guard_legacy_conversation_source() RETURNS trigger
LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  current_mode text;
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('conversation-source:teacher-conversations-v1', 0));
  -- The seeded row is updated, never replaced. FOR SHARE rejects stale RR snapshots.
  SELECT mode INTO current_mode FROM members.conversation_source_controls
  WHERE source = 'teacher-conversations-v1' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ002', MESSAGE = 'Conversation source control unavailable';
  END IF;
  IF current_mode <> 'legacy' THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ001', MESSAGE = 'Legacy conversation source paused';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER teacher_threads_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.teacher_threads FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_conversation_source();
--> statement-breakpoint
CREATE TRIGGER teacher_messages_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.teacher_messages FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_conversation_source();
--> statement-breakpoint
CREATE TRIGGER teacher_thread_staff_reads_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.teacher_thread_staff_reads FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_conversation_source();
