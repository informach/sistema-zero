# Criações livres por sujeito — plano de implementação

> Execução pela frente de identidade, sob coordenação do root. Sem agentes novos, commit, push, ambiente remoto ou ativação parcial. Aplicar o plano por unidade e revisão; as reservas de outras frentes permanecem.

**Objetivo:** preservar obras e recursos próprios de `learner_profile/P` com autorizador B após saída do criador A, e impedir efeitos tardios de `adult_account/A`, inclusive com UUID igual.

**Arquitetura:** a identidade vem de Auth atual e a licença continua no guard V1 real com comparação em sombra. Persistência recebe `LearningStorageContext` obrigatório, deriva proveniência e namespace, reutiliza as primitivas existentes e preserva a janela original até o último efeito. Provas de arquivo são operações duráveis, nunca SID ou autoridade renovada pelo blob.

**Tecnologias:** TypeScript, Elysia, Drizzle/PostgreSQL, MemberShell/Next e R2 privado.

**Fontes:** `docs/implantacao/fase-1/corte-escritores-remocao.md`, ADR007, `direitos-acesso.md` e os planos A1+A2 já publicados. P102/046002 permanecem abertas até o corte integral e qualificação.

## Inventário factual de consumidores atuais

| Conjunto | Composição e fronteira reais | Falha estrutural atual |
|---|---|---|
| Índice de criações | `composition-root.ts` cria `creationsRepo` Kids e `adultCreationsRepo`; `server.ts` monta `creationsRoutes` | `services(audience)` escolhe repo; list/get recebem só userId. Reserve recebe current accountId e privilegiado dos headers; commit perde a identidade. |
| Reserva/commit/lixeira | `application/creations/creations.service.ts` → `DrizzleCreationsRepository` | Reserva trava quota e chave do item e consulta fence global por accountId. Commit e softDelete têm caminhos próprios. Autor B não é a origem A. |
| R2 e reconciliação | `member-shell/routes/creations.ts` → clients list/reserve/commit/download/delete | PUT assinado pode terminar após remoção. Conferência de sessão/namespace no BFF não é barreira SQL e o ticket ainda não leva uma janela factual uniforme. Limpeza tardia não pode apagar obra infantil por prefixo do adulto. |
| Estúdio protegido | `creationsRoutes.studioSeal`, rotas `studio-sealed-*`, `studio-sealed-write-state.ts` | Cabeçalho, ticket, nonce, commit e aposentadoria compartilham índice; precisam da mesma identidade e ordem. `ensureStudioAccount` usa conta global. |
| Paleta/Pinta causal | `creationsRoutes.palette/causal`, `pinta-causal.routes.ts`, `pinta-causal-store.ts`, `pinta-causal-units.repository.ts`, `pinta-palette-write-state.ts` | API privada recebe actor userId/accountId/audience; lock é conta compartilhada → quota e fence global. Graph/status/page/cancel/commit/backfill e objetos aposentados fazem parte do mesmo protocolo. |
| Rascunhos de aula | `pintaLessonSeal`, `lesson-*` em creations e protocol seal | Não confundir com ferramenta livre: autorizar aula nativa e publicação/gates; não reutilizar conta financeira antiga. Integração E8 já possui leitores qualificados, mas os writers de arquivo ainda usam os serviços antigos. |
| Pensa/IA | `pensa.routes.ts`, `PensaProjectService`, `DrizzlePensaProjectCommands`, operações/checkpoints/narrações/equipe/rewards | Actor tem IDs e audience opcional; comandos, jobs e recompensas possuem fronteiras distintas. Não resolver a identidade por audience ou principal financeiro. |
| Avatar/quarto | `members.routes.ts` → equip/photo/saveRoom/morada/compras; `avatar.repository`, `room.repository`, `morada-house.repository` | Escritas recebem userId/accountId/audience e não uma prova atual por sujeito. Recompensa/inventário exigem a mesma transação; avatar R2 é outro commit tardio. |
| Gamificação | `members.routes.ts` → missões/férias/liga/atividade/remix/compras; `gamification.repository` | `awardForSubject(InTransaction)` existe para aprendizagem; os outros produtores não podem ser considerados cercados por isso. Incluir concessões de inventário e saldo na mesma operação. |

`creations`, `creation_inventory_floors`, `studio_sealed_heads/objects`, `pinta_causal_units/objects` e jobs de limpeza já guardam audience/origem próprios. Isso não autoriza transformar `audience=kids` em tipo de sujeito sem a fonte Auth e correlação. Não reclassificar histórico em GET.

## Restrições globais

