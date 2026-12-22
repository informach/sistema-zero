CREATE TABLE "auth"."sponsored_play_guest_codes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"guest_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "sponsored_play_guest_codes_window" CHECK ("auth"."sponsored_play_guest_codes"."expires_at" > "auth"."sponsored_play_guest_codes"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."sponsored_play_guest_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"guest_id" uuid NOT NULL,
	"code_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "sponsored_play_guest_sessions_window" CHECK ("auth"."sponsored_play_guest_sessions"."expires_at" > "auth"."sponsored_play_guest_sessions"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."sponsored_play_guests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sponsor_user_id" uuid NOT NULL,
	"slot" integer NOT NULL,
	"animal" text NOT NULL,
	"color" text NOT NULL,
	"number" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "sponsored_play_guests_slot" CHECK ("auth"."sponsored_play_guests"."slot" between 1 and 3),
	CONSTRAINT "sponsored_play_guests_number" CHECK ("auth"."sponsored_play_guests"."number" between 1 and 99),
	CONSTRAINT "sponsored_play_guests_animal" CHECK ("auth"."sponsored_play_guests"."animal" in ('raposa','coruja','tartaruga','baleia','girafa','zebra','abelha','lontra','panda','tucano','golfinho','coelho','pinguim','esquilo','polvo','gato')),
	CONSTRAINT "sponsored_play_guests_color" CHECK ("auth"."sponsored_play_guests"."color" in ('azul','verde','roxo','amarelo','vermelho','laranja','rosa','dourado','prateado','turquesa')),
	CONSTRAINT "sponsored_play_guests_deleted_after_created" CHECK ("auth"."sponsored_play_guests"."deleted_at" is null or "auth"."sponsored_play_guests"."deleted_at" >= "auth"."sponsored_play_guests"."created_at")
);
--> statement-breakpoint
ALTER TABLE "auth"."sponsored_play_guest_codes" ADD CONSTRAINT "sponsored_play_guest_codes_guest_id_sponsored_play_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "auth"."sponsored_play_guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."sponsored_play_guest_sessions" ADD CONSTRAINT "sponsored_play_guest_sessions_guest_id_sponsored_play_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "auth"."sponsored_play_guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."sponsored_play_guest_sessions" ADD CONSTRAINT "sponsored_play_guest_sessions_code_id_sponsored_play_guest_codes_id_fk" FOREIGN KEY ("code_id") REFERENCES "auth"."sponsored_play_guest_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."sponsored_play_guests" ADD CONSTRAINT "sponsored_play_guests_sponsor_user_id_users_id_fk" FOREIGN KEY ("sponsor_user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sponsored_play_guest_codes_hash_uq" ON "auth"."sponsored_play_guest_codes" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "sponsored_play_guest_codes_live_uq" ON "auth"."sponsored_play_guest_codes" USING btree ("guest_id") WHERE "auth"."sponsored_play_guest_codes"."consumed_at" is null and "auth"."sponsored_play_guest_codes"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "sponsored_play_guest_codes_expires_idx" ON "auth"."sponsored_play_guest_codes" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sponsored_play_guest_sessions_code_uq" ON "auth"."sponsored_play_guest_sessions" USING btree ("code_id");--> statement-breakpoint
CREATE INDEX "sponsored_play_guest_sessions_guest_idx" ON "auth"."sponsored_play_guest_sessions" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "sponsored_play_guest_sessions_expires_idx" ON "auth"."sponsored_play_guest_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sponsored_play_guests_live_slot_uq" ON "auth"."sponsored_play_guests" USING btree ("sponsor_user_id","slot") WHERE "auth"."sponsored_play_guests"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "sponsored_play_guests_sponsor_idx" ON "auth"."sponsored_play_guests" USING btree ("sponsor_user_id");