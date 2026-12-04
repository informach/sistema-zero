# Admin: proposta de melhoria (implantação)

Frente aberta em 03/12/2026 pela direção (Helena). A fonte é a proposta de melhoria do admin
(canvas "Admin: proposta de melhoria", 14 telas em 5 páginas). Ela parte da proposta consolidada
do Família (`docs/propostas/sistema-zero-familia-2026-12-03`).

O plano foi aprovado em 03/12/2026: execução em lotes seguidos, com revisão entre um lote e outro
e revisão completa no fim. A base é a `origin/staging` (início em `22e046e19`) e o trabalho é
feito na worktree `D:/sz-admin-20261203`.

A coordenação iniciou uma revisão adicional em 04/12/2026, na worktree
`C:/Users/tocha/projects/sistema-zero-fase1-20261129`, sobre a staging remota atualizada.
O relatório [revisao-2026-12-04.md](./revisao-2026-12-04.md) registra 17 grupos de achados,
correções, provas e condições de integração. Ele prevalece sobre os comportamentos anteriores
descritos nos lotes abaixo, preservados como histórico da entrega original.

Na revisão, publicação e qualificação tornaram-se atômicas; filas protegidas passaram a usar
autoridade atual por caso; indicadores usam fatos e populações qualificados; capacidade semanal
é histórica; Professor registra só as próprias horas; perguntas têm paginação; e cursos
parentais existentes entram nas trilhas da Família por referência. Helpdesk usa também as
migrations oficiais 0027/0028. A aceitação do commit composto depende dos gates remotos.

Diretriz adicional reafirmada pela direção: a Jornada tem autoria única para Kids, Família e
Escola. O desenho e os bloqueios estruturais estão em
[jornada-compartilhada.md](./jornada-compartilhada.md). Essa unificação ainda não é uma entrega
dos Lotes 0–16; as configurações atuais separadas não devem virar três cópias de cursos/vídeos.

A retirada da comunidade adulta depende da [migração dos compradores de avulsos para o
Família](./transicao-comunidade-adulta.md). A direção confirmou que não há assinantes adultos
em produção. Preservar compras, vigências, identidade, progresso e projetos é requisito de
corte; nenhuma assinatura ou cobrança nova é criada pela migração.

## O que o admin passa a responder

| Pergunta | Onde |
|---|---|
| O que precisa de mim hoje? | Hoje e Caixa |
| Quem é esta família? | Famílias e ficha da família |
| O conteúdo está pronto? | Publicação, Cursos e trilhas, aba Saúde do curso |
| Estamos indo bem? | Indicadores e Revisão da semana |

## Lotes

| Lote | Escopo | Serviços | Estado |
|---|---|---|---|
| 0 | Preparação, registro na coordenação | docs | publicado (c815541df) |
| 1 | Menu de 21 itens, público como filtro, abas que juntam telas | admin | publicado |
| 2 | Filas da equipe: dono, substituto, prazo, ausências, "Passar para" | helpdesk, core, gateway | publicado |
| 3 | Configuração › Equipe e filas | admin | publicado |
| 4 | Caixa única | admin, gateway | publicado |
| 5 | Hoje | admin | publicado |
| 6 | Leituras da família para a equipe | auth, members, payments, gateway | publicado |
| 7 | Famílias, ficha, conceder acesso só na ficha, "O que aconteceu" | admin | publicado |
| 8 | Esteira de publicação, qualificação e autoria | members, core, gateway, admin | publicado |
| 9 | Trilhas editoriais por referência | members, admin | publicado |
| 10 | Dúvidas das aulas por minuto e triagem | members, member-shell, admin | publicado |
| 11 | Aba Saúde do curso | members, admin | publicado |
| 12 | Leituras de negócio, contas de teste fora da conta | payments, referrals, funnel, gateway | publicado |
| 13 | Indicadores (Negócio, Aprendizagem, Operação) | members, helpdesk, admin | publicado |
| 14 | Revisão da semana | helpdesk, admin | publicado |
| 15 | Horas da equipe e gatilho de reforço | helpdesk, admin | publicado |
| 16 | Papel Professor | core, auth, gateway, members, payments, admin | publicado |
| final | Revisão completa, CI, documentação e entrega | todos | revisões realizadas; aceite remoto em GitHub Actions |

## Arquivos comuns e migrations

Esta frente registra em `docs/implantacao/fase-1/coordenacao-frentes.md` o que toca nos arquivos
comuns da Fase 1:
- Core: subpaths novos e aditivos (`team-operations`, `editorial`) e, no Lote 16, o valor
  `professor` em `USER_ROLES` com a lista nova `TEACHING_ROLES`, sem mexer em `TEAM_ROLES`.
- Gateway: só arquivos de rota novos em `src/infrastructure/config/`, cada um importado numa
  linha do `gateway.config.ts`.
- Members: tabelas novas no `schema.ts` e composição das rotas novas.

Ordinais na abertura (journals da `origin/staging` em `22e046e19`):

| Serviço | Último publicado | Esta frente usa |
|---|---|---|
| Helpdesk | 0022 | 0023_clean_killmonger (Lote 2), 0024_team_settings (Lote 13), 0025_weekly_review (Lote 14), 0026_team_hours (Lote 15) |
| Members | 0234 | 0235_editorial_pipeline (Lote 8), 0236_editorial_tracks (Lote 9), 0237_lesson_questions (Lote 10), 0238_lesson_material_downloads (Lote 11) |
| Auth | 0051 | 0052_professor_role (Lote 16) |
| Payments | 0036_sleepy_shiva | 0037_business_metrics (Lote 12) |

Regras:
- antes de cada `db:generate`, fazer `git fetch` e conferir o journal remoto;
- gerar só pelo gerador oficial do serviço;
- não editar migration publicada;
- número ocupado por outra frente faz esta frente pegar o seguinte, sem renomear o dela.

## Provas e limites

Cada lote registra aqui:
- o sha publicado;
- o que rodou na máquina: Biome e testes de um arquivo;
- o que ficou com o CI: suítes, tipos, SQL e navegador.

### Lote 1: menu, filtro de público e abas

O que entrou:
- `nav.ts` com as cinco partes, as listas `*_TABS` de cada item e `RESTRICTED_PATHS` para as abas
  só da administração (Origem e Histórico de aprendizagem);
- `hrefFor`, que leva quem não abre a primeira aba para a que pode abrir;
- o filtro "Público" ao lado do título (`community-chip.tsx`), que substitui a chave do topo da
  coluna. Usa o mesmo `platform-store` e o mesmo cookie;
- Hoje em `/admin/hoje`. `/`, `/admin` e `/admin/professor` redirecionam para lá;
- a antiga Visão geral virou Vendas › Resumo.

Até o lote que constrói cada tela, o menu tem os itens que já existem:
- Caixa abre Projetos e junta as filas como abas;
- Famílias abre a lista de alunos.

Revisão (`code-review` high): 3 achados importantes e 6 menores, todos tratados.
- Mapa de habilidades segue o filtro.
- Moderação tem chip próprio na Comunidade.
- Atendimento virou aba da Caixa.
- Direitos tem selo fixo da Comunidade dos Criadores.
- Os índices de Vendas e de Ofertas abrem a primeira aba nova.
- Preços familiares fica visível à equipe.
- O título de Análises foi corrigido.
- Hoje repete o gate por seção.
- O chip diz o público.

A ficha da conta (`/admin/membros/[userId]`) continua sem filtro de público, por decisão
registrada em teste: a conta pode estar nas duas comunidades. A escolha fica resolvida no Lote 7,
na ficha da família.

Provas na máquina:
- `nav.test.ts` 18/18;
- `platform`, `admin-header`, `platform-provider`, `turma-community-scope`;
- 15 arquivos de tela tocados: jornada, campanhas, curso, desafio, ranking, origem, habilidades,
  ficha, políticas, histórico, maestrias, moderação;
- Biome nos 44 arquivos.

Suítes, tipos e navegador ficam com o CI.

### Lote 2: filas da equipe no Helpdesk

O que entrou:
- `@sistemazero/core/team-operations`:
  - filas da Caixa;
  - contratos do cadastro da equipe, filas, ausências e "Passar para";
  - `resolveTeamOwner`, que decide quem cuida do item;
  - prazo pelo calendário de São Paulo;
  - chave do item com a fila.
- Helpdesk:
  - migration 0023 com as tabelas `team_members`, `team_queues`, `team_absences` e
    `team_item_assignments`;
  - `TeamService` e rotas `/helpdesk/team/*`;
  - retenção de 90 dias para as passagens.
