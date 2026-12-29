# Lote 18: contrato dos conjuntos de aulas e do motor de tarefa e plano

Este contrato vale para o core, o `members`, o serviço `institutions`, a borda e o Admin. Tudo passa pelo gateway. As datas seguem a ISO-8601 e os erros vêm no envelope `{ error: { code, message } }`.

As linhas citadas são da árvore de 29/11/2026, com o Lote 17 no push (`f57a6a577` na `origin/staging`). Confira cada linha no arquivo antes de editar.

Quem implementa são agentes em duas rodadas (seção 14). Nenhum deles faz commit. A sessão principal revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md` (seção 16 deste contrato) e faz o commit do lote.

O lote segue sete regras:
- **O espaço vem do vínculo, nunca do navegador** (regra 14.1). Quem passa a tarefa ou combina o plano é lido do cabeçalho `x-auth-institutions`. O id da instituição na URL só escolhe, não autoriza.
- **A instituição só vê as crianças ligadas a ela** e, de cada uma, só o recorte das aulas da tarefa ou do plano (`Modelo.txt:97`).
- **Nada disso mexe em XP, moedas, posto, conquistas, sequência, missões nem no acesso aos cursos** (`Plataforma.txt:75`). A leitura das evidências é só leitura.
- **O conjunto é montado pela equipe, no Admin.** O professor e o profissional só escolhem um (post-it da D3, `Tela-Tarefa.txt:91`).
- **O andamento e o resultado saem do que a plataforma já grava.** São as aulas concluídas, as verificações do projeto e as tentativas do quiz. A criança não envia nada a mais (`Plataforma.txt:65-71`).
- **Os cursos gravados (Cadê, Chave, Ilha do Farol) não mudam.** Nenhum campo de manifesto é criado e nenhuma tabela de hoje é alterada. As aulas só ganham quem aponte para elas.
- **A criança nunca vê oferta nem preço.** Neste lote ela não vê nada novo.

---

## 0. Antes de começar

1. **CI e staging do Lote 17.** O controle pede conferir o run do push do Lote 17 e aplicar o seed do catálogo na staging. Vermelho se conserta antes.
2. **⚠️ A staging local está atrás da remota no `members`.** A `origin/staging` já tem a `0179_molda_block` (`when` 1795953432128), de outra sessão. A árvore local para em `0178_usage_time`. O `db:generate` do members tem de rodar numa árvore que já tem a `0179`. Sem ela, a migration nova sai numerada `0179` e colide. Confira `meta/_journal.json` antes e depois.
3. **Variáveis novas no painel: nenhuma.**
   - `ASSIGNMENT_CYCLE_INTERVAL_MS` no `institutions` tem padrão no código (300000; `0` desliga). Ela não vai ao painel, como a `MURAL_SYNC_INTERVAL_MS` (`institutions/src/infrastructure/config/env.ts:84`).
   - `.railway/variables.ts` não muda.
4. **Migrations, nesta ordem:**
   - members: `0180_lesson_sets` pelo `db:generate`, com `when` acima de `1795953432128`. ⚠️ Leia o SQL gerado. O `drizzle-kit` deste pacote costuma repropor `ALTER TYPE` antigos (a `0176` voltou na `0177` e na `0179`). Tire tudo o que não for as duas tabelas novas, os índices e as FKs delas.
   - institutions: `0009_assignments` pelo `db:generate` e `0010_assignments_rls` pelo `db:generate --custom`, os dois com `when` acima de `1795958821945` (o da `0008`).
     - ⚠️ O UNIQUE `assignments_id_institution_uq` precisa vir ANTES das FKs compostas que dependem dele. O `drizzle-kit` gerou fora de ordem na `0005` (CLAUDE.md do serviço, lote 16).
   - Nenhum `ALTER TYPE`: o vocabulário novo vai em texto com CHECK.
   - Nada no `auth`, no `hub`, no funil, no catálogo ou no core.
5. **Produção.** O serviço `institutions` não existe lá. Quando a Helena promover, chegam à produção:
   - a migration `0180` do members (duas tabelas novas, vazias);
   - as rotas de autoria dos conjuntos no members e na config real da borda (`members-admin-lesson-sets-read|write`);
   - a tela "Conjuntos" do Admin.
   As rotas internas do members para o `institutions` existem no serviço, mas na borda moram no módulo opcional (sem `INSTITUTIONS_URL`, ninguém chega a elas).
6. **Ordem de deploy:**
   1. core;
   2. members (migration e rotas; funciona sozinho);
   3. borda;
   4. institutions (migrations, rotas e ciclo);
   5. Admin.

   Cada metade nova com a outra antiga falha fechada:
   - `institutions` novo com o members antigo: a lista de conjuntos e as evidências recebem 404. Criar responde 502, o andamento sai com `progressUnavailable` e o ciclo deixa o resultado pendente e tenta de novo.
   - Admin novo com a borda antiga: a tela dos conjuntos recebe 404 e mostra o recado de erro.

---

## 1. Escopo

As telas estão em `especificacao/`:
- D3 "Nova tarefa": `Tela-Tarefa.txt:22-83`, post-its `:91` e `:93`.
- E3 "Combinar o plano": `Tela-Plano.txt:22-79`.
- D4 "Resultado da tarefa": `Tela-Resultado.txt:22-92`, post-it `:100`.
- C3 "A tarefa", da criança: `Tela-TarefaAluno.txt:25-71`.
- E4 "Crianças que você atende": `Tela-Profissional.txt:20-66`.
- E2 "Coordenação": `Tela-Coordenacao.txt:30-37`.
- C5 "Início em casa": `Tela-Casa.txt:22-34`.
- Área dos pais: `Tela-Filho.txt:71-79` e `Tela-Pais.txt:38`.
- Regras: `Plataforma.txt:63-75` e `:181`, `Modelo.txt:37-39`, `:83-133`, `:208`, `:214`, `Parecer.txt:17` e `:21`, `Escola.txt:70-71`, `Clinica.txt:27-28`, `:108`, `:124`, `Habilidades.txt:87-107`.
- Menu do Admin: `Tela-Admin.txt:19`.

| Peça | Entra agora | Vira ressalva (lote) |
|---|---|---|
| Conjuntos de aulas | Tabelas no members, autoria pelo Admin ("Conteúdo › Conjuntos"), as leituras internas para o `institutions` | |
| Evidências de vários perfis | `POST /members/internal/lesson-evidence` (seção 3) | O posto de cada criança, para o "ainda no posto Faísca" (25). A linha do tempo dos "fatos desta semana" e as habilidades em foco por plano (19) |
| Tarefa e plano | O motor no `institutions`: tabelas com RLS, estados, quem passa, as rotas do espaço (API) | As telas D3, D4 e D2 (24, 25). As telas E3 e E4 e a ficha da criança (19) |
| Resultado | Gravado no fim do prazo pelo ciclo, com os três fatos; aceitar com atraso; o resultado de quem encerra sem prazo | "Baixar a lista" e a exportação (25 e 30). O apagamento em 90 dias da grade (30) |
| Nota | O campo, a régua e a nota gravada com o resultado (seção 5.6) | A caixa "Usar nota nesta tarefa" na tela e o relatório da BNCC (31) |
| O que a criança vê | Nada novo | A tarefa e o plano no Início e a tela da tarefa (C2, C3, C5: 25). O plano no computador da clínica (21) |
| O que os pais veem | Nada novo | O plano combinado na área dos pais (B10: 19). A tarefa da escola na área dos pais (25) |
| Admin, instituição | O bloco "Tarefas e planos" na página da instituição: a lista, sem nomes nem fatos | |
| Turmas | | A tarefa passada para uma turma, e o professor vendo só as turmas dele (24) |
| "Onde a turma mais travou" | O dado (tentativas até cumprir, por objetivo) já sai da rota | O texto e a tela (25) |

---

## 2. Conjuntos de aulas

### 2.1 Onde moram (regra adotada 73)

- **No members, junto dos cursos.** As aulas, a estrutura publicada e as evidências moram lá. A FK para `members.lessons` cuida da aula apagada. O `institutions` não guarda conjunto: guarda só o retrato que tirou ao passar a tarefa (seção 4.6).
- ⚠️ **Nome:** `lesson_sets` e `lesson_set_items`, com o domínio `LessonSet`. Já existe `members/src/infrastructure/persistence/drizzle/conjuntos.repository.ts`, mas ele é do Molda Cenários (`cenario_conjuntos`): não reaproveite nem confunda. Na tela, o nome é sempre "conjunto de aulas" (regra 16 do vocabulário).

### 2.2 A forma

- **Um conjunto é de um curso só:** curso Kids, para crianças (`learner = 'child'`), gravado (`modality = 'recorded'`).
- **Aulas:** de 1 a `LESSON_SET_MAX_LESSONS` (12), sem repetir, todas daquele curso, na ordem que a equipe escolhe (`position`).
- **Campos:**
  - `title` (3 a 120). A tela sugere o nome pelo curso e pelos números das aulas: "Nave Contra Asteroides, aulas 1 a 3" (`lessonSetSuggestedTitle`).
  - `description` (opcional, até 300).
  - `meetings` (opcional, de 1 a 20: "para cerca de 2 encontros com a turma", D3).
- **As habilidades que o conjunto pratica não são digitadas.** Elas saem da marcação das aulas (lotes 5 e 6): são as até três mais marcadas nas partes e nos objetivos da estrutura publicada (`lessonSetSkills`). A frase "Pratica pensar em passos e testar e corrigir." da D3 e da E3 vem daí.
- **O número de cada aula** (`number`) é a posição dela no curso: módulos e aulas em ordem, fora do arquivo, contando de 1. É o "aula 3" das telas.
- A regra "as aulas são do curso do conjunto" mora no serviço. O banco não tem FK composta para isso, porque pediria um índice novo em `lessons`.

### 2.3 Estados (regra adotada 74)

`rascunho` → `publicado` → `arquivado`, e de `arquivado` volta a `publicado`.

- **Publicar exige:** pelo menos uma aula; todas publicadas (`lessons.is_published`) e fora do arquivo (`archived_at` nulo); o curso publicado.
- **"Usável"** é o conjunto publicado com todas as aulas no ar e o curso publicado. Só o usável aparece para passar tarefa ou combinar plano.
- **Mudar um conjunto publicado** (nome, descrição, encontros, aulas) vale só para o que for passado depois. A tarefa e o plano guardam as aulas do momento (seção 4.6). A tela diz isso: `LESSON_SET_EDIT_NOTE`.
- **Apagar** só o rascunho. O publicado se arquiva.

### 2.4 Quando uma aula muda depois (regra adotada 76)

| O que acontece | No conjunto | Nas tarefas e planos que já existem |
|---|---|---|
| A aula é despublicada (`updateLesson`, `content-admin.repository.ts:978-1018`) ou arquivada pela sincronização (`course-sync.ts:229-249`) | Fica no conjunto, com o aviso `aula-fora-do-ar`. Ele deixa de ser usável até a aula voltar ou sair do conjunto | A aula aparece como "fora do ar" e sai da conta: não entra no total, no andamento nem no resultado |
| A aula é apagada (`deleteLesson` e `deleteModule` apagam de verdade, também as `lesson_completions`; `content-admin.repository.ts:882-904`, `:1020-1036`) | Sai do conjunto pela FK em cascata. Os fluxos de apagar de hoje não mudam nem são barrados | A rota de evidências responde `available: false, title: null`. A tarefa mostra o título guardado no retrato e "fora do ar" |
| O curso é despublicado ou arquivado | Aviso `curso-fora-do-ar`; deixa de ser usável | As aulas contam como fora do ar |
| Os objetivos de uma parte mudam (entra um, sai um) | Nada | Os objetivos são lidos da estrutura publicada de AGORA, como o Mapa (decisão do lote 6). Objetivo cumprido continua cumprido mesmo se a parte mudar de revisão, porque a leitura é pelas verificações guardadas, por parte e objetivo |
| A ordem das aulas no curso muda | O `number` acompanha | O retrato guarda o número do momento |

### 2.5 A criança e o conjunto (regra adotada 75)

- A criança não vê a lista de conjuntos. Ela vê só o nome do conjunto (congelado na tarefa ou no plano) e as aulas dele, nas telas dos lotes 19 e 25: "Nave Contra Asteroides, aulas 1 a 3" (C3).
- O conjunto não libera aula, não muda a matrícula e não pula a ordem da Jornada. "Direito de acesso, pré-requisito da Jornada e tarefa da escola são três coisas separadas" (`Parecer.txt:17`).

### 2.6 Rotas do members (todas exigem o `x-internal-token`)

Arquivo novo `interfaces/http/routes/lesson-sets.routes.ts`, montado no `server.ts` ao lado do `adminRoutes` (`:367`).

**Autoria (equipe).** `requireAdmin` (`interfaces/http/auth.ts:21-33`); quem separa leitura de escrita é a borda (seção 9):

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /members/admin/lesson-sets?courseId=&status=` | | 200 `{ sets: LessonSetView[] }` (todos os estados, com os avisos) |
| `GET /members/admin/lesson-sets/courses` | | 200 `{ courses: LessonSetCourseOption[] }` (os cursos Kids de crianças, gravados e fora do arquivo, com as aulas em ordem e o número) |
| `GET /members/admin/lesson-sets/:id` | | 200 `{ set: LessonSetView }` |
| `POST /members/admin/lesson-sets` | `CreateLessonSetInput` | 201 `{ set }` (nasce `rascunho`) |
| `PATCH /members/admin/lesson-sets/:id` | `UpdateLessonSetInput` | 200 `{ set }` |
| `DELETE /members/admin/lesson-sets/:id` | | 204 (só rascunho; senão 409 `LESSON_SET_STATE`) |

