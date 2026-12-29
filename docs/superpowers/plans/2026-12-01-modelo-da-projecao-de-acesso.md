# Modelo da projeção efetiva de acesso por matrícula

Decisões do item 2 do plano de cobertura dos acessos. Código inspecionado em 01/12/2026; implementação e medições ainda pendentes. Não habilitar eventos nem publicar o lote isoladamente.

## Leitores e escritores inspecionados

- `entitlement.repository.ts`: `findActiveForCourse`, `listActiveByUser`, prazo da próxima compra empilhada, pagantes do plano pelo código, contagens e filtros administrativos. O predicado atual usa status e prazo; não representa vários intervalos.
- A porta de matrículas é lida por `CheckAccessService`, `AccessCheckService`, catálogo, meus cursos, vagas de perfil, maestria e público dos recados. O detalhe administrativo usa `listByUserId`. Os mappers aceitam hoje o agregado mutável. Esses retornos podem passar a modelos de leitura sem oferecer métodos de escrita.
- Escritores usam `findById`/`findByIdempotencyKey`, `save`, `saveMany`, `update` e operações específicas de concessão/revogação. Esses métodos continuam retornando/recebendo o agregado persistido. `isActiveAt` do agregado não será alterado para a nova projeção.
- SQL direto: `gamification.repository.ts` tem predicados de acesso e um alias de plano completo; `course-reminders.repository.ts`, `challenge-lifecycle.repository.ts` e `renewal-reminder.repository.ts` selecionam candidatos e procuram matrículas mais fortes. Todas as comparações relevantes, inclusive aliases em SQL cru, precisam usar o acesso efetivo. `molda-rollout-candidates.ts` é levantamento, não uma autoridade de execução; revisar sua semântica expressamente.
- Vagas ao vivo têm autoridade própria em `liveAccessGrants`. Não substituí-las por matrícula de curso. O script histórico `auth/scripts/backfill-default-profiles.ts` não fornece autoridade financeira nova.
- A normalização atual é chamada pela unidade financeira e pela reação administrativa. Cursos e hospedagem precisam compartilhar a leitura validada de contrato, matrículas e histórico, sem realizar outra consulta financeira dentro de SQL.

## Modelo escolhido

Preservar a linha e o snapshot da matrícula como recibo e estado do escritor. Acrescentar uma projeção de leitura por matrícula. O retorno de consultas efetivas será um tipo somente de leitura, que não pode ser passado ao `update` do agregado. Datas efetivas provêm dos intervalos conferidos e permanecem distinguíveis do estado persistido. O detalhe e as contagens do Admin devem refletir a permissão efetiva, conservando o identificador/versão usados no CAS de ações.

Financeiro e manual mantêm autoridades separadas. Dinheiro em revisão não impede uma extensão manual real; uma alteração monetária não cria nem estende a autoridade manual. A leitura forma a união dos intervalos comprovados, sem atravessar lacunas. O intervalo atual termina no fim da união contínua que contém o instante consultado. Início futuro, expiração e reabertura de períodos já comprovados são resolvidos pelo relógio na própria leitura, sem depender de job.

### Carência comercial existente

Foi conferido também `SUBSCRIPTION_GRACE_DAYS` (padrão atual: três dias) e o cálculo de `GrantEntitlementService`. Preservar essa licença de curso/ferramenta sem adicioná-la aos fatos de dinheiro usados para hospedagem. As matrículas V2 novas precisam congelar a política de carência no próprio snapshot imutável; renovação usa a política original, não uma variável alterada depois. Uma matrícula financeira histórica sem essa prova exige revisão, sem inferir a carência pelo prazo resultante da linha, que pode incluir intervenção administrativa.

O cálculo de períodos licenciados de curso deve ter tipo/saída distintos da cobertura monetária. Aplicar a carência do recibo antes dos cortes por estorno e pela auditoria, para que ela não estenda uma suspensão nem sobreviva a um estorno anterior ao período. A extensão manual continua apenas no prazo solicitado. Essa conferência precisa preceder a persistência das cabeças de acesso; a política existente não pode desaparecer por reutilização indevida dos intervalos estritos de dinheiro.

### Definições de intervalos

Usar definições imutáveis identificadas pelo hash canônico do conteúdo, compartilháveis entre matrículas com intervalos iguais. A definição descreve intervalos ou revisão; não concede permissão por si só e não contém um contrato comercial fictício. O vínculo de autoridade fica na cabeça da matrícula.

Materializar intervalos em tabela indexada por definição/início. Para um instante, consultar o último início não posterior a ele e conferir o fim aberto/finito. Os intervalos de cada definição são ordenados, disjuntos e limitados. Evitar JSON de 4.096 capturas repetido em cada um dos 128 produtos. A normalização já limita o histórico administrativo total da fonte; orçamento conjunto em bytes/quantidade deve ser conferido antes de escrever. Limites definitivos e comportamento de capacidade exigem testes, sem conjunto parcial positivo.