- Gateway: `team-operations-routes.ts`. A equipe lê, registra a própria ausência e passa itens.
  O cadastro e as filas são da administração.

Regras:
- toda pessoa citada precisa estar no cadastro, ativa, e o nome gravado é o do cadastro;
- a fila do item vem da chave;
- a fila de casos protegidos é invisível para a equipe comum;
- a nota da ausência aparece só para a administração e para a própria pessoa;
- a passagem perde efeito quando o item reabre.

Revisão (`code-review` high): 5 achados importantes e 3 menores, todos corrigidos.
- A brecha de declarar outra fila para um caso protegido foi fechada.
- Datas que não existem são recusadas com 400.
- O teto da consulta subiu para caber as 300 chaves.
- Item passado a quem saiu sem cobertura volta ao dono.
- As pessoas vêm do cadastro da equipe.
- A lista do CHECK vem do core.
- A nota é privada.
- As passagens antigas são apagadas pela retenção.

Provas na máquina:
- core `team-operations` 17/17;
- Helpdesk `team` 15/15, `team-schema` 2/2, `auth` 7/7;
- gateway `team-operations-routes-config`, `role-lists` e `route-registry`.

O teste do banco real (`drizzle-team.repository.test.ts`) fica com o CI.

### Lote 3: Configuração › Equipe e filas

O que entrou:
- tela `/admin/equipe` com três blocos:
  - filas da Caixa: dono, substituto e prazo;
  - ausências, com quem cobre;
  - cadastro da equipe, com as horas planejadas e de reserva e a capacidade somada;
- BFF `/api/team/*`, que remonta cada resposta pelo contrato do core;
- `/api/team/candidates`, que lê as contas ativas da equipe no Auth página por página, sem lista
  pela metade;
- item "Equipe e filas" no menu, aberto à equipe em só leitura. Os botões ficam apagados, e cada
  pessoa registra a própria ausência.

Revisão (`code-review` high): 3 achados importantes e 5 menores, todos corrigidos.
- Mudar só o prazo não apaga mais o dono e o substituto. As opções mantêm quem já está na fila,
  e "Mudar" espera o cadastro carregar.
- Dono e substituto, ou quem sai e quem cobre, não ficam com a mesma pessoa escondida.
- "Adicionar pessoa" só abre com o cadastro carregado.
- A lista de contas é lida página por página.
- Os botões de quem só lê ficam apagados.
- Os números são conferidos em português, na tela e no core.
- O nome sugerido não vira e-mail.
- A ausência não pode começar nem terminar no passado.

Provas na máquina:
- `team-bff` 8/8, `equipe-client` 9/9, `nav` 18/18;
- core 17/17;
- Helpdesk `team` 15/15.

### Lote 4: Caixa única

O que entrou:
- `/admin/caixa`, com:
  - abas por fila e contagem, com "+" quando a fila pode ter mais;
  - filtros Dono (Todos, Comigo, Sem dono), Público e Prazo;
  - lista pelo prazo, os vencidos primeiro;
  - painel do item: "Abrir para responder" ou "Responder no Atendimento", "Abrir a família",
    "Passar para" e "Devolver ao dono da fila".
- `lib/caixa.ts` monta a Caixa: prazo da fonte ou da fila, dono pelo `resolveTeamOwner`,
  contagens e filtros.
- `server/caixa.ts` busca as fontes em paralelo:
  - projetos do Estúdio, Maestrias, Lenda;
  - recados que esperam a equipe, menos os de entrega;
  - chamados do Atendimento só em atendimento humano;
  - aprovações e pedidos de revisão;
  - casos protegidos só para a administração, sem o assunto.
- Fonte que falha vira "não carregou", nunca lista vazia.
- O chip do menu lê a contagem da Caixa em modo leve (sem nomes nem passagens), guardada 30
  segundos por pessoa. Ele se atualiza na hora depois de cada ação (`refreshProfessorCounts`
  chama `refreshCaixaCount`).
- Gateway: as rotas da revisão humana da Lenda (`/arquipelago/admin/revisoes*`) não existiam, e a
  tela Projetos da Lenda não chegava ao serviço. Agora a equipe lê, abre e responde.

Pedidos de ajuda (P1-14): a fila de ajuda só expõe contagem e idade, e os pedidos já são
conversas na fila de Recados. A Caixa diz quantos são ajuda em vez de criar uma lista com o
texto, o que a regra de privacidade da P1-14 não permite.

Revisão (`code-review` high): 5 achados importantes e 5 menores, todos corrigidos.
- O chip se atualiza depois de cada ação.
- Abrir um item de outra comunidade troca o filtro antes.
- As passagens são consultadas em lotes de 300.
- Chamados com a assistente ficam fora.
- Fila cheia sem total mostra "+".
- O painel troca de estado com o item.
- O aviso de ajuda não conta duas vezes.
- A contagem do menu é leve.
- O comentário do gateway voltou ao lugar certo.
- O tipo da resposta mora em `lib/caixa.ts`.

Correção de tipos do Lote 2: o CI de tipos acusou o core (type guard que zerava o tipo) e o
Helpdesk (zod 4.5 do Helpdesk e 4.3 do core). A função de validação do Helpdesk passou a ter tipo
estrutural. `typecheck` do core e do Helpdesk sem erro na máquina.

Provas na máquina:
- `caixa-logic` 6/6, `caixa-server` 7/7, `caixa-client` 4/4;
- `atendimento-panel`, `turma-community-scope`, `mastery-review` e `nav`;
- gateway `arquipelago-revisoes-config`.

### Lote 5: Hoje

O que entrou:
- `/admin/hoje` (`hoje-client.tsx`, regras em `lib/hoje.ts`) mostra:
  - o aviso de quem está fora hoje e quem cobre;
  - o que vence hoje ou amanhã com a pessoa, inclusive o que já venceu, lido da Caixa;
  - as filas da equipe com itens, vencidos e quem responde hoje (com ausência e cobertura);
  - os encontros do dia;
  - "Ontem", com Família e Kids juntos: assinaturas novas, saídas, recebido pelo dia do
    pagamento (como o Resumo de Vendas) e cobranças criadas que falharam.
- O Hoje saiu do filtro de público: ele mostra as duas comunidades.
- O código do Hoje antigo saiu (`professor-home-client.tsx`). Os encontros do dia moram em
  `components/admin/today-meetings.tsx`.
- `admin/CLAUDE.md` descreve o Hoje novo e o filtro de público.

Revisão (`code-review` high): 2 achados importantes e 7 menores, todos corrigidos.
- Falha da Caixa, da configuração ou das ausências vira aviso, nunca "nada vence".
- O recebido de ontem conta pelo dia do pagamento.
- O fim da janela de ontem é 1 ms antes da meia-noite.
- Vencidos de fila cheia ganham "+".
- O dia vira sozinho com a aba aberta.
- A coluna de dono mostra quem cobre.
- O aviso diz "hoje" quando a ausência termina hoje.
- O cartão de ontem diz que soma as duas comunidades.
- O código morto saiu.

O teste de privacidade do link do recado (só o id, nunca o nome) foi da fixture do Hoje antigo
para o teste da Caixa.

Correção do Lote 3: o CI de tipos do admin acusou o tipo de um `fetch` falso no teste da tela
Equipe e filas. Corrigido.

Provas na máquina: `hoje` 6/6, `caixa-server` 7/7, `equipe-client` 9/9,
`turma-community-scope`, `nav`.

### Lote 6: leituras da família para a equipe

O que entrou (tudo só leitura, da equipe ativa; cada serviço confere de novo):
- `@sistemazero/core/family-directory`: o contrato da família vista pela equipe (responsáveis,
  crianças com a idade em anos, nunca a data de nascimento, e aparelhos).
- Auth: `GET /auth/admin/families?q=`, `/auth/admin/families/:familyId` e
  `/auth/admin/users/:id/family`.
  - A busca acha por nome ou e-mail do responsável ou do titular e por nome ou apelido da
    criança.
  - O que é digitado vale como texto literal: `%` e `_` não funcionam como curinga.
  - A autoridade sobre a família continua nas rotas da P1-02.
- Members: `GET /members/admin/access-rights/families/:familyId`.
  - Mostra as fontes com a família como beneficiária, os direitos delas e a vaga de cada criança.
  - Usa a mesma autoridade atestada do estado do perfil (sessão regular própria).
  - Avisa quando a lista é cortada.
