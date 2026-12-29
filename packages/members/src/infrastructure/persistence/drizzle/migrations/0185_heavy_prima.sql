CREATE TABLE "members"."profile_reservation_cancellations" (
	"reservation_operation_id" uuid PRIMARY KEY NOT NULL,
	"allocation_id" uuid NOT NULL,
	"reservation_hash" varchar(64) NOT NULL,
	"cancellation_operation_id" uuid NOT NULL,
	"cancelled_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_reservation_cancellations_allocation_uq" UNIQUE("allocation_id"),
	CONSTRAINT "profile_reservation_cancellations_operation_uq" UNIQUE("cancellation_operation_id"),
	CONSTRAINT "profile_reservation_cancellations_hash_ck" CHECK ("members"."profile_reservation_cancellations"."reservation_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "profile_reservation_cancellations_distinct_ck" CHECK ("members"."profile_reservation_cancellations"."reservation_operation_id" <> "members"."profile_reservation_cancellations"."cancellation_operation_id")
);
--> statement-breakpoint
ALTER TABLE "members"."profile_reservation_cancellations" ADD CONSTRAINT "profile_reservation_cancellations_cancellation_operation_id_access_rights_operations_id_fk" FOREIGN KEY ("cancellation_operation_id") REFERENCES "members"."access_rights_operations"("id") ON DELETE restrict ON UPDATE no action;