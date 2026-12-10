# MP-13: estado atual e histórico das fontes normalizadas

Data: 30/11/2026. Checkpoint local. MP-13 permanece aberto. Nenhum push, deploy, chamada ao provedor financeiro ou dado de produção.

## Persistência

`studio_hosting_source_heads` mantém o ponteiro atual por fonte, com proprietário globalmente único. `studio_hosting_source_snapshots` guarda o histórico imutável. Uma versão atual com zero intervalos continua existindo e não é substituída pela última versão positiva.

A definição vincula origem, proprietário confirmado pelo chamador, matrícula/produto ou alocação institucional e beneficiário. Uma matrícula de perfil não se expande para a família inteira; uma declaração institucional permanece vinculada à sua alocação e ao perfil indicado. Essas verificações estruturais não substituem Auth, financeiro ou licença vigentes.

`DrizzleHostingSourceStore` exige a transação real do chamador. Copia a entrada antes dos awaits, adquire os locks de conta e fonte, lê o ponteiro atual, confere o corpo e seus hashes e registra histórico, ponteiro e referência de outbox juntos. Não abre outra conexão ou transação. Não existe uma rota pública de escrita de fonte.

## Revisões e pendências

O contador pertence à normalização de Members. Pagamentos, auditoria administrativa, benefícios e versão do normalizador continuam como dependências separadas. Mesma dependência com outro hash, retorno de versão menor, mudança de definição ou saída diferente sem nova evidência são conflitos. Reordenação e duplicação de janelas equivalentes não produzem outra revisão. Passagem do relógio e reentrega também não.

Há dois estados explícitos:

- `resolved`: possui instante efetivo conhecido e intervalos completos, inclusive uma lista vazia confirmada.
- `review`: informa o motivo da pendência e não contém intervalos ou instante de revogação inventado. Conserva a maior versão já conhecida de cada autoridade. Uma versão antiga não pode reaparecer depois de uma indisponibilidade.

O histórico administrativo conhecido como vazio pode produzir uma fonte vazia; não pode produzir acesso manual positivo. A revisão reproduziu essa lacuna antes da correção, que agora existe no domínio e no guard SQL. Não houve ocorrência observada em produção.

## Atomicidade e integridade

As migrations oficiais são `0193_grey_vulcan`, gerada para as duas tabelas, e `0194_hosting_source_guards`, customizada pelo fluxo oficial para os guards. Migrações anteriores não foram reescritas. O histórico Members passa a ter 195 arquivos.

Os guards impedem histórico alterado ou apagado, troca de proprietário, saltos ou regressões, perda dos maiores contadores conhecidos e criação de uma versão sem mudança de dependências. Um snapshot sem seu ponteiro e sua referência de outbox falha no commit. A FK e as conferências ligam a versão do ponteiro ao snapshot correto. A exclusão efetiva da conta impede novas escritas e conserva o vínculo histórico.

A outbox contém uma referência pequena com fonte, revisão, hash e estado; não contém os intervalos completos. Referências pendentes não podem ser apagadas ou reescritas. Contadores/leases do worker e limpeza após entrega continuam permitidos. `aggregateVersion` nessa mensagem é da fonte indicada no payload, não um contador global da conta.

## Evidência

- Domínio: 11 testes passaram, zero falhas, 45 asserções. Abrange zero confirmado, pendência sem data inventada, maiores contadores conhecidos, reordenação, no-op, definição/proprietário imutáveis, relógio, formato futuro, limite do contador e beneficiário individual.
- PostgreSQL/HTTP: 74 testes passaram, zero falhas, 386 asserções, nove arquivos. O lote novo contém 14 cenários: duas conexões, versões concorrentes, zero atual, rollback do chamador, falha real de inserção na outbox, órfãos no commit, regressão e perda de contador por SQL direto, história vazia, limpeza da entrega, exclusão e mutações entre awaits. O teste do relógio usa uma barreira que confirma o início da escrita enquanto o lock da conta está retido.
- A leitura recusa até metadata SQL coerente com um hash declarado falso. SQL protege estrutura e imutabilidade; o leitor também recalcula os hashes canônicos efetivos.
- Regressão Members: 2.861 passaram, 834 pulados, zero falhas, 25.921 asserções, 426 arquivos. Os gates pulados não foram contados como SQL executado.
- Geração Drizzle sem diferenças, hashes preservados e journals/snapshots válidos em Multiplayer, Members, Hub, Funil e Payments.
- Typechecks completos de Members e Multiplayer passaram, incluindo o projeto separado de tipos dos testes Multiplayer. Biome conferiu os nove arquivos próprios sem avisos ou erros; `git diff --check` passou.

Os cenários novos usam fatos normalizados controlados em banco descartável. Eles comprovam armazenamento e concorrência, sem se apresentar como homologação financeira ou validação de Auth/licença. Recibos: `.cache/mp13-head-*.log`.

## Continuação obrigatória

Neste checkpoint, o leitor da decisão de execução ainda usava os intervalos antigos. A substituição posterior, com orçamento total de dados e respeito ao beneficiário, está em [leitura atual](MP-13-leitura-atual.md). Falta ligar os normalizadores reais, a prova financeira fresca e as alterações administrativas à reprojeção de direitos/época/outbox. A forma institucional declarada aqui não conclui a integração de MP-14. O consumidor novo do Funil continua em 503 até o aceite completo.

## Implantação e retorno

A expansão cria tabelas, índices, FK e funções; não altera prazos, benefícios ou status de matrículas antigas. O trigger na outbox preserva o comportamento dos tipos de evento anteriores. A estrutura sozinha não ativa a funcionalidade. Um retorno de aplicação precisa conservar os dados e o bloqueio da funcionalidade incompleta, sem apagar histórico ou reabilitar a seleção de versões positivas antigas.
