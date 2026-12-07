# P1-11: player de atividades e execução contextual da Jornada

Entregue para conferência da coordenação, **sem aceite**. Frente Claude Code, worktree
`D:/sz-p111-20261203`, base staging `d7b33ee02`. Repasse:
`repasse-p1-11-player-atividades.md` (worktree da coordenação).

## O que a família vê

- **Criança (Kids, dentro de Cursos):**
  - `/bibliotecas`: bibliotecas que a licença cobre, "Continuar de onde parou" e convites de dupla;
  - `/bibliotecas/<biblioteca>`: atividades publicadas;
  - `/bibliotecas/atividade/<id>`: ficha, com tempo, aparelho, objetivos e escolha da variante;
  - `/bibliotecas/tentativa/<id>`: o player;
  - o Início ganha "Continuar atividade" quando há tentativa aberta.
- **Player:** etapas construir (Estúdio real), conferir, jogar e fechar, com "Em pausa" sobre
  qualquer uma; salvando, salvo, falhou e conflito; a lista do que ainda falta; e "Concluir" só
  sem faltas. Também há "Recomeçar do zero". Não aparece XP, posto, moeda nem ranking.
- **Responsável:** em `/pais/duplas`, escolhe dois filhos, vê só as atividades que a família
  tem para os dois, cria a dupla, acompanha quem já entrou e pode tirar uma criança da dupla.

## Regras (decisões da direção de 03/12/2026)

1. **Variante doméstica:** a criança declara os critérios que não são automáticos ("joguei",
   "contei o que mudou") e pode marcar "tive ajuda", que vira `completionMode = with_support`
   sem reduzir mérito. O fechamento "aguardando validação" só existe para regra com
   profissional (oficina e escola).
2. **Navegação:** bibliotecas dentro de Cursos, sem seção nova no menu.
3. **Dupla de irmãos completa:**
   - o responsável cria com a autorização atual do Auth (`organize_activities`) para os dois
     perfis e com a cobertura da licença para os dois (P1-03);
   - cada criança entra pela própria sessão de estudo, com a própria licença e tentativa;
   - o projeto é um só, e cada revisão salva registra quem estava na vez;
   - cada criança só conclui com contribuição própria.

## Como funciona por dentro

- **Contrato no Core** (`@sistemazero/core/activity-attempts`):
  - tentativa, comandos estritos, política de conclusão derivada da variante publicada da P1-10
    e decisão pura de conclusão;
  - o navegador nunca envia resultado, autoria nem recompensa.
- **Política:**
  - etapa `project` vira construir, e os `native_check` dela viram conferência;
  - `playtest` vira jogar;
  - `reflection` vira fechar;
  - observação editorial: na variante doméstica, a criança declara; na profissional, só quem
    tem o papel confirma.
  - Conferir e jogar só valem na **revisão salva mais recente**. Check aprovado não substitui
    jogar obrigatório.
- **Members:**
  - Tabelas novas, sem alterar nenhuma existente: `activity_attempts`, `attempt_project_revisions`,
    `participation_evidence` (só acréscimos), `activity_attempt_operations` (replay),
    `shared_learning_sessions` e `shared_learning_participants`, e `journey_executions`.
  - Cada comando confere a sessão de estudo e a licença atual (P1-03). Depois do fim da
    licença, vale a continuidade 30/90 do trabalho iniciado; o recibo nasce no início.
  - Começar só na revisão vigente, não retirada, e na variante `home`.
  - Retirada por segurança bloqueia a tentativa aberta (410). Os outros motivos mantêm a
    versão aberta e só impedem novos inícios.
  - Replay por `operationId`: o mesmo pedido devolve a mesma resposta; outro pedido com a mesma
    chave dá 409. A troca de estado confere a versão esperada.
  - Recomeçar e trocar variante criam a sucessora e preservam a anterior.
- **Projeto e materiais (sem R2 no Members):**
  - o Members autoriza e deriva a chave (`activity-attempts/<dono>/<etapa>/<sha>.json`);
  - o BFF do Kids grava ou lê no bucket privado e confere o SHA-256;
  - os materiais da criança são lidos em `activity-materials/<sha>` só se forem da audiência
    `learner` e citados pela variante. Solução e guias nunca saem.
