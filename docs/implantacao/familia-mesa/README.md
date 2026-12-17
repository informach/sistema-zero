# Mesa da família: implantação

O redesenho da área dos adultos (`packages/familia`), pela proposta aprovada no canvas
"Família 18+ · proposta tela a tela" (15/12/2026). Cópia durável do desenho:
`docs/propostas/familia-mesa-2026-12-15/`. Sete lotes, um commit por lote na `staging`.

| Lote | Escopo | Estado |
| --- | --- | --- |
| 1 | Moldura, tema e peças (todas as telas) | feito |
| 2 | Início e as variações | feito |
| 3 | Minha família e a página da criança | feito |
| 4 | Aprender | feito |
| 5 | Criar e Comunidade | feito |
| 6 | Recados, Conta e Ajuda | feito |
| 7 | Entrada e estados | feito |

## Lote 1: moldura, tema e peças

- **Tokens** (`packages/ui/src/tokens/recipe.ts` → `palettes/community.css`, papéis em
  `system-familia.css`): chão `#EEF3FA`/`#E3EAF4`, linha `#D9E1EE`/`#C3CEDF`, marinho `#012C73`,
  estrela `#FDB002`, um tom por parte (Minha família `#A64B00`, Aprender `#0062D6`, Criar `#B4235F`,
  Comunidade `#00727A`, Conta `#012C73`) com o suave de cada um e os estados ok, atenção e erro.
- **Peças** no `globals.css` do Família: botões, chips, etiquetas, filtros, abas sublinhadas,
  interruptor, barra, tabela, ladrilhos de ícone, a bolinha da criança e o cabeçalho tingido.
- **Cabeçalho da parte:** `PageBand` com `tone` e `icon` (Aprender, Bibliotecas, Criar, Recados,
  Comunidade e Mural).
- **Menu:** trilho marinho de 248 px, item ativo em pílula branca, o número de decisões em amarelo
  em Minha família, o bloco Crianças na cor da faixa, Recados, Ajuda, Conta e o cartão da pessoa.
- **Celular:** barra marinho com Recados e o avatar (que abre "Você"), cinco abas (Comunidade no
  lugar de Mais) e `/mais` como a página "Você", com Sair.
- **Dado novo:**
  - `GET /members/parents/children-bands` (members, borda `members-children-bands`, contrato
    `ParentChildBandsSchema` no core, `getChildBandsReadonly` no member-shell): a faixa de cada
    criança, com a mesma régua de guarda do resumo dos pais.
  - `GET /api/familia/pendencias` (BFF do Família): o número de decisões, somando aparelhos, pedidos
    do Mural, autorizações que mudaram e o responsável que aceitou, pelas rotas de cada criança.
- **Divergências do desenho:**
  - a prancha pede a faixa no diretório dos responsáveis; ela veio numa rota própria do members
    (o diretório é do Auth e não conhece a faixa, que o members compõe);
  - o bloco "Precisa de você" do Início segue com os aparelhos e o Mural da forma de antes e passa
    a ler a mesma soma no lote 2.
- **Provas:** `tests/mesa-moldura-browser.mjs` (fotos em `.cache/fase1-familias/mesa-moldura/`),
  `tests/menu-recolhivel.test.tsx`, `tests/pending-decisions*.test.ts`, os contratos de
  `packages/ui/tests` e `members/tests/integration/guardian-child-bands.test.ts`.

## Lote 2: o Início e as variações

- **Telas:** com decisões (`Inicio`), em dia (`InicioEmDia`), uma criança (`InicioUmaCrianca`), sem
  curso (`InicioSemCurso`), leitura que falhou (`InicioIncompleto`), sem criança
  (`InicioSemCrianca`), só pela escola (`InicioEscola`) e celular (`InicioCelular`,
  `InicioCelularEmDia`). Tudo em `packages/familia` (ver o topo do `CLAUDE.md` do pacote).
- **Sem criança:** a linha "Primeiro: … · Mudar o que aparece primeiro" (resposta das boas-vindas),
  o curso e "Seu jogo em andamento" (a última criação do Estúdio), "Por onde seguir" nos tons das
  partes, Minha lista, Para você, Recados, "No Mural" (jogos de adultos dos últimos 7 dias), o cartão
  "Seu plano tem vaga para crianças" (só com vaga) e a linha do ritmo.
- **Só pela escola:** "Que bom te ver", a criança com "Em casa | Na escola", as atividades da escola
  da semana (ou as abertas), o recado mais novo da professora, "O que a escola vê / não vê" e o
  pacote da família com o preço real (`FAMILY_PACKAGE_BOARD_TEXT`).
