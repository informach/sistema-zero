# Redesenho por faixa: tudo o que ficou igual para todo mundo

Pedido da Helena em 11/12/2026: as propostas da Faísca, do Explorador e do Construtor redesenharam as
telas principais, mas muitas páginas, blocos e componentes ficaram como eram. Ela pediu para varrer
cada cantinho da plataforma e das ferramentas e adequar tudo à faixa, e para o "Ouvir" usar a voz do
Zappy (ElevenLabs) em vez da voz do navegador.

Branch: `qa/construtor-visual-20261211` (já com o Explorador). A sessão do Inventor empilha em cima e
cobre as mesmas telas para o Inventor.

## Régua

- Cada tela usa a linguagem que a faixa já tem nas telas prontas: as peças `fx-*` (`app/faisca.css`)
  no tamanho da faixa (Faísca sem modificador, `--ex` no Explorador, `--co` no Construtor), os
  topos `FaiscaCabecalho` (Faísca e Explorador, com o Ouvir) e `ConstrutorTopo` (Construtor, sem o
  Ouvir), os cartões `fx-carta`/`fx-carta-plana`, os ladrilhos coloridos por parte da plataforma.
- Faísca: blocos grandes de cor, poucas palavras, o Zappy fala. Explorador: cartões com frase curta,
  números grandes. Construtor: listas e quadros organizados, regras à vista, sem o Ouvir.
- As faixas sem proposta (Inventor em diante, e perfis sem faixa) continuam com as telas comuns.
- Nada de dado novo inventado: cada tela mostra o que o sistema já sabe.

## Varredura (11/12/2026)

R = redesenhada, P = parcial, I = igual. Detalhe completo da varredura no histórico da sessão; o
resumo:

| Tela | Faísca | Explorador | Construtor |
| --- | --- | --- | --- |
| Início | R (falta "Outros cursos" e avisos de baixo) | R (idem) | R (idem) |
| Aprender | P (só topo e trilha principal) | P | P |
| Trilha | R (perde "Nesta trilha você vai") | R (idem) | R (idem) |
| Desafio da faixa seguinte | I | I | I |
| Curso | P (lista de aulas igual) | R | R |
| Aula | P (navegação, Concluir, lista de aulas, quiz, previsão, verificação, vídeo iguais) | P | P |
| Criar | P (acervo igual) | P (acervo igual) | P (lista por ferramenta e oficinas iguais) |
| Galeria do Estúdio, Pinta, Molda e Pensa | I | I | I |
| Meu espaço | P (só o topo; quarto e avatar duplicados) | P (topo e números) | P (topo e números) |
| Certificados, quarto, avatar | I | I | I |
| Comunidade, Mural, Clube | I | I | P (abas, reações, começos) |
| Recados e conversa | I | I | I |
| Ranking | I | P (só a liga) | P (só a liga) |
| Como fazer (subpáginas) | I | I | I |
| Atividades, bibliotecas, oficinas | I | I | I |
| Barra de cima do celular e tablet | I | I | I |
| Bloqueios, erros, carregando, festas, perfil público | I | I | I |
| Botões "Ouvir" fora das telas da faixa | I | I | I |

## Lotes

| Lote | O quê |
| --- | --- |
| R1 | Aprender inteiro nas três faixas: outras trilhas, desafios, para todas as idades, relembrar, outros cursos, explorar atividades, sem trilha principal e erros; "Nesta trilha você vai" de volta na trilha; a página do desafio |
| R2 | Galerias das quatro ferramentas por faixa (Estúdio, Pinta, Molda, Pensa) |
| R3 | "Ouvir": o botão no jeito da faixa em todo lugar e a voz do Zappy (ver abaixo) |
| R4 | Recados e a conversa |
| R5 | Meu espaço inteiro, certificados e os topos do quarto e do avatar |
| R6 | Criar: o acervo por ferramenta e as oficinas |
| R7 | Curso da Faísca (as aulas abaixo do herói), avisos de publicação e período de acesso |
| R8 | Aula: navegação entre partes, Concluir, lista de aulas, quiz, previsão, verificação do projeto e vídeo |
| R9 | Comunidade, Mural e Clube nas três faixas |
| R10 | Ranking nas três faixas |
| R11 | Barra de cima do celular e do tablet |
| R12 | Como fazer (subpáginas), atividades, bibliotecas e oficinas |
| R13 | Bloqueios das ferramentas, erros, carregando, festas, perfil público e jogar |