- Payments: `GET /payments/admin/credits/accounts/:accountId`, com o disponível por origem (o
  mesmo cálculo do checkout, descontando reservas), os movimentos e as aplicações. A migration
  0036 cria os índices por conta.
- Gateway: `family-directory-routes.ts`.

Revisão (`code-review` high): 2 achados importantes e 5 menores, todos corrigidos.
- O Auth não subia: `/users/:userId/family` colidia com `/users/:id` no roteador. Agora usa
  `:id`, e um teste monta as duas rotas juntas.
- O saldo de crédito mostra o disponível por origem.
- Entraram os índices por conta.
- A leitura dos direitos avisa o corte.
- Os comentários de código voltaram ao lugar.
- A família de uma conta sai em ordem estável.
- O titular sem vínculo ativo entra na busca e na ficha.

Provas na máquina:
- Auth: rotas 5/5 e `typecheck` sem erro.
- Payments: rota 2/2 e `typecheck` sem erro.
- Members: rota 5/5.
- Gateway: `family-directory-routes-config`, `route-registry` e `role-lists`.

O SQL real (Auth `tests/db/family-directory.test.ts`, Payments
`tests/db/admin-credit-summary.test.ts`) e os tipos do Members ficam com o CI.

### Lote 7: Famílias no admin

O que entrou:
- `/admin/familias`: a busca única por nome ou e-mail de responsável ou titular, nome ou apelido
  de criança, ou código exato de uma cobrança (a família de quem pagou, pelo e-mail exato). É a
  primeira aba de Pessoas › Famílias, e as listas antigas (alunos, pais, contas, nível e XP,
  bolsas) viraram as outras abas.
- `/admin/familias/[id]`, a ficha da família, com:
  - pessoas (responsáveis com permissões e titular; crianças com apelido e idade);
  - aparelhos de estudo e as crianças em cada um;
  - "O que aconteceu";
  - de onde vem cada acesso (fontes da família e, por criança, `ProfileRights`);
  - cobranças e crédito disponível por origem;
  - indicação;
  - atendimento;
  - linha do tempo.
- Conceder e revogar acesso existem só na ficha:
  - os direitos por fonte da P1-03, por criança;
  - "Conceder curso" para a conta de um responsável, com a matrícula antiga, que ainda é o que
    vale para adultos.
  - O botão saiu de Contas (inclusive o em lote) e da ficha da conta. Transição › Direitos ficou
    só consulta.
- `/admin/familias/conta/[userId]` leva da conta à família. Com mais de uma família, mostra um
  seletor pelos nomes.
- Caixa: o painel do item ganha "O que aconteceu" (`/api/admin/caixa/fatos`, regras sobre fatos
  registrados, sem IA). "Abrir a família" vai direto à ficha, ou ao seletor quando a conta tem
  mais de uma família.

Revisão (`code-review` high): 4 achados importantes e 6 menores, todos corrigidos.
- Cobranças e chamados filtram pelo e-mail exato, porque a busca do Payments casa pedaço e trazia
  cobrança de outra família.
- `/api/familias` tem limite e deslocamento padrão.
- A busca por pedido exige o código exato.
- A conta em duas famílias não escolhe uma sozinha.
- Falha de cobrança vira aviso.
- O nome do aparelho fica opcional por uma versão, por causa da ordem de subida dos serviços.
- A ficha recarrega depois de conceder.
- O seletor mostra nomes.
- A busca de chamados usa o máximo.
- Consultar de novo recarrega.
- Os direitos por criança só carregam ao abrir.

Provas na máquina:
- `families-bff` 5/5, `family-facts` 5/5, `familias-ui` 3/3;
- `caixa-client` 4/4, `caixa-server` 7/7;
- `nav` 18/18, `account-id-details` 1/1.

A prova de navegador de Direitos foi ajustada: a concessão agora é testada no componente da ficha.
Ela fica com o CI.

### Lote 8: Publicação (esteira, qualificação e autoria)

O que entrou:
- Core `@sistemazero/core/editorial`:
  - tipos (curso, aula, biblioteca, atividade de biblioteca, explicação coletiva, correção);
  - as cinco etapas com o que cada uma registra;
  - a lista de qualificação por tipo. A da atividade é a do canvas, com oito itens; a revisão
    final é sempre de outra pessoa;
  - contratos estritos do item, das conferências e de quem faz e quem revisa cada conteúdo.
- Members, migration `0235_editorial_pipeline` com três tabelas:
  - `editorial_items`: o item, que aponta para o conteúdo real sem copiar nada;
  - `editorial_checks`: cada conferência, com quem marcou, quando e a nota;
  - `content_roles`: quem faz e quem revisa cada curso, trilha ou biblioteca, base do papel
    Professor do Lote 16.
- Rotas `/members/admin/editorial/items*` e `/members/admin/content-roles`:
  - pedem a sessão própria da equipe, sem atendimento em nome de outra pessoa;
  - o nome de quem marcou vem da sessão;
  - versão contra edição velha;
  - item publicado não muda mais.
- A trava da publicação: curso, aula, atividade e biblioteca com item aberto na esteira só
  publicam com a lista completa, e o item passa a Publicado sozinho. Sem item na esteira, nada
  muda, e os cursos gravados seguem publicando como sempre.
- Gateway (`editorial-routes.ts`): a equipe lê e trabalha a esteira; quem faz e quem revisa é da
  administração.
- Admin, `/admin/publicacao` (primeiro item de Conteúdo):
  - quadro em cinco colunas, com filtros de tipo e público, prazo em texto e qualificação em
    cada cartão;
  - o item abre com os campos, o conteúdo ligado (curso, aula, biblioteca ou atividade), a lista
    de qualificação e quem faz e quem revisa;
  - Publicar fica apagado até a lista completar;
  - item com conteúdo ligado publica pelo editor do conteúdo;
  - item com conteúdo ligado avisa que publicar já entra na assinatura; sem conteúdo ligado, o
    aviso diz que Publicar só fecha o item no quadro.

Revisão (`code-review` high): 6 achados importantes e 3 menores, todos corrigidos.
- A aula publicada pelo editor de rascunho passava por fora da trava; agora a trava roda lá, dentro da operação nova.
- A trava devolve os itens que conferiu, e só eles fecham, numa transação que confere a lista de novo. Item criado ou conferência desmarcada no meio do caminho não fecha sozinho.
- Na primeira ida ao ar, todo item aberto conta. Num conteúdo que já está no ar, só o item em Qualificação conta: uma pauta nova não congela uma aula publicada.
- O item cujo conteúdo já está no ar (uma correção numa aula publicada, por exemplo) fecha pelo quadro com a lista completa; o Members confere se o conteúdo está mesmo no ar.
- Na biblioteca e na atividade, a trava roda dentro da operação nova, então a repetição de um pedido devolve o resultado guardado.
- A revisão final e a troca de quem fez são conferidas sob a trava do item no banco.
- Na tela: marcar uma conferência não apaga o que foi digitado, o seletor carrega todos os cursos, a falha da lista da equipe aparece e o texto sobre publicar diz a verdade nos dois casos.

Correção de fora do lote: o teste do Escola no gateway afirmava que nenhuma rota real tinha
`/assignments` sem o Escola ligado, e o "Passar para" do Lote 2 (`/helpdesk/team/assignments`)
derrubava a suíte do gateway no CI desde então. O teste agora olha só as tarefas do Escola
(`/institutions/...`).

Provas na máquina:
- Members:
  - `tests/unit/editorial-service.test.ts` 11/11, com a trava no curso e o fechamento só do
    conferido;
  - `tests/editorial-routes.test.ts` 4/4;
  - `activity-library-routes` 5/5;
  - `creator-journey-access` 6/6.
- Gateway: `editorial-routes-config` 3/3, `institutions-config` 31/31, `role-lists` 2/2.
- Admin: `editorial-logic` 4/4, `editorial-bff` 2/2, `publicacao-ui` 6/6, `nav` 18/18.
- Core: typecheck limpo.

Ficam com o CI: SQL real (`tests/db/editorial.repository.test.ts`, inclusive a trava no rascunho
da aula) e os tipos do Members, do gateway e do admin.

### Lote 9: Trilhas editoriais

O que entrou:
- Core (`@sistemazero/core/editorial`): contratos estritos da trilha, da mudança com versão, dos
  números com piso de privacidade (10) e da leitura publicada da vitrine.
