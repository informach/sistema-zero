# Lote 17: contrato do mural de cada instituição (tela C4)

Este contrato vale para o `hub`, o serviço `institutions`, o `members`, a borda, o core, o member-shell, o app Kids, o pacote `studio` (o diálogo de Compartilhar) e o Admin. Tudo passa pelo gateway. As datas seguem a ISO-8601. Os erros vêm no envelope `{ error: { code, message } }`.

As linhas citadas são da árvore de 29/11/2026, com o Lote 16 no push. Confira cada linha no arquivo antes de editar.

Quem implementa são agentes em três rodadas (seção 15). Nenhum deles faz commit. A sessão principal revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md` (seção 17 deste contrato) e faz o commit do lote.

O lote segue seis regras:
- o espaço vem do vínculo, nunca do navegador (regra 14.1): o mural que a criança vê e onde publica sai do cabeçalho `x-auth-institutions`, que a borda preenche a partir do token;
- a criança de uma instituição nunca vê o mural de outra, nem um pedaço dele (post, comentário, reação, contagem);
- um jogo fica em um mural só, e a criança escolhe qual (regra 8);
- publicar em qualquer mural vale para a Jornada, do mesmo jeito que no Mural dos Criadores;
- na clínica o mural começa desligado e cada família autoriza (regra 10);
- o Mural dos Criadores de hoje continua igual para quem não tem vínculo, e os cursos gravados (Cadê, Chave, Ilha do Farol) publicam como hoje.

---

## 0. Antes de começar

1. **CI do Lote 16.** O controle pede conferir o run do push do Lote 16 antes do 17. Vermelho se conserta antes.
2. **Variáveis novas: nenhuma no painel.**
   - `SHOWCASE_WALL_SLUGS` sai do `hub/src/infrastructure/config/env.ts:101-103` e a função `showcaseWallSlugs` (`:124-131`) também. Ela nunca esteve no painel (`.railway/variables.ts:5-17` não a lista), então nada muda no Railway.
   - `MURAL_SYNC_INTERVAL_MS` no `institutions` tem padrão no código (300000; `0` desliga) e não vai ao painel.
   - `.railway/variables.ts` não muda.
3. **Migrations, nesta ordem:**
   - hub: `0026_institution_walls` pelo `db:generate` e `0027_walls_mark` pelo `db:generate --custom`. Os dois `when` ficam acima de `1795908903407` (o da `0025`). ⚠️ Leia o SQL gerado: o hub já teve drift de snapshot (CLAUDE.md do hub, `0009`); reescreva com `IF NOT EXISTS` o que for `ADD COLUMN`/`CREATE INDEX`/`CREATE TABLE`, como as anteriores;
   - institutions: `0007_mural` pelo `db:generate` e `0008_mural_rls` pelo `db:generate --custom`, acima de `1795952458884` (o da `0006`).
   - Nenhuma migration no `members`, no `auth`, no funil, no catálogo ou no core. Nenhum `ALTER TYPE`: vocabulário novo em texto com CHECK.
4. **Produção:** o serviço `institutions` não existe lá. O que chega à produção quando a Helena promover: a migration do hub (marca o Mural dos Criadores como mural; nenhum mural de instituição nasce sem o serviço), as rotas novas do hub na config real da borda (`hub-my-walls`, `hub-showcase-move`) e o campo `profileId` no access-check do members. Sem instituição, `GET /hub/my-walls` devolve só o Mural dos Criadores e as telas ficam iguais.
5. **Ordem de deploy:**
   1. core;
   2. members (o `profileId` no access-check);
   3. hub (migrations e rotas; funciona sem o `institutions`);
   4. borda;
   5. institutions (migrations e a sincronização, que cria os murais na staging);
   6. member-shell, Kids, studio e Admin.

   Hub novo com a borda antiga: o BFF não acha `/hub/my-walls` e cai no Mural dos Criadores, como hoje. `institutions` novo com o hub antigo: a sincronização recebe 404, fica pendente e o ciclo tenta de novo. Members antigo com o hub novo: o access-check ignora o `profileId`, não devolve `clube` e o hub trata a ausência como "ligado" (molde do `fullPlan` do Lote 12).

---

## 1. Escopo

A C4 está em `especificacao/Tela-Mural.txt` (a tela, linhas 1-82, e o post-it da linha 88). O mural aparece também em `Contas.txt:165-189`, `Plataforma.txt:93-99`, `Clinica.txt:156,166`, `Protecao.txt:68`, `Tela-VagasInst.txt:53-56` (E6, ligar o mural da clínica), `Tela-ClinicaVe.txt:62-65` (B10, a autorização da família), `Tela-Coordenacao.txt:80`, `Tela-Gestao.txt:82` e `Tela-EscolaVe.txt:46`.

| Peça | Entra agora | Vira ressalva (lote) |
|---|---|---|
| C4, mural da escola | A página `/murais/<instituição>` no Kids: título, subtítulo com os anos, "Publicar um jogo", filtros "Todos os jogos", um por ano e "Os meus", cartões com "de <nome> · <ano>", "Jogar" e o selo "Novo", o cartão "Quem cuida deste mural" | A turma no cartão ("6º ano B", 24). O cartão "Mostra de Jogos" (evento da escola, sem tela própria; fica fora). O menu curto do espaço da escola (25) |
| Mural de cada instituição | Um servidor do hub por instituição; segmento por ano na escola (regra adotada 4); clínica e parceira com um mural só | O clube de cada escola (sem data, regra 8) |
| Acesso pelo vínculo | Ver, publicar, comentar e reagir pelo vínculo `aluno` ativo; na clínica, com o mural ligado e a autorização da família | O aluno só com a escola pagando (28 e 29): entra sozinho quando o vínculo existir. O computador da escola e o crachá (21) |
| Clínica | O interruptor no Admin (a equipe liga a pedido, regra adotada 42) e a API do espaço para a coordenação; a autorização da família na página da inscrição | A E6 desenhada na área das instituições (19). A B10 inteira, "O que a clínica vê" (19) |
| Moderação local | A API: gestão, coordenação e professor (escola) e coordenação (clínica e parceira) tiram do ar posts e comentários do próprio mural; retorno e recurso do Lote 7 | A tela de quem trabalha na instituição (19). "Ver os jogos do mural" da gestão (A6, 27) |
| Compartilhar | Escolher o mural quando há mais de um; trocar de mural move o post | O Início C2 com "Mural da escola" e a missão do mês (25) |
| Jornada | Publicar no mural da instituição grava o mesmo marco `course_showcased` | |
| Chave dos pais do Clube | "Deixar <nome> participar do Clube dos Criadores" na aba Limites, valendo no hub (tarefa do Lote 17 no controle, veio do Lote 3) | |
| Telas do Kids (ressalva do Lote 12) | O Mural dos Criadores some do menu, da Comunidade e do Início da criança `not-in-plan` (regra adotada 70) | O Arquipélago e o Clube no menu por degrau (25, telas C2 e C5) |

---

## 2. O mural vira marca do espaço

### 2.1 O que existe hoje

- O destino da vitrine Kids é restrito pela lista em variável (`showcase.service.ts:507-509`, `env.ts:101-103`, injetada em `composition-root.ts:182`), mais "kids + canal `staff_only` chamado `parede`" (`:513-518`).
- O Mural dos Criadores é reconhecido por slug fixo em `access-resolution.service.ts:44-55` e `:87-94`, no BFF (`member-shell/src/routes/hub.ts:73`, `routes/studio.ts:326` com `CREATOR_SHOWCASE_SLUGS` de `core/src/creations/community-access.ts:1-4`) e no Kids (`(app)/mural-dos-criadores/page.tsx:76`, `components/kids/nav.ts:96-101`, `proxy.ts:27-28`).

### 2.2 A marca

Colunas novas em `hub.spaces` (seção 9.1):
- `wall_kind` (`criadores` | `instituicao` | nulo): o espaço É um mural;
- `institution_id`, `institution_kind`, `institution_name`, `institution_status` e `wall_open`: a projeção da instituição;
- `institution_sync_version`: a última sincronização aplicada.

Regras:
- O destino da vitrine Kids passa a exigir `space.wall_kind` não nulo. Some a lista em variável. Um espaço Kids curado sem a marca continua recusado (`Destino não é uma parede de vitrine`), como a lista fazia.
- `0027_walls_mark` marca `mural-dos-criadores` (Kids) e `mural-dos-criadores-adulto` com `wall_kind = 'criadores'`. O destino adulto continua pelo conjunto de `composition-root.ts:184` (fora do lote).
- `scripts/seed-community-spaces.ts` grava `wallKind: 'criadores'` ao criar o Mural Kids e o adulto (banco novo).
- O slug fixo continua nos lugares que tratam o Mural dos Criadores como produto (visita, oficina ao vivo, desafio do mês). Isso não muda.

### 2.3 Um servidor por instituição (regra adotada 59)

- Slug `mural-<id da instituição>` (`institutionWallSlug`, core), nunca muda e não depende do nome. O id na URL é só um seletor: ele não autoriza nada.
- `accessConfig` gravado `role_gated` com `roles: []` (ninguém): quem decide é a regra da instituição (seção 3). Um caminho que esquecesse a regra cairia fechado, nunca aberto.
- `requiresApproval: true` (comentário de criança passa pela equipe, como em todo espaço Kids), `teaserWhenLocked: false`, `audience: 'kids'`.
- Canais, todos `postingPolicy: 'staff_only'` (a criança não posta livre; só a publicação de projeto vira post), `accessConfig: null`:
  - escola: `anos-iniciais`, `anos-finais`, `ensino-medio`, com a coluna `segment`;
  - clínica e parceira: `parede`, sem segmento.
- **Quando nasce:** na primeira sincronização com a instituição fora de `preparando`. A instituição em uso ganha o mural sozinha; as que já estão em uso na staging ganham no primeiro ciclo depois do deploy (a migration marca todas como pendentes).
- **Pausada:** a criança vê e joga, sem publicar nem comentar. **Encerrada:** o servidor vira `archived` (some para todos menos a equipe; os posts ficam guardados).
- O servidor da instituição não aparece em `GET /hub/spaces` (a lista geral filtra `institution_id is null`) e não muda pelo Admin do hub: PATCH e DELETE do servidor e dos canais dele respondem 409 `INSTITUTION_WALL_MANAGED` ("Este mural é da instituição: muda pelo Admin das instituições.").

### 2.4 Quem é a fonte da verdade e como chega ao hub

- **O `institutions` manda:** a instituição (tipo, nome, situação), o interruptor do mural (`institutions.mural_on`) e as autorizações das famílias (`enrollments.mural_consent_at`).
- **O hub guarda uma projeção:** as colunas do servidor e a tabela `hub.wall_participants` (os perfis autorizados na clínica).
- **Sincronização por empurrão:**
  - O `institutions` chama `PUT /hub/internal/institution-walls/:institutionId` pela borda, como consumidor HMAC `institutions`, com o estado inteiro da instituição (seção 10.1, contrato na 15.3).
  - Toda mudança grava `mural_sync_requested_at = now()` na mesma transação: criar a instituição, mudar situação ou nome, ligar ou desligar, autorizar ou tirar a autorização, encerrar uma inscrição autorizada. Depois do commit sai o empurrão (melhor esforço). O ciclo (`MURAL_SYNC_INTERVAL_MS`, 5 min, mais uma volta 30 s depois do boot) empurra toda instituição fora de `preparando` com `mural_synced_at` nulo ou menor que `mural_sync_requested_at`.
  - `version` = `mural_sync_requested_at` em milissegundos. O hub ignora versão menor ou igual à guardada (`applied: false`) e o `institutions` marca sincronizado com `greatest(...)`, sem perder um pedido mais novo.
  - Nenhuma chamada HTTP dentro de transação (regra do serviço).
- Por que empurrar: o `institutions` já fala com a borda por HMAC (`gateway.client.ts:31-195`); o hub nunca falou com ele, e a produção não tem o serviço. O hub precisa decidir o acesso a cada pedido sem chamada externa.

---

## 3. Acesso pelo vínculo

### 3.1 De onde vem o vínculo

- O token da criança leva os vínculos do PERFIL (`auth/.../auth-token.service.ts:117-124`): `inst` com `{i, k, r: 'aluno', g?}`. A borda remove o que o navegador manda com esse nome e escreve `id:tipo:papel[:ano]` (`api-gateway/.../header-rules.ts:96-99,189-191`). Na sessão da conta vão os vínculos de quem trabalha na instituição; na sessão de suporte, nenhum.
- O hub lê o cabeçalho pelo `parseInstitutionLinksHeader` do core (`core/src/institutions/index.ts:326-338`). `Actor` (`access-resolution.service.ts:8-28`) ganha `institutions: readonly InstitutionLinkClaim[]`, preenchido em `resolveActor` (`hub/.../http/auth.ts:114-125`). O `Actor` montado à mão em `showcase.service.ts:419-428` recebe `institutions: []`.
- Encerrar o vínculo vale em até 15 min (renovação do token). A autorização da família e o interruptor valem na sincronização seguinte (segundos; até 5 min se o hub estava fora).

### 3.2 A regra (função pura nova `hub/src/domain/space/institution-wall.ts`)

`institutionWallAccess({ space, channel?, links, participant, privileged })` → `{ read, interact, publish, moderate }`:

| Quem | read | interact (comentar, reagir) | publish | moderate (tirar do ar) |
|---|---|---|---|---|
| Equipe (`privileged`) | sim | sim | não (precisa de vínculo de aluno) | pelas rotas da equipe |
| Vínculo da equipe da instituição com papel de `INSTITUTION_WALL_STAFF_ROLES[tipo]` (escola: gestão, coordenação, professor; clínica e parceira: coordenação) | sim, todos os canais | não | não | sim |
| Vínculo `aluno` da instituição | se o mural está aberto ou pausado e (na clínica) o perfil é participante | se aberto e participante | igual ao interact | não |
| Qualquer outro | não | não | não | não |

- "Aberto" = `institution_status = 'em_uso'` e `wall_open`. "Pausado" = `institution_status = 'pausada'` e `wall_open`. `wall_open` falso (a clínica desligada) fecha para os alunos.
- **Escola:** o canal acessível é o do segmento do ano do vínculo (`wallSegmentOfGrade(link.g)`). Sem ano no vínculo, o servidor abre com o recado "falta o ano" e nenhum canal (regra adotada 60).
- **Clínica:** `participant` = o perfil (`actor.userId`) está em `wall_participants` daquele servidor. A lista de posts, o detalhe e os comentários da clínica só mostram o que é de participante de agora (`author_id in wall_participants`): tirar a autorização tira da vista também os jogos e os comentários daquela criança (regra adotada 61).
- O profissional da clínica e da parceira não lê o mural: ele vê só as crianças que atende, e o mural mostraria outras.

### 3.3 Onde a regra entra no hub

- `AccessResolutionService` (`access-resolution.service.ts`): `resolveSpaceVisibility` (`:135-164`), `canAccessSpace`/`canInteractSpace` (`:172-182`), `decideSpaceAccess` (`:188-211`), `canAccessChannel`/`canInteractChannel` (`:213-225`) e `filterVisibleChannels` (`:228-247`) desviam para `institutionWallAccess` quando `space.institutionId` existe, ANTES do `accessConfig`. O canal continua só estreitando.
- O participante é lido de `wall_participants` com o micro-cache do serviço (chave `wall:<espaço>:<perfil>`, TTL do `accessCacheTtlMs`, apagado no processo que recebe a sincronização).
- **Sem acesso ao servidor da instituição, o detalhe responde 404 `SPACE_NOT_FOUND`** (nunca 403 nem teaser): nem a existência de outro mural se confirma. Canal, tópico, comentário, reação, denúncia e anexo de outro mural respondem como hoje para "sem acesso" (404/403 conforme a rota), sem revelar nada.
- `ThreadService`, `ReactionService`, `ReportService`, `ReadStateService` e `AttachmentService` já passam pelo `AccessResolutionService` (conferir cada um e cobrir na bateria, seção 16.2).

### 3.4 O Mural dos Criadores e `GET /hub/my-walls`

Rota nova de aluno (seção 10.1). Ela diz à tela o que mostrar e onde publicar:
- `creators`:
  - `open`: lê o Mural dos Criadores (chave `mural-dos-criadores`, visita, vaga da oficina ou equipe);
  - `not-in-plan`: não lê, e o degrau da conta é `instituicao` ou `plano-pelo-codigo` (o `familyTier` do access-check, Lote 12);
  - `locked`: o resto (o teaser de hoje).
- `walls`: os murais que a criança vê. O dos Criadores vem primeiro quando `open` (com `canPublish` = a guarda de hoje, `assertNotVisitorOnly`); depois um por vínculo `aluno` com o mural aberto ou pausado (e participante, na clínica). A clínica desligada ou sem autorização não aparece.
- `defaultWall`: o padrão do Compartilhar (regra adotada 63).

Só sessão de perfil Kids (`x-auth-account-id` com `x-auth-kids-context: student`, ou a equipe num perfil da própria conta); o resto, 403 `KIDS_ONLY`.

---

## 4. Publicar e trocar de mural

### 4.1 O destino (`resolveShowcaseDestination`, `showcase.service.ts:495-525`)

Passa a decidir tudo do destino Kids:
- `wall_kind = 'criadores'`: o canal `parede` `staff_only` e a guarda `assertNotVisitorOnly` (`:446-474`). Hoje essa guarda roda ANTES do destino (`:542`, `:763`, `:946`) e fecharia o mural da instituição para a criança do plano pelo código: ela MUDA para dentro do ramo dos Criadores.
- `wall_kind = 'instituicao'`: `institutionWallAccess(...).publish`.
  - Recusa: 403 `WALL_CLOSED`, "Este mural não está aberto para publicar agora." O mesmo código para outra instituição, mural desligado, pausado ou sem autorização: nada se revela.
  - Escola sem ano no vínculo: 403 `WALL_GRADE_MISSING`, "Para publicar no mural da escola, a escola precisa informar o seu ano."
  - Canal: o do segmento (escola) ou `parede`.
- Sem marca: 403 como hoje.
- A publicação da oficina ao vivo (`liveWorkspace`, `:903-915`) só vai ao Mural dos Criadores: outro destino é 403 (regra adotada 63).
- A posse do Estúdio no Estúdio livre (`:922-937`) e a elegibilidade da aula (`:532-541`, `:751-760`) continuam iguais para qualquer mural.

### 4.2 O que muda no post

- `threads.author_grade` (texto com CHECK do vocabulário do core): o ano do vínculo, gravado só no mural da escola, na criação e na troca. Alimenta o filtro por ano e "de Sofia · 6º ano".
- **Desafio do mês:** fora do Mural dos Criadores, a tag cai em silêncio (o `challengeKey` de `:952-960` só vale com o destino `criadores`). A prateleira é do Mural dos Criadores.
- A publicação nasce `visible`, como hoje (post-it da C4: "a publicação continua passando pela moderação atual"; regra adotada 65).

### 4.3 Um jogo fica em um mural só

- A chave do projeto (`showcase_source_key`, `:351-364`) já não inclui o mural e o índice único é global: um projeto tem um post. Isso fica.
- O `prepare` com o projeto já publicado devolve `{state: 'existing', playId, thread}` (`:370-385`). Ganha `wall: { slug }` (o mural do post de agora). `POST /hub/internal/showcase-source` também devolve `wall`.
- **"Publicar como jogo novo"** (`asNewPost`, `:1052-1057`): só no mural do post de agora. Com o post em outro mural, 409 `SHOWCASE_OTHER_WALL`, "Este jogo já está em outro mural. Escolha esse mural para atualizar, ou mude o jogo de mural." Sem isso, o mesmo jogo ficaria em dois murais.
- O `update` (`:387-415`) continua sem mover: ele troca o conteúdo do post onde ele está.

### 4.4 Trocar de mural (`POST /hub/internal/showcase-move`, regra adotada 64)

`ShowcaseService.moveShowcase(actor, { playId, spaceSlug })`:
1. Acha o post do PRÓPRIO autor (`author_id = actor.userId`, `play_id`, vitrine). Não achou: 404 `SHOWCASE_NOT_FOUND`. Post de mural adulto: 409 `SHOWCASE_MOVE_NOT_ALLOWED`.
2. Só post `visible` muda de mural. `hidden` (tirado do ar) ou `pending`: 409 `SHOWCASE_MOVE_NOT_ALLOWED`, "Este jogo está fora do ar e não pode mudar de mural agora." Sem isso, trocar de mural seria um jeito de fugir da moderação.
3. O destino passa pela MESMA `resolveShowcaseDestination` (4.1). Não exige acesso ao mural de origem: a criança tira o jogo de um mural que deixou de ver (a clínica que ela saiu, por exemplo).
4. Destino igual ao canal de agora: `{ moved: false, thread }` (idempotente).
5. Repositório `moveShowcaseThread` (seção 10.2), numa transação, na ordem de trava do `setThreadStatus` (`thread.repository.ts:941-1009`: reserva, conta do Estúdio, reserva, post):
   - o post muda de `channel_id` no MESMO registro: mesmo id, mesmo `play_id`, capa, versões, jogadas, `showcase_source_key` e a reserva da publicação apontando para ele. Nada vai à fila de limpeza dos arquivos;
   - `author_grade` do destino, `challenge_key = null`, `is_pinned = false`, `created_at` e `last_activity_at` = agora (entra no mural novo como novidade), `comment_count = 0`, `version + 1`;
   - comentários `visible` e `pending` do post viram `hidden`, sem `moderated_at`: não aparecem em "Avisos da equipe" de quem comentou, porque ninguém tirou do ar. O comentário de um mural não pode aparecer onde quem o escreveu não está;
   - as reações do post e dos comentários dele são apagadas.
6. Nenhum aviso ao members: o marco da Jornada já foi gravado na primeira publicação (seção 6).

### 4.5 O BFF publica no mural escolhido (`member-shell/src/routes/studio.ts`)

- `studioPublish` (`:712-1048`) e `studioPublishStandalone` (`:1050-1445`) leem o campo `wall` do formulário, só no Kids:
  - `readWallFromForm(form)`: ausente = `muralSpaceSlug` (`:326`), como hoje; presente e fora de `isKidsWallSlug` = 400 `INVALID_INPUT`;
  - o slug vai como `spaceSlug` ao `prepare`, ao `update` e à finalização (`:820`, `:853`, `:993`, `:1191`, `:1239`, `:1390`);
  - no adulto o campo é ignorado.
- `prepare` → `existing` com `wall.slug` diferente do escolhido (troca):
  1. `hub.moveShowcase({ playId, spaceSlug })` primeiro (o destino é conferido antes de mexer em qualquer coisa). Recusa: a resposta do hub passa com o código e a frase (`showcaseFailureBody`);
  2. depois o caminho de hoje (`updateExistingPublication`), agora no mural novo, com uma diferença: com o jogo IGUAL ao publicado, a troca não é recusada com `SHOWCASE_UNCHANGED` (mudar de mural já é a mudança). Pula a revisão e o `update` do hub;
  3. resposta `{ ..., updated: true, moved: true, muralUrl }`.
- O Estúdio livre não manda `challengeKey` quando o mural escolhido não é o dos Criadores (o hub também a derruba).
- `publicationStatus` (`:1845-1905`) devolve `wall` (o slug do post de agora, do `showcaseSource`) e o `muralUrl` pelo mural de verdade (`wallUrl`, `lib/kids-walls.ts`): `/mural-dos-criadores?thread=<id>` ou `/murais/<instituição>?thread=<id>`. Hoje é fixo em `:1895`.
- `hubShowcase` (`routes/hub.ts:642-717`, a auto-publicação antiga, `MURAL_SPACE_SLUG` em `:73`): nenhum cliente chama mais. Fica como está, só com o Mural dos Criadores (ressalva).

### 4.6 O diálogo de Compartilhar (pacote `studio`)

- `StudioShareAdapter` (`studio/src/studio/share.ts`) ganha `walls?(signal)` → `{ walls: StudioShareWall[]; defaultWall: string | null }`. `StudioSharePublishInput` ganha `wall?: string` e `StudioShareStatus` ganha `wall?: string` (interface na 15.3).
- `ShareDialog.tsx`:
  - sem `adapter.walls`: nada muda (o adulto, a oficina ao vivo, os testes de hoje);
  - com `walls`: carrega junto com o `status`. Falha na leitura = como sem `walls` (o BFF publica no Mural dos Criadores, como hoje);
  - zero murais: o recado "Ainda não há mural aberto para você publicar." e o botão de publicar desligado;
  - um mural: sem escolha. O título usa o nome dele, e com só o Mural dos Criadores o diálogo é byte a byte o de hoje (as chaves `share.title`, `share.update.title`, `share.success.body`);
  - dois ou mais: o bloco "Onde publicar" (botões de opção, com o nome e a frase de quem vê), começando no mural do post de agora, senão no `defaultWall`;
  - escolhido um mural diferente do post de agora: a nota da troca (seção 13.2), o botão "Mudar de mural" e, com o jogo igual, o recado `share.unchanged` não aparece.
- Os adaptadores do Kids passam `walls` (o Estúdio livre em `components/creator/use-studio-share.ts`; o da aula em `components/studio/studio-block.tsx` pela função `LessonPlayerContextValue.shareWalls`, que só o player do Kids passa) e mandam `form.set('wall', wall)`.

---

## 5. Moderação

### 5.1 A equipe

Continua moderando tudo pelas rotas `/hub/admin/*`. Os murais das instituições são espaços Kids: os posts, os comentários pendentes e as denúncias caem na fila de sempre do Admin, com o nome do servidor (o nome da instituição). Nada muda nas rotas da equipe, menos o `removedBy` nos pedidos de revisão (5.3).

### 5.2 A instituição tira do ar (regra adotada 68)

- Rotas novas (seção 10.1): `POST /hub/institution/:institutionId/threads/:id/hide` e `.../comments/:id/hide`, corpo `{ reason?: string }` (aparado, até 1000, a régua do `reasonFromBody`).
- Identidade (`institutionWallStaff`, `hub/.../http/auth.ts`):
  - conta ativa, sem sessão de perfil, sem Kids, sem computador e sem suporte (`x-auth-impersonator-id`);
  - vínculo daquela instituição com papel de `INSTITUTION_WALL_STAFF_ROLES[tipo]` no cabeçalho;
  - fora disso, 403 `NOT_WALL_STAFF`, "Esta parte é de quem cuida do mural da instituição."
- O alvo precisa estar num canal do servidor daquela instituição; senão, 404 (não revela).
- Faz o que o esconder da equipe faz (`moderation.service.ts:250-262` e `:298-309`):
  - a transição `visible` → `hidden` (repetida ou incompatível: 409 `INVALID_MODERATION_STATE`);
  - `moderated_at` e o motivo;
  - fecha as denúncias abertas (o quem denunciou vê "tiramos do ar");
  - a linha em `moderation_actions` com quem tirou;
  - grava `moderation_source = 'instituicao'` (coluna nova; a equipe grava `equipe`).
- **Não manda o recado** (`maybeNotifyModerationReason`): as conversas da instituição são do Lote 20, e na clínica o profissional nunca fala com a criança.
- Só esconder. Apagar (terminal, limpa os arquivos) e aprovar continuam da equipe.
- O vínculo é o do token (até 15 min), sem conferir na hora no auth: o hub não fala com o auth, e esconder volta pelo recurso.

### 5.3 Retorno e recurso (Lote 7)

- `GET /hub/my-moderation`: cada publicação tirada do ar ganha `removedBy` (`equipe` ou o tipo da instituição, de `moderation_source` e do servidor). O member-shell (`components/hub/moderation-notices.tsx`) mostra a frase do core (`wallRemovedByPhrase`: "A escola tirou do ar.", "A clínica tirou do ar.", "O projeto tirou do ar."); `equipe` mantém o texto de hoje.
- O pedido de revisão vai à equipe, que decide como hoje (aceitar volta o post ao ar). A instituição não reverte a decisão da equipe.
- `GET /hub/admin/appeals` ganha `removedBy`; o Admin mostra "Quem tirou do ar: a equipe | a escola | a clínica | o projeto".

---

## 6. Publicar ali conta para a Jornada

- O marco da Jornada é `course_showcased` (`members/.../award-gamification.service.ts:393-411`), gravado pelo webhook que o hub chama depois de criar o post da aula (`showcase.service.ts:599-604` e `:856-861`, e a fila `showcase_deliveries`). Nada nessa cadeia olha o mural: publicar no mural da instituição grava o mesmo marco.
- Isso conserta um efeito do Lote 12: a criança só com a instituição ou o plano pelo código não publicava no Mural dos Criadores e não ganhava os blocos que exigem o curso concluído E publicado (`gamification-repository.port.ts`, "Gravado Kids com posição exige `course_complete` + `course_showcased`").
- O Estúdio livre continua com `studio_published` e o XP do dia (`:1104-1115`), em qualquer mural. A elegibilidade do members (`get-showcase-payload.service.ts:37-104`) não confere o Mural.
- **O members não muda para isso.** O teste do hub confere que a publicação no mural da instituição chama `notifyShowcasePublished` com o curso.

---

## 7. A chave dos pais do Clube (regra adotada 71)

- **A coluna já existe:** `parent_controls.clube` (Lote 2, padrão ligado, `core/src/parent-controls/index.ts:14,28`).
- **Members:** `AccessCheckBody` (`members/.../dtos.ts:467-470`) ganha `profileId?` (uuid). Com ele, `AccessCheckService.execute` (`access-check.service.ts:70`) lê `ParentControlsService.forChild(profileId)` e a resposta ganha `clube: boolean`. A rota é a mesma (`internal.routes.ts:73`). Falha ao ler as chaves sobe como 5xx: o hub fecha.
- **Hub:**
  - no servidor do Clube Kids (`clube-dos-criadores`, `audience: 'kids'`), com sessão de perfil Kids e fora da equipe, o access-check vai com o `profileId` e entra no micro-cache com o perfil na chave;
  - só `clube === false` fecha (members antigo, sem o campo = ligado);
  - fechado: não lê nem escreve (o servidor inteiro, inclusive "Recados da equipe"). O detalhe devolve o teaser com `lockReason: 'parent'`;
  - `GET /hub/my-threads` tira os tópicos do Clube (o sino de respostas some);
  - falha do members: o detalhe responde "não consegui verificar" (`unavailable`), como hoje.
- **Kids:**
  - aba Limites (`app/pais/_components/child-limits.tsx`): a chave "Deixar <nome> participar do Clube dos Criadores", pela rota de sempre (`parentChildControls`, campo `clube` da régua do core);
  - a página `/clube-dos-criadores` mostra a tela neutra `KidsClubeOffByParent` quando `lockReason === 'parent'`, com a frase do core, sem compra.

---

## 8. As telas do Kids (regra adotada 70)

- **Menu** (`components/kids/nav.ts:96-101`, `app-sidebar.tsx`, `mobile-nav.tsx`, `(app)/layout.tsx`):
  - o layout lê `GET /hub/my-walls` uma vez por requisição (`getMyWallsReadonly`, `cache`, prazo de 1,5 s como o `jogoLiberado` em `layout.tsx:84-97`);
  - na parte Comunidade, "Mural dos Criadores" sai só com `creators === 'not-in-plan'`;
  - entra um filho por mural de instituição (`/murais/<instituição>`, rótulo `wallNavLabel`, ícone `Sparkles`). `visibleChildren` recebe os murais;
  - `navMatch` acende Comunidade também em `/murais` (como o `/maestrias`), e `backToSection` volta para a Comunidade;
  - leitura falha = o menu de hoje.
- **Comunidade** (`(app)/comunidade/page.tsx:95-111`): com `not-in-plan` e um mural de instituição, o herói vira o do mural (rótulo do mural, "Jogue as criações da turma", o texto de hoje, botão "Abrir o mural" para `/murais/<id>`). Com `not-in-plan` e nenhum mural, o herói some.
- **Início:** o cartão do desafio do mês (`ChallengeCard`, link em `challenge-card.tsx:47`) some com `not-in-plan`.
- **Curso:** o link "Abrir o Mural" de `publication-status.tsx:43` recebe `muralHref` (a página do curso passa o primeiro mural de instituição quando `not-in-plan`; senão o de hoje).
- **Borda do app:** `proxy.ts` ganha `'/murais'` em `protectedPrefixes`.
- **Página nova** `/murais/[instituicao]` (`page.tsx` e `loading.tsx`):
  - confere o uuid e procura o mural em `getMyWallsReadonly()`; fora da lista, `notFound()`;
  - desenha o cabeçalho da C4 (`components/kids/kids-institution-wall.tsx`) e o `KidsSpaceViewClient` com `slug = institutionWallSlug(id)`, `mode="wall"`, `challenge={null}` e o `remixTier` pela mesma régua da página do Mural (`mural-dos-criadores/page.tsx:31-71`);
  - `KidsSpaceViewClient` ganha `wallFilters` (os chips mandam `grade` e `mine=1` à lista) e esconde a ordem "Mais jogados" no mural da instituição;
  - `pickInitialChannel` (`space-channel.ts`) passa a escolher `parede` ou, sem ele, o primeiro canal (o hub só devolve o canal do segmento da criança);
  - "Publicar um jogo" leva a `/criar` quando o menu tem o Estúdio; sem ele, o botão não aparece;
  - o selo "Novo" vale nos jogos publicados nos últimos 7 dias (`isNewWallPost`);
  - pausado: "O mural está pausado. Dá para ver e jogar, mas não publicar agora." Sem ano: "O mural da escola abre quando a escola informar o seu ano."
- **Área dos pais, página da inscrição** (`app/pais/inscricao/[id]/inscricao-status-client.tsx`): numa inscrição confirmada de clínica, o bloco "Mural da <clínica>" com o estado e a caixa de autorização (textos na 13.4), pelo atalho novo `api/codigo/inscricoes/[id]/mural/route.ts` (`requireParentGateAccountOnly`).
- **O Arquipélago fica com o Lote 25.** A entrada do menu já depende do `liberado` do jogo e, na validação, só aparece para a equipe (`layout.tsx:84-97`). O menu por degrau (C2 e C5: "O Arquipélago, como o Mural e o Clube dos Criadores, aparece só para quem paga o plano de R$ 97") é do lote do espaço da escola.

---

## 9. Banco

### 9.1 Hub (`0026_institution_walls` gerada; `0027_walls_mark` `--custom`)

`spaces` (colunas novas, todas nulas ou com padrão, sem quebrar linha antiga):
- `wall_kind text` + CHECK `spaces_wall_kind_check` (`wall_kind is null or wall_kind in ('criadores','instituicao')`);
- `institution_id uuid`, `institution_kind text` (CHECK com `escola|clinica|parceira`), `institution_name varchar(160)`, `institution_status text` (CHECK `em_uso|pausada|encerrada`), `wall_open boolean not null default true`, `institution_sync_version bigint`;
- único parcial `spaces_institution_uq (institution_id) where institution_id is not null`;
- CHECK `spaces_institution_wall_check`: `(coalesce(wall_kind,'') = 'instituicao') = (institution_id is not null)` e, com `institution_id`, os outros campos da instituição não nulos.

`channels`: `segment text` + CHECK (`segment is null or segment in ('anos-iniciais','anos-finais','ensino-medio')`).

`threads`:
- `author_grade text` + CHECK do vocabulário (`ef1`…`em3`, nulo permitido);
- `moderation_source text` + CHECK (`equipe|instituicao`, nulo = equipe, linhas antigas).

`comments`: `moderation_source text`, a mesma regra.

Tabela nova `wall_participants`: `space_id uuid` (FK `spaces` em cascata), `profile_id uuid`, `created_at timestamptz not null default now()`, PK `(space_id, profile_id)`.

O vocabulário vai como texto com CHECK escrito das listas do core.

`0027_walls_mark` (à mão, idempotente): `update hub.spaces set wall_kind = 'criadores' where wall_kind is null and ((slug = 'mural-dos-criadores' and audience = 'kids') or (slug = 'mural-dos-criadores-adulto' and audience = 'adult'))`. O CHECK novo vale para essas linhas (sem `institution_id`).

⚠️ Antes do push, confira na staging: `select slug, wall_kind from hub.spaces where wall_kind is not null`. Sem a marca, o Compartilhar do Mural dos Criadores recusaria tudo.

### 9.2 Instituições (`0007_mural` gerada; `0008_mural_rls` `--custom`)

`institutions`:
- `mural_on boolean not null default false`;
- `mural_sync_requested_at timestamptz not null default now()`;
- `mural_synced_at timestamptz`.

`enrollments`: `mural_consent_at timestamptz` + CHECK `enrollments_mural_consent_check` (`mural_consent_at is null or (status = 'confirmada' and profile_id is not null)`).

As linhas de hoje passam. O CHECK obriga TODO caminho que tira a inscrição de `confirmada` a zerar a autorização no mesmo UPDATE (hoje, `enrollment.repository.ts:526`).

`0008_mural_rls`:
- `update institutions.institutions set mural_on = true where kind <> 'clinica'`: escola e parceira começam ligados; a clínica, desligada (regra 10);
- `GRANT UPDATE (mural_on, mural_sync_requested_at, updated_at) ON institutions.institutions TO institutions_tenant`. O espaço hoje só lê `institutions` (`0001_tenant_isolation.sql:51`), e a coordenação liga o mural pelo espaço. Permissão por coluna: o espaço continua sem mudar nome, situação ou tipo. A política `institutions_tenant_isolation` (`:63-66`) já limita à própria instituição;
- `enrollments` já tem `UPDATE` para o espaço (`0004_enrollments_rls.sql:10`): nada novo ali.

Nenhuma tabela nova no `institutions`: a bateria que confere "tabela sem política" não muda.

---

## 10. Serviços

### 10.1 Hub

Rotas novas e mudadas (todas exigem o `x-internal-token`):

| Rota | Quem | O quê |
|---|---|---|
| `GET /hub/my-walls` | aluno Kids (perfil) | `MyWallsView` (3.4) |
| `GET /hub/spaces/:slug` | aluno | ganha `wall?: HubWallInfo` (murais) e `lockReason?: 'parent'` (Clube); mural de instituição sem acesso: 404 |
| `GET /hub/channels/:id/threads` | aluno | query nova `grade` (vocabulário do core; só no mural da escola) e `mine=1` (só do próprio autor); no mural da instituição, `sort=plays` dá 400 `VALIDATION_ERROR` |
| tópicos e comentários (views) | todos | `authorGrade` (nulo fora da escola) |
| `POST /hub/internal/showcase-thread-studio[/prepare\|/update]` e `...-standalone[...]` | aluno + `member-shell` | `spaceSlug` aceita o mural da instituição; `existing` traz `wall`; `asNewPost` com o post em outro mural: 409 `SHOWCASE_OTHER_WALL` |
| `POST /hub/internal/showcase-source` | aluno + `member-shell` | ganha `wall: { slug } \| null` |
| `POST /hub/internal/showcase-move` (nova) | aluno + `member-shell` | 4.4 |
| `POST /hub/institution/:institutionId/threads/:id/hide` e `.../comments/:id/hide` (novas) | quem cuida do mural (vínculo) | 5.2 |
| `PUT /hub/internal/institution-walls/:institutionId` (nova) | consumidor `institutions` (`x-consumer-id`, molde do `code-plan-payers` do members) | a sincronização |
| `GET /hub/my-moderation`, `GET /hub/admin/appeals` | | `removedBy` |

**A sincronização** (`InstitutionWallService.sync`, novo):
- corpo validado por `parseInstitutionWallSyncInput` (core); inválido: 400;
- transação com `select ... for update` do servidor da instituição;
- `version` menor ou igual à guardada: `{applied: false, spaceSlug}`;
- sem servidor e situação `em_uso` ou `pausada`: cria o servidor e os canais (2.3);
- sem servidor e `preparando` ou `encerrada`: `{applied: false, spaceSlug: null}`;
- com servidor: atualiza nome, tipo, situação (`encerrada` → `status = 'archived'`; as outras → `active`), `wall_open = muralOn` e troca `wall_participants` pela lista (só clínica; nas outras, vazia);
- apaga o micro-cache dos participantes e responde `{applied: true, spaceSlug}`.

**Leituras:**
- `listShowcaseByAuthor` (`thread.repository.ts:575`, o perfil público) só lê murais sem `institution_id` (regra adotada 67; `Clinica.txt:156`);
- `listShowcaseByAuthors` (o relatório dos pais, a própria família), `showcaseStatsByAuthor`, `myPlayableShowcase`, `activityByAuthors` e `isPlayable` ficam como estão;
- `listSpaces` tira os murais de instituição;
- `GET /hub/spaces/:slug` de um mural de escola traz em `wall.grades` os anos com jogo visível no canal da criança (consulta `distinct author_grade`).

**Equipe e Admin do hub:**
- `SpaceAdminService` e `ChannelAdminService` recusam mexer em mural de instituição (409 `INSTITUTION_WALL_MANAGED`);
- `ModerationService.hideThread`/`hideComment`/`rejectThread` gravam `moderation_source = 'equipe'`;
- `ModerationFeedbackService` monta `removedBy`.

**Env:** sai `SHOWCASE_WALL_SLUGS` (e o teste dele em `tests/unit/env.test.ts`); fica `SHOWCASE_WALL_CHANNEL_SLUG`.

**`MembersGateway.checkAccess`** (`members-http.gateway.ts:159-190`) ganha `profileId?` e passa a ler `familyTier` e `clube` da resposta.

### 10.2 Repositórios do hub

- `CommunityReadRepository`: `Space` ganha `wallKind`, `institution: { id, kind, name, status, open } | null`; `Channel` ganha `segment`. Métodos novos: `findActiveSpaceByChannelId`, `listInstitutionWalls(institutionIds)`, `wallGrades(channelId)`.
- `InstitutionWallRepository` (novo, Drizzle): `findByInstitution` com trava, `createWall`, `updateWall`, `replaceParticipants`, `isParticipant`.
- `ThreadRepository`:
  - `ListThreadsOpts` ganha `grade?`, `authorId?` e `participantsOfSpace?` (a clínica);
  - `listComments` ganha o filtro de participantes;
  - `moveShowcaseThread({ threadId, authorId, toChannelId, authorGrade, now })` → `{ thread } | null`;
  - `CreateShowcaseThreadInput.authorGrade?`.
- ⚠️ Datas em `db.execute` cru: ISO na escrita e `Date` na leitura (gotcha 9 do hub).

### 10.3 Instituições

- **Domínio** (`src/domain/mural.ts`, novo): portas e erros (`MURAL_NOT_CLINIC` 409 "Só o mural da clínica liga e desliga."; `MURAL_CONSENT_NOT_ALLOWED` 409 "Esta inscrição ainda não pode autorizar o mural.").
- **Repositório:**
  - `institution.repository.ts`: `setMuralOn` (espaço por `withInstitution`, equipe por `withStaff`), `markMuralSync` (na mesma transação de toda mudança), `listPendingMuralSync`, `markMuralSynced(id, requestedAt)` com `greatest`, `muralSnapshot(id)` (tipo, nome, situação, `mural_on`, participantes: perfis distintos de inscrições `confirmada` com `mural_consent_at`, até `MAX_WALL_PARTICIPANTS`);
  - `enrollment.repository.ts`: `setMuralConsent(enrollmentId, accountId, consent)` e o fim da inscrição zerando `mural_consent_at`.
- **Serviço** (`src/application/institution-mural.service.ts`, novo):
  - `familySetConsent` (a conta da inscrição, a clínica, `confirmada`; idempotente);
  - `adminView`/`staffSet` (com motivo de 10 a 500, gravado como entrada da equipe, molde do `staffIndicate` do Lote 16);
  - `spaceView`/`spaceSet` (coordenação, com o vínculo conferido na hora no auth por `checkStaffLink`, como no Lote 16);
  - `syncNow(institutionId)` depois do commit.
- **Ciclo** (`src/application/mural-sync-cycle.ts`, novo, molde do `courtesy-cycle.ts`):
  - 30 s depois do boot e a cada `MURAL_SYNC_INTERVAL_MS`; não sobe com `NODE_ENV=test`;
  - lock de sessão numa conexão reservada, com chave nova (documentada no CLAUDE.md, diferente da do ciclo da cortesia);
  - uma volta por vez, `stop()` espera a volta em voo;
  - falha: fica pendente e registra o erro uma vez por instituição a cada volta.
- **Ganchos:** `InstitutionAdminService.create` grava `mural_on = institutionMuralDefaultOn(kind)`; `update` (`institution-admin.service.ts:139-150`) marca a sincronização quando muda nome ou situação; `InstitutionEnrollmentService.end` (`:549`) zera a autorização e marca a sincronização da clínica.
- **Cliente da borda** (`gateway.client.ts`): `syncInstitutionWall(institutionId, input)` → `PUT /hub/internal/institution-walls/:id`, com a mesma assinatura HMAC; o nulo responde `unavailable`.
- **Views:** `InstitutionEnrollmentView` ganha `mural: EnrollmentMuralView | null` (clínica confirmada; senão `null`).
- **Rotas:**
  - `POST /institutions/enrollments/:id/mural` `{consent: boolean}` (família, `familyAccount(headers, {write: true})`) → `{enrollment}`;
  - `GET|POST /institutions/admin/institutions/:id/mural` (equipe lê; admin muda, `{on, reason}`);
  - `GET|POST /institutions/space/:institutionId/mural` (`institutionMuralManager`: o `institutionManager` de `auth.ts:141-174` com o papel de `isMuralToggleRole`), `{on}`.
- **Env:** `MURAL_SYNC_INTERVAL_MS` (padrão 300000, `0` desliga).

### 10.4 Members

Só o `profileId` e o `clube` no access-check (seção 7). `AccessCheckService` recebe o `ParentControlsService` pelo `composition-root.ts`. Sem migration.

---

## 11. Borda

Config real (`gateway.config.ts`, serviço `hub`, `hubInternalTransforms`):
- `hub-my-walls`: GET `/hub/my-walls`, JWT, conta ativa, 300/min por principal.
- `hub-showcase-move`: POST `/hub/internal/showcase-move`, a régua das rotas de publicação (`mode: 'all'`, `['jwt', 'hmac']`, `allowedConsumers: ['member-shell']`, conta ativa, `SMALL_JSON_BODY_BYTES`, 30/min por principal), molde de `hub-showcase-source` (`:4686-4700`).

Módulo opcional das instituições (`institutions-routes.ts`; sem `INSTITUTIONS_URL`, nada disso existe). `institutionsGatewayFromEnv` ganha `hubTransforms` nas opções, como o `membersTransforms` do Lote 16:
- `hub-internal-institution-wall-sync`: PUT `/hub/internal/institution-walls/:institutionId`, `service: 'hub'`, HMAC só do consumidor `institutions`, `hubTransforms`, 64 KB, 600/min por principal. Entra em `INSTITUTIONS_CONSUMER_ROUTE_IDS`.
- `hub-institution-thread-hide` e `hub-institution-comment-hide`: POST `/hub/institution/:institutionId/threads/:id/hide` e `.../comments/:id/hide`, `service: 'hub'`, JWT de conta ativa sem papel (o hub confere o vínculo), 4 KB, 60/min, `audit: {}`.
- `institutions-enrollment-mural`: POST `/institutions/enrollments/:id/mural`, a escrita da família (10/min, 4 KB, `audit: {}`, 15 s).
- `institutions-admin-mural-get` (GET, equipe, 120/min) e `institutions-admin-mural-set` (POST, admin, `audit: {}`, 4 KB).
- `institutions-space-mural-get` (GET, 120/min) e `institutions-space-mural-set` (POST, 10/min, 4 KB, `audit: {}`, 15 s).

`kids-access-policy.ts`:
- aluno: `/hub/internal/showcase-move` entra na lista exata de POST (`:22-38`). Antes do `return` final (`:102-109`), `/hub/institution/` é negado ao aluno: o prefixo `/hub/` liberaria;
- responsável: o padrão do POST (`:88-89`) passa a `(child|end|courtesy|mural)`. O responsável segue sem `/hub/*`;
- `/hub/my-walls` passa pelo prefixo `/hub/` do aluno (sem mudança).

`route-registry`: nenhum literal novo colide (`showcase-move` ≠ `showcase-source`; `/hub/institution/...` tem 6 segmentos).

---

## 12. BFF e apps

### 12.1 Member-shell

- `routes/hub.ts`: `hubMyWalls` (GET; no adulto, 404); `hubChannelThreads` repassa `grade` (vocabulário do core) e `mine=1`, recusa outro valor com 400.
- `routes/studio.ts`: 4.5.
- `routes/institution-enrollment.ts`: `institutionEnrollmentMural` (POST `{consent: boolean}`, mesma régua das escritas: só o responsável, sem perfil e sem suporte, mesma origem, id em uuid). A resposta passa pela guarda. `KNOWN_ERRORS` ganha `MURAL_CONSENT_NOT_ALLOWED`.
- `lib/institution-enrollment.ts`: a guarda aceita `mural` ausente (serviço antigo), `null` ou `{on, consent, consentAt}`.
- `lib/kids-walls.ts` (novo, puro): `readWallFromForm`, `wallUrl(slug, threadId?)`, `shareWallsOf(view: MyWallsView): StudioShareWalls`.
- `lib/studio-publication-adapter.ts`: `createStudioShareWalls()` (lê `/api/hub/my-walls`); `createStudioShareStatus` lê `wall`.
- `server/clients.ts`: `hub.myWalls()`, `hub.myWallsReadonly()` (`React.cache`), `hub.moveShowcase()`, o `wall` nos tipos do `prepare` e do `showcaseSource`, e `institutions.setEnrollmentMural()`.
- `lib/types.ts`: `HubSpaceView.wall?`/`lockReason?`, `HubThreadView.authorGrade?`, `MyModeratedView.removedBy?`.
- `components/hub/moderation-notices.tsx`: a frase do `removedBy`.
- `components/creator/use-studio-share.ts` e `components/studio/studio-block.tsx`: `walls` e o campo `wall`. `LessonPlayerContextValue.shareWalls?` (opcional; só o Kids passa).
- `lib/kids-bff-policy.ts` não muda: `/api/hub/*` é do aluno e `/api/codigo/*` do responsável.

### 12.2 Kids

As telas da seção 8 e os atalhos de 1 a 3 linhas: `app/api/hub/my-walls/route.ts`, `app/api/codigo/inscricoes/[id]/mural/route.ts`. O player da aula passa `shareWalls`.

### 12.3 Pacote `studio`

`src/studio/share.ts`, `src/components/layout/ShareDialog.tsx`, `src/core/i18n/shared/pt-BR.ts` e `en.ts` (as chaves novas nos dois; o teste de paridade, se houver, acompanha). Nenhum arquivo gerado muda: o perfil de validação do `studio-runtime` só lê `studio/src/check/clickTargetInPage.ts` (`studio-runtime/scripts/validation-profile.ts:17,37-44`).

### 12.4 Admin

- `src/app/admin/instituicoes/[id]/institution-mural.tsx` (novo), posto em `institution-detail-client.tsx`:
  - na clínica: o estado, "Ligar o mural da <clínica>" ou "Desligar o mural", com o campo de motivo, e quantas famílias autorizaram;
  - na escola e na parceira: a frase de que o mural está ligado;
  - em todas: "O mural ainda está sendo preparado." enquanto `pendingSync`.
- BFF: `src/app/api/admin/institutions/[id]/mural/route.ts` (GET e POST, molde dos `route.ts` do Lote 11), `src/server/institutions.ts`, `src/lib/institutions.ts` (a frase do `MURAL_NOT_CLINIC`).
- Moderação: `lib/hub-types.ts` e `moderacao/moderation-client.tsx` mostram o `removedBy` nos pedidos de revisão.

---

## 13. Textos

Da especificação, ajustados ao vocabulário da regra 16 e à regra adotada 16 (nenhuma frase usa artigo ou pronome para a criança; o nome da instituição vai por `institutionPhrase`). Moram no core (seção 15.3), com testes de cópia, e passam pelos guardas `copy-vocabulario`, `copy-sem-travessao` e `copy-sem-ia` do Kids.

### 13.1 C4, o mural (Kids)

- Menu e título: "Mural da escola" | "Mural da clínica" | "Mural do projeto". Com dois murais do mesmo tipo: "Mural · <nome>".
- Subtítulo (`wallSubtitle`):
  - escola com anos: "Jogos do 6º e do 7º ano do Colégio Araucária. Só essas turmas veem este mural." Com um ano: "Jogos do 6º ano do Colégio Araucária. Só essa turma vê este mural." No ensino médio: "Jogos da 1ª e da 2ª série …";
  - escola sem jogo ainda: "Jogos dos anos finais do Colégio Araucária. Só essas turmas veem este mural." ("dos anos iniciais", "do ensino médio");
  - clínica: "Jogos das crianças da Clínica Girassol que participam do mural. Só quem participa vê este mural.";
  - projeto: "Jogos das crianças do Projeto Semear. Só quem faz parte do projeto vê este mural."
- Botão: "Publicar um jogo". Filtros: "Todos os jogos", "6º ano", "7º ano", "Os meus" (o ensino médio: "1ª série"). Cartão: "de Sofia · 6º ano", "Jogar", selo "Novo".
- Cartão do fim (`wallCareTexts`): título "Quem cuida deste mural"; texto "A equipe do Sistema Zero e a escola cuidam do que aparece aqui. Publicar um jogo no mural da escola conta para a sua Jornada." (na clínica: "e a clínica", "no mural da clínica"; no projeto: "e o projeto", "no mural do projeto").
- Vazio: "Ainda não há jogos neste mural." e, com a publicação aberta, "Publique o seu e ele aparece aqui."
- Pausado: "O mural está pausado. Dá para ver e jogar, mas não publicar agora."
- Sem ano: "O mural da escola abre quando a escola informar o seu ano."

### 13.2 Compartilhar (pacote `studio`, chaves novas)

- `share.wall.heading`: "Onde publicar".
- As opções (nome e quem vê, vindos do adaptador): "Mural dos Criadores" / "Com crianças do Brasil inteiro."; "Mural da escola" / "Só as turmas do Colégio Araucária veem."; "Mural da clínica" / "Só quem participa do mural da Clínica Girassol vê."; "Mural do projeto" / "Só quem faz parte do Projeto Semear vê."
- `share.title.wall`: "Compartilhar no {wall}"; `share.update.title.wall`: "Atualizar no {wall}"; `share.success.body.wall`: "Seu projeto já está no {wall}."
- `share.wall.moveNote`: "Este jogo está no {from}. Publicar aqui leva o jogo para o {to}: um jogo fica em um mural só. Os comentários e as reações de lá não vêm junto."
- `share.wall.moveAction`: "Mudar de mural". `share.success.movedHeading`: "Seu jogo mudou de mural! 🎉". `share.success.movedBody`: "O link de jogar continua o mesmo."
- `share.wall.none`: "Ainda não há mural aberto para você publicar."
- Recusas (do hub, passam pelo `showcaseFailureBody`): `WALL_CLOSED` "Este mural não está aberto para publicar agora."; `WALL_GRADE_MISSING` "Para publicar no mural da escola, a escola precisa informar o seu ano."; `SHOWCASE_MOVE_NOT_ALLOWED` "Este jogo está fora do ar e não pode mudar de mural agora."; `SHOWCASE_OTHER_WALL` "Este jogo já está em outro mural. Escolha esse mural para atualizar, ou mude o jogo de mural."

### 13.3 Avisos da equipe

"A escola tirou do ar." | "A clínica tirou do ar." | "O projeto tirou do ar." O pedido de revisão é o de hoje.

### 13.4 Área dos pais, página da inscrição (B10 adaptada)

- Título: "Mural da Clínica Girassol".
- Desligado: "O mural da clínica está desligado. Se a clínica ligar, Theo só participa com a sua autorização."
- Ligado: "O mural da clínica está ligado. Theo só participa com a sua autorização."
- Caixa: "Deixar Theo participar do mural da clínica. As outras famílias da clínica vão ver os jogos de Theo e saber que Theo tem atendimento ali."
- Depois de salvar: "Autorização guardada." / "Theo não participa mais do mural da clínica."

### 13.5 Admin, bloco "Mural"

- Clínica desligada (E6 adaptada): "Desligado. Se ligar, cada família decide, na área dos pais, se a criança participa. Quem não autorizar não aparece." Botão "Ligar o mural da Clínica Girassol".
- Clínica ligada: "Ligado. 4 famílias autorizaram." Botão "Desligar o mural".
- Escola: "O mural da escola está ligado para as crianças com vínculo, separado por segmento." Projeto: "O mural do projeto está ligado para as crianças com vínculo."
- Pendente: "O mural ainda está sendo preparado."
- O campo de motivo: o mesmo do "Entrar no espaço" (10 a 500).

### 13.6 Clube

- Aba Limites: "Deixar <nome> participar do Clube dos Criadores", com a dica "Desligada, <nome> não vê o Clube nem escreve nele. O que <nome> já escreveu continua lá."
- Tela da criança: "O Clube dos Criadores está desligado para você agora." (`CLUBE_OFF_BY_PARENT_MESSAGE`).

---

## 14. Riscos e como cada um fecha

1. **Vazar mural entre instituições.**
   - O vínculo vem do token: a borda remove o cabeçalho que o navegador manda (teste do Lote 10).
   - O hub decide por pedido pela regra pura, antes do `accessConfig`. O `accessConfig` gravado é "ninguém".
   - O id na URL não autoriza; o mural de outra instituição responde 404.
   - Fora da lista geral de servidores, do perfil público, da prateleira do desafio e do Mural dos Criadores.
   - Na clínica, só participantes de agora aparecem (posts e comentários).
   - A troca de mural esconde os comentários e apaga as reações.
   - A bateria percorre caminho por caminho (16.2).
2. **Criança sem vínculo publicando.**
   - O destino exige o vínculo `aluno` da instituição e o mural aberto (e a autorização na clínica).
   - O slug do formulário só escolhe, o hub confere de novo.
   - A equipe sem vínculo de aluno não publica no mural da instituição.
   - O vínculo encerrado vale até a renovação (15 min); o interruptor e a autorização valem na sincronização.
3. **Post órfão ao trocar de mural.**
   - A troca é um UPDATE no MESMO registro, numa transação, na ordem de trava da moderação.
   - A reserva da publicação, os arquivos e o `/jogar` continuam apontando para ele.
   - Nada entra na fila de limpeza.
   - Teste de banco (16.2).
4. **Cursos gravados que publicam no Mural.**
   - Com só o Mural dos Criadores, o adaptador manda o mesmo pedido de hoje (ou nenhum `wall`) e o diálogo é o de hoje.
   - A marca da migration substitui a lista em variável; um espaço curado sem marca segue recusado.
   - O teste do BFF confere o corpo enviado ao hub byte a byte para a aula (Cadê, Chave e Ilha do Farol publicam pelo bloco Estúdio da aula).
   - A conferência da marca na staging (9.1).
5. **Revelar o atendimento na clínica.**
   - O mural começa desligado e só participa quem a família autorizou.
   - Tirar a autorização tira os jogos e comentários da vista na hora.
   - O perfil público não lista os jogos.
   - O `/jogar` não diz o mural.
   - O irmão na mesma conta não tem o vínculo e não vê.
6. **A instituição tirar do ar por engano ou por quem saiu.**
   - Só esconder (reversível pelo recurso, a equipe decide).
   - A trilha em `moderation_actions` e no `audit_logs` da borda.
   - O vínculo do token vale até 15 min depois de encerrado.
7. **A projeção atrasar.** Empurrão depois do commit, ciclo de 5 min e versão que só sobe. Hub fora: o `institutions` guarda o pedido.
8. **O Clube fechar por engano.** Só `clube === false` fecha; members antigo = ligado; falha do members = "não consegui verificar" (com repetição), nunca uma porta aberta errada.
9. **Ordem de deploy.** 0.5: cada metade nova com a outra antiga cai no comportamento de hoje.

---

## 15. Divisão para implementar

Três rodadas, sem arquivos em comum entre os agentes da mesma rodada:
1. **Core sozinho** (os tipos e as réguas da 15.3), com os testes.
2. Em paralelo:
   - **Agente A**: hub, institutions, members e api-gateway;
   - **Agente B**: member-shell, community-kids, studio e Admin.

O A não mexe em app nem em biblioteca de tela; o B não mexe em serviço. Os dois falam pelas rotas das seções 10 e 11 e pelos tipos abaixo. O B pode começar pelas telas com este contrato e ligar ao core quando a rodada 1 terminar.

### 15.1 Agente A

- **hub:**
  - `schema.ts`, migrations `0026` e `0027` com o snapshot e o journal;
  - `domain/space/space.ts`, `domain/space/institution-wall.ts` (novo), `domain/thread/thread.ts`, `domain/hub-errors.ts`;
  - `domain/ports/{community-read-repository,thread-repository,members-gateway,institution-wall-repository (novo),moderation-repository}.port.ts`;
  - `application/access/access-resolution.service.ts`, `application/showcase/showcase.service.ts`, `application/institution-walls/institution-wall.service.ts` (novo), `application/moderation/{moderation,feedback}.service.ts`, `application/community-admin/community-admin.service.ts`, `application/read-community/read-community.service.ts`, `application/threads/thread.service.ts`, `application/mappers/*`;
  - `infrastructure/persistence/drizzle/{community-read,thread,moderation,institution-wall (novo)}.repository.ts`, `infrastructure/gateways/members-http.gateway.ts`, `infrastructure/config/env.ts`;
  - `interfaces/http/{auth,dtos,error-handler}.ts`, `routes/{spaces,threads,showcase,moderation,admin,institution (novo),internal}.routes.ts`, `server.ts`, `composition-root.ts`;
  - `scripts/seed-community-spaces.ts`;
  - os falsos e o `helpers.ts` dos testes e os testes da 16.2;
  - `CLAUDE.md`.
- **institutions:**
  - `schema.ts`, migrations `0007` e `0008` com o snapshot e o journal;
  - `domain/mural.ts` (novo), `domain/invitation.ts` (a interface do cliente), `domain/enrollment.ts`;
  - `application/institution-mural.service.ts` e `application/mural-sync-cycle.ts` (novos), `application/{institution-admin,institution-enrollment}.service.ts`;
  - `infrastructure/persistence/drizzle/{institution,enrollment}.repository.ts`, `infrastructure/gateways/gateway.client.ts`, `infrastructure/config/env.ts`;
  - `interfaces/http/{mural.routes.ts (novo),admin.routes.ts,enrollment.routes.ts,auth.ts,server.ts}`, `composition-root.ts`;
  - os testes da 16.3 e o `CLAUDE.md`.
- **members:** `interfaces/http/dtos.ts` (`AccessCheckBody`), `interfaces/http/routes/internal.routes.ts:73`, `application/access-check/access-check.service.ts`, `composition-root.ts`, os testes da 16.4 e o `CLAUDE.md`.
- **api-gateway:** `gateway.config.ts`, `src/infrastructure/config/institutions-routes.ts`, `src/application/auth/kids-access-policy.ts`, os testes da 16.5 e o `CLAUDE.md`.

### 15.2 Agente B

- **member-shell:** `routes/{hub,studio,institution-enrollment}.ts`, `lib/{kids-walls.ts (novo),studio-publication-adapter.ts,institution-enrollment.ts,types.ts}`, `server/clients.ts`, `components/hub/moderation-notices.tsx`, `components/creator/use-studio-share.ts`, `components/studio/studio-block.tsx`, o tipo do `LessonPlayerContextValue`, os testes da 16.6 e o `CLAUDE.md`.
- **community-kids:**
  - `src/app/(app)/murais/[instituicao]/{page,loading}.tsx` (novos), `src/components/kids/{kids-institution-wall.tsx (novo),kids-clube-off.tsx (novo),kids-space-view-client.tsx,space-channel.ts,nav.ts,app-sidebar.tsx,mobile-nav.tsx,publication-status.tsx,challenge-card.tsx}`;
  - `src/app/(app)/{layout,page,comunidade/page,clube-dos-criadores/page,cursos/[slug]/page}.tsx`, o cliente da aula (passa `shareWalls`);
  - `src/app/pais/_components/child-limits.tsx`, `src/app/pais/inscricao/[id]/inscricao-status-client.tsx`;
  - `src/proxy.ts`, os atalhos `app/api/hub/my-walls/route.ts` e `app/api/codigo/inscricoes/[id]/mural/route.ts`, `src/server/*` (a leitura do layout);
  - os testes da 16.7, os guardas de cópia e o `CLAUDE.md`.
- **studio:** `src/studio/share.ts`, `src/components/layout/ShareDialog.tsx` e o teste, `src/core/i18n/shared/{pt-BR,en}.ts`, `CLAUDE.md`.
- **Admin:** `src/app/admin/instituicoes/[id]/{institution-mural.tsx (novo),institution-detail-client.tsx}`, `src/app/api/admin/institutions/[id]/mural/route.ts` (novo), `src/server/institutions.ts`, `src/lib/{institutions,hub-types}.ts`, `src/app/admin/moderacao/moderation-client.tsx`, os testes da 16.8 e o `CLAUDE.md`.

### 15.3 A interface exata

**`@sistemazero/core/institutions`** (arquivo novo `src/institutions/walls.ts`, reexportado no fim do `index.ts`; importa `CREATOR_SHOWCASE_SLUGS` de `../creations/community-access`)
```ts
export const CREATORS_WALL_SLUG: 'mural-dos-criadores' // = CREATOR_SHOWCASE_SLUGS.kids
export const WALL_KINDS = ['criadores', 'instituicao'] as const
export type WallKind = (typeof WALL_KINDS)[number]

export const WALL_SEGMENTS = ['anos-iniciais', 'anos-finais', 'ensino-medio'] as const
export type WallSegment = (typeof WALL_SEGMENTS)[number]
export const WALL_SEGMENT_LABELS: Readonly<Record<WallSegment, string>> // 'Anos iniciais' | 'Anos finais' | 'Ensino médio'
export function isWallSegment(value: unknown): value is WallSegment
/** Regra adotada 4: ef1–ef5 anos iniciais; ef6–ef9 anos finais; em1–em3 ensino médio. */
export function wallSegmentOfGrade(grade: InstitutionGrade): WallSegment