- **Salvar o mesmo conteúdo da última revisão não cria revisão** e não conta como contribuição.
  Na dupla, regravar o projeto da irmã não vale como parte própria.
- **Conferência:**
  - o projeto vai como objeto, e `JSON.stringify(project)` precisa ter o hash da revisão salva
    mais recente;
  - a rota tem o teto do Estúdio no Members (2 MiB), e o projeto tem teto de 2.000.000 bytes;
  - o avaliador é o `evaluateObjectives` das seções, que já é usado fora da aula;
  - queda do executor vira `technical_unavailable`, nunca aprovado, e pode ser repetida com
    outra operação.
- **Jornada (F1):**
  - `POST /members/journey-executions` com `self_directed` devolve a execução canônica, uma por
    perfil e curso, com o manifesto das aulas fixado no primeiro pedido;
  - o acesso é o mesmo das aulas;
  - o progresso, a conclusão e o XP continuam nas tabelas e no ledger atuais, com a
    deduplicação global de `xp_events`;
  - atribuição institucional responde 503.
- **Biblioteca só premia a conclusão:** desde as trilhas por faixa (G2, 07/12/2026), a tentativa
  concluída rende `activity_complete` (10 XP e 5 moedas, uma vez por atividade) na mesma transação.

## Rotas

**Criança** (Gateway `activity-player-routes.ts`, JWT ativo):
- `GET /members/activity-libraries[/:id/activities]` e
  `GET /members/activities/:id/revisions/:revisionId`;
- `GET|POST /members/activity-attempts`, `GET /members/activity-attempts/:id`;
- `POST /members/activity-attempts/:id/{pause|resume|restarts|variant-successors|verifications|participation-records|complete}`;
- `GET /members/activity-attempts/:id/projects/:stepId`, mais `/key/:sha256` e `POST` (confirmação);
- `GET /members/activity-attempts/:id/materials/:materialId`;
- `POST|GET /members/journey-executions`;
- `GET /members/shared-learning-sessions/mine` e `POST /members/shared-learning-sessions/:id/join`.

**Responsável** (escritas auditadas na borda):
- `GET /members/parents/shared-learning-options?profileIds=a,b`;
- `POST /members/parents/shared-learning-sessions`;
- `POST /members/parents/shared-learning-sessions/:id/participants/:profileId/withdraw`;
- `GET /members/parents/children/:profileId/shared-learning-sessions`.

**BFF Kids:** `/api/bibliotecas/**` (criança) e `/api/parents/duplas/**` mais
`/api/parents/children/[id]/duplas` (responsável).

## Erros que a tela distingue

| Situação | Código |
|---|---|
| Sem licença, licença vencida ou bloqueada | `ACTIVITY_ACCESS_DENIED` (403, mensagem própria) |
| Auth ou licença fora do ar | 503 |
| Versão retirada por segurança | `ACTIVITY_REVISION_WITHDRAWN` (410) |
| Versão que não é mais a vigente | `ACTIVITY_REVISION_NOT_CURRENT` (409) |
| Outra tela mexeu na tentativa | `ATTEMPT_VERSION_CONFLICT` (409) |
| Tentativa encerrada | `ATTEMPT_CLOSED` (409) |
| Mesma chave com outro pedido | `ATTEMPT_OPERATION_CONFLICT` (409) |
| Duas abas salvaram sobre a mesma revisão | `ATTEMPT_PROJECT_CONFLICT` (409) |
| Projeto que não é a revisão salva | `ATTEMPT_PROJECT_MISMATCH` (422) |
| Ainda falta parte | `ATTEMPT_INCOMPLETE` (422) |
| Origem de oficina ou escola | `ACTIVITY_ORIGIN_UNAVAILABLE` (503) |

## Operação e recuperação

- **Queda no meio de um salvamento:** o objeto é endereçado pelo conteúdo, então repetir não
  troca bytes. Sem a confirmação no Members, a revisão não existe, e a tela pede "salvar de
  novo". Objeto órfão é inofensivo.
- **Conferência indisponível:** a criança repete; o resultado fica registrado como indisponível,
  e o projeto continua salvo.
- **Retirada por segurança:** a P1-10 grava a retirada. A tentativa aberta para na próxima leitura
  (`blocked_by_policy`, `closed_reason = revision_withdrawn`). Projeto e evidências ficam.
