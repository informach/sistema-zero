# Classificação qualificada dos fatos de aula antigos (P1-02, A1+A2 etapa 1)

Status em 02/12/2026: entrega f4216447a revisada pela coordenação; correções053 preparadas.
**Nada foi executado na staging.** A P1-02 continua aberta. Esta etapa não muda nenhuma rota de
aluno: o caminho nativo por sujeito continua sem consumidor público.

## Por que existe

O caminho nativo de aprendizagem (`learning-lesson-subject.ts`) responde 409
`LEARNING_SUBJECT_CLASSIFICATION_REQUIRED` para toda aula com fato antigo e sem binding em
`learning_lesson_subjects`. Ele confere 11 fontes. Converter os consumidores (etapa 2) antes de
classificar esses fatos travaria, na staging, toda criança com progresso.

Decisões da usuária:
- classificar primeiro;
- operar por uma página do Admin;
- preencher `account_id` NULL na mesma decisão;
- crianças só com um gate explícito.

## Modelo (migration Members `0204_naive_sphinx`, gerada por `db:generate`)

A unidade de decisão é o **sujeito físico**, o `user_id` das 11 fontes. Uma decisão cobre um
conjunto revisado de aulas desse sujeito. O fluxo é coorte → conferência → decisão imutável →
head global, o mesmo padrão revisado das conversas (`0191`/`0192`).

| Tabela | Conteúdo |
|---|---|
| `learning_history_plans` | Coorte de 1..200 sujeitos sem binding, por UUID depois de `after`. Guarda o comando, o `request_hash`, o `source_hash` do plano e a prova do operador: conta, sessão e versão. O `id` é o nonce, e o replay só vale para o mesmo comando e ator. |
| `learning_history_items` | `(plan_id, subject_id)` com o resumo por aula: contagem por fonte, provenance NULL e contas de proveniência. Também guarda o `source_hash` por aula, calculado no PostgreSQL (UTC, µs) sobre `to_jsonb` da linha, de modo que os payloads não saem do SQL. |
| `learning_history_decisions` | Imutável. Guarda `state` (`classified` ou `needs_review`), `assignments` e o creator. Também guarda `identity_records` e `identity_hash` (Auth) e os efeitos por aula: hash antes e depois e contagem preenchida por fonte. Completam a linha `learner_gate`, `reason`, `replaces_id` e a prova e janela do operador. |
| `learning_history_heads` | Uma decisão vigente por sujeito. O CAS é feito por `replaces`. |

A leitura do plano e da decisão confere de novo a integridade (hashes, contagens e limites). Uma
divergência vira conflito, nunca uma visão reparada.

## Proposta (só leitura)

A conferência (`GET …/plans/:id/preview`) consulta os fatos do Auth por
`/auth/internal/learning-history-identities`: até 200 IDs, ator admin real e janela de 2 s. A
consulta passa por `createHistoryIdentitySourceHttpGateway` e `captureHistoryIdentitySource`.

| Fatos do Auth | Caso | Proposta |
|---|---|---|
| Só perfil ativo, criação e criador coerentes, sem `canonical_learner_profiles` ou `kids_journey_earned` divergentes | `learner_only` | `learner_profile`, com creator igual a `recordCreatorAccountId` |
| Só conta ativa, sem `removalMarked` e sem cerca adulta | `adult_only` | `adult_account`, com creator igual ao sujeito |
| Conta e perfil com o mesmo UUID (perfil-padrão legado) | `same_uuid` | `needs_review`. O curso atual aparece só como sugestão por aula. |
| Arquivado, ausente, removal marcado, cerca adulta, criador divergente ou conflito canônico | `inactive`, `missing`, `removal_marked`, `adult_fenced`, `creator_divergent` ou `learner_conflict` | `needs_review` |

Bloqueios por aula (a aula fica fora da proposta e é contada):
- `already_bound`: a aula já tem binding;
- `facts_changed`: o hash vivo é diferente do capturado;
- `course_mismatch`: o kind não cabe no curso atual. Uma aula adulta não vai para a criança, e
  vice-versa. Um curso apagado aceita os dois kinds;
- `divergent_provenance`: há `account_id` não NULL diferente do creator.

A conferência também informa quantas linhas NULL seriam preenchidas e `familiesGated`: o número de
famílias que passam a ter criança canônica e ficam com a exclusão antiga bloqueada.

## Aplicação