export const INSTITUTION_WALL_CHANNEL = 'parede'
/** Escola: os três segmentos, nesta ordem; clínica e parceira: só `parede`. */
export function institutionWallChannels(
  kind: InstitutionKind,
): ReadonlyArray<{ slug: string; name: string; segment: WallSegment | null }>

/** `mural-<id>` em minúsculas. */
export function institutionWallSlug(institutionId: string): string
export function parseInstitutionWallSlug(slug: string): string | null
/** O Mural dos Criadores Kids ou um mural de instituição. */
export function isKidsWallSlug(slug: string): boolean

/** Escola: gestao, coordenacao, professor. Clínica e parceira: coordenacao. */
export const INSTITUTION_WALL_STAFF_ROLES: Readonly<Record<InstitutionKind, readonly InstitutionStaffRole[]>>
export function isInstitutionWallStaffRole(kind: InstitutionKind, role: InstitutionLinkRole): boolean
/** kind !== 'clinica' */
export function institutionMuralDefaultOn(kind: InstitutionKind): boolean
/** Só a clínica liga e desliga. */
export function institutionMuralToggleable(kind: InstitutionKind): boolean
/** clinica + coordenacao */
export function isMuralToggleRole(kind: InstitutionKind, role: InstitutionLinkRole): boolean