## Feito (11/12/2026)

| Lote | Commit | O quê |
| --- | --- | --- |
| R1 | fddc878e93 | Aprender abaixo da trilha (`components/kids/faixa/aprender-faixa.tsx`), "Nesta trilha você vai", página do desafio |
| R3a | 856933066e | O Ouvir comum no jeito da faixa em qualquer tela (`FaixaNaRaiz` + `sz-zappy-ouvir`) |
| R4 | fa26a3d4f3 | Recados e a conversa |
| R5 | 2d085c1905 | Meu espaço inteiro e certificados |
| R6 | 097fa151a1 | Acervo do Criar por ferramenta |
| R7 | a84a010df0 | Aulas do curso da Faísca em blocos, avisos do curso |
| R8 | 0942c4f1f5 | Peças comuns da aula (`app/faixa-aula.css`, `data-sz-faixa`) |
| R9 | 5f7c126e92 | Comunidade, Mural e Clube |
| R10 | 3170c96e8a | Ranking e a pele da faixa nas telas comuns (`kids-carta`, `sz-btn-gradient`, `kids-tabs` em `main[data-sz-pagina]`) |
| R11 | 154d797b24 | Barra de cima do celular e do tablet, Recados da Faísca no menu |
| R12/R13 | edd2d82929 | O topo comum (`kids-page-header`) nas subpáginas, atividades, bibliotecas, oficinas, bloqueios e erros |

A pele da faixa depende de `data-sz-faixa-plataforma` no `<html>`, posto pelo menu depois de carregar:
na primeira pintura as peças comuns aparecem no desenho de sempre por um instante.

## A voz do Zappy no "Ouvir"

Hoje o "Ouvir" toca o MP3 do ElevenLabs só quando a frase foi gerada na autoria da aula; fora disso
cai na voz do navegador. Para a plataforma inteira:

- Os textos fixos das telas (títulos, frases e botões que o Ouvir lê) e os títulos que o admin
  escreve (trilhas, cursos, aulas, assuntos do Como fazer) ganham MP3 gerado uma vez e guardado no R2,
  pelo mesmo caminho da voz das aulas (chave = texto falado, voz do André, `AndrePro`).
- A geração fica no servidor, com a chave só no servidor e uma lista do que pode ser gerado (texto da
  plataforma ou título publicado). A criança nunca manda texto livre para o ElevenLabs.
- O nome da criança NÃO vai para o ElevenLabs (dado pessoal de criança num serviço de fora): a voz
  diz "Oi!" e o nome fica escrito na tela.
- Sem o MP3 (gerando ou fora do ar), o botão espera a geração; se falhar, cai na voz do navegador
  como hoje, para não deixar a criança sem a leitura.

## Feito depois (11/12/2026, tarde)

- R2 galerias das quatro ferramentas por faixa (`ui/creator-gallery-band.tsx`, Estúdio, Pinta, Molda,
  Pensa); na Faísca as ações ficam à vista (o menu no cartão foi recusado por ela).
- R3b a voz do Zappy no "Ouvir" da plataforma (`POST /api/voz-zappy/falas`, sem o nome da criança,
  cache no R2 com a key do admin, cota em memória); ver `docs/voz-do-zappy.md`.
- Registros da criança na conta (members 0320 `lesson_learner_notes`): a previsão e o "o que aprendi"
  do Construtor, o "Conte o que você mudou" do Explorador, e o cartão "O que contou nas aulas" no
  Família.
- Pinta/Molda: letras e números no mapa e no chão, "Onde está" do Explorador, giro de 45°, Partes do
  Pinta só quando abertas. Estúdio: a dica fixa do Zappy no Explorador.

## Ainda falta