O comando é por sujeito, até 50 por pedido, cada um com um nonce próprio. **Cada item tem a própria
inspeção Auth**, feita antes das travas, e a transação dele cabe nessa janela de 2 s: um lote lento
não vence no meio. Cada item leva:
- `expectedPlanHash`, `expectedSourceHash` e `expectedIdentityHash`;
- `replaces` e `reason` (20..2000);
- `decision`;
- `confirmLearnerHistory`, obrigatório quando há aula `learner_profile`. Sem ele a resposta é 409
  `HISTORY_LEARNER_GATE_REQUIRED`. O campo enviado sem aula de criança também é recusado.

A transação, em ordem:
1. Faz a cerca das contas possíveis (ator, conta e criador) e trava o nonce.
2. Relê o plano com a integridade conferida e compara os hashes esperados. Num replay, exige campos
   idênticos e o mesmo ator. O replay não restaura um head substituído.
3. Para criança, chama `lockCanonicalLearnerProfile`, que materializa o perfil canônico com a
   origem histórica. Para adulto, toma `creation-quota` e confere a cerca adulta.
4. Toma o advisory do sujeito, faz `FOR UPDATE` no item e o CAS do head por `replaces`.
5. Toma `courses SHARE`, na mesma ordem dos writers nativos. Confere de novo, por aula, o hash vivo,
   o curso e a proveniência.
6. Antes do INSERT de binding, um statement calcula o hash real e o hash esperado
   após a única transformação permitida: preencher `account_id IS NULL` em
   `lesson_evidence` e `studio_submissions`. O real precisa bater com a captura.
   Depois do efeito, exige o hash esperado original, inclusive quando nada foi
   preenchido. Mudança de posição/payload com a mesma contagem não vira baseline.
7. Grava a decisão com `result_hash`. Uma segunda leitura, num statement posterior,
   confere o hash esperado de novo e faz o upsert do head. Leitura/replay
   reconstrói o comando e confere `request_hash`, selo versionado do resultado
   completo e correspondência única assignments↔effects, com `beforeHash` ligado à captura.

Janela vencida, CAS falho, fonte alterada ou divergência desfazem tudo: bindings, preenchimentos,
perfil canônico e decisão. Nenhum HTTP roda sob trava. Nada é apagado, e nenhum dado de aluno é
copiado.

Um lote continua depois de uma recusa de item: `refused` com o código de domínio, ou `FORBIDDEN`
quando a cerca de uma conta recusa. Ele para, com os itens restantes em `not_attempted`, quando a
autoridade fica indisponível ou quando um erro inesperado acontece. No erro inesperado o item sai
como `HISTORY_ITEM_FAILED` e há um log `learning_history.classify_item_failed`. Os resultados dos
itens já gravados sempre voltam.

## Exposição

- **Members:** `learning-history-admin.routes.ts`, com prefixo `/members/admin/learning-history`:
  - rotas: `GET /coverage`, `POST /plans`, `GET /plans/:planId`, `GET /plans/:planId/preview` e
    `POST /decisions` (corpo até 1 MiB);
  - guarda: token interno e `requireAdmin`. Exige `TEAM_ADMIN_ROLES`, usuário UUID e sessão regular
    de equipe. Recusa impersonação, contexto Kids, perfil, desktop e `x-auth-account-id`. Todas as
    respostas saem com `private, no-store`;
  - DI em `learning-history.composition.ts`. Sem `AUTH_BASE_URL` ou `AUTH_INTERNAL_TOKEN`, as rotas
    não montam. A autoridade staff `manage` e a fonte de identidades vêm dos produtores Auth já
    implantados: `f1e2417e6`, CI `46866229637`, deploy-staging verde.
- **Gateway:** `learning-history-routes.ts`, com os IDs `members-admin-learning-history-*`. Usa JWT,
  `TEAM_ADMIN_ROLES`, conta ativa e limite por principal. As escritas têm `audit` e
  `maxBodyBytes`: plans 4 KB, decisions 1 MiB, com timeout de 120 s nas decisões. A
  `kids-access-policy` nega o caminho para responsável e aluno.
