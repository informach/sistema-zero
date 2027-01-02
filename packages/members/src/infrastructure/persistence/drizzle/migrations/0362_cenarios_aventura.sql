CREATE TABLE members.cenario_aventura (
 revisao integer PRIMARY KEY CHECK (revisao > 0),
 operacao uuid NOT NULL UNIQUE,
 autor uuid NOT NULL,
 pedido jsonb NOT NULL,
 manifesto jsonb NOT NULL,
 criado_em timestamptz NOT NULL DEFAULT now()
);