- Schema0212–215 permanece congelado da frente de conversas. Root reservou0216 para o vínculo físico de criações; gerar exclusivamente pelo CLI oficial, sem editar SQL/snapshot/journal. Não há ativação do consumidor por esta adição.
- Não tocar Hub/Admin/rotas de aprendizagem reservados pelo root; nem catálogo/listas E6 da frente comércio; nem os nove arquivos do ajuste UI hook/storage do root.
- Não usar transação como `Database` por cast, duplicar SQL ou adicionar flag que ignore exclusão.
- Não usar `accountId=B` para armazenamento cujo criador factual é A.
- Leitura própria não exige assinatura ativa; criar/reservar conserva guard de produto real V1. Arquipélago continua com fontes positivas; os demais recursos preservam sombra.
- Sem fonte atual válida: falha tipada e fechada. Nunca fabricar StudySID/VerifiedActor/família/receipt ou inferir licença pelo criador.
- Cópia R2, expiração e espera por lock não renovam a prova. Commit usa nova autorização própria do sujeito atual e correlaciona o intento original imutável.

## Unidade 1 — persistência de criações qualificada, preparada

### U1a — vínculo físico novo; não classifica histórico

`audience` persistida não prova namespace: uma conta regular da equipe podia gravar na Kids e
ter o mesmo UUID de um perfil posterior. A origem também pode coincidir. O binding imutável
usa a chave física completa `(user_id, physical_audience, scope, tool, scope_ref)`, sem reescrever
itemId, geração sealed, chave R2 ou recibos. `scope` distingue item, piso de inventário e unidade
causal; cabeçalhos/objetos pertencem ao item, enquanto pisos e nonces causais exigem vínculo
próprio. O binding sobrevive à compactação da lápide, não tem FK para a obra e guarda hash de
sua projeção imutável.

Somente reserva nova aceita insere bindings nativos na mesma transação. Conferir todos os
fatos antes e depois; GET/commit não adotam registros sem binding. Adulto regular na aparência
Kids escreve no espaço físico adulto factual; criança continua no espaço infantil. Relógio de
materialização do perfil canônico Members não é geração Auth e não será usado como tal.

### U1b — histórico usado: captura, revisão e recuperação operável antes do corte

#### Separação de stores aprovada para implementação preparada

O binding0216 prova o sujeito de um endereço antigo; não multiplica esse endereço. As
uniques antigas usam `(user_id,audience,tool,item_id)` e pisos usam `(user_id,audience,tool)`.
Assim, um piso ou paleta adulta antiga na Kids não pode passar a uma criança de UUID igual,
nem ser liberado alterando o binding. O próximo schema será **aditivo em tabelas novas**:

| Store | Chave e uso | Regra de leitura/escrita |
|---|---|---|
| Fonte legada `creations` e cinco tabelas de protocolo | Chave física original, IDs, datas, receipts e R2 intactos | Fonte histórica capturada/conferida. Não é fallback por requisição nativa. Freeze/drain e retirada dos escritores são gates antes da ativação. |
| Índice canônico de criações | `subject_kind + subject_id + tool + item_id`, ID real de criação preservado quando importado | Só contexto atual qualificado; origem própria persistida e conferida. Audiência deixa de escolher identidade. |
| Inventários canônicos | `subject_kind + subject_id + tool` | Pisos/época/paleta não colidem entre adulto e criança iguais; nova geração é de protocolo de escrita, não nascimento Auth. |
| Cabeçalhos e objetos Estúdio canônicos | Sujeito explícito + item/chave real | Geração/ticket/retirement na mesma transação do índice. Chave física R2 antiga só como endereço comprovado de leitura, nunca autorização por owner legado. |
| Unidades e objetos causais Pinta canônicos | Sujeito explícito + opId/chave real | Nonce, grafo e inventário não atravessam namespace. Sem adotar uma unidade coletando/reservada do produtor antigo. |
| Ledger histórico de captura/decisão/importação | Coorte + hashes integrais + sujeito/ator reais e CAS | Não muda binding já gravado; origem ambígua permanece pendência explícita. Leitura não classifica. |

Os seis stores canônicos reutilizarão as **mesmas declarações de campos e primitivas SQL**
de CAS, revisão, quota, partes, sealed e paleta do legado. A seleção de tabelas é interna e
discriminada; inserção nativa acrescenta `subjectKind` e `subjectId` explicitamente a partir do
contexto. Não usar GUC/default para inventar identidade, cast de transação/tabela, cópia de
repositório ou uma implementação paralela com regras aproximadas. Toda consulta/soma/unique
canônica inclui o sujeito; não basta filtrar o resultado após limite ou contar o outro namespace.
Legacy wrapper mantém a tabela antiga até o corte, sem dualwriter. Helpers de floor/generation,
retirement e expiração recebem o mesmo seletor de store da operação principal.

#### Proveniência, autoridade e geração