- **Responsável nominal:** a operação das bibliotecas fica para a direção definir. Prazos só os
  da proposta comercial.
- **Logs:** só ids e estados, nunca o texto da criança nem o projeto.

## Provas (locais, um arquivo por vez, Postgres descartável)

- **Core** `tests/activity-attempts-contracts.test.ts`: 14.
- **Members** `tests/db/activity-attempts.test.ts`: 12. Cobre:
  - jogar pendente impede concluir; concluída sem XP; recibo de continuidade;
  - conferência só da revisão salva, o navegador não aprova e o executor fora não aprova;
  - recomeçar preserva a anterior;
  - duas abas recebem conflito e outra criança recebe 404;
  - replay e mesma chave em outro pedido;
  - sem licença, Auth fora, variante profissional e retirada por segurança;
  - fechamento profissional sem quem confirme;
  - dupla com licença, família e autoria por criança;
  - Jornada idempotente.
- **Members** `tests/proposta/p1-11.test.ts` (`assertP111`): 1.
- **Gateway:** 2. **Kids** `tests/activity-player.test.tsx` (player e BFFs): 9.
- **Sabotagem:** 23 casos (contrato, serviço, repositório, dupla, Gateway e BFF), todos acusados.
- **Navegador:** `tests/activity-player-browser.mjs`, no GitHub, em cinco larguras.

**Revisão independente:** 12 achados (2 altos, 3 médios, 7 baixos). Corrigidos com teste:
- ficha que não abria (schema do BFF);
- leituras que escondiam revisões e evidências novas em sessões longas;
- recomeçar duas vezes ou em corrida sem erro 500 e sem linhagem duplicada;
- projeto de versão retirada por segurança;
- autoria fraca na dupla;
- licença atual ao recomeçar;
- dupla depois de nova publicação;
- licença conferida ao reentrar na dupla;
- quem saiu da dupla não lê mais o projeto;
- tamanho do corpo da conferência (no Members real o teto padrão era 64 KB);
- repetição do mesmo salvamento com a mesma operação.

Fica registrado, sem mudança: concluir em pausa é permitido, porque a proposta deixa "Em pausa"
conviver com qualquer etapa.

**Fontes reais e dublês:**
- Reais: autoria e publicação da P1-10, decisão e continuidade da P1-03, PostgreSQL com as
  migrations oficiais e o avaliador real de estrutura do Estúdio.
- Dublês rotulados: o Auth (sessão de estudo, identidade de acesso e guarda, validados pelos
  schemas do Core), a regra do `ruleRef` e a queda do executor.
- Na prova de navegador, o editor do Estúdio também é dublê.
- **Nada disso é aceite de integração.**

## Dependências abertas

- **F1 (resolvida em 03/12/2026):** a migration oficial do Members é a `0234_activity_player`,
  gerada por `db:generate` (sete tabelas, FKs e índices). A variável `P111_LOCAL_DDL` saiu.
  - Os defeitos da revisão continuam abertos; as colunas de proveniência entram por migration
    nova.
- **F2 (coordenação):** o uso do bucket privado pelo BFF (prefixo `activity-attempts/` e leitura
  de `activity-materials/`), ou a troca pelo adaptador da fachada canônica de criações.
- **F3 (P1-10):** a convenção executável do `ruleRef`.
  - Hoje `UNRESOLVED_ACTIVITY_RULES` responde "indisponível", então critérios `native_check`
    não aprovam.
  - Atividades da F1 devem usar observação, que a criança declara, até a convenção sair.
- **F4:** a dupla usa `guardian-authorization` `organize_activities` e a cobertura da P1-03,
  sem D1.
- **F5:** janela de publicação.
- **Outras:**
  - Pinta, Molda e Pensa ainda não abrem no player (a tela avisa e o progresso fica guardado);
  - o Members não tem revisão de publicação de curso, então na F1 vale o id do manifesto;
  - oficina oficial fica com a P1-15 e atribuição institucional com a F2;
  - ajuda com `attemptId` na origem fica com a P1-14 e a coordenação;
  - exportação de projeto ainda não tem rota própria;
  - a tela de dupla não verifica o tablet físico (V05 pendente).
