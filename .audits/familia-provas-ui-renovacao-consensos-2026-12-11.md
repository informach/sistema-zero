# UI de renovação e de acompanhamento parental

O CI completo `48913020791`, em `2c17fd6ee7`, encontrou duas provas de UI
desatualizadas. O job de banco passou; o job de pacotes falhou nestes cenários.

O teste de pausa ainda renderizava `SubscriptionsSection` e chamava o endpoint
privado do comprador. A renovação familiar passou a usar `FamilyRenewalSection`,
com família e contrato explícitos, gestão compartilhada, confirmação e recibo.
A prova agora usa esse componente real e o contrato HTTP atual. Escolhe 60 dias,
exige o aceite, confere família, pedido e assinatura enviados e mantém o período
pago visível após o recibo de interrupção em confirmação. Não transforma esse
recibo em cancelamento concluído nem inventa uma data de envio do lembrete.
Os demais testes das assinaturas antigas permanecem.

No acompanhamento, a lista de endpoints permitidos ignorava as leituras de
junção e exclusão. A reprodução isolada mostrou exatamente essas duas consultas.
São leituras necessárias para o responsável afetado conhecer os consensos;
`LearnerRemovalRepository.read` exige guarda atual, sem exigir permissão de
edição. O teste mantém a proibição de consultar cadastro, controles, aparelhos
e cobrança e enumera os dois endpoints de consenso. A asserção agora apresenta
os caminhos inesperados em caso de falha, em vez de apenas um booleano.

Validação local leve: 11 testes passaram, 40 asserções, nos dois arquivos de
teste de UI. A fixture isolada de assinaturas é executada pelo teste pai.
Biome e `git diff --check` passaram. Não houve alteração em comportamento do
produto para acomodar os testes. Nova execução completa ainda necessária.