- O literal `courses` é registrado antes do `:id`, e o `:id` é conferido como uuid.
- ⚠️ No filtro `status` da query, use união de literais, e não `t.Optional(t.UnionEnum(...))`. Em query, o Elysia preenche o UnionEnum ausente com o primeiro valor (achado do Lote 17).

**Leituras do `institutions`.** Guarda do `code-plan-payers` (`members.routes.ts:380-394`): `deps.internalToken` configurado e `x-consumer-id === 'institutions'`, senão 403. Respostas `private, no-store`.

| Rota | Resposta |
|---|---|
| `GET /members/internal/lesson-sets` | 200 `{ sets: LessonSetOption[] }`, só os usáveis, por curso e nome |
| `GET /members/internal/lesson-sets/:id` | 200 `{ set: LessonSetOption, usable: boolean }`; 404 `LESSON_SET_NOT_FOUND` para o inexistente e o rascunho |
| `POST /members/internal/lesson-evidence` | seção 3 |

**Erros novos:**
- 400 `LESSON_SET_INVALID`, com a frase da régua do core (`parseLessonSetInput`);
- 404 `LESSON_SET_NOT_FOUND`: "Não encontramos este conjunto.";
- 409 `LESSON_SET_STATE`: "Só o rascunho pode ser apagado." ou "Para publicar, todas as aulas precisam estar no ar e o curso, publicado."

### 2.7 A tela do Admin

"Conteúdo › Conjuntos", em `/admin/conjuntos`, antes do "Mapa de habilidades", como na prancha A1 (`Tela-Admin.txt:14-20`).
- A lista: filtro por curso e estado; nome, curso, número de aulas, estado, avisos e a frase do resumo.
- O formulário:
  - o curso;
  - as aulas, em caixas de marcar na ordem do curso ("Aula 1 · A nave se move", com "fora do ar" na aula despublicada);
  - o nome (sugerido, editável);
  - a descrição;
  - os encontros;
  - a prévia das habilidades.
- As ações conforme o estado: "Publicar", "Arquivar", "Voltar a usar", "Apagar o rascunho".
- Leitura da equipe; escrita só de Admin (`canWriteRole`, faixa `ReadOnlyNotice`, molde do grupo Instituições).

---

## 3. A rota interna das evidências de vários perfis

### 3.1 A rota

`POST /members/internal/lesson-evidence`. Só o consumidor HMAC `institutions` chega, pela borda (seção 9), e o members repete a guarda da 2.6.

Ela é só leitura: o serviço novo `LessonEvidenceService` usa um repositório só com `select` (`DrizzleLessonEvidenceRepository`). Por que POST: a lista de perfis não cabe numa query.

Precedente de leitura de vários perfis: `/aulas-concluidas` do Arquipélago (`arquipelago-course-activity.repository.ts:9-30`; até 20 pessoas, CLAUDE.md do members, "Leituras internas do Arquipélago").

### 3.2 O pedido e os limites

`LessonEvidenceRequest` (`parseLessonEvidenceRequest` do core; fora disso, 400 `LESSON_EVIDENCE_INVALID`):

- **`institutionId`** (uuid). Só entra no log da leitura. Não autoriza nada: quem decide de quais crianças perguntar é o `institutions`, pela política de linha (seção 4.4).
- **`lessonIds`**: de 1 a 12 uuids, sem repetir. São as aulas do RETRATO da tarefa, e não o conjunto de agora (regra adotada 76).
  - As que existem precisam ser de UM curso Kids de crianças, gravado. Aula de curso adulto, para pais, ao vivo, ou de dois cursos diferentes dá 400. Assim nunca se lê o curso para pais do responsável nem o progresso adulto.
  - A aula que não existe mais volta `available: false`, sem evidência.
- **`profileIds`**: de 1 a `LESSON_EVIDENCE_MAX_PROFILES` (60) uuids, sem repetir.
- **`until`** (ISO, opcional; ausente = agora; no futuro = agora). É o corte: tudo é lido até esse instante.
- **O começo não corta:** o que a criança fez antes conta (regra adotada 77). As datas de cada fato voltam na resposta, e quem pergunta faz a conta da semana ou do prazo.
- O "período" da tarefa é o corte: o resultado do prazo pede `until = due_at`. Assim ele sai igual em qualquer réplica e em qualquer atraso do ciclo (seção 5.3).

### 3.3 O que é lido

Sempre pelo PERFIL (`user_id` = o perfil no Kids), com os índices que já existem (nenhum índice novo):

1. **As aulas:** `lessons` + `courses` + `lesson_structures` (`schema.ts:482-508`, `:300-377`, `:575-581`).
   - `available` = aula publicada, fora do arquivo, curso publicado.
   - Os objetivos vêm das partes da estrutura publicada (`completion.projectChecks`): `{ sectionId, checkId, label, optional }`, JavaScript e Python (`core/src/learning/section-progression.ts:88-103`, `:203-217`). Só o `label` (a frase que a criança lê) sai; a regra e a dica, não.
   - Os blocos de quiz ativos (`lesson_blocks.kind = 'quiz'`, `archived_at` nulo).
2. **Aulas concluídas:** `lesson_completions` (`schema.ts:727-740`), a primeira conclusão, gravada por `markComplete` (`progress.repository.ts:13-25`, idempotente). Com `completed_at <= until`.
3. **Verificações do projeto** (`lesson_evidence` `section_project`, `schema.ts:1713-1728`; a carga é gravada em `section-progression.service.ts:993-1006`).
   - ⚠️ Só sai do banco `payload -> 'results'`, como no `skillFacts` (`learning.repository.ts:597-729`). O projeto da criança (`payload.project`) e as regras (`payload.checks`) nunca saem.
   - Por perfil e aula: quantas verificações e a última.
   - Por perfil, aula, parte e objetivo: a primeira vez que passou (`min(created_at) filter (where r->>'passed' = 'true')`, sobre `jsonb_array_elements` com o `case jsonb_typeof(...) = 'array'` do `skillFacts`) e as tentativas até passar (as verificações daquela parte até o primeiro cumprido, inclusive; sem cumprir, todas).
4. **Quiz:** `quiz_attempts` (`schema.ts:745-767`), por perfil e bloco: a melhor nota, se passou, a primeira aprovação e quantas tentativas, com `created_at <= until`. As respostas (`answers`) nunca saem.
5. **Abriu a aula:** existe linha em `lesson_navigation` (`schema.ts:583-598`). É estado, não fato, e não tem corte. Serve só ao "Não abriu" das telas seguintes.

O índice `lesson_evidence_owner_idx (user_id, lesson_id, created_at)` cobre a leitura 3, e o `quiz_attempts_user_block_idx` cobre a 4. Teto de segurança: a leitura 3 agrega no SQL, sem trazer as linhas de cada verificação ao processo.

### 3.4 A resposta

`LessonEvidenceResponse`, na ordem pedida:

- `lessons[]`: uma por aula pedida, com `title` (nulo na apagada), `available`, os objetivos e o número de quizzes.
- `profiles[]`: um por perfil pedido, mesmo sem nada feito. Por aula:
  - `opened`;
  - `completedAt`;
  - `verifications` e `lastVerificationAt`;
  - por objetivo da estrutura, `passedAt` e `tries`;
  - o quiz: `passed` (blocos aprovados), `scoreSum` (a soma da melhor nota de cada bloco, 0 no bloco sem tentativa), `attempts` e `passedAt` (quando o último bloco foi aprovado; nulo se falta algum).
- Aula indisponível volta com tudo zerado e as listas vazias.
- Formato exato na 14.3.

### 3.5 O que nunca sai

- O projeto da criança, as regras e o gabarito dos objetivos, as dicas, as respostas do quiz.
- Conversas (Zappy, recados), tempo de uso, posto, pagamentos.
- Aulas fora das pedidas, perfis fora dos pedidos, o id da conta, nome e e-mail.

O log `members.lesson_evidence.read` leva só `{ institutionId, profiles: n, lessons: n }`, nunca os ids dos perfis. O teste confere as chaves da resposta (seção 15.2).

---

## 4. Tarefa e plano no `institutions`, sobre o mesmo motor

### 4.1 Um motor, dois nomes (regra adotada 78)

O tipo vem da instituição (`assignmentKindFor`): na escola é **tarefa**; na clínica e na parceira, **plano combinado** (`Modelo.txt:39`). Os dois têm conjunto, destinatários, começo, prazo e nota opcionais (`Plataforma.txt:69`). O que muda:

| | Tarefa (escola) | Plano combinado (clínica e parceira) |
|---|---|---|
| Crianças | De 1 a `ASSIGNMENT_MAX_RECIPIENTS` (60) | Uma só (`Tela-Plano.txt:22`); no máximo um plano aberto (rascunho ou em andamento) por criança em cada instituição |
| Começo | Um dia (`startsOn`); ausente = ao passar | Ao combinar (o mesmo campo, opcional) |
| Prazo | Opcional: um dia (`dueOn`) ou "Esta tarefa não tem prazo" | Nunca ("O plano não tem prazo de entrega nem nota", `Tela-Plano.txt:44`) |
| Aceitar com atraso | Só com prazo; nasce ligado (regra adotada 83) | Não se aplica |
| Nota | Opcional, só na escola com a grade (regra adotada 85) | Nunca |
| Objetivo | Não existe | Obrigatório ao combinar: texto curto nas palavras da família (3 a 120). Não é campo de diagnóstico nem de anotação clínica (`Tela-Plano.txt:28`, `Clinica.txt:124`) |
| Ritmo | Não existe | Opcional: de 1 a 7 aulas por semana (`Tela-Plano.txt:39-40`) |
| Rever o plano em | Não existe | Opcional: um dia, de hoje a um ano |
| Habilidades em foco | Não existe | Até 3, do Mapa (`Tela-Plano.txt:46-47`) |
| Resultado | No fim do prazo; sem prazo, ao encerrar | Ao encerrar (seção 5.5) |

### 4.2 Quem pode (regra adotada 79)

`assignmentAccessFor(tipo, papel)` no core. O vínculo é lido do cabeçalho; as escritas conferem de novo na hora no auth.

| Instituição | Papel | Passa ou combina | Vê | Fatos de cada criança |
|---|---|---|---|---|
| Escola | `gestao`, `coordenacao` | Sim | Todas as tarefas da escola (`Modelo.txt:107-110`) | Sim |
| Escola | `professor` | Sim | As que passou (até o Lote 24 trazer as turmas) | Sim |
| Clínica e parceira | `profissional` | Sim, para a criança que ele atende (`enrollments.professional_user_id` = ele, na inscrição confirmada) | Os planos das crianças que atende agora, quem quer que tenha combinado | Sim |
| Clínica e parceira | `coordenacao` | Não | A lista dos planos: criança, profissional e situação. Sem conjunto, objetivo nem fatos | Não ("O plano e os fatos de cada criança ficam com o profissional e com a família", `Modelo.txt:214`) |
| Qualquer | `aluno`, a família, o Kids, o computador | Não | Nada (403) | |

- **Identidade:** `assignmentActor(headers, institutionId, { write })` em `interfaces/http/auth.ts`, sobre o `staffLinkFor` (`:143-176`). Conta ativa; recusa a sessão de perfil, o Kids e o computador e, nas escritas, o suporte. Precisa de um vínculo daquela instituição cujo papel tenha acesso.
- **Escritas** (criar, passar, mudar, encerrar): `checkStaffLink({ userId, institutionId, role })` NA HORA (`gateway.client.ts:189-195`), como no Lote 16. `active: false` → 403; auth fora → 502.
- ⚠️ No `institutions`, um e-mail só tem um convite aberto por instituição (`invitations_open_email_uq`). A mesma pessoa não é coordenação e profissional da mesma clínica. Fica para a Helena decidir (seção 17).

### 4.3 Os destinatários (regra adotada 80)

- **Destinatário = perfil com a inscrição `confirmada` naquela instituição** (lote 14: perfil, vínculo `aluno` gravado no auth e a data; CHECK `enrollments_confirmed_check`, `schema.ts:289-292`). No Lote 28 entra também o aluno do cadastro da escola, pela mesma porta (`ActiveStudentsReader`).
- A leitura é pelo ESPAÇO da instituição (`withInstitution`, `tenant.ts:29-40`). A política de linha garante que só aparecem as crianças dela.
- A FK composta `(enrollment_id, institution_id)` → `enrollments (id, institution_id)` (o UNIQUE de `schema.ts:267`) garante que nenhuma linha de A aponta para a inscrição de B, nem pelo papel da equipe.
- O serviço não consulta o auth por criança. A inscrição confirmada já nasce com o vínculo ativo.
- **Quem sai** (inscrição encerrada) sai das tarefas e dos planos abertos: o andamento dela não é mais lido, e o ciclo não grava resultado novo para ela.
  - Na escola, o resultado já gravado continua na tarefa, como "saiu da escola", até o apagamento dos 90 dias (regra 15; `Tela-EscolaVe.txt:69`).
  - Na clínica e na parceira, a criança some da vista: "O professor ou o profissional deixa de ver a criança" (regra 15).
  - Nada é escrito na saída: "ativo" é lido na hora, pela inscrição.

### 4.4 Estados e fases

Estados gravados (`ASSIGNMENT_STATUSES`):
- `rascunho` ("Salvar para depois");
- `ativa` ("Passar a tarefa", "Combinar o plano");
- `encerrada`, com `ended_reason`:
  - `encerrada`: quem passou encerrou;
  - `descartada`: o rascunho jogado fora, que some das listas.

A fase é derivada (`assignmentPhase`, só lida):

