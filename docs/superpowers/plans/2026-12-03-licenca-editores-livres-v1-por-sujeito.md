# Licença V1 dos editores livres por sujeito — proposta U2

**Estado:** desenho para aprovação da coordenação. Nenhuma implementação, DI, rota produtiva,
DDL ou operação de banco autorizada por este documento isolado.

**Objetivo:** produzir o contexto privado de acesso das ferramentas livres com sessão/identidade
Auth atuais, licença V1 verdadeira na origem financeira C e prazo original até o SQL. Preservar
estudo do perfil P com criador A e autorizador B distintos. Este é um recorte da U2/P1-02;
P1-03 continua **sombra + jogo novo**, sem trocar ferramentas por decisão positiva.

**Fontes:** plano `2026-12-02-criacoes-livres-por-sujeito.md`, ADR007/008,
`docs/implantacao/fase-1/direitos-acesso.md`, propostas originais indicadas pela direção e os
contratos/callers listados abaixo. Root mantém os escritores Estúdio/paleta/copy/R2 e a composição
do corte; esta proposta não inicia sua implementação.

## 1. O que o código atual realmente decide

| Regra | Fonte atual | Consequência para o corte |
|---|---|---|
| Posse de produto na reserva | `application/creations/creations.service.ts`, `assertToolOwned` | Basta grant específico `accessType=course` com ref exata **ou** matrícula community com a mesma ref. Master de cursos não cobre ferramenta. |
| Refs por produto/vitrine | `domain/creations/creation.ts`, `core/creations/tool-access.ts` | Kids: `estudio-completo`, `pinta`, `molda`; adulto: `adult-*`. Pensa segue a mesma regra de ref na sua unidade própria. |
| Equipe | `assertToolOwned`, `AdultJourneyService.assert` | Bypass existente de equipe será reconhecido somente por papel atual de conta regular própria atestado pelo Auth. Nenhum `privileged` recebido do chamador. |
| Jornada adulta | `ReserveCreationUploadService.assertPersonalWrite` | Capacidade da ferramenta na Jornada é requisito adicional para reserva adulta não equipe; nunca substitui matrícula. |
| Estúdio livre | `application/studio/free-studio-access.service.ts` | Produto, capacidades Pro/Bridge e conquista por linguagem são camadas distintas. A função atual mistura `accountId` financeiro e origem dos fatos; não chamá-la com C fingindo ser A. |
| Ferramenta dentro da aula | `isLessonCreationTool`, `LessonDraftAccessService` | `lesson-*` recebe acesso pela aula/bloco. Não pode entrar no protocolo de licença livre, nem uma aula liberar o editor inteiro. |
| Expiração | `AccessCheckService.executeQualified`, `readActiveEntitlements` | Usa matrículas V1 persistidas e seu fim real. O novo contexto deve intersectar `nextChangeAt`, sem inventar mês/período ou Entitlement. |
| Degrau | `familyTierOfEntitlements`, `core/family-tier` | V1 calcula o degrau de C, mas **não** exige `fullPlan` na posse de Pinta/Estúdio/Molda. Não adicionar esse fechamento; instituição/código podem ter ferramenta real. |
| Controles parentais | `ParentControlsService`, `core/parent-controls` | `aiChat` limita IA; `clube` limita Clube; `ranking`/`streak` limitam apresentação. Nenhuma dessas chaves é um botão geral de desligar Pinta ou Estúdio. |
| Limite diário | `UsageTimeService.today`, `usageStatus`, `accessPolicyFacts` | Política negativa do perfil: iniciar/continuar/editar/executar/publicar param; consultar/exportar continuam. Não inventar consumo no GET nem aplicar controle de criança ao adulto de UUID igual. |
| Recuperar obras próprias | `creations.routes.ts`, serviços list/download/delete | Listar, baixar/exportar e remover obras próprias não exigem assinatura ativa. Identidade/proveniência/terminalidade continuam obrigatórias. |
| Commit de reserva aceita | `CommitCreationUploadService`, protocolos causal/sealed | O legado confere a reserva aceita, não compra nova. Não introduzir silenciosamente uma regra comercial diferente neste produtor readonly. |
| Cache atual | `tool-ownership-cache.ts` | O positivo de60s não é prova de identidade/licença válida por2s. Não utilizá-lo para fabricar o contexto nativo ou prolongar o recibo. |