Uma definição é criada aberta, recebe os intervalos em lote e é selada no mesmo commit. Ao selar, conferir contagem, ordem, datas e ausência de sobreposição. Não aceitar cabeçalho sem os intervalos nem intervalos positivos numa definição em revisão. Após selada, conteúdo e intervalos são imutáveis. A validação deferida ocorre uma vez pelo cabeçalho, evitando varrer todos os intervalos a cada inserção. Concorrência de definições compartilhadas exige ordem determinística de hashes, incluindo os locks; não adquirir os mesmos hashes em ordens diferentes entre contas.

O armazenamento das definições foi implementado nas migrations 0197/0198. Guarda o corpo canônico original em texto limitado a 512 KiB e compara, ao selar, esse corpo e seu SHA-256 com a reconstrução ordenada dos períodos SQL. A conferência não depende da representação textual de JSONB. A varredura dos períodos ocorre no selamento; a constraint deferida só exige que o cabeçalho tenha chegado ao estado selado no commit. O lote aceita até 260 referências, agrega no máximo 4 MiB de definições únicas e faz os inserts de períodos em grupos de 256. O chamador deve reunir todas as definições antes de chamar o armazenamento uma única vez na transação, mantendo a ordem global dos locks.

O ensaio inicial com dois executores passou sem deadlock. Uma definição de 4.096 períodos foi persistida e selada em 343 ms no PostgreSQL descartável desta máquina; a consulta do último início utilizou índice. Essa medida local não substitui o orçamento do conjunto financeiro completo, ainda pendente. Definições isoladas não fornecem acesso e nenhuma matrícula foi vinculada a elas neste checkpoint.

### Cabeça e histórico da matrícula

A cabeça contém o dono, matrícula, fonte e hashes do snapshot/contrato originais, versão própria de normalização e referências às definições financeira e manual. Guarda as dependências atuais da cabeça financeira e da auditoria, com namespaces de versão distintos. O histórico imutável registra cada mudança normalizada e sua referência financeira; atualização meramente do relógio de observação não cria nova permissão nem versão de negócio.

O ramo financeiro depende da versão/hash atual da fonte. O manual depende da auditoria válida atual e da mesma identidade original; não depende da disponibilidade monetária. Uma revisão normalizada antiga/futura desconhecida não pode fornecer permissão. A fonte financeira registrada sem projeção correspondente é uma negativa de leitura, não motivo para voltar ao predicado legado.

Proteger o ponteiro financeiro corrente da cabeça com FK composta deferida para a versão/input-hash atual da fonte, usando chave única própria no pai. Isso permite substituir a fonte e todas as projeções no mesmo commit e impede um escritor antigo de avançar a fonte deixando projeções financeiras anteriores positivas. O histórico não aponta por FK para uma versão mutável da cabeça; conserva a referência imutável à inbox/prova original. Exclusão mantém a cerca terminal e não permite reviver a matrícula por um recibo antigo.

Conferir também o caso de um escritor inserir matrícula sem projetá-la: o commit de uma concessão financeira não pode reconhecer sucesso parcial. As guards devem admitir somente expiração natural negativa comprovada e ações administrativas registradas, além da unidade financeira atual. Não tornar uma expiração física automática uma exigência para fechar um intervalo já conhecido.

### Operação transacional

Unificar a operação interna de normalização de cursos/hospedagem, com nome que descreva os dois efeitos. Reutilizar o contexto validado de cada linha, o cálculo por fonte/âncora e o histórico por matrícula. Calcular/ordenar as definições compartilhadas antes de gravá-las. Alterar os dois chamadores produtivos e os testes para a nova operação, sem alias paralelo que esconda efeitos.

Contrato, matrícula, cabeça financeira, projeção de acesso, fontes de hospedagem, inbox, histórico e outbox permanecem na unidade local. Auth e RPC financeiro terminam antes de SQL. O lease monetário original continua conferido após locks e trabalho local; a extensão manual nova usa sua própria auditoria e não renova esse lease. A reação do Admin não precisa inventar caixa fresco para aplicar uma liberação manual auditada.

## Compatibilidade e implantação futura

O predicado legado continua apenas para uma matrícula sem fonte financeira registrada, segundo sua autoridade histórica revisada. Uma matrícula nova não pode omitir o recibo completo para alcançar um grant legado. Presentes/licenças/manuais independentes não ganham hospedagem automaticamente. O visitante derivado do Mural segue a regra explícita do recibo original, com testes próprios para fim do prazo, estorno e auditoria; não é uma compra independente inventada.

Readers compatíveis e migrations precedem os escritores. Fontes financeiras já registradas exigem reconciliação explícita antes de liberar a nova leitura; ausência de projeção nunca vira permissão. Gerar schema/migrations com Drizzle e complementar somente os arquivos customizados para guards/deferimento. Auditar colisões de sequência e a contagem de migrations do ensaio antes de qualquer publicação futura.

## Referências verificadas

A [documentação de constraints do PostgreSQL 16](https://www.postgresql.org/docs/16/ddl-constraints.html) orienta a usar FKs/uniqueness para relações entre linhas, em vez de CHECK que consulte outras tabelas. A [documentação de SET CONSTRAINTS](https://www.postgresql.org/docs/16/sql-set-constraints.html) confirma a conferência no commit para constraints deferidas e distingue esse mecanismo dos CHECKs imediatos. O modelo será comprovado no PostgreSQL 16 descartável do projeto antes de ser considerado implementado.