| Fase | Quando | Rótulo |
|---|---|---|
| `rascunho` | `rascunho` | Rascunho |
| `agendada` | `ativa` e agora < começo | Agendada |
| `em_andamento` | `ativa`, já começou e sem prazo ou antes do prazo | Em andamento |
| `prazo_encerrado` | `ativa` e o prazo passou | Prazo encerrado |
| `encerrada` | `encerrada` (fora o descarte) | Encerrada |

A instituição precisa estar `em_uso` para criar, passar e mudar. Pausada ou encerrada, ela lê e encerra, mas não passa nada novo (409 `INSTITUTION_UNAVAILABLE`).

### 4.5 Datas (regra adotada 81)

- O dia é o de São Paulo.
- **Começo:** `starts_at = saoPauloMidnight(startsOn)` (`core/src/time/sao-paulo.ts:49`). Ausente, ou no passado ao passar, vale o instante de passar.
- **Prazo:** "Entrega até sexta, 14 de setembro" vale até o fim desse dia. Por isso `due_at = saoPauloMidnight(dia seguinte)` (exclusivo), e o resultado é gravado a partir das 00:00 do dia seguinte.
- Prazo de hoje até um ano (`ASSIGNMENT_HORIZON_DAYS`), nunca antes do dia do começo.

### 4.6 Criar, passar, mudar e encerrar (regra adotada 89)

**Criar** (`POST`, corpo `AssignmentInput`, com `pass: false` para o rascunho ou `true` para passar já). Nenhuma chamada HTTP dentro de transação:
1. Identidade e o vínculo na hora.
2. A régua do core (`parseAssignmentInput`, com o tipo, se a nota é permitida e agora). Frase → 400 `ASSIGNMENT_INVALID`.
3. A instituição pelo espaço: situação, tipo e modos de contratação (a nota).
4. O conjunto no members (`GET /members/internal/lesson-sets/:id`, fora da transação). Não usável → 409 `LESSON_SET_UNAVAILABLE`.
   - O **retrato** é o id e o nome do conjunto, o id e o nome do curso, e as aulas `{ id, number, title }` em ordem, com os ids também em `lesson_ids`.
5. Transação pelo espaço:
   - confere as crianças (inscrição confirmada; o profissional só as que atende);
   - grava a tarefa;
   - grava os destinatários, que no rascunho ficam em `draft_profile_ids`, sem linha em `assignment_recipients`.
6. Idempotência pelo `requestId` (opcional): repetir devolve 200 com a mesma tarefa. O plano aberto repetido cai no único parcial e devolve 409 `PLAN_ALREADY_OPEN` (relido).

**Passar** (`POST …/:assignmentId/pass`, só o rascunho):
- lê o conjunto de novo e tira o retrato de novo (ele pode ter mudado ou saído do ar);
- confere as crianças de novo;
- cria os destinatários e esvazia `draft_profile_ids`;
- grava `passed_at` e `starts_at`.

**Mudar** (`PATCH`, `parseAssignmentPatch`):
- **rascunho:** tudo;
- **tarefa passada:** só estender o prazo (para um dia depois do atual, antes de o resultado ser gravado) e ligar ou desligar o atraso;
- **plano em andamento:** objetivo, ritmo, "rever em" e habilidades;
- **o resto, inclusive o conjunto e as crianças, não muda depois de passar:** encerre e passe outro (409 `ASSIGNMENT_STATE`);
- **encerrada:** nada.

**Encerrar** (`POST …/:assignmentId/end`):
- o rascunho vira `descartada`;
- a `ativa` vira `encerrada` com `ended_at` e `ended_by`. Depois do commit, o sistema grava o resultado do instante (seção 5.5); se falhar, o ciclo termina.
- encerrar a encerrada é idempotente (200).

### 4.7 Rotas do espaço

Arquivo novo `interfaces/http/assignment.routes.ts`. Todas exigem o token interno (`assertInternalCaller`, `auth.ts:233-241`) e respondem `private, no-store`. Prefixo `/institutions/space/:institutionId/assignments`.

| Rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `GET /options` | quem passa | | 200 `AssignmentOptionsView`: o tipo, os conjuntos usáveis (do members), as crianças que o papel pode escolher (no máximo 500, por nome, com o ano e o plano aberto) e se a nota é permitida. Members fora → 502 |
| `GET ''?state=abertas\|encerradas` | quem tem acesso | | 200 `{ items: AssignmentSummaryView[] }`, as 100 mais novas. Para a coordenação da clínica e da parceira, a forma restrita (`restrictAssignmentSummary`) |
| `POST ''` | quem passa | `AssignmentInput` | 201 `{ assignment: AssignmentView }` (200 com o mesmo `requestId`) |
| `GET /:assignmentId?profileId=` | quem tem os fatos e alcança a tarefa | | 200 `AssignmentDetailView` (seção 5.1). As aulas, objetivo por objetivo, vêm só para a criança do `profileId` ou quando há uma criança só (o plano) |
| `PATCH /:assignmentId` | quem passa e alcança | `AssignmentPatch` | 200 `{ assignment }` |
| `POST /:assignmentId/pass` | idem | `{}` | 200 `{ assignment }` |
| `POST /:assignmentId/end` | idem | `{}` | 200 `{ assignment }` |

E a da equipe (prefixo `/institutions/admin/institutions`, a defesa do `admin.routes.ts`):

| Rota | Quem | Resposta |
|---|---|---|
| `GET /:id/assignments` | equipe | 200 `InstitutionAssignmentsAdminView`: contagem por fase e as 50 mais novas, sem nomes de crianças, sem objetivo e sem fatos |

- Tarefa de outra instituição, fora do alcance do papel (o professor e a do colega; o profissional e a criança que não atende) ou inexistente: 404 `ASSIGNMENT_NOT_FOUND`. Nada se revela.
- A coordenação da clínica pedindo o detalhe: 403 `FORBIDDEN`, "O plano e os fatos de cada criança ficam com o profissional e com a família."

### 4.8 Erros novos (`server.ts`, no molde do `courtesyEnvelope`, `:118-130`)

| Código | HTTP | Frase |
|---|---|---|
| `ASSIGNMENT_INVALID` | 400 | a frase da régua do core (12.3) |
| `ASSIGNMENT_NOT_FOUND` | 404 | "Não encontramos esta tarefa ou este plano." |
| `ASSIGNMENT_STATE` | 409 | "Depois de passar, só dá para estender o prazo e mudar o atraso." / "O resultado já foi gravado: o prazo não muda mais." / "Esta tarefa já foi encerrada." |
| `PLAN_ALREADY_OPEN` | 409 | "Esta criança já tem um plano combinado aberto aqui. Encerre o plano antes de combinar outro." |
| `ASSIGNMENT_GRADING_NOT_ALLOWED` | 409 | "A nota só existe nas tarefas da escola na grade." |
| `LESSON_SET_UNAVAILABLE` | 409 | "Este conjunto não está disponível agora. Escolha outro." |
| `INSTITUTION_UNAVAILABLE` (reaproveitado) | 409 | "Esta instituição não está em uso agora. Dá para ver e encerrar, mas não passar nem mudar." |

Reaproveitados: 401 `UNAUTHORIZED`, 403 `FORBIDDEN` ("Esta parte é de quem passa as tarefas e os planos da instituição."), 502 `UPSTREAM_ERROR`, 400 `VALIDATION_ERROR`.

---

## 5. Andamento e resultado

### 5.1 O andamento, lido na hora

O detalhe (`GET /:assignmentId`):
1. Lê a tarefa e os destinatários pelo espaço (a política de linha).
2. Separa os ativos (inscrição confirmada).
3. Antes do resultado gravado, chama o members uma vez, fora de transação, com as aulas do retrato, os perfis ativos e `until` = agora.
4. Monta a vista com `assignmentRecipientFacts` do core.

Depois do resultado gravado, mostra o resultado (atualizado pelo ciclo no atraso, seção 5.4), sem chamar o members.

- **Sem o members** (rede, 5xx, 404, resposta fora do formato pelo `parseLessonEvidenceResponse`): 200 com `progressUnavailable: true` e `facts: null`, e a tela diz `ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE` (regra adotada 88).
- **Para cada criança** (`AssignmentRecipientFacts`), só sobre as aulas no ar:
  - aulas feitas de quantas e quando terminou;
  - objetivos obrigatórios cumpridos de quantos e quando cumpriu o último;
  - quizzes aprovados e a média da melhor tentativa;
  - verificações;
  - os três fatos (5.2);
  - se já tinha feito antes do começo;
  - a aula da vez (a primeira não feita, na ordem);
  - se abriu alguma aula;
  - as aulas feitas nesta semana (de segunda 00:00 de São Paulo até o corte; é o "2 de 2 aulas feitas nesta semana" do plano, E4 e B5).
- "Fez antes" conta: "Quem já fez as aulas em casa aparece como feito, sem refazer" (post-it da D3; regra adotada 77). "A aula 3 também conta para o plano combinado" (`Tela-Casa.txt:34`): a mesma aula conta em toda tarefa e plano que a tem.
- "Rever o plano em" vencido aparece como `reviewDue: true`.
- Um plano criado para uma criança mostra o andamento lido das evidências: é o "pronto quando" do PLANO, provado na 15.3.

### 5.2 Os três fatos (regra adotada 82)

Separados, como pede `Plataforma.txt:71` e o post-it da D4 (`Tela-Resultado.txt:100`):

1. **Fez as aulas** (`didLessons`): há pelo menos uma aula no ar, e todas as aulas no ar têm conclusão até o corte. `lessonsDoneAt` = a mais tardia dessas conclusões.
2. **Cumpriu os objetivos** (`metObjectives`): todos os objetivos obrigatórios das aulas no ar passaram ao menos uma vez até o corte. `objectivesMetAt` = o mais tardio dos primeiros cumprimentos. Sem nenhum objetivo obrigatório, `null` ("não se aplica").
3. **Fez no prazo** (`onTime`): com prazo, `didLessons` e `metObjectives !== false`, com as duas datas antes do prazo. Sem prazo, `null`.

### 5.3 O resultado no fim do prazo

Ciclo novo (`application/assignment-cycle.ts`, molde do `mural-sync-cycle.ts:23-...`, ligado no `composition-root.ts` ao lado dos outros, `:151-160`).
- **Quando roda:** 30 s depois do boot e a cada `ASSIGNMENT_CYCLE_INTERVAL_MS` (5 min). `0` desliga; com `NODE_ENV=test` não sobe.
- **Uma volta por vez:** temporizadores `unref()`, e o `stop()` espera a volta em voo.
- **Várias réplicas:** lock de SESSÃO numa conexão reservada (`withSessionAdvisoryLock`, `session-advisory-lock.ts:17-36`), com a chave nova **`1818000000000018`** (`ASSIGNMENT_CYCLE_LOCK_KEY`). Confira com `git grep` que nenhuma outra trava usa esse número; as de hoje são `1616000000000016` e `1717000000000017` (`:42`, `:49`). Lock de transação não serve, porque o ciclo faz HTTP.

`InstitutionAssignmentService.runCycle`, pelo papel da EQUIPE (`withStaff`, `tenant.ts:47-52`), cada passo no próprio `try`:

1. **Prazos vencidos.** `status = 'ativa'`, `due_at <= now` e `results_recorded_at` nulo; até 50 por volta, o prazo mais antigo primeiro. Para cada tarefa:
   - **Os destinatários ativos NO PRAZO:** a inscrição confirmada até o prazo e não encerrada antes dele (`confirmed_at <= due_at` e `ended_at` nulo ou depois de `due_at`).
   - **O members com `until = due_at`.** As evidências não mudam depois de gravadas (`lesson_completions` com a primeira conclusão, `lesson_evidence` e `quiz_attempts` só ganham linhas). Por isso o resultado é o mesmo em qualquer réplica e em qualquer atraso.
   - **Grava** `INSERT ... ON CONFLICT (assignment_id, profile_id) DO NOTHING`: o primeiro fica, e repetir não muda nada.
   - **Marca a tarefa** com `UPDATE ... SET results_recorded_at = now() WHERE id = $1 AND results_recorded_at IS NULL`. Sem o atraso, grava também `closed_at` (5.4).
   - **Falha** (members fora, resposta torta): a tarefa fica pendente e soma `result_attempts`. Da 3ª tentativa em diante sai `logger.error` (o Sentry pega). Nenhum id de perfil vai ao log.
2. **Encerradas sem resultado.** `status = 'encerrada'`, `ended_reason = 'encerrada'`, `results_recorded_at` nulo: o mesmo, com `until = ended_at` (5.5).
3. **Atraso** (5.4).

### 5.4 Aceitar com atraso (regra adotada 83)

- Nasce ligado ("Prazo que não encerra a aprendizagem", `Parecer.txt:21`).
- Ligado, por até `ASSIGNMENT_LATE_WINDOW_DAYS` (30) dias depois do prazo, o ciclo relê (com `until` = agora) quem ainda não fez as aulas ou não cumpriu os objetivos.
  - Ele atualiza `did_lessons`, `lessons_done_at`, `met_objectives`, `objectives_met_at`, as contagens e `updated_at`.
  - `on_time` e a nota NÃO mudam.
  - Passados os 30 dias, `closed_at`.
- Desligado, o resultado fica como no prazo (`closed_at` = a gravação).
- Encerrar depois do prazo também grava `closed_at`.

### 5.5 Sem prazo (regra adotada 84)

O plano e a tarefa "sem prazo" (D3; `Tela-Gestao.txt:58`, "A Chave do Farol, aulas 4 a 6, sem prazo") têm o andamento lido na hora enquanto estão em andamento. O resultado é gravado ao encerrar, com `until = ended_at`, `on_time` nulo e sem atraso (`closed_at` = a gravação). Encerrar uma tarefa com prazo ANTES do prazo também grava o resultado do instante, e "fez no prazo" compara com o prazo.

