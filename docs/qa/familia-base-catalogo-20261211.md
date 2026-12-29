# Plano base com catálogo integral

A identificação compartilhada da base familiar exigia `journey/kids`. Uma compra
com `digital_catalog/family` não gravava seu período em `purchase_source_periods`.
O extra adquirido posteriormente era recusado por ausência do período da base.
O mesmo identificador também participa das verificações comerciais do Funnel.

Reprodução SQL: branch de continuidade, 8b10a321ea, execução48699243396,
job149694340113. A seleção do catálogo e o extra do mesmo pedido passaram;
o extra de uma base vigente retornou `needs_review`. O banco descartável executou
87 casos, com86 aprovados e essa única falha. Não houve cobrança nem escrita no
banco de staging.

Reprodução focal independente em3b5a20: o teste do Core esperava reconhecer o
catálogo familiar e recebeu falso. Resultado:14 aprovados e1 falha. A correção
reconhece o catálogo integral com capacidade familiar e preserva a identificação
das compras históricas. Biblioteca avulsa e catálogo sem capacidade familiar não
viram plano base. Não reescreve snapshots, termos ou recibos antigos.

Verificação focal após a correção:31 casos,93 asserções, zero falhas, Bun1.3.11;
`family-purchased-offer.test.ts` e `purchase-delivery-existing-base.test.ts`.
Acrescentada regressão SQL com entrega da base, leitura do período e entrega de
extra posterior em seleção pendente. Sua execução em PostgreSQL real, os tipos,
o CI completo e a publicação desta correção ainda precisam ser conferidos.

Atualização: SQL0a57326e25/48701443051 aprovado nos13 jobs; tipos48701445810
e interface48701448982 também aprovados. A rodada de tipos71dc01 detectou que
a fixture tipada como entrada Zod precisava ser validada antes de fornecer a
entrega de saída; o teste foi corrigido com o schema real. CI completo0a5732
ainda em andamento. Mudanças posteriores de staging e de SIGTERM exigem a
qualificação do próximo candidato consolidado antes de promovê-lo.

O candidato anterior3b5a202ba0 passou CI48693559572, SQL48693562853,
tipos48693565849 e interface48693568834. Seu push por avanço direto em staging
acionou CI48698957752. Esses recibos não qualificam a correção descrita aqui.
