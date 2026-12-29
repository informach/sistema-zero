CREATE SCHEMA "multiplayer";
--> statement-breakpoint
CREATE TABLE "multiplayer"."admission_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"room_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"invitation_id" uuid,
	"status" text NOT NULL,
	"approved_by_account_id" uuid,
	"consent_version" bigint DEFAULT 0 NOT NULL,
	"consent_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"decided_at" timestamp with time zone,
	CONSTRAINT "admission_status_allowed" CHECK (("multiplayer"."admission_requests"."status" in ('pending','approved','denied','revoked','expired')) is true),
	CONSTRAINT "admission_consent_range" CHECK (("multiplayer"."admission_requests"."consent_version" between 0 and 9007199254740991) is true),
	CONSTRAINT "admission_approval_proof" CHECK (("multiplayer"."admission_requests"."status" <> 'approved' or ("multiplayer"."admission_requests"."approved_by_account_id" is not null and "multiplayer"."admission_requests"."consent_version" > 0 and "multiplayer"."admission_requests"."consent_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."admission_requests"."decided_at" is not null)) is true),
	CONSTRAINT "admission_expiry_order" CHECK (("multiplayer"."admission_requests"."expires_at" > "multiplayer"."admission_requests"."created_at") is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."author_room_slots" (
	"profile_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"room_id" uuid,
	"generation" bigint DEFAULT 0 NOT NULL,
	"lease_until" timestamp with time zone,
	CONSTRAINT "author_room_slots_profile_id_slot_pk" PRIMARY KEY("profile_id","slot"),
	CONSTRAINT "author_room_slot_range" CHECK (("multiplayer"."author_room_slots"."slot" between 1 and 3) is true),
	CONSTRAINT "author_room_slot_generation_range" CHECK (("multiplayer"."author_room_slots"."generation" between 0 and 4294967295) is true),
	CONSTRAINT "author_room_slot_lease_shape" CHECK ((("multiplayer"."author_room_slots"."room_id" is null) = ("multiplayer"."author_room_slots"."lease_until" is null)) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."event_inbox" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"source_version" bigint NOT NULL,
	"payload_hash" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	CONSTRAINT "event_inbox_version_range" CHECK (("multiplayer"."event_inbox"."source_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "event_inbox_hash_shape" CHECK (("multiplayer"."event_inbox"."payload_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "event_inbox_source_shape" CHECK (("multiplayer"."event_inbox"."source" ~ '^[a-z][a-z0-9.-]{0,47}$') is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."host_room_leases" (
	"host_profile_id" uuid PRIMARY KEY NOT NULL,
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"lease_until" timestamp with time zone NOT NULL,
	CONSTRAINT "host_room_lease_room_uq" UNIQUE("room_id"),
	CONSTRAINT "host_room_lease_generation_range" CHECK (("multiplayer"."host_room_leases"."generation" between 1 and 4294967295) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."idempotency_keys" (
	"actor_id" uuid NOT NULL,
	"operation" text NOT NULL,
	"key_hash" text NOT NULL,
	"payload_hash" text NOT NULL,
	"result_room_id" uuid,
	"status" text NOT NULL,
	"response_status" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "idempotency_keys_actor_id_operation_key_hash_pk" PRIMARY KEY("actor_id","operation","key_hash"),
	CONSTRAINT "idempotency_hashes_shape" CHECK (("multiplayer"."idempotency_keys"."key_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."idempotency_keys"."payload_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "idempotency_operation_length" CHECK ((length("multiplayer"."idempotency_keys"."operation") between 1 and 48) is true),
	CONSTRAINT "idempotency_status_shape" CHECK ((("multiplayer"."idempotency_keys"."status" = 'pending' and "multiplayer"."idempotency_keys"."response_status" is null) or ("multiplayer"."idempotency_keys"."status" = 'complete' and "multiplayer"."idempotency_keys"."response_status" between 200 and 599)) is true),
	CONSTRAINT "idempotency_expiry_order" CHECK (("multiplayer"."idempotency_keys"."expires_at" > "multiplayer"."idempotency_keys"."created_at") is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."outbox" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"aggregate_version" bigint NOT NULL,
	"kind" text NOT NULL,
	"private_payload_ref" text NOT NULL,
	"payload_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"available_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"lease_owner" uuid,
	"lease_until" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "outbox_version_range" CHECK (("multiplayer"."outbox"."aggregate_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "outbox_payload_shape" CHECK (("multiplayer"."outbox"."payload_hash" ~ '^[a-f0-9]{64}$' and length("multiplayer"."outbox"."private_payload_ref") between 1 and 512) is true),
	CONSTRAINT "outbox_kind_shape" CHECK (("multiplayer"."outbox"."kind" ~ '^[a-z][a-z0-9.-]{0,95}$') is true),
	CONSTRAINT "outbox_attempts_range" CHECK (("multiplayer"."outbox"."attempts" between 0 and 2147483647) is true),
	CONSTRAINT "outbox_lease_shape" CHECK ((("multiplayer"."outbox"."lease_owner" is null) = ("multiplayer"."outbox"."lease_until" is null)) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."reports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"room_id" uuid,
	"reporter_profile_id" uuid,
	"anonymized_at" timestamp with time zone,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"correlation_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"closed_by_account_id" uuid,
	CONSTRAINT "report_reason_allowed" CHECK (("multiplayer"."reports"."reason" in ('unsafe-content','unexpected-player','other')) is true),
	CONSTRAINT "report_identity_shape" CHECK (("multiplayer"."reports"."reporter_profile_id" is not null or "multiplayer"."reports"."anonymized_at" is not null) is true),
	CONSTRAINT "report_close_shape" CHECK ((("multiplayer"."reports"."status" = 'open' and "multiplayer"."reports"."closed_at" is null and "multiplayer"."reports"."closed_by_account_id" is null) or ("multiplayer"."reports"."status" = 'closed' and "multiplayer"."reports"."closed_at" is not null and "multiplayer"."reports"."closed_by_account_id" is not null)) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_checkpoints" (
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"cursor" bigint NOT NULL,
	"tick" bigint NOT NULL,
	"rules_hash" text NOT NULL,
	"kernel_hash" text NOT NULL,
	"blob_ref" text NOT NULL,
	"blob_hash" text NOT NULL,
	"key_id" text NOT NULL,
	"nonce" text NOT NULL,
	"tag" text NOT NULL,
	"plain_bytes" integer NOT NULL,
	"stored_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_checkpoints_room_id_generation_cursor_pk" PRIMARY KEY("room_id","generation","cursor"),
	CONSTRAINT "room_checkpoint_blob_uq" UNIQUE("blob_ref"),
	CONSTRAINT "room_checkpoint_counters" CHECK (("multiplayer"."room_checkpoints"."generation" between 1 and 4294967295 and "multiplayer"."room_checkpoints"."cursor" between 0 and 4294967295 and "multiplayer"."room_checkpoints"."tick" between 0 and 4294967295) is true),
	CONSTRAINT "room_checkpoint_hashes" CHECK (("multiplayer"."room_checkpoints"."rules_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."room_checkpoints"."kernel_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "room_checkpoint_blob_shape" CHECK ((length("multiplayer"."room_checkpoints"."blob_ref") between 1 and 512 and "multiplayer"."room_checkpoints"."blob_hash" ~ '^[a-f0-9]{64}$' and length("multiplayer"."room_checkpoints"."key_id") between 1 and 64 and "multiplayer"."room_checkpoints"."nonce" ~ '^[a-f0-9]{24}$' and "multiplayer"."room_checkpoints"."tag" ~ '^[a-f0-9]{32}$') is true),
	CONSTRAINT "room_checkpoint_blob_sizes" CHECK (("multiplayer"."room_checkpoints"."plain_bytes" between 1 and 2097152 and "multiplayer"."room_checkpoints"."stored_bytes" between 1 and 2101248) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_commands" (
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"cursor" bigint NOT NULL,
	"profile_id" uuid NOT NULL,
	"player_slot" smallint NOT NULL,
	"seat_epoch" bigint NOT NULL,
	"operation_id" uuid NOT NULL,
	"tick" bigint NOT NULL,
	"payload_hash" text NOT NULL,
	"private_journal_ref" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_commands_room_id_generation_cursor_pk" PRIMARY KEY("room_id","generation","cursor"),
	CONSTRAINT "room_command_operation_uq" UNIQUE("room_id","profile_id","operation_id"),
	CONSTRAINT "room_command_counters_range" CHECK (("multiplayer"."room_commands"."generation" between 1 and 4294967295 and "multiplayer"."room_commands"."cursor" between 1 and 4294967295 and "multiplayer"."room_commands"."tick" between 0 and 4294967295) is true),
	CONSTRAINT "room_command_hash_shape" CHECK (("multiplayer"."room_commands"."payload_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "room_command_seat_range" CHECK (("multiplayer"."room_commands"."player_slot" between 1 and 4 and "multiplayer"."room_commands"."seat_epoch" between 1 and 4294967295) is true),
	CONSTRAINT "room_command_ref_length" CHECK ((length("multiplayer"."room_commands"."private_journal_ref") between 1 and 512) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"kind" text NOT NULL,
	"actor_profile_id" uuid,
	"correlation_id" uuid NOT NULL,
	"private_details_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_event_generation_range" CHECK (("multiplayer"."room_events"."generation" between 1 and 4294967295) is true),
	CONSTRAINT "room_event_kind_shape" CHECK (("multiplayer"."room_events"."kind" ~ '^[a-z][a-z0-9.-]{0,95}$') is true),
	CONSTRAINT "room_event_details_length" CHECK (("multiplayer"."room_events"."private_details_ref" is null or length("multiplayer"."room_events"."private_details_ref") between 1 and 512) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_input_batches" (
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"first_tick" bigint NOT NULL,
	"last_tick" bigint NOT NULL,
	"first_cursor" bigint NOT NULL,
	"last_cursor" bigint NOT NULL,
	"blob_ref" text NOT NULL,
	"blob_hash" text NOT NULL,
	"key_id" text NOT NULL,
	"nonce" text NOT NULL,
	"tag" text NOT NULL,
	"plain_bytes" integer NOT NULL,
	"stored_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_input_batches_room_id_generation_first_tick_last_tick_pk" PRIMARY KEY("room_id","generation","first_tick","last_tick"),
	CONSTRAINT "room_input_blob_uq" UNIQUE("blob_ref"),
	CONSTRAINT "room_input_tick_range" CHECK (("multiplayer"."room_input_batches"."generation" between 1 and 4294967295 and "multiplayer"."room_input_batches"."first_tick" between 0 and 4294967295 and "multiplayer"."room_input_batches"."last_tick" between "multiplayer"."room_input_batches"."first_tick" and 4294967295) is true),
	CONSTRAINT "room_input_cursor_range" CHECK (("multiplayer"."room_input_batches"."first_cursor" between 0 and 4294967295 and "multiplayer"."room_input_batches"."last_cursor" between "multiplayer"."room_input_batches"."first_cursor" and 4294967295) is true),
	CONSTRAINT "room_input_blob_shape" CHECK ((length("multiplayer"."room_input_batches"."blob_ref") between 1 and 512 and "multiplayer"."room_input_batches"."blob_hash" ~ '^[a-f0-9]{64}$' and length("multiplayer"."room_input_batches"."key_id") between 1 and 64 and "multiplayer"."room_input_batches"."nonce" ~ '^[a-f0-9]{24}$' and "multiplayer"."room_input_batches"."tag" ~ '^[a-f0-9]{32}$') is true),
	CONSTRAINT "room_input_blob_sizes" CHECK (("multiplayer"."room_input_batches"."plain_bytes" between 1 and 2097152 and "multiplayer"."room_input_batches"."stored_bytes" between 1 and 2101248) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_invitations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"room_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"issuer_profile_id" uuid NOT NULL,
	"recipient_profile_id" uuid,
	"scope_kind" text NOT NULL,
	"scope_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "room_invitation_token_uq" UNIQUE("token_hash"),
	CONSTRAINT "room_invitation_hash_shape" CHECK (("multiplayer"."room_invitations"."token_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "room_invitation_scope_shape" CHECK ((("multiplayer"."room_invitations"."scope_kind" = 'closed' and "multiplayer"."room_invitations"."scope_id" is null) or ("multiplayer"."room_invitations"."scope_kind" in ('family','institution') and "multiplayer"."room_invitations"."scope_id" is not null)) is true),
	CONSTRAINT "room_invitation_expiry_order" CHECK (("multiplayer"."room_invitations"."expires_at" > "multiplayer"."room_invitations"."created_at") is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_participants" (
	"room_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"seat_epoch" bigint NOT NULL,
	"reserved_seat_epoch" bigint,
	"status" text NOT NULL,
	"joined_at" timestamp with time zone NOT NULL,
	"reconnect_until" timestamp with time zone,
	"left_at" timestamp with time zone,
	CONSTRAINT "room_participants_room_id_profile_id_pk" PRIMARY KEY("room_id","profile_id"),
	CONSTRAINT "room_participant_slot_range" CHECK (("multiplayer"."room_participants"."slot" between 1 and 4) is true),
	CONSTRAINT "room_participant_epoch_range" CHECK (("multiplayer"."room_participants"."seat_epoch" between 1 and 4294967295) is true),
	CONSTRAINT "room_participant_status_allowed" CHECK (("multiplayer"."room_participants"."status" in ('reserved','connected','reconnecting','left')) is true),
	CONSTRAINT "room_participant_epoch_shape" CHECK ((("multiplayer"."room_participants"."status" = 'left' and "multiplayer"."room_participants"."reserved_seat_epoch" is null and "multiplayer"."room_participants"."left_at" is not null) or ("multiplayer"."room_participants"."status" <> 'left' and "multiplayer"."room_participants"."reserved_seat_epoch" = "multiplayer"."room_participants"."seat_epoch" and "multiplayer"."room_participants"."left_at" is null)) is true),
	CONSTRAINT "room_participant_reconnect_shape" CHECK ((("multiplayer"."room_participants"."status" = 'reconnecting') = ("multiplayer"."room_participants"."reconnect_until" is not null)) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."room_seats" (
	"room_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"seat_epoch" bigint NOT NULL,
	CONSTRAINT "room_seats_room_id_slot_pk" PRIMARY KEY("room_id","slot"),
	CONSTRAINT "room_seats_epoch_uq" UNIQUE("room_id","slot","seat_epoch"),
	CONSTRAINT "room_seat_slot_range" CHECK (("multiplayer"."room_seats"."slot" between 1 and 4) is true),
	CONSTRAINT "room_seat_epoch_range" CHECK (("multiplayer"."room_seats"."seat_epoch" between 1 and 4294967295) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."rooms" (
	"id" uuid PRIMARY KEY NOT NULL,
	"publication_id" uuid NOT NULL,
	"revision" text NOT NULL,
	"author_account_id" uuid NOT NULL,
	"author_profile_id" uuid NOT NULL,
	"author_slot" smallint NOT NULL,
	"audience" text NOT NULL,
	"ownership_version" bigint NOT NULL,
	"ownership_receipt_hash" text NOT NULL,
	"space_kind" text NOT NULL,
	"space_id" uuid,
	"host_profile_id" uuid NOT NULL,
	"status" text DEFAULT 'reserved' NOT NULL,
	"generation" bigint NOT NULL,
	"process_id" uuid NOT NULL,
	"lease_until" timestamp with time zone NOT NULL,
	"access_end" timestamp with time zone,
	"rights_epoch" bigint NOT NULL,
	"policy_version" bigint NOT NULL,
	"rules_hash" text NOT NULL,
	"kernel_hash" text NOT NULL,
	"manifest" jsonb NOT NULL,
	"durable_tick" bigint DEFAULT 0 NOT NULL,
	"durable_cursor" bigint DEFAULT 0 NOT NULL,
	"checkpoint_cursor" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"close_reason" text,
	CONSTRAINT "rooms_id_generation_uq" UNIQUE("id","generation"),
	CONSTRAINT "rooms_artifact_hashes_uq" UNIQUE("id","rules_hash","kernel_hash"),
	CONSTRAINT "rooms_author_slot_id_uq" UNIQUE("author_profile_id","author_slot","id"),
	CONSTRAINT "rooms_host_id_uq" UNIQUE("host_profile_id","id"),
	CONSTRAINT "rooms_author_slot_range" CHECK (("multiplayer"."rooms"."author_slot" between 1 and 3) is true),
	CONSTRAINT "rooms_generation_range" CHECK (("multiplayer"."rooms"."generation" between 1 and 4294967295) is true),
	CONSTRAINT "rooms_versions_range" CHECK (("multiplayer"."rooms"."ownership_version" between 1 and 9007199254740991 and "multiplayer"."rooms"."rights_epoch" between 0 and 9007199254740991 and "multiplayer"."rooms"."policy_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "rooms_tick_cursor_range" CHECK (("multiplayer"."rooms"."durable_tick" between 0 and 4294967295 and "multiplayer"."rooms"."durable_cursor" between 0 and 4294967295 and "multiplayer"."rooms"."checkpoint_cursor" between 0 and "multiplayer"."rooms"."durable_cursor") is true),
	CONSTRAINT "rooms_audience_allowed" CHECK (("multiplayer"."rooms"."audience" in ('kids','adult')) is true),
	CONSTRAINT "rooms_status_allowed" CHECK (("multiplayer"."rooms"."status" in ('reserved','lobby','running','recovering','draining','closed')) is true),
	CONSTRAINT "rooms_space_shape" CHECK ((("multiplayer"."rooms"."space_kind" = 'public' and "multiplayer"."rooms"."space_id" is null) or ("multiplayer"."rooms"."space_kind" in ('family','institution') and "multiplayer"."rooms"."space_id" is not null)) is true),
	CONSTRAINT "rooms_revision_length" CHECK ((length("multiplayer"."rooms"."revision") between 1 and 160) is true),
	CONSTRAINT "rooms_hashes_shape" CHECK (("multiplayer"."rooms"."rules_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."rooms"."kernel_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."rooms"."ownership_receipt_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "rooms_manifest_shape" CHECK ((jsonb_typeof("multiplayer"."rooms"."manifest") = 'object' and octet_length("multiplayer"."rooms"."manifest"::text) <= 4096 and "multiplayer"."rooms"."manifest"->>'rulesHash' = "multiplayer"."rooms"."rules_hash" and "multiplayer"."rooms"."manifest"->>'kernelHash' = "multiplayer"."rooms"."kernel_hash" and "multiplayer"."rooms"."manifest"->>'protocolVersion' = '1') is true),
	CONSTRAINT "rooms_closed_shape" CHECK ((("multiplayer"."rooms"."status" = 'closed' and "multiplayer"."rooms"."closed_at" is not null and "multiplayer"."rooms"."close_reason" is not null) or ("multiplayer"."rooms"."status" <> 'closed' and "multiplayer"."rooms"."closed_at" is null and "multiplayer"."rooms"."close_reason" is null)) is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."trusted_play_links" (
	"id" uuid PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"issuer_profile_id" uuid NOT NULL,
	"recipient_profile_id" uuid NOT NULL,
	"room_id" uuid,
	"scope_kind" text NOT NULL,
	"scope_id" uuid NOT NULL,
	"consent_version" bigint NOT NULL,
	"consent_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "trusted_play_token_uq" UNIQUE("token_hash"),
	CONSTRAINT "trusted_play_hashes_shape" CHECK (("multiplayer"."trusted_play_links"."token_hash" ~ '^[a-f0-9]{64}$' and "multiplayer"."trusted_play_links"."consent_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "trusted_play_consent_range" CHECK (("multiplayer"."trusted_play_links"."consent_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "trusted_play_scope_shape" CHECK ((("multiplayer"."trusted_play_links"."scope_kind" = 'room' and "multiplayer"."trusted_play_links"."room_id" is not null and "multiplayer"."trusted_play_links"."scope_id" = "multiplayer"."trusted_play_links"."room_id") or ("multiplayer"."trusted_play_links"."scope_kind" in ('family','institution') and "multiplayer"."trusted_play_links"."room_id" is null)) is true),
	CONSTRAINT "trusted_play_distinct_profiles" CHECK (("multiplayer"."trusted_play_links"."issuer_profile_id" <> "multiplayer"."trusted_play_links"."recipient_profile_id") is true),
	CONSTRAINT "trusted_play_expiry_order" CHECK (("multiplayer"."trusted_play_links"."expires_at" > "multiplayer"."trusted_play_links"."created_at") is true)
);
--> statement-breakpoint
CREATE TABLE "multiplayer"."upgrade_ticket_uses" (
	"jti_hash" text PRIMARY KEY NOT NULL,
	"room_id" uuid NOT NULL,
	"generation" bigint NOT NULL,
	"profile_id" uuid NOT NULL,
	"process_id" uuid NOT NULL,
	"consumed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "upgrade_ticket_hash_shape" CHECK (("multiplayer"."upgrade_ticket_uses"."jti_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "upgrade_ticket_generation_range" CHECK (("multiplayer"."upgrade_ticket_uses"."generation" between 1 and 4294967295) is true),
	CONSTRAINT "upgrade_ticket_expiry_order" CHECK (("multiplayer"."upgrade_ticket_uses"."expires_at" > "multiplayer"."upgrade_ticket_uses"."consumed_at") is true)
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_requests_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_requests_invitation_id_room_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "multiplayer"."room_invitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD CONSTRAINT "author_room_slot_binding_fk" FOREIGN KEY ("profile_id","slot","room_id") REFERENCES "multiplayer"."rooms"("author_profile_id","author_slot","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD CONSTRAINT "author_room_slot_generation_fk" FOREIGN KEY ("room_id","generation") REFERENCES "multiplayer"."rooms"("id","generation") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "multiplayer"."host_room_leases" ADD CONSTRAINT "host_room_lease_binding_fk" FOREIGN KEY ("host_profile_id","room_id") REFERENCES "multiplayer"."rooms"("host_profile_id","id") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "multiplayer"."host_room_leases" ADD CONSTRAINT "host_room_lease_generation_fk" FOREIGN KEY ("room_id","generation") REFERENCES "multiplayer"."rooms"("id","generation") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "multiplayer"."idempotency_keys" ADD CONSTRAINT "idempotency_keys_result_room_id_rooms_id_fk" FOREIGN KEY ("result_room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."reports" ADD CONSTRAINT "reports_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_checkpoints" ADD CONSTRAINT "room_checkpoints_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_checkpoints" ADD CONSTRAINT "room_checkpoint_artifact_fk" FOREIGN KEY ("room_id","rules_hash","kernel_hash") REFERENCES "multiplayer"."rooms"("id","rules_hash","kernel_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_commands" ADD CONSTRAINT "room_commands_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_events" ADD CONSTRAINT "room_events_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_input_batches" ADD CONSTRAINT "room_input_batches_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_invitations" ADD CONSTRAINT "room_invitations_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_participants" ADD CONSTRAINT "room_participants_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_participants" ADD CONSTRAINT "room_participant_current_seat_fk" FOREIGN KEY ("room_id","slot","reserved_seat_epoch") REFERENCES "multiplayer"."room_seats"("room_id","slot","seat_epoch") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_seats" ADD CONSTRAINT "room_seats_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."trusted_play_links" ADD CONSTRAINT "trusted_play_links_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."upgrade_ticket_uses" ADD CONSTRAINT "upgrade_ticket_uses_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admission_pending_profile_uq" ON "multiplayer"."admission_requests" USING btree ("room_id","profile_id") WHERE "multiplayer"."admission_requests"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "admission_profile_idx" ON "multiplayer"."admission_requests" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "admission_room_idx" ON "multiplayer"."admission_requests" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "admission_invitation_idx" ON "multiplayer"."admission_requests" USING btree ("invitation_id");--> statement-breakpoint
CREATE INDEX "admission_expiry_idx" ON "multiplayer"."admission_requests" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "author_room_slot_room_uq" ON "multiplayer"."author_room_slots" USING btree ("room_id") WHERE "multiplayer"."author_room_slots"."room_id" is not null;--> statement-breakpoint
CREATE INDEX "event_inbox_aggregate_idx" ON "multiplayer"."event_inbox" USING btree ("source","aggregate_id","source_version");--> statement-breakpoint
CREATE INDEX "event_inbox_pending_idx" ON "multiplayer"."event_inbox" USING btree ("received_at") WHERE "multiplayer"."event_inbox"."processed_at" is null;--> statement-breakpoint
CREATE INDEX "host_room_lease_expiry_idx" ON "multiplayer"."host_room_leases" USING btree ("lease_until");--> statement-breakpoint
CREATE INDEX "idempotency_expiry_idx" ON "multiplayer"."idempotency_keys" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idempotency_room_idx" ON "multiplayer"."idempotency_keys" USING btree ("result_room_id");--> statement-breakpoint
CREATE INDEX "outbox_ready_idx" ON "multiplayer"."outbox" USING btree ("available_at") WHERE "multiplayer"."outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "outbox_lease_idx" ON "multiplayer"."outbox" USING btree ("lease_until") WHERE "multiplayer"."outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "outbox_aggregate_idx" ON "multiplayer"."outbox" USING btree ("aggregate_id","aggregate_version");--> statement-breakpoint
CREATE INDEX "report_open_time_idx" ON "multiplayer"."reports" USING btree ("created_at") WHERE "multiplayer"."reports"."status" = 'open';--> statement-breakpoint
CREATE INDEX "report_room_idx" ON "multiplayer"."reports" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "report_reporter_idx" ON "multiplayer"."reports" USING btree ("reporter_profile_id");--> statement-breakpoint
CREATE INDEX "room_checkpoint_created_idx" ON "multiplayer"."room_checkpoints" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "room_command_profile_idx" ON "multiplayer"."room_commands" USING btree ("profile_id","room_id");--> statement-breakpoint
CREATE INDEX "room_event_room_time_idx" ON "multiplayer"."room_events" USING btree ("room_id","created_at");--> statement-breakpoint
CREATE INDEX "room_event_actor_idx" ON "multiplayer"."room_events" USING btree ("actor_profile_id");--> statement-breakpoint
CREATE INDEX "room_event_correlation_idx" ON "multiplayer"."room_events" USING btree ("correlation_id");--> statement-breakpoint
CREATE INDEX "room_input_created_idx" ON "multiplayer"."room_input_batches" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "room_invitation_room_idx" ON "multiplayer"."room_invitations" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "room_invitation_expiry_idx" ON "multiplayer"."room_invitations" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "room_invitation_issuer_idx" ON "multiplayer"."room_invitations" USING btree ("issuer_profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "room_participant_active_slot_uq" ON "multiplayer"."room_participants" USING btree ("room_id","slot") WHERE "multiplayer"."room_participants"."status" <> 'left';--> statement-breakpoint
CREATE INDEX "room_participant_profile_idx" ON "multiplayer"."room_participants" USING btree ("profile_id","room_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rooms_active_author_slot_uq" ON "multiplayer"."rooms" USING btree ("author_profile_id","author_slot") WHERE "multiplayer"."rooms"."status" <> 'closed';--> statement-breakpoint
CREATE INDEX "rooms_active_lease_idx" ON "multiplayer"."rooms" USING btree ("lease_until","id") WHERE "multiplayer"."rooms"."status" <> 'closed';--> statement-breakpoint
CREATE INDEX "rooms_publication_revision_idx" ON "multiplayer"."rooms" USING btree ("publication_id","revision");--> statement-breakpoint
CREATE INDEX "rooms_author_history_idx" ON "multiplayer"."rooms" USING btree ("author_profile_id","created_at");--> statement-breakpoint
CREATE INDEX "trusted_play_issuer_idx" ON "multiplayer"."trusted_play_links" USING btree ("issuer_profile_id");--> statement-breakpoint
CREATE INDEX "trusted_play_recipient_idx" ON "multiplayer"."trusted_play_links" USING btree ("recipient_profile_id");--> statement-breakpoint
CREATE INDEX "trusted_play_room_idx" ON "multiplayer"."trusted_play_links" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "trusted_play_expiry_idx" ON "multiplayer"."trusted_play_links" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "upgrade_ticket_room_idx" ON "multiplayer"."upgrade_ticket_uses" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "upgrade_ticket_profile_idx" ON "multiplayer"."upgrade_ticket_uses" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "upgrade_ticket_expiry_idx" ON "multiplayer"."upgrade_ticket_uses" USING btree ("expires_at");