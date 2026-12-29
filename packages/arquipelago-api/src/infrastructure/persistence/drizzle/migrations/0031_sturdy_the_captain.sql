CREATE TABLE "arquipelago"."recibos_da_exclusao_da_crianca" (
	"operacao_id" uuid PRIMARY KEY NOT NULL,
	"perfil_id" uuid NOT NULL,
	"hash_do_pedido" varchar(64) NOT NULL,
	"recibo" jsonb NOT NULL,
	"concluido_em" timestamp with time zone NOT NULL,
	CONSTRAINT "recibos_da_exclusao_check" CHECK ("arquipelago"."recibos_da_exclusao_da_crianca"."hash_do_pedido" ~ '^[a-f0-9]{64}$' and jsonb_typeof("arquipelago"."recibos_da_exclusao_da_crianca"."recibo")='object')
);