O único produtor de identidade/origem utilizado será `CurrentLearningActorAuthority.resolve`:
`CurrentLearningActorContext` correlaciona Study, origem financeira V2 e lifecycle, ou OwnRegular
e lifecycle. A/C podem não ter login atual; o perfil P pode continuar com B. Matrícula de C não
exige restaurar o login de C. Ausência factual de C é diferente de falha da fonte.

## 2. Alternativas e escolha recomendada

1. **Adaptador V1 qualificado, recomendado:** reutilizar `AccessCheckService.executeQualified`,
   mapper/predicado V1 de matrículas e projeções puras existentes. Nova fonte separa licença,
   política, contexto nominal e recibo. Não altera o resultado pela sombra.
2. Reusar `assertToolOwned` trocando apenas o parâmetro para C: rejeitado porque retorna `void`,
   usa cache60s e não conserva período, geração ou janela para SQL/BFF.
3. Ligar `AccessDecisionService` como guard da ferramenta: rejeitado por contrariar a decisão
   vigente sombra+jogo novo e cortar alunos V1 antes da qualificação do corte comercial.

Não usar `LearnerLegacyRecordedAccessService`/`resolveRecordedLearningOrigin` como licença livre.
Seu recurso é curso/aula. Não consultar matrícula de A ou B como alternativa quando C é null.

## 3. Fronteira proposta e contratos

Os nomes abaixo foram aprovados por Root e estão implementados como componentes preparados.

### Core portátil

Novo subpath `@sistemazero/core/creations/free-tool-access`, sem SQL/HTTP/Next:

```ts
type FreeTool = 'studio' | 'pinta' | 'molda' | 'pensa'
type FreeToolOperation =
  | 'inspect' | 'reserve' | 'read_own' | 'export_own' | 'remove_own'
type FreeToolSelection = {
  resource: { kind: 'free_tool'; tool: FreeTool }
  operation: FreeToolOperation
  catalogAudience: 'kids' | 'adult'
}
type FreeToolAccessRequest = {
  purpose: 'free_tool_access_v1'
  actor: LearningDeliveryActor
  selection: FreeToolSelection
}
```

Schemas estritos, UUID canônico e união de ator já existente. Sem payer, origem, role, `privileged`,
familyId escolhido pelo corpo ou `lesson-*`. `catalogAudience` é somente o recurso/vitrine pedido;
nunca escolhe subjectKind/store. Perfil usa Kids; adulto cliente usa produto adulto; equipe regular
própria pode inspecionar catálogo Kids preservando sujeito `adult_account`. Esta regra mantém o
percurso de equipe já existente sem transformar o adulto em criança.

`FreeToolAccessView` público mínimo:

```ts
type FreeToolAccessView = {
  tool: FreeTool
  catalogAudience: 'kids' | 'adult'
  canReadOwn: true
  canExportOwn: true
} & (
  | { mode: 'editor'; canReserve: boolean; blockedBy: 'license' | 'journey' | 'daily_limit' | null }
  | { mode: 'own_library'; canReserve: null; blockedBy: null }
)
```

O View não promete executar Estúdio Pro, ter blocos/linguagem conquistados, obter IA ou publicar.
As camadas próprias dessas funcionalidades continuam separadas. `inspect` pode retornar bloqueio
conhecido; a operação `reserve` correspondente é recusada com403. Dependência indisponível nunca
é transformada em `blockedBy:'license'` ou em um View vazio.