### 5.6 A nota (regra adotada 85)

- **Onde:** só na tarefa de escola que tem a grade (`assignmentGradingAllowed`: escola com `grade` nos modos; `Escola.txt:70-71`), decidida em cada tarefa (post-it da D3).
- **A régua** `assignmentGrade`, sobre as aulas no ar, com o que a plataforma confere sozinha (`Tela-Tarefa.txt:63`):
  - 7 pontos × a fração dos objetivos obrigatórios cumpridos;
  - 3 pontos × a média da melhor tentativa de cada quiz, de 0 a 100 (o quiz sem tentativa vale 0; a tentativa feita antes da tarefa conta, `Plataforma.txt:73`);
  - uma casa decimal, arredondada para cima no meio.
- **Casos de borda:**
  - sem quiz, os objetivos valem 10;
  - sem objetivo, o quiz vale 10;
  - sem nenhum dos dois, a nota não é oferecida (409 ao pedir) e o resultado grava `grade` nulo.
- A nota é gravada com o resultado no prazo e não muda no atraso.
- A tela é do Lote 31.

### 5.7 O que o resultado grava

Por criança, em `assignment_results`:
- o corte usado;
- as contagens: aulas, objetivos, quizzes, a média da melhor tentativa e as verificações;
- as duas datas;
- os três fatos;
- se já tinha feito antes do começo;
- a nota.

Só fatos. Nenhuma observação nem campo livre: "a plataforma não guarda anotação clínica" (`Tela-Profissional.txt:66`).

---

## 6. O que não muda (regra adotada 87)

- **XP, moedas, posto, conquistas, sequência, missões e Jornada.** O `institutions` nunca chama rota do members que escreve. A rota de evidências e as leituras dos conjuntos são só `select`. "A mesma aula não dá XP duas vezes" continua com o ledger de hoje, que ninguém toca.
- **Acesso aos cursos.** A tarefa não libera curso nem aula e não pula a trava sequencial nem a ordem da Jornada. A criança que ainda não chegou ao curso recebe a tarefa assim que chegar (post-it da D3). O "ainda no posto Faísca" é do Lote 25.
- **Os cursos gravados.** Nenhum campo de manifesto, nenhuma mudança em `lessons`, `courses`, `lesson_structures` ou nas evidências. A FK nova aponta para `lessons` com `ON DELETE CASCADE` e nunca barra apagar, sincronizar ou publicar um curso. Reimportar Cadê, Chave e Ilha do Farol segue igual (os testes de importação deles não mudam).
- **O Mapa de habilidades** (lote 6), a área dos pais e o e-mail semanal.

---

## 7. Banco

### 7.1 Members (`0180_lesson_sets`, gerada)

`lesson_sets`:
- `id uuid pk`;
- `course_id uuid not null` (FK `courses` `on delete cascade`);
- `title varchar(120) not null`, `description varchar(300)`, `meetings smallint`;
- `status text not null default 'rascunho'`;
- `created_by uuid not null`, `updated_by uuid not null`, `created_at`, `updated_at`.
- CHECKs:
  - `lesson_sets_status_check`: o vocabulário do core, `LESSON_SET_STATUSES`;
  - `lesson_sets_title_check`: `char_length(btrim(title)) >= 3`;
  - `lesson_sets_meetings_check`: nulo ou de 1 a 20.
- Índices `(course_id)` e `(status)`.

`lesson_set_items`:
- `set_id uuid` (FK `lesson_sets` em cascata);
- `lesson_id uuid` (FK `lessons` **em cascata**: a aula apagada sai do conjunto e nunca barra o apagar de hoje);
- `position smallint not null`;
- PK `(set_id, lesson_id)`, único `(set_id, position)`;
- CHECK `position between 1 and 12`;
- índice `(lesson_id)`.

As tabelas não têm dado de criança: a exclusão de conta não muda.

### 7.2 Instituições (`0009_assignments` gerada; `0010_assignments_rls` `--custom`)

`assignments` (a tarefa ou o plano):

| Coluna | Tipo e regra |
|---|---|
| `id` | uuid pk |
| `institution_id` | uuid, FK `institutions` em cascata |
| `kind`, `status`, `ended_reason` | texto com CHECK das listas do core (`sqlList`, `schema.ts:47-49`) |
| `request_id` | uuid nulo |
| `created_by` | uuid not null |
| `created_by_name` | varchar(160) |
| `created_by_role` | texto com CHECK dos papéis da equipe |
| `lesson_set_id` | uuid not null (sem FK: é do members) |
| `lesson_set_title` | varchar(120) not null |
| `course_id` | uuid not null |
| `course_title` | varchar(160) not null |
| `lesson_ids` | uuid[] not null, cardinalidade de 1 a 12 |
| `lessons` | jsonb not null, o retrato `[{id, number, title}]` |
| `draft_profile_ids` | uuid[] not null default `'{}'` |
| `plan_profile_id` | uuid nulo |
| `starts_at`, `due_at`, `passed_at` | timestamptz |
| `accept_late` | boolean not null default true |
| `grading` | boolean not null default false |
| `objective` | varchar(120) |
| `weekly_lessons` | smallint |
| `review_on` | date |
| `focus_skills` | text[] not null default `'{}'` |
| `ended_at`, `ended_by` | |
| `results_recorded_at`, `closed_at` | |
| `result_attempts` | integer not null default 0 |
| `created_at`, `updated_at` | |

Índices e únicos de `assignments`:
- único `assignments_id_institution_uq (id, institution_id)`, o alvo das FKs compostas, ANTES delas no SQL;
- único parcial `(institution_id, request_id) where request_id is not null`;
- único parcial `assignments_open_plan_uq (institution_id, plan_profile_id) where kind = 'plano' and status in ('rascunho','ativa')`;
- `(institution_id, created_at)`;
- o do ciclo `(status, due_at) where results_recorded_at is null`.

CHECKs de `assignments`:
- `(kind = 'plano') = (plan_profile_id is not null)`;
- plano: `due_at` nulo, `grading` falso, sem atraso;
- tarefa: `objective`, `weekly_lessons` e `review_on` nulos e `focus_skills` vazio;
- `objective`: nulo ou de 3 a 120 caracteres sem espaço nas pontas;
- `weekly_lessons`: nulo ou de 1 a 7;
- `focus_skills`: cardinalidade até 3, contida em `SKILL_IDS`;
- `due_at`: nulo ou depois de `starts_at`;
- `(status = 'ativa' or status = 'encerrada') = (passed_at is not null)`, menos o rascunho descartado, que fica sem `passed_at`. O CHECK é `status <> 'rascunho' or passed_at is null` mais `status <> 'ativa' or (passed_at is not null and starts_at is not null)`;
- `cardinality(draft_profile_ids) = 0 or status = 'rascunho'`, e no máximo 60;
- `(status = 'encerrada') = (ended_at is not null)` e `(status = 'encerrada') = (ended_reason is not null)`, conferidos separados (a lição do `courtesies_ended_check`);
- `closed_at`: nulo ou com `results_recorded_at`.

`assignment_recipients`:
- `assignment_id uuid`, `institution_id uuid`, `profile_id uuid`, `enrollment_id uuid not null`, `created_at`;
- PK `(assignment_id, profile_id)`;
- FK `(assignment_id, institution_id)` → `assignments (id, institution_id)` em cascata;
- FK `(enrollment_id, institution_id)` → `enrollments (id, institution_id)` em cascata;
- índice `(institution_id, profile_id)`.
- Nasce ao passar e não muda (sem UPDATE e sem DELETE).

`assignment_results`:
- `assignment_id`, `institution_id`, `profile_id`, `cutoff_at timestamptz not null`, `recorded_at`, `updated_at`;
- `lessons_total`, `lessons_done`, `objectives_total`, `objectives_passed`, `quizzes_total`, `quizzes_passed` (smallint);
- `quiz_best_score smallint` nulo, `verifications integer`;
- `lessons_done_at`, `objectives_met_at`;
- `did_lessons boolean not null`, `met_objectives boolean`, `on_time boolean`, `done_before_start boolean not null`;
- `grade numeric(3,1)`.
- PK `(assignment_id, profile_id)`.
- FK `(assignment_id, institution_id)` → `assignments (id, institution_id)` e FK `(assignment_id, profile_id)` → `assignment_recipients` (os dois em cascata).
- CHECKs:
  - as faixas (feitos entre 0 e o total; nota de 0 a 10; nota do quiz de 0 a 100);
  - `did_lessons = (lessons_total > 0 and lessons_done = lessons_total)`;
  - `(met_objectives is null) = (objectives_total = 0)`;
  - `lessons_done_at` só com `did_lessons`.

`0010_assignments_rls` (no molde da `0006_courtesies_rls.sql`), nas três tabelas:
- `ENABLE` e `FORCE ROW LEVEL SECURITY`;
- `<tabela>_tenant_isolation` (USING e WITH CHECK pelo `app.institution_id`) e `<tabela>_staff_all`.

Permissões do espaço (a equipe já tem tudo pelo `ALTER DEFAULT PRIVILEGES` da `0001`):
- `assignments`: `SELECT, INSERT, UPDATE`;
- `assignment_recipients`: `SELECT, INSERT`;
- `assignment_results`: `SELECT` (só o sistema grava resultado, pelo papel da equipe; a instituição não consegue forjar um resultado);
- `DELETE` em nenhuma.

---

## 8. Serviços

### 8.1 Members

- **Domínio:**
  - `domain/lesson-sets/lesson-set.ts`: os erros `LessonSetNotFoundError`, `LessonSetInvalidError`, `LessonSetStateError`, `LessonEvidenceInvalidError`;
  - as portas `domain/ports/lesson-set-repository.port.ts` e `lesson-evidence-reader.port.ts`.
- **Aplicação:**
  - `application/lesson-sets/lesson-set-admin.service.ts`: CRUD, publicar e arquivar com a régua do core, as aulas do curso certo, os avisos e as habilidades;
  - `lesson-set-catalog.service.ts`: as leituras internas, só os usáveis;
  - `lesson-evidence.service.ts`: o pedido pela régua do core e a resposta montada pela função pura `buildLessonEvidence(rows, request)`, em `domain/lesson-sets/lesson-evidence.ts`, testável sem banco.
- **Infraestrutura:**
  - `infrastructure/persistence/drizzle/lesson-set.repository.ts`;
  - `lesson-evidence.repository.ts` (as seis leituras da 3.3, todas `select`);
  - `schema.ts` com as duas tabelas e a migration.
- **HTTP:** `routes/lesson-sets.routes.ts` (2.6), os corpos em `dtos.ts`, os erros em `error-handler.ts`, `server.ts` e `composition-root.ts`. Sem os repositórios montados, as rotas respondem 424, como `skills/coverage` (`admin.routes.ts:268-285`).
- **Testes:** os falsos em memória `tests/fakes/lesson-sets-in-memory.ts`.

### 8.2 Instituições

- **Domínio** (`src/domain/assignment.ts`, novo):
  - as portas `AssignmentTenantRepository` (o espaço, `withInstitution`, SEM filtro de `institution_id`: quem filtra é a política) e `AssignmentSystemRepository` (o ciclo, o Admin e a gravação do resultado, `withStaff`; ⚠️ toda consulta dele filtra por `institution_id` ou pelo id da tarefa, que é filtro de AUTORIZAÇÃO);
  - `ActiveStudentsReader`;
  - os erros da 4.8.
- **Repositório** (`infrastructure/persistence/drizzle/assignment.repository.ts`, novo):
  - `create`, `pass`, `patch`, `end`;
  - `findForActor` (tarefa + destinatários + a inscrição de cada um: ativo, nome, ano);
  - `listForActor`, `assignableChildren`;
  - `pendingDue`, `pendingEnded`, `lateOpen`;
  - `recordResults` (`on conflict do nothing`), `markRecorded`, `updateLate`, `close`, `adminList`.
  - ⚠️ Dentro do `sql` cru o drizzle escreve as colunas sem a tabela: nos subselects com `enrollments`, escreva os nomes (lição do lote 17, CLAUDE.md do serviço).
- **Serviço** (`application/institution-assignment.service.ts`, novo): `options`, `list`, `create`, `get`, `patch`, `pass`, `end`, `recordNow(assignmentId)` (melhor esforço depois do `end`), `runCycle` e `adminView`.
- **Ciclo:** `application/assignment-cycle.ts` (novo); o lock e a chave em `session-advisory-lock.ts`.
- **Cliente da borda** (`gateway.client.ts`, com a mesma assinatura HMAC; o GET com a query fora do caminho assinado, `:108`):
  - `lessonSets()` → `GET /members/internal/lesson-sets`;
  - `lessonSet(id)` → `GET /members/internal/lesson-sets/:id`;
  - `lessonEvidence(input)` → `POST /members/internal/lesson-evidence`.
  - O cliente nulo responde `unavailable`.
- **Identidade:** `assignmentActor` em `interfaces/http/auth.ts`.
- **Rotas:** `assignment.routes.ts` (novo) e a rota da equipe em `admin.routes.ts`, montadas no `server.ts` com o `assignmentEnvelope`.
- **Env:** `ASSIGNMENT_CYCLE_INTERVAL_MS` (inteiro ≥ 0, padrão 300000).
- **Ligação:** `composition-root.ts`; o ciclo sobe e para junto com os outros dois.

---

## 9. Borda

**Config real** (`gateway.config.ts`, molde de `members-admin-courses-read|write`, `:4142-4182`):

