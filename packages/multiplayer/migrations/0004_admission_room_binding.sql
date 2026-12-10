ALTER TABLE "multiplayer"."admission_requests" DROP CONSTRAINT "admission_requests_invitation_id_room_invitations_id_fk";
--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_invitation_room_fk" FOREIGN KEY ("invitation_id","room_id") REFERENCES "multiplayer"."room_invitations"("id","room_id") ON DELETE no action ON UPDATE no action;