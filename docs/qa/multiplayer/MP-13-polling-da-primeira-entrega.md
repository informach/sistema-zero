# MP-13: primeira entrega no polling e checkout imediato

01/12/2026. Checkpoint revisado do bloco 3. A ordem da captura inicial ainda precisa ser resolvida, e Members ainda não consome a nova entrada na unidade financeira. MP-13 continua aberto; não publicar esse lote parcial.

O teste vermelho reproduziu criação de comprador pelo polling mesmo com a autoridade financeira indisponível. Contratos novos agora usam a mesma entrega qualificada do webhook. A entrada descobre o contrato pelo vínculo durável da fatura, sem escolher a compra pelo checkout atualmente aberto. A consulta SQL também resolve faturas posteriores da assinatura e preserva o pagamento inicial. Não houve migration.

O modo interno do polling exige o contexto autenticado da resposta, separado do JSON, nas duas consultas reais antes/depois de Auth. O consumidor da primeira resposta fica fixo na segunda; mudança do header e do corpo em conjunto continua recusada. Ausência de autoridade, pendência, estorno, indisponibilidade, vínculo ausente ou porta de entrega ausente não caem nos callbacks legados. Um contrato reconhecido mantém esse caminho mesmo sem o espelho comercial antigo. O status PAID da consulta comum continua informando o estado do dinheiro, sem substituir a prova da concessão.

As rotas de cartão, assinatura, polling, mini checkout e webhook usam uma única composição. Ela conserva a confirmação das inscrições e a conclusão da troca de plano antes do recibo, além das boas-vindas posteriores. Testes da composição real, usando o verificador e fatos financeiros explicitamente controlados, confirmam falha/retry dos passos, não repetição de Auth e ausência de e-mails antes da conclusão. Esses testes não usam o double da porta de entrega.

Os testes anteriores de despacho, inscrições e troca de plano isolam a porta nova com `fakeAcceptedDeliveryPort`. Esse double só executa os callbacks downstream e não simula autoridade financeira. Não constitui homologação de dinheiro, crédito, Auth real ou Members. A qualificação financeira tem sua matriz separada; crédito inicial ainda permanece sem autorização até o bloco de financiamento.

Verificação e revisão:

- Matriz de recuperação, entrega, composição e handler de polling: 39 testes passaram, zero falhas, 265 asserções. Inclui peer ausente/incorreto, troca durante Auth, pendência, estorno, fonte indisponível, dependência/vínculo ausentes, contato editado, pagamento antigo e falha nos passos depois do grant.
- Regressão completa do Funil: 1.012 passaram, 25 pulados, zero falhas, 227.854 asserções em 84 arquivos.
- PostgreSQL descartável: sete testes passaram, zero falhas, 57 asserções. A leitura nova encontra o contrato por fatura inicial e de renovação, inclusive com o ponteiro do lead alterado. Os 11 testes com a variável específica `MEMBER_COMMERCE_TEST_DATABASE_URL` foram pulados; esse resultado não é prova daquele conjunto.
- Astro: 487 arquivos, zero erros/avisos e 12 sugestões. A revisão corrigiu o binding de `env` da rota interna e duas tipagens de teste. O caso pendente usa status da fonte e conjunto vazio, respeitando que o conjunto financeiro só contém capturas pagas/estornadas.
- Biome dos 21 arquivos TypeScript e `git diff --check` passaram.

Recibos `.cache/mp13-polling-{no-authority-red,authority-reviewed,regression-reviewed,sql-reviewed,funnel-types-reviewed}.log`. Sem push, deploy ou efeito bancário real.