| id | Método e caminho | Auth | Limite | Outros |
|---|---|---|---|---|
| `members-admin-lesson-sets-read` | GET `/members/admin/lesson-sets/*` | jwt, `TEAM_ROLES` | 300/min | `membersInternalTransforms` |
| `members-admin-lesson-sets-write` | POST, PATCH, DELETE `/members/admin/lesson-sets/*` | jwt, `TEAM_ADMIN_ROLES` | 120/min | `membersInternalTransforms`, 64 KB, `audit: {}` |

O curinga cobre também a lista e a criação (cauda vazia), como os de autoria.

**Módulo das instituições** (`institutions-routes.ts`; sem `INSTITUTIONS_URL`, nada disso existe):

| id | Método e caminho | Molde | Outros |
|---|---|---|---|
| `institutions-space-assignments-options` | GET `/institutions/space/:institutionId/assignments/options` | `espaco` (`:143-149`) | `timeoutMs: 15_000` (chama o members) |
| `institutions-space-assignments-list` | GET `/institutions/space/:institutionId/assignments` | `espaco` | |
| `institutions-space-assignment-get` | GET `…/assignments/:assignmentId` | `espaco` | `timeoutMs: 15_000` |
| `institutions-space-assignment-create` | POST `…/assignments` | `escritaDoEspaco` (`:150-156`) | 8 KB, 20/min, `timeoutMs: 20_000` (auth e members) |
| `institutions-space-assignment-update` | PATCH `…/assignments/:assignmentId` | `escritaDoEspaco` | 4 KB |
| `institutions-space-assignment-pass` | POST `…/assignments/:assignmentId/pass` | `escritaDoEspaco` | `timeoutMs: 20_000` |
| `institutions-space-assignment-end` | POST `…/assignments/:assignmentId/end` | `escritaDoEspaco` | `timeoutMs: 20_000` (grava o resultado) |
| `institutions-admin-assignments-get` | GET `/institutions/admin/institutions/:id/assignments` | `leituraDaEquipe` | |
| `members-internal-lesson-sets-list` | GET `/members/internal/lesson-sets` | HMAC só `institutions`, `membersTransforms`, como o `members-internal-code-plan-payers` (`:456-470`) | 300/min por principal |
| `members-internal-lesson-set-get` | GET `/members/internal/lesson-sets/:id` | idem | 300/min |
| `members-internal-lesson-evidence` | POST `/members/internal/lesson-evidence` | idem | 16 KB, 600/min por principal (o agregado do serviço), `timeoutMs: 10_000` |

- **`INSTITUTIONS_CONSUMER_ROUTE_IDS`** (`:28-39`) ganha `members-internal-lesson-sets-list`, `members-internal-lesson-set-get` e `members-internal-lesson-evidence`.
- **`kids-access-policy.ts` não muda.** O aluno e o responsável não alcançam `/institutions/space/*` (a regra do responsável só casa `/institutions/enrollments…`), e os segmentos `admin` e `internal` são sempre negados. O teste confere.
- **Colisões a cobrir no `route-registry.test.ts`:**
  - `…/assignments/options` com `…/assignments/:assignmentId` (o literal vence);
  - `/members/internal/lesson-sets` com `/:id` e com `/members/internal/lesson-evidence`;
  - `/members/admin/lesson-sets/*` com os outros curingas do admin do members;
  - `/institutions/admin/institutions/:id/assignments` com os irmãos (`courtesy`, `mural`, `people`).

---

## 10. Admin

- **Menu** (`components/admin/nav.ts:110-144`): "Conjuntos" (`/admin/conjuntos`, ícone `Layers`) logo antes de "Mapa de habilidades".
- **Tela** `src/app/admin/conjuntos/`:
  - `page.tsx` (molde de `mapa-de-habilidades/page.tsx`);
  - `lesson-sets-client.tsx` (lista e filtros);
  - `lesson-set-form.tsx` (criar e editar, com as ações de estado).
  - Textos na 12.1, todos do core.
- **BFF** (molde de `api/members/skills/marcacao/route.ts:1-11`, com `forwardUpstream`):
  - `src/app/api/members/lesson-sets/route.ts` (GET, POST);
  - `[id]/route.ts` (GET, PATCH, DELETE; id fora do uuid = 404 sem ir ao gateway);
  - `courses/route.ts` (GET);
  - as funções em `src/server/members.ts` (`listLessonSets`, `getLessonSet`, `listLessonSetCourses`, `createLessonSet`, `updateLessonSet`, `deleteLessonSet`). Os corpos são remontados só com os campos do contrato.
  - As frases dos erros moram em `src/lib/lesson-sets.ts`.
- **Página da instituição** (`instituicoes/[id]/institution-detail-client.tsx`): o bloco novo `institution-assignments.tsx` ("Tarefas e planos"), só leitura, depois do "Mural".
  - BFF `src/app/api/admin/institutions/[id]/assignments/route.ts` (GET) e `getInstitutionAssignments` em `src/server/institutions.ts`.
  - Sem nomes de crianças, sem objetivo do plano e sem fatos (regra adotada 86).
- ⚠️ Os doubles do `forwardUpstream` nos testes seguem o real (incidente do lote 12, `mock.module` vaza entre arquivos).
- ⚠️ Nenhuma pasta pode se chamar `coverage` (o `.gitignore` da raiz).

---

## 11. Quem vê o quê, agora e depois (regra adotada 86)

| Quem | Agora (Lote 18) | Depois |
|---|---|---|
| Criança | Nada novo | A tarefa no Início, a tela da tarefa e o plano no Início, com a origem escrita (C2, C3, C5: 25; `Modelo.txt:196`). O plano no computador da clínica (21) |
| Pais | Nada novo | O plano combinado e o que a clínica vê (B10: 19). "Tarefa da escola: fez 2 das 3 aulas" no Início dos pais e na página do filho (25) |
| Professor, gestão e coordenação da escola | A API do espaço (4.7), sem tela; na staging, pela API com um vínculo de teste | Sala do professor e turmas (D2: 24); Nova tarefa e Resultado (D3, D4: 25) |
| Profissional | A API do espaço, sem tela | Combinar o plano, crianças que atende e ficha da criança (E3, E4: 19) |
| Coordenação da clínica e da parceira | A lista restrita, pela API | O Início da coordenação (E2: 19) |
| Equipe do Sistema Zero | A tela "Conjuntos"; o bloco "Tarefas e planos" da instituição, sem nomes nem fatos | A entrada no espaço com motivo mostrando o espaço de verdade (19) |

O plano no Início da criança (C5) é do Lote 25, na Fase 3. A primeira clínica começa em março (Fase 2): até lá a criança não vê o plano, só o profissional e a família (Lote 19). Vale a Helena decidir se o cartão do plano no Início entra antes (seção 17).

---

## 12. Textos

As frases moram no core, com testes de cópia: nenhuma frase usa artigo ou pronome para a criança, e nenhuma usa travessão nem a palavra Kids. O vocabulário é o da regra 16: "conjunto de aulas", "plano combinado", "parte", nunca "etapa".

### 12.1 Admin, Conjuntos

- Título: "Conjuntos de aulas". Subtítulo: "Grupos de aulas de um curso, montados pela equipe. Na escola viram tarefa; na clínica e no projeto, plano combinado."
- Botão "Novo conjunto". Campos: "Curso", "Aulas" ("Aula 1 · A nave se move"; despublicada: "fora do ar"), "Nome", "Descrição (opcional)", "Encontros com a turma (opcional)".
- Estados (`LESSON_SET_STATUS_LABELS`): "Rascunho", "Em uso", "Arquivado". Ações: "Publicar", "Arquivar", "Voltar a usar", "Apagar o rascunho".
- Resumo (`lessonSetSummary`):
  - turma: "3 aulas gravadas, para cerca de 2 encontros com a turma. Pratica pensar em passos e testar e corrigir.";
  - família: "3 aulas gravadas. Pratica pensar em passos e persistir.";
  - sem marcação: "As aulas ainda não têm habilidades marcadas."
- Avisos (`lessonSetIssueText`):
  - "Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.";
  - "O curso deste conjunto não está publicado.";
  - "Escolha pelo menos uma aula."
- Nota (`LESSON_SET_EDIT_NOTE`): "Mudar o conjunto não muda as tarefas e os planos que já existem."
- Recusas da régua: "Escreva o nome do conjunto, com 3 a 120 caracteres."; "Um conjunto tem de 1 a 12 aulas."; "As aulas precisam ser do curso escolhido."; "Escolha um curso gravado para crianças."; "Os encontros vão de 1 a 20."

### 12.2 Admin, bloco "Tarefas e planos"

- Vazio: "Nenhuma tarefa ou plano combinado ainda."
- Linha: "Tarefa · Nave Contra Asteroides, aulas 1 a 3 · 28 crianças · de 3 a 14 de setembro · Em andamento"; no plano: "Plano combinado · A Chave do Farol, aulas 1 a 3 · 1 criança · Em andamento".
- Rodapé: "A equipe vê só a lista. O andamento de cada criança fica com quem passou a tarefa e com a família."

### 12.3 Recusas do motor (`ASSIGNMENT_INVALID`)

- "Escolha um conjunto de aulas."
- "Escolha pelo menos uma criança."
- "Uma tarefa vai para no máximo 60 crianças."
- "O plano combinado é de uma criança só."
- "A data precisa estar entre hoje e daqui a um ano."
- "A entrega precisa ser no dia do começo ou depois."
- "O plano combinado não tem prazo de entrega nem nota."
- "Escreva o objetivo nas palavras da família, com 3 a 120 caracteres."
- "O ritmo vai de 1 a 7 aulas por semana."
- "Escolha até três habilidades."
- "Esta criança não está entre as que você acompanha aqui."

### 12.4 O andamento (para as telas seguintes, já com testes)

- **Fases** (`ASSIGNMENT_PHASE_LABELS`): "Rascunho", "Agendada", "Em andamento", "Prazo encerrado", "Encerrada".
- **Progresso** (`assignmentProgressSentence`): "2 de 3 aulas feitas."; no plano com ritmo: "2 de 2 aulas feitas nesta semana."; sem aula no ar: "As aulas desta tarefa saíram do ar."
- **Situação** (`assignmentSituationText`, D4):
  - "Concluiu no prazo";
  - "Concluiu com atraso";
  - "Concluiu" (sem prazo);
  - "Já tinha feito, em agosto". A D4 diz "Fez em casa"; a plataforma não sabe onde foi feito;
  - "Fazendo a aula 3";
  - "Ainda não começou";
  - "Fora do ar".
- **Sem o members** (`ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE`): "Não foi possível ler o andamento agora."

---

## 13. Riscos e como cada um fecha

1. **Vazar evidência de criança de outra instituição.**
   - Os destinatários só saem de inscrições lidas pelo espaço (política de linha, FORCE). As FKs compostas impedem que uma linha de A aponte para a tarefa ou a inscrição de B.
   - O members só responde ao consumidor `institutions` (HMAC, `allowedRouteIds`, `x-consumer-id` e o token interno) e só sobre os perfis pedidos.
   - A instituição pede só os perfis ativos daquela tarefa.
   - Nunca saem o projeto, as respostas ou as regras (3.5).
   - A bateria prova caminho por caminho (15.4).
2. **Resultado gravado duas vezes, ou diferente em cada réplica.**
   - Lock de sessão.
   - PK `(assignment_id, profile_id)` com `ON CONFLICT DO NOTHING`.
   - `results_recorded_at` marcado só se ainda nulo.
   - O corte `until = due_at` torna a leitura determinística (as evidências só ganham linhas). Repetir ou atrasar dá o mesmo resultado.
3. **Aula que muda depois de a tarefa existir.**
   - A tarefa guarda as aulas do momento. A aula fora do ar sai da conta, em vez de travar a criança.
   - Os objetivos vêm da estrutura de agora, e o cumprido continua cumprido.
   - Mudar o conjunto não mexe no que já foi passado (2.4).
4. **Cursos gravados que não podem quebrar.**
   - Nenhum campo novo de manifesto; nenhuma tabela de hoje alterada.
   - As FKs novas são em cascata, e os fluxos de apagar, sincronizar e publicar curso não ganham recusa nova.
   - As leituras usam índices que já existem.
   - Os testes de importação de Cadê, Chave e Ilha do Farol não mudam.
5. **XP, posto e conquistas.** Leitura só `select`; o teste de banco confere que o ledger e as conquistas não mudam depois das leituras (15.2).
6. **O members fora.** O andamento sai sem os fatos, com recado; criar responde 502; o ciclo repete e alerta da 3ª falha.
7. **Carga.**
   - No máximo 60 perfis e 12 aulas por chamada; seis consultas com índice, agregadas no SQL.
   - O limite da borda é do agregado do serviço (600/min).
   - O ciclo grava até 50 tarefas por volta.
8. **Revelar o atendimento ou o que a família escreveu.**
   - A coordenação e a equipe não veem fatos nem o objetivo do plano.
   - O objetivo é texto curto, sem campo de diagnóstico.
   - A evidência não diz onde nem por que a criança fez a aula (a autorização da inscrição já cobre "as aulas desse plano", `Tela-CodigoInst.txt:41`).
9. **Ordem de deploy.** 0.6: cada metade nova com a outra antiga falha fechada.
10. **A árvore local sem a `0179`.** 0.2: gerar a migration fora dela colide a numeração.

---

## 14. Divisão para implementar

Duas rodadas, sem arquivos em comum entre os agentes da mesma rodada:
1. **Core sozinho** (14.3), com os testes.
2. Em paralelo:
   - **Agente A:** members, institutions e api-gateway;
   - **Agente B:** Admin.

