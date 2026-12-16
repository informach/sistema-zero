CREATE TABLE "arquipelago"."permissoes_da_crianca" (
	"conta_id" uuid NOT NULL,
	"perfil_id" uuid NOT NULL,
	"visitas_de_irmaos" boolean NOT NULL,
	"visitas_de_outras_criancas" boolean NOT NULL,
	"fotos_no_clube" boolean NOT NULL,
	"atualizado_em" timestamp with time zone NOT NULL,
	CONSTRAINT "permissoes_da_crianca_conta_id_perfil_id_pk" PRIMARY KEY("conta_id","perfil_id")
);
