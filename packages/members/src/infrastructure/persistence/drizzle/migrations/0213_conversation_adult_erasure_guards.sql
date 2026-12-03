-- 0194 remains historical. The only new exception is a DELETE in the original purge transaction.
CREATE OR REPLACE FUNCTION members.guard_legacy_conversation_source() RETURNS trigger
LANGUAGE plpgsql VOLATILE AS $$
DECLARE current_mode text;
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('conversation-source:teacher-conversations-v1',0));
  SELECT mode INTO current_mode FROM members.conversation_source_controls
    WHERE source='teacher-conversations-v1' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='PZ002', MESSAGE='Conversation source control unavailable';
  END IF;
  IF current_mode='legacy' THEN RETURN NULL; END IF;
  IF current_mode='canonical' AND TG_OP='DELETE' AND EXISTS (
    SELECT 1 FROM members.conversation_adult_purge_intents i
    WHERE i.transaction_id=pg_current_xact_id()::text
      AND i.created_at>=i.purpose_checked_at AND i.created_at<i.purpose_valid_until
      AND clock_timestamp()>=i.purpose_checked_at AND clock_timestamp()<i.purpose_valid_until
  ) THEN RETURN NULL; END IF;
  RAISE EXCEPTION USING ERRCODE='PZ001', MESSAGE='Legacy conversation source paused';
END;
$$;
--> statement-breakpoint
CREATE FUNCTION members.guard_legacy_conversation_adult_delete() RETURNS trigger
LANGUAGE plpgsql VOLATILE AS $$
DECLARE current_mode text; root_id uuid; old_subject uuid;
BEGIN
  SELECT mode INTO current_mode FROM members.conversation_source_controls
    WHERE source='teacher-conversations-v1' FOR SHARE;
  IF current_mode='legacy' THEN RETURN OLD; END IF;
  IF TG_TABLE_NAME='teacher_threads' THEN root_id:=OLD.id; old_subject:=OLD.user_id;
  ELSE root_id:=OLD.thread_id; old_subject:=NULL; END IF;
  IF current_mode='canonical' AND EXISTS (
    SELECT 1 FROM members.conversation_adult_purge_roots r
    JOIN members.conversation_adult_purge_intents i
      ON i.operation_id=r.operation_id AND i.target_account_id=r.target_account_id
    JOIN members.conversation_history_imports im ON im.id=r.import_id AND im.conversation_id=r.conversation_id
    JOIN members.conversation_history_classification_heads h
      ON h.conversation_id=im.conversation_id AND h.classification_id=im.classification_id AND h.plan_id=im.classification_plan_id
    JOIN members.conversation_history_classifications d
      ON d.id=h.classification_id AND d.plan_id=h.plan_id AND d.conversation_id=h.conversation_id
    JOIN members.learning_conversations c ON c.id=r.conversation_id
    WHERE r.conversation_id=root_id AND r.kind='imported'
      AND i.transaction_id=pg_current_xact_id()::text
      AND i.created_at>=i.purpose_checked_at AND i.created_at<i.purpose_valid_until
      AND clock_timestamp()>=i.purpose_checked_at AND clock_timestamp()<i.purpose_valid_until
      AND (old_subject IS NULL OR old_subject=r.target_account_id)
      AND im.subject_kind='adult_account' AND im.source_user_id=r.target_account_id
      AND im.creator_account_snapshot_id=r.target_account_id
      AND d.state='classified' AND d.subject_kind='adult_account'
      AND d.source_user_id=r.target_account_id AND d.creator_account_snapshot_id=r.target_account_id
      AND c.subject_kind='adult_account' AND c.subject_id=r.target_account_id AND c.creator_account_snapshot_id=r.target_account_id
      AND r.record->>'operationId'=i.operation_id::text
      AND r.record->>'targetAccountId'=i.target_account_id::text
      AND r.record->>'purposeHash'=i.purpose_hash
      AND r.record->>'requestHash'=i.request_hash
      AND r.record->>'namespace'='adult_account'
      AND r.record->'legacy'->>'importId'=im.id::text
      AND r.record->'legacy'->>'sourceHash'=im.source_hash
      AND r.record->'legacy'->>'targetHash'=im.target_hash
      AND r.record->'legacy'->>'importResultHash'=im.result_hash
      AND r.record->'legacy'->>'importRequestHash'=im.request_hash
      AND r.record->'legacy'->>'classificationId'=d.id::text
  ) THEN RETURN OLD; END IF;
  RAISE EXCEPTION USING ERRCODE='PZ003', MESSAGE='Legacy conversation deletion is not qualified';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER teacher_threads_adult_delete_guard BEFORE DELETE ON members.teacher_threads
FOR EACH ROW EXECUTE FUNCTION members.guard_legacy_conversation_adult_delete();
--> statement-breakpoint
CREATE TRIGGER teacher_messages_adult_delete_guard BEFORE DELETE ON members.teacher_messages
FOR EACH ROW EXECUTE FUNCTION members.guard_legacy_conversation_adult_delete();
--> statement-breakpoint
CREATE TRIGGER teacher_thread_staff_reads_adult_delete_guard BEFORE DELETE ON members.teacher_thread_staff_reads
FOR EACH ROW EXECUTE FUNCTION members.guard_legacy_conversation_adult_delete();