O A não mexe em app; o B não mexe em serviço. Os dois falam pelas rotas das seções 2.6, 4.7 e 9 e pelos tipos abaixo.

### 14.1 Agente A

- **members:**
  - `schema.ts`, migration `0180` com o snapshot e o journal (na árvore com a `0179`);
  - `domain/lesson-sets/{lesson-set,lesson-evidence}.ts`, `domain/ports/{lesson-set-repository,lesson-evidence-reader}.port.ts`;
  - `application/lesson-sets/{lesson-set-admin,lesson-set-catalog,lesson-evidence}.service.ts`;
  - `infrastructure/persistence/drizzle/{lesson-set,lesson-evidence}.repository.ts`;
  - `interfaces/http/routes/lesson-sets.routes.ts`, `interfaces/http/{dtos,error-handler,server}.ts`, `composition-root.ts`;
  - os falsos e o `helpers.ts` dos testes, os testes da 15.2 e o `CLAUDE.md`.
- **institutions:**
  - `schema.ts`, migrations `0009` e `0010` com o snapshot e o journal;
  - `domain/assignment.ts`, `domain/invitation.ts` (a interface do cliente);
  - `application/{institution-assignment.service,assignment-cycle}.ts`;
  - `infrastructure/persistence/drizzle/{assignment.repository,session-advisory-lock}.ts`, `infrastructure/gateways/gateway.client.ts`, `infrastructure/config/env.ts`;
  - `interfaces/http/{assignment.routes.ts (novo),admin.routes.ts,auth.ts,server.ts}`, `composition-root.ts`;
  - os falsos, os testes da 15.3 e 15.4 e o `CLAUDE.md`.
- **api-gateway:** `gateway.config.ts`, `src/infrastructure/config/institutions-routes.ts`, os testes da 15.5 e o `CLAUDE.md`.

### 14.2 Agente B

- **Admin:**
  - `src/components/admin/nav.ts`;
  - `src/app/admin/conjuntos/{page,lesson-sets-client,lesson-set-form}.tsx`;
  - `src/app/api/members/lesson-sets/{route.ts,[id]/route.ts,courses/route.ts}`;
  - `src/server/members.ts`, `src/lib/lesson-sets.ts`;
  - `src/app/admin/instituicoes/[id]/{institution-assignments.tsx (novo),institution-detail-client.tsx}`;
  - `src/app/api/admin/institutions/[id]/assignments/route.ts`, `src/server/institutions.ts`;
  - os testes da 15.6 e o `CLAUDE.md`.

### 14.3 A interface exata

**`@sistemazero/core/lesson-sets`** (subpath NOVO, `src/lesson-sets/index.ts`, registrado no `exports` do `package.json`).
- Sem zod: o Admin importa valores no navegador.
- Importa só `../skills` e, como TIPO, `LessonSection` de `../learning`.

```ts
export const LESSON_SET_STATUSES = ['rascunho', 'publicado', 'arquivado'] as const
export type LessonSetStatus = (typeof LESSON_SET_STATUSES)[number]
export const LESSON_SET_STATUS_LABELS: Readonly<Record<LessonSetStatus, string>> // Rascunho | Em uso | Arquivado
export const LESSON_SET_MAX_LESSONS = 12
export const LESSON_SET_TITLE_MIN = 3
export const LESSON_SET_TITLE_MAX = 120
export const LESSON_SET_DESCRIPTION_MAX = 300
export const LESSON_SET_MEETINGS_MAX = 20
export const LESSON_SET_ISSUES = ['sem-aulas', 'aula-fora-do-ar', 'curso-fora-do-ar'] as const
export type LessonSetIssue = (typeof LESSON_SET_ISSUES)[number]
export const LESSON_SET_EDIT_NOTE: string

export interface LessonSetLessonView { id: string; number: number | null; title: string; available: boolean }
export interface LessonSetView {
  id: string
  course: { id: string; title: string; slug: string; status: 'draft' | 'published' | 'archived' }
  title: string
  description: string | null
  meetings: number | null
  status: LessonSetStatus
  lessons: LessonSetLessonView[]
  skills: SkillId[]
  issues: LessonSetIssue[]
  usable: boolean
  createdAt: string
  updatedAt: string
}
export interface LessonSetCourseOption {
  id: string
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  lessons: LessonSetLessonView[]
}
export interface CreateLessonSetInput {
  courseId: string
  title: string
  description?: string | null
  meetings?: number | null
  lessonIds: string[]
}
export interface UpdateLessonSetInput {
  title?: string
  description?: string | null
  meetings?: number | null
  lessonIds?: string[]
  status?: LessonSetStatus
}
export function parseLessonSetInput(
  input: unknown,
  mode: 'create' | 'update',
): { ok: true; value: CreateLessonSetInput | UpdateLessonSetInput } | { ok: false; issue: string }
/** rascunho→publicado, publicado→arquivado, arquivado→publicado; o resto devolve a frase. */
export function lessonSetStatusTransitionIssue(from: LessonSetStatus, to: LessonSetStatus): string | null
/** "Nave Contra Asteroides, aulas 1 a 3" | ", aula 2" | ", aulas 1, 3 e 5". */
export function lessonSetSuggestedTitle(courseTitle: string, numbers: readonly number[]): string
/** As até `max` habilidades mais marcadas nas partes e objetivos (empate: a ordem de SKILL_IDS). */
export function lessonSetSkills(
  lessons: readonly { sections: readonly LessonSection[] | null }[],
  max?: number,
): SkillId[]
export function lessonSetSummary(
  set: { lessons: number; meetings: number | null; skills: readonly SkillId[] },
  audience: 'turma' | 'familia',
): string
export function lessonSetIssueText(issue: LessonSetIssue): string

/** O que o `institutions` lê para escolher e para tirar o retrato. */
export interface LessonSetOption {
  id: string
  title: string
  description: string | null
  meetings: number | null
  course: { id: string; title: string; slug: string }
  lessons: { id: string; number: number | null; title: string }[]
  skills: SkillId[]
}

// Evidências (members → institutions)
export const LESSON_EVIDENCE_MAX_PROFILES = 60
export const LESSON_EVIDENCE_MAX_LESSONS = 12
export interface LessonEvidenceRequest {
  institutionId: string
  lessonIds: string[]
  profileIds: string[]
  until?: string
}
/** Recusa repetido, fora do teto, uuid torto; `until` ausente ou no futuro vira `now`. */
export function parseLessonEvidenceRequest(
  input: unknown,
  now: Date,
): (Required<LessonEvidenceRequest>) | null
export interface LessonEvidenceObjective { sectionId: string; checkId: string; label: string; optional: boolean }
export interface LessonEvidenceLesson {
  lessonId: string
  title: string | null
  available: boolean
  objectives: LessonEvidenceObjective[]
  quizzes: number
}
export interface ProfileObjectiveEvidence {
  sectionId: string
  checkId: string
  passedAt: string | null
  /** Verificações da parte até o primeiro cumprido, inclusive; sem cumprir, todas. */
  tries: number
}
export interface ProfileLessonEvidence {
  lessonId: string
  opened: boolean
  completedAt: string | null
  verifications: number
  lastVerificationAt: string | null
  objectives: ProfileObjectiveEvidence[]
  quiz: { passed: number; scoreSum: number; attempts: number; passedAt: string | null }
}
export interface ProfileEvidence { profileId: string; lessons: ProfileLessonEvidence[] }
export interface LessonEvidenceResponse {
  until: string
  lessons: LessonEvidenceLesson[]
  profiles: ProfileEvidence[]
}
/** A guarda do fio do lado do `institutions` (perfis só os pedidos; aulas na ordem pedida). */
export function parseLessonEvidenceResponse(
  input: unknown,
  request: Pick<LessonEvidenceRequest, 'lessonIds' | 'profileIds'>,
): LessonEvidenceResponse | null
```

**`@sistemazero/core/institutions`** (arquivo novo `src/institutions/assignments.ts`, reexportado no FIM do `index.ts`).
- ⚠️ É o mesmo ciclo do `walls.ts` (CLAUDE.md do core): valores do `./index` só dentro das funções; as constantes daqui são literais.
- Importa `../lesson-sets` (tipos e constantes), `../skills` e `../time`. Sem zod.

```ts
export const ASSIGNMENT_KINDS = ['tarefa', 'plano'] as const
export type AssignmentKind = (typeof ASSIGNMENT_KINDS)[number]
export const ASSIGNMENT_KIND_LABELS: Readonly<Record<AssignmentKind, string>> // Tarefa | Plano combinado
export function assignmentKindFor(kind: InstitutionKind): AssignmentKind // escola → tarefa
export const ASSIGNMENT_STATUSES = ['rascunho', 'ativa', 'encerrada'] as const
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]
export const ASSIGNMENT_END_REASONS = ['encerrada', 'descartada'] as const
export type AssignmentEndReason = (typeof ASSIGNMENT_END_REASONS)[number]
export const ASSIGNMENT_PHASES = ['rascunho', 'agendada', 'em_andamento', 'prazo_encerrado', 'encerrada'] as const
export type AssignmentPhase = (typeof ASSIGNMENT_PHASES)[number]
export const ASSIGNMENT_PHASE_LABELS: Readonly<Record<AssignmentPhase, string>>
export function assignmentPhase(
  a: { status: AssignmentStatus; startsAt: string | null; dueAt: string | null },
  now: Date,
): AssignmentPhase

export const ASSIGNMENT_MAX_RECIPIENTS = 60
export const ASSIGNMENT_OBJECTIVE_MIN = 3
export const ASSIGNMENT_OBJECTIVE_MAX = 120
export const ASSIGNMENT_WEEKLY_LESSONS_MAX = 7
export const ASSIGNMENT_FOCUS_SKILLS_MAX = 3
export const ASSIGNMENT_LATE_WINDOW_DAYS = 30
export const ASSIGNMENT_HORIZON_DAYS = 366
export const ASSIGNMENT_CHILDREN_LIST_MAX = 500

export interface AssignmentAccess { create: boolean; scope: 'todas' | 'proprias' | 'atendidas'; facts: boolean }
/** A tabela da 4.2; `null` = sem acesso (aluno, papel de outro tipo). */
export function assignmentAccessFor(kind: InstitutionKind, role: InstitutionLinkRole): AssignmentAccess | null
/** Escola com `grade` nos modos. */
export function assignmentGradingAllowed(i: { kind: InstitutionKind; contractModes: readonly InstitutionContractMode[] }): boolean

/** 00:00 de São Paulo do dia (o começo). */
export function assignmentDayStart(day: string): Date
/** 00:00 de São Paulo do dia SEGUINTE (o prazo vale o dia inteiro; exclusivo). */
export function assignmentDueAt(day: string): Date
/** Segunda-feira 00:00 de São Paulo da semana de `now`. */
export function assignmentWeekStart(now: Date): Date

export interface AssignmentInput {
  requestId?: string
  lessonSetId: string
  profileIds: string[]
  pass: boolean
  startsOn?: string | null
  dueOn?: string | null
  acceptLate?: boolean
  grading?: boolean
  objective?: string | null
  weeklyLessons?: number | null
  reviewOn?: string | null
  focusSkills?: SkillId[]
}
export type AssignmentPatch = Partial<Omit<AssignmentInput, 'requestId' | 'pass'>>
export interface NormalizedAssignment {
  requestId: string | null
  lessonSetId: string
  profileIds: string[]
  pass: boolean
  /** null = no rascunho sem data, ou "ao passar". */
  startsAt: Date | null
  dueAt: Date | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  focusSkills: SkillId[]
}
export function parseAssignmentInput(
  input: unknown,
  ctx: { kind: AssignmentKind; gradingAllowed: boolean; now: Date },
): { ok: true; value: NormalizedAssignment } | { ok: false; issue: string }
export function parseAssignmentPatch(
  input: unknown,
  ctx: {
    kind: AssignmentKind
    status: AssignmentStatus
    resultsRecorded: boolean
    currentDueAt: Date | null
    gradingAllowed: boolean
    now: Date
  },
): { ok: true; value: Partial<NormalizedAssignment> } | { ok: false; issue: string; state?: true }

export interface AssignmentLessonRef { id: string; number: number | null; title: string }
export interface AssignmentRecipientFacts {
  lessonsTotal: number
  lessonsDone: number
  lessonsDoneAt: string | null
  objectivesTotal: number
  objectivesPassed: number
  objectivesMetAt: string | null
  quizzesTotal: number
  quizzesPassed: number
  quizBestScore: number | null
  verifications: number
  didLessons: boolean
  metObjectives: boolean | null
  onTime: boolean | null
  doneBeforeStart: boolean
  currentLessonId: string | null
  opened: boolean
  lessonsThisWeek: number
}
/** Só as aulas no ar contam (5.1, 5.2). Puro: o ciclo e o detalhe usam a mesma. */
export function assignmentRecipientFacts(input: {
  lessons: readonly AssignmentLessonRef[]
  evidence: LessonEvidenceResponse
  profileId: string
  startsAt: Date
  dueAt: Date | null
  until: Date
  weekStart: Date
}): AssignmentRecipientFacts
/** 5.6: `null` sem nota ou sem nada que a plataforma confira. */
export function assignmentGrade(
  facts: Pick<AssignmentRecipientFacts, 'objectivesTotal' | 'objectivesPassed' | 'quizzesTotal' | 'quizBestScore'>,
  grading: boolean,
): number | null
/** Na criação: o conjunto tem objetivo ou quiz para a nota? */
export function lessonSetGradable(lessons: readonly LessonEvidenceLesson[]): boolean

export const ASSIGNMENT_SITUATIONS = [
  'concluiu_no_prazo', 'concluiu_com_atraso', 'concluiu', 'ja_tinha_feito', 'fazendo', 'nao_comecou', 'fora_do_ar',
] as const
export type AssignmentSituation = (typeof ASSIGNMENT_SITUATIONS)[number]
export function assignmentSituation(facts: AssignmentRecipientFacts, a: { dueAt: string | null }): AssignmentSituation
export function assignmentSituationText(
  situation: AssignmentSituation,
  facts: AssignmentRecipientFacts,
  lessons: readonly AssignmentLessonRef[],
): string
export function assignmentProgressSentence(
  facts: AssignmentRecipientFacts,
  a: { kind: AssignmentKind; weeklyLessons: number | null },
): string
export const ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE = 'Não foi possível ler o andamento agora.'

export interface AssignmentResultView {
  recordedAt: string
  cutoffAt: string
  updatedAt: string
  lessonsTotal: number
  lessonsDone: number
  lessonsDoneAt: string | null
  objectivesTotal: number
  objectivesPassed: number
  objectivesMetAt: string | null
  quizzesTotal: number
  quizzesPassed: number
  quizBestScore: number | null
  verifications: number
  didLessons: boolean
  metObjectives: boolean | null
  onTime: boolean | null
  doneBeforeStart: boolean
  grade: number | null
}
export interface AssignmentLessonProgress {
  lesson: AssignmentLessonRef
  available: boolean
  completedAt: string | null
  verifications: number
  lastVerificationAt: string | null
  objectives: (LessonEvidenceObjective & { passedAt: string | null; tries: number })[]
  quiz: { total: number; passed: number; passedAt: string | null }
}
export interface AssignmentRecipientView {
  profileId: string
  childName: string
  grade: InstitutionGrade | null
  active: boolean
  facts: AssignmentRecipientFacts | null
  result: AssignmentResultView | null
  lessons?: AssignmentLessonProgress[]
}
export interface AssignmentView {
  id: string
  kind: AssignmentKind
  status: AssignmentStatus
  phase: AssignmentPhase
  lessonSet: { id: string; title: string }
  course: { id: string; title: string }
  lessons: AssignmentLessonRef[]
  startsAt: string | null
  dueAt: string | null
  acceptLate: boolean
  grading: boolean
  objective: string | null
  weeklyLessons: number | null
  reviewOn: string | null
  reviewDue: boolean
  focusSkills: SkillId[]
  createdBy: { name: string | null; role: InstitutionStaffRole }
  createdAt: string
  passedAt: string | null
  endedAt: string | null
  resultsRecordedAt: string | null
  closedAt: string | null
  recipientsCount: number
}
export interface AssignmentDetailView extends AssignmentView {
  recipients: AssignmentRecipientView[]
  progressUnavailable: boolean
  /** Ids das aulas do retrato que estão fora do ar agora. */
  lessonsOffline: string[]
}
export interface AssignmentSummaryView extends AssignmentView {
  restricted: boolean
  recipients: { profileId: string; childName: string; active: boolean }[]
  /** Quantas fizeram as aulas e cumpriram os objetivos (do resultado ou da última leitura); null sem fatos. */
  done: number | null
}
/** A forma da coordenação da clínica e da parceira: sem conjunto, aulas, objetivo, ritmo, habilidades e fatos. */
export function restrictAssignmentSummary(view: AssignmentSummaryView): AssignmentSummaryView
export interface AssignableChildView {
  profileId: string
  name: string
  grade: InstitutionGrade | null
  openPlanId: string | null
}
export interface AssignmentOptionsView {
  kind: AssignmentKind
  lessonSets: LessonSetOption[]
  children: AssignableChildView[]
  gradingAllowed: boolean
}
export interface InstitutionAssignmentsAdminView {
  counts: Record<AssignmentPhase, number>
  items: {
    id: string
    kind: AssignmentKind
    lessonSetTitle: string
    recipients: number
    phase: AssignmentPhase
    startsAt: string | null
    dueAt: string | null
    resultsRecordedAt: string | null
    createdByRole: InstitutionStaffRole
  }[]
}
export function assignmentAdminRowText(item: InstitutionAssignmentsAdminView['items'][number]): string
export const ASSIGNMENT_ADMIN_FOOTNOTE: string
```

