# Primeira entrega financeira e consumidor de Members

Continuação da entrega 5 da qualificação financeira, dentro de MP-13. Executar em sequência, concluir e revisar cada bloco antes do seguinte. Autorização da dona já cobre a implementação; nenhuma publicação ou efeito bancário real neste lote. Não habilitar `entitlement_source.changed` antes de concluir o consumidor. O plano completo continua com 64 tarefas.

## Contratos que não se confundem

O hash de `purchaseContract` em Payments identifica a oferta comercial completa aceita no Funil. O hash do contrato de entrega de Members identifica conta, fonte, produtos/benefícios, termos e política de acesso. São provas diferentes e permanecem diferentes. Members precisa conferir a oferta original completa contra o primeiro hash e derivar o segundo, sem reconsultar catálogo mutável nem confiar em itens soltos do corpo.

O consumidor financeiro esperado vem do contexto atestado pelo Gateway, nunca de `reference.consumerId` ou de um campo escolhido no corpo. A fonte/compra/buyer são imutáveis e conferidos antes da rede e novamente sob a fence local. Não manter SQL durante Auth, consulta financeira ou outro RPC.

## Sequência

1. [x] Contrato puro da oferta comercial, parser e fingerprint compartilhados no Core, preservando nomes, V1/V2, serialização e hashes anteriores. Criação da cotação e termos locais continuam no Funil. Revisão: 1.017 testes commerce/Funil e sete SQL passaram; tipos Core e Astro (485 arquivos) passaram. Recibo `MP-13-recibo-comercial-compartilhado.md`.
2. [x] Conferência pura preparada no Core: contrato/fonte/captura e valor exatos, contexto de consumidor e lease original. Recusa pendência, indisponibilidade, revisão, dinheiro/data/período não comprovados e crédito inicial sem financiamento qualificado. A revisão reproduziu aprovação indevida sem identidade nativa; corrigido com resultado explícito de conferência. 22 testes direcionados, tipos Core/Astro e regressão commerce/Funil passaram. A ligação antes de Auth é o bloco seguinte, ainda pendente. Recibo `MP-13-conferencia-da-captura-original.md`.
3. [ ] Ligar a entrega do Funil: leitura atual antes de Auth, comprador pelo contato congelado e binding imutável, nova consulta real depois de Auth, releitura da compra/buyer, envio da referência e oferta original para Members. Resposta antiga não concede depois de estorno. Cupom somente na primeira captura. Erro não marca entrega concluída nem dispara boas-vindas. Testar corrida, replay, alteração do lead e prazo após esperas. Revisar.
4. [ ] Fechar a rota paga no Gateway ao Funil; retirar header de entrada e injetar consumidor financeiro real antes da re-assinatura. Members verifica HMAC, contexto atestado, recibo completo e correspondência com Auth/conta. Usar rotas/credenciais existentes; não criar segredo paralelo. Testes reais de borda/headers/limites, revisão.
5. [ ] Aplicar a primeira concessão na unidade financeira de Members: nova consulta autenticada fora de locks, derivação do contrato de entrega, conferência repetida do lease e captura sob a fence, concessão/ajustes de curso, inbox, heads normalizadas e outbox no mesmo commit. Dedupe genérico não pode esconder uma versão financeira mais nova. Período futuro, empilhamento, suspensão/restauração, fonte independente e exclusão terminal preservados. Revisar com SQL/Redis e falhas injetadas.
6. [ ] Integrar eventos financeiros atuais com recuperação por contrato/conta/fonte, inclusive zero e pendência. Manter fontes sem comprador em recuperação sem criar conta a partir de pendência. Concluir concessão e retirada do acesso dos cursos, além de hospedagem. Caminhos legados/manuais exigem autoridade original auditada; não inventar contrato ou converter catálogo atual em compra antiga. Revisar antes de retirar o 503 público.
7. [ ] Conferir financiamento de troca com crédito na primeira concessão/renormalização: reserva original e origem ainda vinculadas ao destino, revisões atuais e pagamento tardio após liberação, conservando o dinheiro sem conceder por crédito reutilizado. RPCs fora de SQL, dependências/fences no commit. Revisar.
8. [ ] Matriz completa HTTP entre serviços, worker, Auth, Gateway, Funil, Payments e Members, com duas conexões/executores, queda/reentrega, replay pago após estorno, conta excluída e falhas de outbox. Testes/tipos completos apropriados, recibo e atualização dos planos. Só então habilitar o consumidor e encerrar os aceites correspondentes de MP-13. Qualificações externas pendentes continuam explícitas, sem dados ou horários fabricados.

## Checkpoint em andamento do bloco 3

O webhook do contrato aceito já consulta a fonte antes de Auth e outra vez depois, confere novamente o comprador/contrato e transporta o recibo comercial com a referência atual. O recibo de entrega tem limite de 72 KiB, sem observação de 2 MiB ou consumidor escolhido no corpo. A assinatura inclui o evento da fonte no delivery id. Revisão e testes em `MP-13-webhook-da-primeira-entrega.md`. Esse checkpoint não fecha o bloco 3.

Antes de fechar: aplicar a mesma entrada às confirmações síncronas e ao polling, completar a atestação do consumidor no contexto de resposta do Gateway/Payments e conferir uma notificação de ciclo posterior chegando antes da captura inicial. Não promover o primeiro aviso a prova da captura inicial nem interpretar `lastChargeId`, ordem de array, contador ou parcela como esse papel sem contrato nativo qualificado. A borda é dependência necessária dos caminhos sem o header do webhook; não copiar `reference.consumerId` para inventar contexto.

Atestação de resposta implementada e revisada nas duas consultas privadas: Payments deriva o header do consumidor autenticado; Gateway remove entrada forjada e preserva a resposta; Funil mantém o contexto separado do corpo. Regressão de 2.153 testes e tipos Payments/Gateway/Astro passaram. Recibo `MP-13-contexto-da-resposta-financeira.md`.

Polling e confirmação imediata agora usam a mesma entrega qualificada, com o peer autenticado fixado entre as consultas antes/depois de Auth e vínculo exato da fatura ao contrato. As cinco rotas compartilham os passos de confirmação de inscrições, conclusão da troca e boas-vindas. A revisão reproduziu e corrigiu o bypass por indisponibilidade financeira; matriz da composição real, 1.012 testes do Funil, sete SQL e Astro passaram. Recibo `MP-13-polling-da-primeira-entrega.md`. Ainda falta resolver a ordem da captura inicial, sem deduzi-la do primeiro aviso. O bloco 3 continua aberto.

Na pesquisa de 01/12, a [documentação primária de assinatura da Efí](https://dev.efipay.com.br/docs/api-cobrancas/assinatura/) apresenta a cobrança na resposta de criação. O campo `parcel` é descrito como quantidade de parcelas, não sendo adotado aqui como ordinal de recorrência. A recuperação do papel inicial ainda precisa ser comprovada antes do aceite.

## Orçamentos e implantação futura

Transmitir somente referência pequena e oferta comercial limitada ao conceder; a observação de até 2 MiB continua no transporte privado já limitado. O teto da rota precisa comportar o recibo original válido inteiro, sem aceitar truncamento ou normalização parcial. O lease de cada observação cobre seus próprios locks/commit; uma leitura nova é um RPC novo, nunca a troca do relógio de uma prova antiga.

Readers compatíveis, migrations privadas necessárias e produtores completos devem ser publicados em ordem. Não promover o lote parcial. Não pressupor que um teste de armazenamento da conta substitui Auth, nem que a matriz nativa até Members já exercitou o consumidor público.