- **Admin:** a página `/admin/historico-aprendizagem` (admin e superadmin; item "Histórico de
  aprendizagem" no menu) e o BFF `src/server/learning-history.ts`, mais as rotas
  `/api/learning-history/*` (a cobertura em `/api/learning-history/cobertura`). A página tem:
  - a cobertura;
  - a captura, ou a abertura de uma captura pelo código;
  - a tabela da proposta. Já vêm marcados só os sujeitos `classified` e ainda sem decisão;
  - o motivo da decisão;
  - um **passo próprio para as crianças**, com o número de crianças e de famílias bloqueadas e uma
    caixa de confirmação;
  - o envio em lotes de até 50 itens e 1.000.000 bytes, um lote por vez;
  - o resultado por sujeito.

## Limites conhecidos (para a revisão)

- **Cobertura:** a contagem é uma varredura completa das 11 fontes, dentro da janela de 2 s da
  autoridade. Em escala, ela pode responder 503 (`STAFF_AUTHORITY_UNAVAILABLE`). Nesse caso a
  capture por coortes continua funcionando; o gate da etapa 2 precisa de uma contagem que caiba na
  janela, ou de uma leitura operacional fora da rota.
- **Writers antigos:** eles não tomam as travas do sujeito. A releitura do hash depois do efeito
  desfaz a decisão quando um writer antigo grava no meio. Mesmo assim, um fato gravado **depois**
  do commit, numa aula já vinculada, não muda de dono, e a etapa 2 precisa retirar esses writers.
- **Mesmo UUID e casos de revisão:** quando o operador marca um sujeito `needs_review`, a página
  registra uma decisão `needs_review`: motivo e head, sem binding nem preenchimento. Ela não monta
  assignments por aula para o perfil-padrão com o mesmo UUID: escolher o kind por grupo de aulas
  exige outra tela, ou um comando revisado direto na rota. Esse é o conjunto "revisões
  justificadas" do roteiro abaixo.
- A troca de kind de um binding existente é recusada (`already_bound`): um fato vinculado não muda
  de dono.
- **Teto por decisão:** a proposta leva no máximo 1000 aulas por pessoa
  (`LESSON_HISTORY_DECISION_LESSONS_MAX`). O restante continua sem binding e volta numa captura
  seguinte, onde uma nova decisão (`replaces`) o acrescenta ao mesmo espaço.
- **Conferência de 200 pessoas:** a cerca adulta é lida num statement só para toda a coorte. O resumo
  das 11 fontes e os hashes continuam dentro da janela de 2 s, então uma coorte grande pode responder
  503. A página captura 50 por padrão; se a staging mostrar 503 nessa faixa, o próximo passo é
  reduzir a coorte ou medir os índices, sem alargar a janela.
- Uma criança com perfil canônico já excluído vai para revisão (`learner_conflict`): a aplicação
  recusaria a materialização.

## Roteiro de staging (a coordenação executa)

Pré-requisitos:
- o SHA desta entrega implantado no Members, Gateway e Admin da staging, conferido no job de
  deploy, nunca presumido pelo Git;
- a `0204` e a `0205` aplicadas pelo preDeploy (conferir hash/carimbo em
  `drizzle.members_migrations`, as quatro tabelas e `result_hash`);
- o Auth em `f1e2417e6` ou posterior.

1. Entrar no Admin da staging com uma conta admin real, numa sessão regular sem suporte, e abrir
   **Histórico de aprendizagem**. Anotar a cobertura inicial: sujeitos e aulas por fonte.
2. Capturar a primeira coorte (por exemplo 50 pessoas, sem "Começar depois de"), com o motivo.
   Guardar o código da captura.
3. Conferir a proposta. Sujeitos `needs_review` e aulas bloqueadas ficam fora; anotar os casos.
4. **Adultos primeiro:** desmarcar as crianças, escrever o motivo e registrar. Conferir os
   resultados e confirmar que a cobertura caiu.
5. **Crianças:** reabrir a captura pelo código e marcar só as crianças. No passo próprio, conferir
   as crianças e famílias bloqueadas, confirmar e registrar.
6. Repetir com "Começar depois de" (a página preenche com o `upperBound`) até a captura vir vazia.
   Se uma pessoa tiver mais1000aulas, reabrir a mesma captura e decidir os restos
   com o novo `replaces` antes de avançar: o cursor depois da pessoa não a inclui
   novamente. A cobertura global final detecta qualquer restante.
7. Critério para a etapa 2: a cobertura chega a zero, ou restam só sujeitos `needs_review` e aulas
   bloqueadas, cada um com a justificativa registrada para regularização. Se a cobertura responder
   503 por escala, registrar e decidir com a direção a leitura operacional equivalente.
8. Controle ponta a ponta: para um sujeito classificado, o caminho nativo (quando composto na etapa
   2) deixa de responder 409. Hoje isso é provado no SQL local.

Parar e acionar esta frente quando houver: 409 `HISTORY_CLASSIFICATION_CONFLICT` repetido no mesmo
sujeito sem nenhuma escrita concorrente, `LEARNING_HISTORY_SOURCE_UNAVAILABLE` persistente ou
diferença entre a cobertura e as decisões.

## Provas locais

- **SQL** (`tests/db/learning-history-classification.test.ts`, PostgreSQL 16 com
  `ACCESS_RIGHTS_TEST_REQUIRED=1`): **10/91**. Cobrem:
  - limites e replay da coorte;
  - os casos da proposta: mesmo UUID, arquivado, removal, criador divergente, `kids_journey`
    incoerente e aula adulta para criança;
  - o binding das 11 fontes, o preenchimento NULL com contagem e hash, e o divergente recusado;
  - o gate das crianças, o CAS do head e a fonte alterada entre a conferência e a aplicação;
  - a janela vencida com rollback integral e a troca de kind recusada;
  - o controle ponta a ponta: o leitor nativo deixa de responder 409, e a purga antiga continua
    recusando a criança canônica;
  - a criança canônica excluída e a cerca adulta lida por pessoa num statement só.
- **Members HTTP, serviço e proposta:** rotas 5, serviço 7, proposta 2 e journal 3.
- **Gateway:** unidade **375/3819**, incluindo a configuração nova (2/48).
- **Admin:** modelo, BFF, componente (processo isolado, 2/14) e menu, num total de **26/158**.
- Typecheck de Core, Members, Gateway e Admin sem erros; Biome limpo nos pacotes tocados.

Estado atual: runs remotos e operação na staging qualificados em ceba6c387,
conforme o registro abaixo. Pendente a etapa 2 (corte conjunto dos consumidores
e retirada dos writers antigos), liberada à frente externa. P1-02 não concluída.

## Operação da coordenação — 02/12/2026

CI 46924502736 e deploy 143645940837 aprovados; 18 jobs verdes. Tipos 46924502504,
SQL 46924502481 e interfaces 46924503031 aprovados. Members/Gateway/Auth/Admin
confirmados SUCCESS no SHA ceba6c387.0204/0205 conferidas por hash/carimbo no
journal real, com tabelas, NOTNULL e CHECK do selo. Sem selo retroativo.

Sessão regular do Admin, sem impersonação. Captura 3391e843-fc5f-4d5d-9327-e40790e85b3a:
19 pessoas/91 vínculos. Registrados primeiro9 adultos/16 vínculos, depois7 crianças/
55 vínculos com a confirmação explícita e aviso de até 5 famílias. A captura
1a35a0a6-afe9-46bf-99ae-f121c5c11fa8 depois do limite superior veio vazia.
Nova captura desde o início, fa0942b4-ecc5-4b10-a157-e698f6a112ce, isolou os
três inativos/20 vínculos. Todos receberam needs_review com motivo persistido:
aguardar regularização no Auth, sem inferir espaço pelo curso nem criar acesso.

Cobertura final:3 sujeitos/20 vínculos; heads: 16 classified / 3 needs_review. Todos os
remanescentes correspondem exatamente aos três inativos revisados (1, 5 e 14 aulas).
PostgreSQL readonly confirmou19 decisões/heads,71 vínculos únicos/esperados/
encontrados,7 canônicas coerentes,8 origens de evidências preenchidas e zero em
entregas, zero selos inválidos/motivos curtos. Nenhuma recusa na operação.

Coorte real 19: prévia370 ms, cobertura inicial331 ms;27 pedidos administrativos
observados, todos com status 200. Isso não mede 200 pessoas nem grandes históricos. Tablet768
inspecionado visualmente; métricas768/390 sem transbordamento horizontal da página.
Evidência agregada, sem dados pessoais: evidencias/2026-12-02-classificacao-aprendizagem.json.

Critério satisfeito por revisões justificadas; etapa 2 liberada no repasse
repasse-p1-02-a1-a2-etapa-2.md. Repetir a conferência antes do corte: os writers
antigos ainda podem produzir fatos tardios. Não é liberação de P1-10, remoção V2,
licenças, venda ou produção, nem conclusão da P1-02.

## Revisão da coordenação —053

Dois achados reproduzidos e corrigidos pela coordenação: integridade incompleta
do recibo (quatro adulterações SQL) e escritor real de vídeo durante o INSERT
do binding. RED10/5→GREEN16/111, incluindo origem já preenchida/fills0 e rollback
do perfil canônico. Regressão conjunta com armazenamento nativo290/1331, serviço/
rotas/proposta14/114 e Admin7/45 verdes. Revisão independente do delta sem achados.
Mensagem do Admin sobre resposta perdida também corrigida: teste de51adultos,
dois lotes, com o segundo gravado sem resposta; não afirma ausência de envio.

0205_soft_jocasta foi gerada pelo db:generate: somente result_hash NOTNULL e CHECK,
sem default/backfill. Preflight readonly da staging (Members9376) confirmou
tabelas0204 ausentes e zero decisões. Se outro ambiente já tiver decisões sem
selo qualificado, parar antes da0205: não gerar hashes retroativos sobre fatos
não comprovados.0204 e prefixo do journal permanecem intactos.

CI f421:16jobs+ci verdes, incluindo A8 f39503698/620eca45c (ancestrais conferidos).
Deploy falhou502 na consulta do baseline antes de Railway; o cliente já tinha
retentativa limitada. Novo código precisa seus gates; não publicar f421 com
achados conhecidos nem contornar o baseline por deploy direto. A operação
registrada acima qualificou a cobertura e liberou a etapa 2 à frente externa.
P1-02 permanece aberta; P1-10 aguarda sua conclusão integral.

## Revisão independente de `3075ad251` (02/12/2026)

Dez achados, sete importantes e três menores, todos tratados no commit seguinte:

| # | Achado | RED | GREEN |
|---|---|---|---|
| 1 | Rota BFF `/api/learning-history/coverage` fora do commit: o `.gitignore` da raiz ignora `coverage` | `git check-ignore` apontava `.gitignore:18` e `git ls-tree 3075ad251` não listava o arquivo | Segmento renomeado para `cobertura`; o arquivo deixa de ser ignorado; BFF e componente 3/25 |
| 2 | Uma inspeção Auth servia ao lote inteiro: depois de cerca de 2 s, os itens restantes falhavam | Serviço: item de 1,5 s, o segundo vencia | Inspeção por item; serviço 7/31 |
| 3 | Conferência com uma consulta de cerca adulta por pessoa dentro da janela de 2 s | Estrutural (o tempo em escala não foi reproduzido localmente) | Uma consulta para a coorte toda, com a semântica conferida por pessoa no SQL (fechada e aberta) |
| 4 | Lote recusado: o aviso e o motivo sumiam ao reabrir a captura | Componente: o alerta ausente depois de 503 | O aviso e o motivo ficam, e a captura reabre com os heads novos; 3/16 |
| 5 | Erro inesperado no meio do lote descartava os resultados já gravados (500) | Serviço: `ForbiddenError` e 23505 derrubavam a resposta | `FORBIDDEN` por item; inesperado vira `HISTORY_ITEM_FAILED`, com o resto `not_attempted` e log |
| 6 | Pessoa com mais de 1000 aulas gerava um comando que o schema recusa (400 no lote) | Proposta: 1001 aulas | Teto de 1000 por decisão, o restante numa captura seguinte; 2/6 |
| 7 | Criança canônica excluída era proposta, e a aplicação sempre recusava | SQL: `learner_only` em vez de `learner_conflict` | `deletedAt` vira `learner_conflict`; SQL 10/91 |
| 8 | Comentário do Gateway sobre a janela por transação | — | Corrigido junto com o #2 |
| 9 | Travessão no texto visível do Admin | — | "Nenhuma" |
| 10 | IDs no texto visível do Admin | — | Exceção justificada no `CLAUDE.md` do Admin: a página não busca nomes, e o código reabre a captura |

## Reconciliação tardia antes do repasse

Às 18:23 UTC, a nova conferência encontrou uma navegação criada depois da
classificação inicial: quatro sujeitos/21 vínculos pendentes. A captura
`79f4ee4b-975f-4134-b13c-553836720948` mostrou somente uma aula nova de criança
ativa e já canônica, além dos três inativos conhecidos. A aula foi vinculada
com nova confirmação explícita e CAS do recibo anterior, sem outro perfil ou
preenchimento de origem.

Conferência final às 18:26 UTC: 72 bindings únicos (16 adultos/56 infantis),
20 decisões, 19 heads, sete canônicas distintas, oito origens de evidências
preenchidas e zero selos inválidos. Permanecem somente os três inativos com
20 vínculos e justificativas persistidas. A etapa 2 continua liberada, conforme
a prioridade confirmada pela usuária. A existência desse fato tardio reforça
a obrigação de reconciliar novamente no corte dos writers antigos.