- Members, migration `0236_editorial_tracks` com duas tabelas:
  - `editorial_tracks`: nome, objetivo, público, destaque, ordem e arquivada;
  - `editorial_track_courses`: trilha, curso pela referência (chave para `courses`, que tira o
    curso apagado da trilha) e posição.
- Rotas da equipe em `/members/admin/editorial/tracks*` e `track-order`: lista, criar, mudar
  (nome, objetivo, destaque, arquivar e a lista de cursos, com versão), a ordem inteira e os
  números.
  - Só a administração monta.
  - A trilha só leva cursos do mesmo público dela.
- Os números contam cada aluno (uma conta adulta ou uma criança), não a família agrupada:
  - quem começou algum curso da trilha (aula aberta ou concluída);
  - quem seguiu para outro curso dela;
  - quem começou cada curso.
  Abaixo de 10, o número não aparece.
- A vitrine: `GET /members/tracks?audience=` para qualquer conta ativa. Mostra só trilhas ativas,
  só cursos publicados do público, e esconde a trilha sem curso publicado.
- Gateway: as rotas novas no `editorial-routes.ts`. A equipe lê e a administração monta; a
  vitrine aceita qualquer conta ativa.
- Admin: aba Trilhas em Cursos e trilhas (`/admin/membros/trilhas`), seguindo o filtro de
  público:
  - lista na ordem da vitrine, com cursos e números;
  - subir e descer, arquivar e trazer de volta;
  - editor com a lista de cursos em ordem e a prévia "Como a família vê", que esconde os cursos
    em rascunho e diz quantos ficaram de fora.

Fica com a frente Família: a vitrine de trilhas no app da família consome `GET /members/tracks`.

Revisão (`code-review` high): 2 achados importantes e 4 menores, todos corrigidos.
- Oficina ao vivo e curso para pais ficam fora da trilha em todas as pontas: na vitrine, ao salvar e no seletor do admin.
- A ordem das trilhas muda numa operação só (`PUT /members/admin/editorial/track-order`, com a lista inteira, conferida e gravada numa transação), em vez de duas trocas que podiam ficar pela metade.
- Quem só lê abre a trilha sem poder salvar nem mexer.
- O admin ordena como a vitrine, com as trilhas em destaque primeiro, e Subir e Descer trocam dentro de cada grupo.
- Quando o número de algum curso fica abaixo de 10, o total e "seguiram" somem junto, para ninguém deduzir o grupo pequeno pela diferença.
- A sessão da criança lê só as trilhas do Kids.

Provas na máquina:
- Members:
  - `tests/unit/editorial-track-service.test.ts` 6/6;
  - `tests/editorial-routes.test.ts` 5/5.
- Gateway: `editorial-routes-config` 4/4.
- Admin: `trilhas-ui` 7/7, `editorial-bff` 3/3, `nav` 18/18, `publicacao-ui` 6/6.
- Core: typecheck limpo.

Ficam com o CI: SQL real (`tests/db/editorial-tracks.test.ts`) e os tipos do Members, do gateway e
do admin.

### Lote 10: Dúvidas das aulas

O que entrou:
- O minuto da pergunta:
  - o player guarda onde cada vídeo da parte está;
  - a pergunta do adulto na aula (Família) leva o segundo do vídeo da parte que a pessoa viu por
    último (`videoSecond`), pelo member-shell e pelo Members;
  - o segundo fica numa coluna nova da mensagem (`learning_conversation_messages.video_second`),
    fora do `helpContext`, então o contrato da conversa que os apps leem não muda;
  - a coluna nova não tem CHECK no banco de propósito: validar um CHECK novo varreria a tabela
    inteira com trava, e o comando da conversa já confere de 0 a 86400.
- Core `@sistemazero/core/lesson-questions`: contratos da aula com perguntas, da pergunta (sem o
  nome de quem perguntou), do grupo com a janela de minutos e a contagem semanal, das decisões e
  das entradas.
- Members, migration `0237_lesson_questions`:
  - `lesson_question_groups`: aula, assunto escrito pela equipe, janela de minutos, decisão única
    e o item da Publicação;
  - `lesson_question_group_messages`: cada pergunta (a mensagem, não a conversa, porque a
    conversa de uma parte guarda todas as perguntas da pessoa) entra em um grupo só.
- Rotas da equipe:
  - aulas com perguntas (180 dias, as que têm mais perguntas sem grupo primeiro);
  - a aula com as perguntas pela ordem do vídeo e os grupos;
  - criar e mudar grupo;
  - decidir;
  - criar o item de novo.
- A decisão:
  - "Explicação coletiva" e "Corrigir a aula" criam o item na Publicação (tipo explicação ou
    correção, ligado à aula, com a origem "Dúvidas da aula ..., de 3:05 a 3:21 (N perguntas)");
  - "Sem mudança" só registra;
  - se o item não sair na hora, a decisão fica e a tela oferece criar de novo.
- A contagem semanal (12 semanas) das perguntas na mesma aula e janela de minutos, com a média
  antes e depois da publicação.
- Caixa: a fila Dúvidas, com uma linha por aula que tem perguntas sem grupo, levando à triagem. A
  resposta a cada pessoa continua em Recados.
- Admin: `/admin/duvidas`, aba "Dúvidas das aulas" da Caixa:
  - filtro de público;
  - lista de aulas;
  - perguntas com minuto, parte, data e se já foi respondida, com o link "Responder em Recados";
  - agrupar ou pôr num grupo aberto;
  - grupos com as três decisões, o link para a Publicação e a tabela semanal.

O app da família já manda o minuto pelo componente compartilhado da aula. O caminho do Kids
("Preciso de ajuda", P1-14) continua sem o minuto: as perguntas da criança aparecem como "sem
minuto" e a contagem dos grupos do Kids vale para a aula inteira.

Correção de fora do lote: os testes do Lote 9 tinham dois erros de tipo que o CI apontou (o
fixture da prévia das trilhas e a leitura de `auth.required` no teste do gateway).

Revisão (`code-review` high): 5 achados importantes e 4 menores, todos corrigidos.
- O minuto entra no pedido junto com o id: tentar de novo manda o mesmo minuto, e o servidor só grava o campo quando ele vem (um pedido de antes da mudança continua igual na repetição).
- No Kids, a pergunta da criança segue pelo caminho próprio (P1-14), sem o minuto. A tela diz isso nas aulas do Kids, e o documento também.
- Conta como pergunta só a mensagem que abriu uma pergunta na aula (veio com o contexto da aula). A resposta da pessoa numa conversa ("valeu!") não conta.
- Grupo com decisão fica como estava, e nenhum grupo fica sem perguntas.
- O item da Publicação de um grupo tem o id derivado do grupo (criação idempotente na esteira): duas tentativas ao mesmo tempo, ou uma nova tentativa depois de falha no meio, chegam ao mesmo item.
- A contagem semanal começa na primeira segunda-feira mostrada e sai numa consulta só, com teto de 100 grupos por aula.
- A leitura filtra antes pelas conversas do período (índice que já existe) e só depois olha as mensagens.
- O aviso de sucesso diz se o item saiu ou não.
- O comentário do campo `request` voltou para o lugar certo.

Provas na máquina:
- Members:
  - `tests/unit/lesson-question-service.test.ts` 7/7;
  - `tests/lesson-questions-routes.test.ts` 2/2;
  - `tests/integration/learning.test.ts` ("repeating a help request", com o minuto) 1/1.
- member-shell: `learning-routes` 14/14.
- Gateway: `editorial-routes-config` 5/5.
- Admin: `duvidas-ui` 4/4, `caixa-server` 8/8, `caixa-logic` 6/6, `caixa-client` 4/4,
  `nav` 18/18.
- Core: typecheck limpo.

Ficam com o CI: SQL real (`tests/db/lesson-questions.test.ts`) e os tipos do Members, do
member-shell, do gateway e do admin.

### Lote 11: Saúde do curso

O que entrou:
- Core `@sistemazero/core/course-health`:
  - o contrato da Saúde (por aula e do curso);
  - o piso de 10 pessoas (o número vem `null`, a razão só com os dois números à mostra);
  - "O que olhar primeiro", com regras simples sobre os números que aparecem, no máximo três:
    - a maior queda de uma aula para a seguinte, de 15 pontos ou mais;
    - a aula com mais dúvidas, com o minuto mais citado;
    - o material que menos de 30% de quem concluiu baixa;
    - a volta depois de 30 dias abaixo de 20%.