- **Celular:** a mesma ordem das pranchas; "Precisa de você" em linhas curtas, o curso compacto, as
  crianças num carrossel com "1 de 2", "Nos próximos dias" depois delas e "Para você" numa faixa que
  rola. Nada rola de lado na página.
- **Dado novo:** cursos em andamento no resumo dos pais (`ParentDashboard.courses`), os dias da
  semana do adulto (`streak.weekDays`) e o próximo envio do resumo (`nextSendAt`), no members e no
  core.
- **Divergências do desenho:**
  - o resumo da semana sai na sexta às 17h (padrão de `PARENT_REPORT_DOW`/`HOUR`), e a tela diz o
    dia certo; a prancha diz "Toda segunda de manhã";
  - as frases não usam gênero ("Ver a semana de Theo", "Jogo publicado"), onde a prancha diz "do
    Theo", "da Sofia", "ele", "ela";
  - ficou de fora o que não tem dado: quem apresenta o curso (a bolinha "Helena" e "com Júlio"), o
    curso concluído e o certificado no "Escolha o seu próximo curso", a capa do jogo publicado, "Seu
    próximo passo" do jogo do Estúdio, "Um usa o tema do mês" no Mural, "Feita" e "3 de 4 feitas"
    nas atividades da escola (a tela diz Aberta ou Encerrada);
  - "Publicou N jogos" só aparece com uma criança (o jogo publicado ao lado da semana);
  - a resposta das boas-vindas guardada é resumida (quem escolheu "só eu" vira "Aprender para mim"),
    então o "Primeiro:" pode mostrar menos do que a pessoa marcou;
  - dispensar o cartão da vaga do plano vale para o aparelho (fica no navegador);
  - a letra mínima de 15 px faz algumas linhas quebrarem onde a prancha cabe numa só (o rodapé da
    criança na escola, o rótulo do progresso).
- **Provas:** `tests/mesa-inicio-browser.mjs` (fotos e pranchas em `.cache/familia-mesa/inicio/`),
  `tests/familia-so-escola-browser.mjs` (no CI), `tests/home-server.test.ts`,
  `tests/inicio-componentes.test.tsx` e `tests/school-screens.test.tsx`.

## Lote 3: o serviço