export const MAX_WALL_PARTICIPANTS = 1000
export interface InstitutionWallSyncInput {
  kind: InstitutionKind
  name: string // normalizeInstitutionName
  status: InstitutionStatus
  muralOn: boolean
  /** Perfis autorizados (uuid, sem repetir); só na clínica; vazio nas outras. */
  participants: string[]
  /** Inteiro positivo (ms do pedido); só sobe. */
  version: number
}
export function parseInstitutionWallSyncInput(input: unknown): InstitutionWallSyncInput | null
export interface InstitutionWallSyncResult {
  applied: boolean
  spaceSlug: string | null
}

export interface MyWallView {
  slug: string
  kind: WallKind
  institution: { id: string; kind: InstitutionKind; name: string } | null
  segment: WallSegment | null
  canPublish: boolean
  paused: boolean
}
export interface MyWallsView {
  creators: 'open' | 'locked' | 'not-in-plan'
  walls: MyWallView[]
  defaultWall: string | null
}
/**
 * O padrão do Compartilhar (regra adotada 63): o mural do post de agora, se a criança ainda
 * publica nele; senão o Mural dos Criadores; senão escola, projeto e clínica, nessa ordem.
 */
export function defaultWallSlug(walls: readonly MyWallView[], current?: string | null): string | null