Refinamento aprovado durante a implementação: `read_own`, `export_own` e `remove_own` usam
`own_library` e não consultam a fonte comercial nem a Jornada. `canReserve:null` significa que
essa operação não verificou reserva; nunca é convertido em capacidade de reserva. Identidade
atual, geração Auth e terminalidade local continuam obrigatórias nessa recuperação.

Recibo **privado**, separado do View: `FreeToolAccessReadReceipt` com finalidade própria, seleção
exata, `LearningDeliveryActor` original, `LearningStorageIdentity`, geração Auth UTC6, hash da
observação e `checkedAt/validUntil`. O schema exige fim≤início+2000ms e fim≤JWT. O servidor produtor
já intersecta todos os frames Auth e licença; o recibo não permite refazer essa decisão no browser.
Sem C/familyId, entitlements, controles brutos, texto, nome ou documento da obra no recibo.

SID aparece somente na correlação privada do transporte com a sessão real. Não persistir recibo,
SID ou JWT em intenção/job, localStorage ou banco; não usá-los como autorização durável. Intenção
de upload aceita terá seu próprio protocolo Root, não um recibo de consulta renovado.

### Members nominal

Novo `AuthorizedFreeToolContext` com campos `#private`, criado pelo serviço a partir do
`CurrentLearningActorContext` original e fatos V1/política capturados. Não aceitar um JSON desse
contexto no HTTP. Identidade e geração nunca são reconstruídas pelo View, cache ou recibo.

```ts
class FreeToolAccessService {
  inspect(input: FreeToolAccessRequest): Promise<{
    view: FreeToolAccessView
    readReceipt: FreeToolAccessReadReceipt
  }>
  authorize(input: FreeToolAccessRequest): Promise<AuthorizedFreeToolContext>
}
// AuthorizedFreeToolContext expõe somente:
// selection, identity, view, assertCurrent(), privateReadReceipt()
// e a criação do LearningCreationContext correspondente sob a mesma janela.
```

O contexto conserva o capturador Auth original, o menor prazo, highwater/latch terminal e snapshot
privado da licença observada. `LearningCreationContext` continua exigindo essa mesma identidade e
geração; não fabricar Study ou datas a partir de `canonicalLearnerProfiles.createdAt`.

Não emitir contexto de reserva para `read_own`/`export_own`. A própria porta do efeito deve conferir
a seleção/capacidade; o recibo readonly não vira capacidade de escrita. Pensa poderá reutilizar a
base de produto/sessão na sua U3; IA, consentimento, estágios, jobs e prêmios não entram aqui.

## 4. Fonte SQL V1 e política, ainda sem ligação produtiva

Nova porta `FreeToolAccessReader`, nova implementação `DrizzleFreeToolAccessReader`. Consome
contexto atual e seleção, recebe callback de orçamento original antes de **cada** instrução e
retorna fatos estritos. RR readonly, finalguard, statement/lock timeout restante, erro próprio503
sem causa SQL. Reutiliza `readActiveEntitlements` + `AccessCheckService.executeQualified`; não
reescreve classificação de planos ou regras de community num segundo algoritmo.

Para o perfil, consulta matrícula **somente em C**. Para adulto, C é sua própria conta factual.
Se C=null, a fonte respondeu ausência: não há licença de reserva, mas leitura/exportação de obras
próprias continuam após identidade. Source down/timeout/correlação inválida é503. Equipe atual é
exceção explícita de conta própria, não grant/matrícula/Study fictícios.

Controles e segundos do dia são lidos para P, não A/B/C. A implementação reutiliza o mapper de
controles e extrai literalmente uma primitiva `readUsageSecondsOn` do repositório de tempo, se
necessário; nenhuma chamada a heartbeat. Usa `usageStatus`/`accessPolicyFacts` puros. Para a
ferramenta livre, não usa `clube=false` como veto de produto nem `aiChat=false` para salvar desenho.
Sem dependência de identidade histórica inferida para atribuir tempo ou controles.

