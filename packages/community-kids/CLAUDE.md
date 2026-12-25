# CLAUDE.md — @sistemazero/community-kids

> **Orientação de entrada em 19/12/2026.** O aviso montado no aplicativo é `PlatformRenovationNotice`. O componente `ChildGuide` descrito no histórico não está montado. Para alterar a experiência atual, confira também `/ajuda/entrar`, `/como-fazer` e os tutoriais de [Como fazer](../../docs/como-fazer/README.md). O conteúdo editorial precisa de publicação própria.

## A abertura dos jogos das bibliotecas: "Veja como joga" (24/12/2026)

Pedido dela: a demonstração parecia o próprio jogo, e a criança tentava jogar ali.
- A demonstração é uma telinha menor (`faisca/demonstracao-do-jogo.tsx`, `inert`), com o jogo de verdade
  dentro, encolhido por `encaixe.tsx`. "Vamos!" fica grande e amarelo logo abaixo, pulsa quando ela acaba, e o
  Zappy diz "Agora é a sua vez! Toque em Vamos". Um só "Ouvir"; as rodadas são só um sinal pequeno.
- Os passos moram em `faisca/demonstracoes/` (`faisca.ts`, `explorador.ts`): a mão faz UMA jogada, do começo ao
  fim (de 1 a 3 passos, cada um com fala), num exemplo DIFERENTE de todas as rodadas, para não dar a resposta.
  Jogo novo precisa da sua: `tests/faisca-demonstracoes.test.ts` cobra isso nos nove níveis.
- Conferência em navegador: `tests/visual/varrer-aberturas.mjs --so=<nivel>` (a mão acha a peça, o toque muda a
  tela, o "Vamos!" cabe) e `varrer-atividades.mjs` (nada passa do cartão), com o
  `serve-activity-interactive-preview.ts` no ar.

## A festa do fim da aula mostra o jogo (24/12/2026)

Pedido dela: "Mostre para um adulto o que você fez" não dizia como. A frase saiu.
- **"Ver meu jogo"** (`kids/ver-meu-jogo.tsx`) no rodapé fixo da Faísca, do Explorador, do Construtor e do
  Inventor, e entre os botões do Arquiteto: abre em tela cheia o jogo do último bloco Estúdio da aula
  (`jogoDaAula`), com Voltar e Jogar de novo. "Quer mostrar para alguém?" é convite: nunca trava. Aula sem
  jogo não tem botão nem convite. O rodapé é fixo porque no tablet deitado os botões caíam abaixo da dobra.
- **"Mostrar no Mural"** ao lado do aviso de que falta publicar: leva a `<curso>#publicar`, onde moram os
  passos. A autorização da família não mudou.
- Testes: `tests/ver-meu-jogo.test.tsx`, `lesson-sections.test.tsx` ("trocar de parte é na hora").

## A sala da turma no tablet (Multiplayer na escola, 23/12/2026)

- **Início do tablet:** o cartão "Salas da turma" só com o combinado da turma ligado
  (`readSchoolClassRooms`, `{enabled: false}` esconde). **`/escola/salas`** (`(tablet)`): "Salas da
  turma <turma>", cada sala com "Pedir para entrar" ou "Sala cheia", relida a cada 5 s; desligado,
  volta ao Início (`school-class-rooms-view.tsx`).
- **`/escola/sala/[roomId]?g=`** (grupo `(sala-de-jogo)`, tela cheia, com a sessão do crachá e o
  relógio do tablet): `SalaDeJogo escola` (as rotas `/api/escola/salas`, a volta às salas da turma,
  "A escola encerrou esta sala." e "A escola tirou você desta sala." pelo `outcome`, nunca o motivo).
  O relógio do tablet manda o fim da sessão (`sz:usage-tempo`) e a sala avisa 2 minutos antes.
- BFF: `/api/escola/salas/*` e `/api/escola/pedidos/[requestId]` (atalhos de `schoolMultiplayer`),
  com `POST /api/escola/salas` (abrir com o rascunho da aula) e `…/:id/ambiente-python`.
- **"Jogar com a turma" no Estúdio da aula:** a página da aula lê `readSchoolClassRooms` e, com o
  combinado ligado (e fora do perfil da família), `SchoolLessonPlayer` põe `schoolMultiplayer` (o
  adaptador com `base: '/api/escola/salas'`, a turma e `viewerId` = a sessão do crachá, para tirar o
  bloco do id do projeto da aula) no contexto do player.
- `SalaDeJogo` lê o nome do jogo só com o lugar (fase `lobby` ou `playing`): na entrada ainda a
  caminho o serviço recusa o jogo (`SPACE_FORBIDDEN`) e a leitura não voltava.
- Testes: `tests/school-class-rooms.test.tsx` e `tests/school-game-room.test.tsx`; no navegador, o
  ensaio `studio/e2e/multiplayer-editor-online-school.spec.ts` (a página real da aula e do tablet).

## A sala de jogo da criança e o convidado (MP-45 e MP-46, 23/12/2026)

- Tudo atrás de `MULTIPLAYER_FAMILY_CONTROLS=on` (`server/multiplayer-kids.ts`, a mesma chave do
  Família; declarada no staging). A aba "Jogar junto" do Estúdio só com a chave dos pais
  `multiplayerHost` (lida da gamificação); quem decide de verdade é o servidor das salas.
- `/sala` (pública só no caminho exato, `publicExactPaths`): lê o `#`, guarda o código só nesta aba
  (`sessionStorage`) e tira do endereço; o código vai só no corpo. `/sala/<id>?g=` (protegida): a
  sala e a partida (`components/kids/multiplayer/sala-de-jogo.tsx`) com o jogo da SALA. O tempo
  do dia chega pelo evento `sz:usage-tempo` da `UsageGuard` (aviso a 2 min; acabou, só a criança
  sai).
- Convidado: `/convidado` e `/convidado/sala/<id>`, cookie PRÓPRIO `sz_kids_convidado`
  (`server/guest-play-routes.ts`) e rotas `/api/convidado/*` (`server/guest-play.ts`, lista
  fechada; o proxy não pede a prova da sessão do app nelas). Testes:
  `tests/multiplayer-convidado.test.ts`, `tests/multiplayer-convite-da-sala.test.tsx`.
- ⚠️ O `typecheck` deste pacote estoura a memória padrão do Node aqui (4 GB): rode no CI.
- A sala a partir do player (MP-45, 24/12/2026): `/jogar/<id>` mostra "Jogar junto" só à criança
  AUTORA com a chave `multiplayerHost` e só no jogo com o Multiplayer
  (`server/multiplayer-publication.ts`, o mesmo recibo de propriedade que o BFF confere);
  `/jogar/<id>/sala` é a aba "Jogar junto" com a sala nascendo da publicação (origem `publication`,
  MP-27). Testes: `tests/multiplayer-jogo-publicado.test.ts`, `tests/public-player.test.tsx`.

## Ver o Faça você de qualquer aula fora da plataforma (22/12/2026)

`bun e2e-scenes/fixtures/serve.ts` (porta 5198, ou `SCENE_E2E_PORT`; compila o CSS e os bundles
ao subir, uns 30 s) serve `/faca-voce` com o player e o CSS reais do Kids e a conferência do core no
lugar do servidor (sem login, backend nem dados de alunos).
- `?manifesto=<faixa>/<curso>/<n>`: o manifesto publicado da aula. Faixa `faisca`, `explorador`,
  `construtor`, `inventor`, `arquiteto`, `visionario` ou `realizador`; curso `computacao` e
  `educacao-financeira` (`docs/aulas-interativas/<faixa>/<curso>/nativo/aula-<n>.manifesto.json`) ou
  `matematica-olimpica` (o arquivo de `<faixa>/matematica-olimpica/aulas/` que começa por `<nn>-`).
  Sem a faixa (`?manifesto=computacao/1`), a Faísca. Aula que não existe: 404 e a página não abre.
- `&momento=2` abre pelo segundo momento. `?curso=<faixa>&aula=<n>` segue lendo as tabelas
  `AULAS_*` do core (Matemática).
- A página põe `data-sz-faixa` como a aula de verdade (`bandVisual`: só da Faísca ao Inventor), para
  as regras de faixa do CSS valerem igual.
- Exemplos: `http://127.0.0.1:5198/faca-voce?manifesto=inventor/computacao/4&momento=2`,
  `?manifesto=explorador/matematica-olimpica/12`, `?manifesto=realizador/educacao-financeira/3`.
- O que a tela do Faça você mostra em cada faixa: CLAUDE.md do member-shell, "O Faça você das aulas
  da Faísca" (com as outras faixas).

## O Simulado do Realizador no Kids (19/12/2026)

- `components/kids/realizador/simulado.ts`: `ehSimuladoDoRealizador(content)` = faixa `realizador`,
  modo `assessment` e `lerSimulado` não nulo (a família não chega ao conteúdo). Ramos depois dos do
  Visionário: `SimuladoDoRealizadorNaTentativa` (plano, `resumoDoSimulado`, "Depois:" com o resumo
  e, só na intermediária, a questão aberta) e `SimuladoDoRealizadorNaFicha` (com "Não sabe por onde
  começar? Faça a sondagem").
- `components/kids/realizador/provas.ts`: o mapa único `percurso → slug + título da biblioteca`. O
  catálogo da pessoa não traz o slug: `fichaDaProvaDoRealizador` acha a biblioteca pelo título e
  abre a atividade única dela; sem ela, a sondagem leva a `/trilhas`.
- Páginas: `/bibliotecas/tentativa/[attemptId]/resumo` (o resumo da pessoa, com os links),
  `/simulados/realizador` (a sondagem; `/simulados` entrou no `protectedPrefixes`) e a PÚBLICA
  `/resumo/[token]` (fora do `(app)`, como `/validar`: noindex, `no-referrer`, token conferido pelo
  `ASSESSMENT_SHARE_TOKEN_PATTERN`, lookup por POST pelo servidor, o mesmo 404 para token ruim,
  vencido ou desfeito; 5xx vira recado). `robots.ts` libera `/resumo/` para o noindex ser lido.
- BFF: `tentativas/[attemptId]/resumo`, `tentativas/[attemptId]/links` (+ `[linkId]`) e
  `realizador/sondagem`.
- Treinar: `jogosDoRealizadorBasico()` + `construtor/matematica/catalogo-realizador.ts`; `mapa.tsx`
  manda `jogo` no `realizador-basico`, e o `jogos.js` dele chama `resumeGame`.
- Prévia: `/?simulado=realizador/exemplo`, `realizador/exemplo-olimpica` e as provas do gerador.
- Testes: `tests/realizador-simulado.test.ts`, `tests/simulado-realizador-tela.test.tsx` +
  `fixtures/simulado-realizador.fixture.tsx` e `tests/realizador-resumo-publico.test.ts`.

## As marcas dos modelos do Molda e das ideias do Pensa (19/12/2026)

Atalhos `api/criacoes/modelos-do-molda` e `api/criacoes/ideias-do-pensa` (GET, `.../tirados` POST e
`.../[markId]/resolver` POST), sobre `createStudioGameMarksRoutes({..., tool})`. O
`hiddenCreationIds` (`server/hidden-creations.ts`) lê as marcas das quatro ferramentas, então os
modelos tirados também saem do Início, do Criar e do acervo pelo `listOwnCreationIndex`; as ideias
tiradas saem pelo `boardRead` (`lib/home-data-read.ts`, que lê `/members/pensa-idea-marks` junto da
lista dos quadros; falha = nada escondido).

## As marcas dos desenhos do Pinta (19/12/2026)

Atalhos `api/criacoes/desenhos-do-pinta` (GET), `.../tirados` (POST) e `.../[markId]/resolver`
(POST), sobre `createStudioGameMarksRoutes({..., tool: 'pinta'})` do member-shell. O Pinta da
criança recebe o adaptador pelo `pinta-client` (CLAUDE.md do pinta e do member-shell).

## O Arquipélago no rodapé do menu (19/12/2026)

Pedido dela: o link era um `<Link>` sem ícone nem estilo (e fazia navegação interna, quando o jogo
pede a página inteira por causa do COEP). Agora o `app-sidebar.tsx` desenha o item `/arquipelago`
do `NAV_ITEMS` com as mesmas peças dos outros destinos: `FaiscaNavLink` nas faixas com ladrilho,
`NavLink` nas outras (tile do Arquiteto, traço do Visionário e do Realizador), sempre pelo
`ArquipelagoNavLink`. Cor da parte: o azul-petróleo (`molda` na Faísca, `#0e7c86` no Arquiteto).
Teste: `tests/sidebar-arquipelago.test.tsx`.

## Os jogos tirados somem do Início, do Criar e do acervo (19/12/2026)

O "Tirar daqui" da galeria do Estúdio da Faísca grava uma marca (`studio_game_marks`), mas o Início,
as duas grades do Criar, o acervo (`/api/plataforma/acervo/[tool]`) e o Mural ("Mostrar uma
criação") liam o índice da conta direto, e o jogo tirado continuava lá. Agora todos passam pelo
`listOwnCreationIndex` (`server/own-creation-index.ts`), que lê as marcas uma vez por pedido
(`server/hidden-creations.ts`, `hiddenCreationIds`; o Estúdio e, desde o lote 2 do mesmo dia, o
Pinta (`/members/pinta-drawing-marks`); falha = nada escondido), pede a mais o número de tirados (`limitWithHidden`, teto 500) e os tira da página
(`withoutHiddenCreations`, `lib/own-creation-index.ts`). A página não é cortada de volta ao
`limit` (cortar perderia itens antes do cursor). Teste: `tests/own-creation-index-hidden.test.ts`.

## O menu na galeria das ferramentas da Faísca (18/12/2026)

Decisão dela (canvas "Galeria do Estúdio da Faísca"): na Faísca, a galeria do Estúdio, do Pinta, do
Molda e do Pensa fica com o menu da faixa (e o tablet em pé com a barra de baixo), como o Criar; só o
jogo aberto recolhe. Quem diz é o `galleryNav` do `useFocusMode` (member-shell): faixa `faisca` na
raiz (`data-sz-faixa-plataforma`), rota de ferramenta e nenhum jogo aberto (`workspaceActive`).
`bandTabletBar(band, pathname, galleryNav)`, `app-sidebar.tsx`, `mobile-nav.tsx` e o
`MainContainer` (altura e reserva até o `lg` na galeria) leem o mesmo. As primitivas `fx-*` moram
agora em `@sistemazero/ui/faixa-faisca.css` (o `globals.css` importa antes do `faisca.css`). Testes:
o caso Faísca de `tests/focus-mode.test.tsx` e o de `bandTabletBar` em `tests/faisca-home.test.tsx`.

## O Simulado do Visionário no Kids (18/12/2026)

- `components/kids/visionario/simulado.ts`: `ehSimuladoDoVisionario(content)` = faixa
  `visionario`, modo `assessment` e `lerSimulado` não nulo. Ramos logo depois dos do Arquiteto:
  `SimuladoDoVisionarioNaTentativa` e `SimuladoDoVisionarioNaFicha` (`visionario/simulado-tela.tsx`,
  a mesma tela cheia do Arquiteto, com `faixa="visionario"`, o plano pela rota e
  `viewerId`/`gravarFala`).
- `lib/simulado-treino.ts`: `jogosDoVisionarioBasico()` pelo catálogo leve
  `construtor/matematica/catalogo-visionario.ts` (o nível `visionario-basico`), pelo mesmo
  `jogosDoBasicoPorJogo` do Arquiteto. `mapa.tsx` manda `jogo` também no `visionario-basico`, e
  `public/mat-construtor/visionario-basico/jogos.js` chama `resumeGame(jogo - 1)` depois do `menu()`.
- Prévia: `/?simulado=visionario/exemplo` (com a 2ª fase em itens), `visionario/exemplo-objetiva`
  (com o plano do dia) e `visionario/obmep-3-fase-1` etc. quando o `.v2.json` existir.
- Testes: `tests/visionario-simulado.test.ts` (detector, catálogo, Treinar, `jogos.js`) e
  `tests/simulado-visionario-tela.test.tsx` + `fixtures/simulado-visionario.fixture.tsx` (plano do
  dia, consulta, estimativa e motivo no apoio, item c com os rótulos e o Falar, resultado com o
  nível, Investigue e Treinar no mapa, ficha; processo isolado).

## O Simulado do Arquiteto no Kids (18/12/2026)

- `components/kids/arquiteto/simulado.ts`: `ehSimuladoDoArquiteto(content)` = faixa `arquiteto`,
  modo `assessment` e `lerSimulado` não nulo. Ramos logo depois dos do Inventor, nas mesmas
  condições: `SimuladoDoArquitetoNaTentativa` e `SimuladoDoArquitetoNaFicha`
  (`arquiteto/simulado-tela.tsx`, tela cheia como a do Inventor), com `viewerId`/`gravarFala` como
  o Inventor e o plano por `planoDoSimulado({base: '/api/bibliotecas', attemptId})` (a rota
  `tentativas/[attemptId]/plano`). Mesmo com `?rodada=1`, a tentativa nova abre no "Meu plano".
- `lib/simulado-treino.ts`: `jogosDoArquitetoBasico()` pelo catálogo leve
  `construtor/matematica/catalogo-arquiteto.ts` (ids e títulos de `arquiteto-basico.json`, o
  reconhecimento do nível `arquiteto-basico`) devolve `jogo → /bibliotecas/<biblioteca>?jogo=NN`.
  `mapa.tsx` manda `jogo` também no `arquiteto-basico`, e
  `public/mat-construtor/arquiteto-basico/jogos.js` chama `resumeGame(jogo - 1)` depois do `menu()`.
- Prévia: `/?simulado=arquiteto/exemplo` e `arquiteto/exemplo-canguru` (a prova pequena dos testes;
  `arquiteto/obmep-2-fase-1` etc. quando o `.v2.json` existir); o plano fica na memória da página.
- Testes: `tests/arquiteto-simulado.test.ts` (detector, catálogo, Treinar, `jogos.js`) e
  `tests/simulado-arquiteto-tela.test.tsx` + `fixtures/simulado-arquiteto.fixture.tsx` (plano pela
  rota, método e riscada guardados, Falar com e sem a permissão, resultado com a chave, Treinar no
  mapa, ficha; processo isolado).

## O Simulado do Inventor no Kids (18/12/2026)

- `components/kids/inventor/simulado.ts`: `ehSimuladoDoInventor(content)` = faixa `inventor`, modo
  `assessment` e `lerSimulado` não nulo (escolha, número ou a questão em itens da 2ª fase). Ramos
  logo depois dos do Construtor, nas mesmas condições: `SimuladoDoInventorNaTentativa` e
  `SimuladoDoInventorNaFicha` (`inventor/simulado-tela.tsx`, tela cheia como a do Construtor). A
  tentativa recebe `viewerId` (o `x-sz-viewer` da `midiaDaExplicacao`) e `gravarFala`
  (`studioRecordedSpeechAllowed`, lido na `page.tsx` da tentativa com o `getGamificationReadonly`
  do layout, em cache): sem a permissão, o item c fica com Escrever e Desenhar.
- `lib/simulado-treino.ts`: `jogosDoInventorBasico()` acha a biblioteca do Básico do Inventor pelo
  catálogo leve `construtor/matematica/catalogo-inventor.ts` (ids e títulos de `inventor.json`, o
  mesmo reconhecimento do nível `inventor` de `tentativas.ts`, importado sob demanda) e devolve
  `jogo → /bibliotecas/<biblioteca>?jogo=NN`. `mapa.tsx` manda `jogo` também no nível `inventor`, e
  `public/mat-construtor/inventor/jogos.js` chama `resumeGame(jogo - 1)` depois do `menu()`.
- Prévia: `/?simulado=inventor/obmep-1-fase-1` (e `inventor/obmep-1-fase-2`, `inventor/canguru-e`,
  `inventor/adaptado-canguru-b` quando o `.v2.json` existir) e `inventor/exemplo` (a prova pequena
  dos testes); `&fala=1` liga o Falar; o desenho e a fala ficam no navegador.
- Testes: `tests/inventor-simulado.test.ts` (detector, catálogo, Treinar, `jogos.js` do Inventor)
  e `tests/simulado-inventor-tela.test.tsx` + `fixtures/simulado-inventor.fixture.tsx` (tentativa
  com o Falar e sem ele, Treinar no mapa do Básico do Inventor, ficha; processo isolado).

## O Simulado do Explorador e o do Construtor no Kids (17/12/2026)

- `components/kids/explorador/simulado.ts`: `ehSimuladoDoExplorador(content)` = faixa
  `explorador`, modo `assessment` e todos os passos de escolha. Ramos em `attempt-player.tsx`
  (`SimuladoNaTentativa`, nas mesmas condições da Vila) e em `activity-sheet.tsx` (`SimuladoNaFicha`:
  a ficha é a abertura; Começar e Continuar vão com `?rodada=1`, que abre já na questão; prova
  entregue mostra "Ver o resultado"). A tela é a `FaiscaTelaDeJogo` (sem o menu) no azul do canvas.
- `components/kids/construtor/simulado.ts`: `ehSimuladoDoConstrutor(content)` = faixa
  `construtor`, modo `assessment` e todos os passos de escolha ou de número. Ramos logo depois dos
  do Explorador, nas mesmas condições: `SimuladoDoConstrutorNaTentativa` e
  `SimuladoDoConstrutorNaFicha` (`construtor/simulado-tela.tsx`), o mesmo player com
  `faixa="construtor"` numa tela cheia própria (sem o menu, `useTelaCheia` exportado da
  `faisca-jogos`; a casca desenha o chão `#e9eef6` e a barra de borda a borda). As provas v1 de hoje
  (só escolha, sem figura) também casam com o detector e abrem na casca nova.
- `lib/simulado-treino.ts`: `jogosDoExploradorBasico()` lê `/api/bibliotecas` e acha a biblioteca
  cujo acervo é SÓ de paradas do Explorador Básico (pelo título, como o mapa; as que dizem
  "Explorador" no nome primeiro) e devolve `aula → /bibliotecas/atividade/<id>?revisao=…&biblioteca=…`
  (a ficha do jogo). `jogosDoConstrutorBasico()` acha a biblioteca que o mapa do Construtor
  reconhece como o Básico (acervo inteiro, até 10 páginas; `isConstructorBasicLibrary`;
  desiste na primeira página com título de fora, pelo
  `isConstructorBasicTitle`; "Construtor" no nome primeiro; o reconhecimento é importado sob
  demanda) e devolve `aula → /bibliotecas/<biblioteca>?jogo=NN`. Falha ou nada achado: o
  "Treinar" some.
- **`?jogo=NN` nos mapas de Matemática do Construtor em diante, em todos os níveis**: a página da
  biblioteca lê o parâmetro (`jogoPedido`, de `construtor/matematica/tela.ts`: 1–48, o resto é nada)
  e passa por `LibraryActivities` ao `ConstructorMap`, que manda `jogo` na mensagem inicial ao iframe.
  Nos Básicos o `jogos.js` chama `resumeGame(jogo - 1)`; nos outros quem abre é o
  `public/mat-construtor/comum.js`, que o `gameDocument` põe no fim dos 15 mapas. Número que o nível
  não tem deixa a criança no mapa. Em Educação financeira (`FinanceMap` e `VilaMap`) o endereço troca
  o mapa pela missão; `missoesDeFinancas` (`lib/simulado-treino.ts`) acha as do Básico da faixa.
- **A pergunta não sai do balão**: em `tela.html` ela mora no `#normal`; a dica e o retorno moram no
  `#reply` (`role="status"`), e o `comum.js` marca nele `data-resposta` = `dica`, `certa` ou `quase`
  (nunca "errada"). O visual lê esse atributo; não crie outra marca por nível.
- Prévia: `bun tests/visual/serve-activity-interactive-preview.ts` e `/?simulado=mirim-1-fase-1`
  (`&entregue=1`, `&tela=ficha`, `&pular=1`; aceita `mirim-1-fase-2` e `adaptado-canguru-p` quando o
  `.v2.json` existir). Construtor: `/?simulado=construtor/mirim-2-fase-1` (e
  `construtor/mirim-2-fase-2`, `construtor/canguru-p`, `construtor/adaptado-canguru-e`, lidos de
  `docs/aulas-interativas/construtor/matematica-olimpica/simulados/importacao/<prova>.v2.json`
  quando existir) e `construtor/exemplo` (a prova pequena dos testes, com escolha e número).
- Testes: `tests/explorador-simulado.test.ts` (detector e busca), `tests/simulado-explorador-tela.test.tsx`
  (tentativa e ficha, processo isolado), `tests/construtor-simulado.test.ts` (detector, `jogoPedido`,
  a busca do Básico do Construtor, o `jogos.js` abrindo o jogo pedido) e
  `tests/simulado-construtor-tela.test.tsx` + `fixtures/simulado-construtor.fixture.tsx` (tentativa,
  Treinar levando ao mapa no jogo, ficha; processo isolado).

## Os estados da Faísca, parte 2 (16/12/2026)

Canvas "Estados da Faísca, parte 2: o que ficou para depois" (artifact 1sR1FXtdXRfF9J5FXZQVXv).
Só a Faísca muda; as outras faixas seguem com o de sempre.
- **Selo de salvar da aula** (`faisca/faisca-selo.tsx`, `FaiscaSelo`): entra pelo `Selo` do
  `EstadosDaFaixaKids` (o `SeloDeSalvarDaFaixa` do member-shell). "Guardado" e "Guardado aqui" em
  pílula grande; "Guardando" só depois de 1 s; "Não guardou agora" (com o que fica na tela, por
  ferramenta, e "Tentar de novo") e "Esta tela precisa atualizar" (com "Nada se perde.") num cartão
  com o Zappy e o Ouvir. Só os dois problemas são anunciados.
- **Esqueletos** (`faisca/faisca-esqueleto.tsx`): `EsqueletoDaFaixa({pagina?, padrao})` nos
  `loading.tsx` do `(app)`, do perfil, do mural, do curso e da aula (o antigo virou `XPadrao`). A
  página sai do endereço (`paginaDoEndereco`) quando o `loading` serve a várias rotas. Título de
  verdade, formas grandes da página e, aos 8 s, "Está demorando um pouco." com "Tentar de novo" e
  "Chamar um adulto". Sem faixa (servidor, primeira pintura), o de sempre.
- **Baú da trilha** (`TrackChest faisca`): a falha deixa o recado parado ao lado do baú ("O baú não
  abriu / O prêmio continua lá dentro.", Ouvir e "Tentar de novo"), no lugar do toast.
- **Telas indisponíveis:** `KidsAccessUnavailable` ganhou `ferramenta`/`faiscaTitulo` ("O Pensa não
  abriu"); o Pensa, o Estúdio, o Pinta, o Molda e a ajuda (`help-unavailable`, Como fazer) passam.
- **Bibliotecas e Para fazer:** os carregamentos e as falhas pequenas viram `FaiscaCarregandoPedaco`,
  `FaiscaPedacoNaoVeio` e `FaiscaVerMais` (`faisca-estados.tsx`, frases `FAISCA_ATIVIDADES_*`).
- **Recados** (`faisca/faisca-recados.tsx`): na Faísca, o retorno do pedido de ajuda é o cartão
  `FaiscaRetornoDoPedido` (enviado com "Abrir o recado", guardado, cancelado, o relato, "Não foi
  agora" com "Tentar de novo" que repete a MESMA operação), os pedidos guardados ganham o
  `SeloDoPedido` e botões grandes, e a lista que não vem vira `FaiscaPedacoNaoVeio`.
- **Passagem entre editores:** Pensa → Estúdio e "Meus desenhos" (CLAUDE.md do pensa), a faixa
  "Minha ideia" que não vem e a importação do Pinta e do Molda no Estúdio (CLAUDE.md do studio).
- ⚠️ O Ouvir dessas peças lê só frases fixas; nunca o texto do pedido nem nome de criação.
- Testes: `tests/faisca-estados-parte-2.test.tsx` (selo e esqueletos), os casos da Faísca de
  `support-routing.test.tsx` e de `track-chest.test.tsx`.

## Retomar a aula e carregamentos nas sete faixas (24/12/2026)

- Nenhuma espera é um texto solto. Três formas, todas pelo contexto do member-shell
  (`EsperaDaFaixa`, `RetomarAula`): **cena** (tela inteira ou parte), **linha** (dentro de um bloco) e
  **esqueleto** (listas: `esqueletos-de-lista.tsx` do member-shell e os `loading.tsx`).
- `components/kids/faixa/cenas-de-espera.tsx`: os desenhos (o caminho numerado com o Zappy, as
  estrelas da atividade e uma cena por momento: mapa, livro, personagem, quarto, oficina, peças e as
  ferramentas). `components/kids/faixa/esperas.tsx`: `EsperaDaPlataforma`, `NaoAbriuNaPlataforma` e
  `RetomarNaPlataforma`. Faísca e Explorador têm a cena grande; Construtor e Inventor, mais baixa;
  do Arquiteto em diante, o cartão sóbrio do member-shell. Aparece depois de 0,4 s e, aos 8 s, diz que
  está demorando ("Tentar de novo" e, conforme a faixa, "Chamar um adulto" ou "Voltar").
- A aula só abre depois de recuperar o progresso: a cena é a espera do `LessonResume`, que fica
  dentro do `FaixaDaAula band={creatorBand}`.
- A faixa vem de `useFaixaDasEsperas()`: a da aula, a do `usePlatformBand()` (já no servidor) ou a da
  raiz. O movimento é SMIL dentro do próprio SVG e não é desenhado para quem pede menos movimento.
- Espera nova: um `MomentoDaEspera` com a frase em `FRASE_DA_ESPERA` (member-shell), sem reticências;
  o Ouvir lê a frase, então ela é sempre fixa.
- Prova no navegador (faixas, larguras, demora): `node tests/esperas-browser.mjs` (`--fotos` guarda
  as telas em `.cache/fase1-familias/esperas/`).

## Explorador: plataforma no desenho de 24/12/2026

Canvas D4LynS8T4XhUbqWrAtQAgj; a cópia (geradores e uma foto por prancha) fica em
`docs/propostas/explorador-plataforma-2026-12-24/`. Só o Explorador muda; as peças de Construtor e
Inventor que dividiam arquivo com ele (`explorador-home.tsx`, `explorador-curso.tsx`) ficaram só
deles, com `faixa` obrigatória.

- **Peças** em `components/kids/explorador/pagina.tsx` (`ExploradorTopo`, `ExploradorHeroi`,
  `ExploradorSecao`, `ExploradorRecado`, `Ladrilho`, `OuvirRedondo`, `VoltarPara`) e `janela.tsx`
  (`JanelaDoExplorador`, sobre `<dialog>`, e `EscolhasComFigura`). Página nova usa essas peças, com UM
  botão amarelo, e o Ouvir só lê frase da plataforma. Os `Dialog` comuns ganham o desenho pelo CSS
  (`app/explorador-aula.css`, `[data-band="explorador"] .sz-modal`).
- **Início** (`explorador-inicio.tsx`): herói com as partes da aula de agora
  (`server/partes-da-aula.ts`), "Seu dia" em três cartões, criações e uma novidade. Com as missões do
  dia feitas, o herói vira "Você fez tudo de hoje!" e não empurra tarefa.
- **Aprender** (`explorador-aprender.tsx`), **Pedidos** (`explorador-pedidos.tsx`), **curso**
  (`curso-do-explorador.tsx`), **desafios** (`explorador-desafios.tsx`). O caminho da trilha é o de
  sempre: mudaram só a janela da etapa (`janelaDaEtapaNoExplorador`) e o baú fechado, que diz o que
  falta (`faltaNaUnidade`, `frasesDoQueFalta`).
- **Aula**: a barra tem um pedaço por parte; o "Me ajuda" abre `ajuda-da-aula.tsx` (o app desenha o
  pedido pelo `renderHelpForm` do `LessonSections`); "Para seguir" diz só o que falta, com Ouvir; o
  "Conte o que você mudou" junta frases, texto, fala e desenho num cartão.
- **Menu do perfil**, **Apoios** e o aviso de novidades têm o ramo da faixa no próprio arquivo.
- Provas no navegador: `node tests/explorador-inicio-browser.mjs` (`--fotos` guarda em
  `.cache/fase1-familias/explorador-inicio/`). Testes: `explorador-janelas`, `-home`, `-aula`,
  `-desenho` e `aprender-lista`.

### Bibliotecas do Explorador

- Computação: as cores ficam nas variáveis do `:root` dos três
  `public/computacao-explorador/**/style.css`. O `jogos.js` avisa `{ type: 'tela', jogo }` e o
  `mapa.tsx` marca `data-faisca-tela-cheia` no `<html>`, só em `explorador-*`: o jogo ocupa a tela.
- Matemática: a Expedição dos Números mora em `faisca/faisca-mapa*`. O "Começar" abre a próxima
  parada e acompanha a rolagem.
- Por dentro da trilha, `temMapaDoExplorador` (`mapa-da-etapa.ts`) decide se a etapa abre o mapa; com
  uma só atividade, abre a atividade.
- A origem `mapa-<trilha>` no `?de=` faz o jogo voltar ao mapa e o mapa à trilha. Nessas telas use
  `explorador/volta-ao-mapa.ts`, não `lib/activity-return`.
- Do Construtor em diante vale o mesmo (24/12/2026): `temMapaDoConstrutorEmDiante`
  (`construtor/mapa-da-etapa.ts`) reconhece no servidor os mapas de Matemática (pelos ids e títulos de
  `matematica/niveis.ts`, sem importar o cliente das tentativas) e de Educação financeira. Se o acervo
  mudar no meio do caminho, `semMapa` mostra a lista da etapa. Em Matemática o botão "Voltar à trilha"
  fica acima do quadro e some durante o jogo (o iframe avisa `{ type: 'tela', jogo }`).
- **Biblioteca atualizada com partida aberta**: a partida guarda a edição em que nasceu, e o servidor
  recusa abrir outra enquanto ela existir. Matemática e Computação recomeçam na edição nova
  (`api.restart`) na primeira jogada; sem isso a criança ficava presa num erro para sempre.
- O simulado de Computação usa a tela do de Matemática (`explorador-simulado`, no member-shell). Sem
  `ageBand` no publicado, vale a BNCC dos critérios (EF02CO/EF03CO).
- Prova: `node tests/explorador-bibliotecas-browser.mjs [--fotos]`.

## Os estados da Faísca: espera, falha e vazio (16/12/2026)

- Canvas "Estados da Faísca: carregando, falha e vazio" (artifact 1t5kPR3mT9q13eN72TsHiz). Peças em
  `components/kids/faisca/faisca-estados.tsx` (a espera saiu daqui em 24/12, seção acima):
  `FaiscaNaoAbriu`, `FaiscaPedacoNaoVeio` (cartão com botão de verdade; sem `tentarDeNovo`, relê a
  página) e `FaiscaVazio`. Frases por ferramenta em `FERRAMENTA_DO_ESTADO`. CSS no fim de `faisca.css`
  (parado com menos movimento). `ChameUmAdulto` ganhou `branco`.
- **Como o member-shell chega nelas:** `EstadosDaFaixaKids` (`components/kids/faixa/estados-da-faixa-kids.tsx`)
  embrulha o `{children}` do `(app)/layout.tsx` e entrega ao contexto do member-shell
  (`EsperaDaFaixa`/`NaoAbriuDaFaixa`) as peças da faixa. `useFaixaDosEstados()` responde só o
  desenho (faisca a inventor) para quem muda o texto pela faixa.
- Onde entra: a espera dos cinco editores (rota e client, `ferramenta` no `EmbeddedAppLoading*`), a
  falha deles, a espera e a falha dos blocos de criar da aula (com o Zappy), "Abrindo a atividade"
  (`ferramenta="atividade"`), `(app)/error.tsx` e `KidsAccessUnavailable` ("Esta tela não abriu"), o
  Início e o Criar ("Uma parte não veio agora.", "Suas criações não vieram agora."), os Recados e o
  Mural (botão "Tentar de novo" em todas as faixas) e a trilha vazia (`FaiscaVazio` com "Chamar um
  adulto"). O 404 e o `global-error` não sabem a faixa: frase curta, Zappy e um botão grande para todos.
- ⚠️ O Ouvir dos estados só lê frases fixas (vão ao serviço de voz); nunca nome de criação.
- O que ficou para depois entrou na parte 2 (seção abaixo).
- Testes: `tests/faisca-estados.test.tsx` e `tests/embedded-app-loading.test.tsx`.

## O Criar da Faísca (16/12/2026, guiado pelo guia de perfis pedagógicos)

- `/criar` da Faísca tem ramo próprio (`visual === 'faisca'` em `app/(app)/criar/page.tsx`); o
  ramo `jeitoPequeno` ficou só para o Explorador, igual ao que era. Peças em
  `components/kids/faisca/faisca-criar.tsx` (`FaiscaCriar`, `FaiscaEscolhas`, `FaiscaContinuar`,
  `FaiscaMinhasCriacoes`) e `mais-criacoes.tsx` (o "Ver mais criações", com o foco na primeira nova).
- A ordem: título com Ouvir e Apoios, a fala do Zappy (`kidsPageCopy('faisca').create`, que cita as
  quatro escolhas), Continuar (a criação mais recente, de qualquer ferramenta, ideias do Pensa
  inclusas), as escolhas em 2×2 em toda largura (o mesmo desenho do bloco Criar do Início) e Minhas
  criações (`readCreationsGrid`, o `CriacaoLadrilho` do Início, as ferramentas misturadas).
- ⚠️ O título de cada escolha é o botão de começar da galeria que ela abre (`FAISCA_ESCOLHA`:
  Desenhar, Montar, Criar um jogo, Nova ideia). É cópia do `CREATOR_GALLERY_BAND_COPY` do ui
  (arquivo `'use client'`, que não entra em Server Component); `tests/faisca-criar.test.tsx` confere
  as duas, a fala do core e a ordem igual à do Início.
- Estados de cada escolha: `abre`, `adulto` (fora do acesso da conta: o `ChameUmAdulto` com
  `bloco`, cinza e com cadeado) e `fechada` (consulta falhou: cinza, "Agora não abre"). Ferramenta da
  próxima faixa não aparece.
- ⚠️ O Ouvir do topo (`falaDoCriar`) nunca lê o nome das criações: ele vai ao serviço de voz.
- Minhas criações vazia segue o molde das galerias ("Ainda não tem criação aqui. Escolha uma das
  quatro e faça a primeira!"); falha mostra o recado e "Tentar de novo". Renomear e apagar ficam nas
  galerias. Fotos: `tests/faisca-visual-browser.mjs criar` (com `state=start|erro|adulto`).
- "Minhas criações" também é o título no Início da Faísca, do Explorador e do Arquiteto.
## Recado do adulto no pedido aprovado do Mural (Mesa da família, lote 3, 16/12/2026)

`SeusPedidos` (`components/kids/mural-mostrar-faixas.tsx`) mostra o recado do adulto também no
pedido aprovado e no publicado: "Recado de um adulto da sua família: “…”" (só quando há recado). A
recusa segue igual (o recado ou `RECADO_PADRAO_DA_RECUSA`). Teste: `tests/mural-mostrar-faixas.test.tsx`.

- **Duas telas (24/12/2026):** o Explorador mostra pela tela própria (`explorador/mural-mostrar.tsx`), sempre
  com o pedido. Nas outras faixas, quem tem menos de 13 anos ou está sem a data de nascimento
  (`muralExigePedido`) recebe o `MuralMostrarFaixas` no slot `mostrarNoMural`.
- **Voz para recados nas telas do Explorador:** a ajuda, a resposta à equipe, o "olhar de novo" dos avisos e a
  ajuda da aula usam `messageVoiceFor` com `teamMessage`. "Algo me incomodou" não tem o Falar.

## Aprender da Faísca redesenhado (canvas de 15/12/2026)

- Canvas "Aprender da Faísca: problemas e proposta" (artifact RkLbK4q6AJWVDoWNxfpcpB). Na Faísca,
  `AprenderLista` devolve `AprenderFaisca` (`components/kids/faisca/faisca-aprender.tsx`); as
  outras faixas não mudam. Ordem: a trilha do herói (`trilhaDoHeroi`: em andamento → a principal
  → a primeira não feita) → "Pedidos para você" → "Mais trilhas" (não feitas primeiro, as feitas
  no fim com o selo "Terminou!") → o desafio. Um só botão amarelo na página (o do herói).
- Sem XP, "faixa", "Para relembrar" nem barra de progresso: o caminho são bolinhas
  (`bolinhasVisiveis`, janela de 7 acima de 8 itens). A cor de cada área é `corDaAreaFaisca`
  (nunca o verde do Aprender, AA sobre branco).
- Pedidos (`PedidosFaisca` em `para-fazer.tsx`): o cartão inteiro é o link, o prazo vira selo
  (`diaDoPrazo`), o recado vira envelope (`SeloRecados`) e o estado vira selo curto (`ESTADO_CURTO`);
  sem botão dentro de link.
- Cabeçalho no celular: `FaiscaCabecalho compactoNoCelular` (título menor, Ouvir redondo) e o
  `FaiscaApoios` só com o ícone (variantes `[&>button]`: no Tailwind `_` vira espaço).
- Testes: `tests/faisca-aprender.test.tsx` e o caso Faísca de `tests/para-fazer-pagina.test.tsx`.

## Início da Faísca redesenhado (canvas de 15/12/2026, opção A "Novidade")

- Canvas "Início da Faísca: estudo e proposta" (artifact 1Jamwjf1BodnZNW3cEGErw). Ordem:
  cabeçalho (Ouvir de 56 px) → herói → as três portas → **Novidade** (um curso novo por vez, só
  fora da primeira visita) → Minhas criações → a faixa menta da família. A Faísca NÃO mostra mais
  `UltimosLancamentos` nem a banda separada do aviso: `app/(app)/page.tsx` passa `novidade` e
  `avisoFamilia` ao `FaiscaHome` e usa `KidsBand larga` (85rem).
- **Herói** (`Retomar`): no computador, o Zappy com o balão e o Ouvir redondo dentro da coluna de
  texto (46fr/54fr), o título, o botão amarelo grande (`FaiscaBotao amarelo grande`) e as
  estrelas "para ganhar" embaixo; no tablet e no celular, uma pílula do Zappy sobre a arte e o
  botão da largura toda no celular. Curso com as 3 estrelas: o botão diz "Rever".
- **Portas** (`faisca-porta.tsx`): segurar 550 ms diz o nome pela voz do aparelho (e o toque que
  vem depois não navega); o alto-falante ao lado do título só no `xl`.
- **Minhas criações** (era "Suas criações"; o mesmo nome do Criar desde 16/12/2026): miniatura 4:3 com a pílula colorida da ferramenta e o nome numa linha com o
  Ouvir redondo (`textoLivre`: o nome é da criança). Sem criações, um cartão "Faça sua primeira
  criação" leva ao Criar.
- **Novidade**: o cartão inteiro é o link (`after:inset-0`), o Ouvir fica por cima (`z-10`) e o
  "Ver" é desenho (`aria-hidden`).
- **Família**: `FamilyWatchNotice variante="faisca"` é a faixa menta com o coração e o Ouvir; a
  frase mantém "quanto tempo você usa" (ECA).
- Testes: `tests/faisca-home.test.tsx` (ordem, primeira vez sem novidade, prateleira vazia,
  Rever); fotos: `node tests/faisca-visual-browser.mjs inicio-retomar inicio-primeira-vez inicio-rever`.

## Pensa Faísca: "Fazer no Estúdio" (15/12/2026)

- `/pensa` passa `studioIdeas` ao `PensaClient` só quando a criança tem a ferramenta `studio`, o
  Estúdio Completo comprado (`checkCreativeToolsAccessReadonly`, `estudio-completo`) e o
  `studioGate` aberto com a Cena Viva no jeito da Faísca (`tier.cenaViva === 'faisca'`). Qualquer
  leitura que falha esconde o botão (`pensaStudioIdeasAvailable`, no fim da página).
- `/estudio?projeto=ideia-…&ideia=<quadro>` passa `ideaBoardId` ao `StudioFullClient` (a faixa
  "Minha ideia"; CLAUDE.md do member-shell e do studio).
- "Meus desenhos" (15/12/2026): `/pensa` passa `pintaDrawings` só fora do suporte só leitura, na
  faixa Faísca, com a ferramenta `pinta` e o Pinta liberado na conta (`checkPintaAccessReadonly`,
  `access.pinta === true`); qualquer falha esconde a seção (`pensaPintaDrawingsAccess`, no fim da
  página).
- Teste: os blocos "Fazer no Estúdio" e "Meus desenhos" de `tests/fixtures/pensa-page-support.tsx`.

## Início: Últimos lançamentos (14/12/2026)

- No lugar do `<details>` "Outros cursos disponíveis", todas as faixas mostram "Últimos
  lançamentos": os 3 cursos publicados mais recentes da faixa do aluno, com "Ver todos" para
  `/trilhas` (`components/kids/home/ultimos-lancamentos.tsx`, regra pura em
  `lib/ultimos-lancamentos.ts`). Filtro: `allAges` ou a `ageBand` do curso igual à faixa; sem
  acesso fica de fora; ordem pelo `publishedAt` (sem data, no fim); o curso do destaque
  "Continuar" não se repete. Botão "Começar agora", "Continuar" ou "Revisar curso".
- A data é a primeira ida ao ar (`courses.published_at`, migration 0332 do members; os antigos
  receberam o `created_at`). `MyCourseView.publishedAt`/`ageBand`/`allAges` são opcionais: um
  members antigo deixa a lista na ordem de chegada.
- Teste: `tests/ultimos-lancamentos.test.tsx`.

## Visual por faixa: Faísca e Explorador (11/12/2026)

- Quem decide é `src/lib/band-visual.ts` (`bandVisual(band) → 'faisca' | 'explorador' | null`); nas
  ferramentas, `creatorBandLayout` do core. ⚠️ Nenhuma tela compara `band === 'faisca'` sozinha: as
  duas faixas dividem as peças `fx-*` (`app/faisca.css`) e `components/kids/faisca/*`, e o Explorador
  usa os modificadores `--ex` e os componentes de `components/kids/explorador/*`.
- O tablet em pé usa a barra de baixo nas duas (`bandTabletBar`).
- Na aula a faixa vem de `creatorBand` (a das ferramentas); nas páginas, de `presentationBand`.
- O que já entrou e o que falta: `docs/implantacao/explorador-visual/README.md`.
- O Inventor (11–12, 11/12/2026) usa as telas do Construtor um passo mais densas: pergunte
  `jeitoDeProjeto(visual)` (Construtor e Inventor) onde a regra é do jeito de projeto e
  `tamanhoFx(visual)` para o modificador (`--ex`, `--co`, `--in`); `visual === 'inventor'` só onde
  a tela do Inventor muda (a investigação da aula, o diário de testes, a meta do dia). Os
  componentes dele moram em `components/kids/inventor/*`. ⚠️ Teste novo não trata o Inventor como
  "sem faixa". O que entrou e o que falta: `docs/implantacao/inventor-visual/README.md`.

## Aprender e dificuldade por faixa (09/12/2026)

- O menu familiar chama `/trilhas` de **Aprender**. Cursos, bibliotecas e `/atividades` pertencem
  a essa parte; Atividades não é mais um destino concorrente no menu familiar. As rotas existentes
  continuam válidas. O menu próprio do tablet escolar conserva Atividades.
- Aprender apresenta as trilhas mistas já existentes e dá acesso secundário às bibliotecas e à
  continuidade das atividades. Não usar `/cursos` como catálogo avulso: ele redireciona às trilhas.
- `PedagogicalDifficultyBadges` mostra somente classificações editorialmente revisadas, sempre
  com tema e faixa explícitos. Catálogo/ficha usam a faixa de referência do conteúdo; os itens de
  trilha usam a faixa efetiva do contexto. Ausência, proposta ou faixa incompatível não recebem
  fallback. O nível curricular numérico deixou de ser badge da ficha e do catálogo.
- Ser conteúdo de outra faixa não significa ser mais difícil. Os convites existentes continuam,
  sem essa equivalência na copy. A classificação não libera ferramentas nem altera progresso.
- A origem `?de=trilha-<uuid>` atravessa ficha, início, retomada e recomeço da atividade. O botão
  de retorno abre a mesma trilha; sem origem válida conserva o fluxo da biblioteca. A allowlist
  de `lib/activity-return.ts` aceita somente trilha UUID, Início e Desafios, nunca caminhos livres.
- Provas dirigidas: `pedagogical-difficulty-badges.test.tsx`, `nav-back.test.ts`,
  `school-nav.test.tsx`, `course-return.test.ts`, `activity-return.test.ts`, `band-tracks.test.ts`
  e as guardas de navegação existentes.

## Galeria da aula em casa (09/12/2026)

- Em casa, o perfil que a família assumiu da escola vê a galeria de sempre quando a leitura da aula
  traz `creationSource: 'canonical_subject'` (o Members só diz a esse perfil, com a fonte em
  `canonical`): `schoolOriginLessonPlayer(lessonDraftSource, creationSource)` em
  `lib/school-origin-lesson.ts` tira o `lessonGallery` e passa `creationSource: 'canonical'`. Sem o
  campo (`legacy`, `frozen`, a produção por semanas), a galeria da aula do D3, como antes. Os
  rascunhos e o envio do desenho seguem pelo C3b. A aula gravada e a oficina ao vivo passam
  `lesson.creationSource`. O tablet (`school-lesson-player.tsx`) segue no D3 e não lê o campo.
- Testes: `school-origin-lesson-player` (os três casos), `school-lesson-player` (o tablet com o
  campo) e a fase `?fonte=canonical_subject` de `escola-casa-browser.mjs`. Detalhes:
  `docs/implantacao/escola/README.md`, "Galeria da aula em casa".

## Bibliotecas: resolver desafios no player nativo (08/12/2026)

- O `ActivityPlayer` do member-shell abre a modalidade `interactive` com ordenação, caminhos e
  padrões, preservando as atividades de projeto existentes. O piloto tem **9 modelos em 3 faixas**:
  Explorador (7–8), Construtor (9–10) e Inventor (11–12), preparados pelo importador do Admin.
  Nenhuma biblioteca/atividade desse piloto foi publicada remotamente nesta entrega.
- Respostas usam o BFF `/api/bibliotecas/tentativas/:attemptId/interactions`. O cliente envia
  estado, versão e operação; o Members confere a revisão fixada e decide a conclusão. Não importar
  soluções, `/activity-interactions/pilot` ou o avaliador editorial no cliente Kids. Mudança local
  impede concluir com acerto antigo; salvar também exige nova conferência. Pistas marcam apoio,
  leitura em voz alta e auxílio para usar controles não. Preservar pausa, retomada e recuperação
  explícita de conflito sem apagar silenciosamente a resposta local.
- Identidade visual da plataforma: paleta do perfil, Nunito, Baloo 2 pela classe canônica
  `sz-display`, cartões e botões existentes, Zappy oficial, controles nativos por botão/teclado
  e alvos de toque de ao menos 44px. O CSS/interface do Missão Saber não é portado.
- `tests/activity-interactive-player.test.tsx` cobre o player; `tests/visual/` contém o ensaio em
  loopback com player/CSS reais e **API simulada**, sem tráfego para ambientes publicados. As
  provas de transação e persistência usam PostgreSQL real em testes separados do Members.
  O typecheck focal do player/Família/novos testes Kids passou; o CI completo permanece pendente.
  Detalhes: `docs/bibliotecas-de-atividades/atividades-interativas-2026-12-08.md`.

## Virada, lote V6: a porta dos clientes (07/12/2026)

As páginas do Estúdio, do Estúdio Pro, do Pinta e do Molda passam `creationSource` (de
`/members/access`) ao editor; os players da aula (curso e oficina) escolhem o rascunho pela leitura
da aula (`lessonDraftCloudForSource`). Em `legacy`, a nuvem V1 de sempre. Prova de navegador:
`tests/virada-v6-aula-browser.mjs`. Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V6".

## A Cena Viva na faixa: Faísca e Explorador (C7b-a, 07/12/2026)

- **Estúdio livre:** nada novo na página; o tier do member-shell (`studioTierFromTools`) já traz
  `cenaViva` e `initialExtensions: ['cena-viva']` para a Faísca e a Explorador com os blocos da Cena
  Viva (vêm dos cursos da trilha). O "Novo projeto" da lista abre a escolha do palco (o palco 2D ou
  "Na mesa 3D", pela figura, com "Ouvir"); a Faísca abre o projeto da Cena Viva no jeito dela.
  O "Nova criação" do Criar continua levando ao `/estudio`.
- **Aula:** a página (`cursos/[slug]/aulas/[lessonId]/page.tsx`) passa `cenaViva` pela faixa efetiva
  das ferramentas (`learnerToolsForSession(...).band`); o `LessonPlayer` a põe no contexto do
  player. Testes: `tests/recorded-speech.test.ts` (o fixture da página, em processo à parte) e
  `tests/studio-full-editor.test.tsx` (as props que o host entrega ao editor).

## O ranking pelo padrão da idade (proteção do menor, 07/12/2026)

- `rankingShownFor` (`lib/gamification-label.ts`): a escolha dos pais; sem ela, o `rankingDefault`
  que o members manda pronto no `/gamification/me` (pela faixa da IDADE: desligado na Faísca e sem
  idade conhecida). Nunca deduzir da `ageBand` (a faixa da turma). Sem o campo (members antigo),
  desligado. As ferramentas já chegam sem o Zappy quando a idade não o libera (`tools`).
  Teste: `tests/ranking-shown.test.ts`.

## As falas gravadas: a chave dos pais e a recusa pública (proteção do menor, 07/12/2026)

- **O gravador da Cena Viva** aparece só com a chave "Falas gravadas" dos pais (`recordedVoices`,
  aba Limites do Família): `studioRecordedSpeechAllowed(session, gamification)` em
  `lib/recorded-speech.ts` (perfil de aluno, sem sessão de suporte e `parentAllowsRecordedVoices`
  do core; módulo leve de propósito: os testes das páginas trocam o `server/studio-services` por um
  dublê). Vai no `prepareStudioServices` (Estúdio livre, Pro e o Estúdio do Arquipélago, pelo
  `studioConfig`) e na aula (`recordedSpeech` do `LessonPlayer`).
- **Mandar ao mural da escola:** `schoolWallSendText` traduz `SCHOOL_WALL_RECORDED_VOICE` na frase
  do core (é a autora quem manda). Teste: `tests/school-mural.test.tsx`.
- Testes do gravador: `tests/recorded-speech.test.ts` (a regra: suporte, crachá da escola, chave
  ausente, desligada e ligada; e a página da aula repassando a chave, pelo fixture
  `fixtures/lesson-recorded-speech.fixture.ts` em processo à parte) e o fixture do Arquipélago
  (`fixtures/arquipelago-tool-access.ts`, o `studioConfig` com `recordedSpeechAllowed`).


## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- **Continuar do Início:** `lib/course-state.ts` (`pickContinueCourse(courses, tracks)`): o primeiro
  curso não feito da trilha principal da faixa (`mainTrack`) que a criança tem; sem trilha, o
  primeiro curso em andamento, senão o primeiro a começar. `courseState`/`COURSE_STATE_RANK`
  continuam no `lib/course-state.ts`; os "Outros cursos" saíram do Início em 14/12/2026 (seção
  "Início: Últimos lançamentos"). Saiu o `courseJourneyState`/`nextJourneyCourse` do core.
- **Publicação pendente:** `lib/course-badge.ts` virou `coursePublicationPending` (concluído, sem
  publicação e com `showcaseLessonId`), igual para todos os cursos: a seção `#publicar` do detalhe
  e a comemoração da última aula usam a mesma régua. O cartão da home e o herói não têm mais o
  estado "publicar" (a lista não sabe se o curso tem projeto do Mural); saiu
  `components/kids/course-badge-chip.tsx`. O sobretítulo do cartão é sempre "Curso".

## A criança sem a Jornada (07/12/2026, trilhas por faixa, lote FK)

Saíram as rotas do BFF das Maestrias (`app/api/members/journey/masteries/**`); os endereços
`/maestrias` continuam levando às trilhas. As chaves de IA vêm de
`@sistemazero/member-shell/lib/ai-chat-controls` (era `kids-journey-access`). O autor do Clube/Mural
não traz mais `authorLevel`.

## Trilhas por faixa nas telas (07/12/2026, lote U1)

As seções mais abaixo que falam da Jornada do Criador (mapa, postos, Maestrias, linha do tempo,
comemoração de posto) são histórico: essas telas saíram. Hoje:

- **Trilhas:** `app/(app)/trilhas` (as da faixa, as "para relembrar" e as livres), `trilhas/[id]`
  (uma trilha, com os itens em ordem e a marca de desafio) e `trilhas/desafio` (a trilha desafio,
  calculada no members). Regras de tela em `lib/band-tracks.ts` (`mainTrack`, `nextItem`,
  `itemStatus`, `challengeGroups`, `alsoIn`) e as peças em `components/kids/band-tracks/`.
- **Menu:** "Trilhas" no lugar de "Cursos" (`components/kids/nav.ts`), com a faixa no cartão do
  menu. Os endereços antigos (`/cursos/trilha/[level]`, `/maestrias`, `/maestrias/[areaId]`) são
  páginas que só redirecionam (308) para as trilhas.
- **Início:** `components/kids/home/track-home-cards.tsx` (Sua trilha, o desafio, Minha semana) e
  `home/faisca-home.tsx` (o Início da Faísca: três cartões grandes, moedas, missão de hoje e
  conquistas, com o botão Ouvir).
- **Perfil:** Minhas faixas e os selos das trilhas (`components/kids/my-bands.tsx`).
- **Ranking:** ranking do mês e liga da semana dentro da faixa (`app/(app)/ranking`). Com a chave
  dos pais desligada (padrão na Faísca), a página explica e não lista ninguém. A aura do avatar
  mostra a divisão da liga (`avatar-with-aura.tsx`, `lib/league-info.ts`).
- **Criar:** a capa de cada ferramenta e o que chega na próxima faixa (`lib/next-band-tools.ts`).
- **Comemorações:** trilha completa, item feito como desafio e faixa nova
  (`components/kids/track-celebrations.tsx`, regras em `lib/track-celebrations.ts`; o que já foi
  visto fica no `localStorage` por perfil, `seenStorageKey`). Substituem a subida de nível.
- **Remix:** o remix travado diz a faixa em que o código chega (`lib/remix-lock.ts`).
- **Tablet da escola:** a aba Ranking (`app/escola/(tablet)/ranking`) aparece só quando a turma
  liga o ranking (`navItemsForSession(kind, { rankingShown })`).
- Divergências registradas no README da frente (`docs/implantacao/trilhas-faixas/README.md`, U1).

## As ferramentas pela faixa etária (07/12/2026, trilhas por faixa, lote T8b)

- Toda porta de ferramenta lê o `tools` do `/gamification/me` (`learnerTools`, do member-shell):
  Estúdio (`server/studio-gate.ts`: `locked` com `band` ou `no-blocks`), Pro
  (`server/studio-pro-access.ts`: o catálogo da equipe só com papel de equipe), Pinta, Pensa, Molda,
  Molda Cenários, remix, atalho "Criar no Estúdio" (`lib/studio-cta.ts`), Arquipélago e o menu
  (`server/creative-tools.ts`, antes `creator-journey.ts`; estados `available`, `band-locked`,
  `not-included`, `unavailable`, com `opensAt`).
- Ferramenta da conta que a faixa ainda não traz: `KidsBandLockedTool` ("O Pensa chega na faixa
  Construtor"). Produto não comprado: `KidsLockedProduct` com a faixa em que chega
  (`lib/tool-opens-at.ts`: `toolOpensAtBand`, `toolInBand`). Saíram as telas
  `kids-journey-locked-*` e `lib/molda-tool-access.ts`.
- Pinta essencial: a página passa `allowTools={pintaAllowToolsFromTools(tools)}` ao `PintaClient`.
- A Jornada saiu das telas no U1 (seção acima). Os nomes das faixas vêm do catálogo da autoria
  (`/members/age-bands`), com os padrões do core quando ele não responde.

## O aceite conjunto da Escola (06/12/2026, lote C5)

O K3 (`components/escola/school-activity-view.tsx`) diz "A turma só vê se você mandar para o mural
da escola e a professora aprovar." (o canvas, com a aprovação do C4; antes, a contenção dizia que a
turma não via). ⚠️ O fixture da aula de casa (`tests/fixtures/school-origin-lesson-data.mjs`) usa
um desenho do Pinta publicável (`PINTA_INITIAL_ASSET`): com `initialAsset: null` fora da galeria o
parser do member-shell descarta o bloco e a aula fica sem o editor (CI 47626703953). A prova
`escola-casa-browser.mjs` espera o botão do bloco, o GET do rascunho e a confirmação gravados pelo
BFF falso; o caso da página em `school-origin-lesson-player.test.tsx` confere o mesmo GET com as duas
provas da sessão. Detalhes: `docs/implantacao/escola/README.md`, seção C5.

## A galeria da aula no tablet e em casa (06/12/2026, lote D3)

O tablet passa `lessonGallery` ao player: a galeria escolhe entre os trabalhos desta aula pelo BFF do
crachá (o caminho de sempre da aula, que o documento desvia). Com o perfil da família no tablet,
`deliveryUnavailable.gallery` diz que os trabalhos da aula não ficam guardados lá. Em casa,
`schoolOriginLessonPlayer('canonical')` passa `lessonGallery.url = schoolOriginGalleryDeliveryUrl`
(atalho `/api/aulas/[lessonId]/entregas/galeria/[blockId]`, `shell.routes.schoolOriginGalleryDelivery`);
o texto da galeria fica só para `school_origin_preparing`. Provas: `school-lesson-gallery.test.tsx`,
`school-lesson-player`, `school-origin-lesson-player`, `escola-aula-browser.mjs` (a galeria do tablet
abre a lista desta aula) e `escola-casa-browser.mjs` (a entrega da galeria pelo BFF de casa). Desde
09/12, em casa com a fonte em `canonical` a galeria é a de sempre (seção "Galeria da aula em casa").

## Python e Pro no mural da escola (06/12/2026, lote D2)

O K5 usa o player do member-shell (`SchoolWallPlayer`) com o `runtime`: o Python pede o ambiente a
`/api/escola/mural/:postId/ambiente` e o Pro o artefato a `/pro` (atalhos do
`shell.routes.schoolWallRuntime`/`schoolWallPro`), com a sessão do crachá como identidade da
página. `schoolLessonSendsToWall` vale para Clássico, Python e Pro e recusa o bloco com a extensão em
construção (o Multiplayer escondido); a frase de `SCHOOL_WALL_UNRELEASED_EXTENSION` é a do core.
Provas: `school-mural`, `school-wall-lesson`, `school-lesson-player` e os passos novos de
`tests/escola-mural-browser.mjs`. Detalhes: README da Escola, seção D2.

## O mural da escola no tablet (06/12/2026, lote C4)

Revisão final: o K3 diz "Os colegas da escola só veem o jogo depois que você mandar para o mural da
escola e a professora aprovar." só quando a aula tem um jogo que vai ao mural
(`lib/school-wall-lesson.ts`, `schoolLessonSendsToWall`, a régua do botão do bloco do Estúdio: vitrine
ligada, perfil da escola; desde o D2 também Python e Pro). Prova: `school-activity` e
`school-wall-lesson`.

K5 (`components/escola/school-mural-view.tsx`): Todos, Minha turma e Meus, jogar (o projeto do BFF,
pela régua do host) e tirar o envio. Revisão do C4: "Ver mais" com o cursor (a página vazia com
cursor nunca mostra "Ainda não há jogos"), cada pedido com o seu número (a resposta velha de lista
ou de jogar não entra na tela), "Tirar meu envio" também no que mudou e a frase do envio pela
situação devolvida (`schoolWallSubmitResult`). Os atalhos `/api/escola/mural*` reexportam o
`shell.routes.schoolWall*`. O player do tablet passa o `schoolWall` (o bloco do Estúdio com vitrine
manda o jogo à professora); o perfil da família segue com o texto. Frases em `lib/school-wall.ts` e
no core (`SCHOOL_WALL_TEXTS`). Prova: `tests/escola-mural-browser.mjs` com o BFF falso de
`tests/fixtures/school-wall-data.mjs`. Detalhes: `docs/implantacao/escola/README.md`, seção C4.

## A aula em casa do perfil assumido da escola (06/12/2026, lote C3b)

O player da aula (`cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx`) e o da oficina ao vivo
usam `schoolOriginLessonDraftCloudFor` quando a leitura da aula diz `lessonDraftSource: 'canonical'`
(decisão do servidor), e passam `deliveryUnavailable` (`lib/school-origin-lesson.ts`): o envio do
desenho do Pinta e a galeria ainda leem a nuvem de sempre. Atalhos novos:
`/api/aulas/[lessonId]/rascunhos/[tool]/[blockId]` (+ `/baixar`, `/reservar`, `/confirmar`). Prova de
navegador: `tests/escola-casa-browser.mjs` (fixture `school-origin-lesson-browser.tsx`), no passo do
Kids com escola.
**Revisão do C3b.** `schoolOriginLessonPlayer(lessonDraftSource)` (`lib/school-origin-lesson.ts`):
`canonical` envia o desenho do Pinta pelo BFF de casa (`/api/aulas/[lessonId]/entregas/pinta/[blockId]`,
`pintaDeliveryUrl`) e só a galeria fica com o texto; `school_origin_preparing` (perfil ainda sem
admissão) não monta nuvem e mostra o recado do preparo no lugar do editor. Testes:
`school-origin-lesson-player.test.tsx` e o passo do envio em `escola-casa-browser.mjs`.

## Python, Pinta e o que segue fechado no tablet (05/12/2026, lote C2b)

`school-lesson-player.tsx`: o envio do desenho do Pinta abriu (sem `deliveryUnavailable.pinta`); a
galeria seguia com o texto (abriu no D3); `publicationUnavailable` e `enableStudioShare={false}` tiram o mural do
Estúdio. Atalhos novos: `/api/escola/python-language`, `/[id]` e `/[id]/start`
(`shell.routes.schoolPythonLanguage*`). A prova de navegador `escola-aula-browser.mjs` tem o passo da
aula com Python (o ambiente pronto pelo BFF do crachá); o fixture responde na página a aula, o
vínculo e a decisão do ambiente, que dependem dos bytes do catálogo.

## A aula do tablet no player comum (05/12/2026, lote C2)

`/escola/aula/[lessonId]` abre só pela atividade recebida (`?atividade=`) e monta
`components/escola/school-lesson-player.tsx` (as peças do player de casa) com os rascunhos do C1
(`schoolLessonDraftCloudFor`, sem o id do perfil no navegador). O layout do tablet declara
`sz-session` e `sz-lesson-api`: o player fala com `/api/escola/membros/*` (atalho de
`shell.routes.schoolLearning`). `server/school-tablet.ts` `readSchoolPlayer` lê o curso pelo id da
atividade e a aula pelo slug. O "Sair" chama `flushSchoolWork` (o rascunho do editor registrado por
`registerSchoolFlush`). Saíram `school-lesson-view.tsx`, `lib/school-lesson.ts` e os atalhos da aula
do E6. Testes: `school-lesson-player.test.tsx`; navegador: `escola-aula-browser.mjs`.
Revisão do C2: `readSchoolPlayer` tem o estado `locked` (423, a trava de sequência: a professora não
mandou esta aula), com o texto `SCHOOL_LESSON_LOCKED_TEXT` na aula e na atividade. A atividade usa só
`lesson.tabletCompletion` do Members. `registerSchoolFlush(key, label, flush, pending)`: o "Sair"
lista só o editor com rascunho pendente, com um prazo só. Teste das páginas com os módulos do
servidor trocados: `school-tablet-pages.test.ts` (processo próprio). ⚠️ `kids-component-browser.mjs`
empacota com `--outdir` (o Estúdio importa CSS; `--outfile` recusava).

## A fonte Escola na Conta dos pais (Sistema Zero Escola, lote F, 05/12/2026)

> **Lote D1 (06/12/2026):** a fonte Escola por perfil e as frases da escola em "Se algo mudar" foram
> para Conta › Compras do Família (`familia/src/components/familia/school/children-school-access.tsx`,
> `familia/src/lib/children-school-access-reader.ts` e `familia/src/lib/child-school-seat.ts`). Como a área
> dos pais saiu do Kids (proposta Família #32) e `/pais/conta` só leva ao Família, o código morto do
> Kids saiu: `server/child-school-seats.ts`, `lib/child-school-seat.ts` e `child-school-seat.test.ts`.
> Nada do Kids lê mais a vaga da escola pelas chaves dos pais. Detalhes: seção D1 de
> `docs/implantacao/escola/README.md`.

## O tablet da escola e Atividades (Sistema Zero Escola, lote K, 05/12/2026)

Detalhes, provas e limites em `docs/implantacao/escola/README.md`, seção K.
- **`/escola/*` é o tablet da escola** (K1 a K7), fora do `(app)` e fora dos `protectedPrefixes`
  do `proxy.ts`: as páginas conferem a sessão do crachá nos cookies próprios do tablet
  (`server/school-tablet.ts`, sobre `shell.schoolTablet`) e voltam ao `/escola/entrar` sem ela.
  O `/login/aluno` (entrega do aparelho da família) não mudou.
- O menu do tablet sai de `navItemsForSession('school')` em `components/kids/nav.ts` (Início,
  Atividades, Mural da escola; Recados e Sair). As telas moram em `components/escola/`; as rotas
  `/api/escola/*` são atalhos de `shell.routes.school*`. As telas do tablet chamam o BFF com
  `useSchoolApi` (prova `x-sz-session` da sessão do crachá). C2: o player comum usa o `sessionFetch`,
  que no tablet leva a prova do crachá (meta `sz-session` do layout do tablet).
- O "Sair" confere `lib/school-tablet-work.ts` (só memória, nada em storage; o texto de cada
  recado também mora lá, um por conversa) e o relógio `school-tablet-watch.tsx` renova com
  atividade e sai sozinho com 10 minutos parado. ⚠️ O vídeo da aula é iframe: tela nova com
  atividade que a janela não vê chama `useSchoolActivity().markActivity()`. O `/escola/sair` fica
  fora da moldura e tem o relógio só de saída (`<SchoolTabletWatch renew={false} />`).
- ⚠️ Ir ao "Sair" é navegação SEM carregar (a lista e os rascunhos vivem na memória da página).
  O que pode cair no `/escola/entrar` com a sessão acabada carrega a página inteira.
- A câmera abre só em `/escola/entrar` (`Permissions-Policy` própria no `next.config.ts`; teste
  `tests/escola-entrar-headers.test.ts`). A política vale por documento: quem chega ao crachá sem
  carregar herda a da página anterior, e o `BadgeCamera` carrega a página uma vez (`?camera=1`
  impede a segunda).
- Em casa, item novo **Atividades** (`/atividades`, `desktopOnly`): Para fazer, Minhas bibliotecas e
  Continuar. O "Da escola" e o "De casa" em casa esperam a frente Família.
- Provas de navegador: `tests/escola-<tela>-browser.mjs` (fixture único
  `tests/fixtures/school-tablet-browser.tsx`).
## Área dos pais saiu do Kids (proposta Família #32, fase 1, 05/12/2026)

O responsável usa só o Sistema Zero Família. ⚠️ Vence as seções mais abaixo que dizem que algo
"fica no Kids" (1.6, 1.7, Conta/Planos, cursos para pais, convite, portão dos pais).
- **Saiu:** `app/pais/{layout.tsx,parent-routes.ts,_components,ajuda,certificados,conta,cursos,responsaveis}`,
  `api/parents/**`, `api/payments/my/**`, `api/helpdesk/portal/**`, `api/commerce/**`,
  `api/auth/{guardian-signup,login,otp,forgot-password,reset-password,password/reset-otp,me}`
  (inclusive `me/password`), `api/me/avatar`, `api/profiles` e `api/profiles/[id]` (fica
  `api/profiles/[id]/select`, do suporte), os formulários de login/esqueci/redefinir/convite,
  `parent-session-frame`, `parent-password-change`, `lib/{parent-view-session,planos,guardian-invitation-link,format}`,
  `server/{family-plans,parent-course-offers,family-scholarships,guardian-management,parent-gate,profiles}`,
  o modo `area='pais'` do player da aula, a versão `parent` do `SessionBoundary`, os auxiliares
  parentais de `lib/guide.ts` e de `lib/entry-destination.ts`, e o atalho para `/pais` do suporte.
  O logout é o do member-shell sem o invólucro do portão.
- **Redireciona para o Família** (sempre pela origem de `server/familia-url.ts`, nunca host fixo):
  `/pais` e `/pais/*` (tabela `lib/familia-handoff.ts`, agora sem layout nem sessão);
  `/responsavel` → `/minha-familia/criancas`; `/responsavel/ajuda` → `/ajuda`;
  `/login/responsavel` → `/login` (o `next` só segue se for um `/pais/...` da tabela,
  `familiaLoginNext`); `/esqueci-senha`, `/redefinir-senha` e `/convite/responsavel` → mesmo
  caminho com a consulta INTEIRA (`FamiliaAccountRedirect`/`familiaUrlWithQuery`; o `#token=` do
  convite fica com o navegador). Sem `COMMUNITY_URL`, as páginas explicam onde fica.
  `proxy.ts` tirou `/pais` e `/responsavel` dos `protectedPrefixes`.
- **Links:** o cartão "Eu sou responsável" do `/login`, a "Área dos pais" do menu do avatar
  (`parentAreaHref`, encerra a sessão da criança antes) e a Ajuda para entrar usam
  `familiaHref(...)`. A sessão parental antiga que cai na área da criança (`(app)/layout.tsx`) e
  `/perfis?manage=1` vão a `/minha-familia` do Família.
- **Fica:** a entrada da criança (`/login/aluno`, `api/study/**`) e o `StudentAreaButton` (mesmo
  sem uso). Na camada 3 da fase 2 (06/12/2026) saíram o tipo de sessão `parent` (member-shell, auth,
  gateway), os cheques `kind === 'parent'` (layout, `/perfis`, hub e Arquipélago), o guia dos pais
  da telemetria (`PARENT_ACCESS_GUIDE_VERSION`, audiência `parent`) e o `api/study/forget`, que no
  Kids sempre recusava (esquecer o aparelho é do Família).
- Testes: `tests/familia-redirects.test.tsx` e o `e2e/login.spec.ts` (com `COMMUNITY_URL` no
  `playwright.config.ts`).

## Trilhas editoriais em Cursos (proposta Família, Etapa 3, 05/12/2026)

⚠️ **Histórico (07/12/2026, trilhas por faixa, lote FE):** a vitrine `GET /members/tracks`, o `listPublishedTracksReadonly` e o `publishedTrackListSchema` saíram; as trilhas vêm de `bandTracksReadonly` (as trilhas por faixa). O texto abaixo descreve o que existia.

- **Prateleira "Trilhas"** (`components/kids/editorial-tracks.tsx`, server): depois da entrada das
  Atividades, nas duas versões da página de Cursos. Lê `listPublishedTracksReadonly()` (público
  `kids`) e casa cada curso da trilha com o catálogo da criança pelo `courseId`
  (`lib/editorial-tracks.ts`, `kidsTrackShelves`, a mesma régua do Aprender do Família): curso que
  o catálogo não mostra fica de fora, trilha vazia some, destacadas primeiro. Falha na leitura só
  esconde a prateleira.
- **Página da trilha** `/cursos/trilhas/<id>` (não confundir com `/cursos/trilha/<nível>`, o mapa da
  Jornada): objetivo e aventuras na ordem da autoria com o `CatalogCourseCard`; trilha inexistente
  ou vazia = 404.
- Teste: `tests/editorial-tracks.test.ts`.

## Jogar a atividade: etapas, Zappy e Contar (Jogo de Treino, 05/12/2026)

O player (member-shell) mostra o formato e o nível no alto, as quatro etapas (Construir, Conferir,
Jogar, Fechar; o "Ver o exemplo" é passo do Construir), a faixa do Zappy com o que falta na etapa
("Ouvir") e, no Contar com frases de autoria, os cartões. ⚠️ Botão de etapa com um passo só se chama
"N. Etapa: título do passo"; com mais de um, os passos aparecem embaixo ("1 · Ver o exemplo").
Teste: `tests/activity-player-stages.test.tsx`.

## Atividades: o nível da ficha (Etapa 3, 05/12/2026)

"Na tela da criança o nível aparece com número e cor" (estudo, seção 6): `ActivityLevelBadge`
(`components/kids/activity-level-badge.tsx`, `ACTIVITY_LEVEL_COLORS` só com tokens do tema e texto
branco) no cartão da atividade da biblioteca e na ficha (`activity-sheet.tsx`). Só o número escrito
("Nível 2", "Níveis 0 a 1"), nunca a referência BNCC, a idade ou as áreas (a projeção da criança
nem as tem). Revisão sem ficha (`levels: null`) não mostra nada. Teste:
`tests/activity-level-badge.test.tsx`.


## Jogar a atividade: o Jogo de Treino conta a partida (05/12/2026)

O passo Jogar da tentativa (`bibliotecas/tentativa/[attemptId]`) usa o `ActivityStudioPlayStage`
do member-shell: quando o jogo avisa a primeira rodada jogada, a partida fica registrada sem a
criança apertar "Joguei esta versão" (regra no CLAUDE.md do member-shell). Testes:
`tests/activity-play-stage-rounds.test.tsx` e o caso "o jogo conta a partida" de
`tests/activity-player.test.tsx`.

## Atividades: Minhas bibliotecas, Para fazer e Continuar (proposta Família, Etapa 3, 05/12/2026)

A proposta diz "No Kids → Atividades: Minhas bibliotecas, Para fazer, Continuar". A página
`/bibliotecas` (dentro de Cursos, `navMatch`) chama-se **Atividades** e tem, nesta ordem, "Minhas
bibliotecas" (o catálogo da licença do perfil), "Para fazer", "Continuar" (tentativas abertas) e as
duplas. O cartão de entrada em `/cursos` e o "Continuar atividade" do Início seguem. ⚠️ Não virou
item do menu: o celular ficaria com sete abas (o `live-navigation.test.ts` trava seis).
- **Para fazer** (`bibliotecas/to-do-list.tsx`, `ToDoList`): lê `GET /api/bibliotecas/para-fazer`
  (atalho de `activityPlayer.suggestions` do member-shell → `/members/activity-suggestions/mine`),
  conferido pelo `LearnerActivitySuggestionListSchema`. Mostra o título, "Sugestão da sua família"
  e o andamento (`suggestionStatus`: "Ainda não começou", "Em construção", "Em pausa", "Você já
  fez"); sem nome do adulto, data, prazo, nota ou ranking. O link (`suggestionHref`) abre a
  tentativa aberta ou a ficha da revisão VIGENTE. Leitura própria: se falhar, só a seção avisa.
- Testes: `tests/activity-to-do.test.tsx`. O dublê de rede de
  `tests/activity-catalogue-pagination.test.tsx` responde o Para fazer à parte (fora das contagens).

## Alcance estático dos módulos críticos (04/12/2026)

`bun run test:reachability` usa `scripts/ci/report-test-reachability.ts` da raiz com o escopo
Kids. O CI também confere o Família: os quatro críticos parentais transferidos continuam no
registro do destino, junto de seus testes. Ao mover arquivos, atualizar esse registro sem perder
o requisito. O relatório mede imports estáticos, não cobertura de linhas ou integração real.

## A área dos pais foi para o Sistema Zero Família (proposta Família 1.6, 04/12/2026)

A gestão dos filhos (Resumo, crianças, cadastro, página de cada filho, responsáveis, duplas,
acompanhamento, oficinas e as conversas das crianças com a equipe) saiu daqui por `git mv` e mora
em `familia/src/app/(app)/minha-familia/**` (seção do CLAUDE.md de lá), com `api/parents/**` →
`api/familia/**`. O que subiu para os dois apps foi para o member-shell (seção de lá).
- **Os endereços antigos redirecionam:** `app/pais/page.tsx` e `app/pais/[...movido]/page.tsx`
  montam `FamiliaHandoff` (`components/kids/familia-handoff.tsx`). A tabela é
  `lib/familia-handoff.ts` (`familiaPathFor`: `/pais` → `/minha-familia`, `familia` →
  `criancas`, `crianca/<uuid>` → a página do filho, `recados`, `ajuda/atendimento` → a Ajuda do
  Família…; `familiaUrlFor` leva só `aba`, `aluno`, `child` e `canal`). A origem é
  `familiaBaseUrl()` (`COMMUNITY_URL`, opcional): com ela, redireciona; sem ela, a página explica
  "A área dos pais agora fica no Sistema Zero Família". Caminho fora da tabela = 404. ⚠️ Rota
  estática vence o catch-all: o que continua aqui tem página própria, o resto cai no handoff.
- **Fica no Kids** (até as etapas seguintes): cursos para pais (`/pais/cursos`, Etapa 3),
  certificados, Conta e Planos (`/pais/conta/**`, Etapa 2), a Ajuda dos pais com as dúvidas dos
  cursos (`/pais/ajuda`, que agora aponta "Ver as conversas no Sistema Zero Família" para
  `/pais/recados`) e o aceite do convite de responsável (`/pais/responsaveis/convite` e
  `/convite/responsavel`, com o `guardian-ui.tsx` fino sobre o do member-shell; sai junto com a
  sessão parental daqui, ver a seção 1.7). As
  rotas de entrada da criança (`api/study/{device,enter,redeem,prepare,profile,session,leave}`)
  também ficam.
- **Casca enxuta:** `pais/_components/parent-shell.tsx` tem só Minha família (um `<a>` para
  `/pais`, navegação completa até o handoff), Cursos para pais, Conta e Ajuda; no celular, as
  mesmas quatro abas e "Mais". `pais/parent-routes.ts` perdeu as abas do filho e os links da
  família (`childHref`, `NEW_CHILD_HREF`, `studentEntryFor`...). O `StudentAreaButton`
  (`components/kids/student-area-button.tsx`, que sai do estudo antes de `/perfis`) continua.
- ⚠️ **Pendência:** `COMMUNITY_URL` precisa ser criada no serviço `community-kids` do Railway antes
  de entrar em `.railway/variables.ts`.

## A criança chega pela entrega do aparelho (proposta Família 1.7, 04/12/2026)

No Família, "Abrir o Kids de <nome>" revoga a sessão adulta e traz o navegador a
`/login/aluno?perfil=<uuid>&next=<aula>` (CLAUDE.md do Família, seção 1.7). O perfil NÃO é
credencial: a página só o valida (`z.string().uuid()`) e passa `preferredProfileId` ao
`StudentEntry`. Com acesso neste aparelho, o cartão dele vem primeiro e com o foco; sem acesso, o
código abre já com o nome dele; perfil que o aparelho não conhece abre o código com "Este aparelho
ainda não está liberado para você…". Testes em `tests/study-entry.test.tsx`.
- Na conferência de integração, `studyPrepare` do member-shell passou a encerrar a sessão
  parental antiga **deste Kids** antes de liberar a entrada; ela é distinta da sessão regular
  encerrada no Família. Sem confirmação do Auth, os perfis ficam desabilitados. Após resposta
  confirmada, `StudentEntry` chama `notifySessionChange` para avisar as outras abas do Kids.
  Sessão infantil e autorização do aparelho são preservadas. Isso não remove o fluxo parental
  que continua necessário às páginas restantes abaixo.
- **Camada 3 do corte (06/12/2026):** a sessão `kids.parent` saiu (Core, Gateway, Auth, member-shell).
  O layout, `/perfis`, o hub e as ferramentas do Arquipélago não testam mais o responsável; o
  `StudentEntry` não lê `sessionEnded`. Ficam o `/login/responsavel` e as páginas `/pais/*`, que só
  encaminham ao Família.

## Marca do Sistema Zero Kids (03/12/2026)

A logo e os favicons são os arquivos oficiais da marca por área. `KidsLogo`
(`components/kids/kids-logo.tsx`, mesma API `fundo`/`size`) agora só embrulha o
`SystemLogo system="kids"` do `@sistemazero/ui`, que serve `public/marca/*.svg` por `<img>`. As cores
são fixas: a logo não fica mais rosa no tema Pink. Os SVGs antigos `public/logo_kids_*.svg` foram
apagados. `public/marca/`, os favicons PNG e `src/app/favicon.ico` são gerados por
`bun scripts/marca/gerar-icones.ts` a partir de `packages/ui/assets/marca/`; não edite as cópias.
O proxy deixa `/marca/*` e os favicons passarem sem sessão (não estão em nenhum prefixo protegido).

## Sem telas de instituição (proposta Família, 03/12/2026)

Decisão da dona (fonte: `docs/propostas/sistema-zero-familia-2026-12-03/index.html`): não existe mais
o produto de instituições. A futura "Escola" será um sistema próprio, feito depois.
- **Saiu daqui:** a inscrição pelo código (`/codigo/[codigo]`, `/pais/codigo/[codigo]`,
  `/pais/inscricao/[id]`, `api/codigo/**`, `api/parents/codigo`, `lib/codigo-inscricao.ts`,
  `codigo-retry-field.tsx`, `enrollment-checkout.tsx`, o aceite da cortesia e a autorização do
  mural da clínica), o "Tenho um código" da Conta e da tela Planos (`code-dialog.tsx`), "Quem
  acompanha" e a inscrição em "Precisa da sua atenção" no Início dos pais, o plano combinado na
  aba Progresso (`child-plan-block.tsx`) e no Início da criança (`child-plan-card.tsx`), as
  inscrições em "De onde vem o acesso de cada filho" e no cartão do plano pelo código, e o mural de
  cada instituição (`/murais/[instituicao]`, `kids-institution-wall.tsx`, `institution-seal.tsx`, os
  filhos por mural no menu, os filtros por ano e "Os meus", o cartão com o ano e o "Novo",
  `'/murais'` no `proxy.ts`). O shim `server/institution-enrollments.ts` saiu: o que a Conta e os
  Planos leem (`readCodePlanOffers`, `readCommunityOffer`) vem de `server/family-plans.ts`.
- **Ficou** o que não é de instituição: a régua do Mural dos Criadores fora do degrau da conta
  (`creators === 'not-in-plan'`, que também vale para o plano pelo código): `navWallsOf`
  (`{hideCreators}`), `creatorsNotInPlan`, `courseMuralHref` e `showChallengeCard` em
  `lib/kids-walls-screens.ts`; `GET /api/hub/my-walls` e o Compartilhar com murais (hoje só o Mural
  dos Criadores); a Conta, os Planos e o plano pelo código (o comércio é revisto numa etapa
  posterior; o cartão do código ainda diz "Para famílias de escolas e instituições parceiras, com
  o código delas.", sem botão); a cortesia nos Planos; o cartão de consentimento dos pais e a
  Ajuda roteada.
- **Fica parado, sem tela:** o serviço `packages/institutions`, os contratos de
  `@sistemazero/core/institutions`, as rotas de instituição da borda (a política Kids da borda
  recusa todo `/institutions/*`), os vínculos do Auth (a claim `inst`) e os murais de instituição do
  Hub (todo espaço de instituição responde "indisponível").

## Bibliotecas de atividades e dupla (P1-11, 03/12/2026)

- `/bibliotecas/**` dentro de Cursos (`navMatch` e `protectedPrefixes`), "Continuar atividade"
  no Início e entrada em `/cursos`; `/pais/duplas` para o responsável.
- BFF `@sistemazero/member-shell/routes/activity-player` (fábrica testável, subiu do Kids em
  04/12/2026) e `server/activity-player.ts`
  (bucket privado `R2_PRIVATE_BUCKET`): projeto e materiais só na chave que o Members autoriza,
  com o SHA-256 conferido. Testes: `tests/activity-player.test.tsx` e a prova de navegador
  `tests/activity-player-browser.mjs` (editor do Estúdio por dublê rotulado).

## Ajuda da criança e recados do filho (P1-14, 02/12/2026)

`/recados` ganhou a central de ajuda (`help-center.tsx`): dúvida geral, pedidos guardados
(tentar de novo, cancelar) e "Quero contar algo que me incomodou" (só a confirmação; nada
listado). A ajuda da aula da criança liga `helpRouting` no player. `/pais/ajuda`: recados de
cada filho (`children-help.tsx`, só leitura) e atalhos dos canais próprios
(`/pais/ajuda/atendimento?canal=`). BFFs em `@sistemazero/member-shell/routes/support-routing`
(composto em `server/support-routing.ts`), remontados pelos
contratos do Core. Prova de navegador: `tests/help-routing-browser.mjs`.
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Declaração etária na ficha parental (02/12/2026, CI/aceite pendentes)

ProfileEditor canônico monta ParentAgeRegularization, somente depois de fonte
positiva principal+ação. Nascimento salvo e termos publicados, checkbox explícito,
sem promover declaração a verificação/admissão/licença. Nonce por comando/perfil,
retry após perda de ACK mantém pedido; recibo confirmado leva a nova leitura do
estado atual. Conflito exige reler, login recente tem retorno real à aba Perfil.
Troca de alvo/sessão invalida continuação e limpa dados. Estados humano/revogado/
pendente/indisponível distintos; não simular fila de atendimento. UI parental40/155,
browser do cadastro ampliado320/390/768/1280; execução/inspeção do novo SHA ainda
obrigatória. Guia regularizacao-etaria-parental.md. Sem aceiteA7/A8/P1-02.

## Páginas parentais por guarda (02/12/2026, aceite integrado pendente)

Início/Família/ficha/acompanhamento/menu usam readParentLearnerDirectory/read.
GuardedChildClient ramifica ANTES de listReadonly, sem ProfileView fictício.
Permissões controlam abas; privado só principal+organize_activities. ProfileForm
modo canonical recebe ParentProfileDetails real. Editor keyed por kind+perfil,
nonce inclui profileId; lifecycle síncrono invalida continuações de PATCH/GET e
contingências ao desmontar/trocar sessão, sem rollback presumido. RED de navegação
tardia reproduzido/corrigido. Menu sem cache global, todas as páginas ou falha,
abort/storage/sessão limpam nomes e descartam resposta tardia. Foto antiga só
legado comprovado. Guardas não viram vagas/créditos/limite familiar do jogo;
atalho independente Adicionar pela família preserva criação por fonte. Dashboard
local mínimo, not_recorded/recortes explícitos; readUsage separado de consentir.
Regressão85/316; páginas reais com doubles em subprocesso5cenários, não Auth real.
Browser visual preparado no workflow. Fontes externas, seletores,048003 e P1-02
abertos. Guias diretorio-parental.md/progresso-parental.md; Next/Auth integrados,
tipos/browser remotos e corte A1+A2 ainda obrigatórios. Não reabrir lista financeira.

## Acompanhamento da admissão familiar

family-admission-poll faz consultas seriais privadas, backoff2–30s após erro,
abort/descarta resposta tardia e valida perfil/contrato. Para em needs_action,
admitted ou cancelled; retry manual aborta acompanhamento anterior. Não faz
POST nem cria nonce. UI usa ParentShell/ações existentes. Testes5/16, review
independente limpo;044002 resolvida, recuperação durável/seleção de família/
retomada pela causa continuam abertas. Sem aceite de browser ou implantação.

## Montar o quarto: o ensaio no navegador (01/12/2026)

As telas e as regras moram no member-shell (seção "Quarto: montar o quarto"). Aqui fica
`scripts/room-edit-smoke.ts`, contra a prévia local (`MORADA_QA_DIR=<peças> bun
packages/member-shell/qa/room-serve.ts`, porta 5284): guia, arrastar a cadeira com a câmera parada,
soltar na cama (volta com o motivo), dois vasinhos no tampo da mesa (em pé na base), lupa 4x, quadro
na parede pela altura do ponteiro, PageUp e "Mais alto" de 10 cm, troféu único sem Duplicar e o guia
lembrado depois de recarregar. Rode com `ROOM_QA_CHROMIUM=<chrome>` (o Playwright da versão errada
não acha o navegador) e `ROOM_QA_SHOTS=<pasta>` para as fotos. Não roda no CI (as peças da Morada
não estão no git).

## P1-02 — Meu perfil usa autoedição de estudo (30/11/2026)

ProfileClient monta LearnerProfileForm e remove o formulário que escrevia pelo
PATCH financeiro /api/profiles/:id. Novo shimGET/PATCH/api/study/profile usa
shell.routes.learnerProfile, snapshot/CAS/nonce e SID real. Sem nome privado/DOB;
o RSC também minimiza props do cartão a id/name/whatsapp. Identidadevisual e
RankingOff preservados. UI19/89 passou. Browserfixture usa o ProfileClient real;
requalificar capturas no GitHub. Runtime exige Gateway/Auth verificados antes dos
apps na onda automática atual; push não é rollout. Ver autoedicao-estudo.md.

## O Mural dos Criadores fora do degrau da conta e a chave do Clube (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 7, 8 e 13). O BFF, o
`lib/kids-walls.ts` e o Compartilhar moram no member-shell; quem decide o acesso é o hub. A página
e as telas do mural de cada instituição saíram em 03/12/2026 (seção do alto).
- **Leitura:** `server/hub.ts` (`getMyWallsReadonly`, `cache`, só sessão de perfil, prazo de 1,5 s;
  qualquer falha = `null` e as telas de sempre). Réguas puras das telas em `lib/kids-walls-screens.ts`
  (`creatorsNotInPlan`, `courseMuralHref`, `showChallengeCard`).
- **Menu** (`nav.ts`): `navWallsOf(view)` → `NavWalls {hideCreators}`; `visibleChildren(item, tools,
  walls)` tira o Mural dos Criadores da Comunidade SÓ com `creators === 'not-in-plan'`. O layout lê
  os murais uma vez e passa ao `AppSidebar` e ao `MobileTabbar` (`walls`); leitura falha = o menu de
  sempre. Um mural de instituição que o hub ainda devolva não vira item.
- **Comunidade:** `CommunityHeroBlock` (`components/kids/community-hero.tsx`) é o herói do Mural dos
  Criadores; a página não o monta com `not-in-plan`. **Início:** o `ChallengeCard` some com
  `not-in-plan`. **Curso:** o `PublicationStatus` recebe `muralHref` (`null` tira o link).
- **Compartilhar:** o player da aula passa `shareWalls` (`createStudioShareWalls`) e o Estúdio livre
  liga os murais no `useStudioShare`. Atalho `app/api/hub/my-walls`.
- **Aba Limites:** "Deixar <nome> participar do Clube dos Criadores" (campo `clube` da régua do core).
- **Clube desligado pelos pais:** `/clube-dos-criadores` lê o espaço no servidor (sessão de perfil, de
  melhor esforço) e, com `lockReason === 'parent'`, mostra `KidsClubeOffByParent`
  (`components/kids/kids-clube-off.tsx`, `CLUBE_OFF_BY_PARENT_MESSAGE`, "Ver os meus cursos", sem
  compra); o `KidsSpaceViewClient` também recebe `parentOffView`, que vence o `lockedView` (com compra)
  quando a leitura do cliente traz o motivo.
- Testes: `tests/kids-nav-walls.test.ts`, `tests/comunidade-walls.test.tsx`,
  `tests/clube-parent-off.test.tsx` e os avisos com `removedBy` em `tests/moderation-notices.test.tsx`.
  ⚠️ `tests/kids-space-content.test.tsx` conta só as idas do sino (desde o lote 7 o cabeçalho do Clube
  também pede os avisos).

## O plano de cortesia da instituição na Conta e nos Planos (29/11/2026, Famílias e Escolas, lote 16)

Contrato: `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (textos da seção 10.5). O aceite
da cortesia na inscrição saiu em 03/12/2026 (seção do alto); ficou o que a Conta e os Planos mostram
de um plano de cortesia que o funil ainda devolva.
- **Conta e Planos** (`current.state === 'manual'` com `courtesy`): "Plano de cortesia da
  instituição." e "Sem cobrança. O acesso vale até <último dia do mês liberado> e é renovado…"
  (`courtesyPayingToday`; ⚠️ o `accessUntil` traz a folga de 2 dias: `courtesyLastDayFrom` volta
  ao último dia do mês), "Entra pelo plano de cortesia." em cada filho, e na tela Planos o cartão
  do código marcado ("O seu plano": o `isCurrent` usa o `sku` também no `manual`) com
  `COURTESY_PLAN_MESSAGE` e nenhuma troca (é pelo Atendimento). `notAllowedMessage(quote, now,
  current)` dá o recado da cortesia no `manual-plan`. ⚠️ Revisão: do último dia do mês liberado
  até a cortesia vencer (00:00 do dia 3), `courtesyEnding(view)` (o `courtesyPlanEnding` do core no
  relógio do `checkedAt`, `planosClock`) troca o recado do Atendimento por `courtesyEndingText` ("A
  cortesia da instituição termina em <último dia>. Para continuar, assine um plano.") no cartão do
  código, os cartões mostram "Assinar este plano" com as escolhas que a cotação libera (`purchase`),
  e a Conta diz o mesmo no lugar de "é renovado todo mês". Antes do último dia, tudo como antes.
- Teste: o bloco do lote 16 em `tests/conta-planos.test.tsx`.

## Conta (B8) e Planos (B9) (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (textos da seção 9, com o acerto 2
da revisão no pedido guardado). O BFF e a leitura moram no member-shell (seção de mesmo nome lá);
quem cota e decide é o funil. Só o responsável chega às duas páginas (a criança vai ao login do
responsável e nunca vê preço nem oferta; `tests/fixtures/conta-planos-guard.fixture.tsx` confere,
num processo próprio).
- **`/pais/conta`** (`page.tsx` lê, de melhor esforço: `readFamilyPlanOptions`, os perfis, o teto, o
  `/auth/me` e o "até N filhos" das ofertas): "Você paga hoje"
  (`_components/paying-today.tsx`: os estados da 9.1, os perfis extras, a troca guardada, "Ver os
  planos" e, com a assinatura do plano renovando, "Trocar o cartão" e "Cancelar o plano"), "De onde
  vem o acesso de cada filho" (`children-access.tsx`: por onde entra, com a instituição da
  elegibilidade do funil no plano pelo código (`childAccessLine(view)`), o recado de cobertura e o
  do perfil extra sem plano), "Minhas compras" (mesmo título e mesmo conteúdo), "Se algo mudar"
  (`if-something-changes.tsx`) e "Seus dados" (`account-data.tsx`, o `PATCH /api/auth/me` de
  sempre). O botão "Tenho um código" saiu em 03/12/2026.
- **`/pais/conta/planos`** (`planos-client.tsx`): os dois cartões com os preços do catálogo e as
  ações pela cotação de cada alvo (`planChoices`: "Mensal no cartão", "6 meses no Pix", "Anual no
  cartão", "Anual no Pix"); compra comum abre o mini checkout direto; `now`, `scheduled` e
  `renew-early` abrem a janela do valor (`changeWindowTexts`); o pedido guardado diz que a
  assinatura de hoje deixa de renovar agora, até quando o plano vale, que o link chega nesse dia, que
  sem assinar o acesso termina nessa data e que desistir não religa nada; o botão é "Guardar o pedido
  e parar a renovação" (ou "Guardar o pedido" quando nada renova). A faixa do pedido (mudar a
  escolha, desistir, "Sua troca está pronta" com "Assinar agora", que leva o `changeId`), "Cancelar o
  plano" (`_components/cancel-plan-dialog.tsx`, o mesmo da Conta, com a caixa dos perfis extras) e o
  perfil extra ("Incluir mais uma criança" com a vaga do `plan-options`, a lista e "Cancelar este
  perfil extra" pela rota de sempre). Com pedido aberto, os cartões não vendem nada. O mini checkout
  é `_components/planos-checkout.tsx` (lugar `pais-planos`; o "Pronto" da troca e o do perfil extra
  vêm por `next.title`).
- ⚠️ "Anual no Pix" é a MESMA oferta da anual. O `plan-options` traz só a cotação do cartão; a do
  Pix sai do core na tela (`annualPixQuote`: `planTargetQuote` com `paymentMethods: ['pix']`, no
  relógio do `checkedAt`, como o `familyPlanQuotes` do funil). A escolha aparece quando ela dá
  `scheduled` ou `purchase`, também com a do cartão na hora; o funil aceita o `schedule` da anual
  quando qualquer das duas dá `scheduled`.
- **Recusas do funil:** a frase do servidor sempre aparece. As que dizem que a tela ficou para trás
  (`PLAN_CHANGE_NOT_ALLOWED`, `_OPEN`, `_SCHEDULE_REQUIRED`, `_NOT_FOUND`, `CODE_PLAN_NOT_ELIGIBLE`,
  `OFFER_UNAVAILABLE`, `FAMILY_PLAN_REQUIRED`, `EXTRA_PROFILE_LIMIT` e o 424
  `PLAN_CHANGE_CANCEL_FAILED` do "Guardar o pedido", que fecha o pedido sem mudar nada) também
  relêem as opções (`router.refresh()`); `PLAN_CHANGE_BUSY` e os 503 só mostram a frase (inclusive no
  "Assinar agora" do pedido pronto enquanto a assinatura antiga ainda está parando: o painel mostra a
  frase do funil e nada relê). `EXTRA_PROFILE_SLOT_TAKEN` no mini checkout (pelo `onRefused` do
  painel) fecha a janela, mostra a frase, relê e oferece a vaga do `details.nextSlot`. "Cancelar o
  plano" com uma troca em andamento (`paying`/`scheduling`) recebe 409 `PLAN_CHANGE_BUSY` do BFF antes
  de cancelar qualquer coisa: a janela mostra a frase e a tela relê.
- Textos e réguas em `lib/planos.ts` (puro; preços das ofertas da leitura, datas por extenso com
  `longDayText`, `institutionPhrase` para a instituição, sem pronome para a criança).
- As frases da 9.4 que moravam em `lib/codigo-inscricao.ts` (`alreadyHasPlan`,
  `profileLimitMessage`, `lastCodePlanEnrollmentText`) saíram com a inscrição pelo código.
  `canBuyExtraProfileNow` continua em `lib/planos.ts`.
- **Teto na Família:** `ProfileAllowanceNote` com `extraProfile` (`extraProfileOffer`: plano ativo e
  `canBuy`) diz o preço da oferta e "Incluir um perfil extra" (→ Planos).
- Atalhos `app/api/parents/planos` (GET), `planos/troca` e `planos/cancelar`, atrás de
  `requireParentGateAccountOnly`. Shim `server/family-plans.ts` (`readFamilyPlanOptions`,
  `readCodePlanOffers`, `readCommunityOffer`).
- Testes: `tests/conta-planos.test.tsx` e `tests/planos-troca.test.tsx` (fixtures em
  `tests/fixtures/family-plan-options.ts`).

## Ranking e liga fora deste espaço (29/11/2026, Famílias e Escolas, lote 12)

A página `/ranking` lê o ranking e a liga com `readScoreboard` (member-shell). Com `not-in-plan`
(a conta só tem a instituição e/ou o plano pelo código), o `RankingHub` recebe `rankingOutside` /
`leagueOutside` e mostra "O ranking geral não faz parte deste espaço" e "A liga da semana não faz
parte deste espaço", com "Você continua ganhando XP em cada aula e quiz, e ele conta na sua
jornada.", sem "Tentar de novo" e sem a faixa "XP é o que move o placar" (com os dois fora). ⚠️ Nada
de plano, preço ou compra nessa tela (regra 7 das regras de negócio; o teste confere). A falha de
verdade continua "Placar em pausa" com "Tentar de novo". O ranking e a liga só aparecem para a
criança nesta página. Teste: `tests/ranking-hub.test.tsx`.

**A chave dos pais "Deixar <nome> aparecer no ranking" (mesmo lote):**
- Aba Limites (`child-limits.tsx`): seção "Ranking" com a chave, no molde das outras (grava ao
  tocar, volta se não gravar, uma gravação por vez). Desligada, a criança sai do ranking geral e da
  liga para as outras crianças, e o XP continua contando (regra do members).
- `/ranking`: com `hidden-by-parent` em qualquer das duas leituras, o `RankingHub` recebe
  `hiddenByParent` e mostra "O ranking está desligado para você agora" e "A liga da semana está
  desligada para você agora", com "Essa é uma escolha da sua família. Você continua ganhando XP em
  cada aula e quiz, e ele conta na sua jornada.", sem "Tentar de novo". Nada de castigo, plano ou
  compra (o teste confere).
- A faixa "XP é o que move o placar" some quando QUALQUER das duas leituras diz que a criança está
  fora (fora do acesso da conta ou desligada pelos pais), não só quando as duas dizem.
- Meu perfil: o `ProfileClient` recebe `rankingOff` (`'not-in-plan' | 'hidden-by-parent'`). Sem
  posição por causa do degrau (`gamification.rankingNotInPlan`), a pílula diz "O ranking geral não
  faz parte deste espaço"; pela chave dos pais (`parentControls.ranking === false`), "O ranking
  está desligado para você agora". Os dois no lugar de "Continue praticando para entrar no
  ranking!", que prometeria uma posição que não vem. O perfil público, o cartão da Jornada, a
  Comunidade e a área dos pais já escondiam a posição nula.
- Testes: `tests/child-limits.test.tsx`, `tests/ranking-hub.test.tsx` e o fim de
  `tests/profile-nickname-edit.test.tsx`.

## Avisos da equipe no Clube e no Mural (28/11/2026, Famílias e Escolas, lote 7)

`ModerationNotices` do member-shell no herói do Clube (pílula branca, ao lado dos Combinados) e ao lado
da ordem do Mural (`kids-space-sections.tsx`). O aviso de denúncia diz que o resultado aparece ali.
Atalhos `api/hub/my-moderation[/seen]` e `api/hub/{threads,comments}/[id]/appeal`. Teste:
`tests/moderation-notices.test.tsx`.

## O Mapa de habilidades na área dos pais (28/11/2026, Famílias e Escolas, lote 6; telas B5 e B6)

`app/pais/_components/child-skills.tsx`: `SkillOfTheWeekCard` no Início (o primeiro filho, na ordem
da família, com um fato: o fato com o nome, "Como apoiar" e a aula do curso para pais, "do seu
curso" quando a família o tem, pelos `courses` do `resolveParentArea`; o link abre a aula, com o id
pelo número lido em `loadSkillLessonIds` na página do Início) e `SkillsMonthCard` na aba
Progresso (barras do mês e "Este registro mostra o que <nome> fez, e não mede o quanto sabe.").
`weekWithPractice` junta "Praticou …" à frase da semana do Início e da Família. Sem nada marcado
praticado (ou com a leitura falha), os blocos somem. Teste: `tests/parent-skills.test.tsx`.

## Tempo de uso com limite (28/11/2026, Famílias e Escolas, lote 4; tela B12)

- **`components/kids/usage-guard.tsx`** (`UsageGuard`), montado pela peça de servidor
  `usage-chrome.tsx` (`UsageChrome`, só sessão de criança e sem suporte) no `(app)/layout.tsx` e na
  página dos jogos do Mural (`/jogar/[id]`, para a criança fechada por tempo não seguir jogando lá),
  dentro de `<Suspense>`: batimento a cada 15 s com a área visível (`/api/usage/heartbeat`, com o id
  da aba), pausa com `keepalive` ao esconder e no `pagehide`. Com o
  limite dos pais, avisa uma vez por dia (`sessionStorage`) nos últimos 5 minutos e, quando o tempo
  acaba (o servidor diz ou o relógio local chega, só com a aba à vista), abre "O tempo de hoje
  acabou" num `<dialog>` com `showModal()` (acima de qualquer janela aberta; sai da tela cheia; Esc
  não fecha e o diálogo reabre se o navegador o fechar). A página de baixo fica montada (os editores
  salvam sozinhos), e a tela confere o dia a cada minuto e na volta da aba (a pausa não conta tempo).
  A área dos pais e o Arquipélago não contam.
- **Aba Limites:** "Tempo de uso" (os 7 dias e hoje, `formatUsageDuration`), "Limite por dia" (de
  15 min a 12 h; o valor gravado fora da lista curta aparece) e "Avisar <nome> 5 minutos antes de o
  tempo acabar". A leitura do tempo é à parte: se falhar, só a frase some.
- O aviso para a criança passou a citar o tempo ("e quanto tempo você usa").
- Testes: `tests/usage-time.test.tsx`.

## Sequência sem compra, "Dias seguidos" e o aviso de que os pais acompanham (28/11/2026, lote 3)

Famílias e Escolas, lote 3 (ECA Digital):
- **Sem compra de protetor:** o `streak-protection.tsx` perdeu o "Comprar"; a rota
  `api/members/gamification/streak-freeze/buy` e o `lib/gamification-prices.ts` foram apagados. O
  cartão diz que faltar um dia não tira nada, fala do protetor de presente do mês e das férias.
- **Sem aviso de perda:** no cartão da Jornada, "para manter o fogo aceso" virou "e o fogo ganha
  mais um dia".
- **Chave "Dias seguidos"** na aba Limites (`child-limits.tsx`: "Mostrar a sequência de dias para
  <nome>"). Desligada (`parentShowsStreak` do core), somem o fogo do menu e da barra do celular
  (`StreakWidget`), a frase e a pílula do cartão da Jornada, o recorde em Minhas conquistas, o
  cartão do protetor e a frase dele no subtítulo de Meu cantinho, e os dias da comemoração da
  aula (a página da aula lê a gamificação, mesma chave do `React.cache` do layout, e passa
  `streakHidden`). As conquistas de dias seguidos (`isStreakBadge`) também saem da vitrine, da
  comemoração e do quiz (o contexto do player leva `streakHidden`); ficam guardadas e voltam com a
  chave. Na aba Limites, uma chave grava por vez (duas gravações juntas podiam mostrar o que não
  foi salvo).
- **Aviso para a criança** (`family-watch-notice.tsx`, tela C5): no Início, logo depois da
  Jornada e só em sessão de perfil, "Seus responsáveis acompanham". A frase só cita o tempo de uso
  quando ele for gravado (lote 4). Na aba Limites, "<nome> sabe que você acompanha".
- Testes: `tests/parent-streak.test.tsx`, `tests/child-limits.test.tsx` e o cartão em
  `tests/journey-canonical-ui.test.tsx`.

## Aba Limites na página do filho (28/11/2026, Famílias e Escolas, lote 2)

A página do filho ganhou a aba **Limites** (tela B12 da proposta), entre Aparelhos e No jogo
(`?aba=limites`). `_components/child-limits.tsx` lê e grava as chaves pela rota fina
`app/api/parents/children/[id]/controls` (`requireParentGateAccountOnly`); a chave grava ao tocar e
volta ao que era se não gravar. No lote 2 só a "Conversa com o Zappy"; a sequência entrou no lote 3, e
o tempo entra no lote 4 (ranking e Clube nos lotes 12 e 17). Perfil não encontrado (404) mostra um recado sem "tente de novo".
Com a chave desligada, o Estúdio esconde o Zappy e a descrição com ele (`studio-services.ts`
recebe a gamificação e devolve `aiChatOff`) e o Pensa mostra `KidsPensaAiOff` ("A conversa com o
Zappy está desligada"), nunca o recado de posto que falta. Teste: `tests/child-limits.test.tsx`.
Revisão da E6 (Escola): a página do Pensa usa `aiChatAllowed` (pais E escola). Com a escola
desligando, `KidsPensaAiOff schoolReason` mostra "Combinado da escola" e a frase de
`SCHOOL_AI_CHAT_REASON_LABELS`; os pais vêm primeiro. Testes: `tests/kids-pensa-ai-off.test.tsx` e
`tests/fixtures/pensa-page-support.tsx`.

## Área dos pais: os cursos para pais à venda (25/11/2026, Lote 6)

Canvas "pais-inicio", "pais-cursos" e "pais-curso-fechado" (frente de embaixadores).
- **O curso aponta para a oferta**: `salesOfferRef` do curso (Admin › curso para pais › "Oferta de
  venda"). `server/parent-course-offers.ts` (`loadParentSaleOffers`) lê do catálogo a oferta de cada
  curso FECHADO (só avulsa; falha deixa o curso sem compra).
- **Lista** (`/pais/cursos`): cartão com capa sobre um tom (`COURSE_BANDS`), selo "Curso para pais",
  "N aulas", o primeiro selo do curso, o preço da oferta (fechado) e "Ver o curso" / "Abrir o curso".
- **Curso fechado**: capa com a promessa, "O que muda", "Quem conduz" e "Liberar este curso" (preço,
  `accessText`, `guaranteeText` da oferta e o `CommercePurchaseButton` na origem `offer`, lugar
  `pais-curso-fechado`). O conteúdo de cada curso mora em `cursos/parent-course-pages.ts`
  (`PARENT_COURSE_PAGES` por slug; curso sem entrada mostra só a capa, a descrição e a compra). Sem
  oferta, os caminhos de antes (Comunidade e página de venda). A foto da Helena é
  `public/pais/helena-julio-perfil.webp` (a mesma do funil).
- **Início**: o destaque da Comunidade acima do resto, só para quem não assina; no Início de quem
  comprou só um curso ele fica no lugar dos filhos. Uma leitura das promoções para os dois recortes
  (`useCommercePromotions` + `CommercePromotionList`). Sem destaque (promoção fora do ar ou leitura
  falhou) e sem assinatura, o `FamilyInvite` de antes fica no lugar. Na lateral, sem curso para pais liberado, o cartão de venda do primeiro
  curso fechado com oferta (`ParentSaleCourseCard`, lugar `pais-inicio`).
- **Área da criança**: os links de venda levam `?lugar=` (`comLugar` em `lib/links.ts`):
  `crianca-curso-fechado` no cartão do curso e `crianca-produto-fechado` na tela de ferramenta
  fechada. Sem compra aqui.
- Selos sem fundo: os `--kids-*-bg` (que não existem) viraram `--band-lilas|menta|rosa`.
- A assinatura Kids da Comunidade inclui todos os cursos para pais (confirmado pela dona em
  25/11/2026): o destaque, o "Pronto", o `FamilyInvite` e o "Como liberar" sem oferta dizem isso.
- Testes: `tests/parent-courses.test.tsx` (Lote 6), `catalog-course-card-cta`, `copy-produto-bloqueado`.


## Autoedição canônica preparada — P1-02 (30/11/2026)

`app/(app)/perfil/learner-profile-form.tsx` está preparado, ainda NÃO montado.
Mantém componentes/estilo Kids, busca snapshot real, conserva versões até salvar,
repete nonce após resposta perdida e exige releitura explícita no conflito.
Wrapper key perfil/revisão aborta e descarta respostas anteriores. Sem campos privados
parentais. BFF/shim dependem do produtor Auth implantado; não usar fallback financeiro.
Teste learner-profile-form; regressão mantém profile-nickname-edit e recados de ranking.

## A criança edita o próprio apelido (24/11/2026)

Pedido da dona: em "Meu perfil" (`app/(app)/perfil/profile-client.tsx`, "Editar perfil") a
criança muda o PRÓPRIO apelido (2 a 40, espaços juntados; só vai ao servidor quando mudou). O
nome completo e o nascimento seguem só com o responsável (o Auth recusa `name` na sessão de
perfil). Sem aviso nem aprovação dos pais; eles veem e corrigem na Família como antes. Perfil
antigo sem apelido abre o campo vazio, nunca com "Criador(a)". O menu lê o apelido do token: o
BFF renova a sessão logo depois da troca (CLAUDE.md do member-shell). Teste:
`tests/profile-nickname-edit.test.tsx`.

## Apelido no Arquipélago (full review da Aula 7, 19/11/2026)

`activeProfile.name` contém o apelido público completo, não o nome civil. A página do
Arquipélago transmite esse valor inteiro em `perfil.primeiroNome` (nome histórico do contrato);
não cortar no primeiro espaço. Nome completo privado é reservado ao responsável e certificado.


## Molda Cenários: a oficina de cenários 3D (16/11/2026)

`/molda/cenarios` (`app/(app)/molda/cenarios/page.tsx`) monta o `CenariosClient` do member-shell:
mundos, cenários e bibliotecas de modelos, guardados na CONTA (members), com os arquivos no
armazenamento. Nada fica só no navegador.

- **Quem abre**: o members decide (`CENARIOS_MODO`; hoje só a equipe). A página pergunta com
  `checkCenariosAccessReadonly()` e, sem acesso, responde 404 (sem cartaz de "em breve"). Não há
  item no menu enquanto a ferramenta é só da equipe: o endereço e o atalho do Admin levam até ela.
- **Rota de tela cheia**: `/molda/cenarios` cai no regime do `/molda` (`isEmbeddedAppPath`, o
  `proxy.ts` e o foco). O menu recolhe quando um cenário abre no editor.
- **API**: `app/api/cenarios/[...caminho]/route.ts` exporta os quatro métodos de
  `shell.routes.cenarios` (o BFF do member-shell). As chamadas levam a prova da sessão
  (`sessionFetch`) e o perfil em `x-sz-viewer`.
- **CSS**: `globals.css` importa `molda-cenarios/src/oficina/oficina-regras.css` logo depois do
  `molda.css` (só as regras `mcn-`; os tokens e as receitas são os do Molda).
- **Next**: `transpilePackages` ganhou `@sistemazero/molda-cenarios`, `-core` e `-motor`. O deploy
  deste app acompanha os três pacotes (mapa do `ci.yml`).

## Presente Kids: 5 a 17 anos (13/11/2026)

O cartão "Seja um embaixador" diz "família com criança de 5 a 17 anos" e o cartão de divulgação
"Kids · 5 a 17 anos" (decisão da dona; antes era 9 a 17). Ver o CLAUDE.md do funnel.

## Ensaio de ponta a ponta da vaga de arte (29/10/2026)

`bun run e2e:art-slots` (`playwright.art-slots.config.ts`, também no CI do Kids): o desenho do bloco
de Pinta da aula entra no jogo do bloco de Estúdio, com o extra "Meu primeiro desenho no Pinta"
(design em `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`).
- `e2e-art-slots/fixtures/serve.ts` sobe o MEMBERS DE VERDADE em memória (o `buildApp` dos testes,
  importado por caminho calculado para o typecheck do Kids não compilar o members), importa o
  manifesto do extra pelas rotas do Admin (sem os vídeos ainda não gravados e sem a parte que só
  pedia o vídeo) e publica. O executor dos objetivos é o adaptador de produção
  (`createStudioRuntimeChecker`) com o `POST /v1/check` respondido aqui, rodando o
  `check-objectives.mjs` do studio-runtime no Chromium. As rotas `/api/members/*` vão ao members
  como o BFF faria (navegação e progresso com PUT, `studio-context` com o público).
- `client.tsx` monta os componentes reais do member-shell (`LessonSections`, `PintaBlockView`,
  `StudioBlockView`). ⚠️ Não o `KidsLessonBlocks`: ele usa o roteador do Next, que não existe aqui.
- O teste joga o jogo pronto, desenha com Círculo e Retângulo, envia o desenho, confere
  `minha-chave` com o selo "Seu desenho da aula" em Imagens, troca a imagem no "Criar sprite
  chave", verifica (2 de 2) e envia; depois redesenha, envia de novo, reabre a aula e confere que a
  imagem do jogo mudou. Fora do CI, `SZ_CHECK_CHROMIUM` aponta o Chromium da página e do executor.
- **Segundo caso (22/11/2026, `mode: 'serial'`: continua a aula do primeiro, no mesmo members em
  memória):** num navegador novo o editor abre com o envio; uma edição ainda não enviada, o POST do
  envio abortado (`page.route`) mostra "Não foi possível enviar o projeto. Tente de novo." e o editor
  fica igual; recarregar abre o rascunho deste navegador (vence o envio); o reenvio entra; "Recomeçar"
  volta ao projeto inicial com o desenho da vaga ainda nos materiais; e a confirmação do envio mostra
  o aviso de projeto inicial. Foi ele que achou o aviso morto nas aulas de manifesto e o desenho que
  sumia ao recomeçar (CLAUDE.md do member-shell, "Aviso você está enviando o projeto INICIAL").
- **Terceiro caso (29/11/2026, o bloco de Molda):** o extra do Construtor "Minha primeira peça"
  (`jornada-construtor-extra-3-adulto`, curso próprio no mesmo members; a página abre
  `/?curso=peca&aula=1|2`). A Aula 1 é importada e PUBLICADA antes da Aula 2 (a conferência das
  vagas lê os blocos publicados), e as partes com quiz saem (a página não desenha quiz). Na Aula 1 a
  oficina de verdade (WebGL) ganha uma Caixa e um Cone e o modelo é enviado (a entrega é lida pelo
  `readSceneDocument`); na Aula 2 a peça está em "Modelos 3D" como `minha-peca.glb` (`model3d`,
  `lesson-art`, GLB com `glTF`, de alguns KB e diferente do foguete do gabarito); o projeto de
  entrada reprova "a peca aparece com a forma que você fez no Molda" e, com os blocos do gabarito e
  os materiais da criança, o executor dá 4 de 4 e o desafio extra passa com a caixa e o cone, e o
  envio leva o modelo dela. Peças do ensaio:
  os workers do Molda viram bundles sob demanda (`/<nome>.worker.ts`: o `Bun.build` não empacota
  `new Worker(new URL(...))`), o executor usa o three PINADO do Estúdio (o patch do
  `createImageThreeModuleResolver`, como no `minha-peca-browser.ts`), e `window.__ensaio` (só nesta
  página) lê a entrega do Molda e os materiais do Estúdio e troca os blocos pelos do gabarito
  (`validateCloudProjectSnapshot` + `replaceLocalProject`, numa página sem o Estúdio montado). O
  desafio extra é conferido de propósito: foi este caso que achou a peça larga flutuando acima
  da base (o Jogo 3D centra o modelo no y escrito), e o curso passou a fazer a peça cair na base
  com a gravidade (`proposta.md` do extra, "A peça cai na base").
- **Quarto caso (29/11/2026, "O Jogo do Meu Jeito" reescrito):** curso `o-jogo-do-meu-jeito` com as
  Aulas 1 a 6 importadas e PUBLICADAS em ordem (a conferência das vagas recusa a 6 antes da 3); a
  página abre `/?curso=jeito&aula=02|03|06` (`CURSOS` no `serve.ts`; o `semearCurso` copia a última
  aula do helper quando o curso tem mais de duas). Além de vídeos e quiz, o `serve.ts` tira dos
  `projectExamples` do Estúdio as partes que saíram (o manifesto recusa exemplo de parte ausente e
  exemplo órfão). Cada aula passa pelo jogo pronto e pela experiência de verdade (o teste segue o
  gesto em destaque, `[data-tom="gesto"]`, até "N de N descobertas"). Aula 2: Lápis no quadro 1 da
  nave em pixel art, enviado (a entrega tem `voando` com 2 quadros, só o 1 pintado). Aula 3: o
  quadro 2 desenhado; a entrega traz o quadro 1 IGUAL ao da Aula 2, pixel a pixel (a cadeia
  `meu-jeito-nave`; a criança não tocou nele). Aula 6: `minha-nave` em Imagens e no projeto como
  `image` `lesson-art` 64×32 com `sprite` 32×32 e a animação `voando` (0 a 1, 8 qps); o projeto de
  entrada dá 5 de 9 (reprova a troca, a folha, a animação e "a nave anima…" no executor; a caixa de
  75% passa); com os blocos do gabarito, 9 de 9, e o envio leva a folha da criança. O gabarito é a
  solução da parte `animar-nave` nos `projectExamples` do próprio manifesto da Aula 6
  (`/gabarito-jeito.json`; o `blocosDoGabarito` lê o `fixture.gabarito`). Atalhos novos do
  `window.__ensaio`: `entregaDoPinta(aula)` (a entrega resumida: quadro, animações, pixels por
  quadro) e, em `materiaisDoEstudio`, `width`/`height`/`sprite`.

## Arquipélago Vagalume: a página do jogo (27/10/2026)

Desenho e regras em `docs/arquipelago.md`. Aqui mora só a página que hospeda o jogo.

- **`/arquipelago`** (`app/arquipelago/page.tsx`, fora do grupo `(app)`: o jogo ocupa a tela) monta
  o `ArquipelagoHost` do member-shell com o perfil da sessão. Quem vê o jogo é o serviço do jogo
  (sem ele, a página diz "O Arquipélago ainda não abriu por aqui").
- **Menu:** item "Arquipélago" (aba "Jogo" no celular, ícone `TreePalm`: o `Castle` já é o ícone
  de um posto) só quando o layout confirma `/arquipelago/acesso`. Com ele são seis abas: o rótulo
  da aba corta (`truncate`, `tracking-tight`) em vez de encostar no vizinho.
- **Área dos pais:** `_components/arquipelago-limit-card.tsx` ("Tempo livre no Arquipélago", na
  Família): passos de 5 minutos entre 10 min e 4 h, o tempo escrito como a família fala
  (`duracaoPorExtenso`) e "Salvar" só quando mudou. O cartão só aparece quando a leitura diz
  `algumaCriancaVe` (28/10/2026); sem resposta do serviço ou com resposta estranha, ele não aparece.
  **Fase1-18 (28/10/2026):** o cartão virou "Arquipélago Vagalume", com três partes: "A semana no
  jogo" (`_components/arquipelago-familia.tsx`, `SemanaDasCriancas`: desafios aprovados, objetos
  do Pinta e do Molda (desde 31/10/2026, A33: as criações postas no jogo NA SEMANA, cada uma uma
  vez; antes, desde o começo), o tempo livre ao lado do limite e, desde 29/10/2026, em
  quantos dias de jogo ela concluiu aula do curso até 24 h depois de jogar; em ladrilhos `StatTile`
  de `ladrilhosDaSemana`, cada um só com o número que o serviço tem, um cartão por criança na
  largura toda), "Tempo livre no Arquipélago" (o formulário de antes) e "Com quem pode
  interagir" (`PermissoesDeVisita`: três interruptores no padrão do resumo semanal, gravam ao
  tocar e voltam se não gravar). A semana e as permissões só são pedidas depois que o limite diz
  `algumaCriancaVe`, e cada uma some sozinha se a leitura falhar. Shims
  `app/api/parents/arquipelago/{semana,permissoes}` (`requireParentGateAccountOnly`). Testes:
  `tests/arquipelago-familia.test.tsx` e `tests/arquipelago-limit-card.test.tsx`.
  Nenhuma variável de ambiente nova (a regra do Railway pede criar no painel antes).
- Shims em `app/api/arquipelago/{acesso,salvamento,tempo,cliente/[arquivo]}` e
  `app/api/parents/arquipelago/limite` (`requireParentGateAccountOnly`). `api/arquipelago/cliente`
  fica FORA do matcher do proxy (o navegador importa o módulo sem `x-sz-session`).
- `/arquipelago` nos `protectedPrefixes`; `next.config.ts`: `@sistemazero/arquipelago-contracts`
  no `transpilePackages` e uma CSP própria da página (A27, 31/10/2026, `arquipelagoCsp`, regra
  `/arquipelago/:path*`): a do Pro sem os vídeos das aulas. Mantém `'wasm-unsafe-eval'` (Rapier e
  Molda) e `'unsafe-eval'`, `blob:` e os quadros do WebContainer, porque o Estúdio completo aberto
  por cima do jogo abre o projeto Pro com o terminal. A frase das permissões vem de `comoComecam()`
  (A34), que lê `PERMISSOES_PADRAO`.


## Peças do quarto feitas no Blender (27/10/2026)

As 39 peças do quarto foram refeitas no Blender e entraram 27 novas (lista em
`docs/gamificacao.md` §7). O desenho e as regras moram no member-shell (seção de mesmo nome).

- **Os arquivos ficam em DUAS pastas** (`public/room3d/items` e `public/room3d/thumbs` daqui e da
  comunidade adulta). `tests/room3d-catalog.test.ts` confere GLB e miniatura iguais nas duas, que
  só as peças animadas têm animação e o lugar de cada peça parada no quarto (lido do GLB).
- **`scripts/room-blender/`**: os scripts (`bpy` 5.2.3, sem tela), `build_all.py` e o README com o
  contrato. **`bun run gen:room-thumbs`** gera as miniaturas com o three.js da instalação e grava
  nas duas comunidades.
- `tests/room-trophy-models.test.ts` agora confere a RESERVA (`FurniturePrimitive`): o modelo
  principal é o GLB, conferido pelo teste acima.

## Peças novas do avatar (26/10/2026)

32 peças modeladas no Blender (Canvas "Provador do avatar"), com a aba nova Enfeite; o contrato do
catálogo está no CLAUDE.md do member-shell e a lista em `docs/gamificacao.md` §6.

- ⚠️ **HISTÓRICO: este avatar saiu em 14/11/2026** (as pastas `public/avatar3d` e os scripts
  `scripts/avatar-blender/` foram apagados; o avatar é o do pack, ver o CLAUDE.md do member-shell).
- **Os arquivos ficavam em DUAS pastas** (`public/avatar3d` daqui e da comunidade adulta).
  `tests/avatar3d-catalog.test.ts` confere que toda peça tem GLB e miniatura nas duas e que as
  cópias são iguais, que as juntas de cada GLB seguem a ordem do `Armature.glb` (o Blender exporta
  em outra ordem e a peça ficaria parada no ar nas poses) e que `AVATAR_FIXED_COLOR_PARTS` bate
  com os materiais de verdade.
- **`scripts/avatar-blender/`**: os scripts que geram as peças (`bpy` 5.2.3 do PyPI, sem tela) e
  o `reordenar.py` das juntas. README com o passo a passo.
- **`gen:avatar-thumbs` usa o three.js da própria instalação** (servido em `/vendor/three/`,
  com import map), não mais o esm.sh: funciona sem internet e desenha com a versão do app.

## Meu avatar e Meu quarto com o painel ao lado (26/10/2026)

As duas telas trocaram o painel de baixo pelo painel ao lado do 3D quando a área do editor tem
45rem ou mais (proposta do Canvas "Kids · avatar e quarto com painel ao lado"). O desenho e as
regras moram no member-shell (seção de mesmo nome lá). O avatar segue app embarcado (menu
recolhido, `MainContainer` com a altura da janela). No celular o quarto gruda abaixo da barra do
topo (h-14).

⭐ **O quarto ocupa a tela como o avatar (27/10/2026, pedido dela).** O cabeçalho grande (faixa
própria com seta, selo, título e subtítulo: 291px, e a página rolava) virou UMA linha no alto do
editor: o `QuartoHeader` (a seta `overlay`, o mesmo botão do avatar, e o título) entra pela prop
`header` do `RoomBuilder`, ao lado das moedas e do "Salvar quarto". A página tem UMA `KidsBand`
com a `QUARTO_FAIXA` (`max-w-none`, 16px de respiro), a mesma do esqueleto. A partir do `md`, com o
editor em 45rem ou mais, ele tem a altura da janela e o quarto enche o espaço à esquerda do painel
(a moldura troca o 3:2 pela altura; a câmera encaixa em qualquer formato), encolhendo só quando o
menu abre. A classe `kids-band-foco` e a regra dela no `globals.css` saíram (só o quarto usava). O
quarto continua no regime de faixas, não no dos apps embarcados: no celular a página rola até os
itens. Medido no staging: 726×484 → 972×808 em 1440×900, sem rolagem. Testes:
`tests/quarto-foco.test.tsx`, `tests/room-builder-view.test.tsx` e, no member-shell,
`tests/kids-cosmetics-layout.test.tsx`.

⚠️ **A página voltou a rolar e foi consertada em 24/11/2026 (relato dela).** A bandeja de itens
e a fileira das peças colocadas (`room-builder-view.tsx` do member-shell) rolam por dentro e
precisam de `relative`: os `sr-only` dos cartões (" moedas" de cada peça paga, a legenda do
fieldset) são `absolute` e, sem bloco de contenção no rolável, se posicionavam pela seção de fora,
escapavam do recorte e esticavam a página (no Chromium, uma janela de 900px virava 4817px de
rolagem). É o mesmo achado do quarto adulto (`.sz-cos-room-tray { position: relative }`). Regra:
todo rolável interno desta tela leva `relative`. Guarda em `tests/room-builder-view.test.tsx`.

## As telas da Jornada do Criador no visual Kids (26/10/2026)

Pedido dela: o currículo novo tinha trocado as telas aprovadas por componentes genéricos. Elas
voltaram, nas peças da casa, em `components/kids/creator-journey/` (`parts`, `trail`, `map`,
`mastery`, `studio-modes`). Nome único: **Cursos da trilha** (2D e 3D).

- **`/cursos`** (`KidsCreatorCatalog`): cabeçalho centrado, o mapa em fita
  (`CreatorJourneyMapKids`, com `JourneyRibbon`/`ProgressDots` do `journey-map.tsx`, agora
  exportados), "Sua trilha agora" (missão, Poderes e os cursos da trilha), o convite para uma
  Maestria que já abriu e "Todos os cursos e seus acessos".
- ⚠️ **A trava do mapa voltou (pedido dela, 26/10/2026):** posto não alcançado fica em preto e
  branco, com o cadeado, e NÃO é link; `/cursos/trilha/<nível>` dele mostra "Esta parte do mapa
  ainda está bloqueada" (`KidsCreatorPost`). A régua é `creatorStageOpen` do member-shell: o
  posto atual, os concluídos ou conquistados e o posto em que o servidor já abriu um curso (compra
  avulsa, presente, acesso preservado). A Lenda segue a mesma régua e, alcançada, leva às
  Maestrias. A equipe não passa por aqui: a prévia dela (`isKidsStaffPreview`) segue com tudo
  aberto.
- **`/cursos/trilha/[level]`** (`KidsCreatorTrail`): medalhão, a faixa "Para virar X", cursos da
  trilha, missão, Poderes (6 e "Ver todos"), extras e o cartão do próximo nível com as ferramentas
  reais (`curriculumTrailCapabilities` em `lib/journey-rewards.ts`, de `advances[i].capabilities`).
  Trilha ainda não alcançada: o recado "Esta parte do mapa ainda está bloqueada" (ver a trava
  abaixo); a que abriu só por um curso avulso mostra o desenho com "A trilha inteira abre quando
  você chegar a X".
- **Maestrias**: `KidsMasteryHub` ("Escolha no que quer ficar craque") e `KidsMasteryArea`. Cada
  nível é um `HeadingDisclosure` do `@sistemazero/ui` (o `<h2>` com o botão de abrir dentro): no
  `<summary>` o título sumia da lista de títulos do leitor de tela. O nível atual nasce aberto.
- **Página do curso (31/10/2026):** o botão de voltar à trilha e o título precedem os módulos e
  as aulas. Sem cartão contextual e sem outro botão para ver a trilha. O aviso de publicação
  pendente continua aparecendo quando necessário.
- **Início, perfil, pais, Criar e celebração**: `creator-journey-card` com as pílulas,
  `journey-timeline` (escada de postos), `child-progress` (pílulas), `StudioModes` em Criar e a
  celebração de nível com "A Trilha X abriu".
- Testes: `tests/creator-journey-screens.test.tsx` (componentes reais) e os guardas de texto.

## Currículo comum da Jornada do Criador (25/10/2026)

Se `KidsJourneyView.curriculum` existir, os postos e Maestrias seguem essa projeção do Members.
Notas históricas abaixo sobre 49 posições, curso de entrada único, extra por matrícula e Mural
obrigatório aplicam-se somente a políticas sem `curriculum`. Não calcular novos acessos no cliente.

- `/cursos` e `/cursos/trilha/[level]` usam `creator-curriculum-page.tsx` e as peças de
  `components/kids/creator-journey/` (seção de 26/10/2026 acima), com KidsBand, Baloo/Nunito,
  medalhões e as cores fixas dos postos.
- Ordem: base 2D, base 3D; o par abre missão, poderes e extras. Avançar pede as duas bases,
  missão em 2D/3D e 1 poder aplicado na Faísca, 2 nos demais. Extras e Mural são opcionais.
  Cada curso completo libera seus blocos. `course-badge`, retorno do curso, home, perfil,
  Criar, celebração da aula e acompanhamento dos pais respeitam esse contrato.
- `/maestrias` apresenta seis áreas de jogos; `/maestrias/[areaId]` mostra três níveis em
  acordeões, requisitos, critérios e envio de versão salva. A equipe avalia `evidenceId`; a UI
  nunca manda código arbitrário como prova e nunca concede selo por vídeos ou conversão de editor.
- Compras específicas ativas de Farol/Cadê, presentes e acessos preservados vêm como
  `accessReason`. Uma abertura comercial não concede posto nem conclui outro curso.
- Curso em preparação tem título e estado honesto, sem CTA de aula. Falha de leitura não vira
  Faísca ou progresso vazio. Preview de equipe não simula aluno.
  Cursos de Maestria bloqueados usam o vínculo do DTO para indicar o nível e abrir sua área;
  catálogo, curso e aula não substituem esse requisito por um curso-base de posto.
- QA: `tests/creator-journey-screens.test.tsx`, `member-shell/tests/creator-journey-ui.test.tsx`,
  regressões `journey-canonical-*` e
  `community/playwright.creator-journey.config.ts`. A prévia local comum usa componentes/CSS reais
  e dados do seed em memória, sem serviços ou dados de alunos.

> **Linguagem vigente (21/10/2026; módulo em 23/10/2026):** a criança lê a mesma linguagem da
> comunidade adulta, curso → módulo → aula → parte, e quem recebe e responde é a equipe. A regra
> está em §"Curso, módulo, aula e parte nas duas comunidades" e nas Diretrizes Pedagógicas, seção 6.
> De 06/10 a 21/10/2026 a área da criança usou o vocabulário da aventura (aventura, fase, Mundo,
> Mapa da Aventura). Nos registros datados abaixo, "fase" e "aventura" costumam ser o nome daquela
> época para aula e curso; os rótulos de tela de hoje estão no `COMMON_LESSON_COPY` do member-shell.

## Jornada canônica (implementação isolada, 19/10/2026)

Mapa, trilha, requisitos, ferramentas e celebrações Kids leem a mesma view de política/earned
do Members. Nomes/ordem dos oito postos são metadata; requisitos e acesso por tier não são
deduzidos do slug. Direito de curso preservado pode abrir aventura antes do rank da trilha,
sem conceder o posto. Requisitos fora da trilha usam resolvedCourseId da mesma captura; null
não cria dívida sobre marco histórico satisfeito. Não fazer outra busca por slot para autorizá-lo.

Unavailable/initializing são estados explícitos, sem default Faísca, coleção vazia de conquistas
ou promessa de ferramenta fixa. Posto ausente tem metadata neutra. Anúncios usam capacidades
reais e licença; selos de curso e paleta curricular mantêm seu critério próprio. Preview da equipe
é somente leitura, sem posto/earned fictícios ou tarefas para aluno. Preservar gates JS/Python e
projetos existentes. Veja docs/jornada-do-criador.md e os recibos de cada lote antes de alterar
comportamento; a integração e o rollout ainda não estão qualificados.

## A aura do nível voltou (19/10/2026)

Pedido dela, junto com o anel da etapa na comunidade adulta: o `AvatarWithAura` volta a desenhar
o anel na cor do nível (`--level-<slug>`), que tinha saído em 10/09/2026 (as descrições de "sem
anel" mais abaixo são históricas). O anel é uma SOMBRA no próprio avatar (`.kids-aura` +
`.kids-aura-<tamanho>` no `globals.css`): folga clara e o anel, acompanhando a forma do
`className` (o quadrado arredondado do perfil também) sem mudar o tamanho de nada; no vidro do
herói o fio de dentro continua (`.kids-aura.kids-marca-vidro`). Nível desconhecido ou ausente,
sem anel. As telas passam o nível: menu, cartão da jornada na Início, perfil, perfil público,
ranking, liga e os autores do Clube/Mural. No perfil, no menu e no cartão da jornada o nível
também vem escrito (`LevelBadge`); nas listas a aura só ajuda a reconhecer de longe. No herói azul
um fio claro por fora separa o anel do fundo (o Construtor(a) no tema azul tem a mesma cor do
herói), e o foco do avatar do perfil fica por fora da aura. Teste: `tests/avatar-aura.test.tsx`
e o pódio em `tests/ranking-hub.test.tsx`.

## Objetivos da parte (18/10/2026)

[`docs/plans/2026-10-18-objetivos-do-estudio.md`](../../docs/plans/2026-10-18-objetivos-do-estudio.md). O cartão é do member-shell (ver lá); aqui ele veste a pele da casa pelos ganchos
`sz-lesson-objectives*` no `globals.css` (os 6 temas do perfil pelos tokens semânticos) e o
vocabulário vem do `KIDS_LESSON_COPY` (`verificacao.*`: "Desafio extra", "+5 XP", "você mexeu no
projeto depois de verificar"). O `STUDIO_GATE_NOT_PASSED` e a nota mínima do Estúdio SAÍRAM: o
toast de conclusão não trata mais esse código. Testes: `tests/section-objectives-card.test.tsx`.

## Oficinas ao vivo: conquistas, troféu e missão (14/10/2026)

Lockstep dos cursos ao vivo (regras no CLAUDE.md do members): `BADGE_INFO` ganhou
`live-first-encounter` ("Primeiro encontro ao vivo", `Radio`) e `live-course-complete` ("Oficina
completa", `Award`), no tom verde do Clube (`badgeTone` pelo prefixo `live-`); o quarto ganhou
`trofeu-oficina-completa` ("Troféu da Oficina", telinha de transmissão dourada com o ponto
vermelho em `furniture-models.tsx`), em `ROOM_ITEM_INFO`/`TROPHY_HINT`/`TROPHY_BADGE_SLUGS`; e o
painel de missões nomeia o goal `live_encounter` ("Participe de um encontro ao vivo"). As duas
conquistas e o troféu só chegam aqui DEPOIS de ganhos (o members não os lista travados: as
oficinas não se divulgam fora delas). `tests/room-trophy-models.test.ts` reprova troféu sem
modelo próprio (a caixa neutra), além do `badge-conformance` e do `catalog-conformance` do
members.

## Início: "Seu encontro é hoje" (23/10/2026)

No celular "Oficinas" é `desktopOnly` na barra de abas, e a criança com encontro não tinha caminho até
a sala. A Início lê no servidor o encontro de hoje (`loadLiveTodayReadonly` do member-shell, no mesmo
`Promise.all`) e mostra o `LiveTodayCard` (`components/kids/live-today-card.tsx`) logo depois da
saudação, SÓ para quem tem encontro hoje (sem ele, a Início fica como era). Entrada por `<a>`
(navegação completa: a sala libera a câmera pelos cabeçalhos dela); no celular o cartão avisa que
criar junto é pelo computador. A barra de abas não mudou.

## A sala da oficina ao vivo é a fase com a transmissão (cursos ao vivo, 14/10/2026)

A oficina virou um CURSO ao vivo e a sala é o layout da fase gravada (o desenho e as regras estão
no CLAUDE.md do member-shell, §"Cursos ao vivo"). Aqui moram a página e a pele:

- **`/oficinas/aulas/[id]`**: a página (servidor) lê o perfil (marca d'água, fala, rascunho na
  conta) e monta o `LiveRoomClient` (`live-room-client.tsx`), que passa ao `LiveClassroom` o slot
  da fase: o `LessonSections` do Kids (`kids`, `immersive`, `KidsLessonBlocks`) com o
  `LessonPlayerProvider` de sempre, a transmissão em `stage`, as partes conduzidas em
  `sectionControl` e `liveWorkspace` com `publishToMural: true` (o bloco Estúdio é o projeto ao
  vivo e publica no Mural). "Concluir aula" usa a mesma rota da aula gravada (XP, foguinho e missões
  pela mesma régua) e avisa por toast ("Aula concluída!"), sem a celebração que navegaria por `<Link>`.
  ⚠️⚠️ Nada aqui chama `router.refresh()`: atualizar a fase é RELER o JSON (`useLiveLesson`), senão
  um deploy recarregaria a página e derrubaria a chamada.
- **Primeiro quadro e espera**: a página lê a sala e a fase no servidor (`loadLiveRoomInitial` do
  member-shell, só leitura) e passa `initialRoom`/`initialLesson`: entrar não mostra "Abrindo…" nem
  esqueleto. Fase ainda fechada para a vaga (`LIVE_LESSON_CLOSED`) vira `LiveLessonClosed` (espera
  gentil que abre sozinha), nunca erro. Os números de desempenho estão no CLAUDE.md do member-shell.
- **`MainContainer`**: a sala (`isLiveRoomPath`, `lib/lesson-path.ts`) entra no regime da AULA
  (`kids-aula`: o céu, as cartas e a reserva do rodapé), não no das faixas.
- **`globals.css`** (fora de camada, junto do rodapé da aula): `--sz-lesson-stage-top` (4rem no
  celular, abaixo da barra do topo; 0.75rem a partir do md), a barra da chamada
  (`.sz-live-controls`) acima do rodapé da aula (no celular, acima também da barra de abas) e a
  reserva das duas no `<main>` (`--sz-lesson-nav-height` + `--sz-live-bar-height`), e o céu em
  volta da transmissão fixa (os cantos redondos deixariam ver o texto passando por trás).
- **Oficinas** (`/oficinas`): a mesma `LiveCatalog`, agora com "Suas oficinas" (as turmas de
  curso ao vivo da criança); nenhuma outra tela divulga os cursos ao vivo. Área dos pais: igual.
- `next.config.ts` não mudou: a rota da sala já tinha câmera, microfone, tela e o `frame-src` do R2
  (a entrada e a saída são por `<a>`, navegação completa).
- Testes: `tests/live-lesson-room.test.tsx` (o `LessonSections` com a transmissão e as partes
  conduzidas, o flutuante, os controles da professora e os cartões),
  `tests/live-classroom-slot.test.ts` (o `LiveClassroom` pelo slot, em processo próprio:
  `tests/fixtures/live-classroom-slot.tsx`). O `live-learning.test.tsx` saiu com as etapas.
- **Ensaio visual** (fora do git): `tmp/sala-visual/` (`bun tmp/sala-visual/server.ts`, dados de
  mentira e a câmera falsa do Chromium; `playwright test --config tmp/sala-visual/playwright.config.ts`
  tira as fotos em 1366×768, 1920×1080 e 390×844 em `tmp/sala-visual/fotos`; `SPEC='perf\.spec'`
  mede renders, tempo até a transmissão e deslocamento de layout, com contadores embrulhando o
  Estúdio, o `LessonSections` e o palco; `SPEC='pulos\.spec'` diz de onde vem cada deslocamento).

## Falar em vez de escrever (14/10/2026)

A criança fala a mensagem para a equipe e confere o texto antes de enviar; a voz não é guardada.
A lógica mora no member-shell (ver a seção de lá); aqui moram a porta e o lado dos pais.

- **Porta:** shim `app/api/voice/transcribe/route.ts` (`shell.routes.voiceTranscribe`, dentro do
  matcher). `next.config.ts`: `microphone=(self)` na política GERAL (o cabeçalho vale para o
  primeiro documento e a navegação do Next o mantém, então por rota não funcionaria para quem
  chega por um link); a câmera segue `()` na política geral (o lote das oficinas ao vivo abre a
  câmera só na rota da sala dele).
- **Railway:** `VOICE_INPUT_ENABLED` está em `.railway/variables.ts`, e a regra da casa é CRIAR a
  variável no painel ANTES de o nome chegar à lista (o portão recusa mudança em variável). Crie
  `VOICE_INPUT_ENABLED=false` em staging e produção antes do merge; ligar é trocar o valor.
- **Voz para recados (24/12/2026).** Em Minha família → criança → Autorizações, o responsável
  decide por perfil. O Auth lê o consentimento vigente `voice_messages` de plataforma e devolve
  `voiceMessagesEnabled` em `/auth/me`. O Kids usa `messageVoiceFor` em aulas, oficinas, ajuda e
  respostas à equipe. Só na sessão de estudante, sem suporte, com o serviço habilitado. A rota
  confere a autorização novamente antes de transcrever. A criança pode editar o texto e escolhe
  quando enviar. Não autoriza relatos protegidos, ditado pessoal nem falas de personagens.
- **Nos perfis legados**, a escolha `voiceInputEnabled` nasce desligada (a Política promete a opção mais
  protetiva por padrão): caixa "Falar em vez de escrever (recomendado)" no `ProfileForm`, logo
  abaixo do perfil público, dizendo quem vê o quê (só a equipe lê o texto; a gravação não fica
  guardada pela Empresa, e a fala vai a um serviço fora do Brasil: é o consentimento para a
  transferência; link para a Política ao lado). O perfil público diz agora "nunca na internet
  aberta". O `onSave` virou objeto (`ProfileFormValues`), e o `profile-editor` CONFERE o valor
  devolvido (um auth antigo responderia 200 sem gravar). Ligar exige login recente (o
  `PARENT_REAUTH_REQUIRED` de sempre); desligar é livre. ⚠️ Na CRIAÇÃO com a fala marcada e
  login antigo, o editor cria o perfil SEM a fala e leva à página da criança com
  `?aviso=fala-entrar` (o `child-client` mostra o recado com "Entrar de novo" e apaga o
  parâmetro); antes a recusa levava o formulário inteiro junto. O aviso de servidor antigo na
  criação viaja do mesmo jeito (`?aviso=fala-nao-gravou`): um toast antes de navegar sumia. A página da criança mostra "fala liberada"; o guia dos pais
  (`parentWelcomeSteps({voiceAvailable})`) orienta a ligar; as famílias que já existem veem a
  novidade na Família (`_components/voice-news-card.tsx`, dispensável por navegador).
- **Testes:** `voice-input.test.tsx` (o gravador e o botão com o microfone de mentira de
  `tests/helpers/fake-microphone.ts`: a espera do envio, o emoji no contexto, o medidor parado do
  iPhone, a interrupção, o cancelar e a caixa cheia), `voice-parents.test.tsx` (formulário,
  criação com login antigo, guia, novidade e a `Permissions-Policy`), `recados-voice.test.tsx` e o caso da fala em `lesson-sections.test.tsx`
  (a dúvida falada chega com `spoken: true`).

## Acesso infantil por aparelho (10/10/2026)

A implementação de entrada Kids passa a usar sessões discriminadas `kids.kind`: responsável em `/pais`, criança em `/login/aluno` e `/perfis`. `/login` escolhe o público. O login adulto exige senha ou OTP próprio e não autoriza perfis implicitamente. Cada autorização pertence a um perfil e navegador; o cookie HttpOnly do aparelho é separado da sessão ativa. Os endpoints antigos de seleção/saída de perfil do Kids retornam 410 para a família. A seleção aceita exclusivamente sessões de suporte autenticadas (`act`), sem criar autorização de aparelho; `/perfis` mostra um seletor separado nesse contexto. As descrições antigas do portão de senha e da grade mista de perfis neste documento são históricas.

Especificação e evidências: `docs/plans/2026-10-10-acesso-infantil-design.md`, `docs/superpowers/plans/2026-10-10-acesso-infantil.md` e `docs/qa/2026-10-10-acesso-infantil.md`, na raiz do monorepo.

No navegador, chamadas Kids a `/api/` usam `sessionFetch`, que transporta a identidade do documento em `x-sz-session`. O backend compara essa prova à sessão autenticada antes das mutações; mudar um cookie em outra aba não pode salvar criações sob outro perfil. Não substituir por `fetch` nativo nas operações autenticadas. `GET /api/study/session` é a exceção intencional para detectar mudanças.

Os rótulos da entrada não falam a língua da escola (10/10/2026, antes da produção, decisão da dona): a criança clica em **Eu sou criador(a)** (ícone `Sparkles`; era "Eu sou aluno" com o chapéu de formatura) e o responsável em **Ir para a área da criança** (era "Ir para a área do aluno"). As exceções do guarda `copy-vocabulario` para esses rótulos SAÍRAM; o e-mail de acesso (messaging), o de boas-vindas (funil) e os tutoriais do Como fazer citam os nomes novos. A rota segue `/login/aluno` (URL é por dentro).

O tutorial dos pais usa v3, o tutorial infantil conserva v2. O código da criança não é o OTP enviado ao e-mail do responsável. Ajuda de entrada fica disponível sem login em `/ajuda/entrar`.

Telas, revisão de 10/10/2026: toda falha de `studyRequest` passa por `studyErrorMessage` (só a frase de um `StudyRequestError` vai à tela; rede, tempo esgotado, HTML e 5xx viram "Não conseguimos conectar agora…"). Rótulos: "Código de acesso" é o da criança, "Código enviado ao seu e-mail" é o OTP do responsável. `/login` e `/perfis` mandam sessão de responsável para `/pais`; `/login` com sessão de aluno vai à área da criança. Destinos de entrada moram em `lib/entry-destination.ts` (o `next` adulto é respeitado; link de fase vira `/pais?aluno=`). A área dos pais lê as autorizações de cada criança no servidor (`server/family-access.ts`): o guia v3, o evento `access_prepared` e os avisos "Vence em breve"/"Vencido" seguem o estado real da família (`lib/study-access-view.ts`, cuja prévia de data é espelho do Auth travado em `tests/study-access-view.test.ts`). A criança não remove acessos do aparelho; isso é do responsável. A troca segura para a criança é o `StudentAreaButton`, nunca um link para `/perfis`.

## Área dos pais redesenhada + cursos para pais (14/11/2026)

Proposta aprovada no Canvas (artifact `KaXaNyGugcbxPLy1GUVZdi`, v2). ⚠️ Partes da seção de
11/10/2026 abaixo ficaram históricas: a barra do topo, a página Acompanhamento e a edição em
página própria.

- **Moldura:** `_components/parent-shell.tsx` virou MENU LATERAL escuro (`aside.kids-menu` dentro
  de `.kids-shell-row`, o visual do `AppSidebar`): Início (`/pais`), Família (`/pais/familia`, com
  os filhos lidos de `/api/profiles`), Cursos para pais (`/pais/cursos`), Oficinas ao vivo, Conta e
  Ajuda; no pé, "Ir para a área da criança", Trocar senha e Sair. No celular, barra no alto e barra
  embaixo (Início, Família, Cursos, Oficinas, Mais). `variant="lesson"` é o regime de aula.
  A foto do avatar de cada filho no menu vem de `GET /api/parents/avatares` (desde 21/11/2026,
  `shell.routes.familyAvatars` atrás de `requireParentGateAccountOnly`): até então o menu passava
  `avatarUrl={null}` e só mostrava a inicial, enquanto o Início e a Família, que leem as fotos no
  servidor (`listAvatarsByProfileIdsReadonly`), mostravam o rosto. Sem foto (ou se a leitura
  falhar) fica a inicial. Teste: `tests/parent-shell-avatars.test.tsx`.
- **Início** (`parents-client.tsx`): guia v3, aviso `?aluno=`, novidade da fala, "Precisa da sua
  atenção", "Seus filhos esta semana" (`ChildSummaryRow`), "Seu curso" e créditos.
- **Família** (`familia/`): os `ChildCard` (botão principal "Ver a página de X"; "Acesso nos
  aparelhos" vai a `?aba=aparelhos`), "Adicionar filho(a)" e o `ArquipelagoLimitCard`, que agora é
  SÓ as regras da família (tempo de jogo, permissões, convites).
- **Página do filho:** abas Progresso (padrão, sem `?aba`), Aparelhos, No jogo
  (`arquipelago-do-filho.tsx`: a semana DELE + minijogos) e Perfil (`ProfileEditor embedded`). Os
  painéis ficam montados. `/pais/crianca/<id>/editar` foi APAGADA (nada apontava para ela).
  `/pais/acompanhamento` só redireciona ao Progresso (`?crianca=` ou o primeiro filho) e vive
  apenas para os e-mails enviados antes do redesenho: o resumo da semana e o lembrete de 7 dias
  (members) e o `/responsavel` hoje apontam para `/pais/familia`. Pode sair alguns meses depois.
- **Cursos para pais:** curso Kids com `learner: 'parents'` (members). `/pais/cursos` (catálogo +
  progresso por `listParentCatalog`/`listParentCourses`), `/pais/cursos/<slug>` (formato da página
  do adulto; fechado = "Como liberar este curso") e `/pais/cursos/<slug>/aulas/<id>`: o MESMO
  `LessonPlayer` da criança com `courseBasePath="/pais/cursos"` e `helpThreadPath`, dentro de
  `ParentLessonFrame` (FocusMode, LessonCompletionRefresh, KidsLessonCopy). A dúvida da aula
  aparece em Ajuda › "Suas dúvidas sobre os cursos" (`/pais/ajuda/duvidas/<id>`).
- ⚠️ `parentCourseHref`/`childHref` moram em `parent-routes.ts` (sem `'use client'`): função
  exportada de módulo de cliente não pode ser chamada em Server Component.

## A área dos pais com páginas próprias (11/10/2026)

Pedido dela, como diretor de arte: a área dos pais estava muito abaixo da área da criança, e o
"Preciso de ajuda" do acesso levava à ajuda do LOGIN, sem caminho de volta. Hoje cada assunto tem
endereço, e a barra (`_components/parent-shell.tsx`) fica no alto de todas as páginas:
**Família** (`/pais`), **Acompanhamento** (`/pais/acompanhamento`), **Conta** (`/pais/conta`) e
**Ajuda** (`/pais/ajuda`, com o atendimento em `/pais/ajuda/atendimento`). Cada criança tem a sua
página (`/pais/crianca/<id>`, abas "Acesso nos aparelhos" e "Progresso", `?aba=progresso`), e
criar/editar perfil também (`/pais/nova-crianca`, `/pais/crianca/<id>/editar`). Rotas e rótulos
moram em `app/pais/parent-routes.ts`; as peças visuais (título, seção, chip de situação, ladrilho
de número, menu ⋯ acessível) em `app/pais/_components/parent-ui.tsx`.

- **Família:** "Precisa da sua atenção" (sem aparelho, vencendo em até 7 dias, vencido;
  `attention-list.tsx`) vem primeiro, depois "Suas crianças" (`child-card.tsx`, grade centrada) e o
  cartão tracejado de adicionar com "N de M perfis do seu plano". `?child=<id>` redireciona para a
  página da criança.
- **O guia v3 dos pais** abre na Família quando há um passo a fazer. No passo "access" ele leva
  direto à página da primeira criança sem aparelho ("Preparar o acesso de X"), e o "sem aparelho"
  sai do "Precisa da sua atenção" enquanto ele está aberto (seria o mesmo pedido duas vezes). O
  acesso é preparado na página da criança (`child-client.tsx` registra `access_prepared` ali); quem
  começou o guia e volta à Família com o acesso pronto lê "O acesso está preparado", com o que fazer
  agora, até clicar em "Entendi" (`tour_completed`). Salvar uma criança nova abre a página dela.
  ⚠️ `welcome_opened` conta UMA vez por conta e navegador (a marca `welcome-seen`): o guia
  acompanha a família por várias páginas e contava a cada volta à Família.
- **A grade "Quem vai criar hoje?" (11/10/2026, pedido dela como diretor de arte):** `/perfis` usa
  a MESMA moldura da entrada pelo login (`AuthSplitShell`: logo + painel da marca); antes ela
  boiava sem logo num chão vazio. Na escolha de perfil o título e a frase ficam no eixo do meio
  (com um perfil só o cartão nasce centrado e o título à esquerda o deixava torto); o formulário
  do código segue alinhado à esquerda. No cartão, a ação vem logo depois do nome, em pílula
  ("Entrar" na cor de ação, "Pedir código" em cinza), e os avisos ("Último perfil usado", acesso
  encerrado, prazo) vêm embaixo: as ações dos cartões vizinhos ficam na mesma altura. Os
  cartões têm a mesma altura (`h-full`). "Tenho um código" é botão de contorno.
- **O convite "amplie o seu acesso" (11/10/2026, pedido dela):** só aparece quando a Comunidade
  AUMENTA o limite (`comunidadeRaisesLimit`: teto da família abaixo de `COMUNIDADE_MAX_PROFILES`,
  o `maxProfiles: 2` das duas ofertas do catálogo, travado contra o seed em
  `tests/profile-allowance.test.ts`). O teto da conta é o MAIOR entre as matrículas, nunca a soma:
  o assinante no limite lia o convite para comprar o que já tem. No teto da Comunidade a frase
  manda ao Atendimento (`PARENT_SUPPORT_HREF`).
- **Conta:** "Minhas compras" (assinatura + histórico), créditos do Zappy e do Pensa, senha e o cartão de embaixador
  (`#embaixador`). ⚠️ O título "Minhas compras" é load-bearing: os Termos de Uso e as páginas de
  venda dizem que o cancelamento fica ali. Renomear exige mudar os Termos (versão nova).
- **Endereços antigos:** `/responsavel` → `/pais/familia` (desde 14/11/2026) e `/responsavel/ajuda` →
  `/pais/ajuda/atendimento` (redirecionamentos, para e-mails já enviados). Os serviços apontam
  direto para as páginas novas: o resumo da semana (members) para a Família, a falha de
  cobrança (funil) para a Conta, a resposta do atendimento (helpdesk) para o atendimento, o
  convite de embaixador (funil) para `/pais/conta#embaixador`.
- `PurchasesView`, `ChildrenDashboard`, `ParentSupportCard` e `ParentAreaBack` não existem mais;
  as descrições deles nas seções abaixo são históricas. Testes: `tests/parents-area.test.tsx`,
  `tests/parent-surfaces.test.tsx` e o painel de aparelhos em `tests/study-entry.test.tsx`.
- **A fase do link (`?aluno=`) viaja até a criança:** `childHref(id, aba, aluno)`, `familyHref`
  e `studentEntryFor` (`parent-routes.ts`). Sem isso, quem chegava por um link de fase preparava o
  aparelho na página da criança e o "Ir para a área da criança" abria a área, não a fase.
- **Página da criança:** abas no padrão do ARIA (setas, Home/End, `tabIndex` móvel) e os DOIS
  painéis montados (o inativo com `hidden`): trocar de aba desmontava o painel de aparelhos e
  apagava o código gerado. O Acompanhamento escolhe a criança por botões com `aria-pressed` (é
  um seletor, não abas) e o interruptor do resumo semanal aparece em TODO estado (`ChildProgress`
  com `aside`), porque o e-mail manda desligá-lo ali.
- **Menu ⋯ (`OptionsMenu`):** setas/Home/End, fecha quando o foco sai, e escolher um item devolve
  o foco ao botão ANTES da ação (o diálogo aberto por ela guarda quem tinha o foco).
- ⚠️ **Classe de botão usada num Server Component vem de `_components/parent-actions.ts`**, nunca
  do `parent-ui.tsx` (`'use client'`): ali todo export vira referência de cliente e a string
  chegava ao `className` como o código de uma função (a Ajuda é Server Component).
- **Celular:** a barra do topo cabe em 320px (logo menor, `HEADER_ACTION`, "Abrindo…" curto, a
  setinha do menu some abaixo de 360px). As fotos do Chrome sem janela não descem de ~500px:
  meça numa moldura (`/__moldura?w=360&tela=…` do ensaio, `bash tmp/pais/foto-m.sh`).
- **Prazo curto não pede renovação (`grantState`):** com a data de criação (o Auth manda
  `createdAt` desde 11/10/2026), "Somente hoje" nunca vira "Vence em breve", o de 7 dias só no
  último dia, e os longos na última semana. Sem a data, a régua de 7 dias de sempre.
- Conferência visual sem login: `tmp/pais/` (fora do git) monta as telas com dados de mentira
  (`bun tmp/pais/serve.ts`, porta 5310; `bash tmp/pais/foto.sh <tela> <largura> <altura>`).

## A atualização da aula espera a atividade ampliada (11/10/2026)

O `lesson-player-client` liga `refreshAfterLearning/Quiz/Studio` ao `useLessonRefresh` do
member-shell (junta pedidos e espera a atividade ampliada fechar; ver o CLAUDE.md de lá), e o
refresh do "Concluir aula" espera a celebração fechar OU a rota mudar (ela já mostra o retrato da
resposta, e um build novo no servidor transformaria o refresh em recarregamento). Quem guarda
esse pedido é o `LessonCompletionRefreshProvider`, no layout `(app)`, isolado por sessão: a
navegação do Next preserva o layout com XP, moedas e ferramentas, e só trocar a página não
atualiza esses dados. A pendência sobrevive à desmontagem da aula e é consumida uma vez; fechar
a celebração para ficar na fase também a consome. Não encadear `push` e `refresh` na página que
está saindo, nem prender o pedido ao timer dela. O fechamento da
`MuralCelebration` (`kids-lesson-blocks.tsx`) passa pelo mesmo agendador. Testes:
`tests/lesson-refresh.test.tsx`, `tests/lesson-completion-refresh.test.tsx` (player real, navegação,
fechamento, recusa e troca de perfil) e o jogo pronto em `tests/project-play-save.test.tsx`.

## Rascunho da fase guardado na conta (10/10/2026)

A implementação do contrato `LessonDraftCloud` do member-shell (ver o CLAUDE.md de lá) mora em
**`src/lib/lesson-draft-cloud.ts`**: duas filas `createCreationsCloud` (Estúdio 2 s, Pinta 1,5 s),
marcas `sz:creations-synced:lesson-<tipo>:<perfil>` (`createStoredSyncedMarks`) e
`lessonDraftCloudFor(viewerId)`, UMA nuvem por perfil e por aba, que sobrevive à troca de fase.
Base vencida na subida (outro aparelho subiu antes) → o `onConflict` guarda a cópia da conta como a
"outra versão", adota a revisão dela e sobe a daqui de novo.

- `lib/creations-cloud.ts` ganhou `peek` (o bilhete sem baixar o blob), `fingerprint` na reserva,
  `contentFingerprint` e `serverNow`; `canonicalJson`/`sha256Hex` vêm do core (reexportados). ⚠️
  Fila falsa de teste precisa de `peek` e `confirm` (molda/pinta/studio cloud tests).
- `lib/studio-cloud.ts`: `resolveStudioCloudDocument(baixado, assetsLocais | () => Promise)`
  (a função adia a leitura dos assets locais).
- `lesson-player-client.tsx` cria a nuvem por perfil e usa `withSavedDrafts` antes de concluir,
  com `confirm` = os blocos das partes com "envio em dia" da parte de agora até o fim
  (`upToDateWorkspaceIds`). Só esses EXIGEM a conta; os outros sobem em tentativa (4 s) e nunca
  seguram a criança. `confirm(itemId)` espera AQUELE item (acorda a cada passo da fila, não a fila
  inteira), acompanha o backup/reenvio de conflitos, pula o debounce sem acordar o backoff e rejeita
  timeout ou falha terminal com o `code` do servidor; `flush`/`flushAll` seguem melhor esforço.
  `lessonDraftCloudFor` descarta a fila do perfil anterior ao trocar de perfil na aba. O conflito
  na subida passa `{firstContact}` ao bloco (marca ausente) e respeita o `adopted` dele (marca a
  revisão da conta e não sobe de novo). Na fila (`creations-cloud.ts`, vale para as criações livres
  também) quem vai tentar de novo (rede, 429, 5xx) passa para o FIM: um item preso não segura os
  outros nem vence o `confirm` de outro bloco. A página da aula (`page.tsx`) liga só
  com `LESSON_DRAFTS_ENABLED`, sessão com id e fora do suporte
  somente leitura.
- **Selo por bloco e página desatualizada (11/10/2026):** `creations-cloud.ts` ganhou
  `getItemState(itemId)` (`{status, lastError, code}`: `idle` antes de o item entrar na fila nesta
  página, `saving`/`offline` com ele pendente ou em conflito, `error` com a falha dele, senão
  `saved`) e `subscribeItems` (avisa a cada passo da fila e a cada enfileirar). O canal da fase usa
  os dois no `getState(blockId)`/`subscribe`. Um conflito cujo `onStale` falha com
  `code: 'CREATION_CLIENT_OUTDATED'` vira essa falha (recado `clientOutdated`), e o `enfileirar` do
  canal NÃO enfileira de novo um bloco nesse estado: só a página atualizada resolve. ⚠️ Fila falsa
  de teste precisa de `getItemState`/`subscribeItems` (molda/pinta/studio cloud tests).
- Testes: `tests/lesson-draft-cloud.test.ts`, `molda-conformance.test.ts` (os CINCO tipos e a
  migration 0100), `copy-vocabulario.test.ts`.

## Recados iniciados pelo professor e ajuda — 11/09/2026

Avisos individuais/coletivos chegam em conversas privadas no mesmo Recados. O sino usa
`useTeacherUnread` compartilhado e atualiza após leitura/resposta, navegação e retorno à janela.
Pedido de ajuda na aula oferece Ver conversa; a conversa usa `TeacherLessonLink` para voltar à seção
acessível pelo hash. Objetivos práticos exibem resultados individuais vindos do servidor. Contratos
e evidências de validação: [plano](../../docs/plans/2026-09-11-kids-recados-progresso-implementacao.md).

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Next.js, React, Tailwind,
> jose, Zod, etc.). Para **pesquisa/exploração**, use o **MCP do Octocode**.

Plataforma de cursos **KIDS/infanto-juvenil (8–13 anos)** do Sistema Zero — segundo app de área
do aluno, irmão do [`@sistemazero/familia`](../familia/CLAUDE.md). Next.js 16 + React 19 +
Tailwind v4, porta **3008**. Visual "estilo Duolingo" (redesign 06/2026) que desde 11/09/2026
veste a **PALETA DO PEN** (as telas-modelo dela): um fundo só por página, o menu como âncora
ESCURA, a cor de ação AZUL `#1B5CF3` e dois temas, **Padrão** e **Pink** (não existe mais
claro/escuro), com o 3D do Brilliant nos botões e cartões clicáveis. Ver
§"Tema: a paleta do Pen" logo abaixo. ⚠️ Os
tokens `--brand-lime`/`--brand-cyan`/`--kids-lime`/`--kids-cyan` mantêm os NOMES históricos com
VALORES novos (lime→laranja, cyan→azul) — **trocar valor é ok, RENOMEAR é proibido** (ui e
member-shell consomem os nomes; idem `--primary`, `.brand-gradient-text`, `.sz-progress`,
`button.bg-primary…`). Radius 1rem,
fontes **Baloo 2** (display) + **Nunito** (corpo) + Geist Mono (código), microinterações
`kid-pop`/`kid-wiggle`/`kid-float` com
`prefers-reduced-motion` global. **Layout próprio (≠ community)**: sidebar fixa no desktop + top
bar/tab bar no mobile (`app-sidebar.tsx`/`mobile-nav.tsx`).

⭐⭐ **Nav: cinco seções, e as três com destinos por dentro ABREM em vez de navegar (09/2026).**
⭐ **O item da Jornada chama "Cursos" desde a unificação de 21/10/2026**, o mesmo nome da comunidade
adulta, em par com o "Criar" (o caminho guiado × a criação livre); a página `/cursos` é "Cursos da
Jornada do Criador" e todo o "sua jornada" de dentro fica. Histórico: "Aprender" desde 03/10 e
"Explorar" de 06/10 a 21/10/2026, junto com o vocabulário da aventura. Trava: `tests/copy-jornada.test.ts`
(a lista exata dos rótulos do menu e o título da página). Os tutoriais do "Como
fazer" e os prints acompanham (a lista de 06/10 está em `docs/como-fazer/PRINTS-A-REFAZER-2026-10-06.md`,
a de 20/10 em `docs/como-fazer/PRINTS-2026-10-20.md`).
`NAV_ITEMS` tem Início, Cursos, Oficinas (só no computador, `desktopOnly`), Criar, Comunidade e Meu
espaço; `MOBILE_NAV_ITEMS` é a mesma lista sem as Oficinas. Criar, Comunidade e Meu espaço têm
**`children`**, e é isso que o menu desenha: no computador um `<details>` controlado
(o padrão nativo do "Minhas ferramentas"), no celular uma **gaveta** sobre a barra de abas
(`useModalA11y`, o mesmo das celebrações). O agrupamento de 07/09 tinha deixado as ferramentas a
dois cliques e uma página no meio, e as crianças reclamaram do caminho no vaivém Estúdio↔Pinta.
- ⚠️ **Só UM grupo aberto, e por padrão o da PÁGINA ATUAL** (`openGroupFor`): entrar no Estúdio já
  deixa o Criar aberto, então o Pinta fica a UM clique. A escolha da criança vale até a próxima
  navegação, quando o menu volta a refletir onde ela está.
- ⚠️ **O clique no nome do grupo ABRE, não navega** (decisão da dona): a página da seção é o
  primeiro filho ("Minhas criações" → `/criar`, "Nossa turma" → `/comunidade`, "Meu perfil" →
  `/perfil`). Quem esperava navegar paga um clique a mais; o que torna isso aceitável é o grupo da
  página já nascer aberto.
- ⚠️⚠️ **O `match` é DERIVADO dos filhos** (`navMatch`), nunca escrito à mão: o menu é a fonte
  única do mapa e é dele que `backToSection` deriva a setinha. Uma segunda lista de rotas
  envelheceria em silêncio (travado em `tests/nav-back.test.ts`).
- ⚠️⚠️ O `<details>` é CONTROLADO, e o navegador dispara `toggle` **também** quando quem mudou o
  atributo foi o React (o grupo que fecha porque outro abriu). Sem descartar esse eco, abrir o
  segundo grupo zerava a escolha na mesma volta e o clique não abria nada. O happy-dom não
  reproduz isso sozinho: `tests/nav-group.test.tsx` dispara o evento à mão, senão o caso passaria
  com e sem o conserto.
- **Ferramenta que a criança não pode abrir NÃO entra no menu** (o motivo fica na página `/criar`,
  que já a apresenta). A régua é a MESMA da página de destino, `creativeToolAvailability` do core;
  ⚠️ `unavailable` (a consulta falhou) APARECE — fail-open, um soluço de rede não encolhe o menu.
  O dado vem de **`getCreativeTools()`** (`server/creator-journey.ts`, `cache`), que o layout passa
  por prop; o `getCreatorJourney` (com os cursos) ficou só para a `/criar`, porque o `listMyCourses`
  usa `gatewayFetch` e seria caro em toda navegação. Para isso o
  `checkCreativeToolsAccessReadonly` do member-shell ganhou `React.cache` — sem ele o layout e a
  `/estudio` fariam DUAS idas a `/members/access` no mesmo render.
- Os Recados ficam FORA dos filhos da Comunidade (já têm o sino no rodapé do menu) e seguem no
  `inner`. O `/ranking` entrou em `protectedPrefixes`: era a única rota da criança que se defendia
  só no RSC, e agora o menu a oferece direto. **Home (lote UX 07/2026):** o StreakCard MORREU — virou
**`creator-journey-card.tsx`** ("Jornada do Criador": aura + insígnia do rank + `nextLevelHint` +
fogo/XP secundários; placeholder gentil quando a gamificação está fora; a home soma
`getAvatarReadonly()` ao Promise.all p/ a foto da aura). **"Meus cursos" = SÓ LIBERADOS (24/07):**
o grid da home filtra `careerLock?.locked !== true` (superfície de AÇÃO — travados vivem no Mapa
da Jornada) com ordenação ação-primeiro (em andamento → não começados → concluídos) + link "Ver
o mapa da jornada" no título; empty-state defensivo aponta o mapa quando tudo está travado. O
`course-card.tsx` PERDEU os estados de cadeado (foundation/reward/future — só a trilha/catálogo
renderizam trava agora). **Festa no fim do vídeo:** a
auto-conclusão a 90% ARMA a celebração (`deferredCelebrationRef` no lesson-player-client) e o
overlay completo abre no **`onVideoEnded`** (fio novo do member-shell); manual segue igual.
**Cartão do jogo com QR** (`game-card-dialog.tsx`; dep `qrcode` client-side, canvas puro
CSP-safe): botão QrCode no `PlayLinkActions` dos cards do Mural → cartão imprimível (capa +
título + QR do `/jogar/<id>`; imprimir usa `body[data-print='game-card']` + regra `@media print`
no globals.css). **`/estudio` gated pelo RANK:** `studio-full-client` passa
`level`/`allowedModes` derivados da jornada via `resolveStudioTier` (member-shell) ao
`StudioEditor` — o nível decide o MODO do editor; os BLOCOS vêm do currículo (ver a seção
abaixo).
Home com mascote + card-herói "Continuar" (`continue-hero.tsx`), **trilha serpenteante** no detalhe do curso
(`course-trail.tsx` + `trail-layout.ts` puro/testado: módulo = unidade temática
cyan→lime→rosa→verde→gradiente via `unit-theme.ts` (nomes históricos; hoje azul→laranja→rosa→
verde→laranja-gradiente), aula = nó circular; com a **trava sequencial** do curso
(`sequential_lock`, estilo Duolingo) as aulas posteriores vêm `locked` do members → nó com
CADEADO, NÃO clicável (estado `'locked'` em `trail-layout`); a mini-trilha lateral e a página da
aula seguem a mesma regra, e abrir uma aula travada por URL cai no **423** → `KidsLockedLesson`
(recado com mascote); equipe interna ignora a trava. Sem ícone por tipo: a outline não expõe
blocos).

⭐ **Módulo sem aula PUBLICADA não vira unidade (22/08/2026).** O `getMyCourse` do members filtra
as AULAS por `isPublished`, mas o módulo em si continua vindo no outline — então um módulo que a
autora ainda está montando desenhava um banner sozinho, com "0/0 aulas", um baú impossível e nada
embaixo. A régua é **`visibleModules(course)`** (`trail-layout.ts`), usada pela trilha do curso E
pela mini-trilha lateral da página da aula. Numeração ("Unidade N"), tema e o serpenteado saem do
índice do que APARECE, senão um módulo vazio no meio pularia um número na cara da criança. ⚠️ O
filtro é DAQUI, não do members: o backend segue contando e travando pelo outline inteiro, e o
percentual do curso não muda (módulo vazio não tem aula para somar). ⚠️ A comunidade ADULTA
continua como estava — o pedido foi para o kids.

⚠️ **Curso com NENHUMA aula publicada precisa de recado, não de vazio** (achado do full review):
antes os banners dos módulos preenchiam a página; escondendo-os, sobrava capa + barra de progresso
+ um vão mudo, que lê como página quebrada. O `CourseTrail` devolve um recado com o Zappy dormindo
quando `buildTrail` vem vazio.

E **celebração** ao
concluir aula (`lesson-celebration.tsx`: mascote + confete CSS puro + barra antes→depois; o
`complete()` não-silent abre o overlay em vez de navegar; auto-complete a ~90% segue só com
toast). **Mascote Zappy** = o vagalume oficial da marca (`mascot.tsx`, um sprite WebP transparente
1:1 por expressão em `public/zappy/`, expressions happy/celebrating/thinking/sleeping/speaking; `<img>`
server-safe — a className controla o tamanho e herda `kid-float`/`kid-wiggle`/`animate-pulse`).
Desde 15/09/2026 ele também tem uma versão ANIMADA (Rive, com som) em nove pontos escolhidos —
o `<img>` continua sendo o padrão e o chão de queda; ver §"O Zappy animado" abaixo. A
**moeda Zappy** (`zappy-coin.tsx` → `<ZappyCoin>`, WebP em `public/zappy/coin.webp`) substituiu o
ícone genérico `Coins` do lucide nos 6 pontos de saldo/recompensa (streak-widget, missions-panel,
lesson-celebration, room-builder, configurator). **Página de aula kids (2ª rodada
06/2026)**: header de "lição" (voltar em círculo + progresso + chip AULA N DE M), sidebar =
mini-trilha numerada por unidade, e FORKS DE APRESENTAÇÃO dos renderers do member-shell —
`kids-lesson-blocks.tsx` (chips de atividade Assista/Escute/Brinque/Leia o livro/**Crie**/**Conquiste** +
molduras; o bloco **`certificate`** (chip "Conquiste", em qualquer aula) REUSA o `CertificateBlockView`
do member-shell — bloqueado até concluir todas as aulas ANTERIORES (aulas depois não contam), depois
"Emitir" → baixa o PDF (montado sobre a imagem base do curso, ver member-shell); a validação
por QR abre a página PÚBLICA **`/validar/[id]`** (FORA do grupo `(app)`, sem login, `noindex`, igual a
`/jogar` — busca a validação no servidor pelo client público do members). Shims `/api/members/lessons/[lessonId]/
blocks/[blockId]/certificate` (GET estado + POST emitir/baixar) e `/api/certificates/[id]/validate` (público,
no negative-lookahead do matcher do proxy); env `APP_PUBLIC_URL` p/ o QR. O members é o portão (ver
`../members/CLAUDE.md`); PDF/QR/R2 vivem no member-shell.
o bloco **`studio`** (chip "Crie") REUSA o `StudioBlockView` do member-shell — editor embarcado
(altura `h-[36rem] lg:h-[40rem]` desde 09/2026, quando ele passou a dividir a tela com o conteúdo
da seção; mudança no member-shell, vale tb no adulto),
rascunho local, "Enviar meu projeto" (o modal "Enviar o seu projeto?" tem um campo OPCIONAL de recado à equipe; compartilhado do member-shell, vale tb no adulto) + gate de conclusão `STUDIO_GATE_NOT_SUBMITTED` (sem envio)
(o `STUDIO_GATE_NOT_PASSED` da nota mínima saiu em 18/10/2026); o `lesson-player-client`
distingue os dois no toast/botão. O player compartilhado `LessonSections` mostra uma seção por vez e mantém uma instância do editor entre seções, ocultando-a quando não usada. O índice é livre dentro da aula desbloqueada.
Renderizado DENTRO do `LessonPlayerProvider` (precisa do contexto do player). Exige `@sistemazero/studio` em transpilePackages + `@source`
+ `frame-src blob:`;
⚠️ invariantes de segurança COPIADOS do shell: URL canônica de vídeo, sandbox SEM
allow-same-origin, markdown controlado — mexeu na segurança de bloco, replique nos DOIS
renderers) e **`kids-quiz.tsx`
estilo Duolingo** (intro c/ mascote → UMA pergunta por vez c/ segmentos de progresso e cartas
de resposta → correção verde/vermelho no FINAL — o gabarito só chega na resposta do submit,
grading é server-side; cooldown/passingScore preservados; ⚠️ enunciado/opções/explicação são
MARKDOWN — `renderMarkdown` (bloco) no enunciado/explicação e `renderInline` nas opções e no
recap, pois o `<button>` só aceita conteúdo inline; imagens limitadas por `[&_img]:max-h-*`).
**Gamificação REAL implementada
(11/06/2026)** — ver §"Gamificação estilo Duolingo" abaixo; nada fake, estado no members.

## Grade de cartões com a linha incompleta no meio (11/10/2026)

Pedido dela: nas grades de dois ou três cartões por linha, um perfil só ficava encostado à
esquerda, com o lugar do outro vazio. A classe **`.kids-grade-centrada`** (`globals.css`,
`@layer components`) é flex com quebra: cada cartão tem a largura de UMA coluna e a linha que não
enche fica no meio. As colunas e o vão são variáveis trocadas no call site
(`sm:[--grade-colunas:2] lg:[--grade-colunas:3]`, `[--grade-vao:0.75rem]`), porque o vão entra na
conta da largura. Usam: os cartões das crianças da Família (área dos pais), a
escolha de perfil da entrada da criança e da sessão de suporte, os feitos da jornada no Meu perfil
e os jogos do perfil público. ⚠️ Não use `gap-*`/`grid-cols-*` junto: quem manda é a variável.

## As barras de rolagem vestem o tema (13/09/2026)

A rolagem padrão do navegador — a cinza grossa e escura — aparecia em qualquer área que
rolasse, sem relação nenhuma com o tema. O caso que se via primeiro era o **menu da esquerda
numa tela baixa**, com a barra cinza cortando o navy.

⚠️ **A regra é GLOBAL (`*`), não uma classe a pedido.** A `.scrollbar-subtle` existia desde
sempre e estava em SEIS lugares do app inteiro: opt-in não veste uma plataforma. A regra nova
alcança também as **ferramentas embarcadas** (Estúdio, Pinta, Pensa, Molda), que vivem no MESMO
documento e não em iframe.
- Tokens `--rolagem` e `--rolagem-hover` no `:root`, derivados do `--foreground`; polegar com
  borda transparente e `background-clip: padding-box` (afina o traço sem estreitar a ÁREA de
  arrasto, que continua com os 10px que a mão pequena pega).
- **`.kids-menu`** redeclara os dois tokens a partir do `--menu-texto`: o menu é a âncora
  ESCURA e a barra do chão claro sumiria dentro dele. A classe está na raiz do `app-sidebar`,
  na top bar e na gaveta do `mobile-nav`.
- ⚠️ `color-mix` em **`oklab`**, nunca `oklch`: no espaço cilíndrico a interpolação passeia pelo
  matiz e um cinza vira ROSA (foi assim que os embarcados já quebraram uma vez).
- A `.scrollbar-subtle` continua existindo com a MESMA paleta, só mais quieta (some em repouso):
  fica para as áreas densas que já a pediam — a mini-trilha da aula, as fileiras do configurador
  de avatar e as tabelas do `@sistemazero/ui`.

## ⚠️ Classe de componente no `globals.css` vai em `@layer components`

CSS **sem camada vence QUALQUER camada** — inclusive `@layer utilities`, onde moram as
utilitárias do Tailwind. Enquanto `.sz-btn-gradient` ficou solta no arquivo, ela ganhava de
tudo: `sz-btn-gradient h-11 px-6 text-base` renderizava **40px / 18px / 14px**, ou seja, as três
utilitárias eram LETRA MORTA em ~20 CTAs (e os botões ficavam abaixo do alvo de toque de 44px que
o app segue nos demais controles). Não era specificity: as duas são `(0,1,0)` — era a camada.

Agora ela vive em **`@layer components`** e o default virou **44px** (call site sem `h-*` já nasce
acessível). **Regra para este arquivo:** classe que existe para ser ajustada no call site (tamanho,
espaçamento, tipografia) pertence a `@layer components`; deixá-la solta transforma todo `className`
do consumidor em mentira silenciosa. (O `.sz-btn-gradient` do **community adulto** tinha o mesmo
defeito e foi para `@layer components` em 11/09/2026, no `994f2eac`.)

## Tema: a paleta do Pen, temas Padrão e Pink, menu escuro e o 3D do Brilliant (11/09/2026)

Pedido dela, só de design (função, estrutura, textos e imagens iguais): as telas do Pen
(`esboço plataforma.pen`, quadro "★ Paleta") viraram a paleta padrão do kids e da comunidade
adulta. Plano: `~/.claude/plans/eu-estou-mexendo-na-golden-forest.md`. Isto REVOGA três leis
antigas: "cor não muda de valor, só aparece mais", "o fundo não segue o tema, só a tinta" e
"pílulas chapadas, sem sombra dura". Commits: `c04b0bdf` (paleta, temas e chão), `d117ee3b` (menu
escuro e logo) e `52de024f` (3D).

- **A COR é do PERFIL e vem do SERVIDOR (17/09/2026).** O `next-themes` SAIU do kids e do adulto,
  e com ele o `data-tema`, o `ProfileThemeProvider`, o `profile-theme.tsx` e a chave
  `sz:kids:tema-dono`. Hoje: o catálogo de cores mora em `@sistemazero/core/palette` (ids em
  inglês, rótulos em português, `DEFAULT_PALETTE = 'blue'` para TODO o ecossistema), os VALORES são
  gerados em `@sistemazero/ui` (ver o CLAUDE.md de lá) e a cor escolhida chega por
  **`data-sz-palette` no `<html>`**, emitido pelo layout raiz a partir de um espelho em cookie que
  o **proxy do member-shell** hidrata ANTES do render.
  ⚠️⚠️ **É isso que apagou o flash.** O valor do `next-themes` era do APARELHO (localStorage) e a
  preferência é do PERFIL; o script de "no-flash" dele lê um armazenamento que o servidor não
  enxerga, então servidor e cliente nunca podiam concordar no primeiro quadro. As duas cicatrizes
  que existiam por causa disso — o reinício condicional pelo "dono do tema local" e a proibição de
  `setTheme` em dep array — morreram junto com a biblioteca. O dono agora vive DENTRO do valor do
  cookie (`"<dono>.<cor>"`) e quem reconcilia é o servidor.
  ⚠️ Os seis `useTheme()` do kids (Estúdio, Pinta, Pensa, Molda, avatar 3D, Estúdio Pro) calculavam
  uma CONSTANTE (`resolvedTheme` nunca era `'dark'` com `themes=['padrao','pink']`) e viraram
  literais — código morto removido, não mudança de comportamento. Se o eixo claro/escuro voltar,
  volta com atributo e hook próprios.
  ⚠️ O ajuste das cores de ferramenta sob a paleta Rosa foi rechaveado para
  `:root[data-sz-palette="pink"]` no `globals.css`: com o atributo antigo ele viraria código morto
  em silêncio, e o Estúdio voltaria a uma cor que não passa AA sobre o chão rosado.
  O seletor de cor é o `PalettePicker` do member-shell, montado em "Meu perfil" (a entrada
  "Mudar tema" do menu do avatar SAIU: dois lugares escrevendo o mesmo estado foi como o adulto e
  o kids divergiram antes).
- **Tokens:** a fonte CANÔNICA da paleta Pen é
  `packages/ui/src/styles/community-kids-theme.css` (`--sz-community-*`, inclusive o Pink).
  `theme-kids.css` importa essa fonte e preserva os aliases `--sz-kids-*`. O `globals.css` daqui
  mantém somente os aliases históricos `--pen-*`/`--menu-*` para o contrato interno da plataforma.
  O funil kids importa o mesmo `theme-kids.css`; portanto, valor Pen novo ou corrigido nasce no
  arquivo canônico e NUNCA é repetido nos consumidores. É pelos aliases `--sz-kids-*` que a
  paleta chega às quatro ferramentas, cujos escopos claros re-declaram os `--sz-tool-*`.
- ⚠️⚠️ **Identidade × ação.** O azul de IDENTIDADE (`--sz-kids-azul-texto`, `--kids-cyan`, o
  Estúdio, o nível Construtor(a), as unidades e grupos de missão) não muda no Pink; a cor de AÇÃO
  (botão, link, item ativo, "você está aqui") é `--pen-acao` → `--primary` e `--sz-kids-acao`, e
  vira rosa no Pink. As ferramentas leem `--sz-kids-acao` primeiro. No Pink o Estúdio vira o
  verde-azulado `#0E7C86` (o azul dele brigava com o rosa). Cores dos grupos, das oficinas,
  moeda, sucesso e alerta não mudam.
- **Um fundo só:** toda `KidsBand` pinta o chão (`--chao`) e a de fechamento (`lilas`, por
  convenção a última), o chão alternativo (`--chao-alt`). Os tons do tipo `BandTone` ficaram para
  as páginas não mudarem: as seções abaixo que falam em "faixa creme/menta/céu" descrevem o TOM
  passado ao componente, não uma cor na tela. Os `--band-*` viraram tons de APOIO (chips,
  ladrilhos): `creme` = superfície 2, `ceu` = chão alternativo, `menta` e `lilas` do Pen. ⚠️ Texto
  na cor de ação sobre esses tons reprova (4,27:1 no céu): rótulo em tinta, ação só em ação.
- **Menu escuro** (`app-sidebar.tsx`, `mobile-nav.tsx`, `SidebarFallback`, o fallback da top
  bar no `(app)/layout.tsx`): `--menu` (navy no Padrão, ameixa no Pink), rótulo `--menu-texto`,
  ícone `--menu-icone`, ativo na pílula da cor de ação (`.kids-marca`). O rodapé (Recados, fogo e
  XP, moedas, cartão do perfil) é branco a 8% (`--menu-vidro`) com números em branco e ícones no
  amarelo da moeda; o fogo apagado fica no cinza do menu e o aceso, amarelo cheio. Barra de abas:
  rótulo ativo na ação clara (`--pen-acao-clara`; a ação crua dava 3,2:1 no navy). As iniciais do
  responsável (sessão da conta) ganham o par da ação por `[&>span]` (as classes do `UserAvatar`
  vêm depois do `className`). Viewport: `colorScheme: 'light'`, `themeColor` na cor do menu.
- **Logo e favicons (HISTÓRICO desde 03/12/2026, ver "Marca do Sistema Zero Kids" no alto):**
  `kids-logo.tsx` era SVG EMBUTIDO gerado de
  `public/logo_kids_dark.svg` (fundo escuro) e `logo_kids_white.svg` (fundo claro), com
  `fundo="escuro" | "claro"` (padrão claro) e `size="nav" | "auth"`. O azul da logo lê
  `--logo-zero` e fica rosa no Pink (no fundo claro o selo "kids" também, porque é o mesmo azul);
  SISTEMA, a estrela e o selo amarelo do fundo escuro não mudam. Não edite os caminhos à mão:
  troque os SVGs e gere de novo. Favicons: o `favicon.ico` do pacote em `src/app/` e os PNGs
  gerados do `favicon.svg` (o apple-touch-icon sobre branco). A decisão antiga "mesmo favicon do
  adulto" caiu com a logo nova.
- **O 3D do Brilliant** (seção "O 3D DO BRILLIANT" do `globals.css`): a borda de baixo é uma
  sombra dura num tom mais escuro da própria cor (o layout não anda); no hover sobe 1px e a borda
  cresce, no aperto afunda até quase sumir, com a base sempre no mesmo lugar. Movimento por
  `translate` (compõe com o que já gira); com menos movimento, nada anda. Onde entra: o override do
  `Button` e as variantes contorno, secundário e apagar do ui (foco em CONTORNO, porque a sombra
  apagaria o anel do `Button`); as `.sz-btn-*` (a `.sz-btn-inverso` pega o degrau da ação só dentro
  de `.kids-marca`); os cartões clicáveis por seletor (`a.kids-carta`, `button.kids-carta`,
  `a.kid-pop > .kids-carta`: fio de 2px e degrau cinza, no lugar do pulo do `kid-pop`); os nós da
  trilha que abrem aula e o baú liberado; e peças soltas com `.kids-3d` (+ `--carta`, `--acao`,
  `--sol`), com o movimento vindo do link ou botão em volta. Cor própria? Declare `--k3d-degrau`
  na peça (o "Resgatar" faz no `style`). ⚠️ As `--k3d-*` são declaradas em CADA peça, nunca
  herdadas: um cartão em hover em volta de um botão mexeria no degrau dele. Planos de propósito:
  o menu, as abas e os chips de filtro (decisão dela). O nó TRAVADO da trilha ganhou em
  04/10/2026, a pedido dela, um volume baixo e apagado (`0 3px 0 var(--pen-degrau-cartao)`,
  parado, sem subir nem afundar): de 11/09 até ali ele era plano e ela sentiu falta do cinza com
  sombra de antes. O degrau cheio de 5px que se mexe continua só nos nós que abrem aula; com ele
  a aula travada pareceria um botão. Os baús FECHADO e JÁ ABERTO seguem a mesma régua desde
  04/10/2026 (pedido dela): o mesmo volume baixo e cinza e o `cursor-not-allowed`, porque
  nenhum dos dois faz nada ao toque; o degrau alto e dourado, que afunda, é só do baú liberado
  (`tests/trail-chest.test.tsx`). Nas ferramentas o relevo vale só nas galerias (ver o
  CLAUDE.md do ui).
- **Conferência visual** (o app exige banco e login): `tmp/pen/` (fora do git) tem uma cópia da
  conferência das telas-modelo (`?tema=pink` liga o Pink), o servidor `:4803`, uma amostra das
  receitas do `tool-chrome.css` (`ferramentas.html`) e uma da logo (`logo.tsx`). Contraste medido
  por script em 11/09: 27 páginas a 1440px e 5 a 390px, nos dois temas, sem falha.

## A trilha da Faísca é um degrau de verdade (14/08)

O curso-base saiu do Iniciante 2D e virou o degrau **`primeiros-passos-2d`** (1 posição + bônus).
Antes a divisão Faísca × Construtor(a) era só APRESENTAÇÃO — o `LEVEL_STUDY` fatiava o mesmo degrau
por `careerSlot` —, e por isso a Faísca **não podia ter curso bônus**: todo bônus do Iniciante 2D
caía na trilha do Construtor(a). Agora **cada nível é dono de um degrau inteiro**, o que apagou três
remendos de uma vez:
- `coursesForLevel` perdeu o desvio "sem curso-base marcado, mostra o degrau inteiro" (ele existia
  para a Faísca não ficar vazia com o catálogo não etiquetado);
- `trilhaHrefForCourse` (`lib/course-return.ts`) perdeu o desempate por `careerSlot` + nível do
  aluno e virou `degrau → dono`;
- a página do curso parou de buscar a gamificação só para esse desempate.

⭐ **Efeito colateral bom:** com 1 posição só, o degrau da Faísca fica CHEIO com o curso que já
existe — então a regra "não diga quanto falta enquanto o degrau não tem todos os cursos" para de
silenciar ali, e a criança volta a ler *"Falta 1 curso para você virar Construtor(a)"*, que é verdade.

## Vocabulário do ALUNO × vocabulário da EQUIPE (08/2026)

O aluno nunca lê a linguagem com que a gente MONTA o curso. Termos internos que não aparecem na
área da criança: **"curso-base"** e os nomes de degrau (**"Iniciante 2D"**, "Avançado 3D"…), que o
guarda reprova, e **"etapa"** como nome de degrau ou de pedaço da aula (dentro da aula a palavra é
**parte**; "etapa" só fica quando é uma etapa real do método ZERO/Pensa, regra de 21/10/2026).
Curso, módulo, aula e parte NÃO são mais termos internos: desde 21/10/2026 são os nomes de tela
(ver §"Curso, módulo, aula e parte nas duas comunidades"). Para a criança, trilha se chama pelo
POSTO dela: **"Trilha Faísca"**, **"Trilha Construtor(a)"**. `courseTierOf`/`COURSE_TIER_LABELS` seguem vivos como LÓGICA (horizonte, trava,
admin) — o que saiu foi a exibição. O `course-level-chip.tsx` (selo "Iniciante 2D" na capa do card)
foi APAGADO por isso.

⚠️ **Nunca dizer quanto falta para o próximo posto enquanto o degrau não tem todos os cursos
publicados** (1 em Primeiros Passos e 8 em todos os demais). Com o
degrau pela metade, "faltam 2 para virar Inventor(a)" é mentira: a criança fecha os 2 e não sobe.
`journeyProgress` devolve `hint: null` nesse caso e as telas silenciam; quando o degrau enche, o
`remaining` do members vira verdade e a frase volta sozinha. O retorno por curso nesse meio-tempo é
a GAVETA nova no Estúdio. As bolinhas do nó ficam, mas falam do que EXISTE ("1 de 3 cursos
prontos"), nunca do que falta para subir — e desde 15/08 elas contam a TRILHA INTEIRA, bônus
incluído (ver "O contador do medalhão" abaixo).

⚠️ **O POSTO não anuncia mais kit de blocos.** Desde a reforma do currículo (08/2026) quem entrega
ferramenta é o CURSO; o posto entrega MODO (livre → Ponte → Pro) e PRODUTO (Estúdio+Pinta no
Construtor(a), Pensa+Zappy no Inventor(a), Molda no Explorador(a) de Mundos desde 05/09). O Mestre
anuncia só "um posto novo no mapa", porque é o que ele dá de verdade. Desde 11/09 o Arquiteto(a) e a
Lenda também citam as ferramentas do Molda que abrem neles (ver "Ferramentas do Molda por posto").
`JOURNEY_REWARD_INFO` (`lib/journey-rewards.ts`) é a copy e `tests/journey-rewards-conformance.test.ts`
trava as promessas contra o core E contra as constantes dos portões (inclusive proibindo nome de kit).

⚠️ **Copy sem travessão (—)**: é marca de texto de IA e a voz da casa é humana. Travado por
`tests/copy-sem-travessao.test.ts`, que lê o `src/`, descarta comentários (esses são nossos) e falha
com arquivo:linha se sobrar travessão em texto visível, `aria-label` ou `<title>`. O teste também
assere que LEU arquivos — guarda que não lê nada aprova tudo, em silêncio. O irmão
**`tests/copy-vocabulario.test.ts`** faz o mesmo com o JARGÃO ("curso-base", "Iniciante 2D"),
que já tinha voltado duas vezes por componente novo; os dois dividem a máquina de estados em
`tests/helpers/copy-scan.ts`. Desde 21/10/2026 o mesmo arquivo guarda a linguagem comum das aulas
(abaixo); de 06/10 a 21/10 ele guardava o vocabulário da aventura.

## O recurso tem nome, sem "IA" solta (20/10/2026)

Pedido dela (o mesmo da comunidade adulta, com o mesmo vocabulário): a tela nomeia o RECURSO, não
a tecnologia.

- **o Zappy**: o mascote que fala nas aulas ("falas do Zappy") e a ajuda do Zappy no Estúdio.
- **o Pensa**: planeja o jogo com a criança, em missões.
- **créditos**: o que o Zappy no Estúdio e o Pensa gastam, da família inteira. ⚠️ As **falas do
  Zappy nas aulas** são escritas pela equipe e NÃO gastam crédito. Gastam: cada pergunta ao Zappy no
  Estúdio, cada pedido ao Pensa, a descrição automática ao publicar no Mural (`server/openrouter.ts`
  do member-shell) e o "Construir com Zappy" do modo Pro (`server/studio-builder.ts`). Na área dos
  pais: "Créditos do Zappy e do Pensa neste mês" com `CREDIT_USES` e "Na tela da criança, os
  créditos aparecem como ideias." (`ai-credits-card.tsx`); "Assistentes no Estúdio", "Uso dos
  assistentes no Estúdio neste mês" e "pagar os assistentes do Estúdio com o seu próprio saldo no
  OpenRouter" (`studio-openrouter-card.tsx`: o custo somado não é só do Zappy, e "créditos" é o
  termo da franquia, não do saldo no OpenRouter); "Assinatura, compras, créditos do Zappy e do
  Pensa, e a segurança da sua conta." (Conta). Na tela da criança o medidor do core segue contando
  **ideias** ("✨ 13 ideias hoje"), que é a palavra dela.
- **assistente virtual** (decisão dela, 20/10/2026), nunca "assistente automático".
- **"IA" fica só no aviso de transparência aos pais**, `AI_DISCLOSURE` do `ai-credits-card.tsx`:
  "A ajuda do Zappy no Estúdio e o Pensa são assistentes virtuais, feitos com inteligência
  artificial. As falas do Zappy nas aulas são escritas pela nossa equipe, e nos Recados quem
  responde é a equipe." ⚠️ Ele mora no `AiTransparencyNotice` ("Quem responde à criança"), montado
  na Conta ao lado do cartão de créditos e FORA dele: o cartão some quando a consulta falha e para
  a equipe, e o aviso não pode sumir junto. No atendimento compartilhado (member-shell), o autor da
  resposta automática segue "Assistente de IA".
- O recado do Zappy quando a conexão da família falha diz "A conexão do Zappy precisa da atenção do
  responsável…" (`routes/studio-zappy.ts` do member-shell). A recusa de reserva do "Construir" do
  Pro vira frase de gente, sem o código do motivo (`studioBuilderReservationDenied`; na criança,
  "As ideias de hoje acabaram. Peça ao responsável…").
- Guarda: **`tests/copy-sem-ia.test.ts`** (mesma máquina `copy-scan`) varre o `src/` inteiro, a área
  dos pais inclusive, e o member-shell que roda aqui; reprova "IA"/"inteligência artificial" fora da
  lista `PERMITIDOS` (trecho exato, uma vez por arquivo, com motivo).
- O `studio` segue o mesmo vocabulário desde 20/10/2026 (`ShareDialog`: "Escrever com ajuda do
  Zappy"; `ProBuilderPanel`: "passos do Zappy" e "ideias da família"; `ZappyPanel`: "ideias"). O
  painel do Zappy diz à criança: "O Zappy é um assistente virtual, não uma pessoa da equipe."

## Curso, módulo, aula e parte nas duas comunidades (21/10/2026; módulo em 23/10/2026)

⭐⭐ Decisão da dona em 21/10/2026, que desfez a de 06/10: a área da criança e a comunidade adulta
falam a mesma língua nas aulas. A estrutura é **curso → módulo → aula → parte**, igual no Kids, no
adulto e no Admin (o nome "módulo" para o grupo de aulas foi decidido em 23/10/2026). Os rótulos
são **Próxima parte**, **Partes da aula**, **Verificar projeto**, **Objetivos do projeto**,
**Enviar meu projeto**, **Enviar de novo**, **Concluir aula** e **Baixar meu certificado**. O
material é **Passo a passo do projeto**, no PDF e no botão. Quem recebe os envios e responde os
recados é **a equipe** ("Recados da equipe"). A regra e os exemplos estão nas Diretrizes
Pedagógicas, seção 6 ("Mesmos nomes nas duas comunidades"), e o desenho da unificação em
`docs/plans/2026-10-21-unificacao-aulas-plataforma-design.md`.

- **"Aventura" e "fase" não nomeiam curso nem aula.** Aventura pode descrever a história ou o tema
  de um curso; fase, só um nível de verdade dentro de um jogo. **"Mundo" e "unidade" não nomeiam o
  módulo.** Desde 23/10/2026 a trilha do curso mostra **Módulo N** na faixa de cada grupo
  (`course-trail.tsx`), o baú diz "Você terminou o Módulo N" (`chest-reward.tsx`) e o "Baú do
  Módulo" está em `trail-chest.tsx`, `lesson-celebration.tsx`, `missions-panel.tsx` e
  `xp-sources.ts` (era "Mundo"). Na fala de aula e no Como fazer, também é módulo. "Explorador(a) de Mundos" e "Arquiteto(a) de Mundos" são nomes de posto, não de módulo,
  e ficam.
- **O que continua só do Kids:** os postos (Faísca até Lenda) e a "Trilha <posto>", a Jornada do
  Criador, as moedas Zappy, a sequência de dias, as regras do Zappy, do Pensa, dos créditos e das
  ideias (§"O recurso tem nome") e o **Eu sou criador(a)** do cartão de entrada.
- Por dentro nada mudou por causa de copy: rotas (`/cursos/…/aulas/…`), ids, nomes internos e as
  etapas do método Pensa.
- **As telas de aula do member-shell** falam pelo `LessonCopy` (ver o CLAUDE.md do member-shell). O
  contrato é um só, o `COMMON_LESSON_COPY` (`lib/lesson-copy.ts` do member-shell, "Linguagem comum das
  aulas, decisão de 21/10/2026"); `lib/lesson-copy-kids.ts` só o reexporta como `KIDS_LESSON_COPY`,
  junto com `PALAVRAS_DA_ESCOLA` e `conclusaoRecusada`, e o `src/lib/lesson-copy.ts` daqui reexporta
  de novo, para os imports antigos. O `KidsLessonCopy` (`components/kids/kids-lesson-copy.tsx`,
  componente de CLIENTE) segue embrulhando o `{children}` do `(app)/layout.tsx`. ⚠️ Teste que monta
  uma tela de aula do Kids continua precisando do `KidsLessonCopy` em volta.
- **`PALAVRAS_DA_ESCOLA`** hoje só aponta as variantes antigas de navegação e envio:
  `Concluir fase`, `Próxima fase|seção|etapa` (no começo do texto ou depois de "clique em/na"),
  `Mapa da Aventura` e `Enviar para o professor`. Ela NÃO proíbe curso, aula nem "fase" no sentido
  de nível do jogo. A cópia dos roteiros (`docs/aulas-interativas-tecnico/qa/palavras-da-escola.ts`)
  ainda inclui `Caderno do Aluno`.
- **`conclusaoRecusada(erro)`**: o toast quando o members recusa concluir a aula. Código conhecido vira
  a frase comum ("Passe no quiz desta aula para concluir."); código desconhecido usa a frase do
  servidor só se ela não casar com `PALAVRAS_DA_ESCOLA`; erro sem `code` (rede) e o resto caem em
  "Não foi possível concluir a aula. Tente novamente.". Recebe o ERRO inteiro, não só o `code`: a
  sessão de suporte (`IMPERSONATION_READONLY`) lê "Ative o modo de edição…".
- ⭐ **A equipe, não o guia nem o professor (desde a noite de 06/10/2026, mantido em 21/10).** "Recados
  da equipe", "A equipe já viu o seu projeto.", "Pedir ajuda à equipe", "Enviar para a equipe" no
  pedido de ajuda, "Conversa com a equipe" e autor "Equipe" na conversa. Os botões de envio dizem O
  QUE vai: "Enviar meu projeto" / "Enviar de novo" no Estúdio, "Enviar meu desenho" no Pinta, "Enviar
  (2)" na galeria, confirmação "Enviar o seu projeto?" / "Enviar o seu desenho?" com o botão "Enviar",
  e "Projeto enviado!" / "Desenho enviado!" depois. A área dos pais também fala de equipe.
  **"Guia" sobrou só no "Guia do Pensa"**, o painel das tarefas do Pensa nas oficinas: é um painel, não
  uma pessoa.
- ⭐ **O guarda `tests/copy-vocabulario.test.ts`** (reescrito na unificação de 21/10/2026) lê o TEXTO
  DE TELA pelo parser do TypeScript (`literaisVisiveis` e `naoETextoDeTela` em
  `tests/helpers/copy-scan.ts`) e confere:
  - o contrato: `KIDS_LESSON_COPY` é o MESMO objeto que `COMMON_LESSON_COPY`, "Próxima parte" e
    "Enviar meu projeto" são os rótulos, e os dois marcos de navegação ("Partes da aula" e "Escolha
    uma parte da aula") têm nomes diferentes para o leitor de tela;
  - nenhum texto visível de `community-kids/src`, `community/src` e `member-shell/src` casa com
    `PALAVRAS_DA_ESCOLA`;
  - a página inicial, o catálogo e as trilhas (`app/(app)`, as páginas e o que mora em `cursos/`)
    não dizem "aventura pronta", "Acessar aventura", "Minhas aventuras", "lista de fases" nem
    "Próxima fase";
  - o detector pega os rótulos antigos e deixa passar Curso, Aula, Concluir aula, Próxima parte e
    "Fase do jogo";
  - o jargão de montagem ("curso-base", "Iniciante 2D"…) continua fora do `src/` do Kids;
  - a concordância que a troca de aventura por curso deixaria ("as próximos cursos", "cursos
    liberadas") nas três raízes;
  - pendências, erro de rede e sessão de suporte com a instrução comum.
  As regras de leitura do texto de tela continuam no `copy-scan.ts` (reviews de 06/10/2026, cada furo
  provado por mutação), e o `copy-sem-ia` e o `copy-sem-travessao` usam a mesma máquina:
  - texto de JSX, valor de rótulo (`aria-label`, `title`, `alt`, `placeholder`, `label`) e o par
    singular/plural de contagem (`n === 1 ? 'aula' : 'aulas'`) NUNCA caem nas regras de "parece
    código";
  - caminho é `/`, `@`, `#` ou ponto seguido de letra (`.sz-aula`), e SÓ sem espaço;
  - palavra solta minúscula é identificador; com inicial maiúscula é rótulo; numa crase ou com espaço
    nas pontas conta;
  - lista de classes CSS só quando o `-`/`:` fica POR DENTRO da palavra (`w-full`, `md:flex`);
  - `new Error(…)` só fica fora em `page.tsx`, `route.ts` e `server/`;
  - literal que É código JS (o runtime que o Estúdio injeta no preview) é lido por dentro.
  ⚠️ O guarda de hoje não varre mais `core`, `studio`, `pinta`, `molda` e `ui`, nem tem as listas
  `FORA_DA_VARREDURA`/`EXCECOES` nem a régua `GUIA_PESSOA` que a versão de 06/10 tinha. "Guia" como
  pessoa segue barrado nos roteiros e no Como fazer (`qa/vocabulario-crianca.test.ts` e
  `docs/como-fazer/validar.ts`). O selo do posto travado no mapa (`journey-map.tsx`) diz "N cursos"
  desde 23/10/2026 (era "N aventuras"); é componente e fica fora da varredura do catálogo.
- **O guarda de travessão** (`tests/copy-sem-travessao.test.ts`) também varre, pelo parser, o
  member-shell que aparece nas aulas (`components`, `routes` e o `lib/lesson-copy-kids.ts`).
- Histórico: de 06/10 a 21/10/2026 a criança lia aventura (curso), fase (aula), parte (seção), Mundo
  (unidade), Mapa da Aventura (caderno) e "a equipe" (que antes foi "guia" e "professor"), com o menu
  "Explorar". A unificação de 21/10 voltou para curso, aula e parte, e a de 23/10 deu o nome de
  módulo ao grupo de aulas. O registro daquela fase está em
  `docs/plans/2026-10-06-vocabulario-da-aventura-pendencias.md`, já marcado como superado.

## A regra de ouro: quase tudo vem do member-shell

TODO o BFF (sessão/gateway/refresh/mídia/marca d'água/clients), a LÓGICA dos route handlers, o
proxy e os componentes de DOMÍNIO (player Vimeo, blocos, quiz, ebook 3D, anexos, progress-bar,
banner de impersonação, user-avatar) vêm do **[`@sistemazero/member-shell`](../member-shell/CLAUDE.md)**
— ver o CLAUDE.md de lá ANTES de mexer em qualquer comportamento de BFF/segurança (fix lá roda nos
DOIS apps). Este app define apenas:

- `src/server/shell.ts` → `createShell({ cookieBase: 'sz_kids', audience: 'kids', serviceName })`.
  **`audience: 'kids'`** = vitrine do members (listagens SÓ de cursos kids; curso kids fica FORA
  da chave-mestra adulta — acesso por matrícula específica, concedida pelo admin).
- `src/lib/cookies.ts` → **`sz_kids_*`** (≠ `sz_member_*`; compile-time DE PROPÓSITO — cookies não
  escopam por porta em dev, dá p/ logar nos dois apps lado a lado). `tests/cookies.test.ts` trava.
- `src/proxy.ts` → config + matcher literal. Prefixos protegidos: `/cursos`, `/perfil` (SEM
  `/compras` — não existe aqui).
- `src/app/globals.css` → tokens kids com os MESMOS NOMES do community (os componentes do
  ui/member-shell "vestem" o tema sozinhos) + `@source` do ui E do member-shell (obrigatório) +
  redefinições das classes consumidas pelos compartilhados (`lesson-prose` MAIOR, `.sz-progress`
  mais alta, `.sz-display` em Baloo 2, `sz-overlay/modal`, `scrollbar-subtle`).
- `src/components/kids/*` → identidade (sidebar/tab bar, user-menu, logo, mascote, cards,
  trilha, celebração, catálogo, auth-shell).
- Route handlers = 1-3 linhas sobre `shell.routes.*` (idênticos ao community, MENOS payments).

## Perfis estilo Netflix (PR5) — quem vai criar hoje?

A grade pergunta **"Quem vai criar hoje?"** desde 06/10/2026 (era "Quem vai aprender hoje?"; decisão da
dona, junto com o vocabulário da aventura), e o tutorial dos pais combina com ela: "Escolha quem vai
criar", "Em três passos a criança já começa a criar", "Pronto! Na hora de entrar, é só tocar na bolinha"
e o balão da bolinha "Quando <nome> quiser entrar…" (antes "estudar", que brigava com o "criar" do mesmo
diálogo). O tutorial `plataforma-trocar-de-perfil` do "Como fazer" e o print dele acompanham a pergunta
nova.

> ⚠️ **Histórico (camadas 3 e 3b do corte, 06–07/12/2026):** o guia dos pais saiu do Kids. A
> apresentação que o guia da criança usa mora em `components/kids/guide-ui.tsx` (era
> `parent-guide.tsx`), sem `onSkip` e sem `GuideTargetItem`; a telemetria
> (`lib/onboarding-telemetry.ts`) aceita só as ações e os passos da criança. O texto abaixo
> descreve o guia antigo.

**⭐ Tutorial guiado dos PAIS (08/2026):** os primeiros passos confundiam (com ZERO perfis a grade
renderizava VAZIA e o "+" só existe atrás da senha). O guia **segue o ESTADO real**, não um roteiro:
cérebro PURO em `src/lib/guide.ts` (`resolveParentGuideStep` — `welcome-area`→`plus`→`form`→
`conclude-created`→`tile`; gestão de perfil antigo usa `conclude` com texto neutro) + apresentação em
`components/kids/parent-guide.tsx` (`GuideWelcomeDialog` = Dialog+Zappy com passos derivados da
família e do allowance, auto-abre na configuração do primeiro perfil
1×/conta **neste navegador/dispositivo**; famílias existentes iniciam por "Como funciona?";
`GuideBalloon` = balão responsivo no contêiner do alvo e preso à viewport em mobile — sobrevive
aos early returns do perfis-client, zero medição de coordenada;
`GuideTargetItem` mantém a largura-base do tile em 7rem para o balão não reorganizar a grade;
⚠️ **a seta é CSS puro e mira no CENTRO do balão, então o balão precisa estar centrado no alvo:
use `align-self` (`self-center`), NUNCA `mx-auto`** — o balão (22rem) é mais largo que a coluna do
alvo (7-9rem) e, com margem auto no eixo cruzado maior que a linha, o flexbox zera a margem
inline-start e ancora o balão à ESQUERDA (seta caía 104-120px fora do botão, medido no navegador
06/08). Alvo que NÃO fica centrado sob o balão usa `align="start"` (balão encostado à esquerda +
seta em `left-24`), o caso do "Começar" do card-herói na home;
`GuideReopenButton` "Como funciona?" reabre). Regras:
conta SEM perfil inicia o guia pelo estado real; **"Pular tutorial" encerra qualquer passo** e
"Entendi" encerra o arremate (flags versionadas sob `sz:kids:onboarding:v2:*`; o modal só vira
visto após fechar/concluir, portanto as memórias são locais ao navegador); **NUNCA aparece em sessão de
perfil** (`guideKey=null` na page). `src/lib/profile-allowance.ts` separa `limited`, `unlimited`,
`none` e `unavailable`: `maxProfiles: 0` é **sem matrícula** (estado próprio + CTA da Comunidade dos
Criadores), enquanto status não-200 é **falha de consulta** (retry). Nenhum dos dois libera o "+";
status não-200 ao listar os próprios perfis também renderiza `ProfilesUnavailable` — jamais vira
`[]`, porque isso abriria o onboarding e poderia induzir perfil duplicado.
Junto no lote: o **opt-in de perfil público entrou na CRIAÇÃO** (antes só na edição — o auth/shell
aceitam `publicProfileEnabled` no create desde 08/2026) e o nome valida **≥3 letras no client**
(o auth já exigia; "Bê" caía em toast genérico).
**Fase 2 — guia da CRIANÇA (08/2026):** na HOME, `components/kids/child-guide.tsx` (client) entre a
saudação e o ContinueHero — boas-vindas do Zappy 1×/perfil **neste navegador/dispositivo** (flags
versionadas `sz:kids:onboarding:v2:child:*`,
copy criança, SEM "pular") + passo `avatar` (sem foto do avatar 3D → convite com CTA "Criar meu
avatar" direto a `/meu-avatar?returnTo=%2F` + "Agora não", que grava apenas em `sessionStorage` e
volta numa nova sessão) + passo `start` (nenhuma aula aberta/concluída E
`pickContinueCourse` ≠ null → balão arrow-down apontando o "Começar" do herói + "Entendi").
Resolver puro `resolveChildGuideStep` em `lib/guide.ts` (avatar PRIMEIRO — ordem da usuária; os
passos somem SOZINHOS quando a coisa acontece: montou avatar/abriu aula). O modal usa
`childWelcomeSteps`: as AÇÕES que ainda faltam (não promete "primeira aula" para quem já estudou
nem aponta "Começar" sem curso liberado) **seguidas da explicação FIXA do app** (aulas, XP/foguinho,
Estúdio, Mural, jornada).
⚠️ **A explicação fixa é o conserto de 14/08:** antes só existiam os passos condicionais, então quem
já tinha avatar e já tinha estudado abria "Como funciona?", lia UMA linha sobre XP e o "Vamos lá"
fechava sem nada acontecer — o botão prometia o que o app não tinha. Duas regras nasceram daí:
(a) `hasActionableWelcomeStep(steps)` decide o **auto-abrir** (a explicação sozinha NUNCA abre a
modal na cara de quem já sabe tudo) e (b) decide o **rótulo do CTA** (`GuideWelcomeDialog` ganhou
`continueLabel`): "Vamos lá! 🚀" só quando há balão a revelar, senão "Entendi!". A numeração
1️⃣2️⃣3️⃣ SAIU (com 5 a 7 itens ela acabava e virava ⭐ no meio da lista); cada passo tem emoji
temático. Sinais 100% derivados
do que a home JÁ busca (`avatarPhotoUrl`, `courses[].progress`) — zero fetch novo; falha ao buscar
avatar vira estado `null` (desconhecido) e não dispara convite falso. O
`GuideWelcomeDialog` virou GENÉRICO (`title`/`description`/`steps`/`onSkip?`; os pais injetam
passos dinâmicos) e o `GuideBalloon` ganhou `actions?`. Crianças e pais reabrem o guia por "Como
funciona?"; `/api/onboarding/events` registra eventos agregáveis sem ids/PII. ⚠️ Deliberado: SEM balão no mapa
`/cursos` (o medalhão "Você está aqui" já se autoguia) e SEM guiar a produtos vendidos à parte.
Regressões puras e de componentes reais (modal, copy/clique do Concluir, largura dos targets e os
estados sem matrícula/indisponível) ficam em `tests/guide.test.ts`,
`tests/profile-allowance.test.ts`, `tests/guide-components.test.tsx`,
`tests/profile-entry-states.test.tsx` e `tests/onboarding-integration.test.tsx`.

O RESPONSÁVEL faz login (sessão da CONTA) e a borda manda escolher um **perfil de criança**
antes de entrar na área de aprender. `src/proxy.ts` seta `requireProfileSelectPath: '/perfis'`
(conta sem a claim `pfl` → redireciona p/ a grade) e `/perfis` entra nos `protectedPrefixes`
(isenta do gate, é a rota de seleção). A **grade** (`app/perfis/page.tsx` — FORA do grupo
`(app)`, sem a sidebar kids — + `perfis-client.tsx`): rostinhos clicáveis (selecionar = 1
clique → `/api/profiles/:id/select` → reload da home), **Área dos pais** (numa sessão de perfil
pede a SENHA do responsável → `/api/profile-session/exit`; numa sessão da conta gerencia direto:
criar/editar/arquivar (⚠️ **SEM foto desde 24/07**: a cara da criança vem EXCLUSIVAMENTE do
snapshot do avatar 3D — o upload `/api/profiles/:id/avatar` foi REMOVIDO do kids e do shell; a
grade `/perfis` e os cards dos filhos pintam o rostinho via `listAvatarsByProfileIdsReadonly` em
lote, fallback = inicial do nome) + a
**troca de senha da CONTA** — `ParentPasswordChange` → `/api/auth/me/password`, só na sessão da
conta, pois senha é da CONTA, não do perfil). ⚠️ **Full review 19/06: TODA mutação da CONTA exige o
portão** — `PATCH /api/auth/me` (nome/telefone) e `POST /api/me/avatar` (foto da conta) agora são
`requireParentGate` (antes eram shims pelados → uma criança numa sessão de conta desfigurava a
identidade do responsável); a troca de senha **FECHA o portão no sucesso** (`withParentClearedOnPasswordChange`);
`/api/parents/verify` ganhou cooldown por conta (5 erros → 60s). ⚠️ **Botão "Sair" na grade (07/2026):**
`perfis-client.tsx` tem um `logout()` (POST `/api/auth/logout` + `window.location.replace('/login')`)
SEMPRE visível na barra de ações — sem ele, quem entra (ex.: por CÓDIGO) e não sabe a senha da área
dos pais ficava PRESO na grade (não dá p/ criar perfil nem sair). Desde 15/11/2026 a senha do
responsável é OPCIONAL: o código do e-mail entra com ou sem senha definida (só a conta da equipe sem
senha recebe `PASSWORD_NOT_SET`). Quem nunca criou senha cria pelo código do e-mail
(`/esqueci-senha`); o "Senha do responsável" do perfil continua exigindo a atual e aponta para lá.
O limite de perfis é do plano (criar acima → 409 no
toast). Toda a lógica do BFF vive no **member-shell** (`shell.routes.profile*` + `shell.profiles`);
os `route.ts` são shims de 1-3 linhas. `getSession().activeProfile` indica a sessão de perfil ativa.
**Card "Indique e ganhe" (embaixador, 09/2026):** a Área dos pais (modo gestão) mostra o
`AmbassadorCard` (`app/perfis/ambassador-card.tsx`) — o responsável vira embaixador e indica o
curso **Cadê Todo Mundo?** com UM clique (os dados já são os da conta): não cadastrado → explicação
(curso sem custo para a família indicada + agradecimento por Pix quando ela assina, depois da garantia de 7 dias —
⚠️ o VALOR vem de `bonus.amountCents` da view, NUNCA cravado na copy: é env do referrals) +
botão "Quero ser embaixador(a)" + os TERMOS do dinheiro (agradecimento único, não é salário, sem
vínculo — ficam AQUI, no ponto do compromisso: no funil eles só apareceriam depois do 1º bônus,
ou seja, quem ainda não converteu nunca leria); o toast promete o e-mail SÓ quando
`created: true`; ⚠️ **`emailPending`** (e-mail já é embaixador → o referrals NÃO vincula e manda o
link para a caixa do dono) tem estado PRÓPRIO no card, sem links; cadastrado → contadores +
aviso "falta a sua chave Pix" quando há bônus liberado e `pixKeySet: false` + "Copiar
link de bolsa" (falha de clipboard → mostra o link p/ copiar à mão, SEM `window.prompt` — padrão
que o kids aposentou) + "Abrir minha página" (capability-URL ABSOLUTA que já vem do serviço —
kids segue sem env do funil); ⚠️ `ambassador.status !== 'active'` → estado PAUSADO (recado
apontando o Atendimento, SEM os botões — links de desativado dão 404 e o card não pode fingir
sucesso). Best-effort: serviço fora → o card SOME (a Área dos pais nunca quebra por causa dele).
Shim `app/api/parents/embaixador/route.ts` = `requireParentGateAccountOnly(shell.routes.
ambassadorMe.GET/POST)` — mesma régua estrita do children-stats (sessão de perfil é RECUSADA).
Tipos no member-shell (`AmbassadorEnrollmentView`); gestão completa (bônus, Pix, jornada) vive no
ADMIN e na página do embaixador no funil.
**Presente Kids e adulto (20/10/2026):** o cartão (hoje em `app/pais/_components/ambassador-card.tsx`)
conta os DOIS presentes (uma família com criança de 9 a 17 anos ou um adulto que quer criar o
próprio jogo) e, cadastrado, oferece "Copiar link para uma família" (`shareUrls.kids`, com o
`shareUrl` antigo como reserva) e "Copiar link para um adulto" (`shareUrls.adult`; some sem ele),
mais "Abrir minha página". ⚠️ Regra da dona: o DESENHO não muda (faixa `--band-lilas`, ícone em
cartão branco, `sz-display`, `PRIMARY_ACTION`/`SECONDARY_ACTION`); a cara da oferta adulta fica no
funil. Os toasts perderam o "!" e o nome do curso saiu do cartão. Testes:
`tests/ambassador-card.test.tsx` (estados) e `tests/ambassador-copy.test.ts` (copy e desenho).
A Área dos Pais também tem o **Atendimento**, hoje em `/pais/ajuda/atendimento` (era `/responsavel/ajuda`, que
virou redirecionamento em 11/10/2026; FORA do layout e da navegação infantil). Essa página exige sessão da CONTA no RSC;
os três BFFs `/api/helpdesk/portal/*` repetem a proteção com
`requireParentGateAccountOnly`. Nunca adicione esse destino ao `NAV_ITEMS`, aos
`MOBILE_NAV_ITEMS` ou aos `protectedPrefixes`: estes últimos exigem perfil selecionado e são a área
da criança. Um perfil que adivinhar a URL é redirecionado pela página e recebe 403 do BFF antes de
qualquer chamada ao gateway.
A página **"Meu perfil"** (`app/(app)/perfil`, sempre em sessão de perfil) edita o PRÓPRIO perfil
(apelido 2 a 40 desde 24/11/2026 / telefone; a IMAGEM vem só do avatar 3D desde 24/07) via `/api/profiles/:id` — NUNCA a conta (full review F1: o auth recusa
`/auth/me` de escrita em sessão de perfil).

## Clube dos Criadores + Mural dos Criadores (hub/fórum + vitrine)

**Renome (06/2026):** a antiga "Turma" (`/comunidade`) virou **Clube dos Criadores**
(`/clube-dos-criadores`, modo fórum) e ganhou um irmão **Mural dos Criadores**
(`/mural-dos-criadores`, modo `wall` = vitrine). Ambos são SERVIDORES do hub `community_gated`
em PRODUTOS SEPARADOS (cada um na SUA chave = slug; NÃO mais por curso): Clube = `clube-dos-criadores`
(fórum vendável), Mural = `mural-dos-criadores` (vitrine independente, bônus do desafio do 1º jogo)
com `teaserWhenLocked` ON → aparecem no menu (`nav.ts`: itens "Clube" e "Mural")
mesmo sem acesso, e a UI mostra `KidsLockedSpace` (recado gentil, sem conteúdo) quando
`space.locked`. A rota antiga `/comunidade` foi REMOVIDA sem redirect (não há usuário real em prod
ainda — decisão do usuário).
**⚠️ Acesso ao Clube/Mural = UM portão só, o "Quem vê" do hub (06/2026):** NÃO há gate de produto na
página (era um 2º portão que contradizia o "Quem vê" — removido p/ não confundir). A `page.tsx` só
renderiza o `KidsSpaceViewClient`; o HUB decide o acesso pelo `accessConfig` ("Quem vê" no admin:
público / por curso / **por comunidade** / por cargo). Sem acesso, o hub devolve o servidor BLOQUEADO
(teaser) e a página passa um **`lockedView`** custom — `KidsLockedClube`/`KidsLockedMural` ("ainda não
liberado", wrappers do `KidsLockedProduct` com CTA — ver `## Telas de produto bloqueado`); senão cai
no genérico `KidsLockedSpace`. ⚠️ **O cliente trata
403 `ACCESS_DENIED` como bloqueado** (`forbidden` → `lockedView`), NÃO como erro: um servidor SEM teaser
(`teaserWhenLocked` false — padrão de quem cria pelo admin) faz o hub 403ar em vez de devolver o teaser
`locked`, e sem isso a criança via um toast "sem acesso" + "espaço não encontrado" (bug 28/06: Clube
criado pelo admin sem teaser). Servidores kids são itens FIXOS do menu → não há existência a esconder.
(O seed do hub também reconcilia `teaser_when_locked=true` nesses 2 slugs.) ⚠️ O Estúdio é DIFERENTE:
NÃO é servidor do hub, então lá o gate é na página mesmo
(`checkStudioAccessReadonly`). **Setup do operador (vender como produto):** no admin, "Quem vê = Por
comunidade" + a chave do produto (Clube → `clube-dos-criadores`; Mural → `mural-dos-criadores`,
independente, bônus do desafio do 1º jogo) — a MESMA chave do produto de comunidade no catálogo.
O componente único `components/kids/kids-space-view-client.tsx` (movido
de `app/(app)/comunidade`)
recebe `slug` + `mode`: no `wall` esconde o composer/sidebar e renderiza CARDS de projeto (capa +
título + resumo + "por {authorDisplayName}"); a criança só comenta (moderado) e reage. **Vitrine
(Mural) — publicação por "Compartilhar" (06/2026):** UM único caminho — o botão **"Compartilhar"** na
Topbar do `StudioBlockView`, ligado SÓ no bloco da ÚLTIMA aula do projeto
(`enableShare={Boolean(content.showcase?.enabled)}` em `kids-lesson-blocks` — a vitrine marcada pelo admin;
o members manda o `content.showcase` inteiro ao aluno, então o flag já chega). Nas aulas intermediárias o
botão NÃO aparece (a criança não publica antes de terminar). Publica via `/api/studio/{describe,publish}`
com **descrição gerada por IA** que a criança edita + um **link público de jogar**; o post é um SNAPSHOT
imutável e independente do rascunho, e o member-shell normaliza o JSON jogável antes de persistir no R2
privado. ⚠️ O antigo **"Publicar no Mural" da `LessonCelebration` (`PublishToMural`) foi REMOVIDO** (fazia
a MESMA coisa, sem descrição editável nem play link); `lesson-player-client`/`lesson-celebration` não
consomem mais o `showcase` da resposta do complete (o members ainda devolve, inócuo). **Ao publicar com
sucesso, o `onShared` do `StudioBlockView` abre a `MuralCelebration`** (`mural-celebration.tsx` — overlay
do Zappy + confete + o **link público de "Jogar"** como herói, no lugar da tela de sucesso sóbria do
editor); o `StudioBlockKids` (em `kids-lesson-blocks`) guarda o estado e a dispara. O confete virou
`kids-confetti.tsx` (`<KidsConfetti>`, compartilhado com a celebração de aula) e **toca um som de
comemoração ao surgir** (`public/sounds/celebracao.mp3`, vol 0.6, 1× no mount — dentro da janela de
autoplay pós-clique; bloqueado/sem arquivo → silencioso; `sound={false}` desliga). O card do Mural
(`kids-space-view-client.tsx` `ShowcaseCard`/`ThreadDetail`) ganhou, quando há `thread.playId`, os botões
**"Jogar"** (abre `/jogar/<playId>` em nova aba) + **"Copiar link"** (`navigator.share` com fallback
clipboard) — a raiz do card deixou de ser `<button>` (âncora não aninha em button). A **página PÚBLICA**
`app/jogar/[id]/page.tsx` (FORA do grupo `(app)`, sem login, igual a `/perfis`) renderiza o
`StudioProjectPlayer` (subpath `@sistemazero/studio/player`, `ssr:false`) buscando o projeto em
`/api/studio/play/:id` — mostra SÓ o jogo + título, NUNCA o nome da criança, e tolera snapshots
legados/incompletos sem derrubar a página pública. Em dispositivos touch, o botão de tela cheia do
`MobileGamepad` solicita fullscreen no console inteiro (moldura + iframe + controles), nunca somente
no iframe; no desktop sem gamepad, o fullscreen continua sendo apenas o palco do jogo. As rotas
`/api/studio/{describe,
publish,play/[id],cleanup}` são shims sobre `shell.routes.studio*`; o `proxy.ts` exclui `api/studio/publish`
(multipart), `api/studio/play` (stream público) e **`api/studio/cleanup`** (S2S do hub, HMAC — limpeza de
R2 na moderação: apagar post do Mural → apaga snapshot jogável + capa) do matcher (`api/studio/describe`
FICA no matcher — ganha o anti-CSRF same-origin). **Data de nascimento (controle de idade):** os pais informam no `ProfileForm` da Área dos
pais (`app/perfis`) — `<input type=date>`; só a CONTA edita (o auth recusa em sessão de perfil).
O `max` e o cálculo usam o **dia civil de São Paulo** (`@sistemazero/core/time`), igual ao Auth,
sem adiantar a data na virada UTC. Novo perfil exige menos de 18 anos (`PROFILE_AGE_RESTRICTED`); quem completa 18 depois preserva
o perfil. O campo explica a regra e direciona adultos ao Instagram `@criecomhelenaejulio`.

## "Guardado na sua conta" — Estúdio Completo e Pinta na nuvem (18/08/2026)

Os dois editores livres guardavam só no IndexedDB (o host pede `requestPersistentStorage()`, mas o
Safari despeja depois de uma semana). Agora cada jogo/desenho SOBE sozinho depois do autosave e
DESCE sozinho onde falta — decisão da Helena: automático, por item. Design completo em
`docs/plans/2026-08-18-guardar-na-conta-design.md`.

- **Cliente + fila:** `src/lib/creations-cloud.ts` (`createCreationsCloud({tool, viewerId, idleMs})`):
  reserva no BFF → PUT do gzip DIRETO no R2 (URL assinada) → commit `{revision}`; fila que sobe só
  o SNAPSHOT MAIS RECENTE por item; falha de REDE (`navigator.onLine` false ou TypeError de fetch —
  um TypeError qualquer NÃO é rede) = `offline` + backoff, e o `online` acorda a fila na hora; 5xx,
  409 de revisão no commit e PUT falhado no R2 (`STORAGE_PUT_FAILED`, URL vencida) = 3 tentativas
  (reserva nova = URL nova) e o item sai; 4xx = `error` com recado de criança (`CLOUD_MESSAGES`),
  sem loop (enquanto há tentativa o selo segue "guardando"; erro só ao desistir); **429 da
  borda** é TEMPORÁRIO: espera o `retry-after` (ou 15 s; teto 5 min; a espera NÃO é acordável
  por `flush`/`online`/`pagehide` — cada acordar gastava uma tentativa) e tenta de novo (×3), e
  com > 10 pendentes a fila anda no compasso de 250 ms (~240/min, abaixo dos 300/min por rota) —
  a primeira sincronia de uma galeria grande não perde itens; `anySignal` compõe sinais com
  fallback (Safari < 17.4 sem `AbortSignal.any` deixava a descida muda); **revisão-base:** cada
  reserva leva `baseRevision` (a revisão da nuvem que este
  aparelho conhece, das marcas; 0 = nunca viu) e um 409 `CREATION_STALE_BASE` (outro aparelho subiu
  antes) tira o item da fila e chama `onStale` do adaptador — que guarda a versão da NUVEM como
  cópia ("(de outro aparelho)" no Estúdio, `-copia` no Pinta), avança a marca para a revisão dela e
  sobe de novo o item daqui (o aberto no editor continua sendo o item; nada se perde);
  callbacks de um trabalho substituído NÃO rodam: `onUploaded` e `onStale` de um upload em voo
  perdem a autoridade quando chega `enqueueRemove` do mesmo item (a lápide manda); `onRemoved`
  também só roda na confirmação; apagar não espera o debounce e
  um upload enfileirado depois não empurra o DELETE (`dueAt` mais cedo vence); commit/DELETE com
  `keepalive` (a reserva também); o selo só é avisado quando algo VISÍVEL muda (10 autosaves
  seguidos = 1 "guardando"); `pagehide`/`visibilitychange` disparam o pendente; ao desmontar o host faz
  `flush({timeoutMs: 5000})` e só então `dispose()` (o PRO sai com 3 s de teto, e sem espera se já
  está `offline` — a criança não fica presa num upload de MB nem no backoff; o que ficar sobe na
  próxima carga). Toda chamada leva `x-sz-viewer` (o BFF recusa se a sessão trocou de perfil).
  Sem `CompressionStream` = `unsupported` (tudo no-op). Shims em `app/api/creations/**` (dentro do
  matcher do proxy: JSON pequeno). Estúdio sobe com 10 s de folga, Pinta 2 s. Os produtores dos
  dois adaptadores devolvem `null` (zero HTTP) quando a marca confirmada JÁ é o `updatedAt` local.
- **Partes (19/08/2026, só Estúdio):** o produtor pode devolver `parts: CloudPart[]`
  (`{hash, text()}`; `hash` = `sha256Hex(canonicalJson(asset))`). `upload` declara os hashes SEM
  bytes na 1ª reserva (o caso comum — só o programa mudou — termina aí, zero gzip de assets); 409
  `CREATION_PARTS_NEED_BYTES {details.hashes}` → comprime SÓ as pedidas (`text()` é lido só aí) e
  reserva de novo (≤ 3 voltas); PUT das partes faltantes (4 em paralelo) e DEPOIS o manifesto;
  commit `{revision, uploadedParts}` (omitido sem parte nova: o corpo do Pinta não muda). `download`
  devolve `parts` + `fetchPart(hash)` (baixa, descomprime e CONFERE o hash: `CREATION_PART_CORRUPT`
  recusa; hash fora da revisão: `CREATION_PART_MISSING`). 409 `CREATION_PART_MISSING`/
  `CREATION_PARTS_NEED_BYTES` na fila são retentáveis (×3, reserva nova). Ticket SEM `parts`
  com partes declaradas (serviço antigo) → `CLOUD_PARTS_UNSUPPORTED` (503, retentável) — nunca o
  manifesto sozinho. `hashSupported()` (sem `crypto.subtle` → item inteiro). Helpers exportados:
  `canonicalJson` (chaves ordenadas em profundidade, `undefined` fora), `sha256Hex`,
  `hashSupported`, `anySignal`.
- **Reconciliador:** `src/lib/creations-sync.ts` (regras: só na nuvem baixa; só local sobe; com os
  dois lados presentes, a MARCA confirmada — não a ordem dos relógios dos aparelhos — decide quem
  mudou; se ambos mudaram, faz CÓPIA local só depois de baixar e validar; teto de 6 s na 1ª carga).
  `SyncedMarks` em `localStorage` `sz:creations-synced:<tool>:<perfil>` (`updatedAt`; a REVISÃO
  da nuvem em `<chave>:revisoes` — é a `baseRevision` da próxima reserva; avançam SÓ no commit
  confirmado ou na descida gravada — nunca ao enfileirar; storage degradado lê o gravado por baixo
  da memória; em MEMÓRIA com escrita coalescida (100 ms; `flush()` MESCLA com o que está no
  storage antes de gravar — duas abas do mesmo perfil não se apagam; registro compartilhado por
  chave na página: duas instâncias convergem; `resetStoredSyncedMarksForTests`) — antes relia e
  reparseava o `localStorage` inteiro a cada acessor). Guardas da descida (v3 de 19/08):
  `isBusy(itemId)` (item ABERTO num editor: nem cópia nem gravação; `skipped`) e
  `localUpdatedAt(itemId)` (relê o disco na hora de gravar: edição feita no meio não é
  sobrescrita); nos dois casos a marca não avança e, se a criança editar, a subida cai em base
  vencida → cópia. O que não coube no orçamento da 1ª carga
  (`deferred`) volta em passes seguidos (2 s de folga, até 5; abortável) em vez de esperar o F5 e LÁPIDES em `<chave>:apagados` (`{at, sent, revision}`: apagado aqui não volta da
  nuvem só por estar lá — "ninguém editou depois" é por REVISÃO, não por relógio; DELETE não
  enviado é reenviado; volta só se alguém editou depois). A reconciliação é single-flight por
  instância (StrictMode/remontagem não geram duas cópias com o mesmo nome); descidas recusadas
  saem no console (`[criacoes-nuvem]`). A lista da nuvem também traz lápides remotas: item local
  intacto é apagado; edição concorrente vira cópia com id novo antes da exclusão.
- **Pinta:** `src/lib/pinta-cloud-persistence.ts` embrulha `createPintaPersistence({namespace})`
  (exportado pelo pacote) e é passado em `<PintaApp persistence>` no `pinta-client.tsx` — a galeria
  e o editor usam o MESMO `PintaPersistence`, então tudo sobe (autosave, criar, renomear, importar,
  trazer foto). **Local primeiro (19/08):** `listAllAssets()` devolve o LOCAL na hora e dispara a
  reconciliação single-flight em segundo plano, avisando por `subscribe` (`sync-start` →
  `changed` (debounced) → `sync-end`); a galeria do pacote relê a cada `changed`, mostra "Buscando
  na sua conta…" enquanto `syncing`, e o `?desenho=` de outro aparelho espera o `sync-end` antes de
  dizer "sumiu". Só o que mudou desde a marca é reenfileirado (não mais `[saved, ...linked]`).
  A reconciliação roda UMA vez por carga (`RECONCILE_MIN_INTERVAL_MS` 60 s): a galeria relê o
  local a cada `changed`/`sync-end` chamando `listAllAssets()` de novo — sem o intervalo, o fim
  de uma reconciliação abria a seguinte em LAÇO. `isAssetOpen` (= `isPintaAssetOpen` do pacote):
  a descida NÃO grava por baixo de um desenho aberto no editor — e `subscribeAssetOpenState`
  (= `subscribePintaAssetOpenState`) faz a reconciliação voltar NA HORA ao fechar um desenho que
  ficou pulado (gatilho pontual, fora do intervalo mínimo); o wrapper tem `dispose()` (o host
  chama ao trocar de perfil). `resolveStale` com a versão da nuvem IGUAL à daqui (outra aba) só
  avança a marca, sem `-copia`. Descidas gravam DIRETO no local (id preservado; peças antes dos mapas; nome já usado
  por OUTRO desenho ganha sufixo `-2`; sem teto de quantidade local). Cópia de conflito =
  `<nome>-copia` com id novo (sempre ≤ 48 chars).
  **Biblioteca "Minhas paletas" (25/08; full review no MESMO dia):** viaja como UM item
  ESPECIAL do MESMO canal — identidade exata `tool=pinta` + itemId fixo `sz-pinta-palettes` +
  kind `palette-library` (fonte única em `@sistemazero/core/creations`; o wrapper e o members
  re-exportam esse contrato, e `tests/palette-library-conformance.test.ts` trava o lockstep + o
  itemId dentro da regex da borda). Salvar local (`savePaletteLibrary` embrulhado) devolve o
  merge autoritativo e enfileira a subida; a reconciliação
  FILTRA o summary especial da lista de ASSETS antes do `reconcileCreations` (senão o sanitize
  o descartaria como "desenho corrompido"), desce e FUNDE (`mergePaletteLibraries` do pacote:
  paletas por id+updatedAt E **LÁPIDES** por id+removedAt — a lápide é o que faz uma EXCLUSÃO
  valer no outro aparelho em vez de a cópia local dele ressuscitar, o achado ALTO do review),
  re-subindo o merge SÓ quando o CONTEÚDO difere do remoto
  (**`paletteLibraryContentKey`** — canônica: insensível à ordem dos arrays E das chaves;
  comparar cru fazia dois aparelhos com ordens diferentes subirem um por cima do outro para
  SEMPRE); antes de gravar, relê e re-funde se a UI salvou no meio; `onStale` idem.
  O `creationsUsageByUsers` e a quota do members excluem só a identidade exata (a biblioteca não
  conta como "+1 desenho" no admin; kind/itemId parciais não ganham a isenção).
- **Estúdio:** `src/lib/studio-cloud.ts` liga `setStudioCloudMirror` (todo `persistProject`/rename/
  assets/delete do pacote acorda o espelho) e faz `pullMissing()` em SEGUNDO PLANO no
  `studio-full-client.tsx` (19/08: a lista aparece já com o que há neste aparelho e os jogos de
  outro computador entram card a card pelo `PROJECT_CHANGED_EVENT` do pacote; antes esperava a
  descida inteira — até ~10 s de "Carregando…"; abrir um jogo durante a descida → o restauro dele
  é recusado pela guarda de aberto e a subida seguinte cai em `onStale`; `syncing` no selo =
  "buscando na sua conta…"). O produtor relê o `Project` por `loadProjectSnapshotForCloud` (nome
  cortado em 120) e, COM assets, monta o MANIFESTO + partes (`buildStudioCloudSnapshot`:
  `{format:'sz-studio-parts', version:1, program:<Project com assets:[]>, assets:[hashes na
  ordem]}`; um asset por vez no hash — pico de memória de UM JSON canônico); sem assets ou sem
  `crypto.subtle`, o `Project` inteiro. A descida resolve primeiro (`resolveCloudProject`:
  manifesto → reaproveita por hash o que o MESMO projeto já tem aqui via
  `loadProjectAssetsSnapshotForCloud` (só a partição de assets) e baixa o resto (3 em paralelo,
  hash conferido); parte fora da revisão → recusa, nada gravado; blob antigo passa direto) e é
  CONFERIDA sem gravar por `validateCloudProjectSnapshot(raw, {expectedId})` no `fetch` (id,
  tetos, saneamento ESTRITO — bloco/programa que esta versão não reconhece RECUSA, em vez de
  gravar um jogo esvaziado) e só então grava por `restoreProjectFromCloud` (datas preservadas,
  SUBSTITUINDO blocos/capa antigos, SEM acordar o espelho). A descida usa a lista LEVE
  (`listProjectSummariesLightForCloud`), pula projeto ABERTO (`isProjectOpenAnywhere`: nem
  cópia nem restauro — antes a cópia de conflito ficava órfã a cada passe) e relê o `updatedAt`
  antes de gravar (`loadProjectSummaryForCloud`); ao VOLTAR à lista o host refaz `pullMissing()`
  (single-flight) para o que ficou de fora entrar. `sync.restoreProject(id)` baixa, restaura e
  avança a marca ("Recriar projeto neste aparelho" usa ele — sem a marca, a primeira edição
  virava cópia "(de outro aparelho)"); `sync.downloadProject(id)` só baixa resolvido. Cópia de conflito =
  `importProjectSnapshot(project, {name: "<nome> (deste computador)"})`; base vencida na subida =
  cópia "(de outro aparelho)". "Recriar projeto neste aparelho" (Pensa) tenta a NUVEM antes de criar
  um vazio com o id determinístico. A rota PRO (`studio-pro-client.tsx`, modo Código) também liga o
  espelho (só `attach`; selo no canto INFERIOR — no topo cobria os botões da Topbar). O par
  `{cloud, detach}` vive num estado só (o cleanup de uma fila nunca desliga o espelho da seguinte).
- **Molda (04/09/2026):** `src/lib/molda-cloud-persistence.ts` é o terceiro adaptador (tool
  `molda`), molde do Pinta sem o item especial; os nomes únicos/`-copia` dos dois wrappers vêm de
  `src/lib/creation-names.ts` (`uniqueCreationName`/`conflictCopyName`, teto por pacote). Ver a
  seção "Molda" abaixo.
- **Selo (07/09/2026: DENTRO da barra da ferramenta):** a copy e os estados vivem na função
  pura `lib/cloud-status.ts` (`cloudStatusView`: guardando · buscando · guardado · sem internet ·
  não consegui, com recados de `CLOUD_MESSAGES`, nunca a mensagem crua; `idle`/`unsupported` =
  `null`; só offline/erro anunciam). O hook `components/kids/use-host-chrome.tsx`
  (`useHostChrome({cloud, syncing})`) monta o contrato **`HostChrome {menu, status}`**
  (`lib/host-chrome.ts`, só DADOS, nunca `ReactNode`) e cada client embrulha o app no Provider
  que o PRÓPRIO pacote exporta (`mod.PintaHostChromeProvider`, `mod.StudioHostChromeProvider`,
  `mod.PensaHostChromeProvider`) — Pinta, Estúdio (lista, editor E o PRO, que antes não tinha
  selo) e Pensa (só o menu) desenham no idioma deles; nas galerias o selo é a PÍLULA compartilhada
  `.sz-tool-status(--ok|--warn|--danger)` do `tool-chrome.css` (a mesma no Pinta e no Estúdio), e
  na Topbar do Estúdio segue Badge/bolinha. A região viva (`HostChromeAnnouncer`,
  `sr-only`, sempre montada) fica no HOST, irmã do app. ⚠️ O Provider TEM que vir do MESMO
  módulo do `import()` que montou o app, senão são duas instâncias de contexto e nada aparece.
  ⚠️ Nenhum texto do selo contém "Salvo" (o e2e do Studio usa `getByText('Salvo')` estrito).
  Desde o lote 6b (11/09/2026) o Molda também: o `molda-client` embrulha o app no
  `mod.MoldaHostChromeProvider`, e o `cloud-save-badge.tsx` (a camada acima do app, que só o
  `/molda` ainda usava) foi apagado.
- **Seta e conta (11/09/2026, telas-modelo):** o contrato ganhou dois campos, os dois nulos no
  `EMPTY_HOST_CHROME`. **`back: {label, href, onNavigate}`** é a seta das GALERIAS de volta
  à seção-mãe, lida do `backToSection` do menu (`nav.ts`), nunca de lista paralela. Na ferramenta
  ela é o QUADRADO com a seta ao lado do botão do menu (as barras das telas-modelo), e o nome
  existe só para o leitor: o `label` é a frase falada ("Voltar para Criar"). ⚠️ O `text` curto que
  a ferramenta mostrava ao lado da seta SAIU do contrato em `58c02632`, quando ela virou só o
  quadrado. O `<a href>` da ferramenta chama
  `onNavigate` (`router.push`) no clique simples e deixa o navegador cuidar do Ctrl/Cmd/meio. O
  editor e o bloco de aula ignoram o campo. **`account: {label}`** diz que a nuvem da CONTA está
  ligada (há fila e o navegador guarda; `unsupported` = `null`): a galeria mostra a pílula
  "Guardado na sua conta" em REPOUSO (a imagem-modelo mostra assim) e diz "na sua conta" ×
  "neste aparelho" na contagem. É memoizado por um BOOLEANO: o guardando↔guardado mexe no
  `status`, nunca na identidade de `account` nem de `back` (travado em `tests/host-chrome.test.tsx`).
  O Pensa espelha só `menu` e `back`. A tabela rota → seção está em `tests/nav-back.test.ts`.
- Só com PERFIL (`viewerId`): sem sessão de perfil não há dono na nuvem e os apps abrem só-local.
  **A capa dos cards viaja desde 26/09/2026** (`studio-cloud.ts`): o produtor manda
  `meta.thumb` (a capa reduzida pelo pacote a ≤ 12 000 chars, `loadProjectThumbForCloud`), a
  descida passa `summary.thumb` aos três restauros (`apply`, `restoreProject`,
  `resolveStaleRemove`) e, no fim do `pullPass`, `adoptCloudProjectThumbs` grava a capa listada
  nos jogos que já estavam aqui sem capa (sem baixar blob). O espelho ganhou `onThumbChanged`
  (a captura ao sair do editor / a capa escolhida): sobe SÓ pela capa apenas enquanto a nuvem
  não tem miniatura do jogo (`cloudHasThumb`, alimentado pela lista e pelas confirmações) — uma
  revisão nova por saída invalidaria a base dos outros aparelhos e um editor aberto lá cairia
  em cópia "(de outro aparelho)" por uma foto. E o `resolveStale` com a nuvem na MESMA versão
  daqui (só a revisão é nova: outra aba, ou a subida pela capa) avança a marca e sobe de novo
  SEM cópia (a regra que o Pinta já tinha).
  **Full review do mesmo dia (26/09/2026), o que mudou aqui:** (a) ⚠️⚠️ **o prazo da lista da
  nuvem é POR PÁGINA, não pela lista inteira**: com a miniatura em cada linha (7 a 12 KB) a
  lista de 300 jogos num celular lento passava dos 4 s somados, o `withTimeout` devolvia `null`
  em silêncio e o passe dizia "nada a descer" com o selo em "guardado". Hoje `cloud.list({
  pageTimeoutMs })` (opção nova do `creations-cloud.ts`, relógio que nasce a cada página; a
  página que estoura lança `CloudListTimeoutError`, com `page`/`timeoutMs`) e o `listRemote` do
  adaptador escreve `console.warn('[criacoes-nuvem] …')` quando isso acontece (`listTimeoutMs`
  é injetável nos testes); (b) `onThumbChanged` só sobe pela capa quando se SABE que a nuvem não
  tem miniatura (`cloudHasThumb.get(id) === false`: a lista o listou sem capa, ou uma subida
  daqui foi confirmada sem ela); sem a lista (a rota PRO só faz `attach()`) a capa vai de carona
  na próxima edição, e uma lista NUNCA rebaixa `true` para `false` (uma lista velha que chegue
  depois da confirmação não reabre a subida); (c) `pendingThumb`: a bandeira `thumbOnly` mora
  fora do trabalho da fila, porque um `onChanged` que chegue depois SUBSTITUI o trabalho (a fila
  guarda um por item) e a perdia; limpa no `onUploaded`; (d) a cópia "(de outro aparelho)" nasce
  com a capa que a nuvem listou (`importProjectSnapshot(raw, {thumb})`); (e) `onDeleted` apaga
  `cloudHasThumb`/`sendingThumb`/`pendingThumb` do item; (f) `tests/cloud-thumb-conformance.test.ts`
  trava o teto de 12 000 em lockstep (members `CREATION_LIMITS.maxThumbChars`, BFF
  `MAX_THUMB_CHARS`, studio `CLOUD_THUMB_MAX_CHARS`, kids `MAX_CLOUD_THUMB_CHARS` e o do Molda),
  lendo por caminho como o `molda-conformance`.
- **Medição (19/08):** `src/lib/perf.ts` (`perfSpan`/`perfSpanAsync`/`perfMark`; liga com
  `localStorage['sz:perf']='1'` ou `?szperf=1`; `[sz:perf]` no console + User Timing): spans
  `kids:cloud:produce|gzip|gzip-parts|reserve|put|commit`, `kids:pinta:reconcile`,
  `kids:studio:pull|hash|parts`. `tests/creations-cloud.perf.test.ts` registra tempo sem assertar.
- 🚨 **INCIDENTE 06/09/2026: "apaguei o jogo e ele voltou" (Estúdio, Pinta e Molda).** Nos três
  adaptadores o `onDeleted`/`deleteAsset`/`remove` chamava `marks.delete(id)` (que apaga a
  REVISÃO conhecida) ANTES de `enqueueRemove(id)` ler `marks.revision(id)`: todo DELETE saía com
  `baseRevision: 0`, o members recusava com 409 `CREATION_STALE_BASE` (a base tem de ser a
  corrente, inclusive para apagar) e o `onStale` de então ("uma exclusão velha não vence uma
  edição remota") baixava e RESTAURAVA o item no mesmo id. Os testes consagravam o defeito
  (asseriam `revision: null` e nunca olhavam a base enviada). Regras que ficaram:
  (1) a lápide nasce COM a revisão conhecida e `marks.delete` vem DEPOIS de `enqueueRemove`;
  (2) o 409 no DELETE é resolvido por REVISÃO (`resolveStaleRemove`, nunca por relógio): nuvem na
  MESMA história (lápide sem revisão, ou revisão igual à corrente) = a exclusão é nossa → reenvia
  UMA vez com o `currentRevision` que o members põe em `details` (sem ele, a revisão vem do
  download); revisão corrente MAIOR que a conhecida = alguém editou depois → restaura, e a lápide
  só sai DEPOIS de gravar (descida que falha mantém o item apagado; nuvem sem o item = lápide
  enviada); (3) o reenvio do reconcile usa a revisão que a NUVEM listou como base
  (`remove(itemId, cloudRevision)`), a única que o servidor aceita; (4) `pullMissing` do Estúdio
  dá `flush` na fila (3 s) antes de ler a lista, para um DELETE em voo subir primeiro. Autocura
  dos dados já em produção: lápides `{revision: null}` reenviam com a revisão da nuvem; itens
  que já quicaram voltaram com a revisão marcada, então a próxima exclusão pega.
- **Review de 06/09 (depois do incidente), nos três adaptadores:** (a) **apagar com um upload EM
  VOO:** a confirmação do commit (revisão nova) NÃO limpa uma lápide que nasceu DEPOIS de o envio
  começar (o wrapper guarda `sendingAt` por item, carimbado no produtor ANTES de ler o disco, e a
  confirmação o compara ao `at` da lápide); a lápide FICA e é promovida à revisão confirmada, que
  é a base que o DELETE pendente (ou o reenvio do 409) leva. Sem isso a lápide sumia com o DELETE
  ainda pendente e a reconciliação trazia o item de volta; e, mesmo mantida com a revisão velha, a
  reconciliação lia a revisão nova como "editado em outro aparelho" e restaurava o que a criança
  apagou. Apagar e DEPOIS salvar de novo o mesmo id continua limpando a lápide (o id voltou). A
  fila costuma segurar essa confirmação quando o DELETE chega em voo; o adaptador não depende
  disso; (b) **`flush` antes da descida:** Pinta e Molda dão `cloud.flush({timeoutMs: 3000})`
  (`FLUSH_BEFORE_PULL_MS`) no começo do `reconcile()`, como o `pullMissing` do Estúdio já fazia:
  um DELETE em voo sobe ANTES de a lista da nuvem ser lida (a fila falhando não bloqueia a
  descida); (c) **restauro com o item ABERTO:** o `resolveStaleRemove` do Pinta e do Molda não
  grava por baixo de um desenho/criação aberto no editor (`isAssetOpen`): a lápide fica como está
  e a próxima reconciliação decide; (d) testes do caminho `retried` (o 2º 409 do DELETE com a
  corrente maior restaura e a lápide só sai DEPOIS de gravar; sem `currentRevision` e nuvem sem o
  item = lápide enviada) e da lápide legada `{revision: null}` (a descida reenvia com a revisão da
  nuvem e nada restaura) nos três wrappers, e o members assere `details.currentRevision: 0` no 409
  de uma linha inexistente.
- **Hosts (06/09):** o `studio-full-editor` só passa `onEditDrawing` (abre `/pinta?desenho=`) COM
  o `pintaLibrary` (posse do Pinta), espelhando o `onEditCreation` do Molda: sem o produto não há
  botão que leve a uma tela bloqueada (`tests/studio-full-editor.test.tsx`). O `resyncToStudio` do
  `pinta-client` devolve `{updated: false, reason: 'not-linked'}` quando o desenho nunca foi levado
  ao Estúdio e `{updated: false, reason: 'failed', error}` quando o `savePersonalAsset` recusa
  (antes a recusa morria num `updated: false` mudo), como o `molda-client` já fazia; o tipo local
  `PintaResyncResult` espelha o contrato do Pinta, alargado em lockstep com `reason` opcional
  (`tests/pinta-client.test.tsx`).
- Testes: `tests/creations-cloud.test.ts` (inclui partes), `tests/creations-sync.test.ts`,
  `tests/pinta-cloud-persistence.test.ts`, `tests/studio-cloud.test.ts` (inclui manifesto/descida
  em partes/`downloadProject` e os oito casos do 409 no DELETE). **Pende QA em staging** (CORS PUT `application/gzip` no bucket UGC;
  roteiro no doc do plano — inclui o de partes).

## `/jogar`: o palco segue o JOGO, e gira no celular em pé (20/08/2026)

Relato dela: no celular, com os controles escondidos, "ficou com muita área livre e pouca área de
jogo". Medido num aparelho de 393x660: o palco ficava em 369x221 (31% da tela) com ~355px de fundo
vazio. ⚠️ **O teto sem girar é GEOMETRIA, não espaçamento** — o palco é deitado e o celular em pé é
estreito, então a largura manda: zerar toda a margem renderia só ~13% de área. Girar 90° rende 2,4x.

- **`lib/stage-fit.ts`** (puro) — `sanitizeStageAspect` (a proporção vem do jogo da criança: é DADO,
  então exige finitos, positivos e dentro de 0,2..5) e **`shouldRotateStage`**, que decide por
  GEOMETRIA e não por "é celular": compara o palco que cabe em pé com o que cabe deitado e gira com
  ganho ≥ 1,25x, só com ponteiro grosso. É o que faz a regra se acertar sozinha sem lista de
  aparelhos — jogo EM PÉ num celular em pé não gira (girar o encolheria), desktop nunca gira.
- **`components/kids/public-stage.tsx`** é o dono ÚNICO do layout nos quatro estados (console em pé,
  console deitado, palco nu, palco nu girado); o `mobile-gamepad.tsx` ficou só com os widgets de
  controle. ⭐ **Uma árvore SÓ, com a moldura condicional em volta de um `{children}` de posição
  estável**: com um ramo de JSX por estado o React remonta o `<iframe>` e **o jogo REINICIA** — era o
  que já acontecia ao esconder os controles e ao virar o celular com eles ligados.
- **A proporção vem do IFRAME** (`sz:stage`, ver o CLAUDE.md do studio): o palco era 5:3 cravado, e
  um jogo em pé (320x480) encaixotado nele saía com ~147px de largura — o pior caso de "pouca área
  de jogo" que existia aqui. O host começa em 5:3 e ajusta quando a resposta chega.
- O tamanho do palco é CALCULADO da caixa que sobrou, no lugar das fórmulas com altura de cabeçalho
  cravada (`100dvh - 8rem`, `- 152px`), que erravam sempre que o cabeçalho mudava de altura.
- ⚠️⚠️ **Mede por `clientWidth`/`clientHeight`, NUNCA por `getBoundingClientRect`**: o retângulo é o
  da caixa já TRANSFORMADA, então dentro do palco girado ele volta com os lados trocados. Medido:
  368x839 em vez de 839x368, o que fazia o palco girado sair MENOR que o de pé.
- ⚠️⚠️ **O centramento do palco girado é ABSOLUTO** (`top/left 50%` + `translate(-50%,-50%)`), e não
  `place-items: center`: o Chromium recua para `start` quando o item é MAIOR que a área de
  alinhamento — e aqui ele é sempre maior, porque os lados estão trocados. Medido: o jogo ficava em
  x 213..581 numa tela de 412, ou seja, METADE fora da tela. ⚠️ Área grande não é prova de nada: o
  e2e passou com o defeito até ganhar a asserção de que a caixa cabe INTEIRA na viewport.
- A **tela cheia** passou a existir também sem console (no cabeçalho): quem esconde os controles é
  justamente quem mais quer área de jogo, e perdia o botão junto com a barra. O alvo continua sendo
  o CORPO do console quando ele existe (pedir na raiz deixaria o console num fundo preto).
- **O mesmo botãozinho VOLTA** (`use-fullscreen.ts`, consumido pela barra do console e pelo
  cabeçalho): em tela cheia ele vira "Sair da tela cheia" com o ícone de recolher. ⭐ Sair não exige
  gesto do usuário (só entrar exige), então funciona sempre — inclusive quando quem tomou a tela foi
  o jogo.
  - ⚠️⚠️ **O estado vem do NAVEGADOR, nunca de "eu cliquei".** A criança sai por Esc, pelo gesto do
    sistema ou pelo voltar do Android, e nesses caminhos ninguém avisa o botão: guardado no clique,
    ele passa a dizer "Sair" com a tela já normal e o toque seguinte não faz nada. Travado pelo
    teste que dispara `fullscreenchange` sem passar pelo botão.
  - ⚠️ A pergunta é "tem ALGUÉM em tela cheia?", e não "é o MEU elemento": com o jogo segurando a
    tela quem está lá é o `<iframe>`.
  - ⚠️ A `key` dos botões da barra é o ID, e não o rótulo: os que TROCAM de rótulo (tela cheia, som)
    eram remontados a cada toque e quem clicou pelo teclado perdia o foco no ato.
  - ⚠️ O hook LÊ o documento ao montar, além de ouvir o evento: a barra pode montar com a tela já
    cheia (a criança entra pelo cabeçalho, sem console, e depois mostra os controles) e nasceria
    oferecendo "Tela cheia" de novo.
  - **Sem `aria-pressed`, de propósito:** aqui o RÓTULO já descreve a próxima ação, e somar o estado
    faz o leitor anunciar as duas coisas. É diferente do botão de controles e do `FocusModeToggle`,
    que usam `aria-pressed` com rótulo que muda junto — não uniformizar sem pensar.
  - ⚠️ **Em tela cheia só os botões do CONSOLE são alcançáveis**: o cabeçalho fica fora do elemento
    que foi para a camada de topo (medido). É o esperado, e o que torna aceitável é justamente este
    lote: a saída mora na barra, dentro do alvo. Esconder os controles em tela cheia exige sair
    antes — dois toques, e não um.
- ⚠️ O toque atravessa o giro sem conta nenhuma: o `__szInput` mede com `getBoundingClientRect` do
  canvas DENTRO do iframe, onde a rotação de fora não existe. Medido em Chrome: o centro da tela cai
  em (400, 236) de um palco 800x480, e os quatro lados mapeiam como rotação exata.
- Sentido: `rotate(90deg)`, ou seja, a criança vira o celular no ANTI-horário (o topo do aparelho
  aponta para a esquerda) — e o cabeçalho, que gira junto, aparece no alto. Com o giro automático do
  sistema destravado o aparelho já entra em paisagem e a rotação nossa sai de cena: ela existe para
  o caso comum do giro TRAVADO.
- Testes: `tests/stage-fit.test.ts` (a régua pura, com a metade que precisa FALHAR em cada caso),
  `tests/public-player.test.tsx` (iframe não recriado, giro, proporção, fonte da mensagem) e
  `e2e/public-player-mobile.spec.ts` (geometria real em Pixel 7).

### Console estilo Super Nintendo, com os controles DERIVADOS do jogo (21/08/2026)

O pad mandava **6 teclas** (as 4 setas, espaço e Enter) — o depara certo de quando o Jogo 2D só
tinha isso. Hoje são QUATRO vocabulários de entrada: tecla livre no núcleo, 11 teclas no dropdown do
Jogo 2D (**incluindo A/D/W/S e F, que o pad não mandava**), 9 ações semânticas, 10 no Avançado e
`event.code` cru no 3D. A criança escolhia "tecla A", funcionava no computador e o jogo ficava morto
no celular.

⭐ **A descoberta que barateou tudo: tecla sintética já aciona TODAS as camadas de ação.** O Jogo 2D
converte tecla em ação (`z`/`Space`→pular, `x`/`Shift`→correr, `Enter`→começar, `Escape`→pausar) e o
Avançado faz o mesmo. Então um canal só — a tecla com `key` E `code` corretos — cobre as seis
extensões, e não foi preciso protocolo novo de entrada.

- **`@sistemazero/studio/controls`** (`describeProjectControls`) diz, a partir do PROJETO, o que cada
  botão manda. Vale já no primeiro quadro, sem piscar. Ver o CLAUDE.md do studio.
- ⚠️ **Conservador de propósito:** A (espaço) e B (Enter) e o direcional valem SEMPRE, com o que o
  pad já mandava. Jogo que o Estúdio não entenda continua exatamente jogável — o que se ganha é X, Y
  e a tira, que não existiam.
- **`console-controls.tsx`** (era `mobile-gamepad.tsx`): cruz, diamante A/B/X/Y, tira SELECT/START e
  a barra do pé, nos tokens `--snes-*` do globals.css (forma do videogame, cores da casa; as quatro
  casas preservam o SENTIDO das cores originais). A face carrega a **letra**; o significado
  ("Pular", "Soltar fogo") vai no `aria-label`, e casa que o jogo não usa fica apagada, inerte e
  fora do Tab.
- ⭐ **A cruz virou UMA superfície de toque e ganhou DIAGONAL.** Com um botão por braço, cada um
  capturando o ponteiro, o dedo nunca alcançava dois braços nem rolava de um para o outro — e andar
  em 4 direções, voo livre e nado normalizam movimento diagonal desde sempre, sem ninguém conseguir
  usar. Régua pura em `directionsAtPoint`.
- ⚠️ **Em pé a tira vai numa linha PRÓPRIA:** cruz + tira + diamante dá mais que a largura de um
  celular, e o console saía com a cruz e o A cortados nas beiradas (medido em 412px).
- ⚠️⚠️ **A seta gravada no braço tem token PRÓPRIO (`--snes-cross-ink`).** Ela contrasta com a
  CRUZ, não com o corpo do console: usando `--snes-ink` (a tinta de texto, escura porque o corpo é
  claro) a seta ficava escura sobre um braço escuro e sumia — medido em ~1,2:1. Até 11/09/2026 a
  cruz clareava no tema escuro e a tinta trocava junto; com os temas Padrão e Pink (os dois
  claros) a cruz é escura nos dois e a tinta é UMA só, clara. Travado por
  `tests/console-controls.test.tsx` (um valor, com claridade alta).
- ⭐ **No desktop o teclado passou a chegar ao jogo sem clicar nele.** O foco nasce na página de
  fora: a criança abria o link, apertava a seta e não acontecia NADA. Medido: 0 teclas antes do
  clique, 1 depois. O foco é dado quando o jogo RESPONDE, não ao montar (até lá o `<Player>` ainda
  troca de elemento).
- **Tela cheia:** pelo botão do console vai o CORPO do console, com jogo e controles juntos (medido:
  a cruz fica dentro do elemento em tela cheia). ⚠️⚠️ Quando é o JOGO que pede (o bloco "Tela
  cheia"), quem vai é o `<iframe>` e o console fica de fora — e **promover o pedido é impossível**:
  o gesto foi dentro do iframe, então a página de fora não tem ativação e o navegador recusa com
  `Permissions check failed` (medido). O que dá, e é o que fazemos, é pedir ao jogo que desenhe o
  pad DELE enquanto estiver com a tela.
- Testes: `tests/console-controls.test.tsx` (a diagonal, o rolar do dedo, o alias de letra, a casa
  apagada) + `e2e/public-player-mobile.spec.ts` (teclado sem clique, diagonal com o dedo, `KeyF`,
  pad único, tela cheia do jogo).

#### Full review do console (21/08/2026) — 5 correções

Rodada sobre o próprio lote, medindo em vez de argumentar. Duas das cinco são regressões que a
cruz-de-uma-superfície trouxe junto com a diagonal.

1. ⭐⭐ **Um SEGUNDO dedo na cruz soltava a direção do primeiro.** Com quatro botões, cada braço tinha
   captura própria e dois dedos conviviam; com uma superfície só, o `pointerdown` do segundo dedo
   reassumia o gesto e o `pointerup` DELE mandava o `keyup` — a criança parava de andar com o dedo
   ainda apertado (medido: `["keyup ArrowLeft"]` com o polegar da outra mão raspando no console).
   A cruz passou a atender **um ponteiro por vez, e o primeiro manda**. Regressão em teste, provada
   que morde.
2. ⭐ **Num celular de 320px a cruz e o diamante ENCOSTAVAM** (medido: um termina e o outro começa no
   mesmo pixel, e o diamante passava da margem do corpo). Os dois encolheram um pouco e a linha
   ganhou `gap` — em `space-between` o gap é PISO, então eles não podem mais se tocar. Hoje sobram
   12px no pior caso.
3. **A largura reservada no console DEITADO era número mágico** (`+ 380px`, da época do pad antigo).
   Virou `DECK_RESERVE_PX`, derivado do tamanho real dos controles, para não envelhecer de novo.
4. **A mensagem do pad interno corria com o "Ao iniciar" do jogo:** ela saía num tempo fixo e podia
   chegar ANTES de o `enableClassicControls` do jogo rodar — e aí voltavam dois direcionais. Agora
   ela é reforçada UMA vez na primeira resposta de palco, que é a prova de que o começo do jogo já
   rodou (é ele que cria o canvas). ⚠️ O e2e disso cobra o ESTADO final, não a contagem de avisos:
   cravar o array exato quebrou por um `off` a mais.
5. **Detalhes:** o foco só é tomado se ninguém estiver com ele (quem chegou de Tab não é puxado para
   o jogo no meio da navegação), e o `<title>` que eu tinha posto no SVG da seta saiu — mostrava
   tooltip em INGLÊS numa interface em português, e a regra do biome que eu achei que o exigia está
   desligada.

⚠️ **Conferido e NÃO é defeito:** num celular de 320px nada é cortado (cruz, tira e palco cabem);
`describeProjectControls` devolve objeto novo a cada chamada, então não há estado compartilhado entre
jogos; e a rede do `script.js` não cobre `__szInput.key('x')` do núcleo de propósito — `.key(` é
genérico demais para regex, e o caminho da IR já cobre jogo feito em blocos.

### Full review do lote acima (21/08/2026) — 4 correções

Rodada sobre o próprio lote, medindo no navegador em vez de argumentar. Três das quatro só
apareceram porque a medição foi feita em estados que os testes do lote não visitavam.

1. ⭐⭐ **O `alignItems: 'stretch'` que desamarrou a medição GRUDOU o direcional no alto.** Ele
   entrou para tirar a altura da área do palco de dentro do próprio palco (senão medir para calcular
   vira laço), mas item com altura PRÓPRIA sob `stretch` assenta no início do eixo. Medido no
   console deitado: o direcional ficava **60px acima** do centro do jogo. A linha voltou a
   `center` e quem estica é SÓ a área do palco, por `alignSelf`. Regressão em e2e (reprova em 60,5px).
2. ⭐ **O modo "preencher" no console EM PÉ era um ponto fixo auto-referente**: a altura saía de
   `area.h`, que é medida daquela mesma caixa, que é dimensionada pela altura. Não colapsava só
   porque herdava o valor do primeiro quadro, ainda em 5:3 — ou seja, o valor certo por acidente de
   ordem. Ali não existe altura a preencher (a linha cresce com o conteúdo), então a altura passou a
   sair SEMPRE da proporção. ⚠️ **O e2e desse caso NÃO reproduz o defeito** (passa com e sem o
   conserto, pelo mesmo acidente); ele guarda o resultado, e o conserto é estrutural.
3. ⭐⭐ **A janela de perguntas fechava em 10s, e o canvas do Jogo 2D Avançado só nasce quando a
   criança aperta "Começar".** Uma criança parada na tela de título por mais que isso ficava com a
   proporção padrão para sempre — justo no kit Profissional. Agora é rajada curta (6s) e depois
   insistência LENTA (2s), que para assim que o formato é conhecido e não corre com a aba escondida.
   ⚠️ "Não tenho palco" NÃO encerra a pergunta: é a resposta legítima de uma página só de HTML e
   CSS **e** a que o jogo dá enquanto a tela de título não virou canvas.
4. **O formato saía do canvas TOCADO** (ver o CLAUDE.md do studio): encostar num mini-mapa mudaria o
   tamanho do palco no meio do jogo. Passou a ser o MAIOR canvas.

⚠️ **A lição de teste da rodada, pela segunda vez neste lote:** o primeiro e2e da tela de título
passava em **455ms** — sem canvas o palco preenche a caixa, que num celular em pé já é mais alta que
larga, então "mais alta que larga" era verdade desde o começo. Cobrar a PROPORÇÃO do jogo (e afirmar
que ela ainda NÃO vale antes) fez o teste levar 8,7s, que é o tempo de esperar de verdade.

### Remediação do review final (21/08/2026)

- Trocar o id do player remonta a instância do recurso: autor, projeto, iframe, aspecto e overrides
  nunca vazam do jogo anterior enquanto a nova busca resolve.
- Face A/B/X/Y e tira SELECT/START implementam o ciclo de tecla segurada também por Enter/Espaço,
  com `keyup` em blur, troca de binding e unmount.
- Os botões invisíveis do direcional também soltam somente a própria direção em `blur`; perder foco
  antes do `keyup` não deixa a seta presa e não desfaz outra tecla ainda segurada numa diagonal.
- O protocolo `sz:pad-interno` carrega `mode: 'auto'|'always'|'off'`; nunca reduz `always` a `auto`.
- `describeProjectControls` preserva esse modo exato e mapeia a tecla explícita `z` para a face A.

## Estúdio Completo (produto vendável — 06/2026)

O **estúdio completo** (`@sistemazero/studio`) virou um PRODUTO vendável, ao lado do Mural/Clube:
item **"Estúdio"** no `nav.ts` (perto de Mural/Quarto) → rota `/estudio` (`protectedPrefixes`). O
gate é resolvido no SERVIDOR: `app/(app)/estudio/page.tsx` chama
`checkStudioAccessReadonly()` (`GET /members/access?refs=estudio-completo`, acesso pela CONTA) com
**3 estados** (full review 3ª passada): members RESPONDEU 200 e não tem o produto → `KidsLockedStudio`
(recado gentil, mascote `thinking`, prévia + **CTA de assinar a Comunidade dos Criadores** — ver
`## Telas de produto bloqueado` abaixo);
COM acesso → `StudioFullClient` (o editor pesado nem carrega p/ quem não comprou); **status ≠ 200
(gateway/token soluçou) → `KidsStudioUnavailable` ("tente de novo" + `router.refresh()`)** — não mostrar
"ainda não liberado" a quem JÁ comprou num erro transitório (mentiria que não tem acesso).
**Passe livre da EQUIPE (06/2026):** superadmin/admin/staff acessam o Estúdio Completo SEM comprar —
a rota `GET /members/access` curto-circuita `estudio-completo` p/ `true` quando `isPrivilegedActor`
(o `role` da CONTA sobrevive na sessão de perfil). É o que conserta "o admin tá sem acesso ao
estúdio". `studio-full-client.tsx` (`'use client'`, import dinâmico do package no
effect — Monaco/Blockly/IndexedDB não rodam no SSR) hospeda a navegação **lista ⇄ editor** (estado
local; o package não tem router) com `<ProjectList>` + `<StudioEditor persistence="local">` — recursos
controlados por `resolveStudioTier(levelSlug, role, unlocks?)`. O produto comprado não basta: Faísca usa
apenas as aulas; **Construtor(a) abre o Estúdio livre e o Pinta**; **Inventor(a) abre o Pensa e o Zappy**
(são os que CHAMAM IA, e o custo por uso é o motivo de adiar); a **Ponte abre no Gênio** (saiu do Mestre
em 26/07) e o Pro e "Promover para Pro" abrem somente na Lenda/equipe. As duas barras vivem em
`AI_APPS_MIN_LEVEL` e `FREE_CREATION_MIN_LEVEL` (member-shell `lib/studio-tier.ts`) — eram uma só até
14/08, e por isso o Pinta ficava preso junto com a IA. Os BLOCOS não dependem mais do rank. Projeto importado com
extensão futura é preservado, mas não abre antes da conquista. A matriz exata está em
`docs/jornada-do-criador.md`. O modo Pro livre usa WebContainer local na rota dedicada; atividades Pro
de aula usam `proRuntime` remoto via `/api/studio/pro-runtime/build`, com autorização do curso e template
autoral, sem exigir COOP/COEP no player. O botão **"Compartilhar"** usa um `share` adapter
próprio → `/api/studio/describe` + **`/api/studio/publish-standalone`** (shim sobre
`shell.routes.studioPublishStandalone`; o hub re-valida a posse do produto). **Persistência LOCAL por
NAVEGADOR + PERFIL (06/2026):** projetos no IndexedDB do aparelho, **isolados por PERFIL** — a `EstudioPage`
passa `session.id` (perfil ativo) como `viewerId` ao `StudioFullClient`, que chama
`setStudioStorageNamespace(viewerId)` ANTES da `ProjectList` → cada criança tem seu DB
`sistema-zero-studio-<perfil>` (irmãos no mesmo navegador NÃO compartilham mais a lista; acesso segue pela
CONTA). A LIÇÃO usa o store padrão (`StudioBlockView` reseta o namespace p/ `''`; lá o isolamento é pelo id
do projeto por perfil). ⚠️ **O Estúdio Completo vai virar produto do ADULTO também** (não só kids): o
mecanismo já é app-agnóstico (`setStudioStorageNamespace(session.id)` — perfil no kids, CONTA no adulto);
quando o adulto ganhar a rota, o `StudioFullClient` deve ir p/ o member-shell (reuso, não cópia) e a página
do adulto passa `session.id` igual. **LARGURA TOTAL:** o `MainContainer`
(`components/kids/main-container.tsx`, usado no `(app)/layout`) tira o `max-w-5xl` na rota `/estudio` (IDE
quer todo o espaço); demais páginas seguem com `max-w-5xl`.
⚠️⚠️ **ALTURA TRAVADA também no DESKTOP (26/08/2026):** o ramo embarcado do `MainContainer` usava
`md:h-auto md:flex-1` apostando que "a sidebar `h-screen` já trava a linha" — **medido FALSO**
quando o conteúdo DÁ altura (a galeria do Pinta com muitos desenhos): o `<main>` crescia com o
conteúdo (2204px no esqueleto real), a JANELA rolava e o rolável interno do app nunca rolava — o
sticky da barra de seleção do Pinta ficava fora da tela. Agora `md:h-dvh md:flex-none` (mesmo
remédio do mobile); com o banner de impersonação a página rola a altura do banner (como no
mobile, onde o banner TAMBÉM não é descontado — a top bar, essa sim, é). De quebra o travamento
consertou dois defeitos pré-existentes: a ProjectList do Estúdio com muitos projetos também dava
altura à página (o `overflow-auto` interno dela nunca engatava), e o puxador do modo foco
(`absolute top-1/2`) centrava no MEIO do main crescido — fora da tela.
⚠️⚠️ **Par obrigatório do travamento: `md:min-h-[36rem]` (full review 26/08)** = o piso
`min-h-[34rem]` dos frames (`embedded-app-loading.tsx`) + 2rem de `md:py-4` — **desde 07/09/2026 o
padding é ZERO e o par virou `md:min-h-[34rem]`, o `/molda` incluso desde o lote 6b)**. Sem ele, janela
desktop mais BAIXA que ~560px (snap de meia tela, zoom 175-200% — quem mais usa zoom é quem
menos pode perder o controle) fazia o piso do frame estourar contra o `overflow-hidden` e o PÉ
do app — a barra de seleção — ficava CLIPADO sem caminho de rolagem (medido: 2px visíveis a
500px; com o min-height, a página rola só o déficit de 76px e a barra volta inteira). Contrato
travado por `tests/main-container.test.tsx` (regime das rotas embarcadas + ramo normal fora do
regime + o par main↔frames); mexeu no piso de um lado, mexa no outro (o comentário do
`studio-full-client` aponta o par). **SEGUE o tema da comunidade:** o
`studio-full-client` passa `theme='light'` (constante: não há tema escuro aqui) ao `<StudioEditor>` E ao
`<ProjectList>` — assim o Estúdio não tem toggle próprio nem destoa do app (sem `theme`, o Studio mostraria
o toggle e poderia ficar em tema diferente da comunidade). ⚠️ a **CSP** (`next.config.ts`) inclui
**`script-src … data:`**: o preview injeta o script.js do aluno como `<script src="data:…">` num iframe
`srcdoc`, que HERDA a CSP do pai (só RESTRINGE) — sem `data:` o preview do estúdio/bloco não executa.
⚠️ **`media-src … data:` pelo MESMO motivo (08/2026)**: o SOM que a criança envia é embutido como
`data:audio/…` e tocado tanto pelo `<audio>` da PRÉVIA (nesta página) quanto pelo `new Audio()` do
jogo (no `srcdoc`, que herda). A diretiva nasceu sem `data:` e ninguém a atualizou quando o som
entrou → o som carregava e **não tocava**, com falha SILENCIOSA (só o console mostrava `Refused to
load media from 'data:audio/…'`; a UI não dava sinal). Travado por `tests/csp-media-data.test.ts`,
que chama o `headers()` REAL e confere todas as diretivas emitidas (a normal e a da rota Pro) —
`bun test` não enforça CSP, então esta é a única rede possível. `api/studio/publish-standalone` fica FORA do
matcher do proxy (multipart) — coberto pelo prefixo `api/studio/publish` no negative-lookahead.
**CRIAR segura o foguinho (07/2026):** o `studio-full-client` passa `onChange` ao `<StudioEditor>` que,
na 1ª edição REAL da sessão (`ctx.reason === 'autosave'`, guardado por ref — NÃO em abrir/flush), dispara
best-effort `POST /api/studio/activity` (shim `shell.routes.studioActivityDay`, DENTRO do matcher, JSON
sem corpo) → o members dá **10 XP/dia** que MOVE o streak (gated por posse do Estúdio, dedupe 1×/dia). No
sucesso, o foguinho/XP/ranking se atualizam quando o editor SAI da tela (o `router.refresh()` roda na
desmontagem do `StudioFullEditor`). É a âncora de quem já terminou os cursos
e só cria (sem publicar). Ver members §Missões "Retenção pós-cursos" (migration `0045`).
⚠️⚠️ **Nada de `router.refresh()` com o editor aberto (02/10/2026).** Relato dela: instalar o Jogo 2D
devolveu a criança a "Meus Jogos" uma vez, e na segunda tentativa não. O jogo aberto vive só no
estado do `studio-full-client` (a URL é `/estudio`), e o Next 16 troca o refresh por um
RECARREGAMENTO da página (`doMpaNavigation` em `fetch-server-response.js`) quando a resposta não
serve: o servidor foi atualizado depois que a aba abriu (build diferente, o caso comum em staging, que
publica a cada push) ou a ida voltou com erro. A primeira edição real da sessão era o gatilho (desde
que abrir deixou de contar como edição, é a instalação de extensão). A segunda tentativa não repete
porque a aba nova já está na versão nova e o beacon é um por editor aberto. Travado em
`tests/studio-full-editor.test.tsx`.

## Ferramentas do Estúdio vêm dos CURSOS (currículo, 08/2026)

A paleta do Estúdio livre deixou de ser fixa por NÍVEL: cada curso declara os blocos que libera e a
criança tem a UNIÃO dos que **concluiu E publicou no Mural**. O nível segue decidindo o MODO
(livre/Ponte/Pro). No kids isso aparece em três lugares:
- **`/estudio`**: a página soma `getStudioUnlocksReadonly()` ao `Promise.all` e decide a porta
  por **`studioGate`** (`src/server/studio-gate.ts`, sobre o `earnedStudioTier` do member-shell).
  A ORDEM é contrato: nível sem Estúdio livre → `KidsJourneyLockedStudio` (Faísca, mesmo se a
  lista não chegou); EQUIPE → abre (ignora o currículo, mesmo sem a lista); a lista não chegou →
  `KidsStudioUnavailable` ("tente de novo"); nenhum bloco conquistado → `KidsStudioWithoutTools`
  ("Suas ferramentas vêm dos cursos": o "Acenda sua Faísca" seria falso para um Construtor);
  senão abre. ⭐ **Sem reserva desde 02/10/2026** (decisão da dona): o Kit essencial do
  Construtor e a paleta do nível para os outros postos saíram, e sem curso concluído não há
  bloco. ⚠️ O editor nunca recebe a lista vazia (o Estúdio a leria como "sem restrição"). Em
  produção todos os cursos têm a lista cadastrada; em staging e no local, nem sempre, e ali o
  Estúdio pode aparecer trancado. Teste: `tests/studio-gate.test.ts`.
  ⭐ **Os ATALHOS para o Estúdio usam a mesma régua** (`canOpenFreeStudio` e
  `canOpenPensaStudioTask` recebem a resposta dos blocos): posse + `freeStudio` + algum bloco.
  Mapa, trilha, perfil, ranking, Pensa, Pinta e Molda somam `getStudioUnlocksReadonly()` (com
  `React.cache`) ao `Promise.all`. Lista que não chegou NÃO esconde o atalho (quem decide é a
  porta, com o "tente de novo").
- **`/mural-dos-criadores`**: o mesmo, p/ o remix perguntar "o que você conquistou cobre este jogo?"
  em vez de "seu nível cobre?". Blocos indisponíveis ou nenhum bloco → sem remix naquela visita.
- **`/perfil` → `my-tools.tsx` (`MyTools`)**: "Minhas ferramentas", as GAVETAS conquistadas
  (`drawersForBlocks` — 🎮 Sprites, 💥 Colisões, 🚀 Kit espaço…). Gaveta é o que torna a recompensa
  legível p/ criança; lista de ids não é. Sem nenhuma, a seção some.
  ⭐⭐ **AGRUPADO POR FAMÍLIA (14/08)**, e não é só arrumação: (a) a fileira única de pílulas crescia
  sem teto (16 gavetas com UMA extensão; passa de 40 com três) e (b) **nome de gaveta se REPETE
  entre extensões** — no catálogo real 12 folhas colidem, cobrindo 176 blocos, e `🔊 Som` existe em
  QUATRO famílias. Sem o topo do caminho as homônimas ficavam lado a lado, indistinguíveis. Uma
  `<details>`/`<summary>` por família (a mais cheia já aberta), emoji em `lib/studio-family.ts` com
  **fallback para o nome puro** — família desconhecida aparece, nunca some. ⚠️ O `<details>` é
  NATIVO de propósito: dá teclado e leitor sem JS, então a seção continua Server Component. Medido
  no navegador: `<summary>` com 44px de alvo de toque; ir de 2 para 5 famílias custa 168px.
- **Comemoração no MOMENTO em que ganha** — `celebration-watcher.tsx` (ex-`level-up-watcher`, export
  `CelebrationWatcher`) montado no layout pelo `CelebrationChrome`. ⚠️ **Watcher ÚNICO de propósito:**
  nível e ferramenta chegam no MESMO refresh (o curso que fecha um degrau faz as duas), e dois
  watchers independentes abririam dois overlays sem saber um do outro — em cima da `MuralCelebration`
  viraria fila de TRÊS. A decisão da usuária foi FUNDIR: subiu de nível → `LevelUpCelebration` com o
  ganho embutido (prop `tools`); só ganhou gaveta → `tools-celebration.tsx` (o caso comum, 7 de cada 8
  cursos). Detecção PURA em `lib/tools-gain.ts` (`diffDrawerSnapshots`/`toolsGainHeadline`), comemorando
  gaveta NOVA **e** gaveta que CRESCEU (sem a 2ª, curso que só aprofunda passaria em silêncio).
  ⚠️ Duas chaves de localStorage por PERFIL — `sz:kids:level:<id>` (a de sempre) e `sz:kids:tools:<id>`
  (`{version:2, revision, blockIds}` — **ids de bloco, NUNCA nomes de gaveta**) — **gravadas mesmo sem
  comemorar**, senão a diferença se repete a cada
  navegação e a festa vira loop; 1ª carga registra e NÃO comemora (nada de festa retroativa); queda de
  contagem é ignorada. ⭐ Guardar ID e não NOME foi o que deixou a re-chaveagem das gavetas pelo caminho
  inteiro (14/08) passar **sem migração**: uma gaveta que se PARTE em duas leva ids que já estão no
  snapshot, então as duas saem com `added === 0` e ninguém ganha festa por mudança de agrupamento.
  ⭐⭐ **ALTURA DA MODAL É CONTRATO (14/08).** Ela estourava a tela porque enumerava as gavetas DUAS
  vezes: o título montava uma frase com TODOS os nomes (em `text-2xl`, Baloo 2) e os chips repetiam os
  mesmos nomes, nenhum dos dois com limite. Agora o título **CONTA** (só nomeia quando há UMA), os chips
  param em `MAX_CHIPS` (4) com um "+N", e a família entra numa linha à parte quando o ganho é todo dela
  (`toolsGainFamily`; com mistura a linha SOME em vez de eleger uma e mentir). Medido no navegador:
  ganho de 7+3 dá 444px num celular de 667px, com o "Continuar" visível sem rolar.
  ⚠️⚠️ **NENHUMA das duas fecha sozinha.** As duas tinham `setTimeout(onClose, 7000)` e a usuária não
  conseguia terminar de ler; a de NÍVEL era a pior, porque acumula o texto do posto E o da ferramenta.
  Agora seguem as irmãs (`mural-celebration`/`lesson-celebration`), que nunca tiveram timer: sai por
  botão, Esc ou toque fora. Não reintroduzir. ⚠️ O payload é barato porque as GAVETAS são derivadas no SERVIDOR
  (`drawersForBlocks` no `CelebrationChrome`, dentro do `<Suspense>` que transmite): ~25 nomes curtos
  atravessam, não a lista de blocos. ⚠️ Confete SEM som no overlay da gaveta (vem logo depois da
  `MuralCelebration`, que já tocou; o som fica onde é raro). Sem o produto Estúdio → `drawers: []`
  (não se comemora ferramenta que a criança não pode abrir; a conquista fica guardada).
  Testes: `tests/tools-gain.test.ts` + `tests/celebration-watcher.test.tsx` (a regra da fusão).

## Ranking/foguinho ao vivo (sem deslogar) — 07/2026

As ações que rendem XP re-sincronizam o chrome (foguinho/XP/ranking/nível) na hora: aula/quiz/publicar/
rating/estúdio-submit JÁ chamavam `router.refresh()` (`lesson-player-client`/contexto). Dois complementos:
- **Resgate de missão** (`missions-panel.tsx`): o `claim()` rende XP → agora chama `router.refresh()` após
  a marca otimista local (antes só atualizava estado local → ranking ficava velho até navegar/deslogar).
- **Voltar pra tela** (`focus-refresh.tsx`, `FocusRefresh`): componente cliente montado em `/perfil` e na
  home que `router.refresh()` no `visibilitychange`→visível / `focus` (THROTTLE ~30s). Cobre o placar
  mudando por XP de OUTRAS crianças enquanto a tela fica parada — o número do ranking é calculado ao vivo
  no servidor (members `getRanking`), só faltava re-buscar. Sem polling contínuo (custo do cálculo caro).

### Ranking no desenho das telas-modelo (11/09/2026)

- **Abas no cabeçalho:** o `RankingHub` recebe o `KidsPageHeader` pronto do servidor (`header`, o
  texto continua na página) e desenha as faixas: creme (cabeçalho + `KidsTabs`), menta (o conteúdo
  da aba) e lilás. O estado da aba precisa estar nas duas faixas, por isso o hub é dono delas.
- **Pódio:** um cartão branco com 2º, 1º e 3º (ordem de DESENHO por `order-*`; a `<ol>` segue 1-2-3
  para o leitor), bloco de metal com a ALTURA da posição. ⚠️ O lugar é DITO (`sr-only` "Nº lugar",
  full review de 11/09/2026): a `<ol>` numera pela ordem no DOM e o placar é por competição, então
  num empate (1º, 1º, 3º) a contagem da lista nem bate com o que está na tela. A cor e a altura saem da `position`, não do
  índice (o ranking empata). A própria criança aparece pelo NOME com a pílula azul "você" (antes era
  "Você" no lugar do nome), aqui e na liga.
- **"Placar em pausa"** usa o `KidsEmptyState tone="pausa"` (círculo creme, ícone cinza) e o
  "Tentar de novo" RECARREGA a página: o placar vem do servidor e o `useState` do hub não se refaria
  com um `router.refresh()`.
- ⚠️ **Os números dos cartões "quanto vale cada coisa" são do SERVIDOR.** `lib/xp-sources.ts` repete
  os valores de `members/src/domain/gamification/gamification.ts` (`XP_VALUES`) e o
  `tests/xp-conformance.test.ts` lê o arquivo do members PELO CAMINHO (molde do `badge-conformance`):
  mover/renomear aquele arquivo quebra este teste, e não o typecheck. O jogo publicado no Mural só
  vira fonte para quem abre o Estúdio livre (`canOpenFreeStudio`: posse + nível).

### Meu perfil no desenho das telas-modelo (11/09/2026)

- **Faixas:** creme (cabeçalho + herói azul) → menta (jornada, feitos e "Minhas ferramentas") →
  azul-claro ("Meu cantinho" + "Proteja sua sequência") → lilás ("Minhas conquistas"). Sem
  gamificação as conquistas somem e o cantinho vira a faixa lilás (a última é sempre lilás).
- **Herói:** o avatar num quadrado de vidro (`.kids-marca-vidro`: a tinta da marca a 10% e um fio de
  35%). ⚠️ Não usar o `.kids-marca-tile` (20%) atrás de TEXTO: o branco caía para 3,7:1; o vidro dá
  4,58:1 no claro e 5,87:1 no escuro. O hover das pílulas de vidro engrossa o FIO em vez de clarear o
  fundo, pelo mesmo motivo.
- **Jornada:** linhas-cartão (o posto atual com contorno azul e "Você está aqui", o seguinte com
  "Próximo nível", os que o catálogo não alcança numa linha "Em construção"). O ladrilho dos outros
  postos é a cor do nível com a tinta `var(--card)`: branca no claro, navy no escuro (onde as cores
  de nível clareiam), sem par novo.
- **Feitos:** o ladrilho colorido sai de `badgeTone(slug)` (`badges.ts`), pela FAMÍLIA do slug, para
  conquista nova já nascer colorida. A grade de conquistas é de cinco colunas, a conquistada com o
  contorno azul e a travada num cartão branco comum (sem tracejado nem transparência).
- **Cantinho:** o cartão inteiro é o link; a pílula creme só vai para a direita quando o PRÓPRIO
  cartão tem 28rem (`@container` + `@md:`), porque a largura dele vem da grade de duas colunas.

### Início, Jornada, Trilha e curso no desenho das telas-modelo (11/09/2026)

- **Início:** o "Como funciona?" sobe para o canto do cabeçalho pelo `header` do `ChildGuide` (os
  balões seguem entre o cabeçalho e o herói). Missões por grupo (`kids-unit-cyan|rosa|verde`) no fio,
  no ladrilho e no "Resgatar"; ⚠️ o fundo do Resgatar é a cor do grupo puxada 14% para a tinta, porque
  a rosa pura dava 4,37:1 com o branco. ⚠️ Item de grade com texto `truncate` precisa de `min-w-0`:
  sem ele o cartão da missão vazava a tela no celular.
- **Jornada:** o chip amarelo "Você é <posto>" e a frase do próximo marco moram no CABEÇALHO (o
  `JourneyMap` não os desenha mais). A página fecha com os "Cursos da trilha <posto>" em
  `CatalogCourseCard layout="linha"`, com o progresso vindo de `listMyCourses` (o catálogo não sabe as
  aulas feitas). No mapa: o posto atual com o anel azul da marca, o travado claro sem borda e com o
  selo branco, e o travado também diz quantos cursos a trilha dele tem ("N cursos", em `journey-map.tsx`;
  os postos que ela pode abrir dizem "N de M cursos prontos").
- **Trilha:** cartões grandes de duas colunas (`CatalogCourseCard`, sem cor de unidade: o prop `theme`
  saiu) e, na trilha ATUAL, o cartão lilás "Próximo nível" (o que ele libera + N de M prontas).
  ⚠️ O cartão só aparece quando o catálogo LEVA até o posto (`promisedNextLevel`, full review de
  11/09/2026): com o degrau pela metade o mapa fecha com "E tem muito mais pela frente" e a frase de
  quanto falta cala, então prometer o posto aqui seria a mesma falsa esperança por outro caminho.
  E o cartão de curso COM barra ao vivo (os "Cursos da trilha") mostra só o selo pendente, como
  o da home: o marco é congelado e a barra não, então "Pronta!" apareceria ao lado de 90%.
- **Trilha de aulas:** nós e faixas de unidade CHAPADOS (a sombra dura de 5px e o `--node-shadow`
  saíram); o aperto virou `translateY(2px) scale(.97)`.

### A aula no desenho das telas-modelo (11/09/2026)

**Ampliação dos blocos (27/09/2026):** os títulos de Brinque e Experimente usam `sz-display`
(Baloo 2). A ampliação conserva badge, título, cartões e controles na mesma árvore, sem
reiniciar o jogo. Os tokens `--sz-activity-card-*` do cartão da aula também vestem o cartão
ampliado. A rolagem mantém o cabeçalho da experiência acessível em telas pequenas e com
fonte aumentada. QA: `e2e-scenes/activity-expansion.spec.ts`, junto das suítes de jogo e cena.
⚠️ O teste só guarda o `<iframe>` do jogo depois de `aria-busy="false"` (19/10/2026): o player
troca o iframe do "Carregando…" por um elemento NOVO quando o jogo fica pronto, e guardar o nó
antes disso fazia o CI falhar ou passar conforme a velocidade da máquina.

A aula é do member-shell (compartilhada com o adulto), então o kids a veste por CSS a partir dos
GANCHOS de lá (lista no CLAUDE.md do member-shell, invariante 8). ⚠️ As regras ficam FORA de camada
no `globals.css` (bloco "A AULA NO DESENHO DAS TELAS-MODELO"): o member-shell pinta com utilitárias,
e dentro de `@layer components` elas perdiam (era por isso que o raio da barra do índice nunca
mudava). Cada bloco vira cartão branco; o título da seção abre o primeiro (seletor de irmão
`.sz-lesson-section-head + .sz-lesson-block`); a borda é a `--borda-carta` e NÃO sombra, porque o
bloco usa o anel de foco em `box-shadow`. A barra de cima
(`components/kids/kids-lesson-progress.tsx`), o chip "AULA N DE M", o índice da direita e o pé
moram no `lesson-player-client.tsx`.

⭐⭐ **E o cartão do TÍTULO saiu (18/09/2026).** O nome da aula era um `<h1>` do
`lesson-player-client.tsx` e o nome da seção um `<h2>` logo abaixo, dentro de um cartão com o
índice: duas linhas de título, cada uma com a sua margem, e a seção — que é o que muda ao avançar —
por último. Hoje é UM cabeçalho só, do `LessonSections`: "aula · seção" numa linha, com o índice ao
lado, sem borda nem fundo (`.sz-lesson-section-head` ficou só com o respiro de baixo).
- ⚠️ A regra do corpo do título é `:is(h1, h2)`, nunca `h2`: o cabeçalho VIRA `<h1>` quando o player
  passa `lessonTitle`, e mirando só a tag antiga a regra morre em silêncio — o título encolhia para
  1,5rem no celular e crescia para 1,875rem no desktop.
- ⚠️ O índice fica **só no ícone abaixo de 640px** (`sr-only sm:not-sr-only`, com `aria-label`).
  Medido nos 392 pares reais de aula × seção dos manifestos: com o cartão e com o texto do botão na
  mesma linha eram 5,3 linhas de cabeçalho a 390px (pior caso 8); sem os dois, 3,2 (pior caso 4).
- ⚠️ O `loading.tsx` desta rota acompanha: ele reservava a altura do `<h1>` que saiu, e sem o
  ajuste a aula abria com pulo de layout.

⭐⭐ **E o cartão do TÍTULO saiu (18/09/2026).** O nome da aula era um `<h1>` do
`lesson-player-client.tsx` e o nome da seção um `<h2>` logo abaixo, dentro de um cartão com o
índice: duas linhas de título, cada uma com a sua margem, e a seção — que é o que muda ao avançar —
por último. Hoje é UM cabeçalho só, do `LessonSections`: "aula · seção" numa linha, com o índice ao
lado, sem borda nem fundo (`.sz-lesson-section-head` ficou só com o respiro de baixo).
- ⚠️ A regra do corpo do título é `:is(h1, h2)`, nunca `h2`: o cabeçalho VIRA `<h1>` quando o player
  passa `lessonTitle`, e mirando só a tag antiga a regra morre em silêncio — o título encolhia para
  1,5rem no celular e crescia para 1,875rem no desktop.
- ⚠️ O índice fica **só no ícone abaixo de 640px** (`sr-only sm:not-sr-only`, com `aria-label`).
  Medido nos 392 pares reais de aula × seção dos manifestos: com o cartão e com o texto do botão na
  mesma linha eram 5,3 linhas de cabeçalho a 390px (pior caso 8); sem os dois, 3,2 (pior caso 4).
- ⚠️ O `loading.tsx` desta rota acompanha: ele reservava a altura do `<h1>` que saiu, e sem o
  ajuste a aula abria com pulo de layout.

⭐ **O cartão com "O que falta para concluir / Índice da aula" SAIU do kids (13/09/2026)** e não
volta. Ele era a terceira cópia da mesma conta: a barra do topo recebe as mesmas `requirements` e
já mede as atividades, e o índice já marca "Atividade pendente" na seção. O **"o que falta para
concluir" não existe mais aqui**; o **índice desceu para o cabeçalho da seção** (título à esquerda,
índice à direita, SEMPRE na mesma linha, inclusive no celular). Isso revoga a linha do plano de
design de 11/09 que pedia a barra como cartão branco de raio 16. No member-shell a bifurcação é a
flag `kids` (o `sz-lesson-toolbar` segue existindo no ADULTO e no ensaio do admin, que não leem
este arquivo), e os dois únicos testes que exercitam o caminho do kids estão em
`tests/lesson-sections.test.tsx` — o resto do arquivo renderiza sem a flag, ou seja, testa o
adulto. Chips das atividades em cor sólida (Crie/Brinque/Desenhe no
verde, sem o gradiente) e o quiz sem cartão dentro de cartão (painel `bg-background`; aprovado =
bloco azul chapado). O fundo da aula ficou liso (a `.kids-field` de pontinhos saiu).

⭐⭐ **E em 30/09/2026 o "o que falta" ganhou uma casa nova: a faixa do RODAPÉ FIXO.** Não é o
cartão de cima voltando: é UMA linha acima dos botões, com o ícone da razão num ladrilho colorido
(`LessonSectionStatus` do member-shell, ganchos `sz-lesson-status*`), que diz por que o "Próxima
seção" está travado e fica verde ("Tudo pronto nesta parte. Pode seguir!") quando a seção fecha.
Decisão dela entre três lugares. O que muda AQUI é o material, no bloco "O QUE FALTA PARA SEGUIR"
do `globals.css`: fundo `--band-creme` (pendente) e `--band-menta` (pronto), ladrilho do ícone na
família do chip (cyan padrão; verde para experimentar/criar/desenhar; laranja para quiz,
certificado e ação da plataforma; cinza para o que espera o professor ou a seção anterior), Nunito
700/15px, cantos de 16px, "+N" em pílula. As frases vêm do core na voz da criança (ver o CLAUDE.md
do member-shell); o `completionMessage` do `lesson-player-client` virou TEXTO na mesma voz e só
aparece quando a seção não tem itens próprios.

⭐⭐ **Materiais complementares viraram um BLOCO (19/09/2026).** O `<details>` "Materiais de apoio",
pregado no pé de toda seção e alheio à ordem que ela monta, e o card "Materiais da aula" no pé da
página SUMIRAM os dois. Hoje é um bloco (`materials`) com uma lista ordenada de arquivos, imagens,
recados, links e vídeos, que aparece no ponto em que ela o colocou — inclusive embaixo do vídeo, na
coluna do conteúdo. O desenho é do member-shell (`MaterialsBlockView`, um só para os dois apps, sem
cor por dentro) e quem o veste é o `globals.css` daqui, pelos ganchos `sz-lesson-materials*`.
O caderno com `bookPreview: true` mantém esse download na esquerda e coloca a leitura 3D do mesmo
PDF na direita quando houver espaço (ou depois do download em tela estreita).
O `kids-lesson-attachments.tsx` foi APAGADO e a linha de arquivo herdou o desenho dele (bolinha da
  marca, nome truncado, tipo/tamanho e relevo 3D). A ação “Baixar” aparece numa pílula explícita
  à direita, usando `--pen-acao`; o componente compartilhado também mostra a preparação e confirma
  o arquivo recebido. O chip é **"Consulte"** (`Backpack`, `kids-unit-cyan` — a mesma cor e o
mesmo ícone do card que ele substituiu): era "Materiais" até 06/10/2026 e "Baixe" por um dia, e a
dona escolheu em 07/10 UM nome que sirva para arquivo, link do Como fazer, vídeo e recado, porque
cada fase tem UM bloco de materiais só, que mistura os tipos. ⚠️ Materiais são opcionais por padrão; apenas os arquivos marcados
pela autora como obrigatórios travam a seção, em conjunto com outros critérios como 90% do vídeo.
O arquivo marcado mostra “Obrigatório para avançar”. ⚠️⚠️ O item de arquivo aponta para o
ANEXO da aula pelo id e nunca carrega a URL — as regras, e o porquê, estão no CLAUDE.md do
member-shell.

⭐ **O chip dos blocos INTERATIVOS (14/09/2026).** Experimentação, demonstração, pergunta curta e
experiência em HTML não tinham o selo colorido dos outros blocos — tinham uma linha de texto solta
("Experimentação", "Atividade essencial"). ⚠️ Eles não passam pelo `BlockRenderer` daqui: o
`LessonSections` manda `kind: 'interactive'` direto ao `InteractiveLessonBlock` do member-shell, e
fazê-los passar significaria mexer no `parseLessonBlock`, no union `ParsedLessonBlock` e no desvio
de lá — refator grande por um chip. O caminho é o gancho **`sz-lesson-chip`** + `data-chip`: o
member-shell põe classe, ícone e rótulo (VERBO, como os outros: **Experimente**, **Observe**,
**Responda**, **Brinque**) e o `globals.css` daqui veste a MESMA pílula do `BlockChip`, com as
mesmas famílias de cor — experimentar e brincar no verde ("Crie"), observar no azul ("Assista"),
responder no laranja (o do quiz). **Mexeu num, mexa no outro.** ⚠️ Em pergunta/HTML o chip
SUBSTITUIU o texto de obrigatoriedade, que já tem linha própria logo acima do bloco
(`sz-lesson-requirement`); era a segunda cópia da mesma informação.

⭐ **E um bloco que sumia voltou:** a ENTREGA por galeria (`studio`/`pinta` com `gallery`)
colocada numa SEÇÃO não aparecia em lugar nenhum — o painel do conteúdo filtrava por kind e a
lista da ferramenta descartava a galeria. Detalhe no CLAUDE.md do member-shell.

⭐⭐ **A cena virou um CONSOLE (18/09/2026).** Relato dela: *"a aparência geral da experiência, e isso
conta instrução do Zappy, cena e controles da cena, tem que parecer que são uma única unidade e fazem
parte de um jogo"*. Instrução, pista, mundo, frase e bancada passaram a morar numa moldura só, e o
placar de dentro do palco passou a ser o do Jogo 2D (o `drawScore` e os corações do runtime, pela arte
compartilhada). É tudo do member-shell — o desenho, as regras e as armadilhas estão no CLAUDE.md de lá,
em "O CONSOLE" e "O placar é o do Jogo 2D". O que muda AQUI é só o material: o console veste o tema do
PERFIL (cartão, borda, cor de ação), e não o deck escuro do jogo. Foi o meio-termo que ela escolheu
depois de ver três propostas numa maquete descartável.

⭐⭐ **O console virou o v2 (30/09/2026).** Pedido dela: o experimento com olho de diretor de arte.
A anatomia (dois painéis num deck, a faixa em ladrilhos, o palco com moldura escura de tela de
jogo, a frase da situação sob o mundo, "Sua vez" na bancada, a lista "O que você já descobriu")
mora no member-shell (§"O CONSOLE v2" do CLAUDE.md de lá). O que muda AQUI é o MATERIAL, por
variáveis em `.sz-lesson-sections .sz-scene-console` (bloco "O CONSOLE v2 da experiência" do
`globals.css`): deck em `--pen-sup2`, moldura no navy `--menu`, momento no `--kids-verde` do chip
"Experimente", situação em `--band-amarelo`, descoberta feita em `--band-menta` com
`--success-foreground`, pendente em `--band-creme`. Decisões dela na maquete: pendente trancada e
NEUTRA (sem o gesto que falta), moldura no PALCO (revoga o "mundo de borda a borda, reto" da maquete
de 18/09, no CLAUDE.md do member-shell), valores da
faixa ESCUROS com a cor do par só na bolinha. Teste: `tests/lesson-scene-console-v2.test.tsx`.
⚠️ A maquete aprovada é `tmp/maquete-experiencia.tsx` (fora do git): não apagar enquanto a tela
não bater com ela. ⭐⭐ No AMPLIADO o mundo NUNCA rola por dentro (01/10/2026, relato dela: "a
cena é o mais importante, tem que estar sempre visível; se for para ter barra de rolagem, tem que
ser no card inteiro"): o palco encaixa pela altura em todo tipo de cena (conta e medição no
member-shell, `lib/scene-encaixe.ts`; o CSS daqui não muda nada) e, se não couber, quem rola é o
cartão do mundo. Um harness descartável em `tmp/diag-cenas/` (serve + spec, fora do git) abre
QUALQUER experiência dos manifestos por `?aula=<slug>&block=<key>` e mede quem rola no ampliado:
foi assim que as 56 experiências × 4 janelas foram conferidas. ⚠️ O e2e das cenas RODA nesta máquina pelo runner (`bunx playwright test --config
playwright.scenes.config.ts`, ~80 s): é a régua do console (palco e botão de executar inteiros à
vista; a 320px sem rolagem lateral; a 1920×600 o svg inteiro no ampliado) e deve rodar ANTES de
qualquer review de CSS da cena — em 30/09 dois achados de um full review passaram no Windows e
caíram no Linux do CI (fonte mais larga). O que NÃO funciona é o `chromium.launch()` avulso num
script (trava no launch); para prints soltos use o Chrome instalado por linha de comando
(`chrome.exe --headless=new --screenshot=… <url>`) contra o harness
`bun e2e-scenes/fixtures/serve.ts` (:5198), que compila o CSS UMA vez ao subir.

⚠️ **A cena agora divide a tela como o Estúdio, e o teto dela subiu para 680px** — a régua é do
member-shell (`lib/lesson-split.ts`), com o porquê no CLAUDE.md de lá. O que muda AQUI é o que se
vê: seção com cena + conteúdo abre lado a lado numa coluna ≥1080px; seção cujo ÚNICO bloco é a
cena (ou o Estúdio) ocupa a largura toda em vez de deixar meia tela vazia; e coluna estreita com
cena EMPILHA, sem as abas "Ver exemplo"/"Criar". Cumprir o objetivo também deixou de travar os
controles da experimentação (Desfazer, Recomeçar e Ligar som seguem vivos, inclusive ao reabrir a
aula) — a marcação da seção continua sendo de primeira vez e não se desfaz. ⚠️ "Uma pista" SOME ao
concluir desde os consertos do review do lote 2 (a caixa já sumia, e o clique mudo contava pista para
o professor); ver o CLAUDE.md do member-shell.

⭐⭐ **A barra do topo NUNCA some (09/2026), e a régua tem três degraus** — pura em
`lib/lesson-progress.ts` (`vistaProgressoAula`), pintada pelo `KidsLessonProgress`:
(1) com `lesson.sectionProgress` ela mede a CONCLUSÃO conferida no servidor ("67%"); (2) sem ele e
com 2+ seções, a POSIÇÃO no percurso ("Seção 2 de 5"); (3) sem ele e com UMA seção, as atividades
obrigatórias ("1 de 2 atividades"). Sem nada a medir, vira o espaçador — inventar número seria pior.
⚠️ Os degraus 2 e 3 não são enfeite: o members devolve `sectionProgress` **undefined** para conta
PRIVILEGIADA (`get-lesson.service.ts`, `privileged ? undefined : …`) e para aula em que nenhuma
seção tem `completion` — e a migration `0080` agrupou TODA aula legada numa seção sem critérios.
Ou seja, a dona (admin) nunca via a barra, e o `loading.tsx` reserva o espaço dela: sobrava um vão.
⚠️ Aula "em breve" não mede atividade (o único requisito é o próprio bloco, que a criança não pode
cumprir). A posição vem do `onSectionChange` do `LessonSections` (ver o CLAUDE.md do member-shell),
porque o índice muda no CLIENTE e o `learningProgress.sectionId` só se mexe num refresh.

⭐ **A divisória do lado a lado ficou visível** (`.sz-lesson-split-handle`/`-grip` no bloco da aula
do `globals.css`, fora de camada): 44px de alvo, fio em `--linha-carta` (⚠️ NUNCA `--borda-carta`,
que é `transparent` no tema Padrão) e uma pastilha de três pontinhos PARADA no meio dos painéis.
Acende na cor de ação por `[data-resize-handle-state="hover"|"drag"]` (a lib marca "hover" já na
folga de 6/20px, antes de o dedo encostar). ⚠️ Nada aqui pode criar contexto de contenção
(`contain`, `container-type`, `transform`, `filter`): foi o que prendeu o `position: fixed` do
"Expandir" do Estúdio e derrubou o `@container` em `c21f576d`. O achado que consertou o arrasto
(a divisória tinha ZERO de altura) está no CLAUDE.md do member-shell.

⚠️ **A pastilha já foi `sticky` no meio da viewport e a dona reprovou (13/09/2026):** ela deslizava
pela divisória a cada rolagem ("ficou estranho o fato de ela se movimentar ao rolar a tela"). Hoje
ela é `margin: auto` + `position: relative` sem deslocamento, e não se mexe; quem garante o alcance
ao rolar é o FIO de alto a baixo, que é a zona de arrasto inteira. Não reintroduzir o `sticky`.
⚠️⚠️ As duas declarações que sobraram no lugar dele são load-bearing, e as duas foram achadas no
full review do próprio lote: **`margin: auto`** centra sem depender do `items-center`/`justify-center`
que o member-shell põe no handle (tirar o `sticky` tinha criado essa dependência invisível em
utilitárias de outro pacote); **`position: relative`** só devolve a CAMADA DE PINTURA — o fio é
`absolute`, e elemento posicionado pinta acima de item de fluxo, então com o `::after` estático o
fio passava a CORTAR a pastilha ao meio. Medido no navegador: margem 573px/10px (centro exato) e
0px de deslocamento ao rolar 400px. No mesmo lote os
limites do arrasto mudaram (o Estúdio encolhe até 380px e o lado a lado só liga com coluna ≥1080px)
— a régua é `lib/lesson-split.ts` do member-shell, com o porquê no CLAUDE.md de lá.

⚠️ **O Estúdio e o Pinta da aula ENCOLHERAM** (`h-[36rem] lg:h-[40rem]` e `h-[34rem] lg:h-[36rem]`;
eram 44/60rem e 40/52rem): 960px de altura numa coluna de metade da tela viravam um retângulo
comprido. Quem quer mais espaço usa o "Expandir". A mudança é no member-shell, então **vale também
no adulto** (como sempre valeu a altura de lá).

## Telas de produto bloqueado (Estúdio/Pinta/Pensa/Molda/Clube/Mural + Comunidade), revistas em 20/10/2026

As 6 telas de produto que a CONTA não tem (nunca assinou ou a assinatura acabou),
`kids-locked-{studio,pinta,pensa,molda,clube,mural}.tsx`, são **wrappers finos** do componente
compartilhado **`kids-locked-product.tsx`** (`KidsLockedProduct`, Server Component): mascote
dormindo + título (o nome do produto) + pílula **"Parte da Comunidade"** + prévia (`preview`) + o
**cartão da Comunidade dos Criadores** na faixa lilás. Cada wrapper passa `product` (a chave de
`LOCKED_PRODUCTS`), `title`, `intro` e `preview`; os quatro de ferramenta aceitam `opensAt`.

- **A promessa antiga era falsa** ("fica tudo liberado" com a assinatura). Na Comunidade as
  FERRAMENTAS abrem por posto da Jornada; só o Clube e o Mural abrem direto com a assinatura.
  Copy aprovada: título do cartão "O {Estúdio|Pinta|Pensa|Molda|Clube|Mural} faz parte da
  Comunidade dos Criadores"; ferramentas: "Na Comunidade, cada posto da Jornada abre ferramentas
  novas. O Pinta abre no posto Construtor(a). Chame o seu responsável para ver com você como
  entrar na Comunidade."; Clube: "Com a assinatura, o Clube abre para você conversar com a turma
  e mostrar as suas criações. …"; Mural: "Com a assinatura, o Mural abre para você publicar e
  comentar. …". Botão **"Ver com o meu responsável"** (`target="_blank"`). A frase mora em
  `lockedProductText`, e o pedido ao responsável é o `LOCKED_PRODUCT_ASK`.
- **Quem volta depois do fim da assinatura e já chegou ao posto** (`journey.earned` cobre a
  ferramenta, `toolEarnedInJourney` de `lib/tool-opens-at.ts`; as capacidades ficam com a
  criança): "Você já chegou ao posto Construtor(a). Com a assinatura, o Pinta volta a abrir para
  você. …" (sem posto conhecido, só a volta). As páginas passam `earned` junto do `opensAt`.
- **O posto vem da política, nunca digitado:** `toolOpensAtLevel(tool, journey)`
  (`lib/tool-opens-at.ts`) roda o MESMO `kidsCreativeToolAvailability` do core como se a criança
  começasse sem capacidades (o real responde `not-included` sem posto para quem não tem o
  produto), e o nome sai do `levelInfo` (o mesmo "Construtor(a)" do `/criar`). Política pausada,
  sem horizonte, prévia da equipe ou jornada indisponível → `null`, e a frase do posto sai
  inteira. As páginas (`/estudio`, `/estudio/pro/[id]`, `/pinta`, `/pensa`, `/molda`) já tinham a
  gamificação em mãos e passam `<ToolRouteRecado screen={<KidsLockedPinta opensAt={…} />} />`
  (o `ToolRouteRecado` aceita o componente sem props OU o elemento montado).
- **Link:** a página de continuidade com UTM, `comunidadeContinuarUrl(origem)` em `lib/links.ts`
  (`…/kids/comunidade-dos-criadores/oferta/continuar?utm_source=plataforma&utm_medium=app&utm_content=<origem>`),
  aqui `ferramenta-<estudio|pinta|pensa|molda|clube|mural>`. Os outros links da Comunidade usam
  o mesmo helper com origem própria: `perfis-nao-incluidos` (`ProfilesNotIncluded`),
  `pais-limite-perfis` (`ProfileAllowanceNote`), `criar-oficinas-ao-vivo` (`/criar`). A constante
  `COMUNIDADE_OFERTA_URL` (sem UTM) segue como base dos links derivados. Constante nomeada, NÃO
  env (kids segue sem `FUNNEL_URL` de env).
- **Guarda:** `tests/copy-produto-bloqueado.test.tsx` reprova "tudo liberado" em qualquer texto
  de tela do `src/` e trava a pílula, o título, o pedido ao responsável, o botão, o
  `utm_content=ferramenta-` e o posto vindo da política (seed: Estúdio e Pinta no Construtor(a),
  Pensa no Inventor(a), Molda no Explorador(a) de Mundos).
- **Pensa (Canvas "Estados", 20/10/2026):** a prévia virou os três passos que o Pensa faz
  ("Conte a ideia do jogo, escrevendo ou falando", "Confira o plano que o Zappy monta com você",
  "Construa uma missão de cada vez no Estúdio, no Pinta e no Molda") em ladrilhos âmbar
  numerados (`numbered`, opcional no `KidsLockedProduct`; as outras telas seguem com emoji). A
  antiga prometia "desenhar as telas e o fluxo do jogo". Quem já conquistou lê que os jogos e os
  planos estão guardados. O posto que falta (`KidsJourneyLockedPensa`) diz "O Pensa abre num
  próximo posto da Jornada" (`heading`/`detail` opcionais no `KidsJourneyLockedProduct`), e o
  `KidsPensaUnavailable` virou "O Pensa não abriu agora" com "Tentar de novo" e "Ir para o
  Estúdio". O cartão da Comunidade não mudou (sem fluxo de "mostrar para quem cuida da conta").
- ⚠️ **NÃO usar `KidsLockedProduct` na tela genérica `KidsLockedSpace`** (coringa de qualquer
  espaço do hub, que pode ser gateado por curso/cargo e não só pela assinatura: o botão prometeria
  errado); a genérica fica sem CTA. As telas transientes `kids-*-unavailable.tsx` ("tente de
  novo"), o posto que falta com o produto comprado (`KidsJourneyLocked*`) e a trava de aula
  `kids-locked-lesson.tsx` são gates diferentes e seguem sem o cartão da Comunidade.

**Na área dos pais (20/10/2026):**

- **Assinatura encerrada:** em Conta, só o cartão da Comunidade Kids `EXPIRED` ("Encerrada") mais
  recente mostra **"Ver como continuar"** (`SECONDARY_ACTION`, `utm_content=pais-assinatura`), pela
  régua `comebackSubscriptionId` do member-shell (`lib/subscription-comeback`). `CANCELED`
  ("Cancelada") ainda dá acesso até o fim do período pago mais a carência: sem botão (a família
  pagaria duas vezes), e enquanto o período pago derivado (última cobrança + intervalo) não
  terminou, o cartão diz "O acesso continua até o fim do período já pago.". Uma Kids Ativa esconde o
  botão; a Pendente não conta. ⚠️ A view pública do payments não tem SKU, slug nem produto, só o
  nome do produto: a Kids é reconhecida pelo nome (`isKidsComunidadeSubscription`: começa com
  "Comunidade dos Criadores" e NÃO tem "adult"). A oferta principal Kids cobra como "Comunidade dos
  Criadores"; a adulta leva "(adultos)" no nome (a principal adulta passa a gravar esse nome no
  funil).
- **Perfil que fez 18 anos:** o perfil Kids NUNCA é cortado aos 18; continua funcionando. Na página
  da criança (`child-client.tsx`), com data de nascimento e idade ≥ 18, um aviso diz "{nome} fez 18
  anos. O perfil Kids continua funcionando enquanto a sua assinatura estiver ativa, com os projetos
  que já estão aqui. Agora {nome} também pode ter uma conta própria na área adulta, que começa nova
  e usa o mesmo Estúdio.", com **"Conhecer a área adulta"** (`areaAdultaContinuarUrl('pais-perfil-18')`,
  que repassa ao `comunidadeAdultoContinuarUrl` do member-shell) e **"Arquivar perfil"**, que reusa
  o arquivamento do editor (`_components/remove-profile.tsx`: `archiveProfile`,
  `showProfileActionError` e a MESMA confirmação `RemoveProfileDialog`). A idade é contada no dia de
  São Paulo (`profileAgeOn(birthDate, saoPauloDayKey())`, `lib/profile-age.ts`): servidor e
  navegador chegam ao mesmo dia, sem diferença na hidratação.
- **Arquivar** (`archiveProfile`): o `DELETE` arquiva no Auth (`status = 'archived'`, nunca apaga;
  não há como desarquivar pela plataforma, então a tela não promete volta). O limite do Auth conta
  só perfis `active`, então a vaga volta. A falha leva o código do servidor: `PARENT_REAUTH_REQUIRED`
  vira `StudyRequestError` com esse código, e `showProfileActionError` mostra o atalho "Entrar de
  novo". Diálogo: título "Arquivar perfil", botão "Arquivar", texto "Arquivar o perfil de {nome}?
  Ele sai da sua conta e libera a vaga do plano, e {nome} deixa de entrar com ele. O progresso e os
  projetos ficam guardados, mas não aparecem mais na plataforma." (sem "criança": serve ao perfil de
  quem fez 18). O botão do formulário de edição também diz "Arquivar perfil".
- **Data de nascimento obrigatória (23/10/2026, decisão da dona):** o formulário do perfil
  (`ProfileForm`, `components/kids/profile-management.tsx`) tem o campo "Data de nascimento da
  criança" com `required`, não salva sem ela ("Informe a data de nascimento da criança.", só depois
  da primeira tentativa de salvar) e explica o porquê embaixo (a idade para a equipe e o aviso dos 18
  anos; nunca aparece para outras crianças). O balão do tutorial dos pais, o guia de boas-vindas
  (`lib/guide.ts`, "coloque o nome e a data de nascimento dela") e a Ajuda (`pais/ajuda`) pedem a
  data; nada diz "opcional". O Auth e o BFF também recusam criar sem data ou apagá-la.
- **Perfil antigo sem data de nascimento:** a página da criança mostra o aviso "Falta a data de
  nascimento de {nome}. Ela é obrigatória: …" com "Informar a data" (o formulário de edição, que só
  salva com a data). O perfil continua funcionando até a data ser informada. Se o perfil já é de quem tem 18 anos ou mais, a
  data não entra (`PROFILE_AGE_RESTRICTED`, a regra do Auth para qualquer data nova de 18+): na
  EDIÇÃO a recusa diz "A plataforma só aceita datas de quem tem menos de 18 anos. O perfil continua
  funcionando." (`profileAgeMessage(true)`); na criação segue "Esta comunidade é para crianças
  menores de 18 anos.".
- Testes: `tests/parent-surfaces.test.tsx` (o botão só na Kids Encerrada, a Cancelada e a Ativa sem
  botão), `tests/parents-area.test.tsx` (o aviso dos 18, o arquivamento confirmado, o código do
  login recente e o convite da data), `tests/guide-components.test.tsx` (a recusa da data na
  edição) e `tests/copy-produto-bloqueado.test.tsx` (a volta de quem já chegou ao posto).

### O molde das telas de recado (11/09/2026)

Essas telas não têm imagem-modelo, então seguem a régua das que têm. Todas passam por
**`kids-recado.tsx`** (`KidsRecado`): faixa creme, cartão branco no meio com a arte, a pílula amarela
do motivo (`chip`), o h1, as frases, os botões em pílula chapada e a letrinha miúda (`footnote`);
`closing` abre a faixa lilás com um `KidsClosingCard` (a Comunidade dos Criadores no produto
bloqueado). Usam o molde: `KidsLockedProduct`, `KidsJourneyLockedProduct`, `KidsJourneyLockedStudio`,
`KidsLockedCourse`, `KidsLockedLesson`, `KidsLockedSpace` e `KidsAccessUnavailable` (e, por ele, as
cascas `kids-*-unavailable`). Antes cada uma escrevia a coluna à mão, e quatro já tinham drifado
(duas sem faixa, três tamanhos de título, dois botões). ⚠️ O `KidsAccessUnavailable` fica SEM a
pílula do motivo, de propósito: é a nossa conexão que tropeçou, não algo a festejar nem a explicar.

⚠️ **Nas rotas de ferramenta (Estúdio, Pinta, Pensa, Molda) o recado vai dentro do
`ToolRouteRecado`** (`tool-route-recado.tsx`, `<ToolRouteRecado screen={KidsLockedPinta} />`).
Essas rotas travam a altura na janela e cortam o que passa (o regime dos apps embarcados do
`MainContainer`), e o recado não rola por dentro: sem a caixa, medido na conferência, 440px do
produto bloqueado ficavam cortados sem rolagem num celular de 390×700, e 370px numa janela desktop
de 560px de altura (full review de 11/09/2026). No celular a caixa desce por baixo da barra de abas
e reserva o espaço dela (`-mb-24 pb-24`), que a última faixa devolve e pinta
(`last:-mb-24 last:pb-24`): o mesmo par do `<main>` das páginas comuns, sem rolagem à toa numa
janela alta. `tests/tool-route-recado.test.tsx` trava o par e varre as cinco páginas: nenhuma
devolve um `Kids*` solto.

### As telas fora do `(app)` e os estados de erro (11/09/2026)

Também sem imagem-modelo, na mesma régua. Uma tela INTEIRA fora do grupo `(app)` (a grade de
perfis, o formulário e as compras dos pais, `/responsavel`, o Atendimento) usa **`KidsScreen`**
(`kids-screen.tsx`): um `<main>` com uma faixa só, do topo ao pé. A classe da faixa,
`KIDS_SCREEN_BAND`, anula o `last:-mb-24 last:pb-24` da `KidsBand` (fora do `(app)` não há barra de
abas por baixo, e a margem abriria 96px de rolagem à toa) e centra o conteúdo na altura;
`align="start"` deixa as telas de LISTA no alto. As telas de recado inteiras (`ProfilesUnavailable`,
`ProfilesNotIncluded`, o 404 da raiz e os `error.tsx` do `/jogar` e do `/validar`) passam a mesma
classe pelo `bandClassName` do `KidsRecado`.
- O `error.tsx` do `(app)` e a validação do certificado (`/validar/[id]`) também são `KidsRecado`,
  sem a pílula do motivo (foi a gente que tropeçou, ou é um veredito). O `global-error.tsx` fica
  de fora: ele não recebe o `globals.css`.
- Entrar, esqueci e redefinir: o `Card` do ui com `AUTH_CARD`/`AUTH_TITLE` (`auth-card.ts`). O
  `Card` pinta com utilitárias, então o `.kids-carta` (em camada) perderia para elas. O painel de
  marca virou o herói azul (`.kids-marca`), sem as bolhas e as estrelinhas.
- Os `Button` do ui nessas telas ganham a pílula e os 44px pelo CONTÊINER
  (`[&_button]:min-h-11 [&_button]:rounded-full`): o ui desenha 36px com cantos de 8px, e o
  `perfis-client` está a poucas linhas do teto de 600 do `component-boundaries`.
- Perfil público (`/crianca/[id]`): herói azul como o do Meu perfil, e a seta volta para a
  Comunidade (`inner` do item no `nav.ts`). O Quarto ganhou cabeçalho com a seta para Meu espaço
  (`quarto-header.tsx`, o mesmo no `loading.tsx`).
- Esqueletos (`loading.tsx`): imitam a página que carregam (as mesmas faixas e o formato dos
  cartões), para a tela não pular quando os dados chegam.

### Mural e Clube no desenho das telas-modelo (11/09/2026)

As peças de moldura moram em `kids-space-sections.tsx` (cabeçalhos, painel "CANAIS", fechamentos);
o `kids-space-content.tsx` só compõe e o `kids-space-view-client.tsx` (teto de 625 linhas do
`component-boundaries`) ganhou apenas o estado do filtro.
- **Filtros do Mural** ("Todos os jogos", "Mais jogados", "Novidades") são ORDENS de verdade no hub
  (`?sort=`, ver o CLAUDE.md do hub); `mural-sort.ts` é a régua (a padrão é a AUSÊNCIA do parâmetro).
  Trocar o filtro recarrega a lista do zero: o `loadThreads` depende do `sort`, e o cursor do hub
  carrega a ordem. O "Da minha turma" da imagem ficou de fora: não existe turma no sistema.
  ⚠️ A paginação dos tópicos mora em `use-thread-pages.ts` (full review de 11/09/2026): cada
  recomeço (canal, filtro, recarga depois de postar) abre uma VEZ nova, e uma página pedida na
  vez anterior que chega depois é descartada. Antes, um "Carregar mais" em voo na ordem antiga
  emendava a página dele na lista nova; e até a primeira página nova chegar o botão seguia com o
  cursor antigo, que o hub recusa na ordem nova (hoje ele some nesse intervalo). A falha do
  "Carregar mais" mostra recado de criança, nunca a mensagem do hub
  (`tests/mural-sort-race.test.tsx`, que monta o Mural com respostas adiadas).
- **Faixas:** cabeçalho no creme, Mural no menta e Clube no azul-claro, fechamento no lilás. O
  "Publicar um jogo" do fechamento do Mural usa a MESMA régua do remix (`onRemix` presente = posse do
  Estúdio + Estúdio livre na jornada), para nunca levar a criança a uma tela trancada.
- **Clube:** o nome do espaço mora DENTRO do herói azul (`KidsHero titleAs="h1"`), com o sino e os
  Combinados em pílula branca (`ClubeCombinados variant="heroi"`). O estado vazio do canal usa
  `emptyTitle`/`emptyText` (`channel-presentation.ts`): as MESMAS palavras do `emptyState`, partidas
  em título e frase. A pílula creme "Escreva uma mensagem para a turma…" abre o mesmo formulário do
  "Começar conversa" e leva o FOCO ao título dele: ela fica no pé da lista e o formulário abre no
  topo do cartão, então sem isso a criança clicava e, na vista dela, nada acontecia. Os combinados (`COMBINADOS`, exportado) aparecem também no fechamento.
- **Autor sem foto** mostra a INICIAL na bolinha (`AuthorBadge` passa `name`), e não o boneco
  genérico igual para todo mundo.
- ⚠️ **O sino mora no herói, e o herói não pode cortar** (full review de 11/09/2026): só a forma
  `alto` do `KidsHero` tem `overflow-hidden` (a ilustração); na `faixa` a lista do sino sumia no
  meio do azul. A lista abre para a DIREITA no celular (lá o sino fica à esquerda, e ancorada à
  direita ela saía da tela) e para a esquerda do `md` em diante. O botão e a lista pintam
  `text-foreground`: dentro do herói a tinta herdada é a branca da marca, e o ícone e os títulos
  saíam brancos sobre o cartão branco. Abrir mostra as respostas NOVAS (guardadas na hora do
  clique) e só então as marca como vistas; antes, marcar zerava a lista no mesmo clique.
- **O Clube não rola de lado no celular:** a grade é `grid-cols-1` (a coluna `auto` crescia até
  a fileira inteira de canais) e a fileira é `relative` (o "com novidades" `sr-only` é absoluto e
  escapava do recorte). Medido a 390px: a página rolava 62px de lado. Testes:
  `tests/clube-activity-bell.test.tsx` e `tests/kids-space-content.test.tsx`.

### Hub/fórum (compartilhado)

Porta kids do fórum compartilhado (`@sistemazero/hub` via member-shell). A LÓGICA do
BFF (clients do hub, **redação do `authorId` de terceiros**, validação Zod de
título/corpo/emoji/motivo) vive no **member-shell** (`createHubRoutes`); os `route.ts`
em `src/app/api/hub/*` são shims de 3 linhas e `/clube-dos-criadores` +
`/mural-dos-criadores` entram nos `protectedPrefixes` do `proxy.ts`. A UI é PRÓPRIA
(tom kids): `app/(app)/clube-dos-criadores/page.tsx` e
`app/(app)/mural-dos-criadores/page.tsx` → `kids-space-view-client.tsx`
(canais, tópicos, respostas, reações OTIMISTAS com allowlist de emojis, "Avisar
professor" por modal — sem `window.prompt` —, anexos via `AttachmentUploader`/
`AttachmentList` do shell, paginação por cursor: query **`cursor`** p/ tópicos e
**`after`** p/ respostas — casam com os route handlers). **Privacidade (NÃO
regredir):** o BFF redige o `authorId` de terceiros; a UI só rotula "Você"/"Colega"
comparando com o `viewerId` da sessão (ninguém EXIBE id). Corpo de tópico/resposta =
**`renderUgcMarkdown`** (modo RESTRITO — full review 19/06: SEM `<img>` externo, que seria
pixel-rastreador entre crianças, e links só como TEXTO; o write do hub ainda strippa `![](…)` na
origem). Imagem legítima segue pelo anexo re-encodado. ⚠️ Em corpo de ALUNO use `renderUgcMarkdown`,
NUNCA `renderMarkdown` direto (este é p/ conteúdo do admin: rich_text/quiz, com imagem liberada). Item "Turma"
no `nav.ts` (sidebar + tab bar). ⚠️ **Corpo é OBRIGATÓRIO** no envio (schema do hub
`body.min(1)`): o botão "Responder" exige `replyBody.trim()` — não habilitar só com
anexo (o servidor recusaria).

### Full review do Clube dos Criadores (07/2026, EM PRODUÇÃO)

O Clube virou fórum kids de 1ª classe — aconchegante, com ROSTO, recompensa, professores e
notificações. **Rosto + áurea do nível + 1º NOME de TODO autor:** o `kids-space-view-client.tsx`
renderiza um `AuthorBadge` = `AvatarWithAura` (foto do boneco 3D + aura do nível, igual ao resto do
app) + nome nas linhas de tópico, comentários e cards do Mural; `displayAuthor`/`authorText`
mostram o 1º nome p/ TODOS ("Colega" só como fallback SEM nome), e o link `/crianca/[id]` segue SÓ
p/ autor público (opt-in dos pais). Os dados (`authorAvatarUrl`/`authorLevel`) vêm do BFF em LOTE
(member-shell `GET /members/avatars`, revelado só na vitrine kids via `revealNames` do
`redactAuthors`). ⚠️ **Decisão registrada:** a URL do avatar embute o profileId no R2 → mostrar
avatar de não-públicos EXPÕE esse id na string (o `authorId` cru segue redigido) — aceito.

**Aconchego:** cabeçalho acolhedor (mascote Zappy) só no modo fórum; **canais com emoji/cor** via
novo `channel-presentation.ts` (mapa PURO slug→{emoji,colorVar,emptyState}, padrão de
`badges.ts`/`room-catalog.ts`; troca o ícone `Hash`); **estados vazios ilustrados** por canal;
**reações ampliadas** (`QUICK_EMOJIS` 5→8, dentro da allowlist do hub) com "pop" no toque;
**locked screen** (`kids-locked-clube.tsx`) com prévia do que tem dentro. **Combinados do Clube —
`clube-combinados.tsx`** (`ClubeCombinados`): modal que ABRE na 1ª visita (gated por `localStorage
'sz:kids:clube:onboarded:<viewerId>'`, padrão do `level-up-watcher`) + botão "Combinados" sempre no
cabeçalho (regras gentis, `useModalA11y`/Dialog); **chips de sugestão** no composer
(`SUGGESTION_STARTERS`) pré-preenchem o título.

**Canal "Recados da equipe" (`staff_only`):** professores postam recados/avisos, a criança só LÊ e
reage; o `channel-presentation` dá 📣 + empty state próprio e o sidebar mostra o cadeado (seed do
hub, rodado local/staging/prod 04/07). **Cross-link Mural↔Clube — `GamePicker`** no composer
("Mostrar meu jogo"): lista os jogos da própria criança (fetch `/api/hub/my-threads`, `playId !=
null`) e seta `playId` no `createThread`; o `ThreadDetail` passou a mostrar o card
`PlayLinkActions` ("Jogar") TAMBÉM no Clube (guard relaxado de `isWall && playId` → `playId`); shim
novo `app/api/hub/my-threads/route.ts`. **Sino "novas respostas" — `clube-activity-bell.tsx`**
(`ClubeActivityBell`): busca `/api/hub/my-threads`, diffa `commentCount` contra um baseline em
`localStorage 'sz:kids:clube:seen:<viewerId>'` e mostra pontinho + lista; marcar como visto
atualiza o baseline (fica no cabeçalho do Clube).

**Recompensa por participar:** badge nova **`clube-primeiro-post`** ("Voz da turma", ícone
`MessagesSquare`) em `badges.ts` `BADGE_INFO` — 1ª conversa APROVADA (ledger `clube_thread` do
members). ⚠️ Espelha o members `BADGE_SLUGS` + member-shell `BadgeSlug` (lockstep, travado por
`tests/badge-conformance.test.ts`). O members também dá XP (thread +5, comment +3) na aprovação e
as missões `daily-clube`/`weekly-clube-3`. **Prominência no mobile:** `app/(app)/criar/page.tsx` —
o Clube saiu do rodapé "E também" e virou **card-herói no TOPO** (acima do trio Pensa→Pinta→
Estúdio), com `MessagesSquare` + copy calorosa.

## Recados do professor (canal de retorno — 07/2026)

O aluno sempre falou com o professor (entrega do Estúdio, Mural, "avisar professor") mas nada
voltava. **Recados** é o canal de VOLTA: o professor responde a atividade travada / avisa que
resolveu / dá o motivo de esconder um jogo no Mural, e o aluno LÊ e RESPONDE. Item **"Recados"**
(`Mail`) na sidebar (`nav.ts`) → rota **`/recados`** (`protectedPrefixes`): página lista as
conversas (`listTeacherThreadsReadonly` no server, "NOVO" no não-lido) e `/recados/[threadId]`
abre a conversa (`recado-thread-client.tsx`: carrega + marca lida + bolhas professor/"Você" +
caixa de resposta, tudo client via `apiGet`/`apiSend`). **Sino `recados-bell.tsx`** na
`MobileTopbar` (a tab bar de 5 não cabe mais um item): busca `/api/members/teacher-threads/
unread-count` (**server-backed por watermark**, NÃO baseline localStorage como o do Clube) e mostra
o pontinho + atalho p/ `/recados`. Shims em `app/api/members/teacher-threads/*` (1 linha sobre
`shell.routes.teacherThreads*`). Texto do aluno é PLAIN (React escapa). Toda a LÓGICA/segurança é do
member-shell (ver o CLAUDE.md de lá) + members (portão/posse); aqui é só apresentação.

## Modo foco: esconder o menu lateral (aula + apps de criação, 08/2026)

⭐⭐ **07/09/2026 — as ferramentas ficaram de BORDA A BORDA e o botão do menu entrou na barra
delas.** Pedido dela: "estamos perdendo muito espaço com espaçamento, com o selo lá em cima e com
a alça na lateral". O ramo embarcado do `MainContainer` perdeu `px-2 pt-4 md:py-4 md:pr-4 md:pl-9`,
a calha e o `<FocusModeToggle variant="edge">`; virou `flex h-[calc(100dvh-3.5rem)] min-h-0 w-full
flex-col overflow-hidden pb-24 md:h-dvh md:min-h-[34rem] md:flex-none md:pb-0` (o `pb-24` do
mobile fica: a tab bar é `fixed`). Ganho no desktop: +52px de largura e +32px de altura (+32px da
linha do selo no Pinta); em 1280px o Estúdio volta a caber em SPLIT com o menu aberto (root 988 →
1040 ≥ 1024). O botão (`PanelLeftClose`/`PanelLeftOpen`, `aria-pressed`, sem `title`) chega às
ferramentas pelo contrato `hostChrome.menu` (`useHostChrome` → `menu: {hidden, label, onToggle}`,
`null` sem `navAvailable`) e cada uma o desenha como PRIMEIRO item da barra do editor e do
cabeçalho da galeria/lista. ⭐⭐ **Desde o lote seguinte (mesmo dia) o botão é UM só nos três:** a
receita compartilhada `.sz-tool-btn-menu` de **`@sistemazero/ui/tool-chrome.css`** (44px, borda
2px, fundo de painel, sombra dura; "menu escondido" = borda e tinta suaves do acento via
`[aria-pressed="true"]`, nunca o preenchimento forte de ferramenta ativa) — ela reclamou que
Pinta (44 sem borda), Estúdio (36) e Pensa (círculo de 46) tinham saído diferentes. E na 3ª
rodada do dia ele virou uma **ABA da barra lateral** (pedido dela: "semanticamente ela está ligada
ao menu da esquerda, não às ferramentas"): cantos quadrados à esquerda, sem borda esquerda,
ENCOSTADA na linha da sidebar (o `border-r` do `<aside>`) por uma margem negativa igual ao padding
da barra (`--sz-tool-inset`, declarado por cada barra), 44px mantidos; com o menu escondido a aba
fica colada na borda da tela. ⚠️ **11/09/2026: a aba SAIU** (as telas-modelo mostram o botão como
um QUADRADO de cantos de 12px dentro do conteúdo, 40px no mouse e 44px no toque, branco sobre a
faixa creme): a imagem venceu a decisão antiga, e o `--sz-tool-inset` foi apagado das barras e da
folha. A folha entra
no `globals.css` DEPOIS do `theme-kids` e ANTES dos CSS dos pacotes (ver `packages/ui/CLAUDE.md`
regra 3b) e traz também os tokens semânticos `--sz-tool-*` que os três pacotes passaram a ler e as
receitas do cabeçalho de duas linhas das galerias. A sidebar colapsada é `inert`
+ `aria-hidden` (antes os 9 links ficavam no tab order invisíveis). Os fundos das quatro
ferramentas e o `--background` do kids são os MESMOS primitivos, então sem padding não há emenda.
O `/molda` entrou no mesmo regime no lote 6b (11/09/2026): a calha, o puxador `edge` e o selo
acima do app saíram. Contrato em `tests/main-container.test.tsx` e `tests/host-chrome.test.tsx`.

⭐⭐ **O QUARTO e o AVATAR entraram no modo foco (19/09/2026).** Relato dela: o editor de avatar
ocupava a tela inteira sem oferecer caminho de volta ao menu, e o quarto nascia com o menu aberto
e sem botão. Agora os dois nascem recolhidos e têm o botãozinho, como as ferramentas.

⚠️⚠️ **Isto partiu em DUAS a régua que era uma só, e a distinção é a ALTURA.**
`isEmbeddedAppPath` (`lib/embedded-app-path.ts`) continua sendo "a altura é travada na janela,
borda a borda" — é o que o `MainContainer` pergunta — e ganhou **`/meu-avatar`**. A régua do FOCO
virou **`isFocusRoutePath`** (`lib/focus-route.ts`, o único consumidor do `FocusModeProvider`) =
aula + embarcados + **`FOCUS_ONLY_PREFIXES`**, hoje só `/quarto`. O Quarto ROLA (as bandejas de
móveis são longas): pôr `/quarto` na lista dos embarcados travaria a altura e cortaria as
bandejas sem nenhum caminho de rolagem — o mesmo defeito que obrigou a existir o
`ToolRouteRecado`. Travado em `tests/focus-route.test.ts` e no caso novo do
`tests/main-container.test.tsx`.

- **O avatar entrou no layout, mas só a partir do `md`.** A página foi de `app/meu-avatar/` para
  `app/(app)/meu-avatar/` (grupo de rota: a URL não mudou) e a raiz do `configurator.tsx` — nos
  DOIS ramos, o normal e o de erro — virou
  `fixed inset-0 z-50 … md:static md:z-auto md:h-full md:min-h-0 md:flex-1`. O esqueleto do
  `dynamic` (`configurator-client.tsx`) segue a mesma regra, senão cobriria a barra da esquerda
  enquanto o 3D carrega. A alça do menu é montada uma vez no shell, não na barra do avatar.
  ⚠️⚠️ **O par `fixed` × `md:static` é load-bearing e foi MEDIDO.** No celular o painel de baixo
  mede a JANELA (`max-h-[26vh]`) enquanto a caixa do `<main>` perdeu 152px para a barra de cima e
  a de abas: em fluxo, a cena 3D (que é `flex-1` sem piso) encolhia de ~218px para **~66px** sem
  erro nenhum — e a foto do avatar é um recorte do canvas escalado para 512², então ela passaria
  a ser salva BORRADA a partir do celular. Imersivo no celular também é o certo de produto: lá o
  botão do menu nem existe (abaixo de 768px a barra da esquerda não existe), então não há nada a
  mostrar. ⚠️ A saída segue `window.location.assign(returnTo)` e o comentário de lá ficou MAIS
  importante: no desktop o avatar do menu agora está na tela durante a edição, e só um reload
  duro o atualiza.
- **O quarto mantém o cabeçalho** (`quarto-header.tsx`) sem um segundo botão de menu. O shell
  desenha a alça, inclusive durante o `loading.tsx`, então o controle não pula.
- ⭐ **"Adequar o layout" virou uma regra de CSS.** A `KidsBand` mede 73.25rem (a coluna à direita
  do menu a 1440px), então esconder o menu só CENTRALIZAVA o quarto. As faixas do quarto levam
  `kids-band-foco` e o `globals.css` solta a régua para `73.25rem + --kids-menu-width` quando a
  barra está com `aria-hidden="true"`. ⚠️ O estado vem do contexto pelo ARIA via `:has()`, sem
  prop nova nem client component a mais — a mesma receita do rodapé imersivo da aula, e a
  transição de 300ms casa com a da barra.
  ⚠️⚠️ **A regra tem de ficar FORA de camada**, como está: a régua que ela precisa derrotar é a
  utilitária `max-w-[73.25rem]` do `KidsBand`, e dentro de `@layer components` ela seria emitida,
  legível e MUDA. `tests/quarto-foco.test.tsx` conta as camadas abertas antes da regra.
  ⚠️ **As DUAS faixas levam a classe, e o `loading.tsx` também.** Só o palco crescendo deixaria o
  cabeçalho 134px indentado em relação à borda do quarto; e o esqueleto sem a classe faria a
  página saltar 268px de largura no primeiro quadro em que os dados chegam.
  ⚠️ Consequência medida e aceita: a 1440px com o menu escondido, o palco `aspect-[3/2]` vai de
  1044×696 para 1312×875, ou seja, ganha 268px de largura e empurra as bandejas 179px para baixo.
  Se isso incomodar, o teto vai no palco (`room-canvas.tsx`), não na faixa.
- ⚠️ As duas telas nascem com o menu recolhido a CADA entrada: o estado do foco é por visita e
  por rota (não há preferência guardada). Abaixo de 768px o botão não existe, porque a barra da
  esquerda também não.

`focus-mode.tsx` (`FocusModeProvider`/`useFocusMode`/`SidebarFallback`) guarda DUAS escolhas
independentes — esconder o MENU esquerdo e esconder a LISTA DE AULAS à direita —; a sidebar
(`app-sidebar.tsx`) e o esqueleto do Suspense reagem a `navCollapsed` (`w-0` + `opacity-0`,
transição de 300ms com `motion-reduce`). O provider mora no layout `(app)`, que NÃO remonta entre
navegações.

⚠️⚠️ **NÃO há preferência guardada, e o estado é POR ROTA.** O que existe é um
`useState<{path, navOpen, outlineOpen}>`: cada entrada numa tela de foco nasce recolhida, e abrir
o menu vale só naquela rota — navegar recolhe de novo. Trocar de perfil (`viewerId`) e sair das
telas de foco zeram. As chaves `sz:kids:hide-nav:<perfil>`/`sz:kids:hide-outline:<perfil>` que
este arquivo descrevia **não existem mais** em lugar nenhum do código, e
`tests/focus-mode.test.tsx` chega a assertar que o `localStorage` segue vazio depois de alternar.

- **Onde vale** (`navAvailable`): o que o **`isFocusRoutePath`** (`lib/focus-route.ts`) disser —
  página de aula, apps de criação embarcados (`isEmbeddedAppPath`, hoje Estúdio/Pensa/Pinta/Molda
  e o configurador de avatar, sub-rotas inclusas) e as telas de foco de altura livre
  (`FOCUS_ONLY_PREFIXES`, hoje o Quarto) —, sempre a partir de 768px (abaixo disso a sidebar nem
  existe). `outlineAvailable` segue EXCLUSIVO da aula.
- **19/09/2026, estado atual:** `FocusModeToggle` usa `EdgePanelHandle` do pacote UI, montado
  uma vez no shell `(app)` como irmão dos painéis. A alça esquerda tem o mesmo fundo escuro da
  sidebar; a direita tem o branco do índice da aula. Ambas usam a mesma largura CSS do respectivo
  painel para permanecer coladas à borda aberta e à borda da tela quando fechadas. Os botões
  antigos saíram dos cabeçalhos da aula, ferramentas, avatar e quarto. O `hostChrome.menu` dos
  apps embarcados recebe `null`; os contratos dos pacotes de ferramenta seguem disponíveis para
  seus playgrounds isolados. A alça da esquerda só aparece a partir de 768px.
- **Projeto aberto nas ferramentas:** a galeria do Estúdio, Pinta, Molda e Pensa conserva a alça.
  O editor ativo informa `setWorkspaceActive` ao mesmo `FocusModeProvider`; o shell recolhe o
  menu e não monta a alça enquanto aquele projeto está aberto. O Estúdio informa isso quando
  o projeto está pronto no `StudioFullEditor`; os outros três pacotes expõem o callback opcional
  `onWorkspaceChange` para seus hosts. Ao voltar à galeria, a escolha anterior de menu aberto
  ou fechado volta, sem preferência persistida. `/estudio/pro/[id]` já é editor pela própria rota.
  Aula, avatar e quarto mantêm suas alças. Não resolver com transparência da alça: mesmo invisível,
  ela continuaria capturando cliques e toques na área de criação.
- ⚠️ HISTÓRICO: a versão anterior tinha um puxador na calha do `MainContainer`, depois um botão
  nos cabeçalhos. Não reintroduzir outro mount point, pois isso duplica o controle do mesmo menu.
- ⚠️ `useMinWidth` começa `false` TAMBÉM no cliente, de propósito (ver o
  comentário longo no `focus-mode.tsx`): ler `matchMedia`/localStorage no inicializador dava React
  #418 em toda página de aula, porque o botão faz `if (!available) return null`.

**Full review do lote (08/2026) — 2 correções:**
- ⭐ **O anel de foco do puxador é INSET** (`focus-visible:shadow-[inset_…_var(--ring),…]` +
  `outline-none`). Ele encosta EXATAMENTE na borda de recorte do `<main>` (que é `overflow-hidden`,
  e `tab.x === main.x` — medido), então qualquer indicador desenhado PARA FORA perde o lado
  esquerdo: quem navega por teclado veria meio anel. A sombra dura (`2px 2px`) cresce p/ a direita e
  p/ baixo, por isso sobrevive ao recorte. Regressão em `tests/focus-mode.test.tsx`.
- **O `title` SAIU dos DOIS variantes** (vale também no cabeçalho da aula): com `aria-label`
  presente o `title` não vira NOME e sim DESCRIÇÃO — o leitor dizia "Esconder menu, botão, Esconder
  menu". É a MESMA regra já documentada no `KidsBackButton`, que o `FocusModeToggle` violava desde
  que nasceu; e no público tablet o tooltip nem aparece.
- Verificados e NÃO alterados (decisão consciente): `aria-pressed` + rótulo que muda junto (trocar
  p/ `aria-expanded` + `aria-controls` mexeria na semântica das duas telas, sem ganho claro); o
  puxador ser o 1º foco dentro do `#main-content` depois do "Pular para o conteúdo" (é controle do
  host, faz sentido vir antes do app); `motion-reduce` (a regra global do `globals.css` já zera
  transições).
- Testes: `tests/focus-mode.test.tsx` (onde é oferecido + persistência por perfil + as duas
  correções acima) e `tests/embedded-app-path.test.ts`.

## Voltar: UM componente só (`back-button.tsx`, 08/2026)

Havia **seis** "voltar" diferentes no kids (círculo com relevo na aula, círculo chapado nos Recados,
círculo flutuante no avatar 3D, link de texto na trilha e no espaço do hub, botão fantasma nas
compras) — cada tela inventou o seu e o app parecia costurado de retalhos. Agora todos são
**`KidsBackButton`** (`components/kids/back-button.tsx`): o botão 3D da marca (mesmo relevo do CTA e
do `FocusModeToggle`), `size-11` (alvo de toque de mão pequena), `aria-label`/`title` SEMPRE.
- `href` → `<Link>` (rota); `onClick` → `<button>` (volta de estado local, ex.: lista ⇄ detalhe do
  Clube/Mural, "Minhas compras" na área dos pais).
- `variant='overlay'` é a ÚNICA variação legítima: no avatar 3D o botão flutua sobre a cena WebGL,
  onde a sombra dura some no fundo e ele precisa do véu translúcido.
- **Regra do `showLabel`** (para não voltar ao "cada um de um jeito"): LIGADO quando o botão está
  sozinho numa linha de cabeçalho (a criança lê para onde vai — trilha, curso, espaço, compras);
  DESLIGADO quando divide a linha com outros controles (aula, avatar). O botão é idêntico nos dois.
- Deliberadamente FORA: os CTAs redondos de tela vazia/celebração (`kids-locked-lesson`, trilha
  bloqueada, `lesson-celebration`, `not-found`, `esqueci-senha`) — são ação centralizada, não setinha
  de cabeçalho; padronizar junto deixaria dois botões concorrendo na tela. Também fora o "Voltar ao
  modo normal" do `kids-lesson-blocks` (criação guiada): fecha um overlay, não navega.
- ⚠️ `variant='overlay'` NÃO aceita `showLabel` (o tipo proíbe): o véu translúcido que dá
  legibilidade vive no CÍRCULO, então o texto cairia direto sobre a cena WebGL.
- ⚠️ Os skeletons acompanham o `size-11` (o da aula reservava `size-10` e o header pulava ao carregar).
- ⚠️ **SEM `title`, nunca**: um `title` igual ao nome acessível vira DESCRIÇÃO pela accname spec (o
  leitor diria "Voltar aos recados, link, Voltar aos recados") e no público tablet/celular tooltip
  nem aparece — custo sem benefício. O `rounded-full` fica no elemento FOCÁVEL (não no círculo
  interno), senão o anel de foco sai retangular em volta de um botão redondo.
- Props são união DISCRIMINADA (`href` XOR `onClick`) — sem isso `<KidsBackButton label="…" />`
  compilava e rendia um botão sem handler, um controle morto com cara de clicável.
Teste de contrato: `tests/back-button.test.tsx`.

⚠️ **"Trilha" tem dois donos agora.** A trilha do CURSO é a serpentina de aulas (`course-trail`); a
trilha do NÍVEL é `/cursos/trilha/[level]`. Como a página do curso ganhou uma setinha para a
segunda, tudo que volta para a página do curso passou a dizer **"curso"** (o `aria-label` da aula, a
`lesson-celebration` e o `kids-locked-lesson`) — senão a mesma palavra levaria a dois lugares em
telas seguidas.

**A setinha da página do curso lembra de onde você veio.** A página é alcançável por 6 caminhos e
não tinha saída nenhuma. A origem viaja em **`?de=`** (allowlist, mesma régua do
`resolveAvatarReturnPath` — `?de=` vem da URL, então valor desconhecido cai no default em silêncio),
emitida SÓ pelas duas saídas da home (`course-card.tsx` e o `courseHref` do `continue-hero.tsx`).
Sem ela — link direto, favorito, volta da aula, card da trilha — o destino é a **trilha DONA do
curso**, resolvida por `lib/course-return.ts` (`trilhaHrefForCourse`/`resolveCourseBack`, puros).
Desde 14/08 cada degrau tem um único dono: Primeiros Passos → Faísca, Iniciante 2D → Construtor(a)
e assim por diante. `lenda` → trilha da Lenda; curso sem `level` válido → mapa (`/cursos`), nunca uma
tela sem saída. A página não precisa mais buscar gamificação para desempatar a volta. Testes:
`tests/course-return.test.ts`.

## "Primeiro, assista ao vídeo" + o vídeo flutuante na aula (03/10/2026)

**Ouvir a orientação (08/10/2026):** `videoGateAudioUrl` no contexto do player fornece o MP3
`/zappy/assista-ao-video-v1.mp3`, gravado com a voz própria do Zappy. O registro de geração está
em `packages/member-shell/src/lib/zappy-video-gate-voice.json`; um teste confere que seu texto corresponde ao aviso.
O botão compartilhado `ZappyOuvirButton` aparece abaixo da explicação, sem autoplay, e disputa
o mesmo foco de áudio do vídeo. A chave por seção encerra a fala ao mudar de parte sem remontar
a atividade. Ouvir não altera progresso nem libera a tranca. Ao mudar texto ou voz, gerar outro
arquivo com nome novo (cache de `/zappy/`). Cobertura: `tests/video-gate-voice.test.tsx` e
`e2e-scenes/lesson-video.spec.ts`, com o MP3 real e a disposição no celular.
Na revisão, o CI revelou o aviso transbordando ao mostrar o percentual assistido. O shell
agora sobrepõe aviso e atividade numa célula de grid, reservando a altura de ambos. O teste
confere a altura reservada e o clique real, inclusive com progresso e em telas pequenas.

A régua e a estrutura moram no member-shell (§"Vídeo antes da atividade + o vídeo flutuante"
de lá); aqui mora a PELE e o Zappy.
- O `lesson-player-client.tsx` passa `videoGateMascot` no contexto (`KidsMascotAnimated`
  `happy`, mudo: o aviso é estado, não acontecimento).
- `globals.css` (FORA de `@layer`, como os outros `sz-lesson-*`) veste o aviso como a carta
  das telas-modelo: véu no céu do tema a 78% (`color-mix in oklab`, a atividade segue à vista),
  cartão branco com `--sombra-carta-sm`, título no Baloo, a pílula do quanto já viu na menta (é
  progresso) e "Ver o vídeo" na pílula azul de sempre; o "Pronto!" na menta. O cartão gruda a
  5.5rem do topo (abaixo da barra de progresso da aula).
- O vídeo flutuante: ⭐ MOLDURA DE TV no navy do menu (`--menu`, decisão dela em 03/10/2026, a
  mesma moldura do palco das cenas), com o título "Vídeo" na pílula AMARELA com ▶ (`--kids-ouro`
  com tinta navy) e os botões − e + claros sobre o escuro. O cartão branco com a barra no céu
  era da família dos botões da atividade ao lado e não se lia como algo que apareceu por cima. O
  flutuante é `fixed`, mas continua dentro de `.sz-lesson-sections` no DOM, e é por isso que as
  regras o alcançam.
- ⭐⭐ **O botão "Vídeo" é um INTERRUPTOR na barra da atividade, não mais a pílula flutuante
  (03/10/2026).** Relato dela: a pílula ficava por cima dos controles do Estúdio ampliado (o olho
  e o ⋯) e era "o mesmo componente do vídeo"; ela pediu o botão separado, sempre na barra, e o
  vídeo ligado funcionando como antes. A estrutura é do member-shell (`LessonVideoToggle`); aqui
  mora a pele, `.sz-lesson-video-toggle` no `globals.css`: contorno quieto desligado e, com
  `aria-pressed="true"`, o fundo do menu (`--menu`) com tinta `--menu-texto`, o degrau num tom do
  menu e o ícone de TV no ouro. ⚠️ A regra antiga `.sz-lesson-video-pill` saiu junto.
- Testes: `tests/lesson-video-gate.test.tsx` (a aula de verdade com um player de mentira e, na
  tranca, um jogo pronto `project-play` de verdade, porque desde 06/10/2026 só jogo pronto e
  experiência trancam (o Estúdio de mentira segue nos testes do flutuante): tranca, abre ao vivo, "Ver o vídeo", sem opção/sem
  player, o MESMO nó do vídeo flutuando, interruptor, minimizar, Tab com a tela ampliada modal e o
  canto guardado por perfil) e, no Chromium, `e2e-scenes/lesson-video.spec.ts`: a página
  `/lesson-video` do harness monta a aula de verdade com um vídeo nativo de 6 s
  (`e2e-scenes/fixtures/video.webm`, gerado com `ffmpeg -f lavfi -i testsrc`) e o jogo pronto do
  Cadê à direita, no modo IMERSIVO (rodapé fixo, como a página de aula); o servidor do ensaio
  devolve o progresso que recebe, então a tranca abre AO VIVO aos 90%. Cobre 1366×768, 390×844 e
  844×340 (celular deitado): o flutuante por cima da tela ampliada (o centro dele é ele mesmo), a
  conferência EXPLÍCITA de que ele não cobre o "Voltar à aula", o lugar do vídeo guardando a
  altura, o `<video>` sendo o mesmo e o tempo andando, o interruptor (o foco volta a ele ao
  minimizar, e ele é a 5ª parada do Tab), arrastar encaixando no canto, a alça
  de tamanho, o Tab e o canto guardado após recarregar. Lacuna aceita: Estúdio, Pinta, Vimeo e
  YouTube no flutuante, e a pele do cartão de vídeo do kids, se conferem em staging.
- ⚠️⚠️ **O `MutationObserver` do happy-dom morre na primeira coleta de lixo** (o ouvinte fica só
  num `WeakRef`; ver o CLAUDE.md do studio). Foi o que derrubou no CI o "outro diálogo por cima":
  o diálogo saía e o vídeo seguia escondido. O `test-setup.ts` segura essas funções pelo tempo de
  vida do observador, e o teste força um `Bun.gc(true)` no meio para provar.
- O "Pronto!" é um aviso fixo acima do rodapé (o `--sz-lesson-nav-height`), na menta, com sombra.

## Bloco "Em breve" na aula (`coming_soon`, 08/2026)

Quando a autora cria a aula mas ainda não terminou de montá-la, a criança abria, via blocos pela
metade e **concluía a aula** sem ter visto o que importa (e conclusão nunca regride). O bloco "Em
breve" resolve: enquanto ele existir, o members serve à criança **só o recado** (os demais blocos e
os ANEXOS não saem do servidor) e recusa a conclusão com **409 `LESSON_COMING_SOON`**. A EQUIPE vê a
aula inteira, inclusive no "Ver como aluno" do admin. Apagar o bloco devolve tudo ao normal.
⚠️ Com a trava sequencial (padrão `true`) a aula em produção **prende todas as seguintes** — a frase
sob o botão travado avisa isso quando é o caso (`nextLessonLocked`), senão a criança lê os cadeados
como "eu fiz algo errado"; o aviso do editor no admin diz o mesmo à autora. Pelo mesmo motivo a copy
dos cadeados virou **DESCRITIVA** ("abre quando a anterior for concluída") em vez de imperativa
("conclua a aula anterior"): quando a anterior é a "em breve", a ordem é impossível de cumprir —
`kids-locked-lesson`, o `nodeAria` do `course-trail` e o item travado da mini-trilha.
**Follow-up conhecido:** a trilha ainda não distingue "travada porque falta concluir" de "travada
porque a anterior está em produção". Distinguir exige um `comingSoon` no `LessonOutlineView` (o
`findOutline` do members não olha blocos hoje).
O portão é o **members** (ver o CLAUDE.md de lá, Conceito 6); aqui é apresentação:
- `lib/lesson-block-content.ts` — `isComingSoonBlock` + `case` no `parseLessonBlock` (⚠️ sem ele o
  parser devolve `null` e o bloco **não aparece**, deixando a aula em branco).
- `kids-lesson-blocks.tsx` — chip **"Em breve"** (`Hammer`, `kids-unit-grad`) + moldura tracejada +
  Zappy `thinking` + copy de criança; `message` do admin sobrescreve o padrão.
- `lesson-player-client.tsx` — `blockedByComingSoon` entra no `completeBlocked` (o botão já nasce
  desabilitado, com a frase embaixo) e o `catch` do `complete()` trata o código novo.
Decisão da usuária: a aula "em breve" **conta no progresso e trava as seguintes** (comportamento
natural da trava sequencial — zero código a mais). Ela NÃO é marcada na trilha antes do clique
(exigiria um flag novo até o `LessonOutlineView`, e o `findOutline` não olha blocos) — a criança abre
e encontra o recado, que é justamente a mensagem que a autora quer dar.

## Diferenças deliberadas vs o community (decisões da v1, 06/2026)

1. **Compras só na ÁREA DOS PAIS** (não no menu da criança): NÃO há página `/compras` nem item
   de menu, mas o RESPONSÁVEL vê o histórico numa sub-tela de `/perfis` (modo gestão, atrás do
   portão de senha) — shim `app/api/payments/my` gateado por **`requireParentGateAccountOnly`**
   (estrito: a sessão de perfil herda o e-mail do responsável → a criança é RECUSADA, 403) sobre
   `shell.routes.paymentsMy`; UI `PurchasesView` no `perfis-client` (Fase 3b, 06/2026). Antes
   o kids não tinha NADA de compras; agora tem, mas escopado ao responsável.
   **Assinaturas (07/2026):** a MESMA sub-tela ganhou a seção `ParentSubscriptions` (status,
   R$X/mês|ano, próxima cobrança derivada, cancelar com confirmação "acesso até o fim do período
   já pago") — shims `app/api/payments/my/subscriptions[/​[id]]` gateados por
   `requireParentGateAccountOnly` sobre `shell.routes.paymentsMySubscription*`.
2. **Classificação do curso INCLUÍDA (decisão do usuário, 06/2026)**: porta kids do fluxo de 5
   modais do community (`course-rating-flow.tsx` próprio, copy em tom kids + mascote; rota shim
   `/api/members/courses/[slug]/rating` compartilhada). Compartilhar usa SÓ `salesPageUrl` do
   curso (kids segue SEM `FUNNEL_URL`). ⚠️ **Identidade no agradecimento = a CRIANÇA, nunca o
   responsável (28/06):** `RatingViewer` é `{name, age, avatarUrl}` montado na `page.tsx` do
   perfil ATIVO (`listProfilesReadonly` → o perfil `id == session.id`): **nome do PERFIL** +
   **idade** (`computeAgeFromBirthDate(birthDate)` do member-shell; sem nascimento → só o nome) +
   foto do perfil. NUNCA e-mail nem `session.firstName/lastName` (= conta do responsável). O
   watermark do player (`viewerWatermark`, antigo `viewerEmail`) virou `Perfil <id8>` (rótulo do
   perfil, sem PII do responsável) — não mais o e-mail; o download de PDF/ebook segue marcando com o
   e-mail da CONTA server-side (rastreabilidade anti-pirataria, fora da tela).
3. **Telefone agora é DO PERFIL** (decisão do usuário, 06/2026 — antes o perfil kids não tinha
   telefone): a criança edita nome/foto/**telefone** (`whatsapp` do perfil) na página "Meu
   perfil" via `/api/profiles/:id`. O telefone do RESPONSÁVEL segue na compra (não se mistura).
4. **SEM `FUNNEL_URL` de env** (curso bloqueado no catálogo sem `salesPageUrl` fica não-clicável —
   comportamento herdado). ⚠️ **Atualização 07/2026:** o funil kids EXISTE (assinatura "Comunidade
   dos Criadores", em produção) — as 6 telas de PRODUTO bloqueado levam à página de continuidade
   (`/oferta/continuar` com UTM, desde 20/10/2026; ver `## Telas de produto bloqueado`). A URL é uma
   CONSTANTE em `lib/links.ts`, não uma env; kids segue sem `FUNNEL_URL` de env.
5. **SEM `public/sw.js`** (kill-switch era cicatriz do domínio do community).
6. `/impersonar` EXISTE (suporte): o admin gera o handoff com `?platform=kids` no auth → a URL
   devolvida é a deste app. O banner persiste também em `/perfis`, usa o nome do perfil ativo e
   fica vermelho no modo explícito `write`; ao sair/trocar de perfil a nova sessão volta a
   `readonly`. Gamificação é a fase 2 (ver seção própria) — NÃO improvisar
   contadores fake no meio-tempo.
7. **Branding (11/09/2026, PackLogo)**: a logo do kids é própria (`public/logo_kids_dark.svg`,
   `logo_kids_white.svg` e `logo_kids_vertical.svg`, os arquivos do pacote dela) e a `KidsLogo` a
   desenha em SVG embutido, com o selo "kids" já no desenho (antes era a wordmark do adulto + um
   selo em HTML). Os favicons também são do pacote. Ver §"Tema: a paleta do Pen".

## Pensa: definição do jogo e missões funcionais

`@sistemazero/pensa` é a interface única para definir o jogo completo, revisar mudanças e organizar missões por funcionalidade. O plano não é tutorial de blocos. Especificação vigente: [reestruturação do Pensa](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md).

`app/(app)/pensa/page.tsx` preserva o gate do produto e da jornada; `pensa-client.tsx` injeta tema, chrome, transporte e voz/narração. O browser não consulta capacidades para decidir o plano. O servidor oferece alternativas viáveis quando faltam recursos e fornece `availability`/`nextAction` atualizadas. Projetos, revisões, drafts, operações, missões e equipe vêm dos schemas de `@sistemazero/core/pensa`.

A API usa somente o shim `app/api/pensa/[...path]/route.ts`, que encaminha os verbos para `shell.routes.pensa`. O transport prefixa `/api/pensa`, envia JSON e preserva os erros estruturados. As rotas canônicas são projects, missions, operations e credits; operações persistidas são acompanhadas por polling com `requestId`. Não existem aliases de tarefas, ciclos, etapas de método ou outra versão de API.

### Oficinas e retomada

`onOpenMission` navega com `?missao=<id>` para Estúdio, Pinta ou Molda. `onOpenGame` abre a criação canônica `pensa-<32 hex>`. Estúdio Pro usa `/estudio/pro/<id>` com navegação completa ao entrar, sair ou trocar de jogo; apenas a troca de missão no mesmo pathname preserva o documento e o editor. `?plano=<id>` reabre o plano; `?ajuda=<missionId>` seleciona a dúvida da missão correta mesmo quando ela não é a próxima.

`use-pensa-mission-session.tsx` busca e valida `PensaMissionHandoff`, mantém a sessão durante refresh e serializa as escritas. Cada resposta assíncrona confere perfil, missão e revisão antes de atualizar a UI. A disponibilidade é do servidor; outra pessoa da equipe ou uma dependência pendente bloqueia execução com recado e volta ao plano.

Antes de concluir, reconferir ou vincular uma criação, o host aguarda a gravação na conta por `CreationsCloud.confirm` e lê a revisão salva real. Entregas persistem por missão e `assetSlotId` via `PATCH /missions/:id/deliveries`. Referências não são inventadas nem guardadas em `sessionStorage`. Instalar a extensão recomendada é uma ação explícita no Estúdio; o BFF inspeciona o snapshot autorizado, incluindo extensões instaladas. A criação de uma arte independe de sua integração posterior no jogo.

`pensa-mission-link.ts` inicia com as revisões canônicas de concorrência e não recomeça uma missão concluída. `pensa-next-mission.ts` consulta a próxima ação autorizada no servidor. Não ordene dependências ou decida papéis no browser. A anotação “Onde parei” é persistida no servidor. O recolhimento do painel é uma preferência visual por perfil (`use-pensa-guide-collapsed.tsx`), compartilhada pelas três oficinas.

⭐ **A missão nunca cobre a oficina (20/10/2026, desenho aprovado).** Estúdio, Pinta e Molda montam `PensaMissionLayout` (`@sistemazero/ui/pensa-mission-panel`) em volta da oficina, com o painel como IRMÃO dela. Medida é a largura da área da oficina (container query, não o viewport): a partir de 1100px o painel é uma coluna própria de 360px à direita e a oficina encolhe; recolhido vira um trilho de 64px (lâmpada, "4/9", "Ver missão · título" em pé, seta) que reabre ao toque. Abaixo de 1100px o painel vira uma faixa EMBAIXO da oficina (a coluna rola; a oficina mantém o piso de 34rem das ferramentas embarcadas) e recolhe para a linha "Missão 4/9 · título". Recolhido com recado (erro de gravação, desenho ausente) a linha fica e o recado continua visível. Canvas e editores re-medem sozinhos (ResizeObserver de cada oficina). Provado em Chromium real: nenhum elemento da oficina intersecta o painel, aberto ou recolhido, a 1440px e a 390px.

`usePensaMissionOutline` (em `use-pensa-mission-session.tsx`) lê `GET /api/pensa/projects/:id` só para EXIBIR "missão N de M", o título da próxima missão ("Missão pronta. A próxima é …") e, em equipe, quem programa e recebe a arte (linha lilás). Sem o plano carregado, nada de número inventado: o topo mostra só "Pensa · <jogo>". A ordem e a próxima ação continuam decididas pelo servidor. Cada oficina acrescenta só os controles nativos dela: o Estúdio instala as ferramentas e mostra "Onde parei"; o Pinta lista as partes com "Escolher o desenho aberto"/"Trocar pelo desenho aberto" (nunca "Usar no jogo": ligar o desenho à parte não o leva ao Estúdio, e a barra do editor já tem o "Usar no Estúdio", que faz outra coisa); o Molda escolhe a criação guardada de cada parte. O painel "Peças e propriedades" do Molda segue onde estava: a missão é uma coluna própria, sem abas dentro do Molda.

No Estúdio, restaure a criação da conta antes de propor um projeto vazio quando ela já existe. `gameCreation` e `restoredSaveRevision` vêm do servidor; `pensa-restore-pending.ts` protege contra gravar um rascunho local anterior sobre uma restauração. Não remonte o editor ao atualizar progresso. Pinta/Molda guardam antes de sair; o Molda exige fechar a criação pelo Voltar nativo antes de conferir, vincular ou navegar.

### Equipe e biblioteca

O servidor controla convites, dono, quem programa, artistas, ocupação de missões e estabilidade da pessoa que programa após o primeiro salvamento. `use-pensa-team-library.ts`/`pensa-team-library.ts` oferecem artes concluídas para quem programa, com revisão salva e identidade por missão e parte. Várias artes da mesma missão não podem colidir. A importação usa a criação autorizada do perfil de origem, com confirmação de conteúdo quando necessária; atualizar não duplica.

Narração usa referências canônicas de definição, draft, mensagem ou missão e suas revisões. Voz permanece no member-shell. Links de cursos enviados na ajuda passam pelo renderer seguro do Pensa, sem HTML arbitrário.

Testes principais: `pensa-client.test.tsx`, `pensa-mission-session.test.tsx`, `pensa-mission-link.test.ts`, `pensa-next-mission.test.ts`, `molda-mission-guide.test.tsx`, `pensa-team-library.test.ts`, `use-pensa-team-library.test.tsx` e `pensa-restore-pending.test.ts`. Painéis e fluxo de planejamento têm testes nos pacotes UI, Studio, Pinta e Pensa.

## Pinta (editor de assets de jogos — produto vendável, 07/2026)

O **Pinta** (`@sistemazero/pinta`) é o ateliê onde a criança DESENHA os assets dos jogos: pixel
art (personagens com ANIMAÇÕES + prévia rodando, cenários), peças/mapas e desenho livre —
terceiro irmão do fluxo criativo (**Pensa planeja → Pinta desenha → Estúdio constrói**). Item
"Pinta" no `nav.ts` (Palette, imediatamente antes de Estúdio) → rota `/pinta`
(`protectedPrefixes`), gate em 4 ESTADOS (indisponível, sem produto, comprado mas abaixo de
Inventor(a), liberado):
`app/(app)/pinta/page.tsx` chama `checkPintaAccessReadonly()` (refs `pinta,estudio-completo` numa
ida — a 2ª vira `studioOwned`, copy da ponte) → 200 sem produto = `KidsLockedPinta`; status ≠ 200
= `KidsPintaUnavailable` (retry); produto + jornada ≥ `hacker` = `pinta-client.tsx` (`'use client'`, import
dinâmico no effect, tema claro fixo). **Sem backend próprio**: a galeria vive no IndexedDB
POR PERFIL (`setPintaStorageNamespace(viewerId)` ANTES de montar — mesmo contrato do /estudio) e
a ponte **"Usar no Estúdio"** grava na biblioteca pessoal do Studio
(`@sistemazero/studio/personal-assets` → `savePersonalAsset`, upsert por id) — o desenho aparece
em "Meus desenhos" na aba "Imagens" (menu ⋯ → Materiais) do `/estudio` do MESMO perfil.
**Mão DUPLA (08/2026):** o Estúdio ganhou um botão "Editar" nos desenhos vindos daqui →
`studio-full-client` passa `onEditDrawing` = `window.open('/pinta?desenho=<id>', '_blank',
'noopener,noreferrer')`; o `pinta-client` lê `?desenho=` (query, porque `noopener` corta o
contexto temporário da aba), repassa como `initialAssetId` e LIMPA a URL
(`router.replace('/pinta')`) p/ um F5 não reabrir. Salvar no Pinta chama o `resyncToStudio` do
adapter, que **só atualiza o que JÁ foi enviado** (guarda `getPersonalAsset(id)` — sem ela todo
rascunho cairia na biblioteca sozinho); o Estúdio então reconcilia os JOGOS (todos, inclusive
fechados) no foco da aba, em silêncio. Ver `packages/studio/CLAUDE.md` §"Editar o desenho".
**"Trazer do Pinta" — fluxo PULL (08/2026):** a página `/estudio` agora chama
`checkPintaAccessReadonly()` (as MESMAS refs `pinta,estudio-completo` numa ida; o gate segue sendo
`estudio-completo`) e passa `pintaOwned` ao `StudioFullClient`, que monta o adapter
**`pintaLibrary`** SÓ com a posse (produtos vendidos à parte): `list()` = import dinâmico do
subpath **`@sistemazero/pinta/studio-library`** (⚠️ NUNCA a raiz — puxaria o app do Pinta pro
bundle) + `setPintaStorageNamespace(viewerId)` + `listGalleryForStudio()`; `import(id)` =
`exportAssetForStudio(id)` → **`savePersonalAsset` ANTES de devolver** (preserva a mão-dupla e o
botão editar) → devolve o asset com o NOME salvo (upsert pode sufixar). No Estúdio, o botão
"🎨 Trazer do Pinta" abre a modal com a galeria INTEIRA + busca e a seção "Meus desenhos" some.
No Pinta, o foguete "Usar no Estúdio" passou a aparecer SÓ em desenho de jogo do Pensa
(`projectRef`) — desenho avulso chega ao Estúdio puxando de lá. `MainContainer` dá largura
total a `/pinta`. **Bloco de aula do Pinta (15/08/2026):** a criança também desenha DENTRO da
aula — `case 'pinta'` no `parseLessonBlock` (⚠️ sem ele o bloco SOME e a aula fica em branco) +
chip **"Desenhe"** (`Palette`, `kids-unit-grad`) no `kids-lesson-blocks`, envolvendo o
`PintaBlockView` do member-shell; shims `…/blocks/[blockId]/pinta-submission` e
`…/pinta-carryover`; o `lesson-player-client` trata o `PINTA_GATE_NOT_SUBMITTED` no toast (a
entrega TRAVA a conclusão, como o Estúdio). A aula NÃO usa a galeria pessoal (banco próprio por
bloco+perfil) — a ponte para o Pinta completo é "Baixar o desenho" + importar. Requisitos de build: `transpilePackages` + `@import` do `pinta.css` +
`@source "../../../pinta/src"` no globals.css (MESMO gotcha das utilitárias `sz-*`/`pz-*` — sem
isso as `pin-*` são no-op e os modais saem washed-out). Deploy: `packages/pinta/**` (e
`packages/studio/**`) nos watchPatterns do railway.json + case `packages/pinta/*` no ci.yml.
Produto no catálogo: sku/slug/chave **`pinta`** (seed idempotente, R$97 placeholder).

## Molda (oficina 3D — produto vendável, 09/2026)

O **Molda** (`@sistemazero/molda`) é a oficina 3D: a criança monta MODELOS low poly (peças cubo/
rampa/cilindro/bola numa grade, pele pintada direto no modelo), TEXTURAS de superfície e CÉUS 360°
(`.hdr`) para os jogos 3D do Estúdio — quarto irmão do fluxo criativo (**Pensa planeja → Pinta
desenha → Molda modela → Estúdio constrói**). Item "Molda" no `nav.ts` (`Box`, entre Pinta e
Estúdio; o `/criar` ganhou o card 3 e o Estúdio virou o 4) → rota `/molda` (`protectedPrefixes`,
`EMBEDDED_APP_PREFIXES`), gate em 4 ESTADOS: `app/(app)/molda/page.tsx` chama
`checkMoldaAccessReadonly()` (refs `molda,estudio-completo` numa ida — a 2ª vira `studioOwned`,
atalho e dica do "Trazer do Molda") → 200 sem produto = `KidsLockedMolda`; status ≠ 200 =
`KidsMoldaUnavailable` (retry); produto + jornada ≥ **`THREE_D_CREATION_MIN_LEVEL`**
(`explorer`, o Explorador(a) de Mundos desde 05/09 — antes `hacker`: ⚠️ a oficina abre no posto
que ganha o kit Jogo 3D, consumidor do modelo; `meetsThreeDCreationLevel` no member-shell) = `molda-client.tsx` (`'use client'`, import
dinâmico no effect, tema claro fixo, `setMoldaStorageNamespace(viewerId)` ANTES de montar,
deep link `?criacao=`). **Sem backend próprio** (galeria no IndexedDB POR PERFIL), mas COM a nuvem
desde 04/09: **"Guardado na sua conta" com a tool `molda`** — `src/lib/molda-cloud-persistence.ts`
embrulha `createMoldaPersistence({namespace})` (molde do wrapper do Pinta, sem biblioteca de
paletas; superfície `loadAll/load/save/saveMany/remove/removeMany/subscribe`; marcas
`sz:creations-synced:molda:<perfil>`; a miniatura viaja SÓ no modelo e só até 12 000 chars; o
registro de "aberta no editor" do pacote avisa SEM id, então o wrapper confere `isMoldaAssetOpen`
nas puladas; os `changed` do próprio IndexedDB atravessam o embrulho) e o `molda-client` liga
`createCreationsCloud({ tool: 'molda', viewerId, idleMs: 5_000 })` + o selo pelo `useHostChrome`
(dentro da barra do Molda desde o lote 6b) + `flush({timeoutMs: 5000})` no cleanup. ⚠️ O members precisa da migration `0072` (`creation_tool`
+ `molda`) ANTES do deploy do kids — sem ela a reserva falha e a fila retenta. Os espelhos do
union (members domínio/schema/DTO/cache/contagem, core, member-shell, kids) são travados por
`tests/molda-conformance.test.ts` (lê por texto + o `CREATION_TOOLS` puro do members).

**Proteção de formato (06/09, evolution lote 1):** uploads do Molda levam
`formatVersion` do próprio `assetToJson` (hoje 1), separado de `baseRevision`.
Filtro de versões futuras e exclusão usam `MOLDA_MAX_READ_VERSION`, independente
da liberação de escrita. Serializar uma vez e usar a versão desse mesmo payload.
`CREATION_CLIENT_OUTDATED` não retenta PUT nem confirma a marca; o selo pede atualizar.
DELETE envia a capacidade `maxFormatVersion` configurada na instância da nuvem.
Molda informa sua capacidade de leitura; Studio/Pinta sem opção mantêm o wire
legado (servidor assume 1). Incompatibilidade não dispara resolvedor de revisão
vencida nem confirma exclusão. Repetir exclusão compatível cancela restauro pendente.
O transporte também confere a versão confirmada no ticket ANTES de qualquer PUT
(07/09): ausência confirma só 1; divergência/null/texto é 503
`CLOUD_FORMAT_UNSUPPORTED`, com retry limitado, sem avançar marcas. O BFF faz a mesma
checagem antes de assinar URLs. Escritor novo continua dependendo do rollout dos guards.
O adaptador exclui formatos futuros dos DOIS lados da reconciliação, inclusive com
timestamps iguais; `getReadIssues/read` permitem mostrar e baixar o original na galeria.
`assetFromCloudJson` lança `MoldaUnsupportedVersionError` em formato futuro: não converter
essa falha em "não existe" nem avançar a revisão conhecida. Migration 0075 e guards
de todos os servidores devem preceder escritores novos. Plano e gates restantes:
`../../docs/plans/2026-09-06-molda-evolution.md`.

**Galeria e concorrência (evolution lotes 12/13):** wrapper lista `listSummaries`
e reconcilia metadados; documento completo é leitura pontual para abrir/exportar/
copiar conflito. Fila captura somente id e relê a revisão atual ao produzir upload.
Persistência exige `saveIfUnchanged`/`removeIfUnchanged`: comparação de `updatedAt`
e mutação na MESMA transação local, `null` = ausência. Usar ao baixar, excluir,
restaurar após 409 e reverter cópia de conflito; recusa não avança marcas nem fila.
Se a criança editou a cópia antes do rollback, mantê-la e enfileirar sua revisão
atual. Nunca emular atomicidade com `load` seguido de `saveMany`. `loadAll` continua
disponível para backup completo explícito, não para abrir a galeria.

**"Trazer do Molda" no Estúdio (lote 7, 04/09):** a página `/estudio` passou a pedir
`checkCreativeToolsAccessReadonly()` (refs `estudio-completo,pinta,molda` numa ida) e o
`studio-full-client` monta o adapter `moldaLibrary` SÓ com `moldaOwned` (import dinâmico do subpath
`@sistemazero/molda/studio-library`, NUNCA a raiz; `setMoldaStorageNamespace(viewerId)` em cada
método; `import(id)` = `exportAssetForStudio` → `savePersonalAsset({kind, originalFileName,
origin: 'molda'})` ANTES de devolver, com o nome salvo). No Estúdio o botão "🧊 Trazer do Molda"
traz modelo/textura/céu, e o kit Jogo 3D ganhou "Criar o objeto … com o modelo" e "Usar o céu
360°" (ver `packages/studio/CLAUDE.md`). A
recompensa do Explorador(a) de Mundos anuncia "Molda, a sua oficina 3D" e a do Inventor(a) voltou a
"Pensa + Zappy" (`journey-rewards.ts`; o `journey-rewards-conformance` trava a promessa em
`THREE_D_CREATION_MIN_LEVEL`). Requisitos de build: `transpilePackages` + `@import`
do `molda.css` no globals.css. O stylesheet do Molda registra suas fontes de UI e exclui
testes; não registrar todo `molda/src` no host. Sem importar seus tokens, as `mld-*`
são no-op. Deploy: `packages/molda/**` nos watchPatterns do
railway.json + case `packages/molda/*` no ci.yml. Produto no catálogo: sku/slug/chave **`molda`**
(seed idempotente, R$97 placeholder; o seed também reconcilia o componente num combo existente).
Assinantes anteriores entram pelo comando do members `entitlements:rollout-molda`: dry-run por
padrão e escrita somente com `--apply`.
**"Editar" e a volta do Molda (06/09):** o `studio-full-editor` passa `onEditCreation` =
`window.open('/molda?criacao=<id>')` SÓ com o `moldaLibrary` (posse do Molda); o `molda-client`
implementa `resyncToStudio` com a MESMA guarda do Pinta (`getPersonalAsset(id)`: só regrava o que já
foi trazido, com `kind`/`origin: 'molda'`/`originalFileName`), e o Estúdio leva os bytes novos aos
jogos (a `personalSync` do Studio cobre `.glb`/`.hdr` desde 06/09). O botão do Estúdio repara o
registro pessoal no clique (a biblioteca é local por aparelho), então "Editar" funciona também num
jogo que desceu da nuvem. Teste: `tests/molda-client.test.tsx` (guarda do `resyncToStudio`).

### Ferramentas do Molda por posto (11/09/2026)

Dentro da oficina, as ferramentas de profissional abrem pela jornada, em três faixas
(`MOLDA_TOOL_BAND_LEVELS`, no core): básico no Explorador(a), intermediário no Arquiteto(a) de
Mundos e profissional na Lenda. O Molda não conhece jornada: recebe `toolAccess` no adapter
(`{allow, upcoming}` com as famílias de `@sistemazero/molda/tools`), e ausência = tudo liberado.
- **`lib/molda-tool-access.ts`** é a régua pura: `moldaToolAccessFor({levelSlug, role, horizon})`
  (equipe e Lenda = `undefined`) e `moldaToolAccessRestricted`. O `when` de cada grupo sai do
  `LEVEL_INFO` ("Abrem no nível Arquiteto(a) de Mundos"); o que passa do horizonte do catálogo vira
  `BEYOND_HORIZON_PHRASE` (a mesma frase do nó do mapa, fonte única em `journey-horizon.ts`).
  ⚠️ `horizon: null` = catálogo DESCONHECIDO: aí nenhuma faixa ganha nome de posto.
- **A página só espera o catálogo quando há o que trancar**, e no máximo 1,5 s
  (`CATALOG_WAIT_MS`): a equipe fora da prévia nem pergunta, e um catálogo lento não segura a
  criança na porta.
- **`?nivel=explorer|architect|…`** mostra à EQUIPE a oficina daquele posto (`moldaPreviewLevel`);
  para quem não é da equipe o parâmetro não muda nada. O `molda-client` preserva o `?nivel=` ao
  limpar o deep link (`?criacao=`) e compara o `toolAccess` pelo CONTEÚDO, para um render novo do
  servidor não trocar o adapter.
- **A promessa tem uma fonte só:** `MOLDA_BAND_PROMISES` (`lib/molda-level-gain.ts`) diz o que cada
  faixa traz e quais famílias isso é. A comemoração de subir de posto ("🧊 No Molda: …") e as
  recompensas do Arquiteto(a) e da Lenda (`journey-rewards.ts`) montam o texto daqui, e
  `tests/molda-tool-access.test.ts` exige que cada família prometida esteja de fato na faixa do
  pacote (lendo `packages/molda/src/core/toolFamilies.ts` pelo caminho).
- **A linha "No Molda" só vai para quem tem o produto:** o layout pergunta a posse só nos três
  postos das faixas (a ida é deduplicada com a da página /molda) e passa ao `CelebrationWatcher` a
  frase pronta (`moldaGain`), ou `null`.
- ⚠️ O mapa da jornada (`journey-timeline`) cita o Molda nas recompensas mesmo para quem não tem o
  produto: é a copy do posto, igual à do Estúdio e do Pensa.

## Gamificação estilo Duolingo (Fase 2 + expansão Zappy/avatar — 6 fases)

> **Fonte da verdade do contrato/regras/idempotência:** o [CLAUDE.md do members](../members/CLAUDE.md)
> (§Gamificação) e a doc transversal **[`../../docs/gamificacao.md`](../../docs/gamificacao.md)**
> (visão das 6 fases ponta a ponta). Aqui fica só a APRESENTAÇÃO kids.

Streak diário + XP + badges + baús (núcleo, IMPLEMENTADO 11/06/2026), **estado 100% no members**.
Decisões do usuário: **SEM corações/vidas**; XP = aula 10 · quiz aprovado 20+bônus por nota (cap
+10) · baú de unidade 25. Streak em **America/Sao_Paulo** (dia vira ~03:00Z), SEMPRE no backend;
conta qualquer atividade que rende XP (MARCOS de `amount 0` destravam badge mas NÃO movem streak).

A **expansão (6 fases)** transformou a §"ligas/lojinha = fora" em recursos reais: moeda **Zappy**
(carteira/sink cosmético), **avatar** customizável, **quarto** virtual, **missões** diárias/semanais,
**proteção de sequência** (férias + protetores/freezes), **liga** semanal e **perfil público** +
nomes clicáveis no Mural + **badges de maestria** (Estúdio, poupador). Tudo segregado POR VITRINE
(kids ≠ adult) e o members continua sendo o portão único.

**Fluxo de dados:** o delta vem NA RESPOSTA das ações (complete/quiz →
`gamification: {xpAwarded, totalXp, streak, badgesUnlocked[], unitCompleted}` — `streak.extended`
acende o fogo, marcos de streak rendem moeda; `null` = award falhou, fail-open — a UI degrada para o
comportamento antigo) + `GET /members/gamification/me` p/ widgets. Server Components usam
**`getGamificationReadonly()`** (best-effort, mesmo padrão do avatar: 401 → widget some); rota BFF
`/api/members/gamification/me` = 1 linha sobre `shell.routes.gamificationMe`. Rota nova no gateway:
`members-gamification-me`.

**Onde a UI vive (tudo com tokens da marca + `prefers-reduced-motion`):**
- `badges.ts` — APRESENTAÇÃO das badges (`BADGE_INFO` título/copy/ícone por `BadgeSlug`); o
  catálogo/detecção é do members. Slug desconhecido → `badgeInfo()` devolve null e a UI ignora
  (forward-compat). Inclui a de PARTICIPAÇÃO **`clube-primeiro-post`** ("Voz da turma", `MessagesSquare`
  — 1ª conversa aprovada no Clube; ver §Full review do Clube dos Criadores).
- `lesson-celebration.tsx` — overlay ganhou `gamification` (chip +XP, fogo do streak com
  destaque quando `extended`, o CONVITE "tem um baú te esperando na trilha" — desde 09/2026 quem
  abre o baú é a criança, então aqui não cabe mais dizer "você abriu" —, badges); `xpAwarded: 0`/`null` →
  overlay antigo. O `lesson-player-client` agora LÊ a resposta do complete (estado
  `celebration = {progress, gamification}`); auto-complete a ~90% vira toast `+N XP`.
- `kids-quiz.tsx` — tela de aprovado mostra chip +XP e badges destravadas (vêm na resposta do
  submit).
- `course-trail.tsx` + `trail-layout.ts` + **`trail-chest.tsx`** — nó de BAÚ no fim de cada
  unidade. O índice global do serpenteado avança TAMBÉM no baú (offsets consecutivos seguem
  diferindo de 1, travado em teste), e o `trail-layout` só devolve a POSIÇÃO dele.
  ⭐⭐ **CLICÁVEL desde 09/2026:** a criança clica, o baú abre com animação, confete e som, e AÍ
  ganha o XP + moedas. Antes o `unit_complete` caía sozinho no `complete` da última aula do
  módulo e o baú era só desenho. O estado (`liberado`/`resgatado`/prêmio) vem do SERVIDOR em
  `ModuleOutlineView.chest` — derivar no cliente não sobrevivia a um F5. O claim é
  `POST /members/courses/:slug/units/:moduleId/chest/claim`, revalidado no servidor e idempotente
  pelo índice único de `xp_events`; contas antigas nascem com os baús ABERTOS, porque a linha
  `unit_complete` que elas já têm no ledger É o carimbo (sem backfill).
  ⚠️ **Só o KIDS** trocou de modelo: a vitrine ADULTA não tem trilha nem baú, então lá o XP de
  unidade continua caindo no complete. ⚠️ Fechado, o baú **não é `<button>`** (seria parada de
  foco que não faz nada) — o estado vive no `aria-label`, como sempre foi. Fechado = tracejado
  neutro; liberado/aberto = OURO (`kids-unit-tesouro`, o `--sz-kids-amarelo` da marca).
  **Baú ediSVG (31/10/2026):** a animação e a reserva estática vêm da mesma exportação,
  com recursos endereçados pelo conteúdo. O claim continua antes da abertura e o prêmio
  aparece depois da transição. Economia de dados, movimento reduzido ou falha do player
  preservam a reserva e a conclusão. A integração Rive de setembro foi retirada, incluindo
  sua variável de build; não configurar URL de arquivo `.riv` neste aplicativo.
- `streak-widget.tsx` — sidebar (cheio) + `MobileTopbar` (compact): fogo aceso (vermelho
  `--sz-hot`) quando `activeToday` + XP total. O layout busca via `Promise.all` com o avatar.
  **Equipe (passe livre):** quando `coins.unlimited` (members marca p/ superadmin/admin/staff), o
  HUD de moedas mostra **∞** no lugar do número — aqui, no `configurator.tsx` (avatar) e no
  `room-builder.tsx` (quarto), que também leem `balanceUnlimited`. Compras da equipe voltam grátis
  (`unlimited:true`). Ver `docs/gamificacao.md` §4.
- `streak-card.tsx` — card da home (só com cursos liberados E gamificação disponível).
- **Jornada do aluno (rank, 06/2026; ESCADA DE 8 na reforma 2D/3D 17/07/2026: Faísca→Construtor(a)→Inventor(a)→Explorador(a) de Mundos→Mestre dos Jogos→Arquiteto(a) de Mundos→Gênio da Criação→Lenda — slugs internos noob/coder/hacker/explorer/elite/architect/champion/god)** — `lib/level-info.ts` (`LEVEL_INFO` rótulo/cor/ícone +
  `levelInfo()`/`nextLevelHint()`; cor = CSS var `--level-<slug>` em `globals.css` `:root`+`.dark`),
  `components/kids/avatar-with-aura.tsx` (`AvatarWithAura` — anel/brilho na cor do nível ao redor do
  `KidsAvatar`, estático p/ reduced-motion) e `level-badge.tsx` (`LevelBadge` — insígnia ícone+nome).
  Usados no **perfil** (`profile-client.tsx`: aura no avatar + insígnia + linha "faltam X projetos…"
  via `nextLevelHint`), no **menu** (`user-menu.tsx`: aura no avatar do header + insígnia no dropdown)
  e no **perfil público** (`public-profile-view.tsx`: aura + insígnia). O nível vem de
  `gamification.level` / `PublicProfileDTO.level` (members deriva).
  ⚠️ O antigo `CourseLevelChip` (rótulo do DEGRAU do curso sobre a capa) e o filtro por degrau do
  catálogo **NÃO existem mais**: nome de degrau é vocabulário de quem MONTA o curso, e hoje um
  teste-guarda proíbe exibi-lo (`tests/copy-vocabulario.test.ts`). O `courseTierOf`/
  `COURSE_TIER_LABELS` seguem vivos como LÓGICA (horizonte, trava, admin).

  ⭐⭐ **SELO DE ESTADO no card (15/08/2026)** — `lib/course-badge.ts` (régua PURA) +
  `components/kids/course-badge-chip.tsx` (pintura), no slot `absolute top-2 left-2` que o
  `CourseLevelChip` deixou livre. É a **outra metade do contador do medalhão**: sem ele a criança lê
  "8 de 9", entra na trilha e encontra nove cards idênticos, sem saber qual falta nem por quê.
  | curso | pronta quando | selo pendente |
  |---|---|---|
  | de POSIÇÃO (`careerSlot`) | concluiu **e** publicou no Mural | "Publique no Mural" (chip SÓLIDO) |
  | BÔNUS (`careerSlot` nulo) | só concluiu | nenhum |
  - ⚠️⚠️ **Bônus NUNCA pede o Mural** — é o anti-vácuo travado em `tests/course-badge.test.tsx`.
  - **Card da HOME** (`course-card.tsx`) mostra só o pendente (`only="publicar"`): "pronta" ali é
    redundante com a barra em 100% e o CTA "Revisar curso". ⭐ E o `only` acabou sendo LOAD-BEARING,
    não só cosmético: o marco é congelado e a barra é ao vivo, então um curso que ganhou aula nova
    exibiria "Pronta!" ao lado de uma barra em 90% e de um CTA "Continuar". O card do catálogo não
    tem barra, então lá o "Pronta!" não contradiz nada. Não uniformize os dois cards.
  - ⚠️ **O selo EXPÕE curso de posição mal configurado** (sem bloco de Estúdio com vitrine): a
    criança não tem como publicar, então "Publique no Mural" fica para sempre e o contador nunca
    fecha. É a armadilha que o admin já sinaliza com ⚠️ "Sem vitrine" na listagem — o selo só a
    torna visível para quem sofre com ela. Curso-base nessa situação é bug de autoria, não do selo.
  - ⚠️ O chip fica **DEPOIS** do véu de bloqueado no DOM: o selo conta o que a criança já fez e não
    pode sair borrado se o acesso vencer depois.
  - ⚠️ **NÃO é clicável** (v1): os dois cards já são um `<Link>` inteiro e âncora não aninha em
    âncora — virar atalho para publicar exigiria refazer a raiz do card.
  - ⚠️ Sem `milestones` (members antigo, vitrine adulta) não há selo. Silêncio > selo errado.

  **Trava da jornada nos cards (24/07):** os dois cards tratam o `careerLock.reason` —
  `foundation-first` (CTA que NOMEIA o curso-base), **`tier-reward`** (🎁 "Recompensa: complete a
  etapa X" — bônus `careerSlot=null` virou recompensa, abre quando a etapa completa) e
  `future-tier` ("Em breve na sua jornada"); deep-link em curso travado cai no 423 →
  `KidsLockedCourse` com copy por motivo (`careerLockReason`, testado em
  `tests/journey-lock-reason.test.ts`).
  **MAPA DA JORNADA em /cursos (24/07; FITA + medalhões grandes):** a
  página de cursos é o MAPA — os 8 níveis ligados por uma **FITA curva CONTÍNUA** (SVG) que
  serpenteia entre eles; a parte conquistada acende no **degradê das cores dos níveis**
  (`--level-<slug>`) e a parte à frente fica apagada com cadeado (≠ a antiga linha reta tracejada,
  que lia como "timeline genérica"). Geometria PURA em `lib/journey-path.ts` (centros dos nós + `d`
  da fita completa/percorrida + paradas do degradê, num espaço de viewBox NORMALIZADO; o `<svg>`
  usa `preserveAspectRatio=none` + `vector-effect: non-scaling-stroke` e os nós ficam em `top/left %`
  → fita e medalhões alinham em qualquer largura; vars `--journey-node`/`--journey-row` no globals).
  Regras PURAS em `lib/journey-map.ts` (`LEVEL_TIER` espelha o learningTier do core, `LEVEL_STUDY`,
  `coursesForLevel`, `journeyNodeState`, `trilhaLocked`; testes `journey-map`/`journey-path`/
  `journey-conformance`). Nó = **MEDALHÃO GRANDE** (`--journey-node`) com a ilustração Dedé/Debinha em
  **`public/jornada/<slug>.webp`** (**as 8 COMMITADAS 24/07**; fallback `onError` → ícone do
  LEVEL_INFO; pipeline = `fluxo-criativo/scripts/preparar-poses-jornada.py` — lê
  `~/Downloads/<slug>.png` do ChatGPT, recorta o chroma `#00B140` e escreve os WebP aqui; trata os
  casos especiais do 1º lote: fundo em DEGRADÊ no `god` [corte por cor de fundo POR LINHA] e brilhos
  VERDES pintados pela IA em `god`/`elite`/`noob` [hue girado p/ o acento do nível]); nível não
  atingido = `grayscale` + cadeado e NÃO navega (wiggle + toast); liberado → **rota
  `/cursos/trilha/[level]`** (por SLUG DO NÍVEL, não por degrau; o segmento estático `trilha` NÃO
  colide com `/cursos/[slug]`). **Cada trilha mostra o degrau inteiro do seu posto**, bônus incluso:
  Faísca → Primeiros Passos, Construtor(a) → Iniciante 2D e assim por diante. O `LEVEL_STUDY` do kids é ESPELHO da escada do core
  (`CREATOR_JOURNEY_LEVELS`), travado por `tests/journey-conformance.test.ts`. Deep-link em trilha
  bloqueada → recado gentil (`trilhaLocked` por nível, escape p/ EQUIPE: algum curso liberado →
  nunca mura). Gamificação fora → grade clássica.
  ⭐ **HORIZONTE DO CATÁLOGO (08/2026) — `lib/journey-horizon.ts` (puro) + `tests/journey-horizon.test.ts`:**
  a jornada exige 49 cursos (1 + 8×6, em 7 degraus) e o catálogo real tem punhados, então o mapa dizia
  "faltam 7 cursos" de cursos que ninguém gravou e mostrava 6 medalhões com CADEADO — que para
  criança significa "você não fez o suficiente". Agora o mapa desenha **só até onde o catálogo
  consegue levar** (`journeyHorizon` = último nível cujos `requiredSlots` estão todos publicados) e
  fecha com o **nó "E tem muito mais pela frente"** (`journey-horizon-node.tsx`: arte da Lenda,
  martelinho no lugar do cadeado; tocar balança o nó e mostra um toast dizendo que essa parte está
  em construção). O contador do nó conta **só o que existe**; nada pronto a fazer → "Você está em
  dia!" + atalho p/ `/estudio` (só com posse — produto à parte).

  ⭐⭐ **O CONTADOR DO MEDALHÃO conta a TRILHA INTEIRA (15/08/2026)** — `tierCompletion` /
  `tierCompletionByLevel` / `nodeShowsCheck` em `lib/journey-map.ts`. O problema: quando a usuária
  publica um curso num degrau que a criança JÁ PASSOU, ela nunca fica sabendo — subiu de posto, o
  medalhão está com ✓, e a aventura nova morre sem público. Três mudanças, todas de APRESENTAÇÃO:
  - **Denominador = `coursesForLevel`**, a mesma função que a página da trilha usa: TODOS os cursos
    publicados do degrau, **bônus incluído**. Antes só as posições com `careerSlot`, e era isso que
    escondia o bônus. Reuso, não regra nova — o contador passou a bater com o que ela vê ao clicar.
  - ⭐⭐ **Numerador de RÉGUA MISTA** (`courseIsDone`, em `lib/course-badge.ts`): posição
    **obrigatória** só conta pronta quando concluída **e publicada no Mural**; curso **bônus** conta
    com a conclusão. É a régua de cada um — o bônus não vale para nível nenhum, então cobrar Mural
    dele seria inventar exigência. Com régua única, o contador dizia "8 de 8 prontas" enquanto a
    frase do posto pedia publicar: contradição na mesma tela.
    ⭐ **Desde 15/08 os dois marcos vêm DENTRO de cada curso** (`CatalogCourseView.milestones`, do
    ledger do members) e a conta é POR CURSO. A 1ª versão derivava as obrigatórias de
    `level.remaining[tier]`, o que obrigava a tratar degrau futuro à parte (o `remaining` é medido
    contra o PRÓXIMO posto e vinha 0 sem a criança ter feito nada), a limitar o resultado ao total,
    e a depender de cada posto ser dono de um degrau inteiro. **Nada disso é mais necessário** —
    e a página deixou de buscar o `listMyCourses` só para contar.
    ⚠️ Selo do card e contador leem o MESMO campo, logo não podem divergir. Curso re-etiquetado
    depois de qualificado conta no degrau em que está AGORA (é o que a criança vê na trilha),
    enquanto a jornada segue o retrato congelado do marco — divergência aceita e rara.
  - **O contador aparece nos postos JÁ VENCIDOS** (antes só no atual) e o **✓ regride** enquanto
    faltar curso ali (`nodeShowsCheck`). Sem as duas, mudar o denominador não resolveria nada: o
    degrau passado não tinha contador algum para virar "8 de 9".

  ⚠️⚠️ **A régua da JORNADA não mudou, e não pode mudar.** Subir de posto continua exigindo as
  posições OBRIGATÓRIAS com os dois marcos (concluir + publicar no Mural), no members/core. São duas
  contas separadas de propósito: `journeyProgress` (journey-horizon.ts) alimenta a frase "Faltam N para
  virar X" e ficou INTOCADO; `tierCompletion` alimenta bolinhas, contador e ✓. Mexer no primeiro
  quebraria a frase, porque ele calcula `remaining = min(missing, ready − done)`.

  ⚠️ **O `/perfil` NÃO mudou** (decisão da usuária, 15/08): aquela escada é a JORNADA — os postos
  conquistados —, não o conteúdo do degrau. O ✓ de lá segue posicional.

  ⚠️ **Dois defeitos achados no full review do próprio lote, os dois de "o que fazer quando a fonte
  falha ou quando as duas contas discordam":**
  1. O card **"Você está em dia!"** é regido pelo `journeyProgress` (só obrigatórias). Com um bônus
     novo por fazer, o medalhão dizia "8 de 9" e o card logo abaixo afirmava "você já fez tudo que
     está pronto por aqui" — a mentira que este contador existe para matar. Agora ele exige TAMBÉM
     a trilha completa (`trilhaComplete`). Regressão em `tests/journey-map-counter.test.tsx`.
  2. **Progresso DESCONHECIDO ≠ nada feito.** `listMyCourses` falhando fazia `done = 0` em todo
     degrau: um veterano perderia TODOS os ✓ e veria "0 de 8" na jornada inteira por um soluço de
     rede. Era a mesma régua do `catálogo null ≠ vazio`. ⭐ **O caso deixou de existir** quando os
     marcos passaram a vir no próprio catálogo (15/08): ou ele carregou, e o contador é confiável,
     ou a página já falhou antes. `completionByLevel` segue OPCIONAL só para o ✓ ter um caminho
     posicional em estado torto.

  3. **Bolinhas sem teto.** `ProgressDots` renderiza uma por curso, e o total deixou de ser
     limitado a 8 quando o bônus entrou. A legenda é `w-44` (176 px) e a fileira é flex SEM wrap,
     a 12 px por bolinha: 15 cursos estouram a caixa e vazam por cima da fita. Teto explícito
     (`MAX_PROGRESS_DOTS = 12`); acima dele as bolinhas somem e fica o número, que é exato.
     Antes isso era impossível por construção — o defeito nasceu ao remover essa garantia.

  ⚠️ **O lado duro da régua mista, e é intencional:** quem concluiu os 8 e não publicou nenhum lê
  "0 de 8 cursos prontos", agora também em degrau já vencido. É a jornada sendo fiel — e é
  justamente o que o SELO do card tornou legível: ao entrar na trilha, os oito cards dizem o motivo. ⚠️ **Nenhum espelho novo do core:** `requiredSlots[nível_i] = ∪ LEVEL_STUDY[j].slots
  p/ j < i`, então `LEVEL_TIER`+`LEVEL_STUDY` bastam e a garantia do `journey-conformance` é herdada.
  ⚠️ **Catálogo `null` (a busca FALHOU) ≠ catálogo vazio:** `null` não restringe nada (cai na visão
  definitiva), senão um soluço de rede tiraria postos conquistados da tela; vazio é informação real
  e encolhe. **A visão provisória se dissolve SOZINHA:** catálogo completo → horizonte `god` → os 8
  medalhões de sempre e o nó de fechamento some (travado no teste "catálogo COMPLETO"). Consomem o
  horizonte: `/cursos`, `/cursos/trilha/[level]`, `/perfil` (`journey-timeline`, que colapsa os postos
  além do horizonte em UMA linha) e a home (`creator-journey-card`). ⚠️ A frase "falta N curso…" tem
  UMA fonte só — `nextLevelHintWithin` no `journey-horizon.ts`; o antigo `nextLevelHint` do
  `level-info.ts` foi REMOVIDO (era a mesma frase sem o limite do catálogo, e duplicata de frase já
  drifou 2× neste arquivo). ⚠️ O `<ol>` do mapa leva `mb-10`: a legenda do ÚLTIMO nó é absoluta e cai
  ~42px ABAIXO da caixa, e sem a margem o bloco "em dia" entra por cima dela (medido, 10px).
  ⚠️ O catálogo com filtros MORREU no kids: `course-catalog-client.tsx`/`catalog-filter-bar.tsx`/
  `lib/use-catalog-filters.ts` REMOVIDOS (o hook segue no member-shell p/ o community adulto). **COMEMORAÇÃO de SUBIDA de nível:**
  `level-up-celebration.tsx` (overlay Zappy + confete + som + insígnia GRANDE na cor do nível,
  `useModalA11y`, SEM auto-close desde 14/08) disparada pelo `level-up-watcher.tsx` (cliente) — compara o
  `level.slug` do servidor com o ÚLTIMO visto em `localStorage` (`sz:kids:level:<profileId>`) e
  comemora UMA vez quando SOBE, seja por publicar no Mural OU por concluir um curso já publicado
  (não amarrado a uma ação). NÃO comemora na 1ª carga (sem valor salvo) nem em queda. Montado no
  `(app)/layout.tsx` via `LevelUpChrome` (server, só sessão de PERFIL, gamificação deduplicada
  `{withRanking:true}`). ⚠️ Para refletir NA HORA após publicar, o `StudioBlockKids` chama
  `router.refresh()` ao fechar a `MuralCelebration` → o layout re-busca o nível → o watcher acende
  (sequência "no Mural!" → "subiu de nível!"). O marco `course_showcased` no members é gravado
  SÍNCRONO no fluxo do publish (hub aguarda o webhook), então o refresh já vê o nível novo.
- `badge-showcase.tsx` — vitrine do perfil: catálogo completo, bloqueada = tracejada+cadeado,
  desbloqueada = cor da marca + data. Inclui as **badges de MAESTRIA** da expansão
  (`studio-first`/`-master-3`/`-master-10` do Estúdio; `coins-saver-300`/`-1000` de poupador de
  Zappy) — copy/ícone em `badges.ts`, detecção no members.
- **Avatar 3D — `components/kids/avatar3d/*` (rota `/meu-avatar`, DENTRO do grupo `(app)` desde
  19/09/2026: imersivo no celular, em fluxo com o menu recolhido a partir do `md` — ver §"Modo
  foco"):** configurador de personagem 3D (substituiu o DiceBear). `configurator-client.tsx`
  (`dynamic ssr:false` — three/fiber/drei só no cliente, espelha o `studio-full-client`) → `configurator.tsx`
  (estado + loja por categoria + 2 modos: **Personalizar** ⇄ **Cabine de fotos**) + `avatar-scene.tsx`
  (`<Canvas>` R3F) + `avatar-rig.tsx` + `asset-part.tsx` + `camera-manager.tsx` + `thumb-canvas.tsx`.
  **Experiência fiel ao WawaSensei (simplificada p/ a arquitetura DELE — 06/2026):** a câmera é drei
  **`CameraControls`** (`camera-manager.tsx`) com **posição FIXA determinística** (constantes `CAM_POS`/
  `CAM_TARGET`) — **NÃO mede mais o bounding box** (medir dependia do timing de carga → enquadrava diferente
  em refresh frio vs. navegação quente, "às vezes colando no painel"; agora os pés ficam em y=0 pelo
  auto-stand e a moldura fixa enquadra IGUAL sempre). **CORPO INTEIRO nos DOIS modos** — a Cabine de fotos
  **NÃO aproxima** (o WawaSensei também não: o zoom por-categoria dele só roda em CUSTOMIZE), só fica um tico
  mais LONGE (`CAM_POS_PHOTO`) pra a criança VER a pose. Reenquadra em `[mode, ready]` (recentraliza de
  frente ao trocar de modo; trocar peça/cor NÃO mexe a câmera). **Layout: a `<Canvas>` ocupa só a faixa
  `flex-1` ENTRE a barra de cima e o painel de baixo** (não mais `absolute inset-0`) → "centrado na cena" =
  "centrado na área visível, descontando a configuração" — robusto a qualquer tela/modo, em refresh OU
  navegação. O personagem fica em pé UMA vez (pés no pódio; NÃO re-fica-em-pé a cada troca). A **Cabine de
  fotos** dá poses (`Poses.glb`: Idle/Chill/Cool/Punch/Ninja/King/Busy) + órbita LIVRE pra posicionar antes
  da foto (girar é só pra ADMIRAR — a foto sai de frente). **Captura (`SnapshotBridge`) = câmera própria**
  (`position.set`+`lookAt` explícitos, igual nos dois p/ ser confiável) p/ caber no quadrado central:
  "Salvar" força RETRATO de rosto (imagem do avatar sempre boa); "Tirar foto" usa o CORPO INTEIRO de FRENTE,
  afastado o bastante p/ cabeça+pés caberem no quadrado (distância por altura×proporção da tela). ⚠️ tentar
  "respeitar a órbita" via `getWorldDirection`/`quaternion.copy` saiu **vazio/sem cabeça** — NÃO refazer.
  ⚠️⚠️ **A caixa do personagem é medida pela POSE DE AGORA (12/10/2026).** A foto saía com a cabeça
  cortada (relato dela; no ensaio, um zoom nas pernas): `Box3.setFromObject(obj)` sem `precise` usa a
  caixa que o three GUARDA em cada `SkinnedMesh` na primeira medida e nunca recalcula (medido: 0,62 de
  altura num personagem de 2,2). A captura e o "ficar em pé" passam por **`measureCharacter`**
  (`avatar3d/measure.ts`: `precise` + `updateMatrixWorld`, que é quem atualiza a `bindMatrixInverse`).
  E os dois só medem com TODAS as peças mostradas na cena (`visibleParts`/`allPartsSettled`, marcadas
  pelo `AssetPart` e pelo error boundary da peça): com a medida certa, ficar em pé com só a cabeça
  carregada afundava o corpo no pódio (a medida errada acertava os pés por coincidência). A captura
  espera dois quadros antes de conferir (dentro do limite de 2,5 s: com a aba em segundo plano o
  navegador para os quadros), porque a troca recém-feita só entra na conta no quadro seguinte. O
  enquadramento é **`framePhoto`** (`avatar3d/photo-framing.ts`): a região (o corpo inteiro, ou no
  retrato a cabeça com o começo dos ombros, os 45% de cima) ocupa 80% do quadrado, com a distância
  medida do PLANO DA FRENTE. O retrato antigo usava distância fixa a partir do centro e, com a
  medida certa, cortava o topo de um cabelo alto no celular. Testes em
  `tests/avatar-photo-measure.test.ts` (projetam a região no quadrado recortado); o ensaio visual com a cena real fica em
  `tmp/avatar-foto/` (fora do git). Foto já salva com o corte só muda quando a criança salva de novo.
  A grade mostra **MINIATURAS = PNG estático**
  (`thumb-canvas.tsx` `<AvatarThumb>`): **(1)** primeiro o **PNG PRÉ-GERADO e commitado** em
  `public/avatar3d/thumbs/<id>.png` → `<img>`, **ZERO WebGL** (igual ao WawaSensei). Gera com
  **`bun run gen:avatar-thumbs`** (`scripts/gen-avatar-thumbs.ts`: sobe `Bun.serve` com uma página geradora
  + os GLBs, ABRE no SEU navegador real — WebGL confiável, sem headless frágil —, renderiza cada peça com o
  MESMO `skinnedMesh`+esqueleto e faz POST do PNG, que o script grava no disco; commite os PNGs). **(2)**
  faltando o PNG, FALLBACK: renderiza ao vivo 1× num `<Canvas>` (esqueleto **CLONADO** + material
  **CLONADO/recolorido**, senão a cor vazaria pro avatar; drei **`<Bounds>`** enquadra), **captura** e troca
  pra `<img>` (cache de sessão `thumbCache`). "nenhum" = ✕. ⚠️ um renderer OFFSCREEN próprio saía EM BRANCO
  em 3 tentativas → por isso PNG estático + fallback que reusa o render que FUNCIONA. Trocar peça NÃO pisca: **`<Suspense>` POR peça** no `avatar-rig` + animação de
  "cabine" (encolhe/gira/flutua + feixe) dirigida por um `loading` com **duração mínima** (50ms/~800ms sobre
  `useProgress`, como o `Experience.jsx`) — só troca de ASSET gira (cor muta material in-place, instantâneo).
  `randomize` ("Surpreenda-me") sorteia peça grátis/possuída + cor. ⚠️ **Personagem GLB REAL (Quaternius CC0, via pack do WawaSensei):**
  1 esqueleto compartilhado (`base/Armature.glb`, ossos `mixamorig:*`) + 1 GLB skinned por peça equipada
  (`useGLTF` → `<skinnedMesh skeleton={compartilhado}>`); material `Color_*` recebe a cor da peça, `Skin_*`
  usa o material de pele compartilhado (cor do slot `head`); oclusão `hat→hair`; poses opcionais do
  `base/Poses.glb`. **GLB SIMPLES (sem Draco/KTX2/meshopt → sem WASM, CSP-safe)** — ⚠️ **TODA chamada `useGLTF`/
`useGLTF.preload` PASSA `(url, false, false)`** (sem Draco, sem Meshopt): o drei v10 LIGA o
decoder Meshopt por padrão e ele **instancia WebAssembly ao ser configurado** → a CSP do kids
(`script-src` SEM `wasm-unsafe-eval`, decisão de segurança infantil) bloqueava com um
`CompileError` no console (regressão silenciosa — o avatar carregava, mas o erro assustava). O cache
do drei é por URL, então preload e load PRECISAM concordar nos args (avatar-rig/asset-part/thumb-canvas).
A `<Canvas>` precisa de
  `preserveDrawingBuffer` (snapshot) e os assets vivem em **`public/avatar3d/{parts,base}/`** (~13MB,
  same-origin, `connect-src 'self'`; ids 1:1 com o catálogo). ⚠️ É a 1ª carga de GLB sob a CSP — QA no
  navegador deve confirmar **zero `.wasm`** + montagem/skinning. Ao
  **Salvar**: `PUT /api/members/avatar` (config 3D) + captura o canvas (`preserveDrawingBuffer` + `gl.render`
  forçado → `toBlob` 512²) e sobe via **`POST /api/members/avatar/snapshot`** (multipart, FORA do matcher
  do proxy — shim sobre `shell.routes.avatarSnapshot`, R2 namespace `avatar3d`). A **FOTO** (snapshot) é o
  avatar em TODO lugar: `kids-avatar.tsx` virou só um `<img src={photoUrl}>` (zero WebGL fora do configurador
  — avatares aparecem em listas/rankings) + personagem padrão SVG inline quando sem foto. O `photoUrl` flui
  de `getAvatarReadonly().photoUrl` (chrome/perfil/quarto) e `PublicProfileDTO.avatarPhotoUrl` (perfil
  público). Catálogo espelhado por id (`lib/avatar3d-catalog.ts`, PURO): members = existência/preço/posse/
  paleta, kids = apresentação (travado pela conformância do members). **Pack minerado por COMPLETO (22/06):**
  14 categorias — inclui **`faceDecor` (Pintura de Rosto)**: removível, SEM paleta (cor embutida, igual a
  hat/accessory), `face-01..07` (pintura) + `face-08` (máscara). Auditoria por md5 pegou 9 GLBs duplicados
  (`eyes-09..12`/`eyebrow-07..10`/`hair-09`) e re-apontou p/ a arte distinta; só PumpkinHead (sazonal) e o
  corpo-base nu ficaram de fora. **Toda peça/categoria nova → re-rode `bun run gen:avatar-thumbs`.**
  Está no `nav.ts` como "Meu avatar" (grupo "Meu espaço") e também é acessado pelo CLIQUE no
  avatar em `/perfil` (`profile-client` → `router.push('/meu-avatar')`); `/meu-avatar`
  em `protectedPrefixes` + `api/members/avatar/snapshot` no negative-lookahead do matcher.
- **Quarto virtual 3D (06/2026) — `room/room-canvas.tsx` (wrapper `dynamic ssr:false`) +
  `room/room-canvas-3d.tsx` (`<Canvas>` react-three-fiber) + `room/room-builder.tsx`** (rota
  `/quarto`): sink cosmético das Zappy. Cena ISOMÉTRICA low-poly construída EM CÓDIGO
  (`furniture-models.tsx`/`prims.tsx`, sem GLTF) — paredes PINTÁVEIS (`walls.tsx`), pisos
  (`floor.tsx`, CanvasTexture), iluminação/clima dia/noite/neon/festa (`room-lights.tsx`), móveis
  que GIRAM e pet 3D (`pet-3d.tsx`). Câmera ortográfica FIXA; `frameloop` demand → always só com
  pet/festa, gateado por `useReducedMotion`; drag por raycast no plano y=0 (robusto a oclusão);
  `coords.ts` é PURO/testado (`tests/room-coords.test.ts`). `three`/RTF/drei já vinham (livro 3D).
  `GET/PUT /api/members/room` + `POST /api/members/room/items/:id/buy`. O **members é o único portão**
  (`canonicalizeRoomState` na leitura E na escrita); o `room-catalog.ts` do kids é só apresentação
  (item: labelPt/emoji + w/h; pisos `ROOM_FLOOR_INFO`; clima `LIGHTING_PRESETS`; paleta de paredes
  GRÁTIS `ROOM_WALL_PALETTE`; presets de tema `THEME_PRESETS`; `resolveRoomAppearance` mistura
  tema+overrides) e **DEVE casar por id** com o members (conformância). Item posicionável NOVO precisa
  de um `case` em `furniture-models.tsx` (senão cai na caixa neutra). Estado novo (JSONB, sem migração):
  `placedItems[].rot`, `wallColors`, `floor`, `lighting`. Câmera com **órbita REDUZIDA** (drei
  OrbitControls travado num cone, sem pan/zoom, **desligada enquanto arrasta uma peça**) + **pet com
  COLISÃO** (grade `occupied` derivada dos `placedItems` → o bichinho desvia de móveis/paredes, não
  atravessa). Cama é de SOLTEIRO (2×3). **Itens de PAREDE (`mount:'wall'` no catálogo — janela/quadro/
  relógio/estrela/prateleira/pôster/espelho) SOBEM na parede** (não no chão): `PlacedItem` ganhou `wall`
  + reinterpreta `x`=horizontal/`y`=altura; renderizados como painéis FLAT via `wallToWorld`, arrastados
  por raycast nos planos das paredes; não giram. **Colisão "nada por cima de nada"**: o drag só solta em
  célula livre (`isFree`), `addItem` acha o 1º vão (`freeFloorSpot`/`freeWallSpot`) e o `canonicalizeRoomState`
  descarta sobreposição (sets de células chão/por-parede); helpers puros `rectsOverlap`/`wallToWorld`/
  `worldToWallCell` em `coords.ts` (testados). Catálogo expandido (mesa/escrivaninha/tv/beliche/pufe/globo/
  guitarra/bola + os de parede). ⚠️ arcades no quarto foram DESCARTADOS.
  **Superfícies (24/07):** mesa/escrivaninha/estante/`estante-trofeus` têm NICHOS (`surface` no
  catálogo; a estante de troféus, 6 nichos, vem DE GRAÇA com o 1º troféu — award do members) e os
  itens pequenos são `stackable` (troféus de chão + ursinho/globo/bola/vela). Filhos usam
  `PlacedItem.on`+`slot` e renderizam DENTRO do grupo do pai (`furniture-piece.tsx` prop `stacked`,
  offsets em `SURFACE_SLOTS` do `lib/room-catalog.ts`, escala `SURFACE_CHILD_SCALE`; herdam
  posição/rotação — mover o pai carrega os filhos). v1 SEM drag: fluxo por BOTÃO no room-builder
  ("Em cima…" lista superfícies com vaga / "Descer" devolve ao chão; tirar uma superfície derruba
  os filhos pro tray com aviso); tocar num filho no 3D SELECIONA (não arrasta). Filho não ocupa
  célula (guards em `placement.ts`/`occupied`/`isFree`); o members valida tudo de novo no save
  (2ª passada do canonicalize). Conformância trava `surface`/`stackable`/nº de slots.
- **Missões diárias/semanais/mensais — `missions-panel.tsx`** (na home): painel estilo Duolingo com
  TRÊS seções — "Hoje", "Esta semana" e **"Este mês"** (reforma 07/2026); busca `GET
  /api/members/gamification/missions/me` (`{daily, weekly, monthly}`) e resgata `POST /api/members/
  gamification/missions/:slug/claim` (idempotente; **o servidor REVALIDA a conclusão** — o cliente nunca
  decide). Prêmio = XP + Zappy (com teto diário); claim NÃO move streak. Degrada em silêncio se a
  gamificação estiver indisponível. **Cadências recalibradas (~1 aula/dia)** + novas fontes: `missionLabel`
  mapeia os goalTypes novos (enviar ao professor `studio_submitted`, publicar jogo `course_showcased`,
  classificar curso `course_rated`, decorar quarto `room_item_buy`, personalizar avatar `avatar_part_buy`,
  comentar no Mural `mural_comment`, **lançar jogo standalone `studio_published` e remixar
  `studio_remix` — retenção pós-cursos 07/2026, gated por estudio-completo**) além de
  aula/quiz/baú/clube. Missões de **Clube e Estúdio são GATED** no
  members (só aparecem p/ quem tem o produto; quem TEM o Estúdio ganha 1 missão dele GARANTIDA no set
  semanal e no mensal). Badges novas `plays-10`/`plays-100` ("um jogo seu foi jogado 10×/100×" —
  universais; a de 100 concede o troféu `trofeu-estrela-do-mural` no quarto) em `badges.ts` +
  `lib/room-catalog.ts` + case em `furniture-models.tsx`. A APRESENTAÇÃO só reflete o que o backend
  manda (a lógica de cadência/gating/marcos vive no members — ver o CLAUDE.md de lá §Missões).
- **Proteção de sequência — `streak-protection.tsx`** (no perfil): mostra/gerencia **férias**
  (janela que não exige presença) e **protetores/freezes** (1 grátis por mês, teto 5; a compra com
  Zappy saiu em 28/11/2026) — a sequência só QUEBRA quando NEM férias NEM freezes cobrem o gap.
- **Liga semanal — `league-board.tsx`** (no perfil): ranking da coorte da semana (sobe/desce de
  divisão), a versão real do antigo backlog "ligas". **Rosto+nível+1º nome dos colegas (07/2026):**
  cada linha usa o `AvatarWithAura` (foto do avatar 3D + aura do nível) + o 1º nome do colega
  (ausente → "Colega"); "Você" se destaca. Nome vira `<Link>` p/ `/crianca/[id]` SÓ p/ perfil
  público (opt-in dos pais) — espelha o Clube/Mural. Os dados (`photoUrl`/`levelSlug`/`firstName`/
  `profileId`) vêm ENRIQUECIDOS do members (`GetLeagueService` hidrata em lote; ver members). Chave
  da lista = índice (posição empata no competition ranking; `biome-ignore noArrayIndexKey`).
- **Ranking geral — `ranking-hub.tsx` (full review 06/09/2026):** “Ver mais posições” usa o
  `nextCursor` opaco devolvido pelo members, atualiza o total com cada página e encerra somente
  quando o cursor vira `null`. O snapshot é congelado na primeira página, portanto XP ganho por
  outra criança durante a navegação não duplica nem omite linhas.
- **Perfil = "Meu perfil" da CRIANÇA (full review F1, 06/2026):** a página edita o PRÓPRIO
  PERFIL (não a conta). 1 card de identidade — avatar CLICÁVEL (leva ao configurador
  `/meu-avatar`, ÚNICO caminho de troca da imagem desde 24/07), nome + telefone do perfil +
  **colocação no ranking kids**
  (`getGamificationReadonly({withRanking: true})` → `ranking.position/totalStudents`; rankings
  adult/kids separados) — e botão "Editar perfil" abrindo um Dialog com nome (≥ 3) + telefone,
  que PATCHa `/api/profiles/:id`. O perfil ativo é resolvido de `listReadonly()` por `id ==
  session.id`. **E-mail e SENHA da conta saíram daqui** (são da CONTA): a troca de senha vive na
  **Área dos pais** (`/perfis`, sessão da conta → `ParentPasswordChange`). A página também HOSPEDA o
  `badge-showcase`, a `streak-protection` (férias/protetores) e o `league-board` (liga da semana).
- **Perfil PÚBLICO — `public-profile-view.tsx`** (rota `/crianca/[profileId]`): vitrine pública de
  uma criança (avatar + apelido + badges + quarto + **Jogos publicados no Mural**), SEM dados
  sensíveis. **Seção "Jogos publicados no Mural" (07/2026):** grid de cards com capa + título (via
  `PublicProfileDTO.games`, que vem do members → `hub.listShowcaseByAuthor`, best-effort; ausente/
  vazio → seção some), cada um linkando `/jogar/<playId>` em nova aba (jogo legado sem playId =
  card não-clicável). Os jogos já são públicos no `/jogar` e a seção só renderiza dentro de um
  perfil que passou pelo gate `publicProfileEnabled` — sem vazamento novo. Os **nomes do
  autor no Mural viraram clicáveis** (`kids-space-view-client.tsx`: "por {authorDisplayName}" → link
  p/ `/crianca/<profileId>`), respeitando a redação de `authorId` de terceiros (o link usa o
  identificador público do perfil, não o id interno).

**Backlog da gamificação:** revisão de aula estende streak? · vitrine de gamificação no community
adulto (campos já chegam — decisão de produto). *(Ligas, lojinha/Zappy, avatar, quarto, missões e
proteção de sequência saíram do backlog — entregues na expansão de 6 fases.)*

## Fase 5 — Jornada/Projeto transversal/Troféus/Plays/Remix/Desafio (07/2026, não commitado)

> ⚠️ **Restrição central**: Pensa/Pinta/Estúdio/Clube/Mural são produtos VENDIDOS À PARTE — nada
> da jornada/gamificação nuclear DEPENDE deles; integrações cross-app só aparecem com a POSSE
> dos dois lados (`GET /members/access?refs=csv`). Ver memória `produtos-vendidos-a-parte.md`.

- **Troféus no quarto (A):** aba "🏆 Troféus" no `room-builder` (ganho = posicionável; não-ganho =
  cadeado + dica `TROPHY_HINT` de `lib/room-catalog.ts`, sem preço — tier `trophy` não é comprável);
  6 modelos low-poly em `furniture-models.tsx` (+ material `gold`). Badge nova `first-showcase` em
  `badges.ts`; a `lesson-celebration` mostra "🏆 Um troféu novo apareceu no seu quarto!" quando a
  badge destravada está em `TROPHY_BADGE_SLUGS`. Conformance kids×members cobre os itens.
- **Jornada (B):** `journey-timeline.tsx` no `/perfil` — escada universal Faísca→Lenda (rung atual +
  `nextLevelHint`) + FEITOS como cartões (universais primeiro; badges `studio-*`/`pensa-*` agrupadas
  em "Bônus dos apps criativos"; troféu → link "veja no seu quarto") + linha de jogos/jogadas. O
  `CreatorJourneyCard` (home) ganhou "seus jogos já foram jogados N vezes" + "Ver minha jornada"
  (dados de `shell.hub.myShowcaseStatsReadonly()`, best-effort).
- **Plays (B):** cards/detalhe do Mural mostram "🎮 N jogadas" (`thread.playsCount`; contado no
  resolve público do /jogar com dedupe ip:playId no BFF).
- **Remix (B):** página do Mural checa `checkStudioAccessReadonly` **+ o RANK**
  (`getGamificationReadonly({withRanking:true})` → `resolveStudioTier`; 24/07) → prop
  **`remixTier`** (`{pro, allowedExtensions}` | null) no `KidsSpaceViewClient`; botão "Fazer a
  minha versão" no `PlayLinkActions` só com posse do Estúdio **E `tier.freeStudio`** (Faísca não
  vê o botão — importaria projeto que nem consegue abrir; rank indisponível também esconde,
  salvo equipe = Lenda) → fetch `/api/studio/play/:id` → **checagem de FERRAMENTAS**
  (`remixRequirementFromSnapshot` × `studioRemixCovered` do member-shell — jogo Pro sem ser
  Lenda ou extensão que os cursos ainda não deram → `toast.info` gentil "Esse jogo usa ferramentas
  que você ainda vai conquistar nos cursos", SEM importar) → `setStudioStorageNamespace(viewerId)` →
  `importProjectSnapshot(snapshot, {name: 'Remix de <título>'})` → toast + push `/estudio`.
  **Selo no card:** `thread.studioMeta` ({pro, extensions[]}, snapshot no publish — hub migr
  `0007`) com ferramenta não conquistada → botão vira cadeado tracejado "Fazer a minha versão",
  SEM nível (02/10/2026: as ferramentas vêm dos cursos; `remixLockFor` devolve um booleano → prop
  `remixLock` de ShowcaseCard/ThreadDetail/PlayLinkActions;
  clique continua vivo e mostra o recado). Post ANTIGO sem meta → botão normal, a checagem do
  clique segura. Jogo só com blocos avançados do NÚCLEO (sem extensão) abre e roda — a paleta
  curada é a pedagogia (aceito na v1).
  **Gamificado (retenção pós-cursos 07/2026):** após importar, dispara best-effort
  `POST /api/studio/remix {playId}` (shim novo sobre `shell.routes.studioRemix`, DENTRO do matcher
  do proxy — JSON pequeno, ganha o anti-CSRF) → marco da missão `weekly-remix`/`monthly-remix-3` no
  members (que valida posse + playId real no hub + recusa self-remix; o toast não espera).
- **Handoff do Pensa:** a seção Pensa acima descreve o contrato canônico de missões, salvamento na conta, equipe, retorno ao plano e preferência de recolhimento. Os três consumidores usam `PensaMissionPanel`; não duplique o painel ou persista progresso no navegador.
- **Desafio do MÊS (D — game jam, decisão da usuária: MENSAL e só Clube+Estúdio):** card
  `challenge-card.tsx` na home SÓ com as duas refs (`checkChallengeAccessReadonly`, 1 ida; tema de
  `getChallengeReadonly` — determinístico global, `m:YYYY-MM` SP); o `/estudio` passa
  `challenge={key,title}` ao `StudioFullClient` → checkbox "Participar do Desafio" no Compartilhar
  (o publish leva `challengeKey`; gate REAL no hub com drop silencioso); o Mural ganha a PRATELEIRA
  "🏆 Desafio do mês" no topo (posts com `challengeKey` do mês — visível a quem vê o Mural; a
  posse só é exigida p/ PARTICIPAR). Participar = marco `challenge_entry` (XP 50 + badge
  `challenge-first`) via webhook hub→members.
- **Report dos pais (E):** o card de cada filho na Área dos pais (`perfis-client.tsx`
  `ChildStatsCard`) ganhou o bloco **"Esta semana"** (`ChildWeekBlock`: destaques em uma linha
  a partir de `child.week` + jogos publicados no Mural em `child.games`, cada um com botão
  "Cartão" reusando o `GameCardDialog` QR; `games` nulo = hub fora, só os números) e o
  total de `studio_submissions` aparece como **"entregas"** (`submissionsCount`/
  `submissionsSubmitted`, com fallback nos aliases antigos), porque agora inclui desenhos do
  Pinta além de projetos do Estúdio. O
  `ChildrenDashboard` ganhou o **`WeeklyReportToggle`** (checkbox "Receber o resumo da semana
  por e-mail" → `GET|PUT /api/parents/report-prefs`, shim NOVO gateado por
  `requireParentGateAccountOnly` nos DOIS métodos — mesma régua do children-stats). O e-mail em
  si é do members (job de sexta 17h SP; ver o CLAUDE.md de lá).
- **PENDENTE da Fase 5:** QA em browser + aplicar migrations members 0029–0035 e hub 0005 +
  re-rodar `templates:seed` do messaging (template `weekly-report`) + envs novas do members
  (`AUTH_BASE_URL`/`AUTH_INTERNAL_TOKEN`/`GATEWAY_URL`/`MEMBERS_HMAC_SECRET`/
  `KIDS_COMMUNITY_URL`) e do gateway (`MEMBERS_HMAC_SECRET`).

## Full review (segurança + desempenho — lente infantil) — 19/06/2026

Auditoria focada em segurança/desempenho de uma comunidade com área de membros para crianças
9–13. TODOS os achados corrigidos (a maioria no member-shell compartilhado → roda nos DOIS apps;
verde no typecheck/test/check dos três pacotes). Mudanças de COMPORTAMENTO/contrato:

- **UGC sem pixel-rastreador (HIGH):** corpo de tópico/comentário do hub renderiza por
  `renderUgcMarkdown` (sem `<img>` externo nem link clicável) + strip de imagem no write
  (`stripImageMarkdown`). Ver "### Hub/fórum".
- **Nada de PII de criança a terceiro:** o Sentry redige `path` (UUID do perfil → `:id`, sem query)
  e mensagem/stack — `redactPii`/`scrubPath` (member-shell).
- **Portão dos pais cobre TODA mutação da conta** (auth/me, me/avatar, me/password — que fecha o
  portão no sucesso —, payments/my + children-stats estritos, verify com cooldown). Ver "Perfis…".
- **`profileAvatar` autorizava ANTES de gravar no R2** (⚠️ handler REMOVIDO em 24/07 — a foto do
  perfil vem SÓ do snapshot do avatar 3D; o padrão authorize-before-write segue no `avatarSnapshot`).
- **Borda:** UUID validado em todos os path ids de perfil/hub; headers **COOP/CORP** nos dois apps;
  `watermarkImage` com `limitInputPixels` (anti OOM da réplica única).
- **Desempenho:** `React.cache()` deduplica `getMeReadonly`/`getGamificationReadonly` por request; o
  **layout transmite o `loading.tsx` via `<Suspense>`** (chrome de avatar/gamificação carrega atrás,
  mantendo `withRanking` — o menu do avatar usa o ranking no lugar do e-mail); busca do catálogo com
  **debounce** (`use-catalog-filters` — estado local instantâneo, URL espelhada com atraso);
  `ReactionBar`/`CommentRow` memoizados; `<img>` de aula com `aspect-ratio` (sem CLS); "Avisar
  professor" com alvo de toque ≥44px + ícone.
- **Produto (não-bug, decisão pendente):** perfis irmãos NÃO têm PIN (1 clique troca de perfil);
  PIN numérico segue como futuro.

## Full review (correções) — 20/06/2026

2ª auditoria multi-agente (segurança/correção/perf/a11y, lente infantil) — todos os achados
acionáveis corrigidos; verde no typecheck/test/check dos 4 pacotes + `build:kids`.

- **Error boundaries (antes não existia nenhum):** `app/global-error.tsx` (raiz, `<html>`/`<body>`
  próprios + estilos inline — não recebe globals.css), `app/(app)/error.tsx` e
  `app/jogar/[id]/error.tsx` — todos `'use client'`, tom kids (mascote + Baloo + `reset()`). O
  caminho crítico era a PÚBLICA `/jogar/[id]`: o `<Player>` renderiza fora do try/catch da carga.
  Member-shell não exporta arquivos de rota → cada app precisa dos seus (o community também).
  **Telemetria (3ª passada):** as boundaries só faziam `console.error` — o `onRequestError` da
  instrumentation só vê erros de SERVIDOR, então um crash de render no CLIENTE escapava do Sentry.
  Agora chamam `reportClientError` (`lib/report-error.ts`) → beacon `POST /api/client-error`
  (`fetch` `keepalive`, sobrevive ao `reset()`) que espelha p/ o Sentry via `captureServerException`
  (MESMA redação de PII). A rota fica DENTRO do matcher (anti-CSRF same-origin), sem gate de sessão
  (vale p/ a anônima `/jogar` e p/ o `global-error`), com teto GLOBAL in-process (60/min, réplica
  única) e responde 204 sempre. No-op sem `SENTRY_DSN` — armado p/ quando o projeto Sentry do kids ligar.
- **`prefers-reduced-motion` (fotossensibilidade):** o bloco do `globals.css` ganhou
  `animation-iteration-count: 1 !important` (+ `scroll-behavior:auto`) — animações INFINITAS
  (pulse/twinkle/flicker/float/bob) paravam de fato em vez de cintilar a ~0ms.
- **Portão dos pais = cookie ASSINADO e temporal:** `server/parent-gate.ts` grava um token
  `v1.<payload-base64url>.<HMAC-SHA256>` com `accountId`, emissão e expiração, e valida assinatura,
  conta, TTL máximo de 15 min e relógio no servidor. Em produção, `PARENT_GATE_HMAC_SECRET` é
  obrigatório e precisa ser o mesmo em todas as réplicas; só desenvolvimento pode gerar um segredo
  efêmero por processo. O accountId não é segredo, então nunca deve ser aceito sem assinatura.
- **`/api/me/avatar` recusa sessão de perfil** (foto da conta é account-only): fix no
  **member-shell** (`meAvatar.POST` → 403 `ACCOUNT_SESSION_REQUIRED` ANTES da escrita no R2;
  antes a criança deixava objeto R2 órfão) — **roda nos dois apps**.
- **Missões via SSR:** a home busca `getMissionsReadonly()` no `Promise.all` e passa
  `initial` ao `MissionsPanel` (era `useEffect` pós-hidratação = waterfall). A home também pede
  `getGamificationReadonly({ withRanking: true })` p/ casar a chave do `React.cache` com o
  layout (1 ida ao gateway, não 2).
- **a11y/UX:** seta de promoção da liga usa `--success-foreground` (era invisível no dark);
  botões do editor de avatar `size-11` (≥44px); itens do quarto em modo edição viraram `<button>`
  focável (setas movem, Enter seleciona → "Tirar" alcançável por teclado); `not-found.tsx` em tom
  kids; capas do catálogo `loading="lazy"`; compras (quarto/avatar) desabilitam os outros botões
  travados durante uma compra (sem dead-click); `streak-protection` ganhou `catch` + toast.
- **`/jogar/[id]` não-indexável:** `robots:{index:false}` no metadata + `app/robots.ts`. ⚠️ **3ª
  passada:** o `robots.ts` era `Disallow: /` puro, que ESCONDE o `noindex` per-page do `/jogar` (o
  Google não lê um `noindex` de uma URL que não pode buscar → a URL linkada de fora podia ser
  indexada "às cegas"). Virou `Allow: /jogar/` + `Disallow: /`: o bot busca `/jogar` e honra o
  `noindex`; o resto (login-gated) segue barrado.
- **Anti-drift dos catálogos:** a conformidade kids×members de quarto/avatar (o preço do protetor
  saiu com a compra, em 28/11/2026) é TRAVADA por
  `packages/members/tests/unit/catalog-conformance.test.ts` (kids não depende de members → o teste
  vive no members, que alcança o kids por caminho relativo). Drift → CI vermelho.
- **member-shell (roda nos dois apps):** `watermarkCacheKey` agora usa `sha256(srcKey)` (injetivo —
  a substituição lossy podia colidir e servir o arquivo errado ao MESMO aluno) e `watermarkImage`
  ganhou teto de pixels TOTAIS p/ animados (não só por frame).
- **Não alterados (decisão consciente):** o portão lê `getSession()` (tolera token expirado, mas a
  assinatura é válida e a mutação é re-autorizada upstream — trocar p/ estrito quebraria o
  refresh-on-401); capa do Mural é best-effort (lê rascunho local — só cosmético); nome no perfil
  PÚBLICO é opt-in dos pais (nota de produto: incentivar apelido, não é bug).

## Full review (avatar 3D — correções) — 21/06/2026

3ª auditoria, focada no avatar-3D recém-feito (`components/kids/avatar3d/*`) + varredura fresca de
segurança e React/perf/a11y no resto do pacote. A **varredura de segurança não achou nada
acionável** (as invariantes das revisões 19/06 e 20/06 seguem de pé). Todos os achados de robustez
corrigidos; verde no `typecheck:kids` + `test:kids` (20) + `check` + `build:kids`. Mudanças:

- **1 peça com falha não derruba mais o configurador (robustez):** o `<Suspense fallback={null}>`
  POR peça isola o *carregamento*, mas o `useGLTF` joga um *erro* de carga PRA FORA do Suspense,
  então um único GLB de acessório falhando matava a tela inteira e levava junto a edição em
  andamento (na época `/meu-avatar` ficava fora do grupo `(app)`, e a queda ia parar no
  `global-error`; desde 19/09/2026 ela cai no recado do `(app)/error.tsx`, o que não muda a
  razão de existir a rede). Agora cada peça também vai num **`PieceErrorBoundary`** (`avatar-rig.tsx`) que some
  com a peça quebrada; `resetKey={asset}` zera o erro ao trocar de peça (nova tentativa).
- **`prefers-reduced-motion` no 3D do avatar (fotossensibilidade):** o configurador ignorava o gate
  de movimento que o **quarto** já respeita (o CSS não alcança o `useFrame`). Agora o `avatar-rig`
  e o `TeleporterBeam` (`avatar-scene`) consomem o **`useReducedMotion()`** (de `room/`) e
  **assentam direto** (sem o giro da "cabine" ~630°/s, sem encolher/flutuar, sem feixe) quando o
  sistema pede menos movimento. O pipeline ficar-em-pé → enquadrar → capturar segue intacto.
- **Recuperação de contexto WebGL (tablets/celular):** novo helper **`lib/webgl-recovery.ts`**
  (`recoverWebGLContext` em `onCreated`: `preventDefault` no `webglcontextlost` + `invalidate` no
  `restored`) ligado nas DUAS `<Canvas>` (avatar e **quarto**) — sem ele a cena ficava PRETA pra
  sempre ao voltar de segundo plano/pressão de memória. (As miniaturas viraram um `<Canvas>` por item
  em `thumb-canvas.tsx` — o renderer offscreen `avatar-thumbs` foi REMOVIDO por sair em branco.)
- **Miniaturas = `<Canvas>` por item (`thumb-canvas.tsx`):** substituíram o renderer offscreen
  (`avatar-thumbs`, REMOVIDO — saía em branco). `ItemTile` rende `<AvatarThumb>` (id com
  apresentação) e cai no **rótulo de texto** (`labelPt`) só p/ id desconhecido.
- **Rollback de reação POR ITEM (hub):** `kids-space-view-client.tsx` desfazia o array inteiro de
  comentários ao falhar uma reação — toques sobrepostos num 2º comentário sumiam junto. Agora o
  rollback restaura SÓ o item pelo `id`.
- **a11y do menu do usuário:** `user-menu.tsx` ganhou **Escape p/ fechar** + `aria-haspopup="menu"`
  (e os listeners só ligam com o menu aberto).

## Full review (correções) — 23/06/2026

4ª auditoria multi-agente (segurança/correção/perf/a11y, lente infantil), focada no que mudou
desde 21/06 (avatar 3D +32 peças, **Estúdio em largura total**, Área dos pais `?manage=1`, tokens
do Estúdio no Tailwind). **Segurança: NADA acionável** — proxy/matcher, portão dos pais (incl.
`?manage=1`, que NÃO burla a senha: `startManaging` depende do `parentVerified` calculado no
SERVIDOR pelo cookie assinado), redação de PII, R2 e CSP/CSRF seguem de pé. Achados de
a11y/correção/perf corrigidos; verde no typecheck (kids/community/admin/ui) + test:kids (24) +
test:community (5) + biome + **build dos 3 apps**.

**Compartilhados `@sistemazero/ui` (rodam TAMBÉM no community e admin — rebuildados verdes):**
- **`Dialog` ganhou gestão de foco** (a11y): foca o card ao abrir (anuncia o `aria-label`),
  PRENDE o Tab dentro e DEVOLVE o foco ao gatilho ao fechar; pilha de diálogos + lock de scroll
  refcontado (só o diálogo do TOPO trata Esc/Tab). Antes teclado/leitor ficava preso atrás do modal.
- **`Field` (label.tsx) associa a mensagem ao controle**: erro vira `role="alert"` + `id` ligado por
  `aria-describedby` no input (e `aria-invalid`). Antes o leitor dizia "inválido" sem o motivo. Vale
  p/ login/esqueci/redefinir/perfil/senha dos 3 apps.
- **`PasswordInput`: olho de revelar alcançável por teclado** (tirado `tabIndex={-1}`, +`aria-pressed`).

**Kids:**
- **Quarto 3D — MOVER PEÇA POR TECLADO (regressão do 20/06 reposta):** o redesenho 3D tinha perdido o
  caminho de teclado (só arrasto por raycast). Agora há uma LISTA de peças (`role="group"`, chips
  `aria-pressed`) p/ selecionar, e setas movem / R gira / Delete tira / Esc desseleciona (mesmos
  limites+colisão do arraste; `isFreeAt` puro; handler num ref → 1 listener estável).
- **Quarto: toast "adicionado" não mente mais** — `addItem` decide a colocação ANTES do setState
  (via `draftRef`/`updateDraft`); cheio/sem vão → toast de aviso em vez de "✨ no quarto" + peça
  fantasma (`freeFloorSpot`/`freeWallSpot` agora devolvem `null`).
- **Quarto: drag sem churn** — `moveTo` num ref; o efeito de pointer listeners (`room-canvas-3d.tsx`)
  ficou estável (era re-assinado a cada frame do arraste; fechava a janela rara de órbita travada).
- **Avatar: configurador abre no CLARO** (constante; não há tema escuro nesta plataforma)
  — era `prefers-color-scheme` do SO.
- **Avatar: giro da "cabine" mais suave** (~230°/s; era ~630°/s) — gatilho vestibular no PADRÃO (quase
  nenhuma criança tem `prefers-reduced-motion` no SO); o caminho reduzido segue assentando sem girar.
  `useReducedMotion` inicia já lendo o `matchMedia` (sem 1º quadro animado; consumidores são `ssr:false`).
- **Avatar: estados de seleção a11y** — abas/poses/cores com `aria-pressed`; swatch com cue NÃO-cor
  (check) + rótulo "Cor N" (era o hex cru lido pelo leitor).
- **Perfis: remover perfil usa `Dialog`** (não `window.confirm`); `parentVerified` rastreado em estado
  local (não re-pede a senha ao reabrir a Área dos pais sem reload).
- **Quiz: anúncios** — resultado aprovado/reprovado/cooldown em `role="status" aria-live` e erro em
  `role="alert"` (leitor de tela ouvia silêncio ao terminar).
- **Contraste/toque:** botões "Resgatar"/"Tirar" usam o token novo **`--sz-hot-fg`** (branco no claro,
  navy no dark — o hot é claro demais no dark p/ texto branco); Girar/Tirar ≥44px.
- **Canvas 3D com alternativa textual** (`role="img"`+`aria-label`): quarto no modo `view` (perfil
  público) e cena do avatar.
- **Perf:** `Cache-Control` p/ `/avatar3d/*` (~28MB; TTL de 1 dia — ids NÃO são hashados, então sem
  `immutable` p/ não prender uma correção de arte por um ano); perfil PÚBLICO monta o quarto 3D só ao
  entrar na viewport (**`LazyRoomCanvas`** + **`staticView`** → sem loop contínuo do pet de um colega).
- **Não alterados (decisão consciente):** comprar peça travada (avatar/quarto) segue em 1 toque sem
  confirmação (padrão deliberado da usuária — não é bug; só faltava aviso de preço no SR, fora deste lote).

## Full review (correções) — 27/06/2026

5ª auditoria multi-agente (segurança/correção/perf/a11y, lente infantil), focada no delta desde
23/06: **bloco certificado**, **Compartilhar do Estúdio + celebração no Mural**, **markdown no
quiz**, **trava sequencial** e os shims compartilhados do **member-shell** (certificate-pdf/gateway/
media/r2/private-delivery). **Segurança: NADA acionável** (as 6 invariantes seguem de pé; SSRF do
certificado com guarda DNS-rebinding + `embeddedIpv4`, `bufferFromStream` com teto, trava 423
server-enforced). **Correção/perf: sem CRITICAL/HIGH.** Achados corrigidos; verde no typecheck
(ui/member-shell/kids/community/admin) + test (member-shell 124 / kids 26 / community 5) + biome +
**build:kids E build:community**.

**Compartilhados `@sistemazero/ui` (rodam TAMBÉM no community e admin):**
- **Novo hook `useModalA11y` (`@sistemazero/ui/use-modal-a11y`)**: extrai a gestão de foco do
  `Dialog` (foca o card ao abrir, PRENDE o Tab, Esc fecha, devolve o foco ao gatilho, pilha
  refcontada + lock de scroll). O `Dialog` agora consome o hook (comportamento idêntico) e overlays
  "bespoke" (celebrações do kids) reusam a MESMA mecânica sem o chrome do Dialog. ⚠️ subpath é
  `.tsx` (wildcard `./*` → `*.tsx`, igual ao `scroll-lock`).

**Kids:**
- **Celebrações viraram modais DE VERDADE (HIGH a11y):** `mural-celebration.tsx` e
  `lesson-celebration.tsx` eram `role="dialog"` feitos à mão SEM foco-preso/Esc/restore/scroll-lock
  (regressão do fix do `Dialog` de 23/06 reintroduzida na camada de celebração — foco ficava atrás
  do backdrop, leitor não anunciava). Agora ambas usam `useModalA11y` (card = `role="dialog"
  aria-modal aria-label tabIndex=-1` + `ref`; overlay = backdrop que fecha no clique). A
  `MuralCelebration` também ganhou feedback no "Copiar link" (antes catch vazio = dead-click): aviso
  visível na falha + `aria-live` no sucesso.
- **Quiz `radiogroup` com teclado (MEDIUM a11y):** `kids-quiz.tsx` ganhou foco-roving (a opção
  marcada é o único tab-stop) + setas/Home/End que movem foco E seleção (padrão ARIA radiogroup;
  antes cada opção era um tab-stop e as setas não faziam nada). + **markdown do enunciado/opções
  memoizado por pergunta** (`useMemo` por `activeQuestion` — selecionar resposta não re-parseia mais).
- **Certificado em tom kids (MEDIUM copy/a11y):** `CertificateBlockView` (member-shell) ganhou a
  prop **`tone: 'default' | 'kids'`** — o kids passa `tone="kids"` em `kids-lesson-blocks` (copy sem
  "emissão"/jargão/travessão: "Pegar meu certificado" etc.). O estado de carga virou `role="status"`
  e a virada bloqueado→elegível→emitido vai numa região `aria-live="polite"` (leitor anuncia; antes
  só o erro tinha `role="alert"`). É código do SHELL — roda nos dois apps (rodei as duas suítes).
- **"Continuar" lock-aware (LOW):** `cursos/[slug]/page.tsx` `nextLesson()` pula aulas TRAVADAS
  (1ª não concluída E desbloqueada → 1ª desbloqueada → 1ª), defensivo p/ o herói nunca apontar p/ um
  cadeado.
- **`%` de missão sem estouro (LOW):** `missions-panel.tsx` clampa `Math.min(100, …)` + guarda
  `target > 0` (evita >100% / NaN).
- **Não alterados (decisão consciente):** verificações de segurança da revisão acharam tudo de pé;
  copy do certificado revogado fica neutra; som da celebração já respeita reduced-motion/autoplay.

## Full review (correções) — 28/06/2026

6ª auditoria (segurança/correção/perf/a11y, lente infantil), focada no delta desde 27/06:
**refator dos modais da Área dos pais** (`ParentPasswordChange`/`ParentGate` → `Dialog`
compartilhado, com `form={formId}` ligando o submit do rodapé ao `<form>` do corpo). **Segurança:
NADA acionável** — proxy/matcher, portão dos pais (cookie HMAC + cooldown por conta), redação de
PII no Mural/hub (`renderUgcMarkdown`, `authorId` de terceiros redigido, `viewerId` nunca exibido),
R2/CSP/CSRF e os shims (todos 5–11 linhas, salvo `client-error`/`parents/verify`, exceções
documentadas) seguem de pé. **Sem CRITICAL/HIGH/MEDIUM confirmado.** O refator do `Dialog` foi
VERIFICADO correto (submit por `form=`, ids distintos, `onClose` travado em `!saving`/`!busy`,
foco/trap/restore via `useModalA11y` — ganho a11y vs. o overlay pelado antigo, sem Esc/backdrop).
Verde: typecheck + test (26) + biome + `build:kids`. Achados LOW corrigidos:

- **Férias com período inválido (LOW):** `streak-protection.tsx` habilitava "Ativar férias" com
  `from > to` (servidor recusava com toast genérico). Agora `invalidRange` (compara `YYYY-MM-DD`
  como texto) desabilita o botão + hint `role="alert"` ("a data de início precisa vir antes…").
- **Corrida de troca de canal (LOW):** `kids-space-view-client.tsx` — `loadThreads` setava o estado
  sem guarda; clicar canal A→B podia renderizar as threads de A sob a seleção de B (se A resolvesse
  por último). Agora o efeito passa `isCurrent` (flag `alive` na cleanup, espelha o efeito de carga
  do espaço) e o `setThreads`/toast só rodam se o canal ainda é o atual.
- **Timer órfão na celebração do Mural (LOW):** `mural-celebration.tsx` — o `setTimeout` do "Link
  copiado!" não era limpo ao fechar antes de 2s; agora vive num `ref` limpo no unmount (consistência
  com o resto; React 18+ não avisa mais, mas evita o timer pendente).
- **Não alterados (decisão consciente / latente):** `asset-part.tsx` muta o material `Color_*` do
  GLB cacheado in-place — BENIGNO no estado atual (miniaturas são PNG estático → só 1 consumidor vivo
  do GLB por vez; o fallback ao vivo CLONA antes de recolorir); vira risco só se duas peças com o
  MESMO URL+cor diferente renderizarem juntas. Mantido como está; clonar como o `thumb-canvas` é
  endurecimento opcional, não correção. Sem-PIN entre irmãos e nome no perfil
  público (opt-in) seguem decisões de produto. ⚠️ **Compra em 1 toque MUDOU (07/2026, lote UX kids)**:
  avatar e quarto agora têm **confirmação LEVE em 2 toques** — 1º toque numa peça/item travado VESTE de
  prévia (avatar; o `hasLocked` já bloqueava o Salvar) ou arma a confirmação (quarto), mostra barra com
  preço + "Deixar para depois" (desfaz a prévia) e o chip do item vira "Comprar? N"; o 2º toque no MESMO
  item compra. A confirmação só desarma no SUCESSO (falha por saldo mantém a barra p/ desistir).
  `configurator.tsx` (`pendingBuy`/`cancelPendingBuy`) e `room-builder.tsx` (`confirmBuyId`/
  `resolvePendingBuy` + `PriceChip`). No MESMO lote UX: cooldown do quiz 5min→90s (members) com copy de
  "hora de revisar"; ranks renomeados (ver Nível do aluno); StreakCard/MissionsPanel ganham placeholder
  gentil quando a gamificação está fora (não somem mais); copy do catálogo/vazios em tom kids.

## Full review (correções) — 28/06/2026 (2ª passada — refator do gate Clube/Mural)

7ª auditoria, focada no delta que trocou o gate de produto da PÁGINA pelo **portão único do hub**
("Quem vê"): Clube/Mural agora só renderizam o `KidsSpaceViewClient` (sem
`checkClube/MuralAccessReadonly`), que distingue BLOQUEADO (teaser → `lockedView`) de INDISPONÍVEL
(`ACCESS_UNAVAILABLE`/503 → tela de retry). **Segurança: NADA acionável** — o hub é a fronteira de
conteúdo e a aplica SERVER-SIDE (`/channels` → 403 quando locked; members fora → 503; provado em
`hub/tests/integration/access-read.test.ts`), e o `ApiError` carrega `status`/`code` do envelope. As
refs antigas (`checkClube/MuralAccessReadonly`) sumiram do repo inteiro — zero dead code. Verde:
typecheck + test (26) + biome + build:kids. Achado corrigido:

- **Botão "Tentar de novo" virou clique-morto (MEDIUM):** a decisão "indisponível" saiu da página
  (server) p/ o estado do `KidsSpaceViewClient` (client), mas `KidsAccessUnavailable` seguia só com
  `router.refresh()` — que PRESERVA o estado do client e NÃO re-dispara o efeito de carga (deps
  `[slug, mode]`), deixando `unavailable` grudado. Uma criança COM acesso, num soluço transitório do
  hub/members, ficava presa (só reload duro recuperava). Agora `KidsAccessUnavailable` aceita `onRetry`
  e o client passa um retry REAL (`reloadNonce` no deps do efeito → volta ao skeleton e refaz o fetch);
  o prop `unavailableView?: ReactNode` virou `unavailableTitle?: string` (a tela interativa nasce no
  client p/ receber o callback — função não cruza a fronteira server→client).
- **Verificados de pé (não-bug):** contraste do `CourseLevelChip` (cor só no pontinho, texto em
  `text-foreground` = AA garantido) e a grade responsiva do `catalog-filter-bar` (mobile 2-col, sm+
  flex-wrap) — corretos, sem regressão.

## Full review (gamificação — Fase 5) — 03/07/2026

8ª auditoria, focada na gamificação (delta Fase 5 + conformância kids × members). Gating cross-app
(Desafio exige Clube+Estúdio; Remix exige Estúdio; Pensa↔Pinta exige Pinta) e degradação best-effort
auditados e **de pé**. Achados corrigidos; verde no typecheck+test+check (members/member-shell/kids)
+ `build:kids` E `build:community`.

- **Badge `challenge-first` INVISÍVEL (ALTO):** o members concede a badge do Desafio do mês
  (XP 50, ledger `challenge_entry`) mas o union `BadgeSlug` do **member-shell** estava 1 slug atrás
  (21 vs 22 do members) → `BADGE_INFO` (kids) omitia a entrada e COMPILAVA (o `Record<BadgeSlug,…>`
  é sobre o union defasado); `badgeInfo()` caía em `null` e a badge sumia de TODA superfície
  (showcase/jornada/celebração). Fix: `+'challenge-first'` no union (`member-shell/src/lib/types.ts`)
  + entrada em `BADGE_INFO` (`badges.ts`, ícone `Swords`). **Guard novo:**
  `packages/community-kids/tests/badge-conformance.test.ts` assere `BADGE_SLUGS` (members, módulo
  PURO por caminho relativo) == chaves de `BADGE_INFO` (kids) — o teste vive no KIDS (não no members)
  porque `BADGE_INFO` importa lucide + o alias `@/lib/types`, que o `tsc` do members não resolve.
- **Prateleira "Desafio do mês" incompleta (MÉDIO):** o shim já repassava `?challenge=m:YYYY-MM` ao
  hub (que devolve SÓ os posts do mês), mas o `KidsSpaceViewClient` nunca enviava — a prateleira era
  filtro client-side da página carregada (entradas fora da 1ª página só em "Carregar mais"). Agora um
  fetch DEDICADO (`challengeThreads`, disparado na troca de canal, best-effort com fallback ao filtro)
  monta a prateleira com TODAS as entradas; a grade "others" segue excluindo os posts do desafio.
- **Copy das badges do Estúdio (BAIXO):** `studio-first/-master-3/-master-10` diziam "projetos
  criados", mas o critério real é `studio_passed` (atividades com NOTA) — alinhado à dica do troféu.
- **Literais soltos (BAIXO):** `course-trail.tsx` tirou o "+25 XP" hardcoded do baú ("Baú aberto!");
  `kids-quiz.tsx` trocou o fallback `?? 100` da nota mínima por `null` (nunca há caminho real sem valor).

## Artes ediSVG, voz e trilha, 31/10/2026

`@sistemazero/edisvg` é o único player de arte vetorial desta interface. O motor DOM e o parser
vêm do mesmo build do ediSVG, com origem e hashes em `packages/edisvg/vendor/manifest.json`.
Não importar o editor nem manter um segundo renderer. Exportações são dados declarativos.

- `mascot.tsx`: cinco reservas estáticas em `BUILTIN_ART`, geradas das artes editáveis.
  `mascot-animated.tsx`: mesmo conjunto com carga perto da tela, reserva e descarte.
  O import do runtime é compartilhado; cada desenho tem sessão própria. Nenhum estado React por quadro.
- `tocandoDoZappy` mantém a régua existente. Só speaking acompanha `{podeFalar, falando}` do
  `ZappyFalaProvider`, incluindo voz do navegador. A entrada oficial da arte derivada é `falando`.
  false fecha a boca por setInputs+advance(0) e pausa; true retoma. As outras expressões mantêm
  seu laço. Um balão sem botão Ouvir continua autônomo. O contexto existe no diálogo e na instrução.
- A variante editável da boca está em `art/edisvg/derived/zappy-falando.edisvg`, com proveniência.
  Não é sincronização fonética. A reserva e o estado de repouso são coerentes com a mesma arte.
- Movimento reduzido e economia de dados mostram apenas a reserva. Fora da tela/aba oculta o
  runtime pausa. Trocar arte ou desmontar cancela a carga e descarta a sessão e seus recursos.
  Áudio de celebração continua em KidsConfetti, fora da arte vetorial.
- `CourseTrail` aceita a referência canônica `ModuleAnimation` do Members. `TrailUnitBody` mede os
  obstáculos e reposiciona a arte após mudanças de coluna/aulas. O player fica absoluto na caixa
  9/8, sem impor a proporção intrínseca da reserva. A reserva continua visível se o JSON falha.
  Aula atual, cadeados, balões e baú preservam sua autoridade e navegação.
- `TrailChest` chama o servidor antes de abrir. `ChestAnimation` usa a máquina Baú, a entrada
  aberto e o estado terminal Aberto da camada Tampa. Um evento gráfico nunca concede XP/moedas.
  Clique duplo usa um pedido; resposta sem prêmio abre sem festa; falha permite tentar novamente.
  Os estados estáticos fechado/aberto são exportados do mesmo projeto. A reserva aberta vem do
  estado Aberto, não de uma ilustração antiga. Movimento reduzido termina sem esperar animação.
- Dev/build executam `../edisvg/scripts/sync-assets.ts public`: manifest/hashes, 14 arquivos
  necessários, URLs imutáveis. Projetos editáveis e exportações completas ficam em art/edisvg,
  no Git e fora do Docker. A antiga variável NEXT_PUBLIC_KIDS_CHEST_RIVE_URL deixou de ser lida.
- Ensaios: `tests/e2e/verify-edisvg.ts` usa Node e Chrome reais com StrictMode, voz nativa, ledger
  HTTP local e limpeza de quadros; não usa banco remoto. Os e2e-scenes de mascot-idle, quiz-zappy
  e trail-animation usam o CSS real. `animation-pixels.ts` rasteriza o SVG em superfície
  transparente para medir desenho, sem confundir o fundo do tema com pixels do Zappy.

## Comandos

`bun run dev` (:3008) · `build`/`start` · `typecheck` · `bun test` · `check[:fix]` ·
**`galeria:cenas`** (monta `tmp/galeria-cenas.html` com as 45 cenas de aula lado a lado — os
componentes de PRODUÇÃO e o CSS deste app, cada cena no estado em que o roteiro dela a deixa; é a
conferência visual das cenas, como o `tmp/pen/` é a das telas-modelo) ·
**`gen:avatar-thumbs`** (pré-gera os PNGs das miniaturas do avatar → `public/avatar3d/thumbs/`, abre no
navegador; rode 1× e commite). Da raiz: `dev:kids`, **`build:kids` (package-local — gotcha do `--filter`
quebrar o React)**, `typecheck:kids`, `test:kids`. Mexeu no member-shell? Rode as suítes/builds DOS DOIS apps.

## Env / Deploy (Railway) — EM PRODUÇÃO desde 12/06/2026

Serviço `community-kids` (id `fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f`) NO AR nos dois ambientes:
**staging** `https://community-kids-staging.up.railway.app` (deploy automático via job
`deploy-staging` do ci.yml — kids está no mapa `SVC_ID` e nos cases member-shell/ui) e
**produção** `https://community-kids-production.up.railway.app` (deploy manual, como os demais).
`KIDS_COMMUNITY_URL` SETADA no auth dos dois ambientes. Matriz de env = a do community (ver o
CLAUDE.md de lá): `GATEWAY_URL`, `JWT_JWKS_URL` (prod EXIGE; HS256 RECUSADO),
`JWT_ISSUER/AUDIENCE`, `R2_*` (staging `testes`/`testes-privado`; prod
`comunidade-sistema-zero`/`-privado` — MESMOS buckets, avatar compartilhado por usuário),
`SENTRY_DSN` opcional, **`OPENROUTER_API_KEY` + `OPENROUTER_MODEL`** (opcionais — descrição IA do
"Compartilhar"; ausentes → fallback, a criança escreve). **SEM FUNNEL_URL.** Porta 3008; réplica ÚNICA (globalThis no shell);
healthcheck `/api/healthz`.

As artes ediSVG são sincronizadas antes de dev/build. Não há variável de build do Rive.
`RAILWAY_GIT_COMMIT_SHA` identifica a implantação no Next para evitar misturar versões na
navegação. Artes e reservas usam hash na URL e cache imutável.

**Pendências de infra (não bloqueiam):** domínio definitivo `kids.sistemazero.com.br`
(dashboard + CNAME Cloudflare; depois apontar o `KIDS_COMMUNITY_URL` de prod p/ ele) e projeto
Sentry `sistema-zero-community-kids` + DSN no host.

## Checklist antes de finalizar

- [ ] `typecheck` + `bun test` + `check` + `bun run build:kids` limpos.
- [ ] Mexeu no member-shell? Suítes/build do community TAMBÉM.
- [ ] Nenhum `server/*`/`env` importado por Client Component.
- [ ] Mudou contrato? Atualizou este CLAUDE.md (e o do member-shell se a mudança foi lá).

## Zappy do Studio (08/2026)

- O tutor é injetado somente em `StudioFullClient` e `StudioProClient`; players de aula e o
  Pensa não recebem `tutor`, portanto não exibem o botão. A capability `zappyEnabled` é derivada
  no Server Component pelo mesmo gate do BFF, então alunos abaixo de Inventor(a) não veem a UI.
- Configuração: `OPENROUTER_ZAPPY_MODEL` é opcional. O acesso acompanha a jornada, sem
  flags de liberação ou allowlist de contas; a equipe mantém bypass de QA.
- Chips de aula só existem em respostas com `courseSlug` autoritativo e abrem
  `/cursos/:slug/aulas/:lessonId` em nova aba com `noopener,noreferrer`.
- **Chips de sugestão (08/2026):** a resposta traz até 3 continuações prováveis (`suggestions`) que
  viram chips sob a ÚLTIMA mensagem — clicar **PREENCHE o campo** e foca (não envia sozinho; é o
  padrão que a usuária aprovou no Pensa, e mantém cooldown/quota intactos). Sem conversa, o estado
  vazio mostra 3 perguntas fixas por modo. Cada sugestão passa pela mesma redação de PII/segurança
  da resposta antes de chegar aqui.
- **Modelo:** `OPENROUTER_ZAPPY_MODEL=openai/gpt-4.1-mini` (staging + prod, 06/08 — o 4.1 puro
  custa 13× o 4o-mini e o prompt deste lote é maior de propósito; o 4.1-mini é 5× mais barato que
  o 4.1 sem voltar ao modelo vago). O **Pensa fica no `gpt-4.1`**. Este é o ÚNICO app com
  OpenRouter configurado — o community adulto não tem chave e não roda Zappy. Detalhes de preço,
  cascata de fallback e por que a quota não é alavanca de custo: member-shell §Zappy.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Oficina e Jornada do Criador — 07/09/2026

Atualização das superfícies descritas acima: `../../docs/plans/2026-09-07-creator-journey-evolution.md`.
A validação em staging e a promoção para produção estão em `../../docs/plans/creator-journey-rollout.md`.

- A navegação tem cinco grupos para todos os alunos. O Criar reúne os links das ferramentas
  e os trabalhos disponíveis conforme a posse da conta e a Jornada do Criador.
- Início, cartões, mapa e curso usam a política comum: aulas concluídas e publicação são marcos
  distintos; aulas novas não apagam conquistas. Celebração usa progresso da resposta do servidor.
- `creator-works.tsx` lista metadados da nuvem e planos; criações somente locais ficam nas galerias.
  Retomar Estúdio pelo ID conserva a preferência pelo rascunho local e os conflitos existentes.
- Molda aceita `?missao=` do Pensa e recebe `PensaMissionHandoff`. `MoldaMissionGuide` vincula criações guardadas a cada parte do jogo e exige guardar/fechar pelo Voltar nativo antes de concluir ou sair. Progresso e entregas são persistidos no servidor; o browser guarda somente preferências visuais.
- `/responsavel` exige sessão da conta e verificação de responsável. Reusa o dashboard com jornada,
  ferramentas e publicações pendentes; o fluxo de gerenciamento antigo continua em `/perfis`.
- Curso com entrega recebida pelo Hub mostra propagação em andamento; refresh automático é
  limitado e existe atualização manual. Falha de consulta não deve pedir recompra ou apagar marcos.

As atividades interativas vivem nos blocos da própria aula. Respostas locais são isoladas por perfil/aula/bloco/revisão; escritas exigem `x-sz-viewer` correspondente à sessão. Vídeos usam Vimeo pelo componente compartilhado, com retomada por bloco e hash de privacidade. Não há auto-conclusão por porcentagem de vídeo. O upload continua no admin.

## "Como fazer": a biblioteca de ajuda (26/09/2026)

Pedido dela: uma área de ajuda SEPARADA da Jornada e dos cursos, onde a criança acha rápido
"como usar" a plataforma ou uma ferramenta, também depois de terminar um curso, e que a equipe
atualiza quando a interface muda sem obrigar ninguém a refazer aula. Rotas em
`app/(app)/como-fazer/` (`/como-fazer` = busca + coleções, `/como-fazer/colecao/<slug>`,
`/como-fazer/<slug>`), todas `force-dynamic`, em `protectedPrefixes`, FORA do modo foco.

- **Sem progresso, sem XP, sem matrícula:** a página lê só o publicado (`listHelp*Readonly`/
  `getHelpTutorialReadonly` do shell, gate do gateway = conta ativa) e nunca importa rota de
  conclusão (`tests/help-pages.test.tsx` lê as fontes). Ver tutorial NÃO libera ferramenta: o
  `HelpToolNotice` diz, de forma FACTUAL, "ainda não está liberado neste perfil" ou "abre mais
  adiante na sua jornada" e oferece o atalho só quando `getCreativeTools()` responde `available`.
  ⚠️ NUNCA o `KidsLockedProduct` aqui (ele tem pitch); a ajuda é neutra por decisão de produto.
- **A entrada é um ATALHO, não uma sexta seção** (decisão dela): `HelpShortcut` em pílula no
  rodapé do menu (acima dos Recados) e como ícone na barra de cima do celular. `HELP_NAV` mora
  em `nav.ts` FORA de `NAV_ITEMS` (que segue com 5), e `backToSection` o conhece.
- **A busca roda no navegador** (`components/kids/help/help-search.tsx`, régua do core
  `searchHelpTutorials`: sem acento, prefixo, título > palavras alternativas > resumo > passos)
  e abre o TUTORIAL exato, nunca a coleção. Teclado: seta para baixo vai ao primeiro resultado.
- **Coleções vêm do banco**; ícone e cor são allowlists do core mapeadas em
  `lib/help-collections.ts` (`Record` completo: valor novo no core sem entrada aqui é erro de
  tipo). Os tons reusam `--tool-*` das oficinas e a cor da casa.
- **Detalhe de tutorial:** a página filtra os `related` que não estão publicados e passa
  `relatedItems` (slug, rótulo, href) ao `HelpTutorialView` cliente. Não passe callbacks de
  renderização de um Server Component: o Next falha ao abrir qualquer tutorial publicado.
- **Volta para a aula:** `?voltar=` allowlistado por `lib/help-return.ts` (`LESSON_PATH`, mesma
  régua do `resolveAvatarReturnPath`). Quem escreve o `voltar` é o link da aula (materiais ou
  `rich_text`, que agora passa `helpReturnPath` ao `renderMarkdown` quando está numa aula); o
  link abre na mesma aba (decisão de 03/10/2026, substitui a orientação anterior). Textos,
  materiais e enunciados/correções do quiz conservam o caminho de retorno.
- **Zappy:** os hosts do Estúdio passam `openHelp: openStudioZappyHelp`
  (`lib/studio-zappy-navigation.ts`), e o chip "Passo a passo: …" abre `/como-fazer/<slug>`.
- O guia "Como funciona?" ganhou o passo final `ajuda` com link (é onboarding; a biblioteca é
  consulta, e os dois não se confundem). Estilos em `globals.css` (`.sz-help-*`, em camada).
- Autoria: admin em `/admin/como-fazer` (coleções, tutoriais, importar/exportar JSON, revisar e
  publicar). Lote inicial em `docs/como-fazer/`.

## Minijogos aprovados (desafios-16, 29/10/2026)

Minijogos no cartão dos pais: leitura independente da semana, some se vazia ou falhar. Todas as rotas de família são embrulhadas por requireParentGateAccountOnly. Jogar usa o player compartilhado e a cópia do serviço.

Plano e testes: docs/plans/2026-10-29-arquipelago-minijogos.md.

## Mini estúdio dos Lumis (29/10/2026)

A página `/arquipelago` continua usando o `ArquipelagoHost`. A ferramenta nova usa o shim existente `/api/arquipelago/cartas`, sem rota de escrita ou configuração nova.

Contrato e intérprete em `arquipelago-contracts/src/rotina-*.ts`; plano `docs/plans/2026-10-29-mini-estudio-lumis.md`, regras §8.2. Prévia isolada, salvamento V10 intacto, releitura das conquistas e limites mantidos. JavaScript/TypeScript somente; não executa código livre.


## P1-02 E6/E7 — curso nativo, prévia e certificados próprios (02/12/2026)

- `getMyCourse[Readonly]` retorna `NativeCourseDetailView`: `study` conserva os fatos reais;
  `content_preview` tem metadados e progresso nulo. Páginas de curso/aula distinguem os modos
  antes de consultar avatar/perfil/gamificação. Retomada usa `studyCourseOf`, sem progresso fictício.
- `LessonContentPreview` remove explicitamente o contexto de estudo. `LessonContentLocation`
  fornece só curso/aula para materiais e e-books: o BFF autoriza cada leitura com fonte atual;
  nenhuma evidência de aluno é enviada. Autoria isolada continua sem URL protegida.
- `CertificateStateView` também distingue estudo/prévia. Já emitido baixa por ID com GET;
  uma emissão nova usa POST idempotente e relê o estado real depois do PDF. A lista própria
  `/certificados` (e `/pais/certificados` no Kids) independe da licença atual do curso.
- Cursor da lista preserva UTC6; pendência de classificação não vira ausência. Corpo público
  não recebe `readReceipt`. Downloads/ACKs tardios são ignorados após troca de alvo/sessão.
- Conferência dirigida: `native-course-pages`, `native-course-presentation`,
  `native-course-client`, `native-certificates-ui` e regressões de certificados/materiais.
  São provas de UI/transporte; a autoridade real fica nos produtores e no backend nativo.
  Não representam aceite/deploy de P1-02 nem substituem os checks remotos.


## Atividades — sessão, variantes e paginação (05/12/2026)

Para fazer e as ações Continuar/dupla/Começar usam `sessionFetch`, assim como o player compartilhado.
O documento mantém sua prova original após a troca de cookie. O scope do sujeito invalida retornos
antigos inclusive A→B→A. A seleção de outra variante bloqueia Começar até a nova ficha confirmar;
o parâmetro de preferência é validado no servidor e não concede acesso. Trabalho aguardando
validação aparece como tal, sem anunciar conclusão. Sugestões paginadas conservam o cursor mesmo
quando a página filtrada fica vazia. Wrappers SSR/HTTP isolados usam cwd da raiz: a fixture HTTP
precisa guardar Response/fetch nativos antes de instalar seu próprio DOM, sem herdar o preload Kids.


## Convites de duplas (FAM89,05/12/2026)

LibrariesHome usa listas independentes para catálogo e duplas; cada uma tem cursor e botão de
continuação. /api/bibliotecas/duplas conserva sessionFetch/SID e vida por sujeito. Home não
reintroduz pairs cru nem quota50. Join usa lookup pontual da licença e o writer atual, sem
assumir que uma biblioteca está na primeira página. Gateway existente/políticaKids têm teste.
## Isolamento dos testes de atividades (05/12/2026)

Os quatro testes de catálogo, continuidade, ficha e Para fazer são wrappers. Seus corpos
estão em `tests/fixtures/*.fixture.tsx`; `tests/support/isolated-activity-ui.ts` executa cada
um em processo próprio, a partir da raiz, com preload explícito e único do DOM. Os mocks do
Bun são globais ao processo: não recolocar mocks parciais de Next/mascote nos wrappers, pois
removem exports e propriedades de outros testes. Os casos/asserções das fixtures continuam
obrigatórios; o wrapper confere execução efetiva, saída zero e prazo, drenando logs limitados.
Os wrappers HTTP/SSR que já instalam seu próprio DOM mantêm seu protocolo específico.

## Meu espaço do Explorador (24/12/2026)

Telas em `components/kids/explorador/espaco/`; as páginas escolhem pela faixa, e as outras faixas não
mudam. `perfil/{conquistas,dias,do-meu-jeito}` e `criar/acervo` só existem no Explorador
(`exigirExplorador`).

- Acervo (`lib/acervo-explorador.ts`): junta os índices de Estúdio, Pinta e Molda (um cursor cada) e
  as ideias do Pensa. Ferramenta sem resposta não esconde as outras, e a frase deixa de dar número.
- Conquistas (`lib/conquistas-explorador.ts`): conquista nova precisa de `ganhou` e `como`. Com a
  sequência escondida pela família, as `streak-*` somem.
- O certificado acha a capa pelo título do curso.
- O Ouvir só lê frase da plataforma, nunca nome de criança ou de criação.
- Quarto e personagem: os wrappers de `room/` e `avatar3d/` trocam a tela quando `bandVisual` é
  `explorador`.
- Prova: `node tests/explorador-espaco-browser.mjs [--fotos] [--so=quarto,liga]`. As peças 3D viram
  cubos ali; o desenho real se confere na staging.

## Entrada, festas, tempo de uso e estados (24/12/2026)

**A entrada vale para todas as faixas** (ainda não se sabe quem é): `components/kids/entrada/`
(`PortaDoKids`, `CasasDoCodigo`, `TecladoDoNumero`, `AjudaParaEntrar`). `MolduraDaEntrada` põe a porta
em `/login/aluno` e `/ajuda/entrar`; o resto do `(auth)` segue no `AuthSplitShell`. O campo do código e
o do número são inputs de verdade, transparentes, por cima das casas. Número recusado e excesso de
tentativas param a tela (`pinRefused`); erro de conexão nunca marca o campo.

**Só no Explorador:**
- `explorador/momentos.tsx`: as festas. `CelebrationWatcher` (prop `explorador`) escolhe entre elas e as
  das outras faixas; a festa da faixa nova olha a faixa que CHEGOU. No aniversário, os parabéns vêm
  antes. Fechar nunca perde o prêmio, que já está na conta.
- Fim da aula: o "Continuar" passa pelas conquistas novas e, quando o curso chega a 100% agora e sem
  publicação pendente, pela festa do curso (`DepoisDaAula` em `explorador-aula.tsx`); só então navega.
- `explorador/tempo.tsx`: o aviso no canto e "O tempo de hoje acabou." com a etapa de amanhã. O
  "Tchau" só vai para `/perfis`: não encerra a sessão, porque a aula ainda pode estar guardando.
- `explorador/estados.tsx` e `esqueleto.tsx`: a página chegando, "Está demorando", a que não abriu (com o
  nome da parte, `nomeDaParte`), a que não existe, a versão nova (`ehPaginaAntiga`), sem internet e a
  troca de criança (`DocumentSessionBoundary janela`). Parte nova do menu pede uma linha em `PARTES`.
- `(app)/not-found.tsx` mantém o menu ao lado em TODAS as faixas; o `not-found.tsx` da raiz fica para os
  endereços fora dele.
- O Ouvir daqui só lê frase da plataforma, nunca nome de criança.
- Prova: `node tests/explorador-momentos-browser.mjs [--fotos]`.

## Mural, Clube e Recados do Explorador (24/12/2026)

- `KidsSpaceViewClient` recebe `convivio`: só com `faixa === 'explorador'` e sem equipe ele desenha
  `explorador/convivio-espaco.tsx`. O estado é o mesmo das outras faixas.
- O orquestrador tem teto de 625 linhas (`component-boundaries`): a reação mora em
  `use-space-reactions.ts`; os envios do Explorador, em `convivio-espaco.tsx`.
- `?jogo=<playId>` e `?thread=<id>` abrem a publicação depois da primeira lista, uma vez por visita.
- "Pôr no Mural" sai do navegador (`lib/publicar-pedido.ts`); quem autoriza é o servidor.
- Páginas só do Explorador (as outras faixas são redirecionadas): `/mural-dos-criadores/pedidos`,
  `/mural-dos-criadores/avisos`, `/recados/pedir-ajuda` e `/recados/me-incomodou`.
- Texto escrito por pessoa usa `OuvirTexto` (voz do aparelho), nunca o serviço de voz.
- CSS em `explorador-convivio.css`; o que disputa com o botão da ui fica fora de camada.
- Prova: `node tests/explorador-convivio-browser.mjs --fotos [--so=clube]`.

## O alto das páginas do Explorador (24/12/2026)

Toda página usa `LinhaDoTopo` (`explorador/pagina.tsx`): `ExploradorTopo`, `EspacoTopo` e `TopoConvivio` são
só a volta de cada uma. No celular o Ouvir e os Apoios ficam só com o desenho e o resto do lado direito desce.
O Ouvir do Explorador é pintado em `explorador.css`, fora de camada: as utilitárias do botão da ui ganham da
regra em camada do `fx-ouvir`. As cores das "Outras trilhas" vêm de `coresDasTrilhas`, sem repetir.

## Criar e as galerias do Explorador (24/12/2026)

- `components/kids/explorador/criar.tsx` e `ferramenta-fechada.tsx` (vale para as quatro ferramentas).
- CSS em `app/explorador-criar.css`, em `@layer components`; figuras em `public/ilustra/explorador/`.
- `server/voz-do-nome.ts`: o "Falar" do nome segue a escolha da família. Nome de criação só é lido pela voz do
  aparelho; a voz do Zappy, só em frases fixas.
- Prova: `node tests/explorador-criar-browser.mjs [--fotos] [--so=pinta]`, em 1280, 768 e 390.