- `subject_kind/subject_id` são identidade, `creator_account_snapshot_id` é origem histórica;
  B atual autoriza a criança e C factual licencia o produto V1. Nenhum desses papéis substitui
  outro. Adulto na aparência Kids continua `adult_account`, sem promoção a perfil.
- Conta/perfil atual vem das fontes Auth reais; presença, ausência, papel, nome e audiência
  não decidem posse antiga. Coexistência exige decisão revisada, hash da fonte e evidência
  explícita; preview não aplica sugestão automaticamente.
- Só guardar geração Auth quando a fonte realmente a fornecer e correlacionar à captura.
  `canonical_learner_profiles.createdAt` nunca é nascimento Auth. Gerações aleatórias de
  paleta/Estúdio são apenas nonces de protocolo, não prova de identidade ou lifecycle.
- Captura administrativa usa operador próprio atual; RPCs acontecem antes de locks. Aplicação
  usa contas reais ordenadas → perfil/quota → itens/unidades ordenados → ledger/head, original
  lease até último SQL, hashes antes/depois e rollback. ACK histórico confirma recibo imutável,
  sem recriar arquivo, renovar TTL ou importar de novo após mudança/remoção legítima.

#### Destino dos inventários, pendências e órfãos

- Fonte capturada inclui índice, floors, heads, objetos, unidades e pendências, inclusive sem
  criação viva. Hash PostgreSQL integral preserva datas de microprecisão sem `Date` JS.
- Obra confirmada classificada conserva seu ID e referência R2 exatos. O canônico guarda
  referência auditável à origem física/decisão e, quando necessário, escopo físico privado
  para validar receipt antigo. Esse escopo não é identidade do ator atual.
- Intenções de upload, tickets, leases e unidades em voo da fonte **não viram autoridade
  canônica**. Ficam no arquivo auditado; novo intento pede contexto próprio atual. O contador
  reservado não retrocede. A migração não transforma PUT antigo em confirmação nova.
- Piso/paleta/época não são repartidos silenciosamente entre sujeitos. Inventário homogêneo
  pode ser importado sob decisão integral; misto exige separar obras/dependências revisadas e
  começar protocolo canônico novo, conservando o piso/fatos originais no arquivo. Não promover
  grafo parcial a certificado nem reaproveitar ACK de outro sujeito.
- Head/objeto órfão só pode seguir o mesmo sujeito quando decisão e proveniência comprovarem
  sua chave; caso contrário, fica em revisão/quarentena auditável. Não apagar por prefixo,
  audiência ou owner UUID, nem esconder no cálculo de cobertura da migração.
- Novas chaves R2 e caches incluem namespace factual e versão de store. As chaves antigas
  não são reescritas nem reutilizadas para um sujeito diferente. Referências legadas continuam
  protegidas de retirement enquanto apontadas pelo canônico/arquivo qualificado. Jobs devem
  consultar as referências reais e o lifecycle próprio, sem conta global do criador infantil.
- Recuperação é operação explícita e idempotente: leitura própria comprovada e abertura/novo
  seal canônico com bytes verificados, sem inventar IDs de sujeito. Cópia, quando necessária,
  usa intento durável e confirmação real, sem renovar prova antiga pelo tempo gasto no R2.
- Ativação exige recuperação real testada, writer/R2/retirement/cleanup todos cortados,
  reconciliação de contagens/hashes e ausência de fallback antigo. Não publicar um meio corte.

**Reserva de DDL:**216 permanece intacta. Pedir à coordenação o próximo ordinal antes de
gerar as tabelas novas; nunca editar migração publicada. Tipos/build/browser são remotos,
SQL em GUID e janela serial coordenada. Bridge HTTP adulto/pais e consumidor C privado V2
permanecem com root e não serão editados nesta unidade.

**Checkpoint stores217 (03/12/2026):**217_powerful_valkyrie gerada oficialmente, seis tabelas
novas/índices só nelas; snapshot216→217 sem mudança em tabela antiga. REDU1a0/1 e GREEN
canônico6/34; regressãoU1a16/73 e legados index23/209, paleta6/63, Estúdio1/26+1skip opcional.
Manifesto `.tmp/free-native-u1b-store-manifest.json`. Sem DI/rota ou importação histórica.

#### Próxima unidade preparada: coorte, decisão e cerca da fonte

**Incidente de geração218 (03/12/2026):** o primeiro218 usava `uniqueIndex` nas chaves
compostas referenciadas. O gerador emitiu `ADD FOREIGN KEY` antes de `CREATE UNIQUE INDEX`,
e o PostgreSQL recusou o fresh com42830 em `creation_history_decision_item_fk`; os corpos
comerciais nem rodaram. A referência forte de sete campos foi preservada. Corrigir a
declaração para `unique(...).on(...)` em quatro alvos gera `UNIQUE` inline no `CREATE TABLE`,
antes de adicionar FKs. Não editar SQL gerada nem remover correlação para passar.

