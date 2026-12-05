-- E1 (Sistema Zero Escola, 04/12/2026): a inscrição pelo código não existe mais. A inscrição que
-- esperava o pagamento ou a criança não tem mais como ser confirmada: vira cancelada pela equipe,
-- para não ficar aberta para sempre (e não segurar a vaga única de inscrição aberta da criança). O
-- serviço só esteve na staging, com dados de teste. O nascimento só fica na pendente da criança
-- nova (CHECK enrollments_birth_check), então sai junto. Quem pagou continua com o plano.
UPDATE "institutions"."enrollments"
SET "status" = 'cancelada',
    "ended_at" = now(),
    "ended_by" = 'equipe',
    "child_birth_date" = NULL,
    "updated_at" = now()
WHERE "status" IN ('aguardando_pagamento', 'aguardando_crianca');
