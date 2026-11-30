# MP-13: prova financeira vigente na leitura de execução

Data: 30/11/2026. Checkpoint local. MP-13 continua aberto; o recurso e o consumidor financeiro novo não estão liberados. Nenhuma implantação, pagamento externo ou alteração de dados de clientes.

## Autoridade e prazo

Um snapshot normalizado positivo não basta para autorizar execução financeira. O leitor agora busca a cabeça financeira atual de Members para a origem real, confere conta, versão, hash do snapshot e integridade do corpo/recibo. O validador do registro é compartilhado com a unidade de recebimento, preservando o encoding anterior dos hashes. A observação também precisa corresponder ao snapshot e não pode antecedê-lo.

A leitura não busca uma versão paga histórica quando a cabeça atual mudou. Fonte sem prova atual, dependência incompatível ou corpo financeiro inválido fica em conferência para aquela origem. Outra fonte confirmada, inclusive uma permissão manual independente, pode continuar fornecendo sua capacidade.

O relógio é lido depois dos locks, consultas e conferências. Observação futura ou com idade de quinze segundos já não autoriza. A decisão e a projeção têm `recheckAt` limitado a `sourceObservedAt + 15 s`, além do vencimento real conhecido. Uma nova consulta não começa outro lease sobre uma observação antiga. Renovar somente a observação dos mesmos fatos pode estender essa conferência, sem inventar nova versão normalizada ou época.

Pendência de prova não declara uma assinatura encerrada nem inventa data de revogação. O motivo é indisponibilidade quando falta a capacidade. O fim financeiro real só aparece como encerrado depois da normalização que confirma sua fronteira.

## Volume e versões

As referências financeiras são deduplicadas por origem. A consulta inicial traz somente metadata e tamanho calculado pelo PostgreSQL. Há limites acumulados de 4 MiB de metadata e 8 MiB de snapshots financeiros antes de trazer os corpos; depois, a identidade da metadata é conferida novamente sob o lock da conta. O orçamento normalizado anterior continua valendo separadamente. Todas as janelas originais contam para seu limite, antes de descartar uma fonte sem prova, para que a falta de prova não contorne esse orçamento.

`HOSTING_POLICY_VERSION` passa a 3. Core recusa versões anteriores e futuras; uma aplicação anterior não pode sobrescrever uma projeção mais nova. Rede, kernel e formatos de snapshot permanecem em suas versões próprias. Não há alteração de schema ou migration neste lote.

Os testes genéricos de tempo/projeção/HTTP agora usam explicitamente fatos manuais e institucionais controlados. Não se apresentam como provas de compra ou assinatura. As verificações financeiras positivas usam o journal e os repositórios reais de Payments no banco descartável. A regressão de zero atual conserva a mesma origem entre o intervalo antigo e a cabeça vazia.

## Evidência direcionada

- PostgreSQL/HTTP direcionado: 39 testes passaram, zero falhas, 203 asserções, três arquivos. Abrange prazo original, instante exato, relógio anterior à observação, refresh sem revisão/época fictícia, cabeça de estorno mais nova, ausência de prova e permissão Admin independente com prazo menor.
- Os 128 produtos foram normalizados e projetados sob relógio real, com uma única origem financeira deduplicada e sem truncar. A decisão também respeitou o lease original.
- O limite de bytes financeiros foi exercitado com cinco corpos válidos de tamanho próximo do limite por fonte e snapshots normalizados vazios. Esses fatos são controlados para testar recusa por volume; não afirmam homologação de ledger, provedor ou Auth.
- Mutação controlada: removendo o limite original do lease e ampliando artificialmente o orçamento de bytes, três testes falharam: os dois prazos ficaram cem milissegundos além da prova e a carga excessiva deixou de ser recusada. As duas alterações foram revertidas em `finally`; o lote direcionado acima passou com as proteções restauradas.
- Core e domínio Members: 158 testes passaram, zero falhas, 6.022 asserções, 17 arquivos.
- Regressão Members: 2.879 passaram, 834 pulados, zero falhas, 26.486 asserções, 427 arquivos. Gates pulados não foram contados como SQL executado.
- A primeira regressão completa encontrou uma corrida no marcador de prontidão do processo nativo de teste. Ela foi reproduzida e corrigida no produtor, conforme [prontidão atômica](MP-10-prontidao-atomica.md). A suíte completa posterior passou com 124 testes, zero falhas, 588 asserções, 20 arquivos. Não foi usada repetição para esconder a falha.
- Typechecks completos de Core, Members e Multiplayer passaram. O projeto de tipos dos testes Multiplayer foi executado novamente depois da correção da infraestrutura. Biome conferiu os 12 arquivos próprios de código/testes da leitura financeira; `git diff --check` passou.

Recibos: `.cache/mp13-proof-reader-*.log`.

## Continuação obrigatória

O refresh usado nos testes é explícito pelo cliente do journal real. Ainda falta sua ligação automática e autenticada no serviço proprietário da fonte, fora dos locks SQL. Members não pode se passar pelo consumidor do Payments copiando um campo do corpo ou da cabeça. Até existir essa ligação, expirar a observação causa indisponibilidade; não se libera o fluxo público com essa lacuna.

Também permanecem a reação automática do Admin com prova vigente, a concessão/revogação completa e os caminhos legados, a proveniência manual inicial e as licenças/supervisão de MP-14. A pendência persistente por interrupção inexplicada não pode ser apagada por um refresh genérico. O evento novo do Funil continua em 503 até concluir a composição e seu aceite integrado.
