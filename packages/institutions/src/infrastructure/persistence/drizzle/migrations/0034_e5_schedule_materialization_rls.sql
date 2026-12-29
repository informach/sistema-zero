-- Oficinas da escola E-5: o espaço grava o resultado do Members na agenda (a turma do live). Só
-- esta coluna a mais; o resto da agenda continua como na 0032.
GRANT UPDATE ("materialization") ON "institutions"."workshop_schedules" TO institutions_tenant;