Jornada adulta não equipe permanece obrigatória onde a reserva atual a exige. O produtor não
deve chamar um serviço que materializa concessões sem a janela/travas qualificadas. A leitura
da capacidade deve usar a projeção atual sob orçamento, com sujeito adulto real. Recompensas
Kids, Pro/Bridge e linguagem do Estúdio mantêm leitura por P+origem A, nunca C. A extração de
`FreeStudioAccessService` será etapa Root de Estúdio; este View não simula essa aprovação.

Depois da decisão V1, `AccessShadowService.observeTools` observa o perfil e o booleano realmente
usado. Falha/resultado positivo da sombra não muda licença, política ou prazo. Para adulto de UUID
igual ao perfil, não consultar `rights.evidence(profileId=adultUUID)` fingindo namespace de perfil:
não existe comparação positiva adulta equivalente nesse contrato.

### Concorrência até a escrita, sem tocar escritor nesta unidade

O contexto guarda versões/ids/períodos dos fatos comerciais como observação, sem atribuir posse
pela presença de uma matrícula. Antes de ativar qualquer writer, Root deve conectar primitiva de
revalidação V1 **na mesma TX**, sob ordem de locks aprovada, orçamento original e antes de aceitar
uma reserva. Não basta RR de um GET anterior ou cache positivo. A primitiva relê a condição real
de acesso; uma fonte independente válida não pode ser anulada só porque outra matrícula acabou.
Nenhum resultado novo aumenta o prazo original. Revogação/vencimento final retiram a nova reserva.

A conta C é origem da licença, não dono do perfil/obra. Uma trava nela, se necessária, é mutex de
ordenação e nunca `assertActiveAccount(C)`: fonte Auth pode atestar C histórico sem login. A ordem
comercial versus A→perfil→quota deve ser revisada antes da integração, sem adquirir locks de C
depois de quota se outro writer puder fazer o caminho inverso. Este plano não introduz uma nova
ordem silenciosamente nem faz HTTP sob lock.

Commit/seal de uma intenção já aceita não recebe licença nova por um recibo readonly. O desenho
Root de R2 deve conferir intenção/nonce/hash/TTL/geração, terminalidade e identidade atual para
finalizar, mantendo a semântica V1 de reserva aceita. Alterar a política comercial de finalização
após vencimento requer decisão explícita; não será embutido neste produtor.

## 5. BFF e ciclo privado propostos

Helper aditivo `captureFreeToolAccessRead(raw,user,selection,started,clock)` reutiliza os padrões
de `learningDeliveryActor`, `captureCourseDownloadRead` e janela privada existente. Confere ator,
SID próprio, espécie da sessão/sujeito, JWT original, seleção exata, geração UTC6, checkedAt não
futuro, prazo mínimo e relógio monotônico/latch terminal. Só transporta o recibo entre servidores;
retira-o antes da resposta ao navegador. Não consulta parent/userId legado para inferir origem.

Uma nova chamada Auth é permitida em uma nova operação explícita; não renovação dentro da mesma
janela para fazer caber leitura/R2. O helper do BFF não decide licença. Chamadores futuros deverão
revalidar antes/depois de assinar ou buscar arquivo e até responder, sem compartilhar promessa/cache
entre sessão/alvo. Nenhuma alteração de handlers R2 ou assinatura real será feita neste bloco.

Sessão parental continua dependência da ponte própria Root: `LearningDeliveryActor` não aceita
ParentSID como RegularSID. Perfil legado sem Study permanece fluxo explícito de troca/login,
nunca fallback adulto ou Study fabricado. O produtor não inicia esse corte paralelamente.

## 6. Arquivos propostos para reserva

**Novos, somente após aprovação:**