219custom e218 inéditas foram retiradas **pelo CLI oficial**, nessa ordem, com backup dos
arquivos inválidos/transcrição em `.tmp/creation-migrations-invalid-order`; SHA dos arquivos
do prefixo<=217 permaneceu igual. Regenerar produziu218_special_madame_hydra e o scaffold
oficial219_creation_source_guards. Fresh0–219+migrador2x+focal1/11 passou em4,32s,
GUID apagado; evidência `free-creations-218-fresh-fixed.log`.

Como o checkout é compartilhado, novos arquivos de migration já entram nos harnesses das
outras frentes. Antes de qualquer geração/drop/customedit, anunciar suspensão de freshmigrate
a root e aos peers; só liberar depois da verificação fresh própria. Não tratar uma geração
em edição como journal estável. O bloqueio original fica preservado para auditoria, sem
sobrescrever o log comercial com uma execução posterior.

O próximo DDL exige nova reserva própria. Modelo mínimo previsto: planos/itens de captura,
decisões/heads auditáveis, operações/controle de pausa; trigger custom gerada via scaffold
oficial em ordinal posterior. O ledger de decisão distingue **classificado, aguardando
recuperação de arquivo** de **publicado no store canônico**. Não afirmar recuperação pelo
mero ponteiro SQL antigo.

- Captura pagina chaves físicas, não projetos inferidos por audiência. As seis fontes são
  resumidas em uma instrução SQL/snapshot, com hash integral e origens; nenhum texto/thumb
  ou endereço privado de R2 sai no resumo. Datas permanecem SQLUTC6 nos hashes.
- A prévia usa `HistoryIdentitySource` real e operador administrativo próprio atual; presença
  e coexistência são fatos separados. A decisão é explícita para UUID e chave capturados,
  com hash factual e revisão auditada; não cria identidade, guarda, licença ou prova de estudo.
- Aplicação confere nonce/comando inteiro, CAS/head, captura, fatos Auth, binding já existente,
  origem e hashes antes/depois. Binding imutável não muda para acomodar nova decisão. Divergência
  de origem não é corrigida por papel atual, origem financeira ou simples declaração livre.
- A fonte precisa de pausa durável real antes da aplicação: compartilhar a trava apenas durante
  a transação não impede um escritor antigo de alterar a fonte após o commit. Freeze inicia
  pela conta própria do operador e nunca pede quotas dos participantes depois da trava global.
  Writers/classificador mantêm ordem compatível de quota → trava compartilhada da fonte;
  não introduzir ciclo com um freeze exclusivo enfileirado. Testar a ordem concreta antes de
  publicação, incluindo transação RR antiga e controle ausente (falha fechada).
- Triggers de mutação/TRUNCATE protegem todas as tabelas-fonte, inclusive escritores não
  chamados pela nova composição. Consultar controle com lock que detecte snapshot RR obsoleto,
  como na prova de conversas. Estado inicial é legacy, sem pausa operacional automática.
- Pausa SQL não atesta que um DELETE/PUT R2 antigo terminou. Recuperação registra primeiro
  intento durável, copia/verifica bytes em endereço canônico novo e só então publica ponteiro
  na transação final. Falha/TTL/ausência não publica. Nova requisição exige autoridade própria
  atual e não estende o prazo do intento anterior; nenhum SID antigo vira autoridade de job.
- Copy/HEAD/GET acontecem fora dos locks SQL. Comando de publicação correlaciona decisão,
  operação, chaves reais, hash/bytes/configuração e provas privadas do verificador; não aceita
  hash informado pelo navegador como conferência R2. Referências antigas ficam preservadas.
- Ativação exige manifesto/reconciliação, recuperação utilizável e corte conjunto. Não criar
  método de ativação que aceite um booleano de revisão ou uma coorte parcial como cobertura total.
- 216 e as seis tabelas217 também entram na políticaV2/retainedCounts e no R2 exato antes do
  corte. Filtrar adult_account/A, preservar learner_profile/A e autoriaA. Fonte read-only não
  dispensa protocolo auditado de erasure/decommission; não criar flag `allowDeleted` ou bypass GUC.

- Captura durável e paginada do inventário físico, com SHA PostgreSQL integral, contas de
  proveniência, pendências/objetos/pisos/unidades e limite explícito; sem payload privado no DTO.
- Prévia somente com operador administrativo próprio e atual e fontes Auth reais, seguindo
  o padrão A1/conversas. Coexistência account/profile, origem divergente e evidência insuficiente
  permanecem revisão necessária; nome, papel atual, audiência ou UUID não decidem posse.
- Decisão explícita por chave física e snapshot capturado, nonce integral, CAS e hashes de
  pedido/resultado, contas ordenadas → perfil/quota → item, prazo até último SQL. Não preencher
  origem nem geração que a fonte não comprovou. Não adotar em GET ou em commit.