- Members, migration `0238_lesson_material_downloads`: quem baixou cada material de cada aula
  (primeiro e último download e quantas vezes).
  - A gravação acontece no registro do download, depois das conferências. Todo material de bloco
    de materiais passa por ele (o member-shell manda o item em todo download).
  - A purga dos dados da pessoa apaga essas linhas.
  - Uma falha na contagem fica registrada e o download segue.
- Leitura `GET /members/admin/course-health/:id` (equipe), com:
  - quem chegou (abriu ou concluiu) e quem terminou cada aula;
  - quem começou e quem terminou o curso;
  - a volta depois de 30 dias (da primeira aula concluída até a última atividade no curso; quem
    nunca concluiu uma aula fica fora da base);
  - as dúvidas por aula em 180 dias, com o minuto mais citado;
  - quem baixou o material.
- Admin: o editor do curso ganhou as abas Habilidades (a marcação das seis habilidades no curso,
  a mesma leitura do Mapa) e Saúde, ao lado de Estrutura, Projetos e Benefícios.
  - `?aba=saude` abre direto a aba.
  - `/admin/membros/analises` redireciona para a lista de cursos, e a aba "Análises" saiu de
    Cursos e trilhas.

Limite: a contagem de quem baixou o material começa com esta entrega (não há histórico antes).

Revisão (`code-review` high): 5 achados importantes e 5 menores, todos corrigidos.
- O material opcional não chegava ao registro (a tela só mandava o item quando ele era obrigatório). Agora todo material do bloco leva o item, e o servidor decide pela estrutura da aula se ele conta para concluir a parte.
- Apagar a conta apaga também quem baixou cada material (a purga dos dados da pessoa ganhou a tabela nova, com prova no SQL real).
- Bloco de materiais apagado (arquivado) deixa de contar como material da aula.
- A contagem acontece depois de todas as conferências: download recusado não conta.
- O material compara com quem concluiu a aula desde que a contagem começou (não com todas as conclusões de antes), e o caso de quase ninguém baixar (menos de 10 com base grande) também aparece.
- A volta depois de 30 dias parte da primeira conclusão, que nunca é sobrescrita.
- A aba Habilidades mostra carregando e o aviso de falha.
- O comentário do editor não promete mais que Análises abre a Saúde.
- O minuto mais citado vira faixa de tempo ("entre 3:00 e 3:59").

Provas na máquina:
- Core: `course-health.test.ts` 4/4 e typecheck limpo.
- Members:
  - `tests/lesson-questions-routes.test.ts` 3/3;
  - `tests/unit/record-material-download-count.test.ts` 2/2.
- Gateway: `editorial-routes-config` 6/6.
- member-shell: `materials-block` 12/12.
- Admin: `course-health-ui` 3/3, `course-editor-new-module` 1/1, `lesson-publish-navigation`
  2/2, `nav` 18/18.

Ficam com o CI: SQL real (`tests/db/course-health.test.ts` e `tests/db/user-data-purge.test.ts`) e
os tipos do Members, do member-shell, do gateway e do admin.

### Lote 12: Leituras de negócio

O que entrou:
- Core `@sistemazero/core/business-metrics`:
  - motivos de saída e rótulos da origem do cancelamento;
  - contratos das contas de teste, da leitura de negócio e da conversão por origem.
- Payments, migration `0037_business_metrics` com duas tabelas:
  - `metrics_exclusions`: as contas de teste, pela conta ou pelo e-mail, com o motivo, quem
    marcou e quem desmarcou;
  - `subscription_exit_reasons`: o motivo escolhido pela família ao cancelar. Fica fora do
    registro do cancelamento, que tem regras próprias.
- Leitura `GET /payments/admin/stats/business`. Toda conta exclui as contas de teste, e ela traz:
  - famílias ativas por oferta e periodicidade, com o equivalente mensal (valor ÷ meses);
  - os planos da família pagos à vista nos últimos 12 meses (valor ÷ 12 por mês);
  - coorte por mês de entrada, contando só quem pagou o primeiro ciclo (12 meses);
  - saídas no período por origem (a auditoria que o Payments já grava, sem os registros
    desfeitos ou substituídos) e por motivo;
  - cobranças recusadas, expiradas e devolvidas, e os casos de regularização abertos;
  - compra avulsa (por oferta) que virou assinatura em até 180 dias, e quantas usaram crédito.
- Contas de teste: `/payments/admin/metrics-exclusions`. A equipe lê; a administração marca e
  desmarca com a própria sessão.
- O cancelamento pela conta (`DELETE /payments/my/subscriptions/:id`) aceita, se a família
  quiser, o motivo:
  - o motivo vem num corpo opcional, de uma lista fechada;
  - ele é gravado antes do cancelamento, só para a assinatura da própria pessoa;
  - o cancelamento segue o mesmo caminho.
- Funil: `POST /api/internal/campaign-conversion`. São as visitas e as compras por origem (fonte
  e campanha), na régua do painel do funil:
  - conta as sessões de produção que começaram no período;
  - conta a compra feita em até 7 dias;
  - as compras dos e-mails de teste não contam;
  - o total cobre o período inteiro;
  - sem visita registrada, `available` volta falso.
- Gateway: `business-metrics-routes.ts`.
  - Payments com JWT: a equipe lê, a administração marca.
  - A conversão do funil aceita só a assinatura do BFF do admin (`admin-bff`).
- Admin:
  - `server/business-metrics.ts`: a leitura de negócio com os nomes das ofertas, e as ofertas
    pagas à vista do plano da família vindas do catálogo;
  - a conversão pela chamada assinada, que leva os e-mails de teste;
  - BFF em `/api/admin/business/*`, com período na URL. A rota da conversão confere a sessão
    da equipe, porque a chamada assinada não leva o login.
  - A marcação "Conta de teste" fica no detalhe da assinatura (pela conta e pelo e-mail de quem
    paga) e na ficha da família (cada responsável, pela conta e pelo e-mail).
- Família: o diálogo de cancelamento da Conta (Compras) ganhou "Quer contar por que está saindo?
  (opcional)". O member-shell repassa `{ reason }` ao Payments.

Limites:
- A parceria familiar não está publicada, então não aparece.
- As origens do Referrals (Origem das vendas) seguem com o relatório próprio, sem excluir contas
  de teste.

Revisão (`code-review` high): 4 achados importantes e 5 menores, todos corrigidos.
- A rota das visitas por origem revalida a sessão da equipe (token não vencido, uma renovação, mesma origem), em vez da leitura da sessão que tolera token vencido.
- O motivo da saída agora é enviado: o Família ganhou a escolha opcional no diálogo de cancelamento, e o member-shell repassa o motivo.
- O motivo é gravado só depois que o pedido de cancelamento foi aceito (concluído ou aguardando a operadora), e só conta quando quem cancelou foi a família.
- A conta de teste marcada no detalhe da assinatura vai pela conta e pelo e-mail: a visão da equipe no Payments passou a trazer o e-mail de quem paga (a do consumidor continua sem).
- Sem a lista das contas de teste, a conversão por origem não sai; sem o catálogo, a leitura de negócio sai marcada como parcial.
- Na ficha da família, cada responsável tem a própria marcação.
- "Famílias" por plano conta contas distintas, e o equivalente mensal arredonda no fim.
- O serviço do Payments depende da porta (`domain/ports/business-metrics.port.ts`), não do adaptador.

Provas na máquina:
- Payments:
  - `tests/unit/business-metrics.test.ts` 5/5;
  - `tests/integration/http-server.test.ts` 94/94;
  - typecheck limpo.
- Funil: `tests/integration/campaign-conversion.test.ts` 2/2.
- Gateway: `business-metrics-routes-config` 2/2, `role-lists` 2/2.
- Admin: `business-bff` 6/6, `test-account-toggle` 3/3, `familias-ui` 3/3.
- Core: typecheck limpo.

Ficam com o CI: SQL real (`payments/tests/db/business-metrics.test.ts`) e os tipos do funil, do
gateway, do member-shell, do Família e do admin.

### Lote 13: Indicadores

O que entrou:
- Core:
  - `@sistemazero/core/learning-indicators`: o contrato estrito das leituras de aprendizagem, o
    piso de 10 pessoas e os rótulos das etapas das atividades;
  - em `team-operations`, a cotação do dólar da equipe (centavos de real por US$ 1, de R$ 1 a
    R$ 50) e a conversão de micro-US$ em reais.