/** O que o detalhe do servidor traz de um mural (`GET /hub/spaces/:slug`). */
export interface HubWallInfo {
  kind: WallKind
  institution: { id: string; kind: InstitutionKind; name: string } | null
  segment: WallSegment | null
  /** Anos com jogo visível no canal da criança (só escola). */
  grades: InstitutionGrade[]
  paused: boolean
}
export type WallRemovedBy = 'equipe' | InstitutionKind

export interface EnrollmentMuralView {
  on: boolean
  consent: boolean
  consentAt: string | null
}
export interface InstitutionMuralView {
  kind: InstitutionKind
  toggleable: boolean
  on: boolean
  /** Famílias que autorizaram (só clínica; `null` nas outras). */
  consents: number | null
  syncedAt: string | null
  pendingSync: boolean
}
export interface SetInstitutionMuralInput {
  on: boolean
}
export interface StaffSetInstitutionMuralInput extends SetInstitutionMuralInput {
  reason: string
}

// Textos (seção 13)
export function wallName(wall: Pick<MyWallView, 'kind' | 'institution'>): string
export function wallNavLabel(wall: MyWallView, all: readonly MyWallView[]): string
export function wallGradeLabel(grade: InstitutionGrade): string // '6º ano' | '1ª série'
export function wallSubtitle(input: {
  institutionKind: InstitutionKind
  institutionName: string
  segment: WallSegment | null
  grades: readonly InstitutionGrade[]
}): string
export function wallShareAudience(wall: MyWallView): string
export function wallAuthorLine(name: string, grade: InstitutionGrade | null): string // 'de Sofia · 6º ano'
export function wallCareTexts(kind: InstitutionKind): { title: string; text: string }
export function wallRemovedByPhrase(by: WallRemovedBy): string | null // 'equipe' → null
export function isNewWallPost(createdAt: string, now: Date): boolean // 7 dias
export const WALL_PAUSED_MESSAGE: string
export const WALL_NO_GRADE_MESSAGE: string
export const WALL_EMPTY_MESSAGE: string
export function muralConsentTexts(input: { childName: string; institutionName: string; on: boolean }): {
  heading: string
  status: string
  label: string
  saved: string
  removed: string
}
export function muralAdminTexts(input: {
  kind: InstitutionKind
  name: string
  on: boolean
  consents: number | null
}): { status: string; action: string | null }
```

**`@sistemazero/core/parent-controls`** (acréscimo)
```ts
export const CLUBE_OFF_BY_PARENT_MESSAGE = 'O Clube dos Criadores está desligado para você agora.'
```

**Hub → BFF (formatos)**
```ts
// GET /hub/my-walls → MyWallsView
// GET /hub/spaces/:slug → SpaceView & { wall?: HubWallInfo; lockReason?: 'parent' }
// ThreadView & { authorGrade: InstitutionGrade | null }
// prepare: { state: 'existing'; playId: string; thread: ThreadView; wall: { slug: string } } | (os de hoje)
// POST /hub/internal/showcase-source → { thread: ThreadView | null; wall: { slug: string } | null }
// POST /hub/internal/showcase-move { playId: uuid; spaceSlug: string(1..80) }
//   → { moved: boolean; thread: ThreadView; wall: { slug: string } }
// POST /hub/institution/:institutionId/{threads|comments}/:id/hide { reason?: string } → { ok: true }
// PUT /hub/internal/institution-walls/:institutionId InstitutionWallSyncInput → InstitutionWallSyncResult
// MyModeratedView & { removedBy?: WallRemovedBy }; AppealView & { removedBy?: WallRemovedBy }
```

**Instituições**
```ts
// GET  /institutions/enrollments/:id → InstitutionEnrollmentView & { mural: EnrollmentMuralView | null }
// POST /institutions/enrollments/:id/mural { consent: boolean } → { enrollment: InstitutionEnrollmentView }
// GET  /institutions/admin/institutions/:id/mural → InstitutionMuralView
// POST /institutions/admin/institutions/:id/mural StaffSetInstitutionMuralInput → InstitutionMuralView
// GET  /institutions/space/:institutionId/mural → InstitutionMuralView
// POST /institutions/space/:institutionId/mural SetInstitutionMuralInput → InstitutionMuralView
```

**Members (S2S do hub)**
```ts
// POST /members/internal/access-check { userId: uuid; courseRefs: string[]; profileId?: uuid }
//   → AccessCheckResult & { clube?: boolean } // `clube` só com `profileId`
```

**Pacote `studio`**
```ts
export interface StudioShareWall {
  /** O slug do mural no hub. */
  id: string
  /** 'Mural dos Criadores' | 'Mural da escola' | … */
  name: string
  /** Quem vê, numa frase curta. */
  audience: string
}
export interface StudioShareWalls {
  walls: StudioShareWall[]
  defaultWall: string | null
}
// StudioShareAdapter: walls?(signal?: AbortSignal): Promise<StudioShareWalls>
// StudioSharePublishInput: wall?: string
// StudioShareStatus: wall?: string
// StudioShareResult: moved?: boolean
```

**BFF (member-shell)**
```ts
// GET  /api/hub/my-walls → MyWallsView (Kids; adulto 404)
// GET  /api/hub/channels/:id/threads?grade=&mine=1
// POST /api/studio/publish | /api/studio/publish-standalone: campo `wall` no formulário
//   → { ...; updated?: true; moved?: true; muralUrl }
// POST /api/studio/publication { operation: 'status', ... } → { ...; wall: string | null; muralUrl }
// POST /api/codigo/inscricoes/:id/mural { consent: boolean } → { enrollment }
```

---

## 16. Testes

Todos sem `.env`. Os de banco só com a variável `*_TEST_DATABASE_URL` do pacote, num Postgres descartável; pulado não prova o SQL.

### 16.1 Core

`tests/institution-walls.test.ts`:
- a tabela dos segmentos (os 12 anos);
- slug e leitura do slug (maiúsculas, lixo);
- os papéis por tipo e o interruptor só na clínica;
- `parseInstitutionWallSyncInput`: participantes repetidos, acima do teto, versão zero, tipo fora do vocabulário;
- `defaultWallSlug` (post de agora, Criadores, escola antes da clínica);
- os textos com e sem artigo, um ano, dois anos, ensino médio, segmento sem jogo, nenhuma frase com pronome para a criança;
- `isNewWallPost` no limite de 7 dias;
- a frase nova do Clube.

### 16.2 Hub (prova do "pronto quando")

- `tests/integration/institution-walls-isolation.test.ts`, **a criança de uma instituição não vê o mural de outra**:
  - murais criados pela sincronização: escola A, clínica B e parceira C;
  - a criança com vínculo `aluno` da escola A (ano `ef6`), caminho por caminho contra B e C: detalhe do servidor (404), canais, lista de tópicos, detalhe de um post, comentários, comentar, reagir, denunciar, marcar como visto, anexo, publicar (`WALL_CLOSED`) e trocar para lá (`WALL_CLOSED`);
  - `my-walls` só com A;
  - na escola A, o canal `anos-iniciais` também fechado para o `ef6`;
  - sem cabeçalho de vínculo, nada;
  - A encerrada: 404;
  - A pausada: lê, não publica nem comenta;
  - a lista geral de servidores sem nenhum mural de instituição.
- `tests/integration/institution-walls-clinic.test.ts`:
  - desligada com autorização: nada;
  - ligada sem autorização: nada;
  - ligada com autorização: vê e publica;
  - tirar a autorização tira os jogos e comentários da criança da vista dos outros;
  - versão antiga ignorada.
- `tests/integration/showcase-one-wall.test.ts`, **um jogo fica em um mural só**:
  - publicar no Mural dos Criadores, preparar no mural da escola devolve `existing` com `wall` dos Criadores;
  - trocar move o MESMO post (mesmo id, `play_id` e chave), some da lista dos Criadores e aparece na da escola com `authorGrade`;
  - os comentários escondidos e as reações apagadas, sem aviso para quem comentou;
  - post tirado do ar não muda (`SHOWCASE_MOVE_NOT_ALLOWED`);
  - "jogo novo" em outro mural recusado (`SHOWCASE_OTHER_WALL`);
  - a aula publicada na escola e preparada nos Criadores devolve `existing`;
  - a tag do desafio cai fora dos Criadores;
  - a oficina ao vivo só nos Criadores.
- `tests/integration/showcase-family-tier.test.ts` (o do Lote 12, ampliado): a conta só com o plano pelo código publica no mural da escola e continua recusada nos Criadores; quem tem o degrau publica nos Criadores como antes; um espaço Kids curado sem a marca é recusado.
- Jornada: a publicação da aula no mural da escola chama `notifyShowcasePublished` com o curso (falso do members).
- `tests/integration/institution-moderation.test.ts`:
  - o professor da escola A esconde post e comentário do mural A: `moderation_source`, denúncias fechadas, sem recado;
  - o professor de A em B: 403;
  - o profissional da clínica: 403;
  - sessão de perfil e de suporte: 403;
  - `removedBy` em `my-moderation` e nos pedidos;
  - o recurso aceito pela equipe volta o post ao ar.
- `tests/integration/clube-parent-control.test.ts`: a chave desligada fecha o Clube Kids (teaser com `lockReason`, escrever recusado, `my-threads` sem o Clube); a equipe passa; members sem o campo = ligado; falha do members = indisponível.
- O perfil público (`showcase-by-author`) sem os jogos dos murais de instituição; o Admin do hub recusa mexer no mural de instituição; `tests/unit/env.test.ts` sem a variável.
- `tests/db/institution-walls-repository.test.ts` (`TEST_DATABASE_URL`):
  - as migrations `0026` e `0027` sobre um banco com o Mural já existente (a marca entra, os CHECKs aceitam as linhas antigas, rodar de novo não quebra);
  - a sincronização com trava e versão;
  - a troca de mural em SQL (um registro, o único da chave intacto, a reserva apontando para ele, nada na fila de limpeza, o `/jogar` resolve);
  - o filtro de participantes e o `distinct author_grade`.

### 16.3 Instituições

- `tests/integration/mural.test.ts`:
  - o padrão por tipo na criação;
  - autorizar só em `confirmada` da clínica (idempotente; outra conta: 404);
  - encerrar zera a autorização;
  - a equipe liga com motivo (entrada gravada);
  - a coordenação liga pelo espaço com o vínculo conferido na hora (`active: false` → 403; auth fora → 502);
  - escola não liga (`MURAL_NOT_CLINIC`);
  - cada mudança marca a sincronização e empurra depois do commit (cliente falso);
  - o ciclo empurra só o pendente e fora de `preparando`, marca com `greatest` e não perde o pedido mais novo;
  - hub fora deixa pendente.
- `tests/db/isolation.test.ts` (a bateria, `INSTITUTIONS_TEST_DATABASE_URL`):
  - o espaço B não muda o `mural_on` de A (nada atualizado);
  - o espaço A muda o próprio `mural_on` e não muda nome, situação nem tipo (42501);
  - o espaço B não lê nem muda a autorização de A;
  - o CHECK da autorização recusa fora de `confirmada`;
  - a migration `0008` liga escola e parceira e deixa a clínica desligada.
  - Prova por mutação: abrir a permissão de coluna derruba o caso do nome.

### 16.4 Members

`tests/integration/access-check.test.ts`: com `profileId`, `clube` reflete a chave (sem linha = `true`); sem `profileId`, a resposta é a de hoje; o campo desconhecido não quebra.

### 16.5 Borda

- `tests/unit/route-registry.test.ts`: as rotas novas da config e as colisões.
- `tests/unit/institutions-config.test.ts`: as rotas do módulo, o `hubTransforms`, o consumidor e a lista `INSTITUTIONS_CONSUMER_ROUTE_IDS`; sem `INSTITUTIONS_URL`, nada novo.
- `tests/unit/kids-access-policy.test.ts`: o aluno alcança `GET /hub/my-walls` e `POST /hub/internal/showcase-move`, e não `/hub/institution/...`; o responsável alcança `POST /institutions/enrollments/:id/mural` e nada de `/hub/*`.

### 16.6 Member-shell

- `tests/studio-wall-publish.test.ts`:
  - sem `wall`, o corpo ao hub é o de hoje (aula e Estúdio livre);
  - com o mural da escola, o `spaceSlug` dele e sem `challengeKey`;
  - `wall` inválido: 400;
  - adulto ignora o campo;
  - a troca chama o `move` antes e, com o jogo igual, não responde `SHOWCASE_UNCHANGED` nem publica revisão;
  - o `status` com `wall` e o `muralUrl` do mural certo.
- `tests/hub-my-walls-routes.test.ts`: o repasse e os filtros (`grade`, `mine`); 404 no adulto.
- `tests/institution-enrollment-routes.test.ts`: o bloco do mural (repasse, sessões recusadas, a guarda).
- `tests/kids-walls.test.ts`: as funções puras.
- `tests/kids-bff-policy.test.ts`: as duas rotas novas.

### 16.7 Kids

- `tests/institution-wall-page.test.tsx`: os textos da C4, os filtros, "Os meus", o selo "Novo", pausado, sem ano e `notFound` fora da lista.
- `tests/kids-nav-walls.test.ts`: os filhos de mural, o Mural dos Criadores fora só com `not-in-plan`, `navMatch` em `/murais`, leitura falha = menu de hoje.
- `tests/comunidade-walls.test.tsx`: o herói.
- `tests/clube-parent-off.test.tsx`: a tela neutra e a chave na aba Limites (no molde do `child-limits.test.tsx`).
- `tests/inscricao-mural.test.tsx`: o bloco na clínica, nada na escola, salvar e tirar.
- Os guardas `copy-vocabulario`, `copy-sem-travessao` e `copy-sem-ia`.

### 16.8 Studio e Admin

- `studio/src/components/layout/ShareDialog.test.tsx`:
  - sem `walls`: igual (os testes de hoje sem mudança);
  - só o Mural dos Criadores: os títulos de hoje;
  - dois murais: a escolha, o padrão, o `wall` no `publish`;
  - troca: a nota, "Mudar de mural", o jogo igual liberado;
  - zero murais: o recado e o botão desligado;
  - falha na leitura: como sem `walls`.
- Admin `tests/institutions-mural.test.tsx` (o bloco, o motivo e as frases) e o caso do BFF em `tests/institutions-bff.test.ts`; o `removedBy` em `tests/moderation-appeals.test.ts`.

### 16.9 Na staging (fechamento do lote)

- Conferir a marca do Mural dos Criadores (9.1) e publicar um jogo nele com uma conta da Comunidade (igual a hoje).
- Uma escola em uso com o modo código e uma criança de teste inscrita com o ano: o mural nasce, aparece no menu, publicar da aula e do Estúdio, filtros.
- Uma clínica em uso: desligada não aparece; ligar no Admin; autorizar na página da inscrição; aparece; tirar a autorização some.
- Trocar o jogo entre o Mural dos Criadores e o da escola com uma conta que tem os dois.
- Uma segunda criança, de outra instituição, não vê nada da primeira.
- Esconder pelo hub com o vínculo de professor de teste (pela API, sem tela até o Lote 19) e pedir revisão.
- A chave do Clube na aba Limites.

O que não der vira ressalva.

---

## 17. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

58. **O acesso ao mural vem do vínculo da criança, no token, e não da liberação de comunidade.** A liberação é da conta e abriria o mural de uma instituição para o irmão de outra; o vínculo é do perfil, já está no token e some em até 15 minutos. (`Plataforma.txt:97` falava da liberação de comunidade "na primeira versão".)
59. **Cada instituição tem um servidor próprio no hub, que nasce quando ela entra em uso.** Pausada, a criança vê e joga sem publicar; encerrada, o mural sai do ar e os jogos ficam guardados. Um servidor por instituição isola pela própria linha, e o mural não existe antes de haver crianças.
60. **O segmento existe só na escola** (anos iniciais, anos finais, ensino médio, pela regra 4); clínica e parceira têm um mural só. A criança da escola sem ano escolar no vínculo vê o recado e não publica até a escola informar. É a escola que "separa o mural por segmento" (`Contas.txt:171`), e sem o ano não há segmento.
61. **Na clínica, quem liga o mural é a coordenação** (pelo Admin, a pedido, até o Lote 19), e a família autoriza na página da inscrição, na área dos pais (a B10 inteira fica para o Lote 19). A autorização pode vir com o mural desligado e vale quando ele ligar. Tirar a autorização ou encerrar o acompanhamento tira a criança, os jogos e os comentários dela da vista na hora. Escola e parceira ficam sempre ligadas. Participar mostra às outras famílias que a criança é atendida ali (regra 10).
62. **Quem vê, publica e comenta é a criança com vínculo de aluno ativo naquela instituição** (na clínica, também com o mural ligado e a autorização). Comentários passam pela equipe antes de aparecer e reações seguem as do Mural dos Criadores. Gestão, coordenação e professor (escola) e coordenação (clínica e parceira) veem o mural inteiro e tiram do ar, sem publicar nem comentar; o profissional não vê. A equipe vê tudo e só publica com um perfil de aluno. É "o mural que já existe" (post-it da C4), e o profissional vê só as crianças que atende.
63. **No Compartilhar, a criança escolhe entre os murais em que pode publicar.** Com um só, a tela é a de hoje. O padrão é o mural onde o jogo já está; senão o Mural dos Criadores; senão escola, projeto e clínica, nessa ordem (a clínica por último, porque participar revela o atendimento). A oficina ao vivo continua publicando só no Mural dos Criadores, porque é a vaga da oficina que abre o Mural.
64. **Trocar de mural move o post:** o mesmo link, as jogadas, a capa e as versões vão junto, e o jogo entra no mural novo como novidade. Comentários e reações ficam para trás (escondidos, sem aviso a quem comentou) e a tag do desafio do mês sai. Post tirado do ar não muda de mural, e "Publicar como jogo novo" só vale no mural do post de agora. O comentário de um mural não pode aparecer onde quem o escreveu não está, e mudar de mural não pode ser um jeito de fugir da moderação.
65. **A publicação no mural da instituição nasce visível, como no Mural dos Criadores,** e o cartão "Antes de aparecer aqui" da C4 vira "Quem cuida deste mural", com um texto que diz a verdade. O post-it da C4 manda manter a moderação de hoje, e a frase da tela prometia uma conferência antes de aparecer que não existe.
66. **O link de jogar continua como hoje** (endereço sorteado, que só a criança compartilha, sem dizer de que mural veio), e o subtítulo diz "veem este mural" no lugar de "veem e jogam". Fechar o `/jogar` para fora do mural pede a sessão em toda a cadeia de publicação (Pro e Python publicados no executor). **Decisão para a Helena.**
67. **Nada do mural da instituição aparece no perfil público, no Mural dos Criadores, na prateleira do desafio do mês nem na lista geral de servidores.** A lista de jogos do perfil público só lê o Mural dos Criadores (`Clinica.txt:156`).
68. **A moderação da instituição só tira do ar** (esconde posts e comentários do próprio mural), conferida pelo vínculo do token, sem consulta na hora ao auth, e não manda recado à criança. O autor vê em "Avisos da equipe" quem tirou ("A escola tirou do ar") e pede revisão à equipe, que decide. Esconder volta pelo recurso, as conversas da instituição são do Lote 20, e na clínica o profissional nunca fala com a criança.
69. **Na C4, o cartão mostra o nome de sempre e o ano** ("de Sofia · 6º ano"); a turma entra no Lote 24. O mural da instituição não tem a ordem "Mais jogados" ("não há classificação nem liga", post-it da C4), o selo "Novo" vale por 7 dias, e o cartão da Mostra de Jogos fica fora (evento da escola, sem tela própria).
70. **O Mural dos Criadores sai do menu, da Comunidade e do Início só para a criança cuja conta tem o degrau da instituição ou do plano pelo código e não lê o Mural.** Para todo o resto as telas ficam como hoje. O Arquipélago e o Clube no menu por degrau ficam com o Lote 25 (telas C2 e C5). A área da criança não mostra o que o plano dela não tem, e o menu do espaço da escola é desenho do Lote 25.
71. **A chave dos pais do Clube, desligada, fecha o Clube dos Criadores inteiro para a criança** (ver e escrever, inclusive "Recados da equipe") e tira o Clube do sino de respostas; só no Kids; a equipe passa; sem a resposta do members, vale ligada; com o members fora, a tela diz que não conseguiu verificar. É a tela B12, e a chave nunca pode abrir a porta por engano.
72. **O isolamento do mural mora na aplicação do hub, provado pela bateria, sem política de linha no banco.** Os posts de todos os murais dividem as tabelas do hub com o Mural dos Criadores, e uma política de linha pediria um papel por instituição em todas as consultas do serviço. **Decisão para a Helena** (a regra 14.2 pede que o banco recuse).

---

## 18. Ressalvas e decisões para o controle

**Decisões para a Helena:**
- (a) Regra adotada 66: o `/jogar` do jogo publicado no mural da instituição continua abrindo para quem tem o link.
- (b) Regra adotada 72: o isolamento do mural é da aplicação, com a bateria, e não do banco.
- (c) Regra adotada 64: os comentários não acompanham o jogo na troca de mural (a alternativa seria proibir a troca de post com comentários).

**Ressalvas:**
- A E6 ("Mural da clínica") e a B10 na área das instituições e na área dos pais desenhadas (19); a tela de quem cuida do mural para tirar do ar (19); "Ver os jogos do mural" da gestão (27).
- A turma no cartão (24); o Início C2 com o mural e a missão do mês (25); o menu curto do espaço da escola, o Arquipélago e o Clube por degrau (25); o computador da escola e o crachá (21); o aluno só com a escola pagando (28 e 29).
- A auto-publicação antiga `POST /api/hub/showcase` segue só com o Mural dos Criadores (nenhum cliente a chama).
- Cliente antigo sem `sourceProjectId` (cada publicação é um post) pode deixar o mesmo jogo em dois murais.
- A fila de moderação do Admin não diz que o post é de um mural de instituição além do nome do servidor; o `removedBy` só aparece nos pedidos de revisão.
- Conferir na staging a marca do Mural dos Criadores depois da `0027`.
- A bateria de isolamento do `institutions` e os testes de banco do hub num Postgres descartável; sem banco, fica a ressalva.
- O typecheck de core, hub, institutions, members, api-gateway, member-shell, community-kids, studio e Admin fica com o CI.
- Telas não conferidas no navegador sem login e banco, se for o caso.

**Tarefas do Lote 17 no controle** (substituem as seis de hoje):
- [ ] Core: segmentos, slug, papéis, sincronização, murais da criança e os textos do mural; a frase do Clube
- [ ] Hub: a marca do mural (`0026` gerada, `0027` `--custom`, sem a lista em variável), um servidor por instituição e a sincronização
- [ ] Hub: acesso pelo vínculo (segmento, clínica com autorização), também na publicação; `my-walls`; fora do perfil público e do desafio
- [ ] Hub: trocar de mural move o post; "jogo novo" só no mural de agora
- [ ] Hub: a instituição tira do ar; `removedBy` no retorno e nos pedidos
- [ ] Members e hub: a chave dos pais do Clube valendo no hub
- [ ] Instituições: interruptor e autorização (`0007` gerada, `0008` `--custom`), rotas da família, da equipe e do espaço, o ciclo de sincronização
- [ ] Borda: rotas novas, o módulo das instituições e a política Kids
- [ ] Member-shell e studio: o Compartilhar com a escolha do mural e a troca; BFF sem o nome fixo
- [ ] Kids: a página do mural (C4), o menu, a Comunidade e o Início; a autorização na inscrição; a chave do Clube na aba Limites
- [ ] Admin: o bloco "Mural" e o `removedBy` nos pedidos
- [ ] Bateria de isolamento: o mural no hub (caminho por caminho) e as colunas novas do `institutions`, em banco de verdade

---

## Arquivos mais importantes para a implementação

- `packages/hub/src/application/showcase/showcase.service.ts` (destino, troca, desafio, ano do autor)
- `packages/hub/src/application/access/access-resolution.service.ts` e `src/domain/space/institution-wall.ts` (novo)
- `packages/hub/src/infrastructure/persistence/drizzle/schema.ts`, `thread.repository.ts` e as migrations `0026` e `0027`
- `packages/institutions/src/application/institution-mural.service.ts` e `mural-sync-cycle.ts` (novos), `schema.ts` e as migrations `0007` e `0008`
- `packages/core/src/institutions/walls.ts` (novo)
- `packages/member-shell/src/routes/studio.ts` e `packages/studio/src/components/layout/ShareDialog.tsx`
- `packages/community-kids/src/app/(app)/murais/[instituicao]/page.tsx` (novo) e `src/components/kids/nav.ts`
- `packages/api-gateway/gateway.config.ts`, `src/infrastructure/config/institutions-routes.ts` e `src/application/auth/kids-access-policy.ts`

### Critical Files for Implementation

- C:\Users\tocha\projects\sistema-zero\packages\hub\src\application\showcase\showcase.service.ts
- C:\Users\tocha\projects\sistema-zero\packages\hub\src\application\access\access-resolution.service.ts
- C:\Users\tocha\projects\sistema-zero\packages\hub\src\infrastructure\persistence\drizzle\thread.repository.ts
- C:\Users\tocha\projects\sistema-zero\packages\member-shell\src\routes\studio.ts
- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\infrastructure\persistence\drizzle\schema.ts