- Histórico adulto antigo no espaço Kids conserva a chave física. A leitura/recuperação deve
  declarar essa referência, inclusive se duas chaves lógicas coincidirem; nunca renomear o UUID
  para contornar colisão. Recuperação para espaço canônico requer operação confirmada e cópia
  R2 qualificada, preservando arquivo/recibo originais, não alteração implícita de audience.
- API e roteiro administrativo reais bastam sem GUI extra, mas a operação deve ser utilizável
  e testada. Não ativar U2 deixando obras produtivas sem caminho de classificação/recuperação.
- Incluir os leitores `DrizzleLearningCreationReader`/assets nativos já preparados no corte:
  não introduzir uma recusa parcial em DI enquanto writers e histórico ainda não estão fechados.
- Registrar política de binding/auditoria na remoção e nos jobs R2; U1a não resolve046003.

**Arquivos:** novos `domain/ports/learning-creations-repository.port.ts`, `infrastructure/persistence/drizzle/learning-creations.repository.ts`, helper de contexto/proveniência; extração fiel em `creations.repository.ts`, guards de paleta/Estúdio quando usados pela primitiva; teste próprio `tests/db/learning-creations.test.ts`.

**Interface:** métodos novos exigem `LearningStorageContext` em toda chamada, comandos sem userId/accountId/audience/time. Coordenadas vêm de `learningSubjectCoordinates`/`learningAudience`; hora vem do clock qualificado. A classe legada delega ao mesmo SQL mantendo seus contratos até o corte, sem aceitar chamadas nativas incompletas.

- [ ] Reproduzir em PostgreSQL real a recriação adulta após recibo e a recusa indevida da criança com origem A cercada.
- [ ] Separar primitivas de persistência/contexto sem mudar CAS, revisão monotônica, quota, pending/confirmed, provas sealed/palette ou chaves R2.
- [ ] Aplicar locks nativos conta/profil/quota → item; checar origem de linhas e cabeçalhos sem adotar NULL/divergência.
- [ ] Usar finalguard original para rollback completo em expiração e após espera por lock.
- [ ] Provar adulto/criança UUID igual, A removido/B atual, duas ordens com purga, clock inválido/recuo, replay e conflito, falso positivo de origem e rollback.
- [ ] Provar histórico da conta regular na Kids não adotado pela criança de UUID igual; binding resiste à compactação, origem adulterada, pisos/objetos órfãos e falha tardia do INSERT.
- [ ] Ferramenta histórica U1b e caminho de recuperação acima qualificados, sem SQL manual de classificação.
- [ ] Regressões dirigidas dos contratos legados e revisão. Sem declaração de ativação das rotas por esta unidade.

**Checkpoint U1a (02/12/2026, preparado para revisão):** RED SQL anterior0/2 e RED histórico
regular-Kids→perfil UUID igual0/1. Guard anterior recuperado por bytes exatos em `finally`.
GREEN native15/66 e focal adicional binding rollback1/7 (não é alegação de uma execução full16).
Regressões legadas index23/209, paleta6/63, Estúdio1/26 com1caso opcional de artefato externo não
executado. 0216_salty_stingray foi gerada pelo CLI: apenas1tabela nova; snapshot215→216 sem
alteração de tabelas existentes. Manifesto de arquivos/evidências/limites:
`.tmp/free-native-u1a-manifest.json`. U1b, protocolo de arquivo e todos os gates de ativação
continuam abertos; nenhuma DI alterada.

## Unidade 2 — protocolo completo de arquivo e integração

### Geração factual antes da composição (desenho pendente de revisãoRoot)

A fonte compartilhada `CurrentLearningActorAuthority` agora atesta UUID/kind/origem e
`generationCreatedAt` SQLUTC6. A geração não está nos seis stores217; `canonical_learner_profiles.createdAt`
continua sendo hora de materialização local. Não a converter em nascimento Auth ou usar ausência de
âncora para atribuir um histórico em GET. A fachada SQL preparada não é ativável até esta relação
ficar persistida e qualificada junto ao produtor atual.

Proposta mínima, antes de reservar/gerar222: uma tabela de âncoras canônicas por
`subject_kind + subject_id`, com `creator_account_snapshot_id` e criação AuthUTC6 imutáveis. A
primeira escrita insere a âncora dentro da mesma transação e sob os mesmos locks de conta/perfil/quota,
com a geração exata da fonte atual. Conflito exige igualdade de origem e instante6dígitos; nunca
substitui uma geração por outra. FKforward das seis tabelas217 para a âncora impede linha nativa
sem proveniência. Não alterar SQL216/217/218/219/220/221 nem preencher dados com hora local.