- Members, `GET /members/admin/indicators/learning` (sessão própria da equipe, como a
  Publicação), com período de até 366 dias:
  - ativação dos pais em 7 dias. Pai novo é o adulto cujo primeiro acesso a curso da Família
    (`granted_at`, sem os revogados) começou no período e já passou dos 7 dias. Ele começou se
    abriu ou concluiu uma aula de curso da Família nesses 7 dias. A taxa é do grupo e aparece com
    10 pais novos;
  - minutos de uso da área da criança nas 8 semanas mais recentes. A semana com menos de 10
    crianças ativas não mostra nem as crianças nem os minutos;
  - crianças por nível da Jornada e tentativas das atividades por etapa;
  - nota média dos cursos com 10 avaliações ou mais;
  - em cada curso com 10 alunos ou mais, a aula com a maior queda. Aula com menos de 10
    conclusões entra pelo teto e a queda vem como mínimo garantido ("pelo menos");
  - os assuntos da triagem das dúvidas com mais perguntas no período.
- Contas de teste fora de todas as leituras:
  - a lista vai pelo BFF em `excludeAccountIds`;
  - as marcadas só pelo e-mail são procuradas no Auth;
  - nas tabelas por pessoa (aula, nota, dúvida), os perfis de criança da conta de teste também
    saem, pelos elos perfil → conta que o Members já guarda;
  - sem conferir a lista inteira (ou com mais de 200 contas), a leitura não sai.
- Helpdesk, migration `0024_team_settings`: a configuração da equipe (uma linha) com a cotação
  do dólar. `GET /helpdesk/team/settings` para a equipe e `PUT` para a administração. O Gateway
  ganhou as duas rotas em `team-operations-routes.ts` e a leitura do Members em
  `editorial-routes.ts`.
- Admin:
  - Equipe e filas ganhou o bloco "Cotação do dólar";
  - BFF `/api/admin/indicators/learning` e `/api/team/settings`;
  - menu "Indicadores" no grupo do dia a dia;
  - tela `/admin/indicadores` em três abas, cada cartão uma pergunta com a resposta, a
    referência, o estado escrito, a lista que forma o número e "Como ler".
- As abas da tela:
  - Negócio: famílias ativas e receita mensal equivalente por plano, coorte (gráfico com tabela),
    saídas por motivo e por quem cancelou, cobranças, avulso que vira assinatura e compras por
    origem. Avisa quando o catálogo não respondeu e quantas contas de teste ficaram fora;
  - Aprendizagem: ativação contra 60%, uso semanal (gráfico com tabela), níveis da Jornada
    (gráfico com tabela), etapas das atividades, notas, maior queda (com link para a aba Saúde do
    curso) e assuntos das dúvidas;
  - Operação: itens esperando e vencidos por fila da Caixa, contra zero vencidos, e o custo de IA
    por família no mês até hoje contra R$ 6 e contra a receita por família (zero prejuízo).
- O custo de IA por família:
  - conta só o que a chave do Sistema Zero pagou no Estúdio, sem o uso da equipe;
  - converte pela cotação de Equipe e filas e divide pelas famílias ativas;
  - sem cotação, mostra só o valor em dólar e manda configurar;
  - sem a leitura de custos do Estúdio, diz que não há dado em vez de mostrar zero.
- Gráficos em Recharts no padrão do dataviz: uma série, um eixo, ponta arredondada, dica ao
  passar o mouse e a tabela com os mesmos números logo abaixo.

Limites:
- Os créditos do Pensa e do Mural não têm custo em dólar registrado e ficam fora do custo por
  família.
- O cartão das horas da equipe entra no Lote 15.
- A ativação dos pais lê os direitos antigos (`entitlements`). Os acessos novos por fonte (P1-03)
  entram quando os adultos migrarem.

Revisão (`code-review` high): 6 achados importantes e 3 menores, todos corrigidos.
- A taxa de ativação não some quando menos de 10 pais começaram: ela é do grupo e aparece com
  10 pais novos.
- Quem entrou há menos de 7 dias fica fora da conta até completar os 7 dias.
- As contas de teste saem também das conclusões por aula, de quem começou cada curso, das notas
  e dos assuntos das dúvidas, com os perfis de criança delas.
- As contas de teste marcadas só pelo e-mail são procuradas no Auth.
- O primeiro acesso usa `granted_at` e deixa de fora o acesso revogado.
- A maior queda aparece mesmo quando a aula seguinte tem menos de 10 conclusões ("pelo menos",
  arredondado para baixo).
- Mais de 200 contas de teste recusa a leitura em vez de cortar a lista calada.
- Sem a leitura de custos do Estúdio, o cartão diz que não há dado.
- A linha dos assuntos usa o id do grupo.

Provas na máquina:
- Members:
  - `lesson-questions-routes` 4/4;
  - `learning-indicators` 2/2.
- Helpdesk: `integration/team.test.ts` 16/16.
- Gateway: `editorial-routes-config` 7/7, `team-operations-routes-config` 2/2.
- Admin:
  - `indicators-logic` 9/9, `indicators-bff` 6/6, `indicadores-ui` 6/6;
  - `equipe-client` 10/10, `team-bff` 9/9, `nav` 18/18.
- Core:
  - `learning-indicators` 2/2, `team-operations` 18/18;
  - typecheck limpo.

Ficam com o CI: SQL real (`members/tests/db/learning-indicators.test.ts`,
`helpdesk/tests/integration/drizzle-team.repository.test.ts`) e os tipos do Members, do Helpdesk,
do Gateway e do admin.

### Lote 14: Revisão da semana

O que entrou:
- Core, em `team-operations`:
  - a semana é a segunda-feira de São Paulo (`weekStartOf`, `isWeekStart`, `shiftWeek`);
  - os contratos dos sinais congelados, dos combinados (em aberto, feito, cancelado) e dos
    aprendizados, e a visão da semana.
- Em `learning-indicators`, o total de perguntas feitas nas aulas no período (`questionsAsked`),
  na mesma régua da triagem do Lote 10, sem as contas de teste. O cartão de assuntos dos
  Indicadores mostra o total.
- Helpdesk, migration `0025_weekly_review` com três tabelas:
  - `weekly_reviews`: nasce só quando a semana fecha, com os sinais congelados, quem fechou e
    quando;
  - `weekly_agreements`;
  - `weekly_learnings`.
  - O banco recusa semana que não começa na segunda.
- Rotas `/helpdesk/team/weekly-reviews/:week` (ler, combinados, aprendizados, fechar) e
  `/helpdesk/team/weekly-agreements/:id` (mudar a situação), todas para a equipe. O Gateway ganhou
  as cinco em `team-operations-routes.ts`, com auditoria nas escritas.
- Regras da semana:
  - semana que não começou não abre;
  - a semana só fecha depois que termina (a partir da segunda seguinte), uma vez só;
  - fechada, não recebe combinados nem aprendizados. Fechar e registrar um item da mesma semana
    passam pela mesma trava no banco, então um não atravessa o outro;
  - quem cuida do combinado precisa estar no cadastro da equipe, ativo (o nome gravado é o do
    cadastro);
  - os combinados em aberto de semanas anteriores seguem nas semanas seguintes até serem feitos
    ou cancelados (até 100, com aviso quando há mais);
  - até 200 combinados e 200 aprendizados por semana.
- Admin, BFF:
  - `/api/admin/weekly-review/[week]` (a semana) e `/signals` (os sinais);
  - combinados, aprendizados, fechar e mudar a situação.
  - Os sinais são lidos pelo próprio BFF das leituras que já existem, e a tela nunca manda
    números. Ficam congelados ao fechar.
- Os sinais da semana:
  - famílias ativas, receita mensal equivalente, saídas e casos de regularização;
  - pais que começaram em 7 dias (30 dias), minutos das crianças e perguntas nas aulas;
  - itens esperando e vencidos na Caixa (sempre sem os casos protegidos, para o número não mudar
    com quem fecha);
  - custo de IA por família e os assuntos das dúvidas da semana.
  - Leitura que falha ou vem pela metade (Caixa com fonte fora, catálogo sem resposta) deixa o
    sinal sem número e entra na frase "Não deu para ler".
- Tela `/admin/revisao` e o item "Revisão da semana" no menu:
  - semana à escolha, a partir da semana atual do servidor;
  - sinais com a semana anterior fechada e "o que mudou" escrito ("Subiu 2, pior"). Com a semana
    em andamento, o que soma ao longo dela fica "Semana em andamento";
  - assuntos das dúvidas, combinados com formulário e "Feito", "Cancelar", "Reabrir", e os
    aprendizados;
  - "Fechar a semana" com confirmação, só nas semanas que já terminaram;
  - aviso, na semana atual, quando a semana passada ainda não foi fechada.
  - Registrar um combinado recarrega só a semana, sem ler os sinais de novo.