Quatro dados novos, cada um no seu commit: o recado do adulto também ao aprovar o pedido do
Mural (members 0334, o Kids mostra); todas as autorizações da criança e o "antes e agora" da
revisão (Auth, `consents/overview`); as permissões do Arquipélago por criança (arquipelago-api
0032); o convite de responsável para até 10 crianças num link só, a data de aceite e quem sugeriu
cada atividade (Auth 0063, members). "Jogar antes de decidir" ficou fora por decisão da pessoa:
o jogo só existe para tocar depois de publicado e nenhum adulto lê as criações da criança antes
disso. **Mudou em 16/12/2026:** essa regra vale só para o Mural (o pedido continua sem "Jogar
antes de decidir"). O responsável agora vê e baixa os desenhos do Pinta e as criações do Molda da
criança, publicados ou não, na aba Criações da página da criança (seção "Criações na área do
responsável", abaixo). ⚠️ Ordem de deploy: os campos novos são opcionais no core, mas o member-shell antigo
valida estrito; o Família e o Kids sobem junto ou antes do Auth e do Members.

## Lote 3: Minha família (visão geral, Adultos da casa, Adicionar uma criança, Fazer junto)

A página da criança é de outra frente do mesmo lote. Detalhes do código no topo do `CLAUDE.md` do
pacote.

- **Telas:** visão geral (`Familia`, `FamiliaCelular`), `/minha-familia/responsaveis`
  (`Responsaveis`), `/minha-familia/criancas/nova` em três passos (`NovaCrianca`) e
  `/minha-familia/fazer-junto` (`FazerJunto`, endereço novo).
- **Endereços:** 308 de `/minha-familia/nova-crianca` para `criancas/nova` e de
  `/minha-familia/duplas` e `/minha-familia/oficinas` para `fazer-junto`. As pílulas da casca de
  Minha família saíram; Recados das crianças fica no mesmo endereço, com um link no pé da visão geral.
- **Dado novo:** nenhum contrato novo neste trecho. Usa os campos opcionais do core já existentes
  (`profileIds` no convite de adulto, `acceptedAt` do adulto, `suggestedByName` da sugestão).
- **Divergências do desenho:**
  - o título junta os nomes ("Theo, Sofia e os adultos da casa"), mas as frases não usam gênero
    ("Abrir o Kids de Theo", "a vaga de Lia");
  - ao lado do nome da criança aparece a faixa com as idades dela ("Construtor · 9 e 10 anos"): o
    diretório não traz a idade da criança;
  - "Precisa de você" é o mesmo componente do Início, com o cabeçalho tingido da parte (a prancha o
    desenha branco);
  - no celular, a visão geral mostra todas as crianças em cartões; as pílulas do topo levam à página
    de cada uma (a prancha `FamiliaCelular` mostra a Semana da criança escolhida, que é a página da
    criança);
  - "Arquipélago: tempo livre" muda de 5 em 5 minutos (a régua do members) e não diz quanto foi
    usado hoje (o limite é lido, o uso não);
  - os atalhos de Fazer junto na visão geral trazem frases gerais ("Os encontros e a gravação"), sem
    contar encontros nem sugestões;
  - Adultos da casa: a grade tem quatro colunas (a permissão "Conversar sobre as atividades" existe
    no Auth), o convite pede o email da pessoa (o Auth exige) e a frase "Ele recebe um aviso do que
    mudou" ficou de fora (não há esse aviso); "O que fica só com cada adulto" diz só o que o sistema
    garante;
  - Adicionar uma criança: a criança extra no pacote e "Pela escola" são linhas que levam a
    `/conta/assinar` e a `/bilhete` (a compra e o código não acontecem dentro do passo); a vaga
    aparece na lista depois de "Atualizar acessos disponíveis";
  - Fazer junto: as oficinas usam o catálogo ao vivo do member-shell (a agenda, "Antes do primeiro
    encontro" e as turmas do grupo), não a lista compacta com datas da prancha; a vitrine de
    oficinas à venda não aparece; as sugestões não têm a lista "Da faixa X" (o link leva às
    Bibliotecas, onde se sugere).
- **Provas:** `tests/mesa-familia-browser.mjs` (fotos e pranchas em `.cache/familia-mesa/familia/`),
  `tests/minha-familia.test.ts`, `tests/minha-familia-visao.test.tsx`,
  `tests/minha-familia-server.test.ts`, e as provas de sempre atualizadas (`pairs`,
  `guardian-management`, `family-profile-creation`, `guarded-parent`).

## Lote 3: a página da criança (Semana, Limites e aparelhos, Autorizações, Perfil)

Detalhes do código no `CLAUDE.md` do pacote ("Mesa da família, lote 3: a página da criança").

- **Telas:** `/minha-familia/crianca/<id>` com quatro abas (`?aba=semana|limites|autorizacoes|perfil`),
  o filtro da escola na Semana (`?onde=escola`) e o pedido do Mural aberto pelo endereço
  (`?pedido=<uuid>`, o link do "Precisa de você"). Os nomes antigos das abas continuam abrindo no
  lugar novo (`progresso`/`escola` → Semana, `aparelhos`/`jogo`/`acesso` → Limites).
- **Leitura:** `server/crianca.ts` lê no servidor só a aba aberta; cada parte que falha mostra "Não
  deu para ler agora" com "Tentar de novo", sem derrubar as outras.
- **Dado novo:** nenhum contrato novo deste lado. Usa os opcionais do core e do Arquipélago já
  existentes: `apelidoPublico` e `projetoId` da lista de pedidos do Mural, `recado` opcional no
  aprovar (vai sem o campo quando vazio), as permissões do Arquipélago por criança (`porCrianca` e
  `perfilId` no `PUT`) e o `acceptedAt` dos adultos.
- **Divergências do desenho:**
  - Pedido do Mural: sem "Jogar antes de decidir" (decisão: não há como jogar antes de publicar);
    sem o apelido público, a linha do apelido sai ("O jogo vai para o Mural."); o que a criança vê
    no "Agora não" é o recado padrão do Kids (ou o recado escrito), não a frase da prancha; a linha
    "Pedido de Theo · hoje, 12h30" fica no corpo, não no cabeçalho tingido;
  - Semana: o jogo publicado aparece sem capa (a lista não traz capa) e só a primeira página de
    jogos (sem "Ver mais jogos"); as habilidades usam os nomes do core ("Pensar em passos"); o
    resumo por e-mail diz o próximo envio lido do Members, não "Toda segunda"; a semana no jogo e
    os minijogos do Arquipélago saíram da página;
  - Limites e aparelhos: o botão continua "Autorizar aparelho" (a prova do Kids procura esse nome) e
    o diálogo mostra também o endereço do Kids e o prazo do código; a tabela de aparelhos vira
    blocos quando o cartão é estreito (na coluna da página, mesmo a 1440 px); o PIN do perfil
    continua no fim da coluna; o código do convite do Arquipélago não aparece;
  - Autorizações: a decisão acontece no diálogo "Ler e decidir" (o texto inteiro, a escolha e a
    confirmação), não nos botões soltos "Autorizar | Não autorizar" do cartão;
  - Perfil: o cadastro abre já editável (sem o botão "Editar"); sem o link do guia da faixa; o
    cartão da vaga não tem a etiqueta de estado ("Em uso"); o aviso dos 18 anos não tem "Arquivar
    perfil" próprio (o arquivar é o do cadastro);
  - Celular: o cabeçalho empilha o nome e o botão "Abrir o Kids de Theo" em largura cheia (a
    prancha põe tudo numa linha); as abas rolam por dentro se não couberem;
  - as frases não usam gênero ("Abrir o Kids de Theo", "Theo vê", nunca "o Theo"/"ele").
- **Provas:** `tests/mesa-crianca-browser.mjs` (as quatro abas e os diálogos de entregar o aparelho,
  do pedido do Mural e de autorizar um aparelho a 1440 e 390 px; fotos e pranchas em
  `.cache/familia-mesa/crianca/`), `tests/crianca-regras.test.ts`, `tests/crianca-pagina.test.tsx`,
  `tests/crianca-pedido-mural.test.tsx`, `tests/crianca-server.test.ts`, e as provas de sempre
  atualizadas (`parent-consent`, `parent-profile-details`, `learner-removal`, `guarded-parent`,
  `device-handoff`, `escola-do-filho`, `minha-familia-escola`).

## Lote 4: o serviço

Cinco dados novos, cada um no seu commit:

- **Onde parei e ideia para casa** (members 0335): a ideia mora em `adult_course_home_ideas`
  (uma por curso, com `done_at`), separada do "onde parei" de `adult_course_next_steps` (trocar a
  PK da tabela ativa travaria). `PUT .../next-step` com `kind: 'ideia'`, `PATCH .../next-step/idea`
  (feita / desfazer) e `GET /members/courses/next-steps` (todas as anotações da pessoa).
- **Quem apresenta o curso** (members 0336): `presenter_name` e `presenter_photo_url` no curso,
  editados no Admin logo depois da capa, só em cursos para adultos e para responsáveis; saem no
  catálogo, no detalhe, nas trilhas e na lista de certificados (que também ganha `lessonCount`).
  A cópia entre ambientes não leva os dois campos: a equipe preenche em cada um.
- **Transcrição, Ouvir e dúvida do curso:** `GET .../lessons/:id/transcripts` lê sob demanda a
  legenda que o Admin guarda no bloco de vídeo (mesmo acesso da aula; sem legenda, lista vazia e o
  botão some). "Ouvir" usa a voz do navegador pelo `ZappyOuvirButton` (não há serviço de voz para
  o adulto). `POST .../course-help` manda a dúvida do curso inteiro aos Recados.
- **Oficinas e bibliotecas** (sem migration): `encounterNumber`/`encounterCount` e `attended`
  (só do próprio adulto) em cada encontro; `access: 'included' | 'standalone'`, `learnerProgress`
  e `suggestedAges` na lista de bibliotecas do responsável. A sala abre 15 minutos antes (o real,
  `LIVE_LOBBY_EARLY_MS`).
- **Ranking desligado por padrão:** o adulto que nunca escolheu não aparece para os outros no
  ranking do mês, na liga e no perfil público; quem escolheu fica como está. O ranking e a liga ao
  vivo (`CurrentRankingService`) não liam a escolha do adulto e agora leem. Kids sem mudança.
  ⚠️ Achado: no caminho ao vivo, o "Só para mim" da criança também é ignorado (só os serviços
  antigos o aplicam). Fica para decisão, fora deste lote.

⚠️ Ordem de deploy: o member-shell valida estrito as leituras das bibliotecas do responsável; o
Família sobe junto ou antes do Members.

## Lote 4: as telas de Aprender

As oito pranchas (Aprender, Trilha, Curso, Aula, Bibliotecas, Oficinas, Certificados e Percurso).
Detalhes de onde mora cada coisa: `packages/familia/CLAUDE.md`, seções "Mesa da família, lote 4".

- **A moldura da área:** as cinco páginas têm o cabeçalho azul de Aprender e as cinco abas (Cursos
  e trilhas, Bibliotecas de atividades, Oficinas ao vivo, Certificados, Seu percurso; sem criança,
  Bibliotecas some). Oficinas e Percurso mudaram de endereço: `/aprender/oficinas` e
  `/aprender/percurso`, com 308 de `/oficinas` e `/progresso`. A sala ao vivo continua em
  `/oficinas/aulas/:id`. Percurso deixou de acender Criar no menu. As abas de página (`PageTabs`,
  também as de Criar) passaram a usar `sz-abas`/`sz-aba`: a aba atual ficava branca sobre a página.
- **A aula** usa o tema da aula (o do Kids, `globals.generated.css`): as peças do Família dentro
  dela levam `.sz-community-chrome`. A prova `virada-v6-aula-browser` passou a montar o CSS gerado
  (`css: 'generated'` no `familia-component-browser.mjs`), como em produção. A apresentação dos
  blocos continua a do member-shell; a aula do adulto agora difere de propósito da do Kids na casca
  (o `verify-lesson-parity.ts` manual do Kids não vale mais para ela).
- **Provas:** `tests/mesa-cursos-browser.mjs` (Aprender, Trilha, Curso e Aula) e
  `tests/mesa-aprender-browser.mjs` (Bibliotecas, Oficinas, Certificados e Percurso), a 1440 e
  390 px, com as variações de falha e vazio; fotos em `.cache/familia-mesa/cursos/` e
  `.cache/familia-mesa/aprender/`. As duas entram no laço "Mesa da família" do CI.

Divergências das pranchas:

- **Curso:** curso concluído mostra "Rever" em vez de "Ver certificado" (não há leitura dos
  certificados na página do curso). Sem foto de quem apresenta, a coluna usa a capa; sem as duas,
  sai. "Materiais de apoio" lista as aulas com material e leva a elas (não há download direto
  fora da aula). A avaliação fica na página do curso, não na aula. Curso fechado: "Ver o pacote".
- **Trilha:** "1 de 8 aulas" em vez de "Aula 2 de 8". Só "Criação de Jogos" tem cor própria; as
  outras trilhas alternam. O cartão da trilha das crianças sai da página da trilha.
- **Aprender:** "Cursos para você" alterna um curso para responsáveis e um do adulto. Leitura que
  falhou tira só a sua parte ("Na minha lista", "Onde você parou").
- **Aula:** "Com legendas" (não "Legendas ligadas"), com a transcrição acima das partes (o vídeo é
  desenhado dentro do `LessonSections` do member-shell). A dúvida da aula é o "Preciso de ajuda"
  e a navegação é a do member-shell. "Falar" fica nos cartões de anotação. "Salvar e sair" volta
  ao curso. No celular, as aulas do curso ficam numa gaveta fechada.
- **Bibliotecas:** os ladrilhos são as bibliotecas reais; "Avulsa" sem o "ver no pacote" (a
  vitrine avulsa continua embaixo). Frases neutras quanto ao gênero ("Para Theo", "Já fez"). O guia
  é uma seção aberta. A atividade já sugerida mostra "Sugerida para Theo" com o andamento.
- **Oficinas:** "Rever a gravação" (quando publicada) ou "Ver o encontro" no lugar de "Ver
  materiais" (não há material por encontro); "Prazo encerrado" e "Cancelado" quando é o caso. A
  tabela "Depois deste" (os encontros seguintes) não está na prancha. A sala abre 15 minutos
  antes, não 10.
- **Certificados:** "Confira em" mostra `/validar/<id>` (a validação é pelo id). Com mais de um
  certificado, "Ver a prévia" troca a prévia.
- **Percurso:** "Sem anotação. Você fez N de M aulas." (não há a aula exata em que parou). A ideia
  feita mostra a data e "Desfazer". "Ver o ranking" a mais. A frase do ranking diz que quem nunca
  escolheu não aparece para os outros. A nota da prancha sobre as conquistas não entrou.

## Lote 5: o serviço

- **Reações do fórum adulto:** só Ajudou, Obrigado e Também passo por isso (`ADULT_FORUM_REACTIONS`
  no core, chaves `ajudou`, `obrigado`, `tambem-passo`); outra reação no fórum adulto é recusada
  (`EMOJI_NOT_ALLOWED`) e as antigas ficam no banco sem aparecer. O Mural adulto e o Kids não mudam.
- **Lista de conversas:** `semResposta=1`, `unreadCount` por canal (até 99) e `challengeTotal`
  quando a lista vem com o tema.
- **Respostas:** o autor apaga a própria (`DELETE /hub/comments/:id`, apagamento lógico, hub 0045
  `author_deleted_at`; a equipe continua apagando pela moderação); `order=desc` com `before`;
  `apagadas=1` devolve a apagada que alguém respondeu, como "Resposta apagada".
- **Mural da família:** `playsCount` em cada jogo. **Pensa:** leitura somente leitura no
  member-shell para o Criar.

⚠️ Ordem de deploy: o Família (com o core novo) sobe junto ou antes do Hub; a rota nova do gateway
antes do Família oferecer o apagar.

## Lote 5: as telas de Criar e Comunidade

Pranchas Criar, Comunidade, Conversa, Mural e TemaDoMes. Não há prancha de celular: a 390 px
valem as regras dos lotes 1 a 4 (mesma ordem, nada rolando de lado, alvos de 44 px, letra de 15 px).
Detalhes em `packages/familia/CLAUDE.md`, seções "Mesa da família, lote 5".

- **Endereços:** a conversa ganhou página (`/comunidade/conversas/<id>`); o Tema do mês foi para
  `/comunidade/tema-do-mes` (308 de `/desafios`); `/ranking` fica, e vira o link "Ranking, se quiser
  participar" ao lado das abas Conversas, Mural e Tema do mês.
- **Provas:** `tests/mesa-criar-browser.mjs` (Criar e Tema do mês) e
  `tests/mesa-comunidade-browser.mjs` (Conversas, Conversa e Mural), com as variações de vazio,
  falha e fechado; fotos em `.cache/familia-mesa/criar/` e `.cache/familia-mesa/comunidade/`.

Divergências das pranchas:

- **Criar:** Recentes com Nome, Ferramenta, Mudou em e "Abrir", sem a coluna Situação e sem o menu
  (Renomear e Duplicar não existem no serviço; Pinta e Molda não abrem um item; excluir fora do
  editor arrisca a cópia do aparelho). Pinta e Molda dizem "mais de 24" acima da primeira página.
  "Nova criação" e "Abrir o Estúdio" usam a cor de ação da pessoa. Os botões do cabeçalho ficam à
  direita, como em todo cabeçalho. Jogo sem capa mostra um ícone. "Último:" usa "ontem", "sábado",
  "2 de dezembro" (não "há 2 semanas").
- **Tema do mês:** os passos 1 e 2 dizem o que é verdade ("Pode ser um jogo novo ou um que você
  ainda não publicou"; "Atualizar um jogo já publicado não muda o mês dele"). O interruptor é
  "Aparecer no ranking e na liga" (o mesmo de Seu percurso). A prateleira tem "Ver todos".
- **Comunidade:** os combinados são o texto oficial versionado (trocar pelos itens da prancha
  obrigaria todos a aceitar de novo). Busca e "seguir" no canal não existem no Hub.
- **Conversa:** respostas planas com "Em resposta a X" (o Hub não aninha). O botão de voz diz
  "Falar" (o nome inteiro, "Falar em vez de escrever", fica para o leitor de tela). Denunciar segue
  o pedido de motivo de antes.
- **Mural:** Novidades e Mais jogados só na aba de adultos; a da família tem o filtro por pessoa.
  "Editar" o próprio jogo ficou fora (o item não traz o projeto).

## Lote 6: o serviço (dados de Recados, Ajuda, Conta e a criança extra)

- **Recados:** a família cancela o pedido de ajuda já entregue enquanto a equipe não respondeu
  (`withdraw` no members, com `{expected: {lastMessageSequence, workflowStatus}}` e o evento
  `canceled` do responsável; os 409 voltam com o código). O resumo da conversa da criança traz a
  prévia, o curso e a aula; a conversa do adulto traz a aula.
- **Ajuda:** as três filas do cliente (acesso, conta e compra; denúncia na comunidade; problema
  técnico) derivadas de `purpose` + `category` no Helpdesk, com filtro e criação por fila. O tipo do
  tutorial (Passo a passo ou Pergunta) no Como fazer e no editor do Admin.
- **Auth (migration 0064):** cada entrada da equipe na tela da criança fica registrada e a família lê
  as cinco últimas; as respostas das boas-vindas ficam guardadas na ordem marcada.
- **Conta e Pacote:** os números da anual no quadro do pacote (core) e `itensDoPacote` (os cinco itens
  da prancha, sem "pais"; o `inclui` fica para o funil); o número de aulas no catálogo do adulto; o
  "Desde" de cada vaga.
- **Funil:** incluir uma criança extra depois de assinar (cotação proporcional e pedido coterminal,
  só quem paga, com login recente), entrando na mensalidade pela fila de extras na base mensal.

## Lote 6: a cobrança da família

Decisão da dona: qualquer adulto atual da família VÊ a assinatura e o histórico da família e pode
PAUSAR ou CANCELAR a renovação. Trocar o cartão, incluir uma criança extra e toda cobrança nova ficam
com quem paga (`manage_billing`).

- **Auth:** `billing_view_scope` na rota interna de autoridade, para qualquer adulto atual (ex-membro,
  suporte e criança recusados), com a sessão do pedido (`authenticatedAt`, para o login recente).
- **Payments:** `GET /payments/my/family-subscriptions`, `POST .../:id/pause`, `DELETE .../:id` e
  `GET /payments/my/family-payments`. A família vem do Auth, nunca do corpo; assinatura de outra
  família ou fora do pedido da família = 404. Pausar e cancelar pela família pedem login dos
  últimos 15 min (`PARENT_REAUTH_REQUIRED`; Auth sem resposta = 503). No histórico, as compras de
  quem vê vêm completas; as do outro adulto, só as da família e na visão mínima (sem descrição, Pix,
  boleto, cartão nem metadata; o detalhe é 404). Quem paga e saiu da família aparece sem cartão e sem
  nome.
- **Aviso aos adultos:** tabela `family_subscription_notices` e um trabalhador (a cada 60 s, lotes de
  20, `SKIP LOCKED`, novas tentativas em 1 min, 5 min, 15 min, 1 h, 6 h e 24 h); modelos
  `family-subscription-paused` e `family-subscription-canceled` no Messaging (seed). Os e-mails vêm do
  Auth pela rota interna.
- **Migration 0043 do Payments:** os índices das tabelas grandes saíram da transação: o `db:migrate`
  roda `scripts/migrate.ts` e depois `scripts/online-indexes.ts` (`CREATE INDEX CONCURRENTLY IF NOT
  EXISTS`, conferindo a definição). Em produção pode levar alguns minutos.
- **Gateway:** as duas leituras da família com 30 pedidos por minuto por pessoa; o consumidor HMAC do
  Payments alcança a autoridade da família e os e-mails dos adultos no Auth.

## Lote 6: as telas de Recados, Conta, Compras, Assinar, Pacote e Ajuda

Pranchas Recados, Conta, Compras, Assinar, Pacote e Ajuda. Não há prancha de celular: a 390 px valem
as regras dos lotes 1 a 5. Detalhes em `packages/familia/CLAUDE.md`, seções "Mesa da família,
lote 6".

- **Endereços:** `/minha-familia/recados` responde 308 para `/recados`; a conversa da criança é
  `/recados/crianca/<id>/<conversa>`; Assinar mora no grupo `(checkout)`, sem a moldura.
- **Provas:** `tests/mesa-recados-browser.mjs`, `tests/mesa-ajuda-browser.mjs` e
  `tests/mesa-conta-browser.mjs` (Conta, Compras, Assinar e Pacote), a 1440 e a 390 px, no laço da
  Mesa do CI; fotos em `.cache/familia-mesa/{recados,ajuda,conta}/`.

Divergências das pranchas:

- **Assinar:** Pix só na anual (a mensal é só cartão, como a oferta manda); a nota da anual segue o
  core ("você aceita de novo"), não "renovar"; o endereço inteiro de quem paga (a Efí pede).
- **Compras:** "De onde vem a vaga" mostra só o "Desde" (a regra dos 30 dias não existe e a frase
  saiu). Filtros do histórico Tudo, Assinatura, Cursos e Bibliotecas (o Payments filtra um tipo por
  vez). Os rótulos de situação do histórico são do Família. A compra do outro adulto aparece sem
  "Ver detalhes" e com o nome do tipo no lugar da descrição.
- **Pacote:** "para você e para Rafael" sem artigo (o nome não diz o gênero); sem o nome do outro
  adulto, "para o outro adulto da casa".
- **Recados:** os recados da escola ficam na página da criança, fora da lista. O botão de voz quebra a
  linha quando a caixa é estreita.
- **Ajuda:** os tutoriais da família no Como fazer são trabalho editorial, fora do lote.

## Lote 6: ordem de deploy

1. Core e contratos (helpdesk-contracts).
2. Auth (`billing_view_scope` com a sessão, boas-vindas, registro da equipe na tela da criança).
3. Members, Helpdesk, Messaging (rodar o seed dos modelos antes de ligar os avisos) e Payments
   (variáveis `GATEWAY_URL`, `PAYMENTS_HMAC_SECRET` e `RECOVERY_ADULT_BILLING_URL`). ⚠️ Auth e Gateway
   antes do Payments: o Payments novo com o Auth antigo responde 503 ao pausar e cancelar pela família.
   O Members antes do Admin (o tipo do tutorial).
4. Funil.
5. Gateway.
6. Família e Kids por último (o member-shell confere estrito).

## Criações na área do responsável (16/12/2026)

Decisão da dona: o que é do adulto nas ferramentas de desenho da criança (baixar, trazer arquivo,
tamanho da folha, exportar) sai da tela da criança e vai para uma aba **Criações** na página da
criança no Família. A regra de 15/12 ("nenhum adulto lê as criações da criança antes de publicar")
passa a valer **só para o Mural**.

- **Quem vê o quê:** a aba existe para quem acompanha (`read_progress`): lista e baixa os desenhos
  do Pinta e as criações do Molda (imagem PNG, modelo 3D ou o arquivo da ferramenta). Trazer um
  arquivo para a criança e o tamanho da folha nova do Pinta ficam com quem decide
  (`manage_consents`, a permissão das chaves dos pais).
- **Leitura:** o Members lê pela mesma fonte viva da galeria da criança
  (`subjectCreationReadSelection`, numa transação só de leitura); o arquivo sai por link curto
  (10 min) do bucket privado.
- **Trazer arquivo:** o adulto nunca grava nas criações da criança. O arquivo fica na pasta do
  perfil (`creations/<perfil>/envios-do-responsavel/`) e um envio pendente espera
  (`guardian_creation_drops`, members 0337, até 10 por perfil; Pinta até 32 MB, Molda até 64 MB).
  Quando a criança abre a ferramenta, o host importa pelo importador da própria ferramenta (como
  dona) e confirma; o arquivo é apagado. O adulto pode cancelar enquanto espera.
- **Tamanho da folha:** `pintaPaperSize` nas chaves dos pais (Pequena 320 × 240, Média 480 × 360,
  a de sempre, e Grande 960 × 540, a outra folha pronta do Pinta).
- ⚠️ **Ordem de deploy:** Members (migration 0337) e a borda antes do Família e do Kids. O campo
  novo das chaves é opcional: o Família lê a média quando o Members antigo não manda.

## Lote 7: entrada, Confirmar e estados

Pranchas Login, BoasVindas, Confirmar, ConviteResponsavel, Bilhete e Estados. Não há prancha de
celular: a 390 px valem as regras dos lotes 1 a 6. Nenhum serviço mudou. Detalhes em
`packages/familia/CLAUDE.md`, seções "Mesa da família, lote 7".

- **Entrada:** Entrar ("Criar a conta" sempre), área fechada, as outras telas de entrada no mesmo
  tom, Boas-vindas em três passos (o terceiro grava "Como você prefere usar" em melhor esforço),
  Convite (entrada pública sem nomes; a prévia completa só depois de entrar, decisão da dona) e
  Bilhete em dois passos com o código em caixas.
- **Confirmar:** um diálogo por cima da tela (`useConfirmarQueEVoce`) nas cerca de 20 telas que
  recebem `PARENT_REAUTH_REQUIRED`; a página `/minha-familia/confirmar` fica como reserva, com o
  mesmo desenho e a ação lida de uma lista fechada (`?acao=`).
- **Estados:** carregar, vazio, falha parcial, recurso fechado, salvo com Desfazer (8 s), sucesso
  calmo, 404 e erro, aplicados no app inteiro; a faixa da equipe (`ImpersonationBanner skin="mesa"`
  do member-shell) com o texto para quem olha (decisão da dona).
- **Provas:** `tests/mesa-entrada-browser.mjs` (com as cenas do Confirmar) e
  `tests/mesa-estados-browser.mjs`, a 1440 e a 390 px, no laço da Mesa do CI; fotos em
  `.cache/familia-mesa/{entrada,estados}/`.

Divergências das pranchas:

- **Faixa da equipe:** o tom de atenção (olhar) e o de erro (editar) no lugar do marinho, para não
  confundir com a barra do topo; sem "até HH:MM", porque a sessão de suporte (`act`) ainda não traz
  o fim.
- **Confirmar:** o escudo ao lado do título; "ao perfil de Theo" sem artigo (o nome não diz o
  gênero); as abas "Com a senha | Com código por e-mail" com `aria-pressed`; a página reserva não diz
  o nome da criança (o nome nunca vai no endereço); o véu é mais claro que o da prancha.
- **Convite:** as crianças em pílulas marinho (a prévia não traz a faixa); a página pública sem
  nomes.
- **Bilhete e Boas-vindas:** copy neutra de gênero; o verde do painel pelos tokens de estado;
  "Disponível." confere só a régua local do apelido (o Auth não tem unicidade).
- **Estados:** "Acesso preparado" sem "Abrir o Kids"; encerrar um aparelho oferece "Autorizar de
  novo" (o serviço não tem desfazer); o `RecursoFechado` só no cadeado de ferramenta (o de curso já
  era o `/pacote`); os vazios do catálogo do Aprender e o carregar da aula seguem com o desenho de
  antes.

- **Aprender, "Cursos para você" (pedido da dona, 17/12):** a capa ocupa o cartão inteiro, com o
  marcador por cima, no lugar da capa com o pé branco da prancha Aprender.
- **Início, capas de curso (pedido da dona, 17/12):** "Para você", "Escolha o seu próximo curso" e
  "Minha lista" ganharam a mesma capa cheia (`CapaCheia`), com o marcador da lista por cima, no
  lugar do cartão branco com "Na sua lista" escrito embaixo das pranchas Inicio*.

## Lote 7: deploy

Só o Família e o member-shell mudaram (o Kids usa o mesmo `ImpersonationBanner` sem o `skin` novo):
sobem juntos, sem ordem entre serviços.