Leitura readonly confere âncora existente com a fonte factual atual e não cria a linha. Ausência de
âncora com ausência de dados é biblioteca vazia, não classificação; dados sem âncora são conflito
até regularização explícita. Uma recriação Auth com UUID e criador iguais mas data diferente não
adota obras/intenções antigas. IDs nunca são renomeados para acomodar colisão.

O contexto específico de criação carrega `LearningStorageContext` já reduzido à janela original,
identidade, geração factual e guard da fonte atual; não amplia o schema global das centenas de
callers de aprendizagem. A aplicação preserva V1 real da comunidade/ferramenta por C (incluindo
ausência explícita de C), separado de creatorA, authorizerB e Jornada. Aula ou curso não viram
licença de editor livre. Role/admin atual e exceções legítimas de equipe precisam de política
qualificada própria, sem privilegiado vindo de corpo, audiência ou JWT antigo.

Âncora não autoriza job. As filas/recibos continuam exigindo intenção durável aceita e chave
imutável no namespace novo, com a conferência de referências vivas de Root. As tabelas de âncora e
FKs também precisam integrar a política de remoção antes do corte. Nenhuma geraçãoDDL iniciada por
este desenho; ordinal e preflight de dados nativos ficam com Root.

### Auditoria, retenção e limites de 218/219

`actor_session_id` e a mesma referência em `record.audit` registram qual sessão própria
administrativa foi atestada no ato. São dados privados de auditoria, sem JWT, refresh token ou
segredo. Não entram na identidade do nonce, não precisam continuar vivos para reconhecer ACK
histórico e nunca são reutilizados por recuperação, cópia ou job como autorização. Toda operação
nova exige fonte Auth atual. Uma futura redução para digest exige migração e política de auditoria
explícitas; o SID bruto não é necessário para executar a recuperação de arquivo.

O resumo persistido contém chave física opaca, contagens, UUIDs de origem e SHA. Não contém nome,
texto da obra, thumbnail, conteúdo do arquivo ou endereço R2. O plano repete os resumos, comando e
auditoria. A decisão acrescenta fatos mínimos `HistoryIdentityRecord` (UUID, status, versão, datas,
origem/intent), sujeito decidido e referência de revisão de até200 caracteres com SHA. Essa
referência livre pode conter texto privado e deve entrar na política de retenção/erasure; não deve
ser tratada como metadado anônimo. A operação de pausa contém apenas comando, estados e auditoria.
Payloads de recuperação e bytes continuam fora desta unidade. Nenhum DTO público devolve SID.

Root assumiu workers `claim/complete`, limpeza R2/retirement e integração da política de remoção
das tabelas216–219. A extração atual usa o seletor canônico apenas em `track/retire`; não declarar
que os workers antigos já processam os novos stores. U2 só pode abrir com esses consumidores,
retenção e recuperação qualificados juntos.

### Próxima migração: invariantes de protocolo compartilhados

Antes de gerar220, reservar o ordinal com root. 218/219 ficam estáveis; SQL170/172/175 publicado
permanece intacto. A nova customização deve substituir as funções por um algoritmo compartilhado,
com whitelist explícita de `TG_RELID` para o par de tabelas legado/canônico de cada família e erro
fechado para qualquer outra tabela. Os triggers legados continuam ligados à mesma função e
preservam seus predicados e exceções. Criar triggers correspondentes somente nas tabelas novas.

Usar `RECORD` para `OLD/NEW` e escalares tipados para namespace/UUID/origem; não converter linhas
inteiras para JSON ou datas JS. As diferenças de tabela e coluna ficam em ramos SQL explícitos,
qualificados por schema, com filtros de `subject_kind` em toda consulta canônica. A lógica de
paleta, piso, epoch, pending/recibo e invalidar certificado causal permanece única. Os GUCs atuais
atestam apenas protocolo SQL (`palette-cas-v1`, `unit-v1`, `studio-sealed-v1`), nunca identidade,
pausa da fonte, aprovação de job ou permissão de remover.

Em canônico, exceção de DELETE por terminalidade exige `adult_account` e o UUID adulto real;
recibo/cerca de criador não autoriza apagar `learner_profile` do mesmo UUID. Preservar exatamente
o comportamento legado até seu corte. Provas mínimas: epoch/piso de escrita individual Pinta,
paleta adotada e geração permanente, Estúdio sealed/head, criança com criador cercado e adulto
igual separado; atualizar certificado causal invalida apenas o sujeito correto. PostgreSQL real
deve provar RED sem os triggers novos e GREEN com a migração, além da regressão dos três
protocolos legados. Não ativar DI por esse checkpoint.

