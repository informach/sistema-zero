# MP-13: reação administrativa transacional

Checkpoint local em 30/11/2026. Abrange contratos financeiros novos, já cumpridos e com comprador confirmado. Sem publicação ou dados reais. MP-13 permanece aberto.

## Correção reproduzida

Dois ensaios SQL falharam antes da correção: após revogar as matrículas reais, a execução ainda podia usar a normalização financeira anterior; uma restauração não aparecia sem outra atualização monetária. Os casos não dependem de uma concessão simulada por HTTP.

A unidade administrativa agora grava matrícula e auditoria e, no mesmo commit, lê a fonte financeira já registrada, confere integridade e contrato original e recalcula suas fontes normalizadas. Não chama rede dentro dos locks. Não renova a observação financeira: o snapshot e o prazo da prova monetária permanecem os mesmos. A permissão administrativa nova continua independente e limitada ao prazo efetivamente pedido.

Essa reação só usa a conta quando o proprietário real da matrícula corresponde ao comprador registrado. Conta ausente, origem opaca ou proprietário legado representando perfil não recebem uma associação inventada. Esses caminhos continuam exigindo sua reconciliação própria antes do aceite completo.

## Invalidação de decisões anteriores

Para as projeções já conhecidas da conta, a transação avança `rightsEpoch`, vence o cache e grava `studio.hosting-policy-changed`. A invalidação não fabrica publicação, revisão, prova de Auth ou decisão positiva. A execução sempre recalcula as fontes atuais e conserva outra fonte independente confirmada.

A consulta de metadata e as alterações em lote são limitadas a 4.096 projeções, sob a fence da conta e com controle de versão da política. A transação não carrega os arrays de intervalos de todas as projeções. Falha em normalização, limite, atualização ou outbox reverte a alteração administrativa inteira.

## Evidência e revisão

- Os dois casos iniciais falharam antes da ligação e passaram depois: revogação imediata sem refresh financeiro e restauração com prazo próprio enquanto a prova monetária continua vencida.
- O ensaio de falha usa constraint identificada em trigger da outbox. Confere rollback da matrícula, versão, auditoria, cabeças normalizadas, projeção/época e eventos. Depois retoma a operação real e confirma que o outro produto válido continua sustentando execução.
- A sequência antiga de um teste retroagia o relógio administrativo depois de registrar uma normalização posterior. Foi ajustada para comandos em ordem temporal válida e espera condicionada ao relógio real da autoridade. A proteção contra retrocesso do relógio permanece ativa.
- Conjunto financeiro com PostgreSQL descartável: **57 passaram, zero falhas, 284 asserções**, incluindo os três casos novos e as regressões de estorno, Admin, exclusão, concorrência e orçamento.
- Core, Members, Gateway, Funil e Payments: **9.451 passaram, 1.108 pulados, zero falhas, 528.005 asserções**, 888 arquivos. Os casos SQL desse comando são pulados e estão separados da execução com rig.
- Tipos completos de Members e testes Multiplayer passaram com Node de 8 GiB e cache incremental nativo, sem reduzir os projetos conferidos.
- Pacotes Multiplayer selecionados pelo runner: **213 passaram, zero falhas, 50.199 asserções**, 28 arquivos, incluindo SQL, kernel e clientes. Biome conferiu os quatro arquivos de código alterados; diff limpo.

Recibos: `.cache/mp13-admin-immediate-reaction-red.log`, `.cache/mp13-admin-immediate-reaction-green.log`, `.cache/mp13-admin-reaction-sql-reviewed.log`, `.cache/mp13-admin-reaction-consumers-all.log`, `.cache/mp13-admin-reaction-multiplayer-all.log`, `.cache/mp13-admin-reaction-members-types.log` e `.cache/mp13-admin-reaction-multiplayer-types.log`.

Continuam obrigatórios a proteção da leitura contra decisões administrativas desatualizadas, as fontes manuais/legadas/institucionais completas, a primeira concessão/revogação financeira e o consumidor integrado. O evento financeiro novo e os players permanecem condicionados ao aceite completo.