**Members (formatos)**
```ts
// GET    /members/admin/lesson-sets?courseId=&status= → { sets: LessonSetView[] }
// GET    /members/admin/lesson-sets/courses           → { courses: LessonSetCourseOption[] }
// GET    /members/admin/lesson-sets/:id               → { set: LessonSetView }
// POST   /members/admin/lesson-sets   CreateLessonSetInput → 201 { set: LessonSetView }
// PATCH  /members/admin/lesson-sets/:id UpdateLessonSetInput → { set: LessonSetView }
// DELETE /members/admin/lesson-sets/:id → 204
// GET    /members/internal/lesson-sets      → { sets: LessonSetOption[] }
// GET    /members/internal/lesson-sets/:id  → { set: LessonSetOption; usable: boolean }
// POST   /members/internal/lesson-evidence LessonEvidenceRequest → LessonEvidenceResponse
```

**Instituições (formatos)**
```ts
// GET   /institutions/space/:institutionId/assignments/options → AssignmentOptionsView
// GET   /institutions/space/:institutionId/assignments?state=abertas|encerradas → { items: AssignmentSummaryView[] }
// POST  /institutions/space/:institutionId/assignments AssignmentInput → 201|200 { assignment: AssignmentView }
// GET   /institutions/space/:institutionId/assignments/:assignmentId?profileId= → AssignmentDetailView
// PATCH /institutions/space/:institutionId/assignments/:assignmentId AssignmentPatch → { assignment: AssignmentView }
// POST  /institutions/space/:institutionId/assignments/:assignmentId/pass {} → { assignment: AssignmentView }
// POST  /institutions/space/:institutionId/assignments/:assignmentId/end  {} → { assignment: AssignmentView }
// GET   /institutions/admin/institutions/:id/assignments → InstitutionAssignmentsAdminView
```

**Admin (BFF)**
```ts
// GET|POST         /api/members/lesson-sets
// GET|PATCH|DELETE /api/members/lesson-sets/:id
// GET              /api/members/lesson-sets/courses
// GET              /api/admin/institutions/:id/assignments
```

---

## 15. Testes

Todos sem `.env`. Os de banco só rodam com a variável `*_TEST_DATABASE_URL` do pacote, num Postgres descartável; pulado não prova o SQL.

### 15.1 Core

`tests/lesson-sets.test.ts`:
- a régua do conjunto (nome, aulas repetidas, acima de 12, encontros);
- as transições de estado;
- o nome sugerido (seguidas, uma, salteadas);
- as habilidades (contagem, empate, sem marcação);
- o resumo (turma, família);
- `parseLessonEvidenceRequest` (repetido, teto, uuid torto, `until` no futuro);
- `parseLessonEvidenceResponse` (perfil não pedido, aula fora de ordem, campo a mais ignorado).

`tests/institution-assignments.test.ts`:
- o tipo pela instituição; a tabela de acesso inteira;
- a nota só na escola com grade;
- as datas: o fim do dia, a virada da meia-noite e o horário de verão de São Paulo pela base de fusos, a segunda-feira;
- `parseAssignmentInput`: cada frase da 12.3, o plano sem prazo e sem nota, a tarefa sem objetivo, o rascunho sem crianças, passar sem crianças;
- `parseAssignmentPatch`: a tabela da 4.6;
- `assignmentRecipientFacts`:
  - feito antes do começo;
  - aula fora do ar fora da conta;
  - todas fora do ar;
  - sem objetivos (`null`);
  - no prazo e com atraso;
  - evidência depois do corte ignorada;
  - a semana;
  - a aula da vez;
- `assignmentGrade`: 7+3, sem quiz, sem objetivo, nenhum dos dois, arredondamento;
- as situações e as frases, sem pronome para a criança, sem travessão e sem "Kids";
- `restrictAssignmentSummary` tira tudo o que a 4.2 manda.

### 15.2 Members

- `tests/integration/lesson-sets-admin.test.ts`:
  - criar, editar, publicar, arquivar, voltar e apagar o rascunho;
  - aula de outro curso recusada; curso adulto, para pais ou ao vivo recusado;
  - publicar com aula fora do ar recusado;
  - os avisos e o `usable`;
  - o número das aulas na ordem do curso;
  - a lista interna só com os usáveis;
  - o GET interno do rascunho dá 404.
- `tests/integration/lesson-evidence.test.ts` (falsos em memória):
  - consumidor diferente de `institutions`: 403; sem o token interno: 401;
  - acima de 60 perfis ou 12 aulas: 400; aulas de dois cursos: 400;
  - os fatos por perfil e aula (conclusão, verificações, objetivos com a primeira aprovação e as tentativas, quiz com a soma e a aprovação);
  - o corte;
  - perfil sem nada volta zerado;
  - perfil não pedido nunca aparece;
  - a aula apagada volta `available: false`;
  - ⚠️ **as chaves da resposta conferidas uma a uma** e a ausência, no JSON, do marcador do projeto, das respostas do quiz e de `rule`, `hint`, `checks`, `answers`, `project`.
- `tests/unit/lesson-evidence-build.test.ts`: a função pura `buildLessonEvidence`.
- `tests/db/lesson-evidence.test.ts` (`TEST_DATABASE_URL`):
  - a `0180` sobre um banco com cursos já existentes;
  - o SQL das seis leituras com evidências de verdade (inclusive `payload -> 'results'` com tipo torto e a parte que mudou de revisão);
  - a FK em cascata ao apagar a aula pelo caminho de hoje (`deleteLesson`) sem recusa;
  - a sincronização que arquiva a aula;
  - ⚠️ o ledger da gamificação, as conquistas e as matrículas com a mesma contagem antes e depois das leituras (nada mexe em XP).
  - Lembrete do CLAUDE.md do members: o banco de `tests/db` é compartilhado entre os arquivos; use ids próprios.
- Os testes de importação de Cadê, Chave e Ilha do Farol rodam sem mudança.

### 15.3 Instituições (prova do "pronto quando")

`tests/application/institution-assignment.service.test.ts`, com os falsos `tests/fakes/in-memory-assignments.ts`: as lojas com os CHECKs, os únicos e as FKs compostas; a borda falsa com `lessonSets`, `lessonSet`, `lessonEvidence` programáveis e `checkStaffLink`; o relógio falso.

- ⭐ **Um plano criado para uma criança mostra o andamento lido das evidências:**
  1. Clínica em uso, com uma inscrição confirmada da profissional Camila.
  2. Camila combina o plano com um conjunto de 3 aulas.
  3. O detalhe mostra 0 de 3.
  4. A evidência falsa ganha a aula 1 concluída e 1 de 2 objetivos da aula 2: o detalhe seguinte mostra 1 de 3, os objetivos, a aula da vez e "1 de 2 aulas feitas nesta semana", sem nada gravado no banco.
  5. Com o members fora, `progressUnavailable`.
- Quem pode:
  - outra profissional: 404;
  - a coordenação: a lista restrita e 403 no detalhe;
  - o professor da escola vê só as tarefas dele, e a gestão vê todas;
  - o vínculo encerrado na hora: 403 na escrita; o auth fora: 502;
  - sessão de perfil, Kids, computador e suporte na escrita: 403.
- O plano: dois planos abertos para a mesma criança dão `PLAN_ALREADY_OPEN`; o plano com prazo ou nota é recusado.
- A tarefa:
  - de 1 a 60 crianças;
  - criança de outra instituição ou sem inscrição confirmada recusada;
  - a nota só na escola com grade;
  - o `requestId` repetido devolve a mesma.
- O retrato: mudar o conjunto depois não muda a tarefa; passar o rascunho tira o retrato de novo; conjunto não usável: 409.
- Mudar e encerrar: a tabela da 4.6; descartar o rascunho; encerrar grava o resultado do instante.
- O ciclo, com o relógio falso:
  - o prazo vencido grava uma vez, com `until = due_at` (a evidência depois do prazo não entra);
  - repetir não muda nada;
  - o lock ocupado não roda;
  - members fora: fica pendente e alerta da 3ª falha;
  - o atraso atualiza "fez as aulas" e "cumpriu" sem mudar "no prazo" nem a nota, e fecha em 30 dias;
  - sem o atraso, fecha na gravação;
  - quem saiu antes do prazo não ganha resultado;
  - na escola o resultado de quem saiu continua; na clínica, some.
- `tests/integration/assignment-routes.test.ts` (Elysia por `app.handle`): o token interno, os papéis pelo cabeçalho, o envelope de cada erro, `private, no-store`, e a rota da equipe sem nomes, objetivo nem fatos (o teste lista as chaves).
- `tests/unit/gateway-client.test.ts`, bloco do lote 18: o fio das três chamadas ao members com a assinatura.
- `tests/unit/env.test.ts`: `ASSIGNMENT_CYCLE_INTERVAL_MS`.
- `tests/unit/migrations-journal.test.ts` com as duas migrations.

### 15.4 Bateria de isolamento (`tests/db/isolation.test.ts`, `INSTITUTIONS_TEST_DATABASE_URL`)