**Checkpoint220 (03/12/2026):** scaffold custom criado pelo CLI, sem mudança estrutural no
snapshot219→220. Cinco funções compartilhadas com whitelist explícita;13triggers novos somente
em `learning_creations`, `learning_creation_inventory_floors` e `learning_studio_sealed_heads`.
Controle RED0/2 desabilitando apenas os triggers canônicos no banco GUID próprio mostrou piso/epoch
ausentes e escrita indevida em paleta adotada. GREEN fresh completo4/18 inclui execução do ramo
legado das cinco funções após aplicar220; não é extrapolação dos testes antigos, que montam DDL
próprio até175. Estes também passaram23/209+6/63+1/26, com1caso opcional de artefato externo
não executado. Nenhuma SQL170/172/175 ou prefixo<=219 foi alterada por220.

Se as tabelas legadas forem retiradas fisicamente depois da reconciliação, uma migração forward
deverá retirar seus `regclass` da whitelist antes do DROP. A versão compartilhada atual depende
dos dois stores existentes. A migração220 não ativa composição ou muda o controle da fonte.

**Checkpoint de metadados históricos (03/12/2026, preparado para revisão):** domínio/portas,
serviço administrativo, fonte SQL, captura imutável, prévia batch, decisão/binding e pausa estão
preparados sem DI/rotas. Serviço exige fonte `HistoryIdentitySource` real, inicia janela antes da
rede, mantém o menor prazo até a projeção e usa UUIDs reais da coorte (ou do próprio operador na
captura vazia). Prévia RR consulta heads/recibos em lote, sem uma RPC ou consulta de head por obra.
Decisão exige fonte frozen, hash capturado/fatos atuais, CAS global por chave e conferência da
fonte antes/depois. ACK reconhece o comando histórico antes da identidade/fonte atuais, sem
restaurar destino ou sessão. Atribuição não substitui binding imutável e permanece `not_verified`.

Oito corpos SQL distintos passaram em execuções focais, não em uma execuçãofull única: fonte/pausa
3/20; ledger3/20; RR antigo e prévia/nonce concorrente passaram na rodada2pass/1fail; o único
witness de query `pg_try` não foi observado nessa rodada e passou no diagnóstico focal posterior
1/4, sem mudança produtiva. Não há reprodução determinística ou diagnóstico causal afirmado
para essa primeira falha do observador. Unidade8/24 e Biome16arquivos passaram. Manifesto e logs:
`.tmp/free-native-u1b-history-manifest.json`. Recuperação de bytes, manifesto de cobertura global,
API operacional, R2 e integraçãoU2 continuam necessários antes do corte; este checkpoint não
fechaU1b/U2/P102 ou046002/003.

**Arquivos:** `application/creations/*`, `interfaces/http/routes/{creations,pinta-causal,studio-sealed-*,pinta-palette-*}`, `learning-creations.composition.ts`, DI mínima, MemberShell `routes/creations.ts`, clients e adaptadores de protocolos.

- [ ] Resolver ator próprio Study/OwRegular/OwnParent conforme fonte factual existente e finalidade. Rastrear separadamente a sessão antiga de perfil sem StudySID; não convertê-la em Study ou adulto.
- [ ] Guard de produto V1 lê a origem financeira factual atual, não autorizador B nem criador A por inferência. Reutilizar fonte `learner-legacy-access-origin`, preservando currículo/Jornada e sombra.
- [ ] Conectar list/reserve/commit/download/delete e todos os endpoints sealed/palette/causal que gravam as mesmas tabelas; retirar handlers paralelos do corte.
- [ ] Confirmar a operação original e namespace no commit mesmo após troca de autorizador; terminalidade atual sempre impede nova promoção. ACK histórico não recria estado.
- [ ] Propagar recibo factual privado ao BFF, validar antes/depois de assinar/ler e até responder. Não entregar o recibo ao navegador como autoridade reutilizável.
- [ ] Provar HTTP real Auth→Members e R2 dublê rotulado: PUT tardio após remoção não promove índice, não repõe obra nem apaga criança igual; compensação só da chave do intento.
- [ ] Remover DI morta e documentar o corte efetivo. Não desabilitar ferramenta produtiva para declarar identidade concluída.

### Checkpoint de geração e grafo preparado (03/12/2026)

222 foi gerada pelo CLI com a tabela `creation_subject_generations` e seis FKs dos stores217.
223 é custom scaffoldCLI e torna essa âncora INSERT-only: UPDATE, DELETE e TRUNCATE recusados,
inclusive quando se recalcula um hash válido. A chave é kind+UUID e a geração vem de Auth UTC6,
com origem factual separada; nunca é a data de materialização local ou o nascimento da criança.
É tombstone mínimo permanente antirreuso, sem conteúdo/SID/JWT/endereço R2, contabilizado na
política V4 de Root. Fixtures inserem âncora explicitamente por helper; nenhum GET ou harness
geral adota uma geração. Fresh0–223/migrador2x e imutabilidade passaram2/9. Manifesto:
`.tmp/free-native-creation-generation-manifest.json`. 221/224 são unidades Root, preservadas.