Limites:
- As horas da equipe entram nos sinais no Lote 15.
- Os itens da Caixa e o custo de IA congelados são os do momento em que a semana foi fechada.

Revisão (`code-review` high): 6 achados importantes e 4 menores, todos corrigidos.
- Caixa com fonte fora do ar ou catálogo sem resposta não congelam número baixo: o sinal fica sem
  número e a leitura entra em "Não deu para ler".
- As filas são lidas sempre sem os casos protegidos, seja quem for que fecha.
- "Perguntas na semana" é o total da semana, não a soma dos 10 assuntos maiores.
- A semana só fecha depois que termina, e a tela só mostra "Fechar a semana" nelas.
- Com a semana em andamento, saídas, minutos, perguntas e horas não se comparam com a semana
  inteira anterior.
- Fechar e registrar um item passam pela mesma trava no banco.
- A taxa compara em pontos inteiros (60% e 60% são "Igual").
- A lista de semanas parte da semana atual do servidor.
- Os sinais carregam à parte e as contas de teste são conferidas uma vez por leitura.
- Lista de combinados que seguem com aviso quando corta; teto de itens por semana.

Junto, o SQL real das leituras de negócio do Payments (Lote 12) passou a usar um banco só dele
(`openIsolatedPeriodDatabase`): no CI o banco é compartilhado com as outras baterias, e as contas
pegavam as assinaturas delas.

Provas na máquina:
- Helpdesk:
  - `integration/weekly-review.test.ts` 3/3;
  - `integration/team.test.ts` 16/16.
- Gateway: `team-operations-routes-config` 2/2.
- Members: `lesson-questions-routes` 4/4.
- Admin:
  - `weekly-review-logic` 5/5, `weekly-review-bff` 6/6, `revisao-ui` 3/3;
  - `indicators-bff` 6/6, `indicadores-ui` 6/6, `nav` 18/18.
- Core:
  - `team-operations` 19/19, `learning-indicators` 2/2;
  - typecheck limpo.
- Payments: typecheck limpo.

Ficam com o CI: SQL real (Helpdesk `drizzle-team.repository`, Members `learning-indicators`,
Payments `business-metrics`) e os tipos do Helpdesk, do Gateway, do Members e do admin.

### Lote 15: Horas da equipe

O que entrou:
- Core, em `team-operations`:
  - as frentes das horas (Caixa e atendimento, Conteúdo e publicação, Gravação e produção,
    Famílias e vendas, Gestão e revisão, Outros);
  - a capacidade da proposta (56 h) e o limite de 80%;
  - a regra do reforço (`reinforcementState`): duas semanas seguidas acima de 80% da capacidade
    pedem reforço, uma é atenção. Contam as semanas encerradas e a semana em curso só quando já
    passou do limite;
  - os contratos das horas, com uma casa decimal, frente uma vez só e até 80 h na semana (somadas
    em décimos).
- Helpdesk, migration `0026_team_hours`:
  - `team_hours`: pessoa, semana (segunda-feira), frente e décimos de hora;
  - a capacidade continua em `team_members` (horas planejadas de quem está ativo; Helena 24,
    Júlio 24, Vivianne 8 e reserva à parte).
- Rotas:
  - `GET /helpdesk/team/hours?week=`: as 8 semanas até a pedida, com o total, se houve registro
    e a capacidade; as horas de cada pessoa na semana; as de quem lê; se a pessoa pode registrar;
    e o estado do reforço;
  - `PUT /helpdesk/team/hours/:week`: troca as horas da própria pessoa na semana (da atual até 8
    semanas atrás), com uma trava por pessoa e semana.
  - Só quem está no cadastro da equipe, ativo, registra. O Gateway ganhou as duas rotas.
- Admin:
  - BFF `/api/team/hours` e `/api/team/hours/[week]`;
  - no Hoje, "Semana em horas": o total da semana contra o limite, o estado escrito e o formulário
    "Minhas horas" com a semana à vista. Quem não está no cadastro vê o aviso e o formulário
    apagado; se a semana virar com a página aberta, ela recarrega antes de salvar;
  - na Operação dos Indicadores, "A equipe está dentro das horas?": as 8 semanas em gráfico com
    tabela ("Sem registro" onde ninguém registrou), contra 80% da capacidade, com "Pede ação
    agora" no reforço;
  - na Revisão da semana, o sinal "Horas da equipe na semana". Semana sem nenhum registro fica sem
    número e entra em "Não deu para ler".

Limites:
- A capacidade é a do cadastro de hoje: o cadastro não guarda histórico, então mudar a equipe muda
  o limite das semanas passadas no gráfico. A tela diz isso no "Como ler".

Revisão (`code-review` high): 1 achado importante e 8 menores, todos corrigidos.
- Semana sem registro de horas não congela "0 h" na Revisão: fica sem número.
- A soma das 80 h é feita em décimos (sem a sobra do ponto flutuante).
- O texto diz que a capacidade é a do cadastro de hoje.
- O limite mostra a capacidade usada (a da proposta quando o cadastro está vazio).
- Duas gravações da mesma pessoa na mesma semana passam uma de cada vez.
- A semana que virou com a página aberta recarrega antes de salvar, e o formulário mostra a
  semana.
- Quem não está no cadastro vê o aviso antes de preencher.
- O teto das horas nos sinais da Revisão subiu (equipe maior não trava o fechamento).
- O reforço tem selo próprio na Operação ("Pede ação agora").

Provas na máquina:
- Helpdesk: `integration/team-hours.test.ts` 3/3, `weekly-review` 3/3, `team` 16/16.
- Gateway: `team-operations-routes-config` 2/2.
- Admin:
  - `team-hours` 3/3, `hoje` 6/6, `team-bff` 10/10;
  - `weekly-review-bff` 6/6, `revisao-ui` 3/3, `weekly-review-logic` 5/5, `indicadores-ui` 6/6.
- Core:
  - `team-operations` 20/20;
  - typecheck limpo.

Ficam com o CI: SQL real (Helpdesk `drizzle-team.repository`) e os tipos do Helpdesk, do Gateway e
do admin.

### Lote 16: Papel Professor

O professor é quem faz o conteúdo do Sistema Zero (não o professor de uma escola, que continua no
vínculo com a instituição). Ele entra no admin com o menu reduzido e trabalha só nos cursos em que
é autor ou revisor.

O que entrou:
- Core:
  - `professor` em `USER_ROLES`, fora de `TEAM_ROLES`;
  - a lista nova `TEACHING_ROLES` (equipe e professor) e `isTeachingRole`;
  - os contratos da lista só de nomes e de "Meus cursos";
  - o campo `scope` na leitura de aprendizagem (`tudo` ou `meus_cursos`, com padrão `tudo` para
    o deploy fora de ordem não quebrar);
  - os ids das contas de teste.
- Auth:
  - migration `0052_professor_role` (`ALTER TYPE auth.user_role ADD VALUE 'professor'`). A
    administração já cria e edita a conta de professor pelas regras de hoje;
  - `GET /auth/admin/teaching-people`: só nome e papel da equipe e dos professores ativos, sem
    e-mail nem outro dado da conta, para a equipe escolher autor e revisor;
  - o token do aluno do Kids continua só com os papéis da equipe (o professor vira cliente lá).
- Gateway: o professor alcança só a esteira da Publicação (ler, mudar e conferir), quem faz e
  quem revisa (ler), a triagem das dúvidas, a Saúde do curso, os indicadores de aprendizagem,
  "Meus cursos" e os ids das contas de teste. Criar item, escolher autoria, trilhas, cursos,
  rascunhos, contas, cobrança, famílias, filas e a Revisão da semana seguem com a equipe (teste
  de configuração confere a lista).
- Members, o alcance do professor (`TeachingScope`, pelos papéis de `content_roles`):
  - só a equipe vê todos os cursos; qualquer outro papel fica nos cursos em que trabalha;
  - a esteira e as aulas com dúvidas são filtradas pelos cursos dele na consulta, antes do teto
    da lista;
  - item, aula, grupo e Saúde de outro curso são recusados (o item, como se não existisse);
  - no item, o professor muda a etapa (menos publicar), o prazo e a nota. Quem faz, quem revisa,
    o conteúdo ligado, o título e o público seguem com a equipe, e a revisão por outra pessoa não
    muda de mãos;
  - nos indicadores, ele lê só as notas, as quedas e as dúvidas dos cursos dele; os números da
    plataforma inteira vêm vazios;
  - `GET /members/admin/teaching/courses`: os cursos em que a pessoa é autora ou revisora.