- `packages/core/src/creations/free-tool-access.ts` e `packages/core/tests/free-tool-access.test.ts`.
- `packages/members/src/domain/creations/authorized-free-tool-context.ts`.
- `packages/members/src/domain/ports/free-tool-access-reader.port.ts`.
- `packages/members/src/application/creations/free-tool-access.service.ts`.
- `packages/members/src/infrastructure/persistence/drizzle/free-tool-access.reader.ts`.
- `packages/members/tests/unit/free-tool-access.service.test.ts`.
- `packages/members/tests/db/free-tool-access.test.ts`.
- `packages/auth/tests/proposta/p1-02-free-tool-access.test.ts` (harness real já existente).
- `packages/member-shell/src/server/free-tool-access-read.ts` e teste próprio correspondente.

**Parciais mínimos, após reservar com Root:**

- Core `package.json`: um subpath próprio; não formatar/substituir o arquivo compartilhado.
- `usage-time.repository.ts`: extração literal de leitura readonly reutilizável, sem mudar beat.
- `mastery-journey-facts.ts`: callback `beforeSql` opcional antes dos dois SELECTs, com defaults
  e regras preservados; aprovado por Root. A leitura adulta não materializa freezes.
- `LearningCreationContext`: somente adaptação privada que conserva a janela menor, se necessária;
  não reabrir algoritmos graph/units congelados em revisão.
- Harness `p102-stack.ts`: registrar fontes reais já existentes quando faltarem; não mudar bootstrap
  de portas nem políticas para acomodar um positivo.

**Sem edição nesta unidade:** composição/server/rotas, escritores Studio/Palette/copy, R2,
schema/migrations, Auth, Hub, financeiro, Pensa/IA/jobs e os nove arquivos de UI Root.

## 7. Provas dirigidas necessárias

- [ ] Core: seleção estrita não aceita `lesson-*`, payer, privileged ou sessão inventada; troca de
  tool/audience/operação e kind errado invalidam recibo. Adulto Kids de equipe permanece adulto.
- [ ] Serviço: licença positiva V1 vence sombra negativa; sombra positiva não abre V1 ausente;
  falha da sombra não muda a resposta; falha de Auth/SQL é indisponível, nunca ausência fictícia.
- [ ] C real: A/P/B/C distintos; grants somente em A/B não abrem P. C=null não vira A/B. C removido
  como login ainda permite matrícula real retida quando a fonte atual atesta essa origem.
- [ ] Equipe: role no JWT não basta; customer atual sem licença é recusado. OwnRegular atual admin
  conserva exceção; Kids/desktop/suporte/perfil/SID alheio/revogado não viram conta regular.
- [ ] V1: curso específico com ref exata e community elegível reproduzem guard; só master/curso
  aleatório/visitante/fullPlan não concedem ferramenta. Código/instituição com ferramenta real não
  fecham por `fullPlan=false`. Adult product ref não cobre criança, e vice-versa.
- [ ] Política: clube/aiChat off não proíbem salvar Pinta; diário atingido bloqueia reserva e não
  leitura/exportação; adulto de UUID igual não herda controles/tempo do perfil. GET não conta uso.
- [ ] SQL: repositório readonly não materializa perfil/âncora/obra; lock real no primeiro SELECT,
  timeout restante, clock NaN/regressivo e expiry durante consulta falham sem SQL/cause privado.
- [ ] Transação futura: concessão vence/revoga antes da reserva; nenhuma gravação aceita. Outra
  fonte independente ainda válida conserva acesso. Sem ampliar janela após reler.
- [ ] Actual Auth→Members: StudyB+origem C+geração A/P usando produtores reais, current role real,
  guarda/SID revogados negam; indisponibilidade TCP Auth nega; nenhum dublê conta como licença real.
- [ ] BFF: recibo de outro sujeito/SID/tool/operação, resposta tardia após sessão e clock regressivo
  recusados. Nenhum SID/recibo/identidade privada chega ao JSON público ou storage do navegador.