- As três tabelas na lista `TABLES` (`:77-87`), com FORCE e as duas políticas, e uma linha de cada em A e em B na semente.
- No papel de B, nenhuma linha de A aparece nas três.
- B não grava tarefa com o `institution_id` de A (WITH CHECK).
- B não grava destinatário na tarefa de A (a FK composta, mais a política).
- Atualizar a tarefa de A no papel de B não alcança nada.
- O espaço não grava nem atualiza resultado, também o próprio (42501). Não apaga nada em nenhuma das três (42501).
- O destinatário de A com a inscrição de B é recusado também pelo papel da equipe (23503).
- O único do plano aberto (23505) e o do `requestId`.
- Os CHECKs: plano com prazo, tarefa com objetivo, faixas e fatos coerentes do resultado.
- O fluxo inteiro com o SQL de verdade: criar, passar, gravar o resultado com `on conflict do nothing` duas vezes, marcar só se nulo, o atraso, fechar; o ciclo com o lock de verdade em duas chamadas ao mesmo tempo.
- Prova por mutação: abrir a política dos resultados (`USING (true)`) ou dar `INSERT` nos resultados ao espaço derruba os casos certos (o próprio teste faz a mutação numa transação que volta atrás).

### 15.5 Borda

- `tests/unit/route-registry.test.ts`: as rotas novas da config real e do módulo, e as colisões da seção 9.
- `tests/unit/institutions-config.test.ts`:
  - as rotas do módulo, com papéis, limites, corpos e prazos;
  - o `membersTransforms` nas três do members;
  - `INSTITUTIONS_CONSUMER_ROUTE_IDS` com as três;
  - sem `INSTITUTIONS_URL`, nada novo.
- `tests/unit/kids-access-policy.test.ts`: o aluno e o responsável não alcançam `/institutions/space/:id/assignments*`, `/members/admin/lesson-sets*` nem `/members/internal/lesson-*`.
- `tests/unit/role-lists.test.ts` passa (papéis pelas constantes do core).

### 15.6 Admin

- `tests/lesson-sets.test.tsx`:
  - a lista e os filtros;
  - criar com o nome sugerido;
  - as aulas na ordem do curso, com a despublicada marcada;
  - publicar recusado com a frase do servidor;
  - arquivar e voltar;
  - apagar o rascunho;
  - os avisos e a nota de edição;
  - a faixa de leitura para staff.
- `tests/lesson-sets-bff.test.ts`: o repasse, os corpos remontados e o id fora do uuid em 404 sem ir ao gateway.
- `tests/institutions-assignments.test.tsx`: o bloco, o vazio, as linhas e o rodapé, sem nenhum nome de criança.
- `tests/nav.test.ts`: o item "Conjuntos".

### 15.7 Na staging (fechamento do lote)

- Montar e publicar no Admin um conjunto de A Chave do Farol (aulas 1 a 3).
- Na clínica de teste em uso, com uma profissional e uma criança inscrita (Lote 14), combinar o plano pela API com o vínculo da profissional: a criança faz a aula 1 no Kids, e o detalhe mostra 1 de 3.
- Uma tarefa de escola com prazo curto: conferir no banco o resultado gravado uma vez, depois de duas voltas do ciclo.
- O bloco "Tarefas e planos" no Admin.
- Uma segunda instituição não alcança nada da primeira.

O que não der vira ressalva.

---

## 16. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

73. **Os conjuntos de aulas moram no members, junto dos cursos.** Um conjunto é de um curso só (gravado, Kids, para crianças), com 1 a 12 aulas na ordem que a equipe escolhe. As habilidades dele saem da marcação das aulas. Lá estão as aulas, a estrutura publicada e as evidências, e a FK cuida da aula apagada.
74. **O conjunto é rascunho, em uso (publicado) ou arquivado.** Só o publicado com todas as aulas no ar aparece para passar tarefa ou combinar plano. Mudar ou arquivar o conjunto não muda o que já foi passado, porque a tarefa guarda as aulas do momento.
75. **A criança não vê a lista de conjuntos.** O conjunto aparece só como o nome e as aulas da tarefa ou do plano, congelados ao passar. Ele não libera aula, não muda a matrícula e não pula a Jornada. Direito de acesso, pré-requisito e tarefa são três coisas separadas (`Parecer.txt:17`).
76. **A aula que sai do ar depois (despublicada, arquivada ou apagada) sai da conta da tarefa e do plano:** não entra no total, no andamento nem no resultado, e aparece como fora do ar. Os objetivos são os da estrutura publicada de agora, e objetivo cumprido continua cumprido. A criança não pode ficar presa a uma aula que não abre, e a régua é a do Mapa (lote 6).
77. **Vale o que a criança fez antes da tarefa ou do plano** (em casa, em outra tarefa, em outro plano), sem refazer. A mesma aula conta em toda tarefa e plano que a tem. É o post-it da D3 e o `Tela-Casa.txt:34`.
78. **Na escola é tarefa; na clínica e na parceira, plano combinado, pelo tipo da instituição.** O plano é de uma criança, sem prazo e sem nota, com o objetivo nas palavras da família (3 a 120 caracteres), o ritmo opcional (1 a 7 aulas por semana), "rever o plano em" opcional e até 3 habilidades em foco. Uma criança tem no máximo um plano aberto por instituição. Vem de `Modelo.txt:39`, `Tela-Plano.txt` e do post-it da D3.
79. **Quem passa:** na escola, gestão, coordenação e professor; na clínica e na parceira, o profissional da inscrição da criança.
    - O professor vê as tarefas que passou, até o Lote 24 trazer as turmas; gestão e coordenação da escola veem todas.
    - O profissional vê os planos das crianças que atende agora.
    - A coordenação da clínica e da parceira vê só a lista (criança, profissional, situação), sem conjunto, objetivo nem fatos (`Modelo.txt:214`).
80. **Destinatário é a criança com a inscrição confirmada naquela instituição** (no Lote 28, também o cadastro da escola), de 1 a 60 por tarefa. Quem sai da instituição sai das tarefas e dos planos abertos. Na escola, o resultado já gravado fica até o apagamento dos 90 dias; na clínica e na parceira, a criança some da vista. Assim o isolamento fica na política de linha, e é a regra 15.
81. **O prazo é um dia e vale até o fim dele, no horário de São Paulo** (o resultado é gravado a partir das 00:00 do dia seguinte). O começo vale desde a 00:00 do dia escolhido; ausente ou no passado, desde que a tarefa é passada. As telas falam em dias ("Entrega até sexta, 14 de setembro").
82. **O resultado é gravado uma vez por criança no fim do prazo, lido das evidências até o instante do prazo.** Os três fatos são separados:
    - fez as aulas: todas as aulas no ar concluídas;
    - cumpriu os objetivos: todos os obrigatórios, ou "não se aplica" sem objetivos;
    - fez no prazo: os dois antes do prazo.
    O corte no prazo faz o resultado ser o mesmo em qualquer réplica e em qualquer atraso do ciclo (`Plataforma.txt:71`).
83. **"Aceitar com atraso" nasce ligado.** Por até 30 dias depois do prazo, quem termina depois passa a "fez as aulas" e "cumpriu os objetivos", e "fez no prazo" e a nota não mudam. Desligado, o resultado fica como no prazo. Vem de "prazo que não encerra a aprendizagem" (`Parecer.txt:21`); os 30 dias limitam o trabalho do ciclo.
84. **Sem prazo (o plano e a tarefa sem prazo), o andamento é lido na hora** e o resultado é gravado quando a tarefa ou o plano é encerrado, sem "fez no prazo". Encerrar uma tarefa antes do prazo grava o resultado do instante. Fica um registro do que foi feito quando a tarefa fecha.
85. **A nota existe só na tarefa de escola com a grade, decidida em cada tarefa.**
    - A conta: 7 pontos pela fração dos objetivos obrigatórios cumpridos, mais 3 pela média da melhor tentativa de cada quiz (o quiz sem tentativa vale 0), com uma casa decimal.
    - Sem quiz, os objetivos valem 10; sem objetivos, o quiz vale 10; sem nenhum dos dois, não há nota.
    - É gravada no prazo e não muda no atraso. A tela é do Lote 31.
    Vem de `Escola.txt:70-71` e `Tela-Tarefa.txt:63`, mais as bordas que a tela não fecha.
86. **Até os Lotes 19, 24 e 25, tarefa e plano existem só pela API do espaço.** A criança e os pais não veem nada novo. O Admin mostra só a lista, sem nomes de crianças, sem o objetivo do plano e sem fatos. As telas são desses lotes, e a equipe entra no espaço com registro e motivo (regra 14.5).
87. **Tarefa e plano nunca mexem em XP, moedas, posto, conquistas, sequência, missões nem no acesso aos cursos.** A leitura das evidências é só leitura (`Plataforma.txt:75`).
88. **Sem a leitura das evidências, a tarefa aparece sem o andamento** ("Não foi possível ler o andamento agora."), sem erro. O resultado do prazo espera e o ciclo tenta de novo. A tarefa nunca some por falha de outro serviço.
89. **Depois de passar, a tarefa só muda o prazo (para mais tarde, antes de o resultado ser gravado) e o atraso.** O plano muda o objetivo, o ritmo, "rever em" e as habilidades. Conjunto e crianças não mudam: encerra-se e passa-se outro. Encerrar o rascunho o descarta. Assim o que foi passado não muda debaixo do resultado.

---

## 17. Ressalvas e decisões para o controle

**Decisões para a Helena:**
- (a) Regra 85: a nota nos casos de borda (sem quiz, sem objetivo, uma casa decimal, não muda no atraso).
- (b) Regra 83: "aceitar com atraso" ligado por padrão e a janela de 30 dias.
- (c) Regra 79: a coordenação da clínica e da parceira não vê os fatos nem o objetivo do plano. E a mesma pessoa não pode ser coordenação e profissional da mesma clínica (um convite aberto por e-mail). Na clínica pequena, a coordenadora que também atende não combina plano.
- (d) Regra 86: o plano no Início da criança (C5) só chega no Lote 25 (Fase 3), depois da primeira clínica (março). A alternativa é trazer só esse cartão para o Lote 19.
- (e) Regra 12.4: "Já tinha feito, em agosto" no lugar do "Fez em casa" da D4, porque a plataforma não sabe onde a aula foi feita.

**Ressalvas:**
- Telas: E3, E4, E2, a ficha da criança e a B10 (19); D2 e a sala do professor (24); D3, D4, C2, C3 e C5, "Baixar a lista", "Passar as aulas 4 a 6", "Onde a turma mais travou" e "ainda no posto Faísca" (25); a caixa da nota e o relatório da BNCC (31).
- Turmas: a tarefa para a turma e o professor restrito às turmas dele (24).
- Os "fatos desta semana" em linha do tempo e as habilidades em foco do mês por plano (19), como campos novos e opcionais da mesma rota de evidências.
- O apagamento dos registros das tarefas da grade 90 dias depois do fim da turma (30 ou o lote final).
- A exclusão de conta não alcança o `institutions`: os resultados guardam o id do perfil, como as inscrições do Lote 14 já guardam.
- Reimportar um curso trocando os ids das aulas esvazia o conjunto (FK em cascata), e as tarefas mostram as aulas como fora do ar.
- O limite da borda da rota de evidências é do agregado do serviço (600/min).
- A bateria de isolamento e os testes de banco do members num Postgres descartável; sem banco, fica a ressalva.
- O typecheck de core, members, institutions, api-gateway e Admin fica com o CI.
- Telas do Admin não conferidas no navegador sem login e banco, se for o caso.

**Tarefas do Lote 18 no controle** (substituem as quatro de hoje):
- [ ] Core: conjuntos e evidências (`@sistemazero/core/lesson-sets`), o motor de tarefa e plano (`institutions/assignments.ts`), as réguas, os fatos, a nota e os textos
- [ ] Members: conjuntos (`0180` gerada, na árvore com a `0179`), autoria pelo Admin, as leituras internas e a rota das evidências de vários perfis, só leitura
- [ ] Instituições: tarefa e plano com RLS (`0009` gerada, `0010` `--custom`, FORCE), quem passa pelo vínculo, as rotas do espaço e a lista da equipe
- [ ] Instituições: andamento lido das evidências; resultado no fim do prazo com os três fatos, pelo ciclo com trava de sessão; atraso; sem prazo; nota
- [ ] Borda: rotas de autoria dos conjuntos, as do espaço, as internas do members no módulo e o consumidor `institutions`
- [ ] Admin: "Conteúdo › Conjuntos" e o bloco "Tarefas e planos" da instituição
- [ ] Bateria de isolamento com as três tabelas e o SQL das evidências em banco de verdade; nenhuma escrita em XP provada

---

## Arquivos mais importantes para a implementação

- `packages/members/src/infrastructure/persistence/drizzle/learning.repository.ts`: o `skillFacts` (`:597-729`), molde da leitura das evidências.
- `packages/members/src/infrastructure/persistence/drizzle/schema.ts`: as tabelas de conteúdo e de evidência citadas na 3.3.
- `packages/institutions/src/infrastructure/persistence/drizzle/schema.ts` e as migrations `0004`/`0006` (molde das políticas).
- `packages/institutions/src/interfaces/http/auth.ts` (`staffLinkFor`) e `src/infrastructure/gateways/gateway.client.ts`.
- `packages/institutions/src/application/mural-sync-cycle.ts` e `session-advisory-lock.ts`: o molde do ciclo.
- `packages/core/src/institutions/walls.ts`: o molde do arquivo reexportado.
- `packages/api-gateway/src/infrastructure/config/institutions-routes.ts`.
- `packages/admin/src/components/admin/nav.ts` e `src/app/admin/mapa-de-habilidades/`.

### Critical Files for Implementation

- C:\Users\tocha\projects\sistema-zero\packages\members\src\infrastructure\persistence\drizzle\learning.repository.ts
- C:\Users\tocha\projects\sistema-zero\packages\members\src\infrastructure\persistence\drizzle\schema.ts
- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\infrastructure\persistence\drizzle\schema.ts
- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\interfaces\http\auth.ts
- C:\Users\tocha\projects\sistema-zero\packages\api-gateway\src\infrastructure\config\institutions-routes.ts