- Payments: `GET /payments/admin/metrics-exclusions/account-ids` devolve só os ids das contas de
  teste, para a leitura do professor deixá-las de fora sem ver a lista inteira (e-mails e
  motivos).
- Admin:
  - o professor entra no painel (`ADMIN_ROLES`), com o rótulo "Professor";
  - as rotas da equipe no BFF passam a exigir `isTeamRole`: contas em lote, fatos da Caixa,
    Revisão da semana e as do ao vivo. As que já exigiam a sessão da administração continuam;
  - o menu do professor: Hoje, Caixa (as dúvidas das aulas dele), Indicadores (só Aprendizagem),
    Publicação e Cursos e trilhas (Meus cursos). O resto do painel é fechado por lista de
    permitidos no proxy (`teachingMayOpen`);
  - o Hoje da professora: as dúvidas abertas das aulas dela (com o atalho para a triagem), o que
    espera por ela na Publicação (o que ela faz e o que ela revisa, pelo prazo) e os cursos;
  - Meus cursos: os cursos com o papel em cada um e a Saúde ao abrir;
  - a Caixa do professor lê só as dúvidas, sem as outras filas nem a configuração da equipe;
  - na Publicação ele não cria item, não carrega a lista de pessoas, não publica, não abre o
    editor de cursos e salva só etapa, prazo e nota. Nas Dúvidas, sem as abas da Caixa e sem
    Recados;
  - a Publicação da equipe escolhe autor e revisor entre a equipe e os professores (a lista só de
    nomes do Auth).
- `core/CLAUDE.md` e `auth/CLAUDE.md` explicam o professor de conteúdo.

Limites:
- Bibliotecas, Jornada e Como fazer ainda não abrem para o professor: as leituras deles são da
  equipe e não têm o recorte por curso.
- Editar o rascunho da aula e subir mídia continuam com a administração, como hoje para a equipe.
- Na leitura de aprendizagem do professor, as contas de teste marcadas só pelo e-mail podem
  entrar (procurar o e-mail no Auth é da equipe). A tela avisa.

Revisão (`code-review` high): 3 achados importantes e 6 menores, todos corrigidos.
- O professor não muda quem faz, quem revisa, o conteúdo ligado, o título nem publica pelo item.
- A leitura de aprendizagem do professor deixa as contas de teste de fora pelos ids.
- As listas da esteira e das dúvidas filtram pelos cursos dele antes do teto.
- `lessonId` fora do padrão de UUID não vai ao banco.
- O alcance é fechado por padrão: só a equipe vê todos os cursos.
- Abas e links para telas da equipe somem para o professor.
- O item não é lido duas vezes, e a equipe nem paga a leitura do alcance.
- `scope` com padrão para o deploy fora de ordem.
- Os CLAUDE.md do Core e do Auth atualizados.

Provas na máquina:
- Core:
  - `identity` 2/2, `learning-indicators` 2/2;
  - typecheck limpo.
- Auth: `http-server` (teaching-people) 1/1, `user-role-core` 1/1, `token-issuer` 8/8.
- Gateway: `editorial-routes-config` 8/8, `business-metrics-routes-config`, `role-lists` 2/2.
- Members: `editorial-routes` 7/7, `lesson-questions-routes` 5/5.
- Payments:
  - `business-metrics` 5/5;
  - typecheck limpo.
- Admin:
  - `nav` 20/20, `teaching` 2/2, `professor-ui` 3/3;
  - `caixa-server` 9/9, `publicacao-ui` 7/7, `indicadores-ui` 7/7, `indicators-bff` 7/7, `hoje` 6/6.

Ficam com o CI: SQL real (Members `editorial.repository` e `learning-indicators`, com "Meus
cursos" e o filtro por curso) e os tipos do Auth, Members, Gateway e admin.

### Revisão completa e entrega

Duas revisões sobre os 23 commits da frente (`c815541df` a `f1900eafd`):
- `code-review` em `xhigh`: 7 achados importantes e 4 menores, todos corrigidos;
- uma revisão de segurança independente do papel Professor e dos casos protegidos: nada crítico
  nem alto, e os três achados baixos foram tratados (dois corrigidos, um registrado como limite).

O que mudou:
- O material opcional da aula volta a baixar sem passar pelo registro. Só o material obrigatório
  leva o item, então a contagem da Saúde também fica só nos obrigatórios.
- A trava da Publicação, ao pôr uma aula ou um curso no ar, exige o item do próprio conteúdo e o
  que já está em qualificação. A explicação ou correção que nasceu das dúvidas e ainda está no
  começo não impede uma aula pronta de voltar ao ar.
- A conta sem família (anterior às famílias) volta a receber acesso manual, na tela da conta em
  Famílias.
- "Famílias ativas" conta cada família uma vez só: o Payments manda o número único, somando
  assinaturas e planos pagos à vista. Ele alimenta o cartão, o custo por família e a Revisão da
  semana.
- Quem saiu do cadastro da equipe não recebe mais item da Caixa (dono, substituto, cobertura ou
  passagem): o item cai no próximo da régua.
- A busca de famílias não perde mais o titular que também é membro de outra família da mesma
  página.
- O cartão de compras por origem diz o período que leu (o funil lê até 92 dias).
- A conversão tira também as contas de teste marcadas só pela conta, pelo e-mail delas. Lista
  maior que o funil aceita recusa em vez de cortar.
- "Desmarcar" a conta de teste tira todas as marcações da conta (pela conta e pelo e-mail).
- O chip da Caixa não engole a contagem nova depois de uma ação.
- A passagem ("Passar para") fica guardada por um ano, não por 90 dias.
- Segurança, casos protegidos: quem foi afastado de um caso protegido não consulta com quem ele
  está, não passa, não desfaz e não recebe a passagem.
- Segurança, professor: a lista de contas a tirar da leitura de aprendizagem não é dele. O Members
  a ignora na leitura do professor (comparar leituras com e sem uma conta diria o que ela fez), e
  a rota só de ids das contas de teste saiu.
- Tipos: a rota só de nomes do Auth devolve o papel da página filtrada.

Limites registrados na entrega original (`203d3ef07`):
- Esta frente entrega a API e o admin. O consumo no app da família fica com a frente Família:
  - a vitrine de trilhas;
  - a pergunta com o minuto no caminho do Kids.
- A parceria familiar não está publicada; as visitas do funil e os planos de 12 meses aparecem
  conforme os dados existirem.
- As origens do Referrals (Origem das vendas) seguem sem tirar as contas de teste.
- Resolvido em R04: a Saúde lê os fatos nativos de material obrigatório, no mesmo grupo de
  concluintes. O início global da coleta é desconhecido, não a data do Lote 11.
- A ativação dos pais lê os direitos antigos (`entitlements`); os acessos por fonte (P1-03) entram
  quando os adultos migrarem.
- Os créditos do Pensa e do Mural não têm custo em dólar registrado e ficam fora do custo por
  família.
- Resolvido em R09: capacidade semanal imutável e completude; passado sem prova fica desconhecido.
- O professor:
  - ainda não abre Bibliotecas, Jornada e Como fazer;
  - não edita rascunho nem sobe mídia;
  - na leitura dele, as contas de teste da equipe podem entrar.
- Resolvido em R02: dono/substituto protegido exige administração atual. A decisão por caso
  também verifica afastamentos; configuração global não concede acesso individual.

Provas desta etapa, na máquina:
- Members:
  - `editorial-service` 11/11;
  - `editorial-routes` 7/7, `lesson-questions-routes` 5/5.
- Helpdesk: `team` 17/17.
- member-shell: `materials-block` 12/12.
- Payments: `business-metrics` 5/5.
- Gateway: `business-metrics-routes-config` e `editorial-routes-config` 10/10.
- Admin:
  - `caixa-server` 10/10, `business-bff` 7/7, `test-account-toggle` 3/3;
  - `indicadores-ui` 7/7, `indicators-bff` 6/6, `indicators-logic` 9/9.
- Core:
  - `team-operations` 20/20;
  - typecheck limpo.
- Payments: typecheck limpo.

Com o CI: tipos de todos os pacotes, as suítes inteiras, SQL real (inclusive
`payments/tests/db/business-metrics` com as famílias únicas) e os testes de navegador.