`LearningCreationContext` privado nominal captura `CurrentLearningActorContext` real e mantém
identidade, geração e janela original. A fachada SQL `LearningPintaCausalRepository` cobre os14
métodos do protocolo compartilhando o algoritmo antigo com seletor de tabelas explícito. Readonly
usa RR sem criar âncora/perfil, e status vencido é projeção sem UPDATE. Nova escrita confere geração
atual e origem sob as travas. ACK committed histórico não promove novamente e é reconhecido antes
de restringir pelo TTL antigo, sem dispensar sessão/lifecycle atuais.

O prazo da intenção também pode terminar dentro de uma janela Auth ainda válida. RED real0/1
testemunhou UPDATE esperando advisory via `pg_locks`, avançou clock200ms nos100ms restantes e
obteve committed indevido. A correção só reduz o prazo do contexto original, rearma statement/lock
timeout pelo mínimo e usa finalguard para rollback de publicação/epoch/recibo. O mesmo clip vale
para reserve/member/attest/backfill que dependem da intenção viva; não cria nova janela.

Antes de promover uma chave Pinta, a mesma TX sob quota chama
`assertCanonicalCreationObjectsPromotable(tx,{identity,tool,objectKeys,beforeSql})`. A fila deve
existir no namespace/origem corretos sem `lockedAt`, e nenhum recibo221 pode marcar aquele hash.
Nenhum caller apaga recibo/fila ou limpa claim para voltar a publicar. Root reutilizará a primitiva
em Estúdio/paleta/copy. Claim/confirm reais provaram recusa tanto sob claim quanto depois do
recibo, inclusive reinserindo a fila; `notBefore` foi antecipado deliberadamente como falha
adversarial de calendário. Isso não é prova de DELETE externo R2 ou ativação dos workers antigos.

Sete corpos distintos do novo SQL têm GREEN em rodada6+focal1, sem uma única rodadafinal7/0.
O único teste falho após o fix produtivo misturava nonce novo com época antiga; a recusa era
`epoch-changed` legítima. O focal com época atual passou1/3, mantendo o produto. A propagação de
budget4ºarg ao helper de perfil Root rearma também seus locks/leituras/materialização; lifecycle
bloqueado cancelou em2015ms e SQL útil com10ms restantes desfez INSERT. A fixture de escrita foi
adaptada explicitamente à FK222, sem afrouxá-la. Logs/qualificadores constam em
`.tmp/free-native-pinta-graph-manifest.json`.

Esta unidade termina preparada para revisão, sem DI/rotas/composição/BFF novos. LicençaFREE via
C real+V1+sombra, prova privada até assinatura/PUT/GET, recuperação histórica de bytes e corte
conjunto dos escritores continuam obrigatórios. Os formatos atuais foram testados em documentos
pequenos; lote2000 e inversas/remaps/consumidores concorrentes ainda exigem qualificação do novo
store antes de ativar. O algoritmo é compartilhado, mas regressão antiga pré-extração não prova
esse limite. PensaU3/aparênciaU4 e P102/046002/003 permanecem abertos. Root coordena o próximo
recorte após revisão; não começar outra área automaticamente.

## Unidade 3 — Pensa e efeitos assíncronos

Reservar após fechar 1+2: `pensa.routes.ts`, serviços/portas Pensa, comandos/ops/checkpoints/equipe/narração/rewards e BFF correspondentes. Qualificar acesso do sujeito atual, origem factual e destinatários; jobs exigem operação confirmada durável e lifecycle Auth próprio, não SID antigo. Recompensa e processed pertencem à mesma transação. Provar A/B, UUID igual, lease durante SQL e callbacks tardios.

## Unidade 4 — avatar/quarto/inventário/gamificação livres

Reservar após fechar 3: serviços equip/photo/saveRoom/morada/compra/missões/atividade e respectivos repos/portas/rotas. Reusar identidade e guards já qualificados, converter leituras correlatas, debitar saldo+entregar inventário atomicamente e cercar ambas as ordens da remoção. Imagem e confirmação devem seguir intento durável e limpeza por chave exata.

## Gate final

- [ ] Inventário de todos os callers produtivos e jobs não mostra writer por IDs genéricos no recorte.
- [ ] RED/GREEN reais e regressão dirigida em bancos GUID, SQL serializado com root/peers.
- [ ] Tipos/build/browser apenas no processo remoto coordenado pelo root, sem mascarar falhas.
- [ ] Revisão independente e handoff de fontes/evidências/limites; nenhum commit/push/produção nesta frente.
- [ ] Root decide encerramento global P102/046002; protocolo preparado isolado não fecha a issue.