- Explorador: Mural em grade com "Mostrar uma criação" e o pedido ao adulto (aprovação no Família);
  motor da Cena Viva (bloco aceso, "vez N de M", número das estrelas, Começo, "Uma mudança, um
  teste", versões); a cena da Cena Viva no bloco de previsão.
- Construtor: origem estruturada no post e primeiro comentário no cartão do Mural; valores reais
  ("aconteceu") na verificação. (Publicado e imagem no acervo, versões no projeto e a marca do Zappy
  entraram em 11/12/2026; falta a migration de `creation_exports`.)

## Pendências de antes (lista original)

- Explorador: reflexão da aula na conta (L4), Mural com o pedido aos pais (L6), motor da Cena Viva
  (bloco aceso, "vez N de M", estrelas, Começo, "Uma mudança, um teste"), dica fixa do Zappy no
  Estúdio, cena da previsão e o visual do Explorador no quiz de previsão.
- Construtor: previsão e "o que aprendi" na conta, publicado e imagem no acervo, versões dentro do
  projeto, marca "veio do Zappy" no bloco, origem estruturada no post e primeiro comentário no
  cartão, valores reais na verificação.

## Marco B: atividades só pela trilha, "Para fazer" e o baú na trilha (12/12/2026)

Proposta "Atividades, perfil, apoios e ferramentas nas 7 faixas" (aprovada), seções Atividades,
Aprender e missões e o baú. Branch `qa/faixas-7-atividades-20261212`. Pranchas: XX-2 Para fazer,
XX-3 Trilha com biblioteca, XX-7 Baú aberto, ADM-1 e ADM-2.

### B1: a biblioteca inteira como etapa da trilha

- **Core** (`band-tracks`): `library` em `BAND_TRACK_ITEM_KINDS` (o `id` do item é o da biblioteca);
  `LearnerTrackItemView.library` (as atividades em ordem, cada uma com `done`, e `done`/`total`;
  opcional no contrato para conviver com o members de antes); `bandTrackLibraryProgress` ("12
  atividades · 3 feitas"); `BandTrackItemView.libraryActivities`; a matriz ganhou
  `activitiesWithoutTrack` (`BandTrackLooseActivity`, até 200).
- **Members**: `editorial_track_items.library_id` (FK em cascata, único por trilha, índice e o
  CHECK dos três tipos; hoje na migration `0328_opposite_richard_fisk`, refeita no B5). Autoria: a biblioteca entra só no
  Kids; numa trilha com faixa, precisa de atividade no ar daquela faixa. Leitura de quem aprende:
  a etapa mostra as atividades no ar da biblioteca na ordem dela (criação, id) e, na trilha com
  faixa, só as da faixa da trilha; sem nenhuma, a etapa some. A etapa está feita quando todas estão.
  Os prêmios de trilha (`track-rewards.reader`) contam a etapa como as atividades dela. A cobertura
  da BNCC conta as atividades da biblioteca. "Fora de trilha" = nem solta, nem pela biblioteca.
- **Admin**: "Adicionar etapa" (Curso, Atividade, Biblioteca inteira) no editor; aba nova
  "Atividades fora de trilha" (`/admin/faixas/fora-de-trilha`) com busca, filtros de biblioteca e
  faixa, a aba "Bibliotecas inteiras" e o diálogo "Pôr numa trilha" (trilhas do Kids da faixa;
  "Escolher" abre o editor com a etapa no fim, `?acrescentar=library:<id>`).
- **Kids**: a etapa aparece nas trilhas das 7 faixas (FaiscaTrilha com o selo roxo do andamento,
  ArquitetoTrilha e TrackExplorer pela linha "Biblioteca · …") e abre
  `/trilhas/:id/biblioteca/:libraryId` (atividades em ordem: Feita, Começar, Ainda não). Cada
  atividade abre com `?de=trilha-<id>`; a volta é para a trilha.
- **Decisão para a dona:** a lista da etapa abre numa página própria (com "Fechar e voltar à
  trilha"), não expandida no meio do caminho como na prancha: o caminho é desenhado com posições
  fixas e expandir dentro dele quebraria o desenho nas 7 faixas.

### B2: a atividade só pela trilha

- O Aprender (`trilhas/page.tsx` das faixas sem visual próprio, `aprender-faixa.tsx` da Faísca ao
  Inventor e `arquiteto-aprender.tsx`) perdeu a lista das bibliotecas e o "Explorar atividades";
  no lugar ficou só o atalho "Para fazer" (`/atividades`), até o lote do layout do Aprender trazer
  o destaque. O `explorador-aprender.tsx` não tinha o atalho. Nada mais do layout mudou.
- `/bibliotecas` (o índice) redireciona para `/trilhas`. A biblioteca, a ficha da atividade e a
  tentativa continuam abrindo pelos links da trilha e do "Para fazer".
- Teste: `community-kids/tests/atividades-so-pela-trilha.test.ts`.

### B3: o "Para fazer" com a escola em casa

- **Core** (`institutions/school-activities.ts`): `SchoolLearnerHomeActivityView` (a atividade da
  escola como a criança vê em casa: turma, conteúdo, prazo `dueOn`, `teacherName`,
  `mayContinueAtHome` e `unreadMessages`) e `parseSchoolLearnerHomeActivities` (até 30; fora da
  forma = `null`).
- **Institutions**: `GET /institutions/learner/school-activities` (`activities.routes.ts`,
  `homeLearner` em `auth.ts`): só a sessão do perfil no Kids (`student`) ou o suporte em modo
  leitura; o perfil é o `x-auth-user-id` e a conta, o `x-auth-account-id` do token; o serviço
  confere no Auth que o perfil é da conta (`assertFamilyChild`, só a dona). Lê as abertas de todas
  as matrículas ativas do perfil, também as só de sala, com o prazo mais perto primeiro; ler não
  marca recado. Sem migration.
- **Gateway**: rota `institutions-learner-school-activities` (JWT de conta ativa, sem papel) e a
  exceção exata na `kids-access-policy` (só `GET`; o crachá da escola segue nas rotas do tablet).
- **Member-shell**: `lib/para-fazer.ts` (o que é pendente, as palavras dos estados, o prazo "até
  terça, 16 de março", o destaque de até 3) e `server/para-fazer.ts` (o BFF: as três leituras em
  paralelo; a que falha vira `null`).
- **Kids**: `/atividades` virou a página "Para fazer" (`components/kids/para-fazer/para-fazer.tsx`):
  Da escola (no Realizador, "Da turma"; "Fazer na escola"/"Fazer em sala" travado quando não pode
  em casa; prazo, professora e o ponto do recado), Da família (nunca no Realizador), Continuar; só
  o pendente (Ainda não começou, Em construção, Em pausa, Aguardando validação); vazio leva às
  trilhas. `ParaFazerDestaque` (até 3 cartões e "Ver tudo") fica pronto para o lote do layout do
  Aprender. Os cartões usam a família de carta e botão da faixa (a régua do `estilosDaFaixa`).
- **Decisões para a dona:** a atividade da escola que pode ser feita em casa abre pela ficha da
  biblioteca (atividade) ou pela aula do curso quando a criança tem o curso; sem o curso na conta,
  o cartão diz para abrir pela escola. As sugestões vêm da primeira página (até 20).

### B4: o baú na trilha

- **Core** (`band-tracks`): `BAND_TRACK_CHEST_DEFAULTS` (Faísca 40 XP/25 moedas … Realizador
  100/55; trilha livre 50/30), `BandTrackChestSchema` (até 500 XP e 300 moedas),
  `bandTrackChestPrize`, `chest` na criação/mudança e na visão da trilha (o da equipe; `null` =
  padrão da faixa); `LearnerTrackChestView` (`fechado`/`pronto`/`aberto`, XP e moedas) no item de
  curso (o baú da etapa) e na trilha (o baú do fim); `TrackChestClaimSchema`.
- **Members**: migration gerada `0329_bored_tana_nile` (`editorial_tracks.chest_xp`/`chest_coins`
  com CHECK e o valor `track_chest` nos enums de XP e de moedas). O baú da etapa
  (`POST /members/courses/:slug/chest/claim`) abre de uma vez os baús das unidades terminadas do
  curso, com as mesmas conferências do baú da unidade (a mesma transação, `unitChestEvents` por
  unidade: idempotente pelo ledger) e devolve a soma. O baú do fim
  (`POST /members/band-tracks/:id/chest/claim`) só para a criança: a trilha precisa aparecer para
  ela e estar inteira feita; paga `track_chest` (sourceId = trilha, um por trilha e perfil pelo
  índice único do ledger; moedas no teto do dia). A missão "Abra 1 baú" (`unit_complete`) conta
  também o `track_chest`. A leitura de quem aprende traz o estado dos baús (só no Kids).
- **Gateway**: `members-course-chest-claim` e `members-band-track-chest-claim` (JWT ativo; a
  política do Kids já libera `/members/*` à criança e recusa a escrita do suporte).
- **Member-shell/Kids**: BFF `courseChestClaim`/`trackChestClaim` e as rotas
  `/api/members/courses/[slug]/chest/claim` e `/api/members/band-tracks/[id]/chest/claim`.
  `TrackChest` (fechado, pronto com "Abrir", aberto; o diálogo de baú aberto; no Realizador, sóbrio:
  "Etapa concluída"/"Trilha concluída" com XP e moedas, sem mascote nem festa) nas trilhas das 7
  faixas: no caminho e na lista da Faísca ao Inventor (uma parada depois de cada curso e a grande no
  fim) e numa lista "Baús da trilha" no Arquiteto e no Visionário/Realizador (`TrackChestList`).
  A página do curso ficou sem baú em todas as faixas (`course-trail.tsx` e `course-list.tsx`); os
  baús das unidades ainda não abertos continuam pagáveis pela trilha (o baú da etapa).
- **Admin**: no editor da trilha, "Baú do fim da trilha" com "Usar o padrão da faixa" e o prêmio
  próprio (XP e moedas).
- **Dados de criança:** nenhuma tabela nova; os baús entram no `xp_events`/`coin_events`, que já
  estão na remoção, na junção e no inventário do sujeito.
- **Decisões para a dona:** (1) o baú da etapa existe só depois de CURSO (é a soma dos baús das
  unidades); a etapa biblioteca não tem baú, porque as atividades já pagam ao concluir e não há
  prêmio guardado para abrir; (2) as moedas dos baús da trilha entram no teto do dia, como as da
  trilha completa; (3) os valores padrão por faixa acima são uma proposta e mudam no core.

> **B4 substituído pelo B5.** O "baú da etapa" depois de cada curso e o "baú do fim da trilha" do
> B4 deram lugar ao baú no fim de cada UNIDADE (abaixo). As rotas do B4 saíram e as migrations
> 0328/0329 (que não estavam na staging) foram refeitas numa só.

### B5: unidades na trilha

- **Modelo (o mais seguro, sem backfill):** tabela nova `editorial_track_units` (id estável vindo
  do editor, título, posição, prêmio próprio opcional) e `editorial_track_items.unit_id` (nulo =
  a primeira unidade). A trilha sem unidades continua igual: tem uma "Unidade 1" implícita, com o
  id da própria trilha como chave do baú. Nenhum dado existente muda; nada quebra se a migration
  rodar antes do código (as colunas são novas e opcionais).
- **Migration:** `0328_opposite_richard_fisk` (gerada por `db:generate` depois de apagar as 0328 e
  0329 deste ramo e conferir o journal com a origin/staging, que termina na 0327): `library_id`,
  `editorial_track_units`, `unit_id` e `track_chest` nos enums de XP e de moedas. Sem
  `chest_xp/chest_coins` em `editorial_tracks`.
- **Core:** `BandTrackUnitInputSchema`/`BandTrackUnitsSchema` (até 20, sem repetir),
  `bandTrackUnitIssue` (item só em unidade da trilha), `unit` no item, `units` na criação, no patch
  e nas visões; `LearnerTrackUnitView` (título, `start`/`count` nos itens agrupados, feitos e o
  baú); `bandTrackUnitLine` ("Unidade 2 de 4").
- **Prêmio do baú da unidade:** a soma dos baús de módulo dos cursos da unidade (os ainda fechados;
  aberto, todos) mais o prêmio a mais: o que a equipe pôs ou, na unidade sem curso, o padrão da
  faixa (`BAND_TRACK_CHEST_DEFAULTS`). Abrir (`POST /members/band-tracks/:id/units/:unitId/chest/claim`,
  só a criança, unidade feita) abre os baús de módulo de cada curso pelo mesmo caminho do baú do
  módulo (com a conferência de acesso de cada curso, idempotente) e por último grava o
  `track_chest` da unidade (sourceId = unidade; um por unidade e perfil; pode ser zero e só
  marcar o baú aberto). A missão "Abra 1 baú" conta.
- **Admin:** no editor da trilha, "Nova unidade" (a primeira vez transforma a implícita em "Unidade
  1" e acrescenta a "Unidade 2"), renomear, subir/descer, apagar (os itens vão para a anterior),
  mover item entre unidades, subir/descer item dentro da unidade, etapa nova entra na última
  unidade, e o baú de cada unidade com "Usar o padrão" ou prêmio próprio.
- **Kids (7 faixas):** o caminho e a lista da Faísca ao Inventor mostram o título de cada unidade
  ("Unidade 2 de 4 · 1 de 3") e o baú no fim dela (o da última é o grande, "Baú da trilha"); o
  Arquiteto e o Visionário/Realizador mostram o título da unidade antes dos itens e a lista
  "Unidades e baús". Estados fechado/pronto/aberto, o diálogo de baú aberto, o Realizador sóbrio
  ("Unidade concluída"/"Trilha concluída"). A página do curso continua sem baú.
- **Dados de criança:** nenhuma tabela nova de criança (o baú é `xp_events`/`coin_events`, já na
  remoção, junção e inventário).
- **Decisões para a dona:** (1) o prêmio próprio da equipe troca o padrão da faixa e SOMA aos baús
  dos módulos dos cursos da unidade (os módulos são o prêmio do curso e não teriam outro lugar para
  abrir); (2) se o prêmio próprio tiver 0 XP, as moedas não entram (a carteira só ganha com XP no
  motor de hoje); (3) o curso que a criança não acessa mais não segura o baú da unidade (os
  módulos dele ficam fora); (4) a trilha desafio (itens da faixa seguinte) não tem baú.

### B6: a unidade da trilha igual ao módulo do curso

- **Core:** a unidade ganhou `summary` (até 200 letras, opcional) e `animation` (o mesmo
  `ModuleAnimationSchema` do módulo do curso: o `.edi-animation.json` do ediSVG, com o pôster), na
  entrada do editor, na visão do Admin e na leitura da criança (`LearnerTrackUnitView`).
- **Members:** migration gerada `0329_careful_smasher` (`editorial_track_units.summary` com CHECK
  de 200 e `animation` jsonb). O resumo vazio vira nulo; a animação é a referência já conferida
  pelo contrato (a mesma regra da do módulo). Leitura da criança e do Admin com os dois campos; a
  "Unidade 1" implícita não tem nenhum. ⚠️ Na integração com a staging, as migrations 0328 e 0329
  deste ramo saem e são geradas de novo de uma vez (a staging já tem uma 0328 própria).
- **Envio da animação:** o mesmo da do módulo (`ModuleAnimationUploader` → `/api/media/module-animation`
  no BFF do Admin, R2 público em `admin/module-animation/`). Nenhuma rota nova no gateway.
- **Admin:** em cada unidade, título, resumo e o mesmo uploader dos módulos; gravar espera o envio
  terminar.
- **Kids:** da Faísca ao Inventor, o caminho virou um trecho por unidade, como o módulo da página do
  curso: o cabeçalho (título, "Unidade 2 de 4 · 1 de 3", resumo) e o `TrailUnitBody` com a animação
  ao lado do caminho, no lado alternado; o baú no fim. As figuras fixas (o Zappy e o gatinho) saíram
  do caminho; a unidade sem animação fica só com o texto. A Lista, o Arquiteto e o Visionário/Realizador
  mostram o título, o resumo e a animação pequena (`UnitAnimationThumb`) no cabeçalho da unidade. A
  trilha sem unidades continua com o caminho de sempre, agora sem as figuras fixas.
- **Movimento:** o `EdiAnimation` já mostra só o pôster com "reduzir movimento" do aparelho (e com
  economia de dados). Ficou um `TODO(Marco A, integração)` em `faisca-trilha.tsx` e
  `unit-animation.tsx` para seguir também o "Menos movimento" dos Apoios (`useMenosMovimento`).
- **Decisão para a dona:** a trilha antiga sem unidades também perdeu o Zappy e o gatinho do caminho
  (a regra pedia tirar as figuras fixas do mapa); para ganhar animação, basta criar as unidades.