SQL somente com janela confirmada e GUID identificado, em série; sem global/local tsc/build/browser.
Root coordena snapshot remoto de tipos. Cada RED descreve o defeito real; falha de setup/fixture
não conta como RED de produto. Testes passam por provas de efeito/correlação, sem mocks que apenas
repetem o código.

## 8. Gate de revisão deste recorte

Após aprovação Root, implementar apenas produtor/contrato/helper preparados e provas acima que
não dependem do writer ainda fora da reserva. Entregar manifesto com os gates restantes nomeados.
Nenhuma DI será ativada, nenhum escritor legado retirado e nenhum arquivo histórico reassociado
por este bloco. O próximo passo de Root é compor licença+política+intenção+geração+R2+recuperação
no corte integral U2. Não declarar P102/046002 concluídos por esta fonte isolada.

## 9. Entrega preparada e evidência dirigida, 2026-12-03

Core, serviço/port/contexto nominal, leitor SQL e helper BFF foram implementados sem DI, rota
produtiva, DDL, escritor ou alteração no bootstrap de testes. O subpath Core é aditivo. O arquivo
de fixture `members/tests/fakes/free-tool-actor-fixture.ts` usa o capturador Core real com frames
de protocolo sintéticos explicitamente identificados; não é prova de emissão Auth ou de licença.

Evidências locais, todas em bancos GUID descartáveis quando há SQL:

- Core + serviço + BFF: 12 testes, 44 asserções. Seleção/operação exatas, contexto nominal,
  recuperação sem reader comercial, papel/namespace, prazo comprado e latch de relógio.
- Leitor Members: primeiro arquivo com 6 casos verdes e uma fixture adulta incorreta. A política
  de Jornada com requisitos vazios não concede capacidade; a fixture foi corrigida para provar
  negação e depois inserir concessão congelada V1 explícita. Focal final 1/3 verde. São sete
  corpos distintos qualificados, não uma alegação de uma execução única 7/0. Logs preservados:
  `D:/sistema-zero-review-fase1-20261129-evidencias/free-tool-access-sql-first.log` e
  `free-tool-access-sql-adult-final.log` no mesmo diretório. Nenhum RED de produto é atribuído
  à falha da fixture.
- Auth HTTP real + leitor Members real, sem dublê de autoridade: 2 testes/13 asserções em
  `auth/tests/proposta/p1-02-free-tool-access.test.ts`. P/A/B/C distintos, matrícula em C,
  remoção física A/C somente como fixture, origem null sem fallback, exportação própria,
  SID revogado, papel admin atual como adulto na Kids, troca de papel e Auth parado.
  Log `D:/sistema-zero-review-fase1-20261129-evidencias/p102-free-tool-auth-real-first.log`.

Limites deliberados para integração Root:

- Revalidação comercial/política na mesma TX da reserva ainda não implementada/qualificada.
  Snapshot readonly e recibo não substituem essa primitiva. Não há nova ordem de locks de C.
- `creationContext(operation)` conserva a janela e exige operação exata. O escritor integrado
  também deve conferir ferramenta/recurso exatos antes de consumir esse contexto; uma leitura
  de Pinta não autoriza Estúdio, Pensa/IA ou ferramenta de aula.
- Sem Writer/R2/seal/claim/copy, assinatura de endereço, protocolo de intenção aceita, recuperação
  histórica ou corte DI. Own-library qualifica identidade/geração, não posse de uma obra concreta.
- Studio Pro/Bridge/blocos/linguagem e licença de IA permanecem decisões próprias; `canReserve`
  desta fonte não simula essas capacidades. ParentSID exige ponte própria Root já prevista.
- O erro `FREE_TOOL_ACCESS_UNAVAILABLE` é próprio e sanitizado; seu mapeamento HTTP será parte
  da futura composição. O helper BFF ainda não é chamado por handler produtivo.
- Sem build, tsc local, suíte global, browser ou alegação de aceite operacional. Snapshot remoto7
  continha somente os cinco TS iniciais importáveis; o restante requer snapshot coordenado Root.
