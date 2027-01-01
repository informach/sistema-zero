CREATE TABLE "arquipelago"."patios" (
	"perfil_id" uuid PRIMARY KEY NOT NULL,
	"revisao" integer NOT NULL,
	"dados" jsonb NOT NULL,
	"atualizado_em" timestamp with time zone NOT NULL
);
