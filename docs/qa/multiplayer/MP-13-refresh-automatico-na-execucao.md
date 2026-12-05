# MP-13: atualização financeira na execução

Checkpoint local de 30/11/2026. Ligação automática implementada; MP-13 e a publicação do Multiplayer continuam pendentes.

## Composição e limites

`HostingPolicyService` primeiro resolve autoria e revisão reais. Somente publicação pública com modo correspondente inicia a atualização. Depois, resolve novamente a política a partir das cabeças atuais. Falha de uma consulta financeira não concede acesso nem bloqueia por si só uma fonte independente confirmada. Cancelamento do chamador impede prosseguir para a projeção ou devolver uma decisão tardia.

`RefreshHostingFinancesService` faz a seleção limitada por conta/perfil e benefícios originais, valida e deduplica as referências e mantém no máximo quatro trabalhos simultâneos. O lote inteiro tem teto de doze segundos, incluindo descoberta. Interrupção cancela os trabalhos ativos e impede iniciar o restante da fila. Uma porta não cooperativa não estende a espera do chamador. Consultas SQL já iniciadas ainda seguem seus próprios limites e verificações transacionais; não se promete interromper uma instrução SQL pelo sinal do fetch.

Cada trabalho continua usando a reserva durável por fonte, consulta fora dos locks e unidade financeira real. A seleção considera a agenda persistida: fontes não tentadas ou há mais tempo pendentes precedem fontes ocupadas ou em intervalo de espera. Isso evita que as mesmas fontes lentas ocupem todo lote limitado. Essa agenda não é prova de dinheiro e a reserva continua conferindo conta, exclusão e contrato.

A fábrica produtiva compõe os repositórios e o cliente usando `GATEWAY_URL` e `MEMBERS_HMAC_SECRET`, já existentes. Configuração ausente não produz observação financeira; o leitor permanece exigindo a prova atual e seu lease original. A rota interna transmite o sinal do pedido. O código não habilita o evento financeiro novo nem os players antes do aceite completo.

## Revisão e evidência

- As duas regressões de sequência falharam antes da ligação. Com a implementação, **12 testes passaram, zero falhas, 43 asserções** entre sequência e lote: autoria/revisão antes de dinheiro, política depois, fonte independente, modo divergente, cancelamento, máximo de quatro chamadas, dedupe, filas interrompidas, descoberta tardia e limites inválidos.
- SQL e HTTP direcionados: **57 passaram, zero falhas, 281 asserções**. A seleção prioriza uma fonte ainda não tentada diante de reserva ativa e depois da liberação. A atualização de uma prova vencida conserva as revisões normalizadas quando os fatos verificáveis não mudam.
- A fábrica produtiva foi exercitada com Auth e Hub reais, revisão em Worker nativo/R2, snapshots reais de Payments e cliente de Members em HTTP. A fronteira Gateway deste caso é controlada e exige HMAC; ela retorna somente o que o diário SQL real observa. O Gateway e o handler do Funil têm seus próprios ensaios de fronteira. Isso não substitui a homologação de toda a cadeia em uma única topologia de implantação.
- O caso da fábrica confere autorização após atualização, ausência de segunda consulta durante a reserva e indisponibilidade após expiração quando a autoridade deixa de responder.
- A investigação dos estornos encontrou e corrigiu a [revalidação de instantes financeiros](MP-13-revalidacao-do-relogio-financeiro.md). Os ensaios comuns usam o relógio real da autoridade para o corte; o caso de horário futuro tem reprodução própria e determinística.
- Pacotes Multiplayer selecionados pelo runner: **210 passaram, zero falhas, 50.179 asserções**, 28 arquivos, com SQL descartável, kernel e clientes.
- Core, Members, Gateway, Funil e Payments: **9.451 passaram, 1.108 pulados, zero falhas, 528.005 asserções**, 888 arquivos. Os casos SQL desse comando permanecem pulados e estão separados da evidência com rig.
- Tipos completos de Members e testes Multiplayer passaram com Node de 8 GiB. Astro conferiu 485 arquivos com zero erros, zero avisos e 12 hints. A conferência de tipos corrigiu uma comparação de teste que usava contrato opcional, sem cast ou alteração da API.

Recibos: `.cache/mp13-automatic-refresh-policy-red.log`, `.cache/mp13-automatic-refresh-pool-reviewed.log`, `.cache/mp13-automatic-refresh-sql-reviewed.log`, `.cache/mp13-automatic-refresh-consumers-all.log`, `.cache/mp13-automatic-refresh-multiplayer-all.log`, `.cache/mp13-automatic-refresh-members-types.log`, `.cache/mp13-automatic-refresh-multiplayer-types-reviewed.log` e `.cache/mp13-automatic-refresh-funnel-types-reviewed.log`.

Ainda faltam reação administrativa automática, primeira concessão e revogação completas, fontes legadas/manuais/institucionais e consumidor financeiro integrado. O teste da fábrica não afirma que esses caminhos já estejam entregues.
