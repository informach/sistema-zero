# Primeira entrega financeira e consumidor de Members

Continuação da entrega 5 da qualificação financeira, dentro de MP-13. Executar em sequência, concluir e revisar cada bloco antes do seguinte. Autorização da dona já cobre a implementação; nenhuma publicação ou efeito bancário real neste lote. Não habilitar `entitlement_source.changed` antes de concluir o consumidor. O plano completo continua com 64 tarefas.

## Contratos que não se confundem

O hash de `purchaseContract` em Payments identifica a oferta comercial completa aceita no Funil. O hash do contrato de entrega de Members identifica conta, fonte, produtos/benefícios, termos e política de acesso. São provas diferentes e permanecem diferentes. Members precisa conferir a oferta original completa contra o primeiro hash e derivar o segundo, sem reconsultar catálogo mutável nem confiar em itens soltos do corpo.

O consumidor financeiro esperado vem do contexto atestado pelo Gateway, nunca de `reference.consumerId` ou de um campo escolhido no corpo. A fonte/compra/buyer são imutáveis e conferidos antes da rede e novamente sob a fence local. Não manter SQL durante Auth, consulta financeira ou outro RPC.

## Sequência

1. [x] Contrato puro da oferta comercial, parser e fingerprint compartilhados no Core, preservando nomes, V1/V2, serialização e hashes anteriores. Criação da cotação e termos locais continuam no Funil. Revisão: 1.017 testes commerce/Funil e sete SQL passaram; tipos Core e Astro (485 arquivos) passaram. Recibo `MP-13-recibo-comercial-compartilhado.md`.
2. [ ] Preparar a conferência inicial do contrato/fonte/captura e valor exatos, com consumidor atestado e lease original. Fonte pending, indisponível, review, dinheiro/data/período não comprovados ou crédito sem financiamento qualificado não criam comprador. Não selecionar `lastChargeId` ou pagamento mais recente. Revisar com testes vermelhos e negativos.
3. [ ] Ligar a entrega do Funil: leitura atual antes de Auth, comprador pelo contato congelado e binding imutável, nova consulta real depois de Auth, releitura da compra/buyer, envio da referência e oferta original para Members. Resposta antiga não concede depois de estorno. Cupom somente na primeira captura. Erro não marca entrega concluída nem dispara boas-vindas. Testar corrida, replay, alteração do lead e prazo após esperas. Revisar.
4. [ ] Fechar a rota paga no Gateway ao Funil; retirar header de entrada e injetar consumidor financeiro real antes da re-assinatura. Members verifica HMAC, contexto atestado, recibo completo e correspondência com Auth/conta. Usar rotas/credenciais existentes; não criar segredo paralelo. Testes reais de borda/headers/limites, revisão.
5. [ ] Aplicar a primeira concessão na unidade financeira de Members: nova consulta autenticada fora de locks, derivação do contrato de entrega, conferência repetida do lease e captura sob a fence, concessão/ajustes de curso, inbox, heads normalizadas e outbox no mesmo commit. Dedupe genérico não pode esconder uma versão financeira mais nova. Período futuro, empilhamento, suspensão/restauração, fonte independente e exclusão terminal preservados. Revisar com SQL/Redis e falhas injetadas.
6. [ ] Integrar eventos financeiros atuais com recuperação por contrato/conta/fonte, inclusive zero e pendência. Manter fontes sem comprador em recuperação sem criar conta a partir de pendência. Concluir concessão e retirada do acesso dos cursos, além de hospedagem. Caminhos legados/manuais exigem autoridade original auditada; não inventar contrato ou converter catálogo atual em compra antiga. Revisar antes de retirar o 503 público.
7. [ ] Conferir financiamento de troca com crédito na primeira concessão/renormalização: reserva original e origem ainda vinculadas ao destino, revisões atuais e pagamento tardio após liberação, conservando o dinheiro sem conceder por crédito reutilizado. RPCs fora de SQL, dependências/fences no commit. Revisar.
8. [ ] Matriz completa HTTP entre serviços, worker, Auth, Gateway, Funil, Payments e Members, com duas conexões/executores, queda/reentrega, replay pago após estorno, conta excluída e falhas de outbox. Testes/tipos completos apropriados, recibo e atualização dos planos. Só então habilitar o consumidor e encerrar os aceites correspondentes de MP-13. Qualificações externas pendentes continuam explícitas, sem dados ou horários fabricados.

## Orçamentos e implantação futura

Transmitir somente referência pequena e oferta comercial limitada ao conceder; a observação de até 2 MiB continua no transporte privado já limitado. O teto da rota precisa comportar o recibo original válido inteiro, sem aceitar truncamento ou normalização parcial. O lease de cada observação cobre seus próprios locks/commit; uma leitura nova é um RPC novo, nunca a troca do relógio de uma prova antiga.

Readers compatíveis, migrations privadas necessárias e produtores completos devem ser publicados em ordem. Não promover o lote parcial. Não pressupor que um teste de armazenamento da conta substitui Auth, nem que a matriz nativa até Members já exercitou o consumidor público.
