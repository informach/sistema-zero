# CLAUDE.md — @sistemazero/member-shell

## O Zappy e as extensões em construção (MP-52, 30/12/2026)

- `server/studio-team-preview.ts` é a regra ÚNICA da prévia da equipe do Estúdio
  (`studioTeamPreviewTools`: a equipe num perfil, na staging, com o `teamPreview` do Members, recebe
  `catalog: 'all'`) e do laboratório (`studioTeamLab`: catálogo inteiro e papel de equipe). As
  páginas do Kids (`community-kids/src/server/studio-preview.ts`) e o Zappy usam as duas.
- A rota do Zappy (`routes/studio-zappy.ts`, mensagem) aplica a prévia no Kids antes do tier, como
  a página do Estúdio: o Zappy vê a paleta que o editor mostra. Antes o Zappy usava só as ferramentas
  do perfil e recusava (`FORBIDDEN_EXTENSION`) o Multiplayer que a equipe abriu pelo laboratório.
- `unreleasedExtensionsRefused`: projeto com extensão de `STUDIO_UNRELEASED_EXTENSION_IDS` (core) só
  passa pelo laboratório, no Clássico, no Pro e no Python (`environment.extensions`). Recusa =
  `FORBIDDEN_EXTENSION` 403, antes de reservar uso da IA. Quando o id sair da lista, nada muda aqui e
  vale a regra de sempre (Clássico JavaScript: as extensões dos blocos conquistados; Pro e Python,
  as deles). ⚠️ Nunca afrouxe a regra dos blocos conquistados por causa disto.
- `createStudioZappyRoutes({ unreleasedExtensionIds })` existe só para os testes provarem o
  lançamento. Testes: `tests/studio-zappy-multiplayer-concessao.test.ts` e
  `tests/studio-team-preview.test.ts`.

## A sala online no Pro (MP-44, 30/12/2026)

`StudioProClient` recebe `multiplayerLab` e `multiplayerRooms` (a página decide, como no Clássico) e
o `StudioProEditor` repassa os dois e o `multiplayerOnline` ao `StudioEditor`. O adaptador nasce em
`components/creator/use-host-multiplayer-online.ts` (`useHostMultiplayerOnline`), o MESMO gancho do
`studio-full-client`: sem laboratório nem salas da criança, nenhum adaptador. O Família não liga o
laboratório em nenhuma das duas rotas (o `/estudio` passa `multiplayerLab={false}` desde 10/12/2026).

## A gravação selada do Estúdio não leva a prévia no suporte (29/12/2026)

`routes/studio-sealed-writes.ts` não manda `privileged` em sessão de suporte, nem na de escrita
(`authorizePintaActor` devolve `support`): o suporte leva o papel do ALVO e, na staging, o Members
daria a ele a prévia da equipe (as provas do Auth olham a conta, não quem está no suporte). Teste:
`tests/studio-sealed-writes.test.ts`.

## A sala de quem entra, comum ao Kids e ao Família (MP-45/MP-46, 28/12/2026)

- `lib/sala-de-jogo.ts` (`useSalaDeJogo`): a lógica da sala de quem entra pelo convite (o jogador
  do Estúdio, os lugares a cada 3 s com o `credit` da sala do jogo de outro autor, as reações, o fim
  pelo `…/como-acabou` com o desfecho `withdrawn` = `retirado`, o tempo do dia e o anúncio de quem
  entrou e saiu, `anuncioDeChegadas`). A tela é de cada app: `community-kids/.../sala-de-jogo.tsx`
  (peças do Kids) e `familia/.../sala-de-outra-pessoa.tsx` (peças do Família). A região
  `[data-sala-chegadas]` (`role="status"`, `aria-live="polite"`) é a que o ensaio dos aparelhos ouve.
- `lib/convite-da-sala.ts`: o código do convite (lido do `#`, guardado só na aba), a consulta e o
  pedido, com os motivos (`adulto-de-fora` para `other_family_adult`). As frases ficam em cada app.
- A sala de um jogo publicado (`routes/multiplayer.ts`, `publicationRoom`) abre também para quem não
  é o autor: o BFF só confere que o recibo da publicação existe neste público; o serviço de salas
  confere o post visível no Mural e o direito de hospedar de quem pede. `publicationRoomViewer`
  (`author` | `other` | `null`) decide só o que a página mostra.

## O conteúdo do ano do Construtor (27/12/2026)

- `games/explorador/aula-con-ano.tsx` desenha a mecânica `aula_con_ano`: o plano no alto, o material à esquerda
  (`con-quadros.tsx` escolhe o quadro) e, à direita, o painel com o registro parcial, o teclado e as cartas.
  Os quadros ficam em `con-{numeros,partes,mapa,malha,solidos,dados}.tsx`, com as peças de `con-pecas.tsx`.
- **A etapa** vem da conferência e some da tela a cada toque: quem a guarda é `useEtapaDoCon` (`con-etapa.ts`), chamado
  pelo `faisca-game-stage.tsx`. O quadro sozinho, sem ele, volta às cartas da estimativa.
- Todo botão tem nome próprio, e arrastar sempre tem o caminho por toque. O teste
  `tests/aula-con-ano.test.ts` joga as rodadas inteiras só com toques, com um erro no registro e um nas cartas.
- Ver no navegador: `/faca-voce?curso=construtor&aula=1…45&momento=1…3` (`community-kids/e2e-scenes/fixtures/serve.ts`).
- **O mesmo quadro na biblioteca** (jogos 26 a 39 do Construtor): o palco de lá é baixo no notebook e alto no tablet em
  pé. `games/formato-do-palco.ts` diz onde o jogo está (`aula`, `deitado` ou `emPe`), e quem responde é a
  `AreaDoJogo`. O `ARRUMA` do `aula-con-ano.tsx` põe o material e o painel lado a lado ou um embaixo do outro, em vez de
  encolher o desenho da aula. Quadro novo cabe nos três: confira com `serve-activity-interactive-preview.ts` do Kids,
  em `/?perfil=construtor&nivel=avancado&jogo=28&rodada=2&etapa=cartas` (`etapa` abre já em `registro` ou `cartas`).
- ⚠️ A `AreaDoJogo` refaz a medida quando o formato muda, também com a rodada ganha. Sem isso, o tablet que gira fica
  com a altura do formato de antes e o palco corta o quadro.

## A arte dos jogos das bibliotecas e o Saquinho (24/12/2026)

Pedido dela: figuras fracas viraram flat 2D da família (cor chapada, sombra, brilho, rosto quando cabe) e
**sem contorno preto**. Figura nova segue isso, e é sempre SVG fixo, nunca vindo do conteúdo:
- `games/faisca-arte.tsx`: bichos, frutas, monstrinhos, crianças (`CriancaCorpo`), cenários e o `Rostinho`.
  `faisca-fin-art.tsx` (produtos e cenário do dinheiro), `plano-pecas.tsx` e o `extra` de `decisao-mesa.tsx`
  servem aos três níveis de Educação financeira e à trilha do Kids.
- `games/saquinho.tsx` (`sorteio`, Faísca): uma pergunta por vez ("Vai sair estrela?"), três respostas com
  desenho, palavra e voz ("Com certeza", "Pode ser", "Não tem como"), depois a criança tira as peças e vê. São
  as mesmas três expressões em toda a biblioteca (core, manifesto e vozes): não volte a "impossível".
- A demonstração da abertura ("Veja como joga") mora no Kids: CLAUDE.md do community-kids.
- Quem aparece pelo nome num jogo ou numa prova tem o rosto oficial (`rostos-da-familia.ts`, `rostoDaFamilia(nome)`):
  Debinha, Dedé, Helena, Júlio e Zappy. Nunca a inicial numa bolinha. Os arquivos saem de
  `scripts/cursos/estudio/ilustra-das-atividades.ts`.

## O arraste das bibliotecas: vale o lugar da peça (24/12/2026)

Pedido dela: encaixar peças estava muito ruim. As regras moram em `activity-library/games/arraste.ts` e valem para
todos os jogos (`useFaiscaDrag`; no Explorador, `explorador/use-arrasto.ts`, que devolve `previa`):
- Vale o lugar da PEÇA, nunca o do dedo (ele só desempata). Solta perto, ela desliza até o lugar mais próximo
  (`FOLGA_DO_IMA`). O lugar acende antes de soltar (`data-fg-alvo`). O ímã não sabe a resposta: lugar errado
  continua errado.
- `pode(item, alvo)` diz quais lugares servem para a peça; sem ele, o ímã puxa para um lugar que recusa.
  Jogo novo com `useArrasto` tem UMA função `alvoDe`, usada pelo soltar e pela `previa`.
- Num monte de peças iguais, TODAS se arrastam (nome próprio por peça: `cubo-0`, `cubo-1`). Só a de cima
  arrastável parece quebrado.
- Malhas: `faiscaCantoMaisPerto` e `faiscaCantoPelaCasa` (core). Tangram e parentes: `assentar`
  (`core/activity-pieces/mesa-estado.ts`); a peça na mão passa por cima das outras, prende primeiro na figura e
  puxa as que ainda estavam soltas. As posições têm seis casas decimais: com três, a cruz grega e o T de quatro
  prontos não contavam como prontos.
- O desenho mais largo que o cartão é montado na largura de que precisa e encolhe (`larguraQuePassa`,
  `faisca-game-stage.tsx`). A mão das demonstrações é uma só, preenchida: `mao-da-demonstracao.tsx`.
- Linhas e rodinhas (`desenho`, `games/traco.ts`): a folha inteira ouve o dedo, inclusive em cima do bichinho. O traço
  mora numa ref (pelo estado o dedo rápido perdia pontos), afina ao passar do limite e prende as pontas no meio dos dois.
  Toque é o traço que não saiu do lugar. Prova com mouse e dedo: `tests/visual/ligar-pares.mjs [--toque]`.
- Conferência em navegador (Kids, `tests/visual/`, com `serve-activity-interactive-preview.ts` no ar; ele monta o
  pacote ao subir, então suba de novo depois de editar): `arrastar-atividades.mjs --so=<nivel> [--toque]
  [--parte=1/2]` pega cada peça por três pontos; `varrer-atividades.mjs --so=<nivel>` acha o que passa do cartão.

## Trocar de parte na hora e a releitura só da aula (24/12/2026)

Pedido dela: ir para a próxima parte ou a anterior demorava e piscava. Medido no navegador, com 600 ms de
rede: 616 a 689 ms antes (2,1 s com o rascunho subindo) e cerca de 0,1 s depois.
- **`LessonSections.navigate` troca a tela no toque** e registra em segundo plano (`enviarTrocas`): um
  pedido por vez e, com vários toques, só o último (o servidor fecha as partes anteriores ao registrá-lo).
  Recusa (4xx) volta para a última parte confirmada, com o aviso; rede fora repete uma vez, calada.
- **A única espera é o "envio em dia"** (`upToDateWorkspaceIds`): o botão diz "Guardando seu jogo…" ou
  "Guardando seu trabalho…" (`LessonCopy.secoes`). Sem isso a subida do rascunho usa
  `withSavedDrafts(…, { background: true })`: não trava o editor nem entra na fila.
- **A largura é medida antes de pintar** (`useLessonContentWidth(sectionId)`): o `ResizeObserver` avisa um
  quadro depois, e a parte dividida nascia numa coluna só.
- **No meio da aula ninguém refaz a página**: os `refreshAfter*` relêem só a aula (`LessonResume` passa o
  `reread` aos filhos; `useLessonReread`, com novas tentativas e o `router.refresh()` por último). O que é
  da página (publicar no Mural, a festa) usa `refreshPage` do contexto.
- **O jogo da festa**: o bloco Estúdio se registra em `registerLessonGame` e a festa do Kids o abre com o
  `LessonGameDialog` (`LocalGamePlayer`, o palco da página de jogar sem busca, autor nem link). Projeto com
  material regional não abre fora do editor: o botão não aparece. O console de botões não vem sozinho num
  jogo da Cena Viva, também em `/jogar`: ela não lê tecla.
- **Um som por vez**: com o jogo da festa aberto, o editor de baixo fica mudo (`lib/lesson-game-open.ts`) e o
  vídeo e a fala param (`lesson-media-focus`).
- **Quem troca `selected` fora do `navigate` atualiza `parteNaTela` e `parteConfirmada`** (o link `#section=`,
  a sala ao vivo): são elas que dizem para onde a tela volta numa recusa.

## A regra comum dos jogos hospedados do Mural (MP-26, 24/12/2026)

`server/studio-hosted-play.ts` (`authorizeHostedPlay`): TODO caminho que entrega algo que executa um
jogo do Mural pergunta ao Members (`POST /members/internal/studio/hosted-play`) ANTES, sobre a revisão
EXATA que vai sair. Hoje: o `studioPlay` (o `/jogar` clássico com e sem histórico, Python e Pro, e o
`?remix=1`), o ambiente Python público (`authorizeStudioPublicPython`, antes do Members do ambiente) e
o `studioPublicationAuthorize` (o Worker pedindo para servir os arquivos Pro; contexto tipado
`StudioPublicArtifactAuthorizationRequestSchema`, com a forma antiga `{ playId }` aceita durante a onda).
- Guardado (`dormant`): 403 `STUDIO_PLAY_DORMANT` com a frase "Este jogo está guardado...", sem o jogo.
  O `PublicPlayer` mostra o estado guardado (Kids com o mascote dormindo, adulto com o ícone) e, quando
  o `/jogar` manda `X-Studio-Hosting-Until` (fim da cauda dos 12 meses, só com a regra ligada), reconfere
  nesse instante sem recarregar a página.
- A jogada só conta depois do "pode": `resolveStudioPlay(id, false)` primeiro, `(id, true)` depois.
- Onde a regra decide (staging, `hostedPlayRuleMode`), Members fora ou resposta de outra revisão = 503.
  Fora da staging, a falha não muda o que o jogo fazia (registro no log).
- Capa e endereço não passam por aqui: não executam código e ficam no ar mesmo com o jogo guardado.
- Testes: `tests/studio-hosted-play.test.ts`, `studio-public-python.test.ts` (guardado sem ambiente) e
  `community-kids/tests/public-player.test.tsx` (a tela).
- MP-27: `routes/multiplayer.ts` aceita `origin: { kind: 'publication', playId }`. Só o autor (o recibo
  `readStudioPublicationOwner`); a revisão é a ativa (`resolve-metadata`); o Worker a prende à sala
  (`room-pin`, `roomId` = UUID derivado da chave do navegador, da publicação e da revisão) e o BFF
  manda ao serviço de salas o `pin` com as capacidades (fonte e lease). A chave da criação na borda é
  `pub-<roomId>`. Teste: `tests/multiplayer-publication-room.test.ts` (Worker de verdade em memória).

## A sala da turma no tablet (Multiplayer na escola, 23/12/2026)

- `routes/school-multiplayer.ts` (`shell.routes.schoolMultiplayer.*`): o BFF da sala da turma pela
  sessão do crachá (`tablet.gatewayFetch`, o Bearer do tablet), com a prova `x-sz-session` nas
  mutações. A lista da turma e `outcome` são conferidos pelo contrato do core. Não há convite.
  Teste: `tests/school-multiplayer-bff.test.ts`.
- **Abrir a sala da turma** (`createRoom`, `POST /api/escola/salas` com `{lessonId, blockId}`): lê a
  versão confirmada do rascunho do bloco pelo Members (HMAC, `schoolLessonActor`), confere o perfil
  do crachá, os bytes e a impressão por `readSchoolWallProject` com `multiplayerRoom: true` (o
  Multiplayer passa; voz gravada e outras extensões em construção não), assina só as chaves de
  `schoolLessonDraftKeys` e pede a sala com o Bearer do crachá E a prova HMAC
  (`tablet.gatewayFetch(…, { signed: true })`, `bearerGatewayFetch` com `signed`).
- **`roomPython`** (`…/:id/ambiente-python`): `authorizeMultiplayerRoomPython` com o jogo lido pelo
  crachá (lugar, geração e a turma da sala no serviço). Testes: `tests/school-multiplayer-open-bff.test.ts`.
- `lib/multiplayer-online.ts`: `school: { lessonId, className, viewerId }` muda o corpo de
  `createRoom` e põe a turma (`classroom`) no adaptador. ⚠️ O projeto aberto no Estúdio da aula NÃO tem
  o id do bloco: é `lessonStudioProjectId(bloco, sessão do crachá)`. `lessonStudioBlockOf` tira o
  bloco só quando o id é desta sessão (senão `INVALID_PROJECT`, sem pedido); mandar o id do projeto
  como bloco fazia o BFF recusar (o ensaio pelo editor não pegava: lá o projeto tem o id do bloco); `LessonPlayerContextValue.schoolMultiplayer` liga a aba "Jogar com
  a turma" no `StudioLesson` do bloco (`multiplayerRooms: 'school'`, fora do Pro).
- `components/multiplayer-pedido.tsx` ganhou `escola`: "Pedido enviado" (colega da turma não espera
  responsável) e "Desta vez não deu" com a volta às salas da turma.
- A renovação do tablet (`schoolTabletRenew`) devolve também `session.endsAt` (o teto de 4 horas do
  Auth), para a sala de jogo avisar 2 minutos antes do fim do tempo do tablet.

## O Faça você de Matemática, Explorador ao Realizador, no tablet deitado (22/12/2026)

Régua: `docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`; os dados e as falas moram no core (seção de mesmo
assunto no CLAUDE.md de lá). Nos componentes de `activity-library/games/explorador/`:
- O número que é a resposta de uma lacuna anterior não aparece no registro antes de ela ser registrada (fica
  "__"): tabela, área, guardar e vistas do Construtor (`k*`) e a pirâmide (`n2-piramide`, "__ ÷ 3"). A régua
  do unidade esconde o último número até trocar os quilos.
- `kit-aulas.tsx`: a previsão (`PrevisaoAula`) com três opções ou pergunta longa fica mais baixa (`denso`), e o
  selo da previsão quebra em duas linhas; `k2-area` ajusta a casa da malha ao espaço (`areaCasa`, até 10 × 10);
  `k3-caixas` cabe com 6 caixas e mais de 8 peças; `k5-tempo` põe a lacuna depois do rótulo.
- Medido na prévia (`?curso=<faixa>&aula=N[&momento=2]` do `serve.ts` do community-kids) a 1024 × 768: os 446
  momentos com o balão em até duas linhas e nada vazando nem rolando dentro do tabuleiro.

## O Faça você de Educação financeira, Explorador ao Realizador (22/12/2026)

- `explorador/aula-ct-financas.tsx` (Construtor ao Realizador): duas caixas, `.ct-dados` (consulta e
  quadro) e `.ct-passo` (exemplo resolvido, calculadora, previsão, registro, peças soltas, pergunta e
  botões; as peças ficam embaixo dos espaços na tela estreita, como um banco de palavras). A
  nova condição (`novaCondicao`) fica no passo enquanto se calcula e, resolvida, desce para os dados
  quando o quadro conferido tem até três linhas (`revisaoNosDados`). Com 900 px ou mais viram duas colunas (`construtor-aula-financas.css`); na tela estreita são
  `display: contents`. Três ou mais espaços de ligar ficam dois por linha.
- "Ver como": as peças de treino (`TREINO_EXTRATO`, `TREINO_LIGAR`, `TREINO_ETAPAS`) entram também no
  extrato, que antes incluía o primeiro lançamento do caso e mostrava o total dele. A fala de cada passo
  diz o que a cena mostra (`falaDoExemplo`). O mesmo no `aula-exp-financas.tsx` (Explorador).
- A previsão mostra a própria pergunta junto das opções (`.ct-hipotese strong`; o Ouvir lê pergunta e
  opções). O "Ver exemplo resolvido" do Realizador (`recursos`) só aparece depois dela: no teste fica
  no passo, no cálculo vai para os dados e na explicação final sai.
- Jogos das bibliotecas (`construtor-financeira/`): no "Ver cálculo", tabela com 9 linhas ou mais fica
  compacta, e a "Como o saldo cresce?" põe gráfico e observação ao lado da tabela (`.cresce`,
  `investigacoes.js`). O `close` do `#library` em `arquiteto.js` e `arquiteto-intermediario.js` ignora o
  fechamento depois do `destroy`.
- **O mapa saiu dos jogos (25/12/2026)**: quem desenha o caminho é o `kids/bibliotecas` do community-kids;
  aqui ficam o jogo (`screen: 'attempt'`), o jogo dentro da aula (`'field'`) e as janelas que o mapa abre
  (`'janela'` com `acao`: `projects`, `goalsR`, `routeR:<n>`, `reviewVA`, `reviewRI`, `notesR`, `notesVI`).
  Na janela o `host` fica por cima da tela e invisível, só o `<dialog>` aparece, e o último `close` chama
  `onFechar`. As chaves do que fica na aba moram em `guardado.ts` (o jogo escreve, o mapa lê), e os
  percursos do Realizador em `percursos.ts`. Os ícones e desenhos vêm de `vila/icons.json` e
  `vila/art.json`: antes de tirar um, confira os dois. Teste: `tests/financas-janelas-do-mapa.test.ts`.
- A tela dos jogos de Educação financeira, da Vila ao Realizador, é a de `@sistemazero/ui/kids/moldura`
  (barra, fala, pé, abertura, festa e janelas) e mora em `games/moldura-das-financas/`: `abrirTela` monta o
  quadro e devolve `pintar`, `emVolta`, `abrir`, `voz` e `conferindo`; `quadro.ts` descreve a tela do
  Construtor em diante e `vila/moldura.tsx`, a da Vila. O jogo desenha só o que fica no `#palco`. O CSS dele
  é escopado para lá por `regras.ts`, e a mesa de cada um fica em `palco.ts` e `vila/mesa.ts`. Botão ou janela
  nova se descreve com as peças, sem HTML próprio. Dentro da aula (`screen: 'field'`) nada disso entra: lá o
  HTML e o CSS são os dos vídeos gravados.
- Os testes leem essa tela por `tests/support/tela-das-financas.ts` (balão, recado e passo do exemplo).
- Testes: `tests/aulas-financeiras.test.ts` (fixture `aulas-financeiras-dom.fixture.tsx`). Tela:
  `/faca-voce?manifesto=<faixa>/educacao-financeira/<n>` do `serve.ts` do community-kids.

## O Faça você da Computação, Explorador ao Realizador, no tablet deitado (22/12/2026)

Régua: `docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`. Cada faixa tem o seu componente em
`activity-library/games/explorador/aula-<exp|ct|iv|aq|vs|rl>-computacao.tsx`; todas viram duas colunas
(desenho/painel de um lado, escolhas, status e Testar do outro) com o palco largo, e ficam numa coluna só no
estreito, como antes:
- Explorador (`faisca-aula-exp-computacao.css`): `@container (min-width: 640px)` põe o desenho
  (`.ix-praca`, `.ix-mapa`, `.ix-prensa`, `.ix-trem`, `.ix-paisagem`) na coluna 1 e o resto na 2, por linha
  (`.ix-previsao` é o status do trem). O "Ver como" usa a peça de `EXEMPLO` por cena, fora da resposta (a
  fixture confere); a obra não tem "Ver como" (o plano já vem montado). A peça da campainha é "Botão".
- Construtor e Inventor: `.mt-corpo`/`.mt-lado` e `.au-corpo`/`.au-mesa`/`.au-lado` (`display: contents` no
  estreito; duas colunas a partir de `@container (min-width: 660px)`). O título do clipe fica só para o leitor
  de tela e o quadro vai ao topo (menos no fórum, na ajuda e no sinal do Inventor). O "Ver exemplo" usa o
  `config.exemplo`; sem ele, volta o exemplo antigo.
- Arquiteto e Visionário: `.ea-corpo` > `.ea-mesa` + `.ea-comandos` (CSS no fim de
  `faisca-aula-aq-computacao.css`, que o Visionário também usa), a partir de 660 px; `data-curtas` na
  `.ea-blocos` põe nome e opções numa linha. A árvore da cena `arvore` (`estacao-painel.tsx`) tem o Sim e o Não
  de cada pergunta.
- Realizador: `ofc-mesa`/`ofc-palco`/`ofc-comandos` (a partir de 660 px); com `passo-k` (k > 0), os grupos antes
  de k ganham `data-certo` e o status diz "O começo está certo. Revise • …".
- Medido na prévia (`community-kids/e2e-scenes/fixtures/serve.ts`) em 1024 × 768 e 1180 × 820: a pergunta,
  o jogo e os controles cabem sem rolar. Testes: `tests/aulas-<faixa>-computacao.test.ts` (fixtures DOM).

## A Oficina do Bairro (Computação do Realizador): exemplo e números próprios (22/12/2026)

- `explorador/aula-rl-computacao.tsx`: o "Ver exemplo" usa o plano da cena (`config.exemplo`, conferido no
  core) e para antes do teste (`quadrosDoExemplo` em `oficina-simulador.ts`); sem `exemplo`, o botão não
  aparece. A tabela `modelos` do player saiu: ela começava por escolhas certas e rodava até o resultado.
- `oficina-simulador.ts`: três cenas trocaram os números para não repetir o caso do Visionário. A parada tem
  seis pedidos e limite de cinco passos (`PARADA_PEDIDOS`); o turno tem registro manual de 40 min,
  importação de 10 e revisão de 12; a pista do sensor tem três casas livres e a caixa na quarta (o
  `oficina-painel.tsx` desenha cinco casas, e a escala das barras acompanha). O simulador e os manifestos de
  `docs/aulas-interativas/realizador/computacao/nativo/` mudam juntos; a prévia local das formações de pais e
  educadores embute este simulador (`docs/aulas-interativas-tecnico/computacao-adultos/previa.py`).
- Testes: `tests/oficina-simulador.test.ts` e a fixture `tests/fixtures/aulas-rl-computacao-dom.fixture.tsx`
  (via `tests/aulas-rl-computacao.test.ts`).

## Os jogos de finanças do Realizador com casos próprios e escala (22/12/2026)

- `escala-do-dinheiro.js`: `usarEscalaDoJogo` também aplica a tabela do core `realizador-laboratorios.ts`
  quando o `host.tier` começa com `realizador`; `escalaDaConta()` põe na escala os números das contas sem
  R$ (a fração do jogo 7 em `arquiteto-calculos.js`) só no Realizador; `comEscala(k, fn, conta = false)`.
- Básico: a prova da 3ª rodada vem de `realizador-casos.js` (`TESTES_R`, `FONTES_R`, `PRATICA_R`, valores em
  `comEscala(1)`; os índices são os do `investigation` do gabarito); o Visionário segue com `testsV`/`refsV`.
  No modo Realizador, o exemplo das fichas desenha o `training`, que é a própria mesa (`arquiteto.js`).
- Intermediário: `realizador-intermediario-casos.js` (testes, gráficos e `ALVOS_RI`) entra no
  `experimentVI`/`chartVi` de `visionario-intermediario.js` pela tabela `CASOS_DO_REALIZADOR` (4º e 5º
  argumentos: `true` = Visionário, `false` = Arquiteto) e no `targetsRI` de `realizador-intermediario-evidencias.js`.
- Avançado: `realizador-avancado-casos.js` (`EXPERIMENTOS_RA`, `METAS_RA`) na investigação de
  `visionario-avancado.js` e `arquiteto-intermediario.js`; o gabarito guarda a máscara 3, a meta só vale no player.
- ⚠️ Os casos próprios usam `comEscala(1, ...)`: os números deles nunca escalam. Testes:
  `tests/realizador-{basico,intermediario,avancado}-ver-exemplo.test.ts` (as 432 rodadas até a fala final;
  levam alguns segundos cada, rode com `--timeout`) e `tests/realizador-{basico,intermediario,avancado}-laboratorios.test.ts`.

## As janelas da criança no pedido de jogo de outra família (22/12/2026)

`components/multiplayer-pedido.tsx` (`@sistemazero/member-shell/components/multiplayer-pedido`):
`PedidoDeJogoDaCrianca({requestId, hostLabel, situacaoInicial?, intervaloMs?, buscar?, onAprovado,
onCancelar, onVoltar})` lê `GET /api/multiplayer/pedidos/:requestId` até a situação final e mostra
"Pedido enviado" (`guardian_pending`), "Seu responsável deixou" (`pending`) e "Desta vez não deu"
(`denied`, `expired`, `revoked` e o 404); no `approved`, sem janela, chama `onAprovado(room)`. A
leitura que falha guarda a janela e tenta de novo. O Esc só fecha a recusa. MP-45 (23/12): sem
`hostLabel` (o pedido não traz o apelido; o texto diz "quem abriu a sala"), e "Cancelar o pedido"
cancela de verdade (`POST /api/multiplayer/pedidos/:id/cancelar`, `cancelled` sem janela); se o
cancelamento falha, a janela fica. Testes: `tests/multiplayer-pedido.test.tsx` (+ o fixture de DOM).

## A escala do dinheiro nos laboratórios do Visionário (22/12/2026)

`construtor-financeira/escala-do-dinheiro.js`: o `M` das duas calculadoras (`arquiteto-calculos.js` e
`arquiteto-intermediario-calculos.js`, que o avançado usa) multiplica pela escala do jogo aberto. Quem
define: `usarEscalaDoJogo(host.tier, m.kind, n)` no `enter()` de `arquiteto.js` e de
`arquiteto-intermediario.js` (só o laboratório do Visionário sai de 1, pela tabela do core
`visionario-laboratorios.ts`). ⚠️ Valor em reais escrito na calculadora ou no player vai por `M(...)`,
nunca `'R$ 20'` literal (o teste reprova). Os casos próprios do Visionário (`visionario-*-casos.js`) usam
`comEscala(1, ...)`: os números deles nunca escalam. Teste: `tests/visionario-laboratorios.test.ts` (toda
posição dos controles de cada laboratório; o Ouvir do conteúdo igual ao que a tela lê; a meta da
investigação do avançado no índice do gabarito).

## O Faça você das aulas da Faísca (22/12/2026)

- `faisca-game-lesson.tsx`: as mecânicas de `DA_FAISCA` não mostram "Ouvir a história" (era a fala do
  vídeo inteira em texto, atrás de um segundo toque). O Rever abre o resumo e já fala
  (`falarAoAbrir` do `zappy-ouvir-button.tsx`). O campo `historia` continua no manifesto e tem teto de
  800 caracteres (`xexplanation`): acima disso a config é recusada e a resposta certa volta
  "Mexa no jogo e tente de novo.". O `conferir.py` de Computação cobre esse caso.
- `faisca-games.css`: com 900 px ou mais, dica e recomeçar ficam numa coluna fixa ao lado do palco;
  no jogo com Conferir (três controles) eles seguem embaixo e o palco encolhe.
- `faisca-game-stage.tsx`: `avancou` põe borda verde e o Zappy falando quando só a primeira parte
  está certa (`aula_computacao` e `aula_financas`).
- Educação financeira 3 (23/12/2026): `aula-financas.tsx` desenha as barracas e a trilha com a arte
  do vídeo (`aula-financas-arte.ts`, gerado por `scripts/cursos/estudio/arte_barracas.py`: mude a arte
  lá). As placas viram (`ef-vira`) antes da segunda escolha. Tela:
  `community-kids/e2e-scenes/faisca-barracas.spec.ts`.
- Educação financeira 4 (23/12/2026): a `Caixa` do `aula-financas.tsx` é a do vídeo, em camadas (fundo,
  fichas, frente e tampa; `aula-financas-caixas-arte.ts`, gerado por `scripts/cursos/estudio/arte_caixas.py`).
  Fechada, ela não desenha as fichas nem diz a quantidade no `aria-label`: a quantidade é a resposta.
  Com `config.versaoCaixas = 2`, a criança escolhe entre 2, 3 e 4 fichas e, depois da compra,
  só a caixa com cadeado ainda tem uma ficha. Publique o manifesto após atualizar o avaliador e a tela.
  Nas tentativas sem esse campo, mantenha a pergunta sobre quem trouxe a ficha e as duas caixas válidas
  depois de três dias. Confira a versão nova em
  `community-kids/e2e-scenes/faisca-caixas.spec.ts`.
- Para ver as 27 aulas: `e2e-scenes/fixtures/serve.ts` do community-kids, `/faca-voce?aula=N`
  (Matemática) ou `?manifesto=computacao/N` e `?manifesto=educacao-financeira/N`, com `&momento=2`.
- **As outras faixas (22/12/2026, a mesma régua):** a "história" (a fala inteira do vídeo) saiu
  da tela em todas as faixas; só fica a "orientação" de `aula_rl_computacao` (Realizador), porque o
  mesmo jogo serve às formações dos pais e dos educadores, que não têm o vídeo. O Rever fala ao
  abrir na Faísca e no Explorador (`reverFalaAoAbrir`: `DA_FAISCA` e as mecânicas `aula_exp_*`). A
  coluna da dica e do recomeçar (900 px ou mais) vale para todo `.sz-faisca-faca` com até dois
  controles (o Arquiteto em diante não tem `data-sz-faixa`, então a regra não depende dele); o
  jogo com Conferir só muda na Faísca, e os controles ficam na linha do palco (`grid-row: 2`)
  mesmo com o recado da conta embaixo dele. O avanço parcial é `avancouNaAula(mecânica, marcas)`
  (`faisca-game-stage.tsx`): `etapa-2` sem `ajustar` nas aulas em duas partes (`aula_computacao`,
  `aula_financas`, `aula_exp_computacao`, `aula_exp_financas`, `aula_ct_financas`) e, na
  Computação do Construtor ao Realizador (o plano inteiro de uma vez), a recusa em `passo-1` ou
  depois (ou a marca `avancou` do Realizador). O título "Faça você" já era só para o leitor de
  tela em todas as faixas (o chip vale para todo `faisca-game`). Teste:
  `tests/faca-voce-faixas.test.tsx` (manifestos reais e o avaliador do core). Ver no navegador:
  `?manifesto=<faixa>/<curso>/<n>` (seção da fixture no CLAUDE.md do community-kids).
- **A tela enxuta fora da Faísca (22/12/2026, 1024 × 768):** o `.sz-faisca-faca` da Faísca leva
  `data-faca-da-faisca`; nas outras faixas, com 900 px ou mais, o `faisca-games.css` encolhe o que
  fica em volta do jogo (Zappy `.fg-zappy` de 104 para 80 px, balão de 28 para 24 px, `.fg-rever`
  de 56 para 48 px, vãos de 16 para 12 px e os do chip e da linha de "Guardado" de 20 para 8 px). A
  orientação do Realizador virou o botão "Orientação" na linha dos momentos, ao lado do Rever
  (abrir um fecha o outro); a faixa inteira acima dos momentos saiu. Medido na prévia: o fim do jogo
  fica a até 724 px em 1024 × 768 em todas as faixas.

## A prova com as peças do design system (25/12/2026)

As seis faixas do simulado (Explorador ao Realizador) usam uma tela só, a `TelaDaProva`, montada com
`@sistemazero/ui/kids/jogo` (barra, balão, palco, pé, `Folhas`, `Alternativas`, `PlanoDaProva`). O
menu do Kids fica à vista. As seções "A casca do …" logo abaixo valem pelo COMPORTAMENTO; os arquivos
de desenho que elas citam (`telas*.tsx`, `pecas*.tsx`, `consulta-visionario.tsx`,
`explicacao-inventor.tsx`, `simulado-do-construtor.tsx`) saíram.

- `explorador-simulado/simulado-das-criancas.tsx` (Explorador e Construtor),
  `simulado-do-inventor.tsx` e `simulado-do-arquiteto.tsx` (Arquiteto, Visionário e Realizador)
  juntam estado e telas. `estado.tsx` e os `modelo*.tsx` são os de sempre.
- `explorador-simulado/prova/`: `tela` (a moldura, `useTamanhoDaTela`: plano ao lado acima de 1100 px
  da própria tela; abaixo disso ele vira uma tela e os apoios descem para o pé), `questao`, `itens` e
  `explicacao` (o item c), `momentos` (abertura, pausa, segunda volta, plano inteiro, entrega e
  resultado), `plano-da-pessoa`, `consulta` (a gaveta e a `CalculadoraDaProva`, que a sondagem também
  usa), `correcao` e `assuntos`, `quem-ve` (a gaveta do que o adulto vê e do link do resumo), `erros`.
- **A entrega é um pedido só** (`submitAll`, chamado pelo `estado.tsx`): todas as respostas juntas, tudo ou nada; o
  contrato está no core. Teste: `tests/simulado-entrega.test.ts`. O `interact` continua para guardar durante a prova.
- **"Treinar" na correção:** em Matemática, o jogo que a questão escreve (`treino-matematica.tsx`; a prova antiga, sem
  destino, segue pela aula); em Computação, o jogo que treina a habilidade da BNCC (`treino-computacao.tsx`,
  `JOGOS_DE_COMPUTACAO`); em Educação financeira, a missão. O endereço vem do app (`treinos`), pela `chaveDoJogo` (nível e
  número); sem endereço, o botão some.
- **"Fazer de novo" ou "Fazer outra prova"** no resultado: `outra-prova.tsx`. A segunda prova é outra variante da mesma
  atividade, nunca uma biblioteca à parte (na trilha ela viraria etapa obrigatória).
- `calculadora-realizador.tsx` ficou só para os quadros de Educação financeira DENTRO das aulas, com o
  desenho de quando elas foram gravadas.
- Ver de perto: `ACTIVITY_PREVIEW_PORT=4329 bun tests/visual/serve-activity-interactive-preview.ts` no
  community-kids, `/?simulado=<faixa>/exemplo` (`&entregue=1` abre no resultado).

## A casca do Realizador no player de prova (19/12/2026)

- `SimuladoDoExplorador({faixa: 'realizador', resumo?, enderecoDoResumo?, questaoAberta?,
  origemDoLink?})` e `AberturaDoSimulado({faixa: 'realizador', rodape?})` abrem
  `PlayerDoArquiteto({faixa: 'realizador'})`: o Visionário inteiro (`visionario` é verdadeiro também
  no Realizador) mais as peças do canvas do Realizador (`gen-real/sim.py`, `discursiva.py`,
  `resumo.py`). Arquivos: `modelo-realizador.tsx` (puro: `calcularExpressao` com vírgula, + − × ÷,
  parênteses e %, o % depois de + ou − é do valor anterior; `teclarNaCalculadora`; os 13 cartões;
  NBSP em `semQuebra`/`simuladoSemQuebra`, só nos textos da questão; metas `[0, 30, 45]`, a 38 do
  servidor vira "Sem meta"; abertura, dicas, níveis do resumo, critérios da questão aberta),
  `calculadora-realizador.tsx`, `pecas-realizador.tsx` (Ler em partes, a escolha da calculadora na
  olímpica, Onde aparece, `QuemVeOSeuResumo` com o link, `DepoisDoResultado`),
  `resumo-do-realizador.tsx` (as três vistas; `modo: 'link'` na página pública) e
  `api-do-realizador.tsx` (`resumoDoSimulado`, `sondagemDoRealizador`).
- A olímpica sai do TÍTULO (`ehProvaOlimpica`: OBMEP, Canguru ou "olímpica"): a família
  `simulado-realizador:olimpica:…` não chega ao player. Com "Como na OBMEP" (`calculator: 'off'`), a
  folha vira só "Consulta" e não há calculadora.
- `useSimulado({comCalculadora})`: o "=" que dá conta com a questão na tela manda `calculator: true`
  uma vez (como `consulted`), entra na chave do pedido.
- Slots novos, todos opcionais (Arquiteto e Visionário iguais): `EscolhasDoPlano.metas/tituloDaMeta`,
  `TelaPausaDoArquiteto.metas`, `TelaInicioDoArquiteto.rodape`, `TelaQuestaoDoArquiteto.partes`,
  `TelaResultadoDoArquiteto.depois`, `depoisDoESe` nas duas correções, `realizador` na dos itens,
  `FiguraDaQuestao.sobre/acoes`, `FolhaDeConsulta.titulo/aviso/avisoSobre/cartoes/calculadora`,
  `BotaoDaConsulta.rotulo`, `Estimativa.titulo`, `GravadorDaFala.adulto`. `Meta` inclui o 0 e
  `textosDaPausaDoArquiteto`/`planoEOQueAconteceu` escrevem "sem meta".
- BFF (`routes/activity-player.ts`): `summary` (GET), `shareLinks` (GET; POST → 201 com o token),
  `shareLink` (DELETE → 204), `placement` (GET, 404 = nunca fez; PUT estrito). Members:
  `lookupAssessmentShare(token)` faz POST na rota pública com o token no CORPO.
- Testes: `tests/realizador-simulado.test.ts` (modelo, provas do gerador, wrapper),
  `tests/realizador-routes.test.ts` e `tests/fixtures/realizador-simulado-dom.fixture.tsx` sobre
  `simuladoDoRealizadorDeTeste()` (as questões 1, 17 e 19 da `importacao/intermediaria.json`,
  copiadas em `tests/fixtures/realizador-intermediaria-exemplo.v2.json`).

## Os modelos do Molda e as ideias do Pensa com as marcas (19/12/2026)

- `routes/guardian-studio-games.ts`: `FERRAMENTA` ganhou `molda` (`molda-models`,
  `molda-model-marks`) e `pensa` (`pensa-ideas`, `pensa-idea-marks`), com as palavras de cada uma
  (o recado do 502 do tirado é a frase inteira, pelo gênero: "A ideia tirada não foi registrada.").
  `createParentStudioGamesRoutes` devolve também `download` (GET), que só resolve no Pensa: o quadro
  conferido pelo `GuardianPensaIdeaDownloadSchema` do core (mesmo perfil e mesma ideia).
- `lib/studio-game-marks.ts`: `MOLDA_MODEL_MARKS_API` (`/api/criacoes/modelos-do-molda`) e
  `PENSA_IDEA_MARKS_API` (`/api/criacoes/ideias-do-pensa`); o `molda-client` passa `modelMarks` e o
  `pensa-client` passa `ideaMarks` (este fora do suporte só leitura), só para a criança no Kids.
- `lib/molda-hidden-models.ts` (`moldaHiddenModels(viewerId)`): os modelos tirados somem da gaveta
  "Trazer do Molda" do Estúdio (`useStudioCreationLibraries`, 6º argumento `hiddenMolda`, passado
  pelo `studio-full-client` e pelo `studio-pro-client`). Falha = nada escondido.
- Testes: o bloco "os modelos do Molda e as ideias do Pensa" de
  `tests/guardian-studio-games-routes.test.ts`.

## Os desenhos do Pinta com as marcas (19/12/2026, galeria do Pinta da Faísca)

- `routes/guardian-studio-games.ts`: `createParentStudioGamesRoutes(session, gateway, 'pinta')` e
  `createStudioGameMarksRoutes({..., tool: 'pinta'})` usam os endereços do Pinta no Members
  (`pinta-drawings`, `pinta-drawing-marks`) e as palavras do desenho (`FERRAMENTA`). Sem o argumento,
  o Estúdio de sempre.
- `lib/studio-game-marks.ts`: `PINTA_DRAWING_MARKS_API` (`/api/criacoes/desenhos-do-pinta`); o
  `pinta-client` passa `drawingMarks` (o mesmo cliente com esse endereço) só para a criança no Kids.
- `lib/pinta-hidden-drawings.ts` (`pintaHiddenDrawings(viewerId)`): os desenhos tirados somem da
  gaveta "Trazer do Pinta" do Estúdio (`useStudioCreationLibraries`, 5º argumento `hiddenPinta`), do
  quadro do Pensa (`createPensaPintaDrawings`, `deps.hidden`) e do esboço do Inventor no Molda
  (`createInventorPintaSketches`, `deps.hidden`). Falha = nada escondido.
- Testes: o bloco do Pinta em `tests/guardian-studio-games-routes.test.ts` e os casos novos de
  `tests/pensa-pinta-drawings.test.ts` e `tests/inventor-host.test.ts`.

## Realizador e Família: a ferramenta original (18/12/2026)

- `useCreatorPresentationState` não monta apresentação para Pinta, Molda e Estúdio quando
  `creatorToolIsOriginalForBand` (core) diz que a faixa é a original (Realizador, Kids e
  Família): `presentation` e `controls` vêm `undefined`, e o editor desenha o de sempre (galeria
  incluída, porque o `useCreatorGalleryLook` lê a faixa da apresentação). O hook é genérico: no
  Pensa o tipo continua não nulo. Os Providers passam `presentation ?? null`. Vale para o editor
  livre, os blocos da aula e a oficina ao vivo, que usam o mesmo hook.
- `studioPresentationForTier` devolve `undefined` no Realizador (sem recorte de extensões da
  faixa; quem limita é o `allowedExtensions`). O "Trazer materiais" (`features.arquiteto`) fica,
  decisão de 16/12: o `StudioFullEditor` recebe `creatorBand` do hook para ligá-lo sem apresentação.
- `useHostChrome({hostBack})` (padrão `true`): com `false` a seta "Voltar para Criar" do host sai
  da barra da ferramenta. `PintaClient`, `MoldaClient` e `StudioFullClient` recebem `hostBack`; só
  o Família passa `false`, porque o cabeçalho dele já leva a seta.
- Testes: `tests/studio-presentation.test.ts` (Realizador sem recorte) e, no Kids,
  `community-kids/tests/molda-conformance.test.ts` (o `hostBack` no `useHostChrome` do Molda).

## A galeria do Estúdio da Faísca no host (18/12/2026)

- `studio-full-client.tsx`: o chrome do Estúdio ganha `listen: renderZappyPlatformListen` (o Ouvir da
  galeria da Faísca com a voz do Zappy; `compacto` e `className` novos no renderizador) e, na
  Faísca com um jogo aberto (`editor`/`pro`), marca `html[data-faisca-tela-cheia]` como o Pinta e o Molda.
- `focus-mode.tsx`: `galleryNav` (faixa `faisca` lida da raiz, rota de ferramenta, sem jogo aberto):
  o menu não recolhe e a alça some. No servidor e no primeiro quadro não há faixa (segue recolhido).
- **Jogos do Estúdio (lote 2):** `routes/guardian-studio-games.ts` (subpath
  `./routes/guardian-studio-games`): `createParentStudioGamesRoutes(session, gateway)` → `{list: {GET},
  restore: {POST}, name: {PUT, DELETE}}` para o Família (sessão do documento, mesma origem, contrato
  `@sistemazero/core/parent-controls/guardian-studio-games`) e `createStudioGameMarksRoutes({session,
  gateway})` → `{list, remove, resolve}` para o Kids (`x-sz-viewer`; o suporte só lê). Cliente do host:
  `lib/studio-game-marks.ts` (`createStudioGameMarks({viewerId})`, sobre `/api/criacoes/jogos-do-estudio`),
  que o `studio-full-client` passa como `gameMarks` à `ProjectList` só com `audience === 'kids'`.
  Teste: `tests/guardian-studio-games-routes.test.ts`.


## A Proposta da parte e o Visionário nos blocos (18/12/2026)

Plano "Pinta e Molda do Visionário", seção 5.
- **Proposta da parte:** `pinta-block.tsx` e `molda-block.tsx` passam `lessonBrief` ao
  `<PintaLesson>`/`<MoldaLesson>`: `lessonBriefView(<título da parte>, content.brief)` (core
  `learning/lesson-brief`), memorizado. O título vem do `useLessonSection()` (o mesmo contexto que a
  cena usa); sem parte em volta, o objetivo é vazio. `brief` torto ou ausente vira só o objetivo.
  `PintaBlock.brief?` em `lib/types.ts` (o Molda já tem pelo tipo do core). Só a tela do Visionário
  mostra a Proposta; as outras faixas ignoram a prop.
- **Host:** `useFaiscaToolHost` ganhou `visionario` (`band === 'visionario' && VISIONARIO_FORMATO.grava`,
  faixa pelo nome exato), no `telaPropria` (tela cheia) e devolvido. Devolve também
  `askGuidance` (`{href: '/recados', label: 'Pedir orientação à equipe'}`, só com o Visionário
  ligado), que o `useAjudaAoLado` repassa; `useHostChrome({askGuidance})` monta o mesmo dado do `askHelp` e o põe no chrome só
  quando existe (`HostChrome.askGuidance?`). Só o `pinta-client` passa (o painel Apoios do Pinta;
  `PintaHostChrome.askGuidance?` do pacote). ⚠️ O `/recados` é do Kids: outro host que ligar o
  Visionário precisa da rota dele.
- Testes: os casos novos em `tests/fixtures/pinta-block-faixa.fixture.tsx` (6),
  `tests/fixtures/molda-block.fixture.tsx` (34) e `tests/fixtures/faisca-tool-host.fixture.tsx` (8).

## O item c explicado e a nota do responsável no relatório (18/12/2026, Simulado do Inventor)

- **BFF** (`routes/activity-learning.ts`): `guardian.GET` lê o contrato do Members com a CHAVE do
  desenho e da fala da questão explicada (`ActivityGuardianLearningReportStoredSchema`) e troca cada
  chave por um link curto de 10 min (`r2PresignGetUgc`, `private, no-store`, o tipo da fala pelo
  formato da chave); se o link falha, o campo fica nulo. O navegador só recebe
  `ActivityGuardianLearningReportSchema` (link, nunca chave). `grade.PUT` grava a nota (`{points}`:
  10, 6, 2 ou 0) com a sessão própria do responsável (`x-sz-viewer` + `x-sz-session`); a sessão de
  suporte só lê (403). Atalho do Família:
  `/api/familia/children/<id>/bibliotecas/acompanhamento/<tentativa>/notas/<passo>`.
- **Tela** (`activity-assessment-report.tsx`): no resumo, "Pontos da 2ª fase" (`obmep`, com os itens
  c esperando a nota) e, no Inventor, "Como investigou" (conferi × vou verificar e o relógio). Em
  "Itens explicados": o texto, o desenho, a fala, "Um jeito de resolver", a rubrica e os quatro
  botões da nota (`aria-pressed` na escolhida), só quando `explained.gradable` e com `grading` (o
  painel passa quando há `viewerId`). A nota guardada entra no relatório na hora
  (`withAssessmentGrade`, sem reler). Testes: `tests/activity-learning-routes.test.ts` e
  `tests/activity-assessment-grade-panel.test.tsx` (fixture em navegador isolado).

## A versão que o Molda LIVRE declara: a do JSON, nunca abaixo do passo (18/12/2026)

O risco: a conta nunca rebaixa a versão de um item e recusa quem declara menos
(`CREATION_CLIENT_OUTDATED`); o `sceneToJson` escreve pelo CONTEÚDO (2/3/4/5). O espelho da nuvem
declarava `formatVersionOf(json) ?? 2`, e a criança que apagava a última versão guardada (ou o
trabalho do Inventor/Arquiteto) mandava 2 para um item em 3/4/5 e ficava presa no "atualize a página".
- O piso saiu da aula para o core: `@sistemazero/core/creations/molda-format`
  (`MOLDA_SCENE_FORMAT_VERSION`, `moldaWriteFormatFloor()`, `moldaDeclaredFormatVersion(v, teto)`).
  `lessonMoldaWriteFormatVersion`/`lessonMoldaDeclaredFormatVersion` (`lib/lesson-draft-cloud.ts`)
  continuam exportados e delegam a ele (a aula não mudou de comportamento).
- `lib/molda-cloud-persistence.ts` (`sceneFormatVersion`, no `documents.read` da cena): a do JSON
  com o piso; JSON acima de `MOLDA_MAX_READ_VERSION` declara a dele (nunca abaixo do documento). O
  piso só vale para a cena (geração 2+): a criação v1 segue declarando 1. Vale para os dois fios
  (a reserva V1 e o envio numerado canônico, que só repassam `meta.formatVersion`).
- `server/native-numbered-creation-files.ts` (`documentMatches`, cena): aceita a declarada ACIMA da
  do JSON (antes exigia igual); o JSON acima da declarada segue recusado e o teto continua o
  `monolithic` (1 a 5). A reserva V1 (`routes/creations.ts`) nunca conferiu o JSON do Molda livre;
  o members só compara a declarada com a do item.
- Testes: `core/src/creations/molda-format.test.ts`, `tests/native-numbered-creation-files.test.ts`
  ("Molda livre"), `community-kids/tests/molda-cloud-persistence.test.ts` (o caso real: item em 4,
  versão apagada, JSON 2, declara 4; os interruptores) e o caso "Molda livre" de
  `members/tests/integration/creations.test.ts` (2 recusado, 4 e 5 aceitos, leitor 4 recusado depois).

## A tela da faixa nos blocos do Pinta e do Molda; hosts do Arquiteto (17/12/2026)

- `pinta/pinta-block.tsx` e `molda/molda-block.tsx` passam ao `<PintaLesson>`/`<MoldaLesson>`
  `onFinish` = o MESMO `submit` do botão "Enviar" (impressão do conteúdo e "envio em dia" inclusos,
  sem a janela do recado), que agora devolve `true` só quando enviou (o erro continua no bloco).
  Estável por ref. Só quando o bloco alcança o envio (não `experiment`, parte liberada; no Pinta,
  sem `deliveryUnavailable` e com canal e revisão); sem ele o "Pronto!" da faixa só faz a festa.
  As telas são do `pinta`/`molda` (`FAIXA_NA_AULA`, seção do topo dos CLAUDE.md de lá).
- A voz do Zappy no Ouvir das telas: `renderPlatformListen = renderZappyPlatformListen`
  (`creator/zappy-platform-listen.tsx`, o `ZappyOuvirButton`) só com
  `LessonPlayerContextValue.creatorZappyVoice`, que só os players do Kids ligam (curso, escola e
  oficina ao vivo). Família e Escola não passam. Nunca texto da criança.
- Hosts: `useFaiscaToolHost` liga a tela cheia do `arquiteto` com
  `ARQUITETO_FORMATO.grava` (faixa pelo nome exato). O host do Inventor vale para Inventor E
  Arquiteto: `inventorVoiceInput` (este pacote) e `inventorHostExtras`
  (`community-kids/src/server/inventor-host.ts`: apelido nas duas faixas; a fala com o interruptor
  de cada uma).
- Testes: `tests/molda-block.test.ts` e `tests/pinta-block-faixa.test.ts` (fixtures de DOM num
  processo próprio, o módulo do editor falso: `onFinish` envia pelo caminho do botão e devolve
  `true`/`false`, sem `onFinish` sem envio, voz só com o player do Kids; o wrapper confere o número
  de `pass`), `tests/faisca-tool-host.test.ts` (Arquiteto nas duas posições do interruptor) e, no
  Kids, `community-kids/tests/inventor-host.test.ts`.

## O rascunho do Molda da aula com a versão real (17/12/2026, Arquiteto)

Até 16/12 o rascunho `lesson-molda` declarava sempre 2 e recusava baixar qualquer modelo acima de
2: o modelo do Construtor (3) ou do Inventor (4) feito na aula não voltava.
- `lib/lesson-draft-cloud.ts`: `LESSON_MOLDA_MAX_READ_VERSION` (5, CÓPIA de `MOLDA_MAX_READ_VERSION`,
  literal para a fila dos rascunhos não carregar o Molda; `tests/lesson-molda-draft-version.test.ts`
  reprova a divergência), `lessonMoldaWriteFormatVersion()` (o passo publicado: 5/4/3/2 pelos
  interruptores `ARQUITETO_FORMATO`, `INVENTOR_FORMATO`, `CONSTRUTOR_FORMATO`) e
  `lessonMoldaDeclaredFormatVersion(wire)` = a versão do JSON, nunca abaixo do passo.
- ⚠️ Por que o piso do passo: a conta nunca rebaixa a versão de um item e recusa quem declara menos
  (`CREATION_CLIENT_OUTDATED`), e o `sceneToJson` escreve pelo CONTEÚDO (sem versões volta a 2).
  Declarar só a do JSON prenderia a criança que apagou a última versão (a regra de
  `core/creations/pinta-format.ts`).
- Leem até 5 e recusam o 6: `baixarModelo` (`components/molda/lesson-molda-draft.ts`, a declarada e
  a do JSON), o `maxFormatVersion` da nuvem do Kids (`lesson-draft-transport.ts`) e a leitura do
  tablet/casa (`school-lesson-draft-transport.ts`). A subida declara a do produtor.
- Os conferidores do BFF aceitam de 2 até `MOLDA_MAX_READ_VERSION`, com o documento nunca acima
  da declarada: `verifyMolda` (`server/school-lesson-creation-files.ts`, tablet, casa e canônico) e
  o rascunho do adulto em `routes/creations.ts`. O envio numerado (`server/native-numbered-creation-files.ts`)
  aceita o Molda 5. O members já guardava qualquer versão (o caso novo de
  `members/tests/integration/lesson-drafts.test.ts` prova 3, 4 e 5 e a recusa de declarar menos).
- Testes: `tests/lesson-molda-draft-version.test.ts`, `molda-lesson`, `school-lesson-draft-transport`,
  `school-lesson-creations-bff`, `native-numbered-creation-files` e o fixture
  `current-owned-lesson-creations`.

## A casca do Visionário no player de prova (18/12/2026)

- `SimuladoDoExplorador({faixa: 'visionario', …})` e `AberturaDoSimulado({faixa: 'visionario'})`
  abrem a casca do Arquiteto no modo Visionário (`PlayerDoArquiteto({faixa: 'visionario'})`,
  `AberturaDoArquiteto({faixa})`), fiel ao canvas do Visionário (`gen-vis/sim.py` e
  `discursiva.py`). As peças novas ligam só nesse modo; o Arquiteto não muda. Arquivos:
  `modelo-visionario.tsx` (puro: os 12 cartões da consulta, motivos e dicas da segunda volta,
  escopos e "plano de hoje cumprido", os três níveis do adulto, textos do resultado e da
  correção, critérios do item c), `consulta-visionario.tsx` (a folha: `lado` no lugar do plano no
  computador, `sobre` por cima do enunciado na questão em itens, `tela` no celular com a questão
  no topo; cabeçalho fixo; sem voz) e `pecas-visionario.tsx` (estimativa, "Por que vai pular?",
  faixa da segunda volta, "Hoje eu faço", "O que o adulto vê", Investigue). As telas do Arquiteto
  ganharam slots opcionais (`antes`/`lembrete` na questão, `onPararPorHoje` na pausa, `combinado`
  no resultado, `extra`/`investigue` nas correções, `rotulos`/`criterios`/`vazias` no item c);
  `PlanoDoInventor({comPulada})` pinta a pulada de laranja e `BarraDoInventor({extra})` leva o
  botão da consulta.
- `lerSimulado` aceita a faixa `visionario` (itens e cinco alternativas): a de escolha ganha
  `estimativa` (`config.estimate.bands`) e o item c, `partes` (`config.partPrompts`). ⚠️ Com
  `partes`, a `answer` é `justificationPartsAnswer(partes, rótulos da questão)`
  (`textoDaExplicacao(e, questao.partes)`), senão o servidor recusa; `limiteDaParte(limite,
  rótulos)` faz a junção caber. `corrigir` traz `faixaCerta` e `investigue`; `aulaDaHabilidade`
  lê `visionario-aula-NN`; o treino usa `jogoDaAulaDoVisionario`.
- `useSimulado({comVisionario})`: `estimate` (trocar de faixa pode, tirar não: o servidor guarda a
  mais nova), `consulted` (a folha aberta com a questão na tela, uma vez) e `skipReason`
  (`pularPor`) no apoio, na chave do pedido e no `bandeiraEmDia`; reabrir lê do `support`.
  `pararPorHoje()` grava no aparelho a questão seguinte e sai: a volta abre no trecho seguinte.
- Plano (`planoDoSimulado`): também `todaySections` ("Hoje eu faço", só nas objetivas: trechos e
  sem itens; conta os trechos desde o começo da sessão) e `shareLevel` (nulo = "Acertos e
  tempo"; o Visionário nunca manda `shareProcess`). Falha de rede: o nível volta e mostra "Não deu
  para guardar agora. Tente de novo."; a frase da privacidade segue o nível.
- Testes: `tests/visionario-simulado.test.ts` (modelo, contas, provas v2 que existirem, wrapper) +
  `tests/fixtures/visionario-simulado-dom.fixture.tsx` (só toques: hoje eu faço, consulta,
  estimativa, pular com motivo e "Só pular", parar por hoje e voltar, a dica da segunda volta, o
  nível com a rede caída, o Investigue, o plano abrindo a correção, a 2ª fase com o item c em
  parte, o celular) sobre `simuladoDoVisionarioDeTeste({titulo?, objetiva?})`. O servidor falso
  recusa a junção das partes com outros rótulos, como o de verdade.

## A casca do Arquiteto no player de prova (18/12/2026)

- `SimuladoDoExplorador({faixa: 'arquiteto', gravarFala?, midia?, plano?})` e
  `AberturaDoSimulado({faixa: 'arquiteto'})` abrem `simulado-do-arquiteto.tsx` (`PlayerDoArquiteto`,
  `AberturaDoArquiteto`), fiel ao canvas do Arquiteto (`gen-arq/sim.py` e `discursiva.py`):
  `telas-arquiteto.tsx` (abertura "Meu plano", questão com o traço de riscar e os chips "Conferi
  por", pausa, "Primeira volta feita", resultado, correções, item c em partes) e
  `modelo-arquiteto-telas.tsx` (puro: textos, aviso de entrega, pausa, os quatro cartões, critérios
  e nota sugerida 0/2/6/10). Barra, plano ao lado, plano em tela cheia (`onSegundaVolta`), questão
  de número e questão em itens são os do Inventor/Construtor (props opcionais `faixa` na barra e
  `legendaConferi` no plano). `lerSimulado` aceita a explicada e as cinco alternativas também no
  `arquiteto`; `aulaDaHabilidade` lê `arquiteto-aula-NN`.
- **Plano** (`plano-do-simulado.tsx`, `planoDoSimulado({base, attemptId})`: `GET|PUT
  <base>/tentativas/<id>/plano`): lido uma vez; mudar estratégia, meta ou "Mostrar o processo ao
  adulto" grava só o campo mudado. Falha: estratégia/meta ficam só na tela; `shareProcess` volta e
  mostra "Não deu para guardar agora. Tente de novo.". Sem a prop, o plano fica só na tela e a
  chave do resultado some. A tentativa nova SEMPRE abre na abertura (o player passa
  `pularAbertura: false`; a ficha só mostra os cartões, sem as escolhas).
- `useSimulado` ganhou (só o Arquiteto liga): `comMetodo` (o "conferi" é o método:
  `checkMethod` + `checked: true`; "Vou verificar" e mudar a resposta tiram o método), `comRiscar`
  (`struck` com a lista inteira, só nas de escolha; a riscada nunca some) e `duasVoltas` (getter da
  estratégia: no fim da 1ª volta com pendentes = sem resposta ou para verificar, a tela `volta`; a
  2ª volta passa só pelas pendentes, na ordem). A volta e o tempo de cada trecho no fim da 1ª
  volta (`tempoDosTrechos`, ms) ficam no `localStorage`; sem eles, o resultado soma o
  `activeSeconds` de cada questão do trecho e não mostra a linha da segunda volta.
  ⚠️ O servidor guarda o método mais novo e não o apaga: o player só lê o método com
  `checked === true` (`metodosGuardados`) e não reenvia por causa dele.
- Item c: as três partes (`Explicacao.partes`; o `texto` e a `answer` são a junção,
  `justificationPartsAnswer`) com `limiteDaParte` para a junção caber no `maxLength`; "Revisar com
  os critérios" (os critérios marcados ficam só no aparelho) e a nota (`selfGrade`, 10/6/2/0). O
  branco não leva parte nem nota.
- Correção: `corrigir` traz `porqueDe`/`tipoDe` (o `feedbackByChoiceId`/`errorKindByChoiceId` do
  review), `tipoDaSua` (na de número, o `misread` pelo valor ou pelo porquê), `outroCaminho`
  (sem ele, o "Em símbolos" da explicação), `eSe` e `comparacao`. Aviso de entrega: com questão de
  ESCOLHA faltando, a regra da OBMEP ou a do Canguru (pelo título, `/canguru/i`: a família das
  questões não chega ao player).
- Testes: `tests/arquiteto-simulado.test.ts` (modelo, contas, provas v2 que existirem, wrapper) +
  `tests/fixtures/arquiteto-simulado-dom.fixture.tsx` (só toques: plano, riscar, método e verificar,
  pausa e meta, item c em partes com nota, duas voltas pela tela e pelo plano, entrega na OBMEP e
  no Canguru, os quatro cartões e a chave com a rede caída, correção, reabrir, celular) sobre
  `simuladoDoArquitetoDeTeste({titulo?})` (a prova pequena do Inventor na faixa Arquiteto, com
  tipos de engano, outro caminho, E se e comparação).

## A casca do Inventor no player de prova (18/12/2026)

- `SimuladoDoExplorador({faixa: 'inventor', gravarFala?, midia?})` e `AberturaDoSimulado({faixa:
  'inventor'})` abrem `simulado-do-inventor.tsx` (`PlayerDoInventor`, `AberturaDoInventor`), fiel ao
  canvas do Inventor (`gen-in/sim.py` e `discursiva.py`): `pecas-inventor.tsx` (barra com "Mostrar
  o tempo", plano com o ritmo, visto verde e bolinha amarela, "Conferi"/"Vou verificar"),
  `telas-inventor.tsx` (abertura e pausa só com o Zappy, plano em tela cheia, resultado, as duas
  correções), `explicacao-inventor.tsx` (o item c) e `modelo-inventor-telas.tsx` (puro: questões
  como a criança conta, ritmo, "Em símbolos", rubrica, textos). Escolha e número usam a tela da
  questão do Construtor (com o rabisco e o teclado).
- `lerSimulado` só aceita `justification` com `ageBand: 'inventor'`, e só como item c de três
  passos seguidos (a e b `numeric`, enunciado `"<contexto>\n\n<letra>) <pergunta>"`, o mesmo
  contexto): a questão ganha `item` (`letra`, `contexto`, `pergunta`, `primeiro`) e `limite`. Fora
  desse molde, a prova não abre. Na tela, a questão em itens conta como UMA (`unidadesDaProva`):
  plano, barra, "Questão N de M" e pausa contam questões; `resp`, o `save` e a entrega seguem por
  passo. O Explorador e o Construtor recusam prova com explicada.
- `useSimulado({comConferi, comRelogio})` (só o Inventor; o Construtor e o Explorador seguem
  iguais): "Conferi" (`support.checked`) e "Vou verificar" (a bandeirinha, `support.flagged`) são
  exclusivos e só com resposta; mudar uma resposta conferida tira o "conferi"; apagar a resposta
  tira as duas marcas. O relógio fica escondido; "Mostrar o tempo" mostra a soma do tempo com cada
  questão na tela (o mesmo `activeSeconds`; a pausa não conta) e, no plano, o ritmo de cada trecho
  (`ritmoDosTrechos`: minutos da prova × trecho ÷ trechos; 150 em 4 = 38, 75, 113, 150). Questão
  vista com o relógio à vista leva `support.clockShown: true`; a escolha fica no `localStorage`
  (`tempo`, junto das puladas). As marcas entram na chave da repetição do envio.
- Item c (`explicar(index, mudar)`, `naFila`): Escrever (até `config.maxLength`), Desenhar (quadro
  640 × 400, traços SVG; ao sair do desenho, do item ou da tela, o player faz o PNG e envia pela
  `midia`, depois salva a referência) e Falar (só com `gravarFala`; `useVoiceRecorder({onAudio})`
  guarda o áudio em vez de transcrever). Os envios vão na fila do `save` (a entrega espera). Sem
  `midia` só Escrever. Vazio na entrega: `{kind:'justification', answer:'', blank:true}`.
  `midia-da-explicacao.tsx` (`midiaDaExplicacao({base, attemptId, viewerId})`) fala com a rota
  `…/explicacao/<passo>/desenho|fala` com o `x-sz-viewer`; o reaberto mostra o PNG pelo link curto.
- Correção: "Como pensar" e "Em símbolos" (`separarSimbolos`, o `\n\nEm símbolos: ` do gerador);
  "Treinar: jogo NN · título" pelo `jogoDaAulaDoInventor` — `treinos()` do Inventor é `jogo →
  endereço`, não `aula →`. A questão em itens: "Um jeito de resolver" (a, b e o `sampleResponse`
  do c, com a explicação da criança) e "Como o adulto confere" (a `rubric` em 10/6/2/0). O Ouvir
  nunca lê o que a criança escreveu.
- Testes: `tests/inventor-simulado.test.ts` (modelo, contas, provas v2, wrapper) +
  `tests/fixtures/inventor-simulado-dom.fixture.tsx` (só toques: conferi e vou verificar, relógio,
  plano, itens com texto e desenho pela mídia falsa, entrega com o item c, correção, reabrir,
  celular) sobre `simuladoDoInventorDeTeste()` (9 passos: escolha, número, a questão em itens).

## O player de prova (o simulado): Explorador e Construtor (17/12/2026)

- `components/activity-library/explorador-simulado/`: `simulado-do-explorador.tsx`
  (`SimuladoDoExplorador({faixa?})`, que escolhe a casca, a casca do Explorador e
  `AberturaDoSimulado({faixa?})`, a ficha), `estado.tsx` (`useSimulado`: o estado, a fila do
  servidor, a medição, a entrega e a correção, comuns às duas cascas; cada casca passa as falas do
  Zappy e se guarda a bandeirinha), `telas.tsx`/`pecas.tsx` (a casca do Explorador: as seis telas
  do canvas, barra, bolinhas, botão com degrau, alternativa, Zappy com balão; `OuvirQueConta`, o
  invólucro que conta as leituras pedidas, serve às duas), `simulado-do-construtor.tsx`
  (`PlayerDoConstrutor`, `AberturaDoConstrutor`), `telas-construtor.tsx`/`pecas-construtor.tsx`
  (a casca do Construtor), `modelo.tsx` (puro: `lerSimulado`, `trechosDaProva`, `corrigir`,
  `valeTreinar`, `medidorDoSimulado`, `estadoDaResposta`, `mesmoEstado`, `marcadasGuardadas`) e
  `modelo-construtor.tsx` (puro: os 25 títulos do Básico do Construtor, o "Vale treinar", o aviso
  de entrega, o teclado). `modelo*` são `.tsx` por causa do export `./components/*`. Os desenhos
  (`figuras/`) são de outro lote.
- A faixa: `explorador` (padrão; só questão de escolha: com uma de número, "Este simulado não
  abriu") e `construtor`. `lerSimulado` aceita passos `choice` e `numeric` (inteiro): a questão
  tem `tipo` (`escolha`/`numero`) e, na de número, `unidade` (`config.unit.symbol`); quem decide
  se a faixa aceita é o detector do app. A casca e os testes do Explorador não mudaram.
- Trechos vêm do número de questões pela régua do core (`assessmentSections`, a mesma do relatório
  e do Admin; `trechosDaProva` só passa para índices 0-based): três iguais quando divide por 3
  (15 → 5, 24 → 8); senão três quase iguais; até 5, um só. Retrato pelo `useRetrato` (Explorador:
  palco < 1152 px; Construtor: < 980 px).
- Servidor: cada toque salva (`save`, fila em série, 409 relê e tenta uma vez); Entregar envia
  `submit` de cada questão (a resposta ou o branco: escolha `blank`, número
  `{kind:'numeric', answer:'', blank:true}`; pula o que já foi entregue igual, então "Tentar de
  novo" não reenvia) e depois `complete`; sem `assessmentReview` na resposta, relê. Acerto =
  escolha === `answerId` do review; na de número (`answerId` nulo), o `result` da resposta; a
  certa escrita é o `answerText` ("55 cm"). O porquê é o `feedback` da resposta encerrada. Sair
  espera a fila e pausa.
- "Pular" é só do aparelho: puladas e a última questão ficam em `localStorage`
  (`sz-simulado-<faixa>:<tentativa>`), para voltar na mesma questão; sem isso (outro aparelho),
  pulada = sem resposta e abre na primeira sem resposta. `pularAbertura` (a ficha já mostrou a
  abertura) nunca mostra a abertura de novo.
- Medição (17/12/2026): `medidorDoSimulado` conta o tempo de cada questão só com a TELA DA QUESTÃO
  aberta e `visibilityState === 'visible'` (pausa, as questões, resultado e correção não contam;
  cada trecho seguido vale até 10 min) e as leituras (toque no Ouvir da questão que COMEÇA a leitura,
  pelo `onClickCapture` do `OuvirQueConta`; o "Parar" não conta). Os acumulados vão
  em `support.readAloud`/`activeSeconds` de todo `save`/`submit` (inclusive o `blank`), ficam no
  `localStorage` com as puladas (`ms`, `leituras`) e partem do maior entre o aparelho e o `support`
  que o servidor devolveu. A repetição por queda de rede reusa o `operationId` E o `support`
  congelado no primeiro envio (a chave é o comando sem o apoio, mais a bandeirinha). Relógio
  injetável: prop `relogio`.
- Ouvir da barra (`ZappyOuvirButton`, voz da plataforma com recurso ao aparelho): a questão lê
  `[enunciado, "A, 542. B, 524. …"]` (a de número: `[enunciado, "Escreva o número com o teclado
  da tela."]`), o mesmo texto de `vozes/simulados-*.elevenlabs.txt` sem as marcações; as outras
  telas leem o que está nelas. Nada de texto escrito pela criança.
- "Treinar: jogo NN": o host passa `treinos()` (lido uma vez no resultado; `aula → endereço`) e
  `abrirTreino`; sem a aula no mapa, o botão some. A aula sai do `skillKey`
  (`explorador-aula-NN` ou `construtor-aula-NN`).
- **A casca do Construtor** (canvas do simulado do Construtor, 17/12/2026; chão `#e9eef6`): barra
  branca (sair, "Simulado do Construtor" e a prova, progresso segmentado por trecho, "Questão N de
  M", Ouvir); no computador, o plano da prova à esquerda (290 px: os trechos com um chip por
  questão, respondida/sem resposta/atual/bolinha amarela das marcadas, a legenda e o Zappy com a
  fala; tocar abre a questão, e depois de entregar, a correção dela); no celular, o contador
  "4/15 ≡" abre o plano em tela cheia, os segmentos ficam embaixo da barra e os botões
  ("Revisar", "Pular", "Próxima") grudam embaixo. A carta da questão: enunciado Baloo, figura
  (moldura 532 × 312), alternativas grandes à direita; embaixo "Revisar depois", "Pular por agora"
  e "Próxima" ("Guardar e seguir" na de número respondida; "Ir para o plano" na última). Pausa com
  Dedé e Debinha e as marcadas; o plano em tela cheia com a entrega (pergunta antes se falta
  questão OU há marcada: "Faltam N questões e M marcadas para revisar…"); resultado com os
  quadradinhos e o "Vale treinar" (tema · jogo NN); correção com certa/sua, "A resposta: 55" na de
  número, "Sua resposta"/"Como pensar" e "Treinar: jogo NN · <título do jogo>".
- **Bandeirinha** (só Construtor, `comBandeira`): liga e desliga na questão aberta e salva na hora
  (`save` com a resposta de agora, inclusive vazia: escolha `null`, número `''`), em
  `support.flagged` de todo `save`/`submit`; ao reabrir vem do `support` da view
  (`marcadasGuardadas`). Aparece no plano, na barra, na pausa e no aviso de entrega.
- **Rabiscar na figura** (`FiguraDaQuestao`, só Construtor): uma camada SVG por cima da figura
  (pointer events: mouse, caneta ou dedo, `touch-action: none` ligada), "Apagar rabiscos". O
  rabisco mora no estado do componente (a `key` é a questão: some ao trocar), nunca vai ao servidor
  nem à correção.
- **Questão de número** (`TecladoDeNumero`, só Construtor): visor grande (com a unidade ao lado) e o
  teclado da tela (1–9, Limpar, 0, Apagar), até 4 algarismos (o zero sozinho é trocado). Cada toque
  muda a resposta e salva (`{kind:'numeric', answer}`; a fila junta toques seguidos); apagar tudo
  salva vazio.
- Testes: `tests/explorador-simulado.test.ts` (wrapper) + `tests/fixtures/explorador-simulado-dom.fixture.tsx`
  e `tests/construtor-simulado.test.ts` (modelo, títulos do mapa, as provas v2 que existirem,
  wrapper) + `tests/fixtures/construtor-simulado-dom.fixture.tsx` (só toques, DOM isolado: escolha
  e número, bandeirinha, plano, pausa, rabisco sem chamada, entrega com os dois brancos, correção
  da numérica, reabrir, celular) sobre `tests/support/simulado-falso.ts` (a tentativa em memória
  com as regras da prova, escolha e número; `simuladoDoConstrutorDeTeste()` é a prova pequena de 6
  questões feita do manifesto de hoje; a prévia do Kids usa o mesmo).

## A moldura dos editores no Família (17/12/2026, Pensa do Família, lote D)

`lib/host-chrome.ts`: `HostChrome.frame?: HostEditorFrame | null` (o `EditorFrameInfo` do
`@sistemazero/ui/editor-frame`) e `HostEditorFrameData` (o mesmo sem o `onNavigate`, que vem da
página do servidor). `useHostChrome({..., frame})` acrescenta `onNavigate` (`router.push`).
`PintaClient`, `MoldaClient`, `StudioFullClient` e `PensaClient` recebem a prop `frame` (padrão
`null`) e a repassam ao chrome; cada editor só desenha a moldura com `chrome.frame` (CLAUDE.md do
pinta, molda, studio e pensa). Só o Família passa `frame` (`molduraDoEditor` de `lib/criar.ts`); o
Kids, o Estúdio Pro e as aulas não passam e ficam como eram.

## O Pensa do Família no `PensaClient` (17/12/2026, Pensa do Família, lotes B e C)

`components/creator/pensa-client.tsx`: com `audience === 'adult'` e fora do planejador antigo
(`planner`), o cliente monta o `PensaAdultApp` (`@sistemazero/pensa`) no lugar do `PensaBoardApp`,
com o mesmo `adapter`, `aiAllowed`, `initialBoardId` e `onWorkspaceChange`. Só o Família usa a
audiência adulta; o Kids e os blocos da aula seguem no `PensaBoardApp`. Detalhes no CLAUDE.md do pensa.

## Sugestão de missões do quadro do Pensa (17/12/2026, Pensa do Família, lote A)

`routes/pensa-board.ts`: `POST /api/pensa/boards/:id/missions` (`PensaBoardMissionsRequestSchema`).
Confere pelo `help-context` do Members (dono, revisão guardada, faixa, permissão; pelo primeiro
cartão), relê o quadro guardado e recusa outra revisão (409), manda ao modelo só os TEXTOS dos
cartões escolhidos (redigidos, com chaves `c1..cN` no lugar dos ids; imagens, ligações e etiquetas
ficam no quadro), consome `pensa-board` e devolve `PensaBoardMissionsSuggestion` com os ids de
volta. Todo erro leva `creditsUsed`: `false` antes do consumo (inclusive sem créditos, 429
`CREDITS_UNAVAILABLE`), `true` quando o provedor falhou depois dele. Teste:
`tests/pensa-board.test.ts`.

## A faixa da equipe na pele da Mesa (17/12/2026, Mesa da família, lote 7)

`components/impersonation-banner.tsx` (`ImpersonationBanner`) ganhou props opcionais: `skin="mesa"`
(o desenho da prancha `Estados`: tom de atenção no modo de olhar, de erro no de edição, botões de
44 px), `readonlyText` e `writeText` (as frases no lugar das de sempre) e `until` ("até 15:42", só
quando há o dado; sem ele, nada aparece). Sem `skin`, o desenho e as frases de antes: o Kids não
mudou. O Família usa pela `FaixaDaEquipe` (ver o CLAUDE.md de lá). Teste:
`tests/impersonation-banner-mesa.test.tsx`.

## A cobrança da família (16/12/2026, Mesa da família, lote 6)

Cliente: `payments.listFamilySubscriptions()`, `pauseFamilySubscription(id, dias)`,
`cancelFamilySubscription(id, motivo?)` e `listMyPayments({…, kind?, scope?: 'family'})`. Rotas:
`paymentsMyFamilySubscriptions.GET`, `paymentsMyFamilySubscription.DELETE` e
`paymentsMyFamilySubscriptionPause.POST` (UUID e corpo estrito antes da rede), todas com
`requireOwnBillingSession` (suporte em qualquer modo e criança recusados). O cancelamento da
própria assinatura (`paymentsMySubscriptionCancel`) passou à mesma guarda. `paymentsMy.GET` repassa
`kind` (`PAYMENT_KINDS` de `lib/types.ts`) e `scope=family` (só com a sessão própria); valor fora
da lista = 400. O 403 `PARENT_REAUTH_REQUIRED` (com `maxAgeSeconds`) do Payments passa como veio.
Tipos novos opcionais: `PaymentView.kind?`/`payerFirstName?`, `FamilySubscriptionsView`. O Kids
não monta as rotas novas. Teste: `tests/family-billing-routes.test.ts`.
- **Revisão de segurança:** com `scope: 'family'` o cliente chama `/payments/my/family-payments`
  (sem `scope` na query); a interface do BFF (`/api/payments/my?scope=family`) não mudou. Cada item
  traz `isMine`: as compras de quem vê vêm completas (`FamilyOwnPaymentView`), as do outro adulto
  só quando são da família e na visão mínima `FamilyPaymentSummaryView` (`id, status, method,
  amountInCents, createdAt, paidAt, kind, payerFirstName, offerId`; sem descrição, Pix, boleto,
  cartão nem metadata; o detalhe dela é 404). `FamilySubscriptionItemView.card` e
  `payerFirstName` vêm `null` quando quem paga não é mais adulto da família: a tela não pode ler
  `card.last4` sem conferir.

## Criações na área do responsável (16/12/2026)

`routes/guardian-creations.ts` (subpath `./routes/guardian-creations`):
- `createParentCreationsRoutes(session, gateway, storage?, newId?)` → `{ list: {GET}, download:
  {GET}, drops: {GET, POST}, drop: {DELETE} }` (params `{id, tool[, creationId|dropId]}`), para o
  Família. Lista e envios pelo `createParentReportRoute`; a baixa troca a chave por link curto
  (`application/gzip`, 10 min). O POST recebe o ARQUIVO no corpo (`application/octet-stream`, nome
  em `x-sz-file-name`), confere sessão do documento, mesma origem, nome (extensões da ferramenta),
  tamanho (teto do core) e o começo do arquivo (`guardianCreationFileLooksRight`: `{` ou `PK`),
  lê os envios (a permissão e o espaço) ANTES de guardar, guarda na pasta do perfil e registra; o
  Members recusou = o arquivo é apagado. O DELETE apaga o arquivo depois de cancelar.
- `createCreationDropsRoutes({session, gateway, storage?})` → `{ list: {GET ?tool=}, ack: {POST} }`
  para o Kids (`x-sz-viewer` igual ao perfil; o suporte só lê). Links `application/octet-stream`.
- Cliente: `lib/guardian-creation-inbox.ts` (`createGuardianInbox(tool, {viewerId, fetcher?,
  download?, basePath?})` → `{ list(): Promise<{id, name, file: Blob}[]>, ack(id) }`, sobre
  `/api/criacoes/envios`). O arquivo que não baixou fica esperando.
- `lib/pinta-paper-size.ts`: `newDrawingSizeFromGamification(body)` (`{width, height}`) e
  `pintaPaperSizeFromGamification(body)`, do `parentControls` do `/gamification/me`.
- Teste: `tests/guardian-creations-routes.test.ts`.

## Cancelar o recado já entregue (16/12/2026, Mesa da família, lote 6)

`createGuardianHelpRoutes` ganhou `withdraw.POST` (params `{id, threadId}`): sessão gravável do
responsável, ids UUID e corpo pelo `GuardianConversationWithdrawCommandSchema` (senão 400 sem
rede), repassa a `/members/parents/children/:id/conversations/:threadId/withdraw` e confere a
resposta pelo `GuardianConversationSummarySchema` (outra conversa = 503). Os 409 do Members
(`HELP_VERSION_CONFLICT`, `HELP_INVALID_STATE`) passam com o código. No Família:
`/api/familia/children/[id]/recados/[threadId]/cancelar`. Só o Família monta; o Kids não muda.
Teste: `tests/guardian-help-withdraw-routes.test.ts`.

## Filas do atendimento (16/12/2026, Mesa da família, lote 6)

`routes/helpdesk.ts` repassa `queue` (opcional, `CUSTOMER_TICKET_QUEUES` do contrato) na lista
(`?queue=`) e na criação; o Helpdesk converte em `purpose` + `category`. O
`CustomerHelpdeskPortal` ganhou `initialQueue?`: abre direto o formulário com Canal e Categoria
marcados pelo `customerTicketQueueTarget` (vence o `initialPurpose`); o envio segue mandando
`purpose`/`category` como sempre. Sem a prop (o Kids), nada muda. `lib/customer-helpdesk.ts`
reexporta rótulos, frases e o mapa das filas. Teste: `tests/customer-helpdesk-queue.test.tsx`.
Também opcionais (a Ajuda do Família): `initialTicketId` abre direto a conversa daquele chamado e
`onClose` substitui a lista do portal no "Voltar aos chamados" (quem hospeda troca a tela). Teste:
`tests/customer-helpdesk-portal-ajuda.test.tsx`.
`VoiceInputButton` ganhou `label?` (o texto do botão parado; padrão "Falar", o Kids não muda): os
Recados do Família passam "Falar em vez de escrever".

## As janelas "Trazer" por faixa (16/12/2026)

`studio-full-editor.tsx` e `studio-block.tsx` ligam `arquiteto: creatorBandArquitetoMais(band)`
(core) junto do `construtor`/`inventor` de antes: do Arquiteto ao Realizador o Estúdio troca as três
janelas de trazer pela "Trazer materiais" (CLAUDE.md do studio). `use-studio-creation-libraries.ts`
repassa os números do cartão que o Pinta dá (`frames`, `width`, `height`, `tiles`, `cols`, `rows`)
e o `bytes` do Molda, só quando vêm.

## "Desenhar um novo" na gaveta da Cena Viva (16/12/2026)

`use-studio-creation-libraries.ts`: os adaptadores do Pinta e do Molda ganharam `openEditor`, que
abre `/pinta` ou `/molda` do próprio app numa aba nova (`window.open(…, '_blank', 'noopener')`).
É o + da gaveta "Trazer do Pinta / do Molda" da Cena Viva (CLAUDE.md do studio); a gaveta relê a
galeria quando a aba do Estúdio volta ao foco. Os dois apps têm as rotas.

## Os estados no jeito da faixa (16/12/2026)

`components/estados/estados-da-faixa.tsx`: `EsperaDaFaixa` e `NaoAbriuDaFaixa` desenham o `padrao`
de sempre, a não ser que quem hospeda dê peças pelo `EstadosDaFaixaProvider` (só o Kids, para a
Faísca; CLAUDE.md de lá). `EmbeddedAppLoadingBody`/`EmbeddedAppLoading` ganharam `ferramenta` (a
rota e o client passam a mesma), e as falhas dos editores e a espera e a falha dos blocos Pinta,
Molda, Pensa e Estúdio da aula passam por elas. O arquivo da espera continua sem `'use client'`. O
Estúdio da aula só usa a peça quando não há cópia a recuperar. Sem o provedor (Família, Escola,
testes), nada muda.

Esperas de todas as faixas (24/12/2026): nenhum `<p>Carregando…</p>` solto. `EsperaDaFaixa` recebe o
momento em `ferramenta` (`MomentoDaEspera`, com a frase em `FRASE_DA_ESPERA`), o `lugar` (`tela`,
`parte`, `linha`) e, se precisar, outra `frase`. No Kids vira a cena da faixa; sem provedor e sem
`padrao`, a frase com os pontinhos (`EsperaSimples`). Lista chegando usa `EsqueletoDeCriacoes` ou
`EsqueletoDeLinhas` (`esqueletos-de-lista.tsx`). O `LessonResume` desenha `RetomarAula` (cartão sóbrio
com a linha das partes no Família e na Escola; cena no Kids) e recebe `voltar` (o endereço do curso)
e `capa`. Toda espera tem `aria-busy="true"`: é por ele que o robô de gravação sabe esperar.

Aula do Explorador (24/12/2026): o app pode desenhar o "Preciso de ajuda" pelo `renderHelpForm` do
player (`LessonHelpFormView`; o envio continua no `LessonSections`, que recebe o texto em `send`).
O botão de ajuda mora sempre no pé, ao lado do de seguir, nas sete faixas (25/12/2026): nada abre a
ajuda pelo alto da aula.

No Kids (`usePecasDoKids()`), o quiz, o certificado, a avaliação do curso e o balão do Zappy usam as peças
do design system nas sete faixas: `lesson-ui/quiz-do-kids.tsx`, `certificado-do-kids.tsx`,
`lesson-ui/avaliar-curso.tsx` e o ramo do Kids em `dialogue-block.tsx`. A lógica continua no `quiz.tsx`, no
`certificate-block.tsx` e no `course-rating-flow.tsx`, e fora do Kids o desenho é o da casa. Até o
Construtor a meta do quiz aparece em respostas certas (`lib/meta-do-quiz.ts`), também no pé da aula.

### Criar dentro da aula (25/12/2026)

O Estúdio, o Pinta e o Molda da aula têm a mesma moldura, em `components/atividade/`: `AcoesDaAtividade`
(os botões do alto), `JanelaDeEnvio` e `JanelaDeEnviado`, `EstadoDoEnvio` (o que aconteceu com o envio),
`OutraVersao` (duas cartas com a hora) e `Pergunta` (Recomeçar, Trazer). Cada uma tem a versão do Kids,
nas peças do design system (`usePecasDoKids()`), e a das outras comunidades. O bloco só diz o que
acontece; botão ou janela nova entra nessa pasta, nunca dentro de um dos três blocos.
A entrega pela galeria mora lá também: `EntregaPelaGaleria` (o convite) e `JanelaDaGaleria` (escolher e
enviar), usadas pela galeria de sempre (`LessonGalleryDelivery`) e pelos trabalhos da aula da escola
(`LessonGalleryWorks`).

- No Explorador, com o Estúdio na tela toda, os botões da aula entram na barra do próprio Estúdio
  (`StudioHostChrome.actions`) e o selo "Guardado" vai junto. Fora da tela toda, ficam na linha do
  "Crie", com o selo.
- "Objetivos do projeto" usa `ObjetivosDoProjeto` no Kids. Na tela toda é uma barra no pé e a lista
  sobe por cima do trabalho. Na Faísca e no Explorador cada objetivo leva figuras
  (`studio/figuras-do-objetivo.tsx`, com os símbolos que o servidor tira da regra em
  `core/src/learning/objective-symbols.ts`: o personagem e os blocos, sem dizer seta nem quantidade);
  do Construtor em diante é uma barra com uma parte por objetivo. As classes `sz-lesson-objectives-action` e `sz-lesson-objectives-feedback`
  (com `data-tone`) não têm estilo no Kids: são os ganchos do palco de gravação (`palco-gravacao`).

Parte 2 (16/12/2026): `SeloDeSalvarDaFaixa` (peça opcional `Selo` do provedor) embrulha a pílula do
`lesson-draft-status.tsx` nos blocos do Pinta, Molda, Estúdio e Pensa. `estadoDoSelo` traduz o
estado do rascunho (`guardando`, `guardado`, `aqui`, `nao-guardou`, `atualizar`), os blocos passam
`tool` e `onRetry`, e `useLessonDraftRetry` guarda de novo. `loadPensaIdeaStory` (`lib/pensa-idea.ts`)
agora LANÇA `PENSA_IDEA_UNAVAILABLE` no 5xx e no 429 (o resto que não é 200 segue `null`): o
`StudioFullClient` guarda `'failed'` e passa `pensaIdea` com `story: null` e `retry` ("Sua ideia não
veio agora" no Estúdio).

## Apagar a própria resposta, "Mais recentes" e o Pensa só leitura (16/12/2026, Mesa da família, lote 5)

- `hub.deleteComment(id)` (DELETE `/hub/comments/:id`) e `shell.routes.hubComment.DELETE` (sessão
  gravável, id UUID senão 400, resposta redigida como as outras): 200 com o comentário apagado.
  `HubCommentView.deleted?: true` (a marca "Resposta apagada", `body` vazio). No Família:
  `/api/hub/comments/[id]` (PATCH e DELETE).
- `hub.listComments(threadId, {after, limit, order?, before?, apagadas?})` e o
  `hubThreadComments.GET` repassam `order=desc`, `before` e `apagadas=1` (valor torto é ignorado,
  sem ir ao Hub com ele). Opcionais: o Kids segue igual.
- `server/pensa-readonly.ts` (espalhado em `members`): `listPensaProjectsReadonly()` (GET
  `/members[/adult]/pensa/projects?status=active`) e `listPensaBoardsReadonly()` (GET
  `.../pensa/boards`), pelo `gatewayFetchReadonly`, conferidos pelos schemas do core; status
  diferente de 200 ou corpo fora do contrato = `null`. Para Server Components.
- Teste: `tests/familia-lote5-respostas.test.ts`.

## Conversas da Comunidade: Sem resposta, não lidos e total do tema (16/12/2026, Mesa da família, lote 5)

- `hubChannelThreads` repassa `semResposta=1` (outro valor não liga o filtro) e `hub.listThreads`
  aceita `semResposta?: boolean`, devolvendo `HubThreadPage` (`HubPage` + `challengeTotal?`).
  `HubChannelView.unreadCount?` (opcional: hub antigo não manda). Compartilhado com o Kids, que não
  passa o parâmetro. Teste: fim de `tests/hub-thread-sort.test.ts`.

## Transcrição da aula, "Ouvir" e dúvida do curso (16/12/2026, Mesa da família, lote 4)

- Cliente: `members.getLessonTranscripts(slug, lessonId, {parents?})` e
  `members.askCourseHelp(slug, body)`. Rotas (`routes/course-help-transcripts.ts`, espalhadas no
  `createShellRoutes`): `lessonTranscripts.GET` (`?parents=1` = curso para pais; a resposta passa
  pelo `LessonTranscriptsSchema` e tem de ser da aula pedida, senão 502) e `courseHelp.POST`
  (sessão gravável, corpo pelo `CourseHelpRequestSchema`, recibo conferido). No Família:
  `/api/members/courses/[slug]/lessons/[lessonId]/transcripts` e `/api/members/courses/[slug]/course-help`.
- "Ouvir" na aula adulta: o `ZappyOuvirButton` de sempre (`textos` com os parágrafos da parte,
  passados pelo `textoFalado` do core), que na área adulta usa só a voz do navegador
  (`useSceneVoice`, pt-BR; o botão some sem voz em português). A voz da plataforma
  (`VozDoZappyNaPlataforma`) é só do Kids; nenhum serviço novo.
- Teste: `tests/course-help-transcripts-routes.test.ts`.

## Onde parei e ideia para casa (16/12/2026, Mesa da família, lote 4)

Cliente do members: `listCourseNextStepsReadonly`/`listCourseNextSteps` (`GET
/members/courses/next-steps`, `CourseNextStepsResponse` do core) e `markCourseIdeaDone(slug,
{done})` (`PATCH .../next-step/idea`). Rotas: `courseNextSteps` (GET) e `courseIdeaDone` (PATCH,
sessão gravável, corpo pelo `MarkCourseIdeaDoneBodySchema`). Guardar a ideia é o `courseNextStep`
de sempre com `kind: 'ideia'`. No Família: `/api/members/courses/next-steps` e
`/api/members/courses/[slug]/next-step/idea`. Teste: `tests/course-next-steps-routes.test.ts`.

## Convite de várias crianças e quem sugeriu (16/12/2026, Mesa da família, lote 3)

`routes/guardian-management.ts`: a emissão repassa `profileIds` (o schema do core valida) e devolve
`invitations`; a prévia devolve `profiles`; o aceite agora confere a resposta pelo
`GuardianInvitationAcceptedSchema` do core (com `profiles` opcional; antes era um schema local
estrito que recusaria o campo); a gestão repassa `guardians[].acceptedAt`. `routes/activity-player.ts`
repassa `suggestedByName` das sugestões (pelo schema do core). Testes: casos "lote 3" de
`tests/guardian-management-route.test.ts` e `tests/guardian-library-routes.test.ts`.

## Todas as autorizações da criança (16/12/2026, Mesa da família, lote 3)

`routes/parent-consents.ts`: `createParentConsentOverviewRoute` (GET, sem query) lê
`/auth/profiles/:id/consents/overview` com a sessão do documento (`x-sz-session`) e as frases das
autorizações (`upstreamError`: 404 "Estas autorizações não estão disponíveis para sua conta", 503
"Não conseguimos confirmar as autorizações agora"); a resposta passa pelo
`ParentConsentOverviewSchema` e tem de ser da criança pedida. No Família:
`familyConsentOverview` (`src/server/guardian-management.ts`) e
`/api/familia/children/[id]/consents/overview`. Teste: `tests/parent-consents-route.test.ts`.

## Ouvir redondo: `ZappyOuvirButton compacto` (15/12/2026)

- `compacto` mostra só o alto-falante num círculo de 48 px (`size-12`); a palavra "Ouvir" (ou
  "Parar", "Carregando…") fica `sr-only`, então o nome acessível não muda e os testes que acham o
  botão por `{ name: 'Ouvir' }` seguem valendo. Usado no Início da Faísca (canvas de 15/12/2026).

## Pinta e Molda com tela própria: Faísca e Explorador (16–17/12/2026)

- `components/creator/faisca-tool-host.ts`: `useFaiscaToolHost(band, editorOpen)` dá a tela cheia
  (`html[data-faisca-tela-cheia]`, regra no `faisca.css` do Kids) com o editor aberto. Vale para
  `faisca` e `explorador` (comparação explícita da faixa; a galeria segue com o menu).
  `quietGuardianInbox` é a caixa dos arquivos do responsável (aba "Criações" do Família), para
  todas as faixas.
- **A ajuda ao lado do trabalho** (`creator/ajuda-ao-lado.tsx`, 25/12/2026, item 1.A de
  `mudancas/t9-editores.md`): `useAjudaAoLado('estudio' | 'pinta' | 'molda' | 'pensa', faixa,
  editorAberto, viewerId)` devolve o `askHelp` do `hostChrome` (nas sete faixas do Kids; fora dele,
  `null`), o `askGuidance` e o `ajuda`, que vai no `<ComAjudaAoLado>` em volta da ferramenta. O botão
  da barra chama `askHelp.onNavigate`; na galeria não há `onNavigate` e o botão segue sendo o link
  para `/como-fazer`. Faísca: janela com três figuras. Do Explorador em diante: coluna embaixo da
  barra, no `<LugarDoPainel />` (`@sistemazero/ui/kids`) que a ferramenta põe no fim da linha do
  trabalho; sem ele, fica presa à direita da tela. Pedir ajuda nunca desmonta o editor.
  Os três passos ficam no próprio arquivo, com o nome que o botão tem naquela faixa: mudou o rótulo
  no editor, muda lá. As outras ajudas são os tutoriais publicados de "Como fazer" com o `toolRef` da
  ferramenta, lidos só ao abrir (`routes/como-fazer.ts`, `/api/ajuda/assuntos` e
  `/api/ajuda/assuntos/[slug]` no Kids); se a lista não vier, os passos continuam. "Chamar um adulto"
  vem do Kids pelo `chamarAdulto` do `PecasDoKids`. Testes: `tests/como-fazer-routes.test.ts` e, no
  community-kids, `tests/ajuda-ao-lado.test.tsx` e a prova `tests/ajuda-ao-lado-browser.mjs`.
- As telas em si moram no `pinta` e no `molda` (seções "Faísca" e "Explorador" dos CLAUDE.md de lá).
- Construtor (17/12/2026): o `useFaiscaToolHost` liga a tela cheia só com
  `CONSTRUTOR_FORMATO.grava` (`@sistemazero/core/creations/named-versions`, o passo B do rollout do
  formato novo); no passo A o Construtor segue no editor comum, com o menu.
  `pinta-client` e `molda-client` passam `planParts` (as partes que a missão do Pensa pediu à
  ferramenta: `assetSlots` dos tipos dela) para o Plano da tela do Construtor.
- Inventor (17/12/2026, plano "Pinta e Molda do Inventor"): o `useFaiscaToolHost` devolve
  `inventor` e liga a tela cheia só com `INVENTOR_FORMATO.grava`. Os dois clients
  passam ao adapter `renderVoiceInput` (`components/creator/inventor-host.tsx`: o `VoiceInputButton`
  de sempre com a caixa vazia, cada fala vai a `onTexto`; só no Kids com a prop `voiceInputEnabled`)
  e `authorNickname`; o Molda também `pintaSketches` (`lib/inventor-pinta-sketches.ts`: a galeria do
  Pinta do perfil pelo `studio-library`, só desenhos com imagem, `png` = o PNG ou `null`). A página
  do Kids decide os dois props em `community-kids/src/server/inventor-host.ts` (só na faixa
  Inventor; a fala pela régua do Pensa e só com o interruptor ligado). ⚠️ Registro, créditos e plano
  são texto da criança: nunca vão ao `renderPlatformListen`. O envio numerado aceita a cena do
  Molda em 4 (`server/native-numbered-creation-files.ts`). Testes: `tests/inventor-host.test.ts`, o
  caso do Inventor em `tests/fixtures/faisca-tool-host.fixture.tsx` e o `molda4` de
  `tests/native-numbered-creation-files.test.ts`.

## Pensa Faísca → Estúdio: "Fazer no Estúdio" (15/12/2026)

- `lib/pensa-idea.ts`: `pensaIdeaStudioPath(boardId)` (`/estudio?projeto=ideia-<hex>&ideia=<quadro>`),
  `pensaIdeaBoardPath`, `pensaIdeaMatchesProject` (o `?ideia=` só vale para o projeto daquele quadro)
  e `loadPensaIdeaStory` (relê `/api/pensa/boards/<id>` pelo `sessionFetch`, confere com o
  `PensaBoardViewSchema` e devolve `readPensaFaiscaStory`; falha = `null`, menos 5xx e 429, que
  lançam desde 16/12/2026). O quadro é a
  verdade: nada da história viaja no endereço.
- `PensaClient` ganhou `studioIdeas` (padrão `false`): só no Kids e fora do suporte só leitura, liga
  `adapter.onOpenStudio`, que carrega `@sistemazero/studio/pensa-cena` sob demanda, cria o projeto
  no namespace do perfil (`creatorStorageNamespace`) e navega com `navigatePensaMission`.
- `StudioFullClient` ganhou `ideaBoardId`: com o projeto da ideia aberto, lê a história e passa
  `pensaIdea` ao `StudioFullEditor` (que repassa ao `StudioEditor`); "Voltar ao meu plano" vai a
  `/pensa?quadro=<id>`. Leitura que falha só esconde a faixa.
- Testes: `tests/pensa-idea.test.ts`; a porta do Kids em `community-kids/tests/fixtures/pensa-page-support.tsx`.
- **Selo "No Estúdio" e "Meus desenhos" (15/12/2026).** Com `studioIdeas`, o adaptador também ganha
  `ideasInStudio` (`pensaIdeaProjectsExisting` do `@sistemazero/studio/pensa-cena`, no namespace do
  perfil). A prop `pintaDrawings` (padrão `false`; só Kids, com `viewerId` e fora do suporte) liga
  `adapter.pintaDrawings` de `lib/pensa-pinta-drawings.ts` (`createPensaPintaDrawings`): a lista
  vem de `listGalleryForStudio` (import dinâmico de `@sistemazero/pinta/studio-library`, nunca a
  raiz), só os desenhos com miniatura (lembradas; um id desconhecido relê a lista); `image` redesenha a
  miniatura num canvas de até 256 px e exporta WebP 0,8 (PNG onde não há WebP). O resultado precisa
  ser PNG, JPEG ou WebP de até 350.000 caracteres, senão "O desenho não coube no quadro.". O canvas não roda
  no happy-dom: o tamanho é conferido no e2e do Pensa. Teste: `tests/pensa-pinta-drawings.test.ts`.

## O desenho como resposta na aula (Explorador, 11/12/2026)

`routes/lesson-drawing.ts` (subpath `./routes/lesson-drawing`): `learningDrawing.GET|PUT`
(`/api/members/lessons/:id/learner-drawing` no Kids) e `createParentLessonDrawingsRoutes`
(`/api/familia/children/:id/lesson-drawings` no Família, pelo `createParentReportRoute`, que passou a
aceitar `parse` assíncrono). O PUT recebe o PNG do quadro (`image/png`, até 512 KB; 415/413/400
antes de qualquer rede), refaz com o sharp (`server/lesson-drawing.ts`: só PNG, até o dobro do
quadro na entrada, fundo branco, no máximo 640 × 400 e 256 KB na saída), guarda no bucket UGC
privado em `creations/<perfil da sessão>/aula-desenhos/<aula>/<id novo>.png` e manda ao Members só
a chave e as medidas. Recusa ou resposta fora do contrato apaga o arquivo novo; aceito, apaga o
anterior (`replacedKey`). As respostas levam um link curto (`r2PresignGetUgc`, 10 min), nunca a
chave. Teste: `tests/lesson-drawing-route.test.ts` (com um PNG de verdade do sharp).

## A voz do Zappy no "Ouvir" da plataforma (11/12/2026)

Desenho completo: `docs/voz-do-zappy.md`, "A voz do Zappy na plataforma".

- `routes/voz-zappy-plataforma.ts` (`shell.routes.vozZappyFalas`, atalho só no Kids em
  `api/voz-zappy/falas`): `{ textos }` (até 8) → `{ audios }` (URL pública ou `null`). Gera no
  ElevenLabs e grava no bucket PÚBLICO com a MESMA key da autoria (`aulas/voz/<hash>.mp3`, funções
  do core `learning/scene/voz-sintese.ts`); HEAD antes de gerar. Cota em memória (40 falas novas
  por perfil por dia, 400 no processo). Só perfil de criança ou equipe; suporte 403; sem a chave 503.
- ⚠️⚠️ **Armadilha principal: esta rota recebe TEXTO do navegador e grava áudio PÚBLICO.** Por isso
  o nome da criança sai antes de qualquer coisa (`semNomeDaCrianca` em `lib/voz-zappy-plataforma.ts`)
  e a régua do tutor passa depois. É a exceção à regra da narração privada ("nunca texto livre do
  browser"): aqui só vale para texto DA PLATAFORMA. Um "Ouvir" novo sobre texto escrito por uma
  pessoa (o que a criança falou, recado, título que a criança deu) passa `textoLivre` no
  `ZappyOuvirButton`, e nunca chega à rota.
- ⚠️ A key do MP3 tem de ser igual à do admin. Não monte o hash à mão: use
  `assinaturaDoCacheDaVozDoZappy` + `keyDaVozDoZappyPeloHash` do core
  (`core/src/learning/scene/voz-sintese.test.ts` fixa a key de um arquivo já gerado).
- Cliente: `components/voz-zappy-plataforma.tsx` (provedor `VozDoZappyNaPlataforma`, ligado só no
  layout da área da criança do Kids; memória `roteiro → URL` da página). O `ZappyOuvirButton` destrava
  o áudio no clique (`prepararAudio` do `useSceneVoice`) antes de esperar a rota (iOS), mostra
  "Carregando…" e cai na voz do navegador com a fala INTEIRA quando falta algum trecho. O balão
  (`dialogue-block.tsx`) não usa isto.
- **No Estúdio (16/12/2026):** `components/creator/studio-zappy-voice.tsx` (`VozDoZappyNoEstudio`,
  montado no `studio-full-client` e no `studio-block`) registra no Estúdio o encaixe
  `setStudioZappyVoice` sobre `trechosDaFala`, `vozesJaResolvidas` e `resolverVozesDaPlataforma`,
  só com o provedor ligado. As falas fixas da Cena Viva vão à rota; as que citam um nome do
  projeto ficam na voz do aparelho (CLAUDE.md do studio). Teste:
  `community-kids/tests/studio-zappy-voice.test.tsx`.
- Testes: `tests/voz-zappy-plataforma-route.test.ts` (rota) e
  `community-kids/tests/zappy-ouvir-plataforma.test.tsx` (botão).

## Sala online do laboratório do Multiplayer (Etapa 6.4, 08/12/2026)

- `routes/multiplayer.ts` (`shell.routes.multiplayer`) exige sessão própria (Etapa 5.5).
  Sem sessão, a rota retorna 401. Suporte e crachá recebem 403. A gestão pelo responsável exige a
  sessão da conta adulta. A borda exige conta ativa e o serviço decide o acesso pela `HostingPolicy`.
  O laboratório do editor continua restrito à equipe e `kids-bff-policy.ts` bloqueia a rota do
  perfil infantil até a MP-45. Criar pede ao Members o bilhete da cópia selada de QUEM PEDE
  (`getCreationDownload('studio', id, STUDIO_SEALED_STORAGE_READER)`), confere com
  `signCreationDownload`, assina os endereços e chama `gatewayFetchDual` (JWT + prova HMAC). As
  regras nunca passam pelo BFF. Entrar devolve lugar, bilhete e `MULTIPLAYER_SOCKET_URL` (sem ela,
  503).
- **Fonte canônica (6.4b, 08/12/2026).** Com `creationSource: canonical_subject` na baixa V1, ou
  com o V1 respondendo 404 (projeto criado depois da virada), o BFF lê a revisão selada de agora
  pelo transporte canônico do sujeito da sessão (`createNativeFreeCreationsClient(...).download`
  com `STUDIO_SEALED_STORAGE_READER`, a mesma leitura do editor) e confere com
  `signNativeCreationDownload` (recibo da leitura, chaves `subject-creations/v1/<tipo>/` do
  sujeito atestado, recibo selado). A origem vai com o `audience` do sujeito (`adult` para a conta
  adulta, `kids` para o perfil), não o do app. Fonte incerta fecha: o canônico que recusa
  (`CREATION_REOPEN_REQUIRED`, `CREATION_SOURCE_MIGRATING`, fora do ar) depois do aviso
  `canonical_subject` dá 503, nunca a cópia V1; depois do 404 do V1, vale o 404. Sessão sem ator
  da entrega (suporte, crachá) não lê o canônico (403). `SAVED_PROJECT_SOURCE_PENDING` não sai
  mais.
- Revisão da 6.4b (10/12/2026): a sessão sem ator da entrega (suporte, inclusive em modo de
  escrita, crachá, sem SID regular) recebe 403 antes de qualquer leitura, nos dois caminhos (antes,
  em `legacy`/`migrating`, o suporte abria a cópia V1). A pausa da virada no canônico
  (`CREATION_SOURCE_MIGRATING`) dá 503 com o código e o `retry-after` da virada nos dois caminhos,
  nunca o 404 do V1. As recusas da pessoa ou da cópia (401, 403, 410, 429 e 409
  `STUDIO_STORAGE_PROTOCOL_REQUIRED`) seguem com o status e o código do Members
  (`CANONICAL_REFUSALS_AS_GIVEN`); só o resto vira 503 `SERVICE_UNAVAILABLE`. `NativeCreationReferenceError` (`server/native-creation-download.ts`) distingue a cópia
  que não confere (409) da leitura que expirou (503).
- `CallOpts.headers` (só a `idempotency-key` hoje) entra na assinatura HMAC, como a borda confere.
- MP-45 (23/12): a sessão de ALUNO alcança só as rotas da sala que a criança usa
  (`KIDS_MULTIPLAYER_ROUTES` em `kids-bff-policy.ts`, método a método); suporte nunca; as do
  responsável (`/api/multiplayer/responsavel/*`) nunca. Rotas novas: `cancelAdmission` (POST, sem
  corpo) e `roster` (GET, os lugares de quem tem lugar). ⚠️ Rota nova da sala no app Kids entra
  também nesta lista: o `como-acabou` (MP-63, a tela de fim) ficou de fora até 30/12/2026, o proxy
  respondia `KIDS_CONTEXT_FORBIDDEN` e a criança ouvia "quem abriu encerrou" quando a sala fechava
  pela equipe, pelo responsável ou pela saída do jogo do Mural (achado pelo ensaio do Mural).
- `lib/multiplayer-online.ts`: o adaptador do Estúdio (`multiplayerOnline`), criado pelo
  `studio-full-client` só com `multiplayerLab`. A `idempotency-key` é a do PEDIDO, que o Estúdio
  repete depois de uma falha; nunca sorteie uma por tentativa.
- Revisão da 6.4: o BFF só abre a cópia V1 com `creationSource` explícito `legacy` ou `migrating`
  (o Members diz a fonte sempre na baixa com `STUDIO_SEALED_STORAGE_READER`); sem a fonte, 503. A
  chave da borda é a do pedido presa à cópia (`creationKey`: revisão e selo). O corpo é lido em
  pedaços até 4 KiB.

## L0: transporte das preferências de apresentação (08/12/2026)

- `routes/profile-preferences.ts` mantém GET/PUT e o endereço existente. Resposta completa:
  `{palette, creatorTools}`, onde `creatorTools` é o envelope v1 do Core, com mapa parcial por
  ferramenta. O PUT é união estrita `{palette}` ou `{tool, preference}`; null remove só o tool.
  Não enviar o documento inteiro, perfil, idade, capacidades ou autorização no corpo.
- Sessão ativa, `x-sz-viewer`, bloqueio de readonly e a proteção de origem do PUT continuam
  obrigatórios. O schema compartilhado recusa campos extras e apoios inválidos antes do gateway.
  A preferência não concede IA, som ou outro recurso; o host aplica a autorização atual.
- O cookie da cor continua refletindo somente o snapshot confirmado pelo Members, inclusive
  quando a escrita foi de ferramenta. Não inferir cor nula da preferência solicitada.
  `tests/profile-preferences-route.test.ts` cobre os dois comandos, o espelho e os mesmos gates.
- No crachá, usar explicitamente `/api/escola/membros/preferences` (GET/PUT), com `viewerId` igual
  ao SID escolar e `sessionFetch`: **ambos** `x-sz-viewer` e `x-sz-session` devem repetir o SID.
  A fábrica `createSchoolProfilePreferencesRoutes` usa apenas `schoolTablet`, sem fallback para
  sessão familiar e sem tocar seu cookie de cor. O atalho é próprio; o catchall escolar não muda.
  O host mantém `readOnly` nos previews/atividades somente-leitura. A sessão válida de crachá pode
  guardar sua própria apresentação, sem ganhar recursos, licenças ou permissões.

## L0: escolha de apresentação no cliente (08/12/2026)

- `components/creator/use-creator-tool-preference.tsx`: uma preferência confirmada por pessoa e
  ferramenta (`studio`, `pinta`, `molda`, `molda-cenarios`, `pensa`). Lê ao montar; só `save()`
  escreve. Nunca grava defaults automaticamente, nem converte falha de leitura em escolha vazia
  persistida. `preference` muda somente com o snapshot válido do GET ou com PUT 200 confirmado.
- Transporte em `lib/creator-tool-preferences-client.ts`: `sessionFetch`, `x-sz-viewer` e
  `cache: no-store`. O caminho padrão é `/api/members/preferences`. O host de uma sessão escolar
  autorizada pode passar explicitamente `/api/escola/membros/preferences`; nesse contexto,
  `viewerId` é o id da sessão do crachá e a meta do documento fornece o mesmo `x-sz-session`.
  Não detectar escola por erro e não alternar endpoints como tentativa de recuperação.
- Perfil, ferramenta, modo somente leitura e endpoint compõem o escopo. A troca cancela pedidos
  e descarta respostas antigas, inclusive A → B → A. O valor da pessoa anterior não aparece no
  primeiro render do novo escopo. Formato futuro recusado ou sessão trocada exige atualizar a
  página; resposta PUT sem confirmação exige nova leitura, mantendo o último valor confirmado.
- `creator-tool-preference-picker.tsx`: rascunho local, controles nativos e confirmação explícita.
  Ampliar opções preserva `presetRef` e apoios. Referência anterior não é regravada; desconhecida
  conserva a escolha guardada e informa o fallback. `readOnly` bloqueia escrita também no hook.
- **Limite deste lote:** o contrato e a persistência cobrem as cinco ferramentas; a curadoria de
  motores é do Estúdio. Pinta, Molda, Cenários e Pensa não ganham seletores sem efeito. `allowTools`,
  `toolAccess` e `ferramentas` são autorizações/curadorias existentes, não preferências de detalhe.
  Recortes de famílias e novos controles de apoio ficam nos lotes L1/L2. Narração, entrada por
  voz e IA continuam subordinadas aos gates atuais; uma preferência nunca os concede.
- Teste isolado: `tests/creator-tool-preferences-client.test.ts`, com a fixture de navegador em
  `tests/fixtures/creator-tool-preferences.fixture.tsx`. Cobre os cinco tools, confirmação, erros,
  reset, respostas tardias, troca de perfil, sessão escolar explícita e ausência de fallback.

## Virada, lote V8: o V1 selado em `canonical` (08/12/2026, nada mudou aqui)

- Com a fonte em `canonical`, toda escrita V1 do Members recusa com 409 `CREATION_REOPEN_REQUIRED` e
  `details.creationSource: 'canonical_subject'` antes de qualquer outra resposta (base vencida, cota,
  partes, a recusa do perfil de origem da escola). O BFF V1 (`routes/creations.ts`,
  `studio-sealed-writes.ts`, `pinta-palette-writes.ts`, `pinta-causal.ts` com `source-canonical`,
  `pinta-lesson-draft.ts` e a fachada do adulto) repassa a indicação, e a porta da V6
  (`creationsCloudFor`, a fila causal, o Estúdio selado) passa ao transporte canônico. ⚠️ Rota V1
  nova no BFF repassa o corpo da recusa (`details`) sem trocar o código.
- O recado `CREATION_PROFILE_SCHOOL_ORIGIN` só aparece fora de `canonical`. A galeria de sempre do
  perfil de origem da escola abre no Members em `canonical`. Desde 09/12 ("Galeria da aula em
  casa"), a leitura da aula dele em casa traz `creationSource: 'canonical_subject'` nesse modo
  (`LessonDetailView.creationSource` em `lib/types.ts`) e o player de casa do Kids troca a galeria
  da aula (D3) pela galeria de sempre (sem `lessonGallery`, com `creationSource: 'canonical'` no
  contexto). O tablet segue no D3. Nenhum componente do member-shell mudou. Detalhes:
  `docs/implantacao/escola/README.md`, "Virada, lote V8" e "Galeria da aula em casa".

## Virada, lote V6: a porta dos clientes (07/12/2026)

- `lib/canonical-creations-cloud.ts`: o fio canônico de `createCreationsCloud` (`CreationsWire`), a
  fábrica `creationsCloudFor(source, opções)`, `creationSourceFromServer` e
  `lessonDraftCloudForSource` (os rascunhos da aula). Use a fábrica em todo cliente novo das
  criações; `createCreationsCloud` direto ignora a fonte.
- A fonte vem do servidor: `lessonDraftSource` na leitura da aula (`canonical_subject`,
  `migrating`), `creationSource` em `/members/access`, na lista e na baixa V1, e
  `details.creationSource` na recusa `CREATION_REOPEN_REQUIRED`. Em `legacy`, nada muda. O perfil de
  origem da escola em casa recebe também `creationSource` na leitura da aula (só em `canonical`,
  09/12), porque o `lessonDraftSource: 'canonical'` dele não diz o modo.
- BFF novo: `/api/criacoes/livres/studio/:id/seal/:op`, a paleta nos endereços do item reservado e
  `/api/criacoes/livres/pinta/causal/*` (a porta canônica de `routes/pinta-causal.ts`).
- As marcas `sz:creations-synced:*` são as mesmas nos dois lados. Detalhes, testes e riscos:
  `docs/implantacao/escola/README.md`, "Virada, lote V6".

## Transportes canônicos de todo sujeito, no escuro (virada, lote V5, 07/12/2026)

- `routes/native-creations.ts` (`createNativeCreationRoutes`, no `createShell`): os rascunhos da aula
  no armazenamento canônico para todo sujeito (`createCanonicalLessonCreationRoutes`, a mesma família
  do C1 e do C3b, com o `subjectId` da sessão) e as ferramentas livres canônicas (listar, baixar,
  apagar e o envio numerado de Pinta e Molda, sobre os `server/native-*`). Atalhos
  `src/app/api/criacoes/**` no Kids, no Família e no Escola.
- A sessão de agora: o perfil do Kids (de qualquer origem) ou a conta adulta, com `x-sz-session` e
  `x-sz-viewer`. Escuras antes da V7: o Members recusa fora de `canonical` (409
  `CREATION_REOPEN_REQUIRED`; a pausa 503 `CREATION_SOURCE_MIGRATING` com `retry-after`, que o BFF
  repassa). O cliente privado do NativeFree agora passa esses códigos e o `LEARNER_PROFILE_REMOVED`.
- `LessonDraftSubject` aceita `{ accountId }` (o espaço `creations/adult/`).
- ⚠️ **`lessonDraftSource` da família e do adulto:** só `migrating` (a pausa), que o player de hoje
  trata como a nuvem de sempre. Em `legacy` e em `canonical` o servidor não manda nada: o player de
  hoje leva `canonical` ao transporte da casa da escola (`schoolOriginLessonDraftCloudFor`,
  `schoolOriginLessonPlayer`), o que quebraria os rascunhos e as entregas de toda criança da
  família. A V6 traz um valor distinto (`canonical_subject`) junto com o cliente.
- Nenhum cliente chama estas rotas ainda: a V6 porta os clientes. Detalhes:
  `docs/implantacao/escola/README.md`, "Virada, lote V5: transportes canônicos (escuro)".
- Teste: `tests/native-creations-routes.test.ts`.

## Virada, lote V4: os bytes da importação do histórico, no escuro (07/12/2026)

- **`server/creation-history-import-files.ts`** (`copyCreationHistoryImportObjects`). Pega os
  objetos planejados da pré-cópia no Members (`/members/internal/creation-source-cut/objects/claim`,
  contrato em `@sistemazero/core/creations/creation-history-import-wire`), copia a chave V1 para a
  canônica, lê o destino, abre o gzip, confere o JSON e manda a medida (`/measure`, com o
  `planHash` da entrada). O Members só aceita bytes idênticos. Nunca apaga nada.
- ⚠️ **Nunca sobrescreve, nem numa corrida.** Grava com `r2CreateObjectUgc` (`If-None-Match: *`:
  o R2 recusa com 412). Destino igual: só mede; diferente (uma chave reaproveitada com a cópia da
  linha antiga): conta em `conflicts` e não mede. O Members pula o sujeito cercado ou apagado no
  claim e na medida.
- **Transporte privado.** A rota fica fora do gateway público (token interno). Nenhuma rota viva
  chama o módulo. Desde o lote V7a, `server/creation-history-copy-run.ts` é a entrada de UMA passada:
  o operador a roda pelo `railway ssh` no community-kids (ou no community), que tem o R2 das
  criações (`scripts/criacoes/copiar-bytes.ts`, na raiz; o empacotamento usa `conditions: ['react-server']`).
  Ela confere o ambiente, o serviço e o R2, aceita só o endereço `*.railway.internal` do Members e
  devolve contagens. Teste: `tests/creation-history-copy-run.test.ts`.
- **Teste:** `tests/creation-history-import-files.test.ts` (R2 e transporte falsos). Detalhes:
  `docs/implantacao/escola/README.md`, "Virada, lote V4: motor de importação (escuro)".

## O quiz todo desenhado e o Ouvir na trilha de jogos do Explorador (23/12/2026)

- **Figuras:** `lib/figuras-cena-viva.ts` desenha o programa em blocos e uma figura por resposta
  (`PERGUNTAS_DESENHADAS`), servidas por `server/lesson-visuals.ts`. São SVG nossos; nada enviado passa por
  ali. `CORES` repete as cores das gavetas do Estúdio, e o teste compara com `CENA_DRAWERS`. Mudou um
  desenho já publicado? Suba o `-v1` do nome.
- **Depois de rodar:** com a cena `cena-viva`, a figura da alternativa certa roda no lugar do palco parado,
  só depois da correção (`resultadoEmMovimento`, `lib/figura-da-alternativa.ts`). Sem figura nossa, ou
  se ela não vier, fica o palco parado. `predictionStage.escuro` apaga a cena e a lâmpada.
- **Ouvir:** objetivos do projeto (Faísca e Explorador) e janela de envio (Explorador). A voz diz o que a
  tela diz: aviso de projeto mexido, desafio extra como opcional e aviso de projeto inicial.
- Provas: `tests/lesson-visuals.test.tsx`, `tests/prediction-quiz-explorador.test.tsx` e, no navegador,
  `community-kids/e2e-scenes/quiz-explorador.spec.ts`.

## A previsão da aula e a Cena Viva no quiz (11/12/2026)

- **Cena `cena-viva`** no `PredictionQuiz`: `quiz-cena-viva-scene.tsx` (`CenaVivaQuizScene`) desenha o
  palco PARADO que o autor montou (`question.predictionStage`, régua no core
  `learning/scene/cena-viva-previsao.ts`) com as artes de `@sistemazero/studio/cena-viva-arte` e as
  medidas do palco 2D (`palcoDaPrevisaoDataUrl`, `descricaoDoPalco` para o `alt`). Não anima: o
  palco é o mesmo antes e depois da correção ("Antes de rodar"). Palco torto cai num texto, sem
  derrubar a aula. O admin usa as mesmas funções na prévia do editor.
- **No Kids** (`usePecasDoKids()`, nas sete faixas, 25/12/2026) a tela é a `lesson-ui/previsao-do-kids.tsx`,
  com as peças do design system: a cena ao lado da pergunta no balão, as alternativas (`AlternativasDoQuiz`,
  a mesma do quiz da aula: lista com a letra ou, com figura, cartões grandes; `lib/figura-da-alternativa.ts`
  tira a primeira imagem da alternativa), "Você achou / Aconteceu" e a resposta no pé da aula
  (`atividade/resposta-no-pe.tsx`, a mesma faixa da verificação do projeto). A correção, o rascunho e o que
  vai ao servidor ficam no `prediction-quiz.tsx`, que também guarda a tela de fora do Kids (Família e prévia
  do admin). A cena de cada pergunta e os textos em volta dela moram em `quiz-cena-da-pergunta.tsx`.
- Teste: `tests/prediction-quiz-explorador.test.tsx`.

## A Cena Viva na faixa: Faísca e Explorador (C7b-a, 07/12/2026)

- **Regra** (`lib/cena-viva-band.ts`, leve, serve a servidor e cliente): `cenaVivaModeForBand(band)`
  dá `faisca` ou `explorador` (faixa efetiva; nas outras e sem faixa, `null`).
  `cenaVivaEditorSetup(mode, project)` diz como o editor abre: o jeito da Faísca
  (`features.faisca`, só Blocos: `blocksOnly`) SÓ num projeto que declara a Cena Viva; as palavras
  do Explorador (`features.blockWords`) sempre na faixa (só os blocos com figura as mostram).
- **Tier** (`studioTierFromTools`): com a Cena Viva em `allowedExtensions` (pelos blocos dela, a
  regra de sempre: a lista de blocos decide a extensão) e a faixa Faísca ou Explorador,
  `initialExtensions: ['cena-viva']` e `cenaViva` (opcional no `StudioTier`). Os modos do tier não
  mudam: o "só Blocos" vale no editor do projeto da Cena Viva (nada liberado é retirado dos outros
  projetos). Construtor em diante: a Cena Viva fica na loja para quem ganhou os blocos, nunca
  inicial.
- **Estúdio livre** (`studio-full-editor.tsx`): `features.faisca`/`blockWords` e
  `allowedModes: ['blocks']` pelo `cenaVivaEditorSetup`. O passeio de primeiros passos segue ligado
  pelo host; o Estúdio o desliga sozinho no jeito da Faísca. `studio-full-client.tsx` passa
  `cenaVivaCreation={tier.cenaViva}` à lista: o "Novo projeto" escolhe o palco (o Estúdio cria).
- **Aula** (`studio-block.tsx`): `LessonPlayerContextValue.cenaViva` (só o Kids passa) e a mesma
  regra sobre o projeto aberto (`seed`). Testes: `tests/cena-viva-band.test.ts` e
  `tests/studio-unlocks.test.ts`.
- A Cena Viva saiu de `STUDIO_UNRELEASED_EXTENSION_IDS` (core): as recusas por extensão em
  construção não valem mais para ela; a trava da voz gravada continua (ver abaixo).
- **Revisão do C7b-a:**
  - `StudioTier.cenaVivaOtherGames` (com `cenaViva`): blocos de outros jogos (do núcleo, de outra
    extensão, Python, ou a equipe); a lista dá "Outro jogo" à Faísca.
  - `authorizeJavaScriptCreation` lança `StudioCreationRefusedError` (core) no 403 e nas opções sem
    o direito; a falha de rede ou do servidor passa como veio. A escolha do palco diz a frase de
    cada uma. Teste: `tests/studio-javascript-creation.test.ts`.
  - O ponto de partida publicado de uma atividade (`routes/activity-player.ts`, `kind !== 'saved'`)
    com fala gravada é recusado com `STUDIO_RECORDED_VOICE` e a frase de quem só vê. A confirmação
    do material no Admin não lê o conteúdo (só mede os bytes, e o material não declara que é um
    projeto): a barreira é a entrega. Teste: `tests/activity-unreleased-extension.test.ts`.
  - Prova da liberação: `tests/studio-wall-publish.test.ts` publica um projeto da Cena Viva sem fala
    (200) e recusa com fala (`STUDIO_RECORDED_VOICE`), no Estúdio livre e na aula.


## `rankingDefault` no `/gamification/me` (proteção do menor, 07/12/2026)

- `GamificationMeView.rankingDefault` (só no Kids): o padrão do ranking pela faixa da IDADE, pronto
  do members. As telas não deduzem o padrão da `ageBand` (que pode ser a da turma).

## A voz gravada da criança nunca fica pública (proteção do menor, 07/12/2026)

Regra do core (`core/studio/recorded-voice`): projeto com som marcado `capture: 'microphone'` não
vira público (o nome do som não conta). Recusa 409 `STUDIO_RECORDED_VOICE`. A frase depende de quem
lê: quem publica recebe `STUDIO_RECORDED_VOICE_REFUSAL` ("a sua voz"); quem só vê o jogo (o
visitante do `/jogar`, o remix, o colega e a professora no mural) recebe
`STUDIO_RECORDED_VOICE_VIEWER_REFUSAL` ("Este jogo não pode ser aberto aqui.").

- **Publicar** (`routes/studio.ts`): `studioPublish` (aula) e `studioPublishStandalone` (Estúdio
  livre e o envio ao Mural pela oficina ao vivo) conferem ao lado da extensão em construção, antes
  do hub (`recordedVoice()`).
- **Projeção pública** (`server/studio-publication.ts`): `studioPublicProject` chama
  `assertStudioProjectWithoutRecordedVoice` (`StudioPublicationError` 409 com o código). Cobre as
  revisões clássica e Python e a comparação do status (lá o erro só deixa `unchanged` indefinido).
- **Reativar uma versão** (`studioPublication`, `activate` com `disabled: false`): lê a fonte da
  revisão (`operation: 'source'`) e confere. A fonte que não vem ou não abre como projeto também
  recusa (409 "Não deu para conferir esta versão, então ela não foi reativada."). Desativar não lê.
- **Jogar e remixar** (`studioPlay`): segunda barreira sobre o projeto que vai mesmo para a página
  (a versão ativa do serviço de versões ou o retrato antigo), com a frase de quem vê
  (`recordedVoice('viewer')`).
- **Mural da escola** (`server/school-wall-files.ts`): `readSchoolWallProject` lança
  `SchoolWallRecordedVoiceError` (`SCHOOL_WALL_RECORDED_VOICE`, 409) depois de conferir a
  impressão. Cobre mandar, jogar, o ambiente Python e o Pro no Kids e no Escola. Quem responde
  escolhe a frase: `fileFailure(req, cause, 'author')` só no mandar; jogar, ambiente e Pro usam a
  frase de quem vê, como o `lib/school-wall-runtime-host.ts` e o Escola.
- **Ficam livres** (não são públicos): entrega à professora, galeria da aula e a oficina ao vivo.
- **Telas:** o `SchoolWallSend` do `studio-block.tsx` mostra a frase quando o projeto de agora tem
  fala (estado `hasRecordedVoice`, do `seed` e do `onChange`); o Compartilhar é a `Topbar` do Estúdio.
- **O gravador (a chave dos pais):** `LessonPlayerContextValue.recordedSpeech` (o Kids decide no
  servidor) vira `recordedSpeechAllowed` no `StudioLesson`; `StudioFullClient` e `StudioFullEditor`
  recebem `recordedSpeechAllowed` e repassam ao `StudioEditor`; `ArquipelagoStudioConfig` ganhou o
  campo opcional (conferido como booleano no `arquipelago-host.tsx`).
- Testes: `studio-wall-publish` (com o `fala-1` sem marca publicando, criança e adulto),
  `studio-publication` (projeção, reativar, jogar; o validador é carregado num `beforeAll`),
  `studio-python-publish`
  (livre, aula e oficina), `school-wall-bff`, `school-wall-runtime-bff` e `school-wall-runtime-host`.

## Virada, lote V2: a limpeza da conta e a pausa do Pensa (07/12/2026)

- **Worker de limpeza** (`routes/creation-cleanup.ts`). A limpeza da CONTA (job sem `scope`) apaga
  as pastas do job e também as canônicas da conta e dos perfis (`accountCleanupPrefixes`):
  `subject-creations/v1/learner_profile/creations/<perfil>/` de cada id e
  `subject-creations/v1/adult_account/creations/adult/<conta>/`. São as formas que o escopo
  `subject-erasure` já confere. O Members já manda essas pastas no job novo; o worker as soma
  também ao job enfileirado antes. Só ids no formato UUID do Members. A pasta da aula depende da
  âncora e sai pela retirada de cada sujeito (`subject-erasure`), que a purga também agenda. A
  limpeza de um plano (`pensa`) e a da galeria seguem só com as pastas delas. A ressalva do perfil
  com o UUID da conta (peça 1) fica como estava.
- **Os crons de retirada fora do `legacy`.** O Members para quieto a retirada do Pinta causal e do
  Estúdio selado (nada arrendado, um aviso por passada). O worker não muda: recebe 204 ou o
  próximo job.
- **A restauração do Pensa na pausa.** Ela grava no armazenamento antigo (a reserva da revisão no
  `restore_prepare` e o jogo no `restore_commit`). Com a fonte pausada, o Members devolve 503
  `CREATION_SOURCE_MIGRATING`. O BFF (`server/pensa/protection.ts`, `routes/pensa.ts`) repassa o
  código e o `retry-after`, como as outras rotas das criações desde o lote V1; a frase continua a do
  passo. O cliente (`sendPensaWithSourcePause` em `lib/pensa-restore-pending.ts`, usado pelo
  transporte de `components/creator/pensa-client.tsx`) espera o `retry-after` (de 1 a 30 s, 30 s sem
  ele) e manda o mesmo pedido de novo, até duas vezes. Nenhum texto novo.
  - A pausa no `restore_prepare`: nada foi gravado, e a repetição termina.
  - ⚠️ A pausa entre o `restore_prepare` e o `restore_commit`: `copyAndCommit` aborta a operação em
    espera (o abort não grava no V1, então passa na pausa). Ela fica cancelada e não vence sozinha;
    a repetição com o mesmo `requestId` recebe 409 ("Este pedido já foi usado.") e o Pensa começa
    outro pedido. A cópia de proteção já feita fica guardada.
  - A cópia (`POST /checkpoints`) não grava no V1 (só `SELECT ... FOR UPDATE` no jogo): a espera para
    ela é só defensiva.
  - A marca da restauração deste aparelho só nasce da resposta que confirma.
- **Testes:** `tests/creation-cleanup-routes.test.ts`, `tests/pensa-protection.test.ts` (com o
  abort da pausa no `restore_commit`), `tests/pensa-routes.test.ts` e `tests/pensa-source-pause.test.ts`.


## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- `lib/types.ts`: as vistas de curso (`CatalogCourseView`, `MyCourseView`, `CourseDetailView`,
  `CourseCollectionPreviewEntry`) não têm mais `curriculum`, `careerSlot`, `journeyRole` nem
  `careerLock`; saíram `JourneyCourseLockView` e `StudentLevelSlug`. Ficam `milestones` e
  `showcaseLessonId`.
- `components/lesson-ui/celebration.tsx`: o texto da publicação pendente diz "Publique o projeto no
  Mural para a turma jogar." (sem a Jornada). Quem decide `publicationPending` são os apps, com a
  régua igual para todos os cursos (concluído agora, sem publicação e com `showcaseLessonId`).

## A criança sem a Jornada (07/12/2026, trilhas por faixa, lote FK)

- Saíram as Maestrias (`routes/masteries.ts`, `components/mastery-submission.tsx`, `lib/mastery.ts`,
  os getters em `server/clients.ts`, as fixtures de `qa/`) e `lib/creator-journey-presentation.ts`.
- `lib/kids-journey-access.ts` virou `lib/ai-chat-controls.ts`: ficam só `parentAllowsAiChat`,
  `schoolAllowsAiChat` e `aiChatAllowed`; o adaptador da Jornada (`kidsJourneyAccess`,
  `hasKidsCapability`) saiu. Ferramentas: `lib/learner-tools.ts`.
- Contratos (`lib/types.ts`) sem o posto: `level`/`kidsJourney`/`kidsPreview` no `/me`, `level` no
  perfil público, `levelSlug`/`journeyUnavailable` no ranking e na liga, `level` nos avatares (fica
  `division`) e `authorLevel` no Clube/Mural (`hub-redact` só anexa a foto). `StudentLevelSlug`
  sobra para a trava do curso (lote FC).
- Pensa: `rank` dos participantes vai `null` (o campo fica no contrato do core porque os retratos
  guardados têm texto). A troca muda a impressão dos recursos uma vez: o plano antigo de uma criança
  pede "Revise o plano com os acessos atuais".

## O host do Arquipélago sem a Jornada (07/12/2026, trilhas por faixa, lote T9)

- `lerJornada` do `components/arquipelago-host.tsx` devolve a posição máxima
  (`POSICOES_DA_JORNADA`) sem ler nada: o jogo é só da equipe e vê tudo aberto.

## As ferramentas de criação pela faixa etária (07/12/2026, trilhas por faixa, lote T8b)

- **Fonte única no shell:** `lib/learner-tools.ts`. `learnerTools(body)` lê o `tools` do
  `/gamification/me` (e de cada participante do time do Pensa) com o `LearnerToolsViewSchema` do
  core; ausente ou malformado = `null` = indisponível (503/"tente de novo"), nunca "sem ferramentas".
  `hasTool`, `moldaOpenBands`, `moldaToolAccessFromTools`, `cenariosToolAccessFromTools`,
  `pintaAllowToolsFromTools` (o Pinta essencial) e `opensAtPhrase` ("Abrem na faixa X").
- `studioTierFromTools(tools, blocks)` (`server/studio-unlocks.ts`) substitui `kidsStudioTier` e
  `adultStudioTier`: o mesmo nível do Estúdio para criança e adulto. O catálogo inteiro só com
  `tools.catalog === 'all'`, que o Members manda só para a equipe. ⚠️ Nunca deduza a equipe pelo
  papel da sessão para abrir a paleta: no Kids a pré-visualização da equipe acontece num perfil.
- Migrados: `readKidsCapabilities` (copia a lista antes de esperar o Members), Zappy
  (`zappy-access.ts`, rota `studio-zappy`), construtor (`studio-builder`), publicação Pro e
  descrição/publicação adulta (`routes/studio.ts`), `hasAdultCapability`, Pensa (`routes/pensa.ts`,
  `server/pensa/context.ts`). `lib/adult-molda-tool-access.ts` e `adultCenariosToolAccess` saíram.
- `lib/kids-journey-access.ts` continua só para as telas de currículo da Jornada e para as chaves
  dos pais/escola (`aiChatAllowed`) até o lote U1; nenhuma conferência de ferramenta o usa.

## O escopo `school` da sala ao vivo (06/12/2026, oficinas da escola E-9)

`liveUpstreamPath('school', …)` (`lib/live-route-policy.ts`) e `routes.schoolLive`: a educadora do app
Escola usa as rotas da sala de sempre, conduz (`sessions/:id/control`, `demonstration`) e ajuda no
projeto pelas rotas da escola (`school/workspaces/:id/{assistance,cancel-assistance,attach,return,
cursor}`, que vão a `/members/live/school/...`). A ajuda do Admin (`workspaces/:id/assistance`) não
passa por este escopo. Quem decide é o Members (`qualifySchoolEducator`, a delegação de agora). Teste:
`tests/live-route-policy.test.ts`.

## O parser dos blocos da aula não pode sumir com um bloco válido (06/12/2026, C5)

⚠️ `lib/lesson-block-content.ts` (`parseLessonBlock`) devolve `null` para o conteúdo que não
reconhece, e o bloco some da aula EM SILÊNCIO (em casa e no tablet), com a aula pedindo a entrega
sem o editor. Já aconteceu duas vezes: o Estúdio com Python (`4527689de4`) e o Pinta com o modelo
completo da professora (`pinta-lesson-model`, a forma que o Admin publica; `6942a6db25`). As formas
publicáveis do Pinta são as do core (`isLearningManifest`): o modelo (fora da galeria), o desenho
legado (`id`, `name`, `kind`) e `null` só na galeria (desenhada antes, por `LessonGalleryDelivery`).
Formato novo de bloco entra aqui pela régua do core, com teste (`tests/lesson-block-content-pinta.test.ts`).
Fixture de prova usa só forma publicável (o `null` fora da galeria derrubou `escola-casa-browser.mjs`).

## A galeria da aula na escola (06/12/2026, lote D3)

- `server/school-gallery-delivery.ts` (`createSchoolGalleryDelivery`): prepara pelo HMAC, confere o
  plano contra o pedido e o perfil (cada item é o bloco escolhido na revisão escolhida; as origens
  derivadas com `schoolLessonObjectKey`, os destinos com `galleryCopyItemPrefix`; em casa, a conta
  criadora nula), copia, lê os bytes de cada CÓPIA (o documento do Pinta com
  `readVerifiedPintaLessonGzip`; o manifesto selado, as partes, os materiais, o programa e a
  impressão do Estúdio) e confirma só com o que conferiu (`verified`). Sem resposta do confirmar,
  503 `GALLERY_DELIVERY_UNCERTAIN`. Nenhum endereço assinado sai do BFF.
- Tablet: `POST .../gallery-delivery` em `routes/school-learning.ts` vai a esse módulo (o 403 saiu).
  Casa: `routes/school-origin-gallery-delivery.ts` (`/api/aulas/:aula/entregas/galeria/:bloco` no
  Kids), só a sessão do perfil, com `x-sz-session` e `x-sz-viewer`.
- Player: `lessonGallery` no contexto troca a galeria de sempre por
  `components/lesson-gallery-works.tsx`, que lista os trabalhos desta aula (`lib/lesson-gallery-works.ts`,
  a régua do core) pela nuvem `lessonDrafts` (`peek`, depois de `withSavedDrafts`), sem o recado.
  `LessonDraftRemote.name` (opcional) vem do índice da nuvem da escola.
- Testes: `school-gallery-delivery-bff`, `school-learning-c2b-bff`, `kids-bff-policy` e, no Kids,
  `school-lesson-gallery`.
- Revisão do D3: cada item da cópia grava `contentFingerprint`; `checkPlan` exige que seja a do
  trabalho, e `verified` leva a impressão calculada nos bytes de cada cópia. A lista só deixa escolher
  o que o Members aceita (`lessonGalleryWorkDeliverable` em `lib/lesson-gallery-works.ts`: a impressão
  e, no Pinta, formato 8 com `pintaLessonStorage`), guarda a revisão escolhida (a que muda sai da
  escolha), diz quantos faltam e não cai inteira com o rascunho de um editor de outra versão
  (`LessonDraftOutdatedError` só naquele trabalho). `lib/gallery-snapshot.ts` ganhou
  `readGalleryPintaCopy` (o documento da aula do Pinta pelo codec nativo ou o desenho de sempre), que
  o visualizador da equipe no Admin usa. Testes: `gallery-snapshot`, `school-gallery-delivery-bff` e,
  no Kids, `school-lesson-gallery`.

## Python e Pro no mural da escola (06/12/2026, lote D2)

- `server/school-wall-files.ts` abre o Clássico, o Python (versão 3, Clássico e árvore do Pro) e o
  Pro com a mesma régua e devolve `source` (autor, aula e bloco). O programa do manifesto com a
  extensão em construção (`studioProjectUsesUnreleasedExtension`, hoje o Multiplayer escondido) é
  `SCHOOL_WALL_UNRELEASED_EXTENSION` (409, `STUDIO_UNRELEASED_EXTENSION_REFUSAL`), em mandar e
  jogar.
- `server/school-wall-runtime.ts`: `schoolWallPythonRun` (o primeiro início faz o caminho inteiro;
  os reinícios usam a leitura conferida guardada por 5 minutos, por quem joga e pelo envio, e só
  pedem a `POST /members/internal/school-wall/runtime/{student,staff}` pelo HMAC, que confere a
  fonte de agora; a decisão é conferida inteira contra o jogo lido e quem joga),
  `schoolWallTabletDecision` (a vista do tablet, `school_tablet_session_v1`),
  `schoolWallProArtifact` (o compilador do Pro sobre o projeto lido no servidor, `executionId`
  `school-wall-…`, com o artefato guardado por envio, impressão e origem e a compilação dividida)
  e `withSchoolWallDeadline` (o prazo da cadeia inteira, 504 `SCHOOL_WALL_TIMEOUT`). Os prazos do
  BFF e da página ficam em `lib/school-wall-runtime-limits.ts` (o da página sempre acima). O app
  Escola usa os mesmos (revisão do D2).
- `routes/school-wall.ts`: `schoolWallRuntime` (`/ambiente`) e `schoolWallPro` (`/pro`), sempre
  com o envio confirmado de novo no serviço das escolas; jogar devolve `version`.
- `lib/school-wall-runtime-host.ts` e `components/studio/school-wall-player.tsx`: o player do mural
  do tablet e do Escola. O host manda só o envio (corpo vazio); sem `runtime`, o Python e o Pro não
  rodam (nunca pelo player do JavaScript). O `send` do host precisa ser estável (`useCallback`).
- `schoolWallRuntimeFailureText` (no host): a frase que o K5 e o P2 mostram quando o jogo não
  abre (o prazo e a regra da extensão); o `onError` do `SchoolWallPlayer` recebe a falha.
- Testes: `school-wall-runtime-bff.test.ts`, `school-wall-runtime-host.test.ts` e o fixture de
  `school-wall-send.test.ts`.

## O mural da escola no tablet e no Escola (06/12/2026, lote C4)

- `routes/school-wall.ts` (`createSchoolWallRoutes`, montado no `createShell`): o BFF do mural do
  tablet (`schoolWall`, `schoolWallPost`, `schoolWallPlay`, `schoolWallSubmit`,
  `schoolWallWithdraw`). Toda chamada pede a sessão do crachá e o `x-sz-session` igual.
- `server/school-wall-files.ts` (`readSchoolWallProject`): deriva os endereços do perfil, da geração,
  do bloco e da revisão, lê o manifesto selado e as partes no servidor e confere a impressão (desde
  o D2, também Python e Pro). Nenhum endereço assinado vai ao navegador.
  O app Escola usa o mesmo leitor (`@sistemazero/member-shell/server/school-wall-files`).
- `components/studio/school-wall-send.tsx`: o botão do bloco do Estúdio com vitrine quando o player
  traz `schoolWall` (`LessonPlayerContextValue`); confirma o rascunho antes (`withSavedDrafts`).
  Revisão do C4: depois de mandar, o botão fica como "Mandar de novo"; o BFF recusa o cursor torto
  da lista (400).
- `components/studio/school-wall-player.tsx`: o jogo do mural para a equipe no Escola, com a régua
  do host do Estúdio (o documento recusado vira `onError`). Carregar com `next/dynamic`.

Detalhes: `docs/implantacao/escola/README.md`, seção C4.

## Os rascunhos da aula em casa do perfil assumido da escola (06/12/2026, lote C3b)

`routes/school-lesson-creations.ts` virou uma fábrica sobre uma autoridade (`createLessonDraftFileRoutes`):
o tablet segue em `createSchoolLessonCreationRoutes`, e a casa é `createSchoolOriginLessonCreationRoutes`
(`shell.routes.schoolOriginLessonDraft*`; no Kids, `/api/aulas/:lessonId/rascunhos/:tool/:blockId` e
`/baixar`, `/reservar`, `/confirmar`). Só a sessão do perfil (`readLearningDeliverySession`), com
`x-sz-session` e `x-sz-viewer` em toda chamada; os auxiliares de `server/school-lesson-creation-files.ts`
recebem o `LessonDraftSubject` (`schoolOrigin: true` exige a conta criadora nula no tíquete e na fonte).
Cliente: `createSchoolOriginLessonDraftCloud`/`schoolOriginLessonDraftCloudFor` em
`lib/school-lesson-draft-transport.ts` (o mesmo `LessonDraftCloud`, marcas em
`sz:creations-synced:canonical-lesson-*`). `LessonDetailView.lessonDraftSource` diz quando usar.
Testes: `school-origin-lesson-creations-bff.test.ts` e `school-origin-lesson-draft-transport.test.ts`.
**Revisão do C3b.** O BFF de casa diz `VIEWER_CHANGED` e lê a sessão dentro do tratamento de erro
(503 `SESSION_UNAVAILABLE`); o `DraftTransport` tem `refusals` (o recado próprio de `UNAUTHORIZED` e de
`CREATION_PROFILE_NOT_ADMITTED`), e o coordenador trata `VIEWER_CHANGED` como troca de perfil. A
entrega do Pinta em casa: `routes/school-origin-pinta-delivery.ts`
(`shell.routes.schoolOriginPintaDelivery`) sobre `createSchoolPintaDelivery().deliverAs` (o mesmo
protocolo do tablet, com `schoolOrigin: true`); o bloco do Pinta envia por
`LessonPlayerContextValue.pintaDeliveryUrl` quando o player passa. Teste:
`school-origin-pinta-delivery-bff.test.ts`.

## O perfil da família no tablet da escola (05/12/2026, lote C3)

`LessonPlayerContextValue.editorUnavailable`: com o texto, o `LessonSections` mostra o texto no lugar
do bloco do Estúdio, do Pinta e do Molda fora da galeria (`isSchoolTabletLessonEditor` do core). O
Kids liga quando a leitura da aula do crachá diz `tabletLessonDrafts: 'family_profile'` (tipo em
`lib/types.ts`). Prova: `community-kids/tests/school-lesson-player.test.tsx`.

## Python e entrega do Pinta no tablet da escola (05/12/2026, lote C2b)

- `routes/school-learning.ts` ganhou `POST .../blocks/:blockId/studio-runtime` e
  `POST .../sections/:sectionId/project-check/warm`. A decisão do ambiente é conferida contra a
  sessão do crachá (perfil, escola, sessão, aula, bloco e o projeto guardado pela sessão) e vai à
  página com o ator `school_tablet_session_v1` (só a sessão; o core tem o tipo). Diferença é 502.
- `POST .../pinta-document-delivery` vai ao `server/school-pinta-delivery.ts`: prepara pelo HMAC,
  confere o plano, deriva a origem com `schoolLessonObjectKey`, copia, assina e confirma. As leituras
  do Pinta (`pinta-submission`, `pinta-carryover`, `art-slots`) trocam a cópia entregue do perfil pelo
  desenho lido e conferido aqui (a página não recebe o perfil para conferir a chave). O modelo da
  professora (`pinta-model`) vai com o `downloadUrl` assinado pelo hash (achado do C2: sem ele o
  bloco do Pinta semeado pelo modelo não abria no tablet).
- `POST .../gallery-delivery` respondia 403 `SCHOOL_GALLERY_DELIVERY_CLOSED` sem sair do BFF (até o
  D3; agora vai à galeria da aula, ver acima).
- `routes/studio-python-language.ts`: o principal virou injetável; `createSchoolPythonLanguageRoutes`
  (`/api/escola/python-language*` no Kids) atende só o contexto `lesson`, com a prova da página, e
  `validatePythonAnalysisDecision` confere o ator escolar completo. O `sessionFetch` desvia
  `/api/studio/python-language*` para lá quando o documento é do tablet.
- Contexto do player: `publicationUnavailable` (o Estúdio não monta o "Compartilhar" e mostra o
  texto).
- Testes: `school-learning-c2b-bff.test.ts`, `school-learning-bff`, `session-fetch-lesson-api`.
- **Revisão do C2b.** A leitura do desenho entregue descomprime com o `gunzip` assíncrono, no teto
  de `SCHOOL_PINTA_READS_AT_ONCE` (2) cópias por vez no processo, e falha por vaga: a vaga cuja cópia
  falta ou não abre volta `asset: null, unavailable: true` (o `loadLessonArt` liga o aviso e abre as
  outras). ⚠️ Nada de `gunzipSync` nesse caminho. O confirmar da entrega tem prazo próprio
  (`SCHOOL_PINTA_COMMIT_BUDGET_MS`, 60 s, contado do começo dele); sem resposta depois de enviado, o
  BFF responde 503 `PINTA_DELIVERY_UNCERTAIN`, e o bloco do Pinta repete o MESMO pedido
  (`lib/pinta-delivery-send.ts`, até 3 vezes). O selo `pintaLessonStorage` do remoto do Pinta do
  crachá vem só do servidor (a leitura do C1 no Members), nunca suposto. Testes:
  `school-learning-c2b-bff`, `lesson-art`, `pinta-delivery-send`, `school-lesson-creations-bff` e
  `school-lesson-draft-transport`.

## O player comum no tablet da escola (05/12/2026, lote C2)

`routes/school-learning.ts` (`shell.routes.schoolLearning`, no Kids `/api/escola/membros/*`): só os
caminhos do player que a borda abre ao crachá, com a sessão do crachá e a prova da página
(`x-sz-session` ou `x-sz-viewer`) em toda chamada, o corpo pelos `learningSchemas` de
`routes/learning.ts` e a recusa só com código e frase. O player não muda de endereço: o documento do
tablet declara `<meta name="sz-lesson-api" content="/api/escola/membros">`, e o `sessionFetch` desvia
SÓ `/api/members/lessons/...` e `/api/members/courses/...` para lá (`SCHOOL_LESSON_API_BASE`). O resto
de `/api/members` vai ao BFF do Kids, que recusa a página do tablet. ⚠️ Chamada nova do player com
`fetch` cru não passa pelo desvio: use `apiSend`/`apiGet` ou o `sessionFetch`. Contexto do player:
`onLearnerActivity` e `deliveryUnavailable`. Testes: `school-learning-bff`,
`session-fetch-lesson-api`.
Revisão do C2: o BFF abre também `GET .../blocks/:blockId/pinta-model` e passa da recusa só os
detalhes que o cliente comum lê (`currentRevision`, `requiredVersion`, `hashes` até 64). A nuvem do
crachá guarda as marcas de sincronia só na memória, por sessão (sem `localStorage`, sem
`profileId`), e expõe `unsaved()` para o "Sair" do tablet. `LessonDetailView.tabletCompletion` só
vem na leitura do crachá.

## Rascunhos da aula no tablet da escola (05/12/2026, lote C1)

BFF `routes/school-lesson-creations.ts` (`shell.routes.schoolLessonDraft*`; no Kids,
`/api/escola/aulas/:lessonId/rascunhos/:tool/:blockId` e `/baixar`, `/reservar`, `/confirmar`): sessão
do crachá e `x-sz-session` em TODA chamada (leituras também); o Members recebe só as claims do crachá
pelo HMAC. `server/school-lesson-creation-files.ts` hasheia o pedido, confere o tíquete
(`lesson-creation-intent-v1`) contra o perfil, assina só endereços derivados da fonte (PUT criado uma
vez com tamanho e SHA-256 do gzip), lê os bytes antes de confirmar (Estúdio: manifesto selado e
partes; Pinta: documento completo selado do envio para o definitivo; Molda: cena) e confere a
impressão digital. Nunca apaga arquivo incerto. Cliente: `lib/school-lesson-draft-transport.ts`
(`createSchoolLessonDraftCloud`, `schoolLessonDraftCloudFor`), o mesmo contrato `LessonDraftCloud`
dos blocos; o player do tablet (C2) o monta. Testes: `tests/school-lesson-creations-bff.test.ts` e
`tests/school-lesson-draft-transport.test.ts`.
Revisão: o tíquete tem 30 s de folga só no `acceptedAt` (relógio do BFF atrás do Members). Um 401/403
do upstream que não é `ACCESS_DENIED`/`SCHOOL_SEAT_REQUIRED` vira 502, e o cliente só mostra "outro
aluno no tablet" para `SESSION_CHANGED`/`SCHOOL_SESSION_REQUIRED`. Base vencida: no máximo 2 novas
subidas por salvamento.


## O tablet da escola (05/12/2026, Sistema Zero Escola K)

- `verifySchoolAccessToken` (`server/session.ts`) é a ÚNICA porta que aceita a claim `school` (o
  crachá). `claimsToUser` continua recusando: a sessão do crachá não vira `SessionUser` em app
  nenhum. Não abra a claim `school` em outro lugar.
- `createSchoolTabletModule` (`server/school-tablet.ts`, exposto como `shell.schoolTablet`): os
  cookies próprios `<base>_tablet`, `<base>_escola` e `<base>_escola_apelido`
  (`lib/school-tablet.ts`) e as chamadas à borda com o Bearer do tablet (`bearerGatewayFetch` em
  `server/gateway.ts`, sem refresh). `routes/school-tablet.ts` tem as rotas `school*` que só o Kids
  reexporta (`/api/escola/*`); as mutações exigem `x-sz-session` igual à sessão do crachá.
- O proxy pula a prova da sessão do Kids em `/api/escola/*`, e `kidsMayUseBff` deixa a área para os
  handlers. Teste: `tests/school-tablet-bff.test.ts` e o caso novo de `tests/kids-proxy-entrada.test.ts`.

## A aula no app Escola (05/12/2026, Sistema Zero Escola A4)

O Escola monta a aula com as mesmas peças que o Família (`LessonResume`, `LessonSections`,
`CreatorLessonBlocks`, `LessonOutlineContent`, `LessonCelebration`) e reexporta as mesmas rotas de
aula (`shell.routes.*`, o teste `escola/tests/aula-rotas.test.ts` confere byte a byte com o Família).
Chave nova no `LessonPlayerContextValue`: `helpRequests: false` tira o "Preciso de ajuda" (o app não
tem onde mostrar a resposta; ausente, segue como sempre). O Escola também liga `helpLinks: false` e
`enableStudioShare={false}`. Teste: `tests/lesson-help-requests.test.tsx`.

Revisão da A4 (05/12/2026):

- O Escola só reexporta as rotas que o player da aula chama do navegador lá (47 atalhos mais o Pro
  da aula). Fora: publicar no Mural, o jogo publicado, as limpezas S2S, o Estúdio livre (tutor Zappy
  e créditos incluídos), a medida dos mundos, o pedido de ajuda do Pinta, a voz e o `section-help`.
  Rota nova do member-shell que a aula passe a chamar entra no Escola e no `aula-rotas.test.ts`.
- O registro do download do bloco de material (`recordMaterialDownload`, S2S) leva `session`: o app e
  os vínculos (claim `inst`) do token que o BFF verificou (`learningCourseDeliveryContext`, em
  `server/learning-course-delivery-session.ts`). O Members decide onde o curso vale como nos caminhos
  com a sessão: a trilha do Escola e o canônico da Jornada no Família passam a gravar o download. A
  sessão sem app (o desktop de marketing) não manda nada. Teste:
  `tests/material-download-protection.test.ts`.
- `certificatePdfKey(id, {workloadHours, config, verifyBase})`: a base da verificação (o QR) entra na
  impressão da chave. O PDF montado sem QR nunca serve o pedido com QR (o bucket é o mesmo para o
  Família e o Escola). `createCertificateRoutes({ verifyBase })` é injetável só para o teste. No
  Escola a `APP_PUBLIC_URL` é a base do Família (que serve `/validar`). Teste:
  `tests/certificate-pdf.test.ts`.

## O app da sessão no `SessionUser` (05/12/2026, Sistema Zero Escola A1)

`claimsToUser` (`server/session.ts`) preenche `user.app` pela régua `resolveSessionApp` do core: a
sessão do Kids e a de perfil são `kids`; a regular é `escola` com a claim `app` do Auth (J4b) e
`familia` sem ela (token antigo também); o desktop de marketing fica sem. O app Escola
(`packages/escola`) recusa a sessão que não for `escola`. É só para a tela: quem decide os dados
segue sendo a borda (`x-auth-app`). Teste: `tests/session-app-claim.test.ts`.

Revisão da A1 (05/12/2026):

- `createMemberProxy({ loginNext: true })`: fora do Kids, a página protegida sem sessão vai ao
  `/login?next=<caminho e busca>` pelo mesmo `loginRedirect` do Kids (a raiz não vira `next`). O
  Escola liga; o Família segue no `/login` puro. Quem lê o `next` confere de novo (no Escola,
  `safeEscolaNext`). Teste: `tests/proxy-login-next.test.ts`.
- `scripts/boot-check.mjs` recebe o app em `--app=@sistemazero/<app>` (o CMD do Dockerfile) e o
  usa na recusa da env. Sem o argumento, ou fora do formato, vale `@sistemazero/familia` (o Kids
  ainda não passa o seu). Teste: `tests/boot-check.test.ts`.
- O portão do Escola lê a sessão por `session.verifyAccessTokenLocally` (exp incluso), não pelo
  `getSession`, que aceita o token vencido para exibição.

## Regra do Zappy da escola (05/12/2026, Sistema Zero Escola E6)

A gamificação traz `schoolControls` (a criança com vaga numa escola). `aiChatAllowed(body)` =
`parentAllowsAiChat` E `schoolAllowsAiChat` (`lib/kids-journey-access.ts`); `isStudioZappyAllowed` e
`readKidsCapabilities` usam ela. A escola só desliga. Porta nova de IA usa `aiChatAllowed`, nunca só a
chave dos pais. O tipo `ParentControls` ganhou `shareJourneyCompletionsWithSchool` ("Feita antes",
desligado por padrão; o PUT dos controles aceita pela régua do core). Revisão: o consumo de IA
recusado pela escola chega com `scope:'school'` e `message` (a frase do Members);
`consumeAiQuota[Strict]` devolve os dois e `aiQuotaMessage('school', message)` diz que foi a escola.
## Prazo único dos reparos estruturados (revisão121,05/12/2026)

`createPensaLlmBudget` prende tempo monotônico e cancelamento desde a operação
original. `completePensaJson` leva `timeoutMs` restante no corpo neutro; transporte
desconhecido não é prova para repetir. Só JSON inválido recebido autoriza reparo.
Resposta tardia/abortada não é aceita e erros de parse não levam texto privado.
Zappy compartilha o orçamento também com seu reparo semântico. O único ajuste no
StudioAiTransport é usar o prazo restante; reserva/financiamento/settlement permanecem.


## IA pelo serviço de IA (05/12/2026) — vale acima de qualquer menção antiga a OpenRouter abaixo

- **Nenhuma chamada direta a fornecedor.** Zappy, montador, descrição do Mural, Pensa, voz e a
  conferência de custo do Estúdio pedem ao `@sistemazero/ai` pelo gateway (`server/ai.ts`,
  `aiClient()`, consumidor HMAC `member-shell` com `MEMBER_SHELL_HMAC_SECRET`). Fornecedor, modelo,
  fila, teto e chaves ficam no serviço de IA e na página IA do Admin; as `OPENROUTER_*` saíram da
  env deste pacote.
- **`server/pensa-llm.ts`:** `PensaJsonTransport` devolve o TEXTO do modelo; o corpo é neutro
  (`{ model, use, messages, temperature, maxOutputTokens, output }`). Sem transporte, vai direto ao
  serviço (`serviceTransport`); falha do serviço não repara (a fila de reserva já roda lá), só JSON
  ruim repara uma vez.
- **`server/studio-ai-transport.ts`:** o protocolo com o Members é o mesmo (reserve → dispatch →
  chamada → settle → finish). A chamada leva `priceCaps` da reserva, `fallbackOnUncertain: false` e,
  com a chave do responsável, `credential`. `settlementFrom` grava custo (do OpenRouter ou da tabela
  de preços do serviço), `gen-…` só do OpenRouter, e o fornecedor e o modelo que responderam. Rótulo
  da reserva: `STUDIO_AI_RUN_MODEL` (`ai:zappy`, `ai:studio-builder`, `ai:studio-description`).
- **Arquivos renomeados:** `server/openrouter.ts` → `server/studio-description.ts`;
  `server/openrouter-transcribe.ts` → `server/voice-transcribe.ts` (os apps importam
  `@sistemazero/member-shell/server/voice-transcribe`).
- **Conferência** (`routes/studio-ai-reconcile.ts`): a consulta da geração do OpenRouter mora no
  serviço (`lookupGeneration`), com a chave da plataforma lá ou a do responsável no pedido.


## Gravação do encontro: autorização da família e o motivo para a professora (Etapa 4, 05/12/2026)

- **Família**: `LiveRecordingConsents` (`components/live/live-recording-consent.tsx`) mostra um
  cartão por assento ativo de turma online com política (`recordingConsentItems`), o texto do Core
  (`liveRecordingConsentText`) e "Autorizar a gravação" / "Retirar a autorização"; manda
  `{granted, termsVersion}` a `parentLiveEnrollmentPath(id, 'recording-consent')`
  (`lib/live/parent-endpoints.ts`, BFF `/api/familia/live/*`). Autorização de outro prazo ou texto
  volta a pedir. Quem decide de verdade é o Members. A escolha da criança
  (`live-parent-reservations.tsx`) também usa os endereços do Família.
- **BFF** (`lib/live-route-policy.ts`): `POST enrollments/:id/recording-consent` só no escopo
  `parent` (GET e outros escopos = `null`).
- **Professora**: `LiveRecordingStatus` troca "A gravação ainda não começou." pelo motivo
  (`recordingGateText`: turma sem gravação, presencial, ou quantas famílias faltam); a criança segue
  vendo a frase de sempre.
- Testes: `tests/live-parent-recording.test.tsx` (com a fixture
  `tests/fixtures/live-parent-recording.fixture.tsx`, 4 casos em processo próprio) e
  `tests/live-route-policy.test.ts`.

## Sala ao vivo presencial (proposta Família, Etapa 4, 05/12/2026)

A régua é `liveRoomIsOnsite(room)` (`lib/live/onsite.ts`, sobre `liveDeliveryUsesMedia` do Core;
turma sem `deliveryMode`, ou sala sem a turma lida, é online). A tela só esconde: quem recusa
mídia, voz e gravação é o Members (CLAUDE.md de lá).
- **Criança** (`live-learner-room.tsx`): antes do encontro, o cartão `OnsitePrepare` no lugar do
  `DeviceChecklist`; a porta diz "O encontro é presencial: sem câmera nem microfone" e não mostra
  o teste do computador; dentro, o palco é o `OnsiteStage` ("conduz a turma aí com você"),
  `useLiveMedia` recebe `enabled: false`, a `ControlBar` (`onsite`) fica só com a ajuda (sem
  microfone, câmera, mão, prévia da câmera nem "Mostrar tela"); o encerrado diz que não tem
  gravação ("Sem gravação", sem "Assistir").
- **Professora**: `LiveTeacherControls` sem "Silenciar todos agora", "Abaixar todas as mãos" e
  "Como a turma fala" (e o guia sem o alvo `room-hand`); `teacherRoadmapSteps(onsite)` tira
  "Revisar a gravação"; `LiveParticipants` sem vez de falar, silenciar, travas e "Abaixar mão"
  (ficam "Ver projeto" e "Retirar da sala"), e `participantPrimaryAction(p, onsite)` nunca dá
  "Dar a vez de falar"; `LiveClassroom` troca o `LivePreflight` por um aviso, esconde a revisão
  da gravação e o `TeacherStageSlot` mostra "Encontro presencial" no lugar da transmissão.
- Testes: no Kids, `tests/live-onsite-room.test.tsx` (fixture `live-onsite-room.tsx`, o
  componente real com a mídia de mentira) e o bloco presencial de `tests/live-lesson-room.test.tsx`;
  no Admin, o caso presencial de `tests/live-teacher-room.test.tsx`.

## Leitura do curso para pais pelo app adulto (proposta Família #32, 05/12/2026)

Cliente do members (`src/server/clients.ts`): `getMyCourse`, `getMyCourseReadonly` e `getLesson`
aceitam `CourseReadOptions {parents?}`. No app adulto, `{parents: true}` tira o
`?audience=adult` (o Members abre o curso para pais na sessão adulta própria e recusa o resto da
vitrine Kids). `listParentCourses` e `listParentCatalog` sempre pedem
`audience=kids&learner=parents`. No Kids nada muda. Quem usa: o Família (`courseReads`). Teste:
`tests/native-course-client.test.ts`.

## Medição agregada do Jogo de Treino no player (Etapa 3, 05/12/2026)

- **BFF**: a ação `measurements` do `action.POST` (`routes/activity-player.ts`) confere o corpo pelo
  `ActivityMeasurementsCommandSchema` do Core (fora dele, 400 sem rede) e a resposta pelo
  `ActivityMeasurementsReceiptSchema`. Mesmo atalho do Kids (`/api/bibliotecas/tentativas/:id/:action`).
- **Player**: `useActivityMeasurement` (`activity-player.tsx`) sobre `lib/activity-measurement.ts`
  (`createMeasurementQueue`, lotes de até 60; `createStepTimer`, fatias de 1 s a 30 min). Conta o
  tempo À VISTA na etapa atual e cada rodada nova que o palco entrega em `onRoundPlayed` (também
  depois de concluir). Amostra a cada 10 s. Envia na próxima amostra se houver rodada ou ao
  juntar três fatias de tempo (30 s em uso contínuo). Uma saída abrupta sem evento pode perder
  até esse intervalo da medição agregada. Envia também ao trocar de etapa, ao esconder a aba, no `pagehide` e
  ao desmontar (`api.measure(..., {keepalive: true})`); erro some calado e não volta para a fila.
  Cada item prende `afterCompletion` na coleta. O relógio é `performance.now`, preserva frações
  entre fatias e não conta aba oculta. Troca da fase de conclusão assenta a fatia anterior.
  É tempo visível registrado, não média por visita nem prova de atenção/aprendizagem.
  A demonstração do adulto não mede.
- Testes: `tests/activity-measurement.test.ts`, `tests/activity-measurement-routes.test.ts` e, no
  Kids, o caso "as rodadas do jogo entram na medição agregada" de `activity-player.test.tsx`.

## Player: etapas da criança, faixa do Zappy e Contar (Jogo de Treino, Etapa 3, 05/12/2026)

`activity-player.tsx` só escolhe a tela (25/12/2026): `games/partida-do-jogo.tsx` quando todas as etapas
são rodadas de jogo e veio `game`; senão `atividade/atividade-em-etapas.tsx`. As duas são a `TelaDoJogo` do
design system (`@sistemazero/ui/kids/jogo`): barra, balão, palco e pé. A prop `atividade` (faixa, voltar,
sair, falar) é obrigatória.
- **Etapas** (`tela.tsx`): um passo, um botão na barra, chamado "N. Etapa: título, feita". Até o Inventor
  os nomes são Montar, Jogar e Contar; atividade só de responder usa "Parte N".
- **Balão** (`data-activity-guidance`): o que falta na etapa; a devolutiva do Conferir entra no mesmo balão
  (`role="status"` com `data-resposta`).
- **Contar**: com `workspace.statements`, cartões `aria-pressed` e "Ou conte com as suas palavras";
  o relato junta as escolhidas NA ORDEM DA AUTORIA e o texto, uma por linha. O texto livre cai para
  `TETO_DO_TEXTO_COM_FRASES` para tudo caber no `PARTICIPATION_STATEMENT_MAX`.
- **Janelas** (`avisos.tsx`): falta uma parte, recomeçar, fim, sair sem guardar e "Você mexeu em outro lugar"
  (relê o que está guardado; se não der, a janela continua aberta).

## Partida contada pelo jogo (Jogo de Treino, Etapa 3, 05/12/2026)

`ActivityStudioPlayStage` ouve `sz:round-played` (a prévia manda por `window.__szReportRound`)
SÓ da janela do próprio player (`event.source === iframe.contentWindow`: a origem da prévia pode
ser opaca e não identifica a janela). A regra pura é `lib/training-round.ts`: `readTrainingRound`
(inteiros, `1 <= round <= total <= 50`, booleanos estritos) e `createTrainingRoundTracker` (cada
rodada nova uma vez; repetida, atrasada ou de outro total fica de fora; a rodada 1 é um recomeço).
O palco remonta por revisão (`key`), e o player chama `onRoundPlayed`: na primeira rodada da
revisão atual, com o `playtest` da etapa ainda faltando, registra a partida pelo MESMO
`api.declare` (`criterionId: null`, `statement: 'Partida registrada pelo jogo'`, `withSupport`
da caixa), uma vez por (tentativa, etapa, revisão); falhou, a próxima rodada tenta. Nunca conclui,
nunca concede acesso. O "Joguei esta versão" segue para jogos sem a extensão. A demonstração do
adulto não passa `onRoundPlayed`. Testes: `tests/training-round.test.ts` e, no Kids,
`activity-play-stage-rounds.test.tsx` e o caso "o jogo conta a partida" de `activity-player.test.tsx`.

## Controles públicos dos desafios interativos (08/12/2026)

`ActivityInteractionFields` (`components/activity-library/activity-interaction-fields.tsx`) é a
peça visual compartilhada por tentativa e demonstração do adulto: recebe `interaction` público,
`state`, `disabled` e `onChange`, sem solução ou acesso ao avaliador. Ordenação, comandos de
percurso e padrões usam os tokens/componentes do Sistema Zero e controles acessíveis por teclado.
Prompt/dicas e persistência ficam no consumidor. `traceActivityGridPath` só desenha a trajetória;
não concede conclusão. A tentativa envia respostas ao servidor; a demonstração do Família mantém
escolhas locais, sem chamar interações da criança. Não importar `/activity-interactions/evaluate`
ou `/activity-interactions/pilot` em componentes do cliente.

O BFF `routes/activity-player.ts` aceita `POST /api/bibliotecas/tentativas/:attemptId/interactions`
pela ação da tentativa já existente. Confere `RecordActivityInteractionCommandSchema` estrito,
sessão da criança e permissão de escrita; preserva a versão/operação e os conflitos do Members.
O corpo segue limitado a 16 KiB. Resultado, identidade e solução enviados pelo navegador são
recusados antes da rede; a resposta de sucesso passa por `ActivityPlayerViewSchema`. Não usa R2.
Teste: `tests/activity-interaction-routes.test.ts`.

## Estúdio da variante no player (Jogo de Treino, Etapa 3, 05/12/2026)

`ActivityStudioEditor` e `ActivityStudioWorkspace` recebem `studio?: ActivityVariantStudio` (o player
passa `view.content.studio`; o "Experimentar como adulto" do Família, `demo.content.studio`).
`studioCuration(studio, readOnly)` monta as props do `<Studio>`: `features` (prévia só fora do modo
leitura, painel de extensões só com `allowExtensions`, nunca profissional nem terminal), `level`,
`allowBlocks`, `allowExtensions` e `assembler`. Sem `studio`, o Estúdio de sempre. `editingAccess` e
`autoRun` continuam fora do `studioCuration`. Prova: os dois casos novos em
`tests/fixtures/activity-studio-editor-source.fixture.tsx` (a contagem do
`activity-studio-editor-source.test.ts` sobe junto com a fixture).

## "Experimentar como adulto" no BFF e no Estúdio (proposta Família, Etapa 3, 05/12/2026)

- **BFF** (`createGuardianLibraryRoutes({session, gateway, storage})`, agora com o bucket):
  `demoOpen.POST` (corpo estrito `OpenGuardianActivityDemoCommandSchema`), `demo.GET`,
  `demoProject.GET|POST` e `demoMaterial.GET` → `/members/parents/children/:id/activity-demos…`.
  Ids conferidos como UUID (senão 404 sem rede), a demonstração remontada pelo contrato (outra
  `demoId` que a pedida = 503), suporte só lê.
- **Uma regra de projeto e material para os dois donos** (`storedProject.read|save|material` e
  `projectSaveOf` em `routes/activity-player.ts`): o Members autoriza e deriva a chave; o BFF lê ou
  grava no R2 privado e confere o SHA-256; o commit precisa ser da etapa pedida. A tentativa da
  criança e a demonstração do adulto passam pela mesma. Corpo sem `project` = 400.
- **Bucket**: `server/activity-storage.ts` (`privateActivityStorage`, `private, no-store`), o mesmo
  adaptador no Kids e no Família. ⚠️ Os dois apps precisam do MESMO `R2_PRIVATE_BUCKET`.
- **Estúdio**: `ActivityStudioEditor({source, readOnly, idleText?, onRevision, onConflict})`
  (`components/activity-library/activity-studio-workspace.tsx`) recebe um `ActivityProjectSource`
  (`key`, `load`, `save`); o `ActivityStudioWorkspace` da criança virou um invólucro dele.
- **Cliente**: `createGuardianDemoApi(base, viewerId)` (`activity-player-api.tsx`: `open`, `get`,
  `loadProject`, `saveProject`, `material`), sobre os mesmos `loadProjectAt`/`saveProjectAt`
  do player da criança. Toda chamada leva `x-sz-viewer` (o `parent(write, request)` do BFF recusa
  sem ele com 403 `VIEWER_CHANGED`, e o `sessionFetch` põe o `x-sz-session`). Por isso o material
  não é link: `material()` devolve o `Blob` e a tela o BAIXA (`download`); aberto como página da
  mesma origem, um HTML de autoria sairia da caixa de areia que o BFF põe na resposta.
- Teste: `tests/guardian-library-routes.test.ts` (bloco "Experimentar como adulto").

## Bibliotecas do responsável no Família (proposta Família, Etapa 3, 05/12/2026)

`createGuardianLibraryRoutes({session, gateway})` (`routes/activity-player.ts`, ao lado de
`createGuardianPairRoutes`, com o mesmo `guardianAccess`: sem sessão 401, fora da régua do
responsável 403, escrita em sessão de suporte 403 `READ_ONLY_SESSION`): `catalogue.GET`
(`parentPageQuery`, com `libraryId` opcional) → `/members/parents/children/:id/activity-libraries`;
`guide.GET` → `…/activity-libraries/:biblioteca/activities/:atividade/guide`; `suggestions.GET|POST`
→ `…/activity-suggestions`; `withdraw.POST` → `…/activity-suggestions/:id/withdraw`. Ids
conferidos como UUID (senão 404 sem rede), corpos pelos schemas estritos do Core
(`@sistemazero/core/activity-guidance`) e respostas remontadas pelo contrato (divergente = 503).
O player da criança ganhou `suggestions.GET` → `/members/activity-suggestions/mine` (o "Para
fazer"; no Kids, `GET /api/bibliotecas/para-fazer`). Só o Família monta as rotas do responsável. Teste: `tests/guardian-library-routes.test.ts`.


## Login com retorno para caminhos declarados (proposta Família, 04/12/2026)

- `createMemberProxy({ loginReturnPaths })`: fora do Kids, sem sessão, um caminho listado vai a
  `/login?next=<caminho e consulta>` (`loginRedirect`); os demais continuam em `/login` sem
  retorno. Quem lê o `next` é o app, com validação própria (no Família, `safeLoginNext`, que só
  aceita `/conta/assinar`). Teste: `tests/proxy-login-return.test.ts`.
- `replaceSessionLogin` (gravar os cookies a partir de tokens já emitidos) agora é exportado em
  `@sistemazero/member-shell/routes/session-login`; o "Criar a conta" do Família usa.

## Pausa mensal da família (proposta Família, 04/12/2026)

`payments.pauseMySubscription(id, reminderDays)` → `POST /payments/my/subscriptions/:id/pause`;
rota `paymentsMySubscriptionPause.POST` (UUID, corpo estrito `{reminderDays: 30|60}` até 1 KB). A
guarda é `requireOwnBillingSession` (a da troca de cartão): suporte em qualquer modo e sessão da
criança não pausam. `MySubscriptionView.pause?` (`SubscriptionPauseView`, opcional: payments
antigo). Teste: `tests/subscription-pause-routes.test.ts`.

## Mural "Da minha família" (proposta Família 1.8, 04/12/2026)

Cliente do hub (`src/server/clients.ts`): `familyShowcaseReadonly()` → `GET /hub/showcase/family`
(`gatewayFetchReadonly`, Server Components; o corpo é conferido pela tela com o
`FamilyShowcaseViewSchema`). Só o Família usa.

## Trilhas editoriais publicadas (proposta Família, Etapa 3, 05/12/2026)

⚠️ **Histórico (07/12/2026, trilhas por faixa, lote FE):** a vitrine `GET /members/tracks`, o `listPublishedTracksReadonly` e o `publishedTrackListSchema` saíram; as trilhas vêm de `bandTracksReadonly` (as trilhas por faixa). O texto abaixo descreve o que existia.

Cliente do members (`src/server/clients.ts`): `listPublishedTracksReadonly()` →
`GET /members/tracks?audience=<público do app>` (`gatewayFetchReadonly`, Server Components). O
corpo é conferido com `publishedTrackListSchema` (`@sistemazero/core/editorial`); status diferente
de 200 ou corpo fora do contrato = `null` (a tela esconde as trilhas e segue). O público vem da
configuração do app, nunca do navegador. Hoje só o Família lê; o Kids ainda não mostra trilhas.

## Minha lista (proposta Família 1.8, 04/12/2026)

Cliente do members (`src/server/clients.ts`): `listSavedCoursesReadonly()` (Server Components, sem
refresh), `listSavedCourses()`, `saveCourse(slug)` (PUT sem corpo) e `unsaveCourse(slug)` (DELETE),
tipados com `SavedCourseView`/`SaveCourseResponse`/`UnsaveCourseResponse` do core. Rotas da fábrica:
`savedCourses: { GET }` e `savedCourse: { PUT, DELETE }` (ctx `{ params: Promise<{ slug }> }`), as
escritas com `requireWritableSession` como a classificação. Guardar não matricula. Os `route.ts`
dos apps (`/api/members/courses/saved`, `/api/members/courses/[slug]/saved`) são de cada app
(o Família já tem os dois). Teste:
`tests/saved-courses-routes.test.ts`.

## Corte da área dos pais do Kids, camada 3 (06/12/2026)

O tipo de sessão adulta do Kids (`kids.parent`, portador `kids_parent`) saiu do Core, e com ele:
- `studyPrepare.POST` não encerra mais sessão parental (responde `{ ok: true }`, sem `sessionEnded`);
- `readParentSession`/`parentSessionOf` só portam a sessão regular do Família;
- `kidsMayUseBff` só conhece a criança (o responsável não usa o BFF do Kids);
- `requireUploadSession` perdeu a opção `parentCourseDownload`; `learningCourseDeliveryActor` não monta
  mais o ator `parent_account`; no público `kids` a conta de compra (`routes/commerce.ts`) é sempre nula;
- apagados: `routes/family-plans.ts` (troca e cancelamento de plano no Kids), `server/family-plans.ts`
  (`readFamilyPlanOptions`) e `routes/guardian-signup.ts`. `shell.familyPlans` é só
  `createFamilyPlanAccountReads`. As seções abaixo que descrevem esses arquivos são histórico.
- Fica para a etapa 3b: o ator `parent_account` no Core e os ramos `x-auth-kids-context: parent` nos
  serviços (members, arquipelago-api), que o Gateway não manda mais.

## O que subiu do Kids com a área dos pais (04/12/2026, proposta Família 1.6)

A área dos pais mudou para o Família (CLAUDE.md de lá); o que os DOIS apps usam subiu para cá.
- `server/parent-gate.ts` (`createParentGates(session).requireParentAccount`): o portão das rotas
  finas de responsável nos dois apps (sem sessão 401; suporte 403 `IMPERSONATION_FORBIDDEN`; fora da
  régua `readParentSession` 403 `PARENT_SESSION_REQUIRED`).
- `routes/session-step-up.ts` (`createSessionStepUpRoutes`, export `./routes/session-step-up`): o
  "confirmar a identidade" da sessão regular do Família (senha OU código, `strict`) →
  `POST /auth/session/step-up[/request]`. O Auth devolve só o access novo da mesma família
  (`AuthSessionAccessToken`, sem `refreshToken`) e a rota regrava só ele (`setAccessCookie`).
  ⚠️ Até 08/12/2026 ela exigia `refreshToken` e toda confirmação certa virava 503: nenhuma ação
  com login recente funcionava no Família (excluir criança, código de aparelho...). Teste
  `tests/session-step-up-routes.test.ts`. A prova vai por `gatewayFetchOnce` (uma vez, sem
  refresh-on-401: com o `gatewayFetch` cada senha/código errado contava duas vezes e um refresh
  recusado deslogava; o access perto de vencer é renovado antes, sem a prova; teste em
  `tests/gateway-hmac.test.ts`). Recusa suporte, perfil, Kids e sessão sem `regularSessionId`.
- `lib/study-request.ts` (cliente de `/api/study/*`, `/api/familia/*` e `/api/parents/*` com
  `sessionFetch` e frase própria por código; `CONNECTION_MESSAGE`), `lib/study-access.ts`
  (`requestedStudyDestination`, o `?aluno=` das duas áreas), `lib/profile-allowance.ts`
  (`resolveProfileAllowance`, `canAddProfile`; teste `tests/profile-allowance.test.ts`),
  `lib/kids-links.ts` (oferta, embaixadores, Política de Privacidade do Kids e UTM),
  `lib/level-info.ts`, `lib/guardian-invitation-link.ts` (o link do convite de responsável, segredo
  só no `#token=` e no `sessionStorage` por 1 h) e `creatorChecklistItems`
  (`lib/creator-journey-presentation.ts`).
- Componentes: `components/document-session-boundary.tsx` (a aba aberta com outra sessão para de
  gravar; textos e destino de cada app), `components/family/guardian-ui.tsx` (permissões, frases
  de erro e lista; o botão vem de `actionClassName`) e `components/creator/game-card-dialog.tsx`
  (`GameCardDialog`, com a logo do app em `brand` e o link absoluto do jogo).
- `server/clients.ts`: `members.listChildAvatarsReadonly(ids)` (`audience: 'kids'`), as fotos do
  Resumo da família.

## O responsável nos dois portadores (04/12/2026, proposta Família 1.6)

`lib/parent-session.ts` é a régua ÚNICA do BFF para "quem é o responsável": `readParentSession(user,
{allowSupport?})` aplica o `resolveGuardianSessionCarrier` do core (Kids `parent` OU a sessão
regular do Família, `user.regularSessionId`; nunca os dois; perfil, conta inativa e, sem
`allowSupport`, suporte nunca portam) e confere UUIDs (`unauthorized` → 401, o resto → 403).
`parentSessionOf` é o atalho e `documentMatchesParentSession` compara o `x-sz-session` do documento
com o `sessionId` do portador (Kids: `kids.sessionId`; Família: o `sid`).
- Usam a régua: `routes/parent-document-session.ts` (`readParentDocumentSession`),
  `currentParentProfile` (`routes/index.ts`), `server/parent-learner-directory.ts`,
  `routes/studio-openrouter.ts` e `routes/study-access.ts` (escrita exige o documento).
- Subiram do Kids (`git mv`) para o Família poder montar: `routes/support-routing.ts`
  (`createChildHelpRoutes`, `createGuardianHelpRoutes`), `routes/family-scholarships.ts` e
  `routes/activity-player.ts` (`createActivityPlayerRoutes`, `createGuardianPairRoutes`), exportados
  em `./routes/*`. A ajuda e a dupla usam `allowSupport` (leitura com `act`; escrita recusada);
  as bolsas não. O Kids compõe com as dependências dele (`server/support-routing.ts` etc.).
- ⚠️ Fixture de teste de responsável precisa de `id` e `sessionId` UUID: id torto vira 401.
- Testes: `tests/parent-session.test.ts`, o caso "sessão regular do Família" em
  `tests/parent-learner-directory-route.test.ts` e, no Kids, `family-scholarships.test.tsx`.

## Sem telas de instituição (proposta Família, 03/12/2026)

Decisão da dona (fonte: `docs/propostas/sistema-zero-familia-2026-12-03/index.html`): não existe mais
o produto de instituições. A futura "Escola" será um sistema próprio, feito depois.
- **Saiu daqui:** o BFF e as leituras da área das instituições (`routes/institution-space.ts`,
  `server/institution-space.ts`, `lib/institution-space.ts`, `shell.institutionSpace`), o BFF da
  inscrição pelo código (`routes/institution-enrollment.ts`, `lib/institution-enrollment.ts`, com o
  cadastro, o aceite da cortesia e a autorização do mural) e as leituras institucionais
  (`readInstitutionCode`, `readEnrollmentOptions`, `readEnrollment`, `listEnrollments`,
  `readEnrollmentFollowUp`, `readChildPlans`), o `parentCodeSubmit` ("Tenho um código"), a origem
  `institution-enrollment` e o lugar `pais-codigo` do mini checkout (com o `manageLabel` do "já
  tem"), o `/api/codigo/*` da política do BFF e o `loginReturnPrefixes` do `createMemberProxy`.
- **Mudou de nome:** `server/institution-enrollments.ts` virou `server/family-plan-reads.ts`
  (`createFamilyPlanAccountReads`: `readFamilyPlan`, `readCodePlanOffers`, `readCommunityOffer`),
  exposto junto do `readFamilyPlanOptions` em `shell.familyPlans`. `ServiceRead<T>` mora em
  `server/family-plans.ts` e `upstreamError` em `lib/family-plans.ts`. Teste:
  `tests/family-plan-reads.test.ts`.
- **A origem `institution-enrollment` continua no `CommerceOriginSchema` do core:** o `commerce`
  responde 404 "Esta oferta não está disponível neste local." antes de recuperar compra, ler
  serviço ou ir ao funil, nos dois públicos (teste em `tests/commerce-routes.test.ts`).
- **Fica parado, sem tela:** o serviço `packages/institutions`, os contratos de
  `@sistemazero/core/institutions`, as rotas de instituição da borda, os vínculos do Auth (a claim
  `inst` em `SessionUser.institutions`) e os murais de instituição do Hub (todo espaço de
  instituição responde "indisponível").
- **Fica como está** o encanamento genérico dos murais, que hoje resolve só no Mural dos Criadores:
  `lib/kids-walls.ts`, `hubMyWalls` e o `grade`/`mine` do `hubChannelThreads` em `routes/hub.ts`, o
  `wall` e o `moveShowcase` de `routes/studio.ts` e o `useStudioShare(..., wallsEnabled)`. A Conta,
  os Planos e o plano pelo código seguem (o comércio é revisto numa etapa posterior).

## Avisos sem relatos protegidos (03/12/2026)

`HubMyModerationView` exige reportsState=protected_hold e reports vazio. `ModerationNotices` recusa resposta antiga que contenha relatos e mostra somente remoções próprias, motivos públicos e recursos. Não exibe desfecho/texto/contagem de denúncias nem botão por mera existência de relato. O estado é genérico do serviço legado; não revela situação individual.
## Player de atividades (P1-11, 03/12/2026)

- `components/activity-library/`: `activity-player.tsx` e `atividade/` (etapas, estados, faltas, concluir),
  `activity-player-api.tsx` (cliente do BFF; `.tsx` por causa do export `./components/*`) e
  `activity-studio-workspace.tsx` (Estúdio real com persistência pelo BFF e revisão esperada;
  player isolado no jogar). Sem XP, posto ou ranking na tela. Pinta, Molda e Pensa ainda não
  abrem (aviso na etapa).

## Ajuda roteada e canal do atendimento (P1-14, 02/12/2026)

`LessonPlayerContextValue.helpRouting`: o "Preciso de ajuda" da aula vai a
`/api/members/help-requests` com a origem `lesson_section` (estado "guardado" quando o servidor
segura o pedido). Sem a flag, o caminho antigo `section-help` segue idêntico. O
`CustomerHelpdeskPortal` tem a escolha do canal (`purpose`) e o BFF do atendimento a repassa.
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## action-check com operationId (02/12/2026, P1-02 etapa 2 E0)

O BFF 'action-check' aceita só {revision, operationId} (estrito). SectionPlatformAction
sorteia o id por conferência (chave aula:parte:revisão), REPETE o mesmo id só quando
nenhuma resposta chegou (falha de rede) e zera depois de qualquer resposta (sucesso ou
erro com status). Testes: learning-routes.test.ts e section-platform-action.test.ts
(fixture happy-dom em processo próprio).

## Regularização etária e escopo de paletas (02/12/2026)

routes/parent-age-declaration é BFF privado principal-only; sessão própria do
documento/CSRF/8KiB, resposta/alvo/nonce/versão correlacionados. Não encaminha
autoridade etária, cadastro alternativo ou notas administrativas. Recibo histórico
não é qualificação. 404 desconhecido é503; PROFILE_NOT_FOUND conhecido recusa.
NovoBFF6/48 e regressão parental34/254; guia regularizacao-etaria-parental.md.

Molda só cria espelho Pinta com viewerId e PintaAccountScope qualificado; ausência
de escopo é local-only, nunca downgrade à API de paletas legada. A nuvem Molda
permanece independente. Fixture com GETCAS retido, troca de escopo e promises
reais reproduziu RED do GETlegado; correção preserva paleta local e modelo.

## Transporte parental de relatório e dashboard (02/12/2026)

parent-report-source compartilha sessão do documento, cancelamento, prazo e
falhas entre parent-course-progress e parent-dashboard. lib/parent-report-source
também classifica no SSR readonly: ausência conhecida/pending/unavailable não
viram relatório vazio. DashboardReader só envia cookies pelo Gateway readonly;
Members/Auth atestam a sessão/permissão real. Sem ator do chamador/cacheglobal.
CoreSchemas conferem alvo/privacidade/estados/recortes. Shims Kids usam [id]
existente, factories params.id (HTTP Members continua :profileId), evitando o
conflito Next detectado no CI. BFFSSR+curso12/89. UI/048003 continuam pendentes.

## Diretório parental preparado (02/12/2026)

Factory routes/parent-learner-directory e leitor SSR server/parent-learner-directory
mantêm a união Core, sessão parental própria e respostas privadas/no-store. BFF
exige SID do documento; SSR usa cookies atuais e Gateway readonly. Coletor puro
percorre páginas até null ou falha integralmente, sem cache global nem truncamento.
404 desconhecido não é família vazia/legado. SessionUnavailableError extraída para
lib/session-errors e reexportada pelo módulo original: mesma classe; borda parental
traduz somente essa falha em503 e preserva abortos/erros inesperados. SSR+BFF15/87,
regressão parental75/481. Shim Kids preparado; páginas/progresso/048003 ainda abertos.

## Quarto: montar o quarto (01/12/2026)

Proposta aprovada "Montar o quarto" (https://claude.ai/artifact/BQjvY3KHCGJxvEVcws6Enu), depois do
teste de uma criança (mover ruim, altura sem jeito, enfeites pequenos demais, troféu fora da vitrine
e repetido). Só a pele Kids ganhou os gestos; a adulta segue com o dela e recebe só o que é do core
(encaixe pela base, vários por tampo, troféu único). Regras de onde a peça cai: CLAUDE.md do core.
- **Arrastar** (`grab`, pelo `onGrab` da peça compartilhada): apertar numa peça e passar de 6 px
  abre a sessão `placing` com `moving` e `drag`; a câmera fica parada, o fantasma segue o alvo
  (`moradaPlaceTarget`: chão, tampo ou parede) e soltar confirma no lugar válido ou desiste com o
  motivo perto do ponteiro (`dropNotice`). O arraste inteiro é UM passo do desfazer. Toque simples
  continua escolhendo; arrastar o vazio continua girando a vista.
- **Em cima**: com peça na mão, as placas dos tampos (`MoradaDropTargets` de `avatar-quarto/morada/
  editor`) acendem; "Em cima…" tem miniaturas e põe no primeiro lugar livre (`moradaFreeSpot`);
  "Descer" procura chão em anéis de 0,5 m (`moradaFloorSpotNear`). Filho de tampo anda de 5 cm.
- **Altura** (só parede e teto, `moradaHeightAdjustable`): "Mais alto"/"Mais baixo" na barra da
  peça, PageUp/PageDown, a alça e a linha com a sombra. `withMoradaHeight` arredonda o CENTRO a
  10 cm (sem `toFixed`: arredondar a posição tirava 0,2 mm do passo). Peça de chão não tem altura.
- **Pequeno**: `ROOM_ZOOM_MAX` 8, lupa (`ROOM_FOCUS_ZOOM` 4, pedido `focus` com `target`) na peça
  pequena (< 30 cm) escolhida ou posta, o zoom dos botões mira a escolhida, anel com o nome e o
  toque perto (`nearestSmallMoradaPiece`, até 16 px) no `onPointerMissed`.
- **Loja**: selo P/M/G com cm (`moradaSize`), miniatura em escala por classe sobre a linha de base,
  filtros (`MORADA_SHOP_FILTERS`), miudezas fora (`hiddenFromKidsShop`, menos as que já são dela),
  abas pelo `moradaTrayTab` do core.
- **Troféus** (`trophyTileState`): "No quarto ✓" escolhe e foca; "Está em outro cômodo" desligado;
  sem Duplicar; tocar põe na próxima vaga da vitrine (`nextTrophyPlacement`), e sem vitrine ela vem
  primeiro (`pendingTrophy`, com recado).
- **Guia**: três cartões do Zappy (`ROOM_GUIDE_TEXT`), cada um sai com o gesto, "Pular", lembrado
  em `sz:quarto:guia` (try/catch). `SONS.encaixe` ao pousar (respeita o som) e o pulinho (`bounce`).
- QA: `qa/room-client.tsx` liga `__moradaQAEnabled` (a cena expõe `__moradaQA = {project, zoom}`) e
  `qa/room-serve.ts` ganhou `POST /__qa/state {house?, owned?}`. Teste no navegador:
  `community-kids/scripts/room-edit-smoke.ts`. Lógica pura: `tests/morada-editor.test.ts`.

## P1-02 — consumidor de autoedição integrado (30/11/2026)

`routes/learner-profile.ts` prepara o BFF próprio do aluno com docsession, origem,
corpo estrito e recibo correlacionado. SessionUnavailableError vira503; outros erros
inesperados são relançados. Não consulta propriedade financeira. Só apelido renova
claim com afterMutation:true. `shell.routes.learnerProfile` está composto com sessão,
gatewayFetch e refresh reais; shim GET/PATCH /api/study/profile só no Kids. Shell
adulto404. BFF34/187 passou incluindo composiçãoJWT/docSID. A onda automática atual
verifica Gateway/Auth antes do aplicativo; não liberar por seletor manual que omita
produtor compatível. Não confundir push com rollout. Ver runbook autoedicao-estudo.md.


## Certificado v3: carga horária, empresa e ministrante (30/11/2026)

Proposta aprovada no Canvas (https://claude.ai/artifact/KgEuLQmA4iunrKCwzbkAY5). Nada muda de lugar no PDF.
- `server/certificate-pdf.ts`: a linha da data vira "Concluído em DD/MM/AAAA · Carga horária de N horas"
  (`completionLine`; sem carga, a de sempre); o nome do curso dentro da `coursePhrase` sai em negrito
  (`coursePhraseParts`); embaixo do nome de cada assinatura, as linhas do papel
  (`certificateSignatureCaption` do core: empresa = "Pela <razão social>" e "CNPJ …"; ministrante =
  "Ministrante · <formação>" e o registro), 7,5 pt. No layout sem imagem, a carga vai na linha do "Emitido em".
- `routes/certificate.ts`: `CERTIFICATE_LAYOUT_VERSION = 3` e `certificatePdfKey(id, {workloadHours, config})`
  = `certificates/<id>.v3.<sha256 16>.pdf`: mudar a carga do curso ou as assinaturas no Admin refaz o PDF
  guardado (os antigos seguem a carga do curso). Desde a revisão da A4 a impressão leva também a base
  da verificação (`verifyBase`, o QR): o PDF sem QR nunca serve o pedido com QR.
- Tipos: `CertificateView.workloadHours?`, `CertificateValidationView.workloadHours?`/`instructor?`
  (opcionais: members antigo), `CertificateSignature.role?`/`credentials?`; `isCertificateBlock` confere os dois.
- As páginas `/validar/[id]` do community e do community-kids mostram carga horária, quem ministrou e
  quem emitiu (`CERTIFICATE_ISSUER`).
- Linhas embaixo do nome que não cabem encolhem (`fitCaptionSize(font, texto, ideal, larguraMáx)`, passos de
  0,25 pt, piso 5 pt): com a imagem, a largura vai até o meio entre as duas colunas (com uma assinatura só,
  `contentW`); sem imagem, 300 pt. O core já recusa linha de formação com mais de 60 caracteres.
- ⚠️ **Decisão da dona (full review, 30/11/2026): os certificados já emitidos ACOMPANHAM as edições do bloco.**
  O PDF e a validação leem a config VIVA do bloco de certificado (ministrante, frase, fundo, assinaturas); só
  nome do aluno, curso, datas e carga gravada são da emissão. É a impressão da config na chave do cache que
  refaz o PDF. Não "congelar" o bloco no certificado sem falar com ela.
- Limitação conhecida: com UMA assinatura só, o nome fica no centro, por cima do mascote da arte (já era assim
  antes da v3). PDFs de chaves antigas ficam órfãos no R2 a cada edição: custo aceito (são poucos KB).
- Teste: `tests/certificate-pdf.test.ts` (bloco "carga horária, empresa e ministrante (v3)", a formação longa
  que encolhe e a chave).

## O mural de cada instituição no BFF e no Compartilhar (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 4.5, 5.3, 12.1 e 15.3). As
rotas do hub e da borda são do agente A (hub, borda); aqui só se repassa e escolhe. Desde
03/12/2026 não há tela de mural de instituição (seção do alto): o que segue é o encanamento
genérico, que resolve no Mural dos Criadores.
- **`lib/kids-walls.ts`** (puro, sem zod): `readWallFromForm(form, fallback)` (ausente/vazio = o
  mural de sempre; fora de `isKidsWallSlug` = `null` → 400), `wallUrl(slug, threadId?)`
  (`/mural-dos-criadores`, `/murais/<instituição>` ou `/<slug>` no adulto), `institutionWallPath`,
  `readMyWallsView` (a resposta de `GET /hub/my-walls` conferida mural a mural; `creators` fora do
  vocabulário = `null`), `institutionWallsOf` e `shareWallsOf` (só `canPublish`, nome
  `wallNavLabel`, quem vê `wallShareAudience`, padrão do hub ou `defaultWallSlug`).
- **`routes/studio.ts`** (4.5): os dois publish leem `wall` SÓ no Kids (`wallOf`; no adulto o campo é
  ignorado) e mandam o slug como `spaceSlug` ao `prepare`, ao `update` e à finalização. Com
  `existing.wall.slug` diferente do escolhido (`needsMove`; hub de antes sem `wall` nunca troca),
  `updateExistingPublication({move: true, postText})` faz, NESTA ordem (revisão do code-review):
  1) tudo o que recusa sem efeito (com o jogo MUDADO: o serviço de versões, `retained`, 503 "Atualizar
  o jogo publicado ainda não está disponível neste ambiente.", e o tipo do jogo, 409
  `SHOWCASE_KIND_CHANGED`); 2) a revisão do jogo (`publishRevision`, só com o jogo mudado); 3)
  `hub.moveShowcase` (recusa passa com o código e a frase, `showcaseFailureBody`); 4) a capa e o
  update do post. Com o jogo IGUAL não há `SHOWCASE_UNCHANGED` nem revisão, e o update do hub só vai
  quando a descrição, o título (Estúdio livre) ou a capa mudaram em relação ao post
  (`existing.thread`). Resposta `{…, updated: true, moved: true, muralUrl}`. ⚠️ Falha DEPOIS de
  mover (update recusado ou rede) nunca vira erro: 200 com `moved: true` e
  `notice` ("Seu jogo mudou de mural, mas a descrição e a capa novas não entraram agora. Tente de
  novo mais tarde."), e a capa enviada é retirada. O Estúdio livre não manda `challengeKey` fora do
  Mural dos Criadores. Todo
  `muralUrl` (finalizado, criado, atualizado, status) sai de `wallUrl`; o `status` devolve `wall`
  (o slug do `showcaseSource`, `null` com o hub de antes). O `hubShowcase` antigo fica só com o
  Mural dos Criadores (nenhum cliente o chama).
- **`routes/hub.ts`:** `hubMyWalls` (GET `/api/hub/my-walls`; no adulto, 404 sem ir ao hub) e
  `hubChannelThreads` repassa `grade` (vocabulário do core) e `mine=1`; outro valor = 400 sem ir ao
  hub.
- **`server/clients.ts`:** `hub.myWalls()`, `hub.myWallsReadonly()` (`React.cache`, prazo de 1,5 s
  como a entrada do Arquipélago), `hub.moveShowcase({playId, spaceSlug})`, `listThreads` com
  `grade`/`mine`, `wall?` no `existing` do `prepare` e no `showcaseSource`. ⚠️ Não há client
  `institutions`.
- **Compartilhar:** `createStudioShareWalls()` (`lib/studio-publication-adapter.ts`, lê
  `/api/hub/my-walls` e LANÇA na falha: o diálogo cai no de sempre) e `createStudioShareStatus` lê
  `wall`. `useStudioShare(challenge, ai, wallsEnabled)`: o terceiro argumento liga os murais (o
  `studio-full-client` e o `studio-pro-client` passam `audience === 'kids'`). O bloco Estúdio da aula
  passa `walls` pela `LessonPlayerContextValue.shareWalls?` (só o player do Kids). Os dois mandam
  `form.set('wall', wall)` só quando o diálogo escolheu, e repassam `moved` e `notice` (string não
  vazia; o `ShareDialog` mostra o aviso na tela de sucesso).
- **Avisos da equipe:** `MyModeratedView.removedBy?` (`HubMyModerationView.removed[]`) e
  `removedByText` (`wallRemovedByPhrase` do core: "A escola tirou do ar."...); a instituição sem
  motivo não mostra o "A equipe não escreveu um motivo.". A leitura confere a forma
  (`isModerationView`): resposta torta = o botão some (antes quebrava o Clube).
- `lib/types.ts`: `HubSpaceView.wall?`/`lockReason?: 'parent'`, `authorGrade?` nos tópicos e nos
  comentários. `lib/kids-bff-policy.ts` não mudou (`/api/hub/*` da criança).
- Testes: `tests/studio-wall-publish.test.ts` (sem `wall` o pedido de hoje, aula e Estúdio livre;
  escola sem a tag do desafio; `wall` torto 400; adulto ignora; a troca com o jogo e o texto iguais
  move sem `SHOWCASE_UNCHANGED` nem update; com a descrição e a capa novas (aula) ou o título novo
  (Estúdio livre), o update vai ao mural novo depois do move; o jogo mudado sem o serviço de versões
  não move nada (503); o update que falha depois de mover responde `moved` com o `notice`; recusa
  do move; o `status` com `wall`), `tests/hub-my-walls-routes.test.ts`, `tests/kids-walls.test.ts` e a
  rota dos murais em `tests/kids-bff-policy.test.ts`. A tela dos avisos é testada no Kids
  (`tests/moderation-notices.test.tsx`).

## A cortesia nos Planos (29/11/2026, Famílias e Escolas, lote 16)

O aceite do plano de cortesia (o BFF da inscrição) saiu em 03/12/2026 (seção do alto). Ficou o que a
Conta e a tela Planos leem:
- `isFamilyPlanOptionsView` (`lib/family-plans.ts`): o `manual` precisa do `sku` e, quando traz
  `courtesy`, do `accessUntil` em data ISO (a cortesia na tela Planos, regra adotada 54).
- `readFamilyPlan` (`server/family-plan-reads.ts`) passa a `origin` de cada matrícula do
  `/members/commerce/access` ao `activeFamilyPlan` do core (members antigo = `null`): a cortesia
  conta como plano pelo código pela oferta; a matrícula da instituição sem oferta nunca é a
  Comunidade (lote 29).
- Testes: `tests/family-plan-reads.test.ts` e `tests/family-plans-routes.test.ts`.

## Bloco de aula do MOLDA (`molda`, 29/11/2026)

O irmão do bloco `pinta` para modelagem 3D (core `molda-block.ts`, members `molda-submission`,
pacote `@sistemazero/molda/lesson`). `MoldaBlockView` (`components/molda/molda-block.tsx`, ligado no
`lesson-blocks.tsx` e no `lesson-ui/blocks.tsx` com o chip "Modele") monta o `<MoldaLesson>` carregado
sob demanda (`molda-loader.ts`: three e a oficina só baixam com o bloco na tela).
- **Ordem da semente**: o banco do bloco (`moldaLessonNamespace` = `aula-<bloco>-<perfil>`, a
  identidade `moldaLessonDocumentId` = `aula-<bloco>`, estável) vence tudo (semeadura condicional do
  pacote); banco vazio → a entrega (`GET …/molda-submission`, com a identidade do bloco) → o começo
  do professor (`createLessonSceneDocument`). Pura em `lib/molda-lesson.ts`
  (`resolveMoldaLessonSeed`).
- **Rascunho na conta** (`lesson-molda-draft.ts`, molde do Pinta, tool `lesson-molda`, formato 2):
  `prepareMoldaLessonDraft` (a mesma `decideLessonDraftSeed`), produtor, "Outra versão"
  (`<namespace>-outra`) e conflito. O banco é lido/gravado por `readLessonSceneDraft`/
  `replaceLessonSceneDraft` do pacote. ⚠️ Gravar no banco do bloco SÓ com a oficina desmontada
  (`comOficinaParada`: flush, desmonta, grava, remonta), senão o salvamento dela vira conflito.
  Com edição que o armazenamento não confirmou ela NÃO para (`OficinaNaoSalvouError`): a troca
  pela "outra" mostra `molda.naoSalvou`; o conflito do primeiro contato guarda a da conta como a
  "outra" e avisa `molda.contaFicouNaOutra`. A pausa é um CONTADOR (`pausasRef`): duas gravações
  que se cruzam só remontam quando a última termina. Conflito durante o ENVIO (`enviandoRef`) não
  troca o modelo da tela: a da conta fica como a "outra". Depois de um `opened` (e da troca), o
  `currentFingerprint` relê o banco ("mudou depois do envio" compara com o modelo aberto).
- **Oficina aberta ou não (`lerOficina`)**: antes de abrir, o `getDocument` do `<MoldaLesson>`
  devolve o documento INICIAL (com banco cheio, o começo do professor) e o `flush` dá `null`. O
  bloco só confia no `flush`; sem ele, tela igual à semente = "fechada" (a verdade é o banco do
  bloco) e tela diferente = edição recusada. `save` com a oficina fechada não falha; o
  `matchesSubmission` fechado compara o BANCO com o envio, nunca a semente. (Um `isOpen()` no
  handle do pacote tiraria a heurística.) O Esc do modo expandido ignora `defaultPrevented` e o
  que nasce dentro de `[data-molda-lesson]`.
- **Modelo guardado que não abre** (`onUnreadableDraft` do `<MoldaLesson>`, que mostra o recado
  dele): o bloco mostra "Começar de novo" (com `'unsupported'`, versão mais nova do Molda, antes o
  "Atualizar" da página, e o diálogo diz para atualizar primeiro). Confirmado: com a oficina parada,
  `replaceLessonSceneDraft(namespace, createLessonSceneDocument({start, modelName, id}), {force:
  true})` e remonta com `key` nova (`geracao`). Copy `molda.comecarDeNovo*`.
  `LessonDraftCloud.molda` é OPCIONAL (o coordenador tolera a falta); o Kids cria a fila em
  `lesson-draft-transport.ts`. `LessonDraftTool` = `studio | pinta | molda`.
- **Envio** (`prepareMoldaSubmission`): `handle.flush()` (`null` = não envia, `molda.naoSalvou`),
  JSON ≤ `MOLDA_LESSON_JSON_MAX_CHARS` (1,8 M) e, só com `artSlot`, o GLB ≤
  `MOLDA_LESSON_GLB_MAX_BYTES` (600 KB, porque ele vai para o projeto do Estúdio da aula seguinte;
  o codificador que não fez o GLB, `'failed'`, também recusa, com `molda.naoVirouArquivo`: o modelo
  nunca abriria no Estúdio; só a medida que LANÇA, passageira, deixa seguir),
  medido por `lib/molda-lesson-glb.ts` (o `exportLoadedSceneForStudio` do "Trazer do Molda", com o
  aceite automático do `needs-review` pelo token). Corpo `{scene, message?, messageSpoken?,
  fingerprint}` (`moldaContentFingerprint`, import direto de
  `@sistemazero/core/creations/molda-content-fingerprint`). Recusa `VALIDATION_ERROR` mostra a frase do members só
  quando ela fala com a criança (`^O modelo passou`/`^Atualize a página`); o resto vira `molda.recusado`.
- **Sem a trava da Jornada** (`toolAccess`): a faixa é a do professor (`allowTools`).
- **Vaga de arte 3D**: `ArtSlotView.assetKind`; `loadLessonArt` converte `model3d` com
  `convertMoldaScene` (GLB no navegador, nos tetos acima) e liga `failedModel`: `'temporary'`
  (leitura/worker falhou → `copy.estudio.modeloNaoVeio`, "abra de novo") ou `'permanent'` (o
  modelo nunca vira GLB: documento que não abre, teto, codificador; ou o `onTooBig` do modelo →
  `copy.estudio.modeloNaoServe`, "envie um modelo menor ou novo na aula do Molda"); `applyLessonArt` grava `kind: 'model3d'` (`originalFileName`
  `<vaga>.glb`) e `same()` compara o tipo; arquivo de outro tipo com o mesmo nome fica de fora.
- BFF `moldaSubmit`/`moldaSubmissionGet` (clients `submitMoldaModel`/`getOwnMoldaSubmission`),
  atalhos `route.ts` nos dois apps; `ehEditorDeSecao`/`isExperimentBlock` contam o Molda; a `Tool`
  das criações ganhou `lesson-molda`.
- Testes: `tests/molda-lesson.test.ts`, `tests/molda-submission-routes.test.ts`,
  `tests/molda-block.test.ts` (fixture `tests/fixtures/molda-block.fixture.tsx`, Molda falso),
  `lesson-split.test.ts`; no Kids, o bloco Molda de `lesson-draft-cloud.test.ts` e, no navegador,
  o terceiro caso do `e2e:art-slots` (oficina real, envio, GLB pelo worker na aula seguinte e o
  objetivo de execução no executor). Medida com o
  codificador real: ~100 bytes de GLB por triângulo sem pintura (a "árvore", 784 triângulos, dá 86
  KB), então o teto de 600 KB chega perto de 5 a 6 mil triângulos.

## Conta e Planos: as origens novas, o valor da troca e o BFF (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seções 4, 6, 8.9, 9 e 11.3). Só a
área dos pais do Kids: no app adulto as origens novas e as rotas respondem 404. Quem cota, trava e
recusa é o funil (`plan-options`, `plan-change` e as guardas das origens); aqui só se repassa.
- **Mini checkout (`routes/commerce.ts`):** ⚠️ desde a camada 3b do corte (07/12/2026) as origens
  `family-plan` e `extra-profile` (e o lugar `pais-planos`) saíram do BFF: a tela Planos era só do
  Kids. Continuam no contrato do core e no funil, mas o BFF as recusa com 404 antes até do
  `recover`, como a `institution-enrollment` (`isSellableOrigin`). `lib/family-plans.ts` ficou só
  com `readPlanChange` (o `planChange` que o funil ainda devolve) e `upstreamError`.
  `commerceActorOf(user, audience)` (exportado) monta a conta que o funil recebe.
- **Painel (`commerce-panel.tsx`, `purchase-form.tsx`):** `PurchaseView.planChange?`
  (`FamilyPlanCheckoutChange`, lido por `readPlanChange` de `lib/family-plans.ts`). Com ele o
  resumo diz "Hoje" (a primeira cobrança), "Com desconto de R$ Y do seu plano atual." e "Depois: R$
  Z por mês, a partir de <dia>"; o Pix sai (troca na hora é no cartão), o cupom também, o botão é
  "Assinar e pagar R$ X hoje" (`planChangePayButtonText`) e o pagamento manda `expectedPriceCents =
  firstChargeCents`. `PLAN_CHANGE_STALE` recarrega como o `OFFER_CHANGED`. `CommerceNextStep.title`:
  com ele, o "Pronto" é inteiro da página (título, `text` e o botão, sem os passos da Comunidade).
  `longDayText` (`commerce-copy.ts`): "3 de outubro", com o ano só quando não é o de hoje.
  `onRefused(error)` (opcional): o painel avisa a página da recusa com código no `inspect` e no
  `pay` (a tela Planos usa para o `EXTRA_PROFILE_SLOT_TAKEN`), e continua mostrando a frase.
  `ApiError.details` (`lib/api.ts`): os detalhes do envelope quando vêm como objeto (`nextSlot`,
  `changeId`, `reason`, `mode`).
- **BFF (`routes/family-plans.ts`):** `familyPlanOptions` (GET → funil `plan-options`; a sessão de
  suporte LÊ), `familyPlanChange` (POST `{op: schedule|retarget|cancel, …}` → funil `plan-change`),
  `familyPlanCancel` (POST `{extraProfiles}`: relê o `plan-options` para achar os ids, nunca aceita
  id do navegador; com uma troca em andamento (`openChange` `paying` ou `scheduling`) recusa ANTES de
  tudo com 409 `PLAN_CHANGE_BUSY` e `PLAN_CHANGE_IN_PROGRESS_MESSAGE` (cancelar ali deixaria a
  assinatura nova paga e renovando); desiste do pedido guardado `scheduled` e, se isso falhar, para
  sem cancelar nada;
  cancela a assinatura do plano que ainda renova e, marcado, cada perfil extra que renova, pela rota
  de sempre `DELETE /payments/my/subscriptions/:id`; responde `{plan, extras, change}` com
  `canceled|pending|failed|none` por assinatura). O `parentCodeSubmit` ("Tenho um código") saiu em
  03/12/2026. Escrita com
  suporte (qualquer modo) = 403 `SUPPORT_SESSION`. Erros conhecidos do funil (9.3, mais
  `OFFER_UNAVAILABLE` 404, `PAYMENT_METHOD_NOT_ALLOWED`, `EXTRA_PROFILE_SLOT_TAKEN`/`_LIMIT`, o 424
  `PLAN_CHANGE_CANCEL_FAILED` do `schedule`, com `details.changeId`, e os 503
  `CATALOG_`/`PAYMENTS_`/`INSTITUTIONS_UNAVAILABLE`) passam com o status, o código, a frase e os
  `details`; funil antigo (404 sem código conhecido) e o resto viram 503 com "Não conseguimos conferir os
  planos da sua conta agora…". As rotas moram em `/api/parents/*` (a política do BFF já é só do
  responsável).
- **Leitura do servidor (`server/family-plans.ts`, `shell.familyPlans.readFamilyPlanOptions`):**
  `ServiceRead<FamilyPlanOptionsView>` pelo `/auth/me` somente leitura e a chamada assinada (sem
  cookie): serve a Server Component. `lib/family-plans.ts` (sem zod): `isFamilyPlanOptionsView`,
  `isPlanChangeView`, `readPlanChange`, `upstreamError` e as frases `FAMILY_PLAN_READ_FAILED` e
  `SUPPORT_SESSION_MESSAGE`. As leituras diretas (`readFamilyPlan`, `readCodePlanOffers`,
  `readCommunityOffer`) moram em `server/family-plan-reads.ts`, também em `shell.familyPlans`.
- `lib/subscription-card.ts`: `MySubscriptionView.billing.paidCycle?` (opcional: payments antigo).
  `SubscriptionCardUpdate` ganhou `label` ("Trocar o cartão" na Conta do Kids).
- Testes: `tests/family-plans-routes.test.ts`, bloco do lote 15 em `tests/commerce-routes.test.ts` e
  três casos na fixture `tests/fixtures/commerce-card.fixture.tsx` (23 casos; a Efí de mentira é
  dela, num processo próprio).

## LG07 — entrega da casca canônica no host (29/11/2026)

lib/studio-classic-shell-host.ts é utilitário puro do HOST, sem React/Next/server-only. Usa
buildClassicShellPage e classicShellUrlFromEnv do Core, que permanecem inalterados no perfil
imutável do executor. classicShellUrlForHost escolhe o Worker para Chromium/Firefox e o mesmo
caminho público /v1/classic-shell/1.html na própria origem para WebKit (também iOS). Não
duplicar o script nem regenerar imagem Python por configuração do host. Header factory
somente na regra exata de Next; a rota fina é pública, fora das APIs de conta, sem ler sessão,
projeto ou corpo. GET/HEAD apenas, 404 desligada, origem pública TLS estrita. O jogo permanece
opaco; URLs autorais continuam em outro site. Testes: studio-classic-shell-host.test.ts e
classic-shell-csp.test.ts dos apps; aceite real publicado obrigatório.


## O plano da família e as ofertas do catálogo (leituras do servidor)

Vieram da inscrição pelo código (lote 14, 29/11/2026), cujo BFF, origem de checkout e telas saíram
em 03/12/2026 (seção do alto). Ficaram, em `server/family-plan-reads.ts` (`shell.familyPlans`):
- `readFamilyPlan` (`/members/commerce/access` + o SKU da oferta de cada matrícula +
  `activeFamilyPlan` do core; sem leitura, `unknown`; ⚠️ todas as matrículas vão ao core com o
  `accessType`: a Comunidade concedida à mão vem sem oferta, com a chave-mestra `all_kids_courses`,
  e conta como o plano completo). Nenhuma tela dos apps a chama hoje.
- `readCodePlanOffers` (a mensal e a irmã pelo `altOffer`) e `readCommunityOffer` (a principal da
  Comunidade Kids, o "R$ 97"): a Conta e a tela Planos do Kids leem o "até N filhos" daqui.
- Só leitura (Server Component). Teste: `tests/family-plan-reads.test.ts`.
- **"Pronto" da assinatura** (`commerce-panel.tsx`): com `next.text` e fora da Comunidade, a frase
  do próximo passo substitui a padrão (fixture `tests/fixtures/commerce-card.fixture.tsx`, 23 casos).

## Mini checkout: grupo de planos, prazo fixo e meio da oferta (29/11/2026, Famílias e Escolas, lote 13)

- **Grupo de planos** (`lib/commerce-eligibility.ts`): com a oferta de um plano da família
  (`familyPlanGroupOf` do core), a conta também não compra se já tem o OUTRO plano: assinatura em
  andamento (`productSku` da oferta da assinatura) ou acesso que não é presente vindo de uma oferta
  de plano (`accessOfferSkus`, o SKU pela oferta da matrícula: a matrícula leva o produto do
  componente do combo). Decisão `{kind: 'manage', reason: 'plan-group'}`; o BFF responde com
  `PLAN_GROUP_MANAGE_MESSAGE` e só lê as ofertas dos acessos quando o alvo é plano (leitura que
  falha = 503, a compra espera). Perfil extra fora do grupo. Trocar de plano é do lote 15.
  Revisão do lote 13: só um produto do grupo DIFERENTE do da oferta conta; o MESMO plano segue a
  decisão de antes (o período seguinte do plano de 6 meses ou da Comunidade anual no Pix).
- **Copy** (`commerce-copy.ts`): compra avulsa de prazo fixo vira "Plano de 6 meses"/"6 meses"
  (`fixedTermLabel`, `planName`, `planShortName`; nunca "a cada null meses"), "Acesso por 6 meses,
  sem renovação · só no Pix" na escolha (`planChoiceNote`), a escolha põe o mais longo primeiro
  (`planMonths`) e aparece quando um dos planos é assinatura (`showPlanChoice`: duas compras avulsas
  ligadas pelo alternador seguem sem ela, como antes; os cursos avulsos também têm prazo fixo). `pixAllowed`/`cardAllowed` respeitam
  `content.paymentMethods`; `paymentMethodNote` ("Aqui o pagamento é só no Pix, à vista.", a frase
  do mensal intacta); `pixNoteText` diz "O acesso abre" fora de curso. O formulário nunca fica com um
  meio que a oferta não aceita. O cartão `community` diz "R$ 69,90 por mês ou 6 meses por R$ 399"
  (`fixedTermPriceText`). Quem recusa de verdade é o funil.
- Testes: blocos do lote 13 em `tests/commerce-eligibility.test.ts`,
  `tests/commerce-purchase-form.test.tsx`, `tests/commerce-routes.test.ts` e na fixture
  `tests/fixtures/commerce-card.fixture.tsx` (18 casos).

## O placar geral fora do acesso da conta (29/11/2026, Famílias e Escolas, lote 12)

`lib/scoreboard.ts`: `readScoreboard(res)` lê a resposta do `getRankingReadonly`/`getLeagueReadonly`
(e do `getRanking`) em `ok` (200), `not-in-plan` (403 `RANKING_NOT_IN_PLAN` do members: a conta só
tem matrículas da instituição e/ou do plano pelo código) ou `unavailable` (rede, 5xx, sessão
vencida, a recusa de sempre: o `null` de antes). Os clients não mudaram: o motivo já vinha no corpo
do 403. Desde a chave dos pais do ranking (mesmo lote), também `hidden-by-parent` (403
`RANKING_HIDDEN_BY_PARENT`: os pais desligaram "Deixar <nome> aparecer no ranking"). A chave grava
pela rota de sempre (`parentChildControls`, campo `ranking` da régua do core).
`GamificationMeView.rankingNotInPlan?` (members): pediu o ranking e a posição nunca virá por causa
do degrau (o "Meu perfil" do Kids troca o convite a praticar pelo recado neutro). Teste:
`tests/scoreboard.test.ts`.

## Vínculos com instituições na sessão (28/11/2026, Famílias e Escolas, lote 10)

`SessionUser.institutions?` (`InstitutionLinkClaim[]` do `@sistemazero/core/institutions`): o
`claimsToUser` (`server/session.ts`) lê a claim `inst` do token pelo `parseInstitutionLinkClaims`
do core e sempre preenche (lista vazia sem a claim ou com ela quebrada; a sessão segue valendo). Na
sessão de perfil são os vínculos da criança (aluno); na da conta, os de quem trabalha na
instituição. É informativo para a tela: quem autoriza é o serviço, pelo cabeçalho
`x-auth-institutions` da borda. Teste: `tests/session-institutions.test.ts`.

## "Avisos da equipe": retorno da moderação (28/11/2026, Famílias e Escolas, lote 7)

`routes/hub.ts`: `hubMyModeration` (GET), `hubMyModerationSeen` e `hubThreadAppeal`/`hubCommentAppeal`
(POST, `requireWritableSession`, texto de 1 a 1000 aparado). `components/hub/moderation-notices.tsx`
(`ModerationNotices`): o botão com a bolinha de novidade e a janela com as publicações tiradas
do ar (motivo, pedido de revisão). Denúncias não entram nesta projeção. Some sem nada a
mostrar ou com a leitura falha. `buttonClassName` troca o desenho do botão. Teste do repasse:
`tests/hub-moderation-feedback-routes.test.ts` (a tela é testada no Kids).

## Mapa de habilidades nas estatísticas dos filhos (28/11/2026, Famílias e Escolas, lote 6)

`ChildStatsView.skills?` (`ChildSkillsView` do `@sistemazero/core/skills`): a semana, o mês e o
fato da habilidade da semana; ausente com members antigo, `null` quando a leitura falhou.

## Tempo de uso (28/11/2026, Famílias e Escolas, lote 4)

`shell.routes.usageHeartbeat` (POST `{action: beat|pause}`, recusa outro corpo com 400; não passa
pela régua de escrita: não mexe em dado da criança e o members nem conta o suporte) e
`shell.routes.parentChildUsage` (GET, mesma conferência de perfil da própria conta das chaves).
Clients `members.usageHeartbeat`, `getChildUsage` e `getUsageTodayReadonly` (React.cache). O
contrato é o `@sistemazero/core/usage-time`. Teste: `tests/usage-time-routes.test.ts`.

## A sequência sem compra e escondida pelos pais (28/11/2026, Famílias e Escolas, lote 3)

- A compra do protetor saiu: `routes.streakFreezeBuy`, `members.buyStreakFreeze` e o tipo
  `StreakFreezeResult` foram apagados (o members responde 410).
- `parentShowsStreak(body)` (`@sistemazero/core/parent-controls`): só `parentControls.streak ===
  false` esconde. O `StreakWidget` tira o fogo (o XP ocupa a linha inteira) e o rótulo falado
  deixa de citar a sequência (no celular o XP fica no lugar do fogo, em qualquer largura); a
  `LessonCelebration` ganhou `streakHidden` e tira a pílula dos dias e as conquistas de dias
  seguidos (`isStreakBadge` em `lib/badge-info`); o `LessonPlayerContextValue.streakHidden` faz o
  quiz também não anunciá-las.
  As telas do Kids usam a mesma régua (CLAUDE.md de lá).

## Chaves dos pais por criança (28/11/2026, Famílias e Escolas, lote 2)

`shell.routes.parentChildControls` (GET/PUT): o BFF confere que o id é de um perfil da PRÓPRIA conta
(`profiles.list()`, senão 404 sem chamar o members) e o PUT valida o pedido pela régua do core
(`parseParentControlsPatch`). Clients `members.getChildControls`/`setChildControls`.
`AiUsageConsumeView.scope` ganhou `'parent'` (os pais desligaram a conversa com o Zappy), e o
`consumeAiQuota[Strict]` o devolve com a frase própria (`aiQuotaMessage('parent')`).
**As portas de IA conferem a chave, não a Jornada:** `parentAllowsAiChat(body)` (`lib/kids-journey-access`,
só `aiChat === false` desliga) entra em `readKidsCapabilities` (quando pede `ai`) e em
`isStudioZappyAllowed(session, journey, body)` (rotas do Zappy e do construtor Pro). Os clientes do
Estúdio ganharam `aiChatOff`: no Kids a descrição com o Zappy some com a chave desligada.
Testes: `tests/parent-child-controls-route.test.ts`, `tests/parent-ai-chat-gates.test.ts` e o fim de
`tests/creative-apps-access.test.ts`.

## LG05 — contrato único da oficina e destinos (27/11/2026)

`lib/pinta-workshop-capabilities.ts` define leitor causal 8, gravador 8 e teto nativo 9. A montagem real do Pinta usa esse contrato em Kids, adulto e Arquipélago. O BFF verifica e sela as variantes sem perder dados. Não há flag nem gravador antigo paralelo; o canal legado 6 continua para os contextos isolados que o exigem. Leitura/importação e migração dos documentos anteriores ficam na autoridade comum. A implantação segue a ordem leitor compatível → imagem/serviços → gravador; fonte preparada não equivale a publicação.

`studio-regional-build.ts` reutiliza as declarações portáteis do Estúdio nos builds com cópia reconhecida do motor 2D. Acrescenta somente arquivos derivados ausentes ou idênticos; conflitos preservam autoria. PNG e árvore de origem continuam intactos. A imagem deve provar o projeto criado pelo botão Jogar: tipos com `checkJs`, erro autoral recusado, build e playtest reais. Biblioteca compilada tem procedência de bytes conferida, sem esconder erros autorais nem dispensar sintaxe/importação.

Preservar integralmente a fonte comercial já publicada e conferir a fonte exata do CI, imagem e promoção canônica. Estado de implantação e limites ficam em `docs/superpowers/plans/2026-11-27-lg05-regras-projecoes.md`. Os registros antigos de leitor/gravador 7 abaixo são históricos.

## Quarto: modo construção e salvar sozinho (26/11/2026)

Proposta aprovada "Modo construção" (artifact JumYepv6zU68fEo8843m8t), em cima do layout de abas
(Decorar, Construir, No quarto). As regras de onde a peça cai são do core (`morada/build.ts`, ver o
CLAUDE.md de lá); aqui fica a tela, só na pele Kids (a adulta segue o editor de antes).

- `morada-room-builder.tsx`: a peça em andamento (`placing`: nova, movida ou duplicada) segue o
  ponteiro como fantasma (`moradaPlace` sobre o `hover`), verde ou vermelha com o motivo; clique (ou
  Enter) põe, R gira, Esc desiste. Parede, janela e piso continuam na mão; móvel e peça movida
  soltam. ⚠️ Cada peça em andamento entra UMA vez: a sessão dela é gasta no primeiro clique que
  serve (`usedSession`); dois `pointerup` do mesmo clique chegavam antes do novo render e punham duas
  janelas (a espera de 300 ms do protótipo saiu). Tirar usa `moradaRemove` (fecha o vão da janela; a porta deixa a passagem). Mover,
  Duplicar, Copiar/Colar cores; Desfazer/Refazer (`commit` guarda o passo com `pushMoradaHistory`;
  Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, também com o foco no corpo da página).
- `morada-room-scene.tsx`: o chão de clique (apertar e soltar sem arrastar: arrastar gira a vista),
  o fantasma, a prévia com a parede já trocada, as paredes em pé/cortadas/baixas (janelas e portas
  acompanham a parede delas; baixas = só o rodapé), a grade por cima do piso e a câmera que arrasta
  com o botão direito ou dois dedos.
- **Salvar sozinho** (`useMoradaEditor(skin, {autosave: true})`, só Kids): 1 s depois do último
  gesto (`MORADA_AUTOSAVE_MS`), uma gravação por vez (o gesto feito durante ela sai na seguinte, com a
  revisão nova, e fica na tela), na hora com `keepalive` ao esconder a aba, no `pagehide` e ao
  desmontar. `saveState` (`idle|saving|saved|error`) vira o selo "Salvando…/Salvo/Não salvou. Tentar
  de novo" no lugar do botão "Salvar quarto". Falha não tenta sozinha sem parar; 409 abre o conflito
  de sempre e para de gravar. Só casa válida vai (o fantasma vermelho nunca entra).
- **Revisão de 26/11/2026 (full review):**
  - a marca de "já entrou" é da SESSÃO da peça em andamento (`placing.session`, `usedSession`), não
    do id: com o id gasto para sempre, o segundo Mover da mesma peça não fazia nada;
  - Duplicar copia só a peça: tira o `behavior` (a função do jogo), senão virava peça paga de graça
    e travava a casa no Arquipélago (o members também recusa, ver o CLAUDE.md de lá);
  - Delete/Backspace só com o foco DENTRO do construtor (o ouvinte da página não apaga);
  - tirar a última parede com passagem é recusado com a frase do core (`moradaRemoveProblem`);
  - `useMoradaEditor` devolve `generation`, que sobe quando a casa da tela é TROCADA (abrir de novo,
    conflito resolvido): o construtor zera o desfazer e a peça na mão (desfazer para antes gravaria
    por cima da versão nova). O 409 marca `conflictRef` na hora (a gravação seguinte não sai com a
    revisão velha); desfazer de volta ao guardado tira o "Não salvou";
  - o corpo do PUT é só o QUARTO (`moradaRoomPutBody`: cômodos, lote e as peças do cômodo; o
    servidor, com `scope: 'room'`, só usa isso). O `keepalive` só vai com corpo até
    `MORADA_KEEPALIVE_MAX_BYTES` (60 000; o navegador recusa acima de 64 KiB e o `fetch` lançava);
    acima disso vai como pedido comum, e o aviso de sair da página segura enquanto houver mudança;
  - a recusa do servidor aparece com o MOTIVO (`{error: {message}}`, "Peça ainda não comprada…"),
    também com o salvar sozinho;
  - sair da página com uma gravação no ar manda a casa de agora com `keepalive` na hora; o gesto
    feito durante a gravação sai mesmo com a tela já fechada (`keepalive` ao desmontar).
- A aba "No quarto (N)" nunca quebra linha (a terceira coluna tem a largura do texto; com o painel
  estreito, 1024 com o menu aberto, os ícones das abas saem). Conferido na prévia local em 1440,
  1366, 1024 e 390.
- Testes: `tests/morada-editor-hook.test.ts` (roda `qa/morada-editor-hook.fixture.tsx` num navegador
  de mentira: espera de 1 s, gestos seguidos, aba escondida, desmontar, conflito, falha e nova
  tentativa, gesto durante a gravação, corpo grande sem `keepalive`, motivo do servidor, conflito
  com gesto pendente, `generation`), `tests/cosmetics-skin.test.tsx` e, no Kids,
  `tests/quarto.test.tsx`. No Chromium, com a prévia local
  (`bun packages/member-shell/qa/room-serve.ts`): `community-kids/scripts/room-build-smoke.ts`
  (compilar para Node no Windows: `bun build --target=node --external @playwright/test
  --external playwright-core`); põe a janela na parede, confere o vão, uma janela só, MOVE a mesma
  janela duas vezes (um vão só no fim), desfazer e refazer gravados. Não roda no CI (as peças da Morada não estão no git).

## Curso para pais vendido no Família (proposta Família #32, 05/12/2026)

`createShell({ parentCourseSales: true })` (só o Família) passa `parentCourseOffer` à rota de
compra: quando a origem é `offer` e o `offerRef` é o `salesOfferRef` de um curso do catálogo dos
pais (lido a cada pedido), a compra corre no público `kids` (o do produto) com a conta adulta
própria: `buyer.audience = 'kids'` no funil e na conferência da oferta; os endereços do app (onde
gerenciar, presentes) continuam os do Família. Qualquer outra oferta do Kids continua fora do app
adulto. `getSaleOfferReadonly(ref, productAudience)` lê a oferta de outro público.

## Janela de compra aberta segura o cartão (25/11/2026, revisão do Lote 7)

`useCommerceDialogRefresh(key)` registra a compra com a janela aberta (`OPEN_PURCHASES`, por slug
da oferta): `selectPromotions(..., {skipManaged})` não tira esse cartão mesmo depois de virar "já
tem", então o "Pronto" fica na tela; fechar a janela solta o cartão, relê as promoções e dá o
`router.refresh()`. Se o cartão sair da tela com a compra pendente, a limpeza do efeito faz o
refresh. `otherPlan` trata o marcador `'unavailable'` (catálogo fora) como "sem irmã".

## Curso fechado vendido na área dos pais (25/11/2026, Lote 6)

- `members.getSaleOfferReadonly(ref)` (`server/clients.ts`): a oferta do catálogo
  (`/catalog/offers/:ref`, só disponível e do público do app; senão `null`).
- `CommercePurchaseButton` (`commerce-card.tsx`): o botão com a janela do mini checkout, para uma
  página que desenha a própria oferta (o curso fechado). `CommercePromotions({only, skipManaged})`:
  `only='community'` só o destaque da Comunidade, `'others'` o resto; `skipManaged` esconde o que a
  conta já tem.
- `components/commerce/commerce-copy` entrou no mapa de `exports` (é `.ts`, fora do `./components/*`).
- `CatalogCourseView` ganhou `salesOfferRef?`, `description?` e `lessonsCount?`.
- **Revisão do Lote 6 (25/11/2026):**
  - a régua única de "vende na página" é `server/page-sellable.ts` (`pageSellableStatus`: oferta
    disponível, produto ativo, principal do produto ou `content.pageSellable`), usada pela origem
    `offer` do BFF e pelo `getSaleOfferReadonly`; a principal (`/catalog/products/by-sku`) fica 60 s
    na memória do processo (`primaryOfferSlugFor`, só 200/404; `clearPrimaryOfferCache` nos testes).
    ⚠️ A entrega do curso pelo produto não é conferida aqui (a oferta pública não traz o
    `fulfillment`); quem confere é o seletor do Admin;
  - `useCommerceDialogRefresh`: o `sz-commerce-updated` sai na hora, o `router.refresh()` só quando a
    janela fecha (o Pronto não some ao liberar o curso);
  - `useCommercePromotions` + `CommercePromotionList` + `selectPromotions`: uma leitura para a página
    com dois recortes; `CommercePromotions` continua para quem usa um só;
  - os três passos e "Ir para Família" do Pronto só para a Comunidade Kids (outra assinatura Kids vai
    a `/pais`).


## Mini checkout da área dos pais (25/11/2026, Lote 5 da frente de embaixadores)

Canvas `pais-checkout` (assinatura) e `pais-checkout-curso` (curso). Tudo em
`components/commerce/`:
- **`commerce-copy.ts`** (puro): as frases e os números, sempre da oferta (`money`, `intervalText`,
  `planName`, `renewalText`, `accessText` "Acesso por 1 ano", `guaranteeText` do `guaranteeDays`,
  `profilesText` do `content.maxProfiles`, `annualSavingsCents`, `perMonthCents`, `payButtonText`).
  Nada de preço, garantia ou perfis escritos à mão; nunca promete acesso vitalício.
- **`PurchaseForm`** desenha as duas colunas (formulário + `OrderSummary`): "Escolha o plano" (só
  com `view.plans`, anual primeiro, "Economize" calculado), "Seus dados" (pede só o que falta:
  "Falta só o seu CPF"; "Corrigir" abre os três campos), "Como pagar" (Pix desligado no mensal,
  cartão com "Validade" MM/AAAA num campo e as parcelas consultadas no blur do número), o cupom
  (só compra avulsa com `content.allowsCoupon`; `onQuote` cota no funil e o valor cotado vai como
  `expectedPriceCents` + `couponCode`), os termos e o botão com o valor.
- **`CommercePanel`**: etapas (`aria-current="step"`), a tela do Pix (QR, copia e cola com
  "Copiar", "Válido até", "Já paguei, conferir", "Pode fechar e voltar depois") e o "Pronto"
  (assinatura Kids: "A <produto> está liberada" + os três passos + "Ir para Família"; curso: "O
  curso já é seu" com `next` opcional `{href, label, text}` para "Começar a primeira aula").
  Props novas: `onClose`, `place`, `imageUrl`, `next`. Trocar de plano = `inspect` com `offerRef`
  da irmã; `pay`/`restart` mandam o `offerRef` do plano aberto (sem ele o BFF cobraria a principal).
- **`CommerceCard`** ganhou `variant`: `community` (imagem ao lado, o que entra, perfis da oferta,
  "R$ X por mês ou R$ Y por ano", garantia da oferta) e `course` (capa, selo, `eyebrow`, `chips`,
  preço com "pagamento único"); `default` é o de sempre (blocos de aula, presentes). O diálogo de
  compra usa `bodyClassName="p-0"` (prop nova do `Dialog` do ui) e 900px.
- **BFF (`routes/commerce.ts`)**: origem nova `{kind:'offer', offerRef}` (só a principal do produto,
  lida em `/catalog/products/by-sku/:sku`, ou oferta `content.pageSellable`; catálogo fora = 503);
  `place` ao lado da origem, conferido em `COMMERCE_PLACES` (`inicio|cursos|curso-fechado`; aula =
  `aula`; os `pais-*` do Kids saíram na camada 3b) e repassado ao funil; `offerRef` no corpo
  troca de plano só para a irmã do alternador (`siblingOffers`, mesmo produto); `inspect` devolve
  `plans`; ação `quote` vai ao funil (o BFF nunca cota no catálogo). As promoções trazem `offer` e
  `plans`. O destaque padrão da Comunidade usa o nome da oferta (a copy do Kids saiu com a área dos
  pais).
- Testes: `tests/commerce-purchase-form.test.tsx`, `tests/commerce-routes.test.ts` (seção Lote 5) e
  a fixture `tests/fixtures/commerce-card.fixture.tsx` (destaque, curso, Pix, Pronto).
- **Revisão do Lote 5 (25/11/2026):**
  - a tela do Pix mostra o valor cobrado e o cupom (`payment.charge`, do funil) no `OrderSummary`;
  - o texto da Comunidade (o que entra, o "Pronto", o cartão `community`) só vale para o produto da
    Comunidade (`isCommunityProduct`, pelos SKUs `comunidade-dos-criadores[-adulto]`); outra assinatura
    diz "Sua assinatura está ativa";
  - "todos os cursos para pais" voltou à copy (cartão, destaque e "Pronto"): a dona confirmou em
    25/11/2026 que a assinatura Kids da Comunidade os inclui (só no produto da Comunidade);
  - `perMonthCents` arredonda para cima;
  - o plano escolhido (`chosenPlan`) volta como `offerRef` no recarregar do `OFFER_CHANGED`;
  - o BFF não roda o `recover` quando o `inspect` traz `offerRef` (trocar de plano nunca abre a compra
    de outro plano);
  - o alternador acha a irmã nos dois sentidos (`otherPlan`: o `altOffer` desta ou a principal do
    produto que aponta para esta);
  - "Curso", "Comprar o curso" e "O curso já é seu" só com `product.kind === 'course'` (campo novo,
    opcional, no `CommerceCatalogOfferSchema`); fora disso "Produto", "Finalizar a compra" e "Compra
    confirmada".

## Trocar o apelido renova a sessão de perfil (24/11/2026)

`profileUpdate.PATCH` (`routes/index.ts`): com resposta 200, `publicNickname` no corpo e a sessão
sendo o PRÓPRIO perfil (`activeProfile` e `id` igual ao do caminho), chama
`gateway.refreshSession()`. O menu do Kids lê o apelido da claim `pfl` do access token (até 15
min); o refresh do Auth re-deriva o apelido do perfil. Falha só adia; a resposta não muda. O pai
editando (sessão da conta) não renova nada. Teste: `tests/profile-nickname-refresh.test.ts`.

## O cartão dos objetivos aquece o executor (23/11/2026)

O `ObjectivesCard` (`components/studio/section-project-check.tsx`), com objetivo que roda o jogo
(`game`/`function`/`script`) e `viewerId`, pede `POST /api/members/lessons/:id/sections/:id/
project-check/warm` `{revision}` ao montar e de novo, no máximo a cada 3 min
(`AQUECER_A_CADA_MS`), a cada mudança do projeto com a aba à vista; erro é ignorado e nada aparece
na tela. Assim o "Verificar projeto" encontra o contêiner da criança ligado (o executor o deixa
dormir depois de 5 min parado). BFF: endpoint `project-check-warm` do `learningHandler`
(`learningProjectCheckWarm`, mesmas guardas de sessão e `x-sz-viewer`), com atalho nos dois apps.
O palco de gravação responde `{warming: false}` sem rodar nada. Testes: `tests/learning-routes.test.ts`
e o fim de `tests/fixtures/section-project-check.fixture.tsx`.

## A medida dos mundos grandes no staging (23/11/2026)

Plano "Mundos de 2 km", lote 8. `/estudio/medida-mundos` (nos dois apps, só a equipe: 404 para os
outros e sem `STUDIO_EXAMPLES_ORIGIN`) monta `components/creator/world-measurement-client.tsx`:
baixa o projeto de medida pela rota dos exemplos grandes (`estudio-exemplos/medida-mundos/<sha256>.json`,
conferido por tamanho e hash; o resumo é `world-measurement-file.generated.ts`, gerado por
`studio/scripts/gen-medida-mundos.ts`), roda no `StudioProjectPlayer` em tela inteira e recebe a
medida por `postMessage` (só da janela do próprio player). Os números de aceite moram em
`lib/world-measurement.ts` (`aceiteDaMedida`). `routes/studio-world-measurement.ts`
(`POST /api/studio/world-measurement`, `studioWorldMeasurement`): só a equipe, corpo até 64 KB,
medida conferida campo a campo, grava `qa/medidas-mundos/<dia>/<hora>-<motor>-<id>.json` no R2
PRIVADO com o commit do deploy (`RAILWAY_GIT_COMMIT_SHA`), o navegador e o id da conta (nunca o
e-mail); com o R2 fora, o registro inteiro vai ao log com o prefixo `[medida-mundos]` (202). Testes:
`tests/studio-world-measurement.test.ts`.

## Arquivos dos exemplos grandes do Estúdio (22/11/2026)

`routes/studio-example-files.ts` (`createStudioExampleFilesRoute`, montada no `createStudioRoutes`
como `studioExampleFiles`; nos dois apps `app/api/studio/example-files/[...caminho]/route.ts`):
entrega do mesmo domínio o arquivo do jogo E da galeria (`estudio-exemplos/<pasta>/<sha256>.json`
no R2 público do ambiente, ligado por `STUDIO_EXAMPLES_ORIGIN`; sem ela, 404 e o card nem aparece).
Só um formato de caminho passa e o nome é o hash do conteúdo (o Estúdio confere tamanho e hash ao
abrir). Desde o full review final: só a EQUIPE recebe o arquivo (`media.requireUploadSession` +
`isPrivilegedRole`, a mesma régua da página do Estúdio, porque a galeria é só dela nos dois apps;
quem não é da equipe vê 404), o cache é `private` e o pedido ao R2 leva o `request.signal`.
Testes: `tests/studio-example-files.test.ts`.

## Versões das ilhas do Molda Cenários (21/11/2026)

`routes/cenarios-publicacoes.ts`: `GET /api/cenarios/publicacoes/perfis/:ilha/versoes` repassa com a
sessão (ou o token do agente) e confere a lista (`lerVersoesPublicadas`); `POST
/api/cenarios/publicacoes/voltar` recebe só `PedidoDeVoltaSchema` (16 KB), segue por HMAC com o ator
da sessão para `/members/internal/cenarios/publicacoes/voltar` e confere a resposta
(`lerResultadoDaVolta`). Nada lê o armazenamento: os arquivos já estão no espaço. Suporte só de
leitura e `x-sz-viewer` trocado são recusados como nas outras escritas. Testes no fim de
`tests/cenarios-publicacoes-routes.test.ts`.

## Compartilhar de novo atualiza o jogo no Mural (20/11/2026)

Pedido dela: compartilhar o mesmo projeto não cria mais outro post no Mural; ATUALIZA o que ele já
tem (mesmo link `/jogar`, comentários, jogadas, data e lugar na ordem), só quando o jogo mudou.
Vale para a aula gravada, a oficina ao vivo e o Estúdio Completo. Regras do hub no CLAUDE.md de lá.

- **`routes/studio.ts`**: os dois publish viram publicar-ou-atualizar. O `prepare` manda
  `sourceProjectId` (o `project.id`, no Estúdio livre), `adoptPlayId` e `asNewPost` (form
  `asNewPost=1`, a opção escondida) e, com `state: 'existing'`, segue `updateExistingPublication`:
  `publishedGame` (a revisão ativa do serviço de versões ou, num post clássico de antes, o
  primeiro retrato do R2) → impressão igual (`studioGameFingerprint`: o projeto público sem nome,
  datas e `coverAssetName`) responde **409 `SHOWCASE_UNCHANGED`** → `publishRevision` com
  `expectedVersion` da revisão atual → capa nova só se a criança escolheu (sem capa = mantém) →
  `hub.updateShowcaseThreadStudio[Standalone]` → a capa antiga sai depois que a nova vira a do
  recibo (`readStudioCoverReceipt` + `retireStudioPublicationCover`). Resposta `{…, updated: true}`.
  Sem serviço de versões configurado, atualizar responde 503 (o retrato do R2 é imutável).
- **Jogo clássico com versões**: `retained()` inclui o clássico JavaScript quando
  `STUDIO_PRO_RUNTIME_URL` e `_TOKEN` existem (`isStudioClassicHistoryProject`; o id precisa ser do
  formato `^[A-Za-z0-9_-]{1,128}$`), e `publishRevision` despacha `publishStudioClassicRevision`
  (`promote-classic`, revisão só de fonte). O `/jogar` clássico pede `resolve` ao serviço e serve a
  versão ativa; sem registro serve o retrato do R2; link desativado (`resolve-status`) = 404; serviço
  fora do ar = retrato do R2 (aviso no log).
- **`studioPublication` POST**: operação nova `status` (`{compare?, context: lesson | free | live}`)
  → `{published, playId, muralUrl, playUrl, title, description, coverUrl, hidden, gameUpdatedAt,
  history, unchanged?}`; com `compare` lê a entrega (aula) ou recebe o projeto (livre). A operação
  `update` SAIU (atualizar é sempre pelo Compartilhar, post e versão juntos); `activate` (restaurar ou
  desativar) chama `hub.touchShowcase`.
- **Adaptadores** (`lib/studio-publication-adapter.ts`): `createStudioShareStatus(contextFor)`; a
  aula passa `{kind:'lesson'}` e `unchangedMessage` (`copy.estudio.compartilharIgual`: na aula o Mural
  mostra o ENVIO), o Estúdio Completo `{kind:'free', projectId, adoptPlayId}` e `allowNewPost`, a
  oficina `{kind:'live', workspaceId}`. ⚠️ A trava de "compartilhar uma vez só" da aula
  (`readSharedFlag`/`alreadyShared`, `localStorage`) SAIU. Uma atualização mostra a tela do
  `ShareDialog` ("Seu jogo foi atualizado!"); a `MuralCelebration` fica para a 1ª publicação.
- **Selo** `lib/showcase-updated.ts` (`showcaseUpdatedLabel`) e `HubThreadView.gameUpdatedAt`.
- Testes: `tests/studio-python-publish.test.ts` (republicar igual = 409, alterado = mesmo link e
  versão 2, clássico com versões e status, jogo novo) e `tests/showcase-updated.test.ts`.

## Pinta: item da conta em formato mais novo não é lido (17/11/2026)
## Periodicidade do mini checkout (full review da Aula 7, 19/11/2026)

O catálogo permite intervalos positivos em meses além de 1 e 12. `PurchaseForm` apresenta
`por mês`, `por ano` ou `a cada N meses` conforme o intervalo real; compra avulsa não ganha
rótulo recorrente. Não mudar cobrança/valor para contornar o texto. Teste de renderização real:
`tests/commerce-purchase-form.test.tsx` (1, 3, 6 e 12 meses, mais avulsa).


## Pinta: janela focal pela conta (23/11/2026)

`createCloudMirroredPintaPersistence` só oferece `openRegionSession` (e `listGalleryIndex`, a
galeria focal) com a fila causal e um local que a tenha. Desde a etapa 1 das regiões, o host monta
a oficina sempre que a fila causal existe (ver a seção seguinte). Ao abrir, congela as unidades mutáveis, abre a sessão do pacote com a
`LocalRegionCausalBinding` e fixa uma vez o gzip dos recursos lidos (`encodePintaObservedResources`).
Cada gesto monta a unidade em `pintaRegionCausalUnit` DENTRO da transação do CAS focal: mapa como
membro único (coalesce na mesma unidade mutável), arestas `predecessor`/`snapshot` e bases dos pins
com a marca lida ali. Sem época (`unbased`) ou com recuperação pendente, devolve `null` (editor
inteiro). Desenho: `docs/superpowers/plans/2026-11-23-pinta-focal-na-conta.md`; provas em
`tests/fixtures/pinta-focal-account.fixture.ts` (mock do IndexedDB no modo físico, `setIdbMockCodec`).

## Pinta: a conta sem flag (23/11/2026)

Decisão da dona: "Não precisa ter flag de nada." A fila causal, as paletas negociadas e o gravador
selado do Estúdio valem para todo perfil. Inventário e variáveis remotas sem uso em
`docs/superpowers/plans/2026-11-23-pinta-sem-flags.md` (raiz).
- **Quem recebe a conta do Pinta:** `pintaAccountViewer(session, audience)`
  (`server/pinta-causal-eligibility.ts`), entregue pelo `PintaAccountSession` dos layouts e do
  Arquipélago. Todo aluno ativo (perfil kids com a conta responsável; adulto = a própria conta).
  Pais, suporte em modo leitura e sessão sem aluno ficam no armazenamento de sempre.
- **O host não recebe prop:** o `PintaClient` e o `MoldaClient` leem `usePintaAccount(viewerId,
  audience)`. O Pinta do Arquipélago entra na fila causal pelo mesmo escopo; antes ele ficava no
  caminho antigo, que um perfil causal recusa.
- **O que sobrou é infraestrutura:** `pintaAccountStorageReady()` (segredo HMAC + R2 privado). Sem
  ela, as rotas `/api/pinta/causal/*` e `/api/pinta/palette/*` respondem 404 e o escopo é nulo.
- **Members:** o inventário causal, a paleta negociada e o gravador selado são montados sempre; as
  rotas internas exigem o token interno e o consumidor `member-shell`. O ator é o par conta + perfil
  do envelope HMAC; o repositório confere a conta guardada e recusa um par trocado.
- **O worker de limpeza** declara sempre os escopos `pinta` e `studio-seal`, e só apaga chaves exatas.
- **Guarda:** `scripts/ci/pinta-sem-flags.test.ts` falha se alguma das variáveis antigas voltar ao
  código, a um Dockerfile ou ao CI.

## Pinta: regiões ligadas, sem flag (23/11/2026)

O `PintaClient` escolhe o armazenamento assim:
- **sem conta:** a oficina só no aparelho;
- **com a fila causal** (`cloud.pintaCausal`): a oficina, com `pintaCausalReader: 7` e o espelho com
  `reader`/`writer` 7;
- **sem a fila causal:** o caminho antigo, que declararia nuvem 6 para um nativo 8, então a conta
  fica no `createPintaPersistence` de sempre.

O nativo 9 / nuvem 8 não é anunciado: a oficina do host tem `nativeCeiling: 8`. O BFF admite o
documento regional para todo perfil (`allowRegions`); o `allowWorkshop` é a constante de capacidade
`WORKSHOP_BODY_READABLE` (`server/pinta-causal-proof.ts`), que só liga quando o core anunciar o leitor
8 (`PINTA_INVENTORY_READER_VERSION`), na etapa 8. Não há variável de ambiente.

Cliente antigo e dado regional:
- o piso do inventário (7) fecha a conta para o leitor 6;
- uma unidade selada com leitor 6 antes do piso subir é encerrada e recuperada
  (`syncPintaCausalAccount`, `outgrown`), sem travar a fila.

O `PintaApp` só recebe `onCompletionControlChange` quando há uma missão por cima; sem isso, a galeria
focal aparece. Desenho: `docs/superpowers/plans/2026-11-23-pinta-etapa-1-regioes.md`. Provas em
`tests/fixtures/pinta-regions-{account,host}.fixture.ts*`, `tests/pinta-causal-regions-routes.test.ts`
e `tests/pinta-regions-studio-library.test.ts`.

## Pinta: proteção de formato e proveniência (18/11/2026)

A versão de nuvem é 4 para mapas/peças/conjuntos; o documento nativo preciso é 5.
Conferir tanto a versão listada como a efetivamente baixada. Sob quota, a memória de formato
abandona o storage indisponível e mantém o floor em memória. Após reinício, uma revisão
sincronizada sem proveniência conhecida precisa conferir o remoto no produtor antes do upload;
o autosave continua local. Assinar uma edição não comprova que o cache inicial estava íntegro.
Floor e assinatura pertencem à revisão que foi realmente observada. `writtenAt` sozinho
também é escrito pelo cliente antigo: não autentica a gravação. Manter revisão causal e
capacidade do assinante; uma marca nova compartilhada não pode retaggar RAM antiga.
Recuperar o canônico e conservar a edição cortada em cópia. Ver issues 001/004/022/023/025 em
`.compozy/tasks/pinta-full-review-20261118/reviews-001/` e os testes de nuvem do community-kids.
Essas regras protegem o canônico na conta. A issue 026 acrescenta autoridade transacional
offline ao Pinta; o espelho de nuvem herda a origem do snapshot substituído, conserva
`localRevision` nativa realmente sincronizada e enfileira cópias confirmadas em conflitos.
Uma checagem posterior por horário não autentica RAM antiga. O hook `hasLocalChanges`
é opcional no reconciliador compartilhado; consumidores legados conservam suas regras.
Provas e custos: `docs/pinta-cenarios/revisao-2026-11-18/qa/autoridade-local-026.md`.

### Proteção de leitura existente desde 17/11/2026

`lib/pinta-cloud-persistence.ts` baixava e passava pelo `sanitizePintaAsset` em TRÊS caminhos: a
reconciliação, a base vencida na subida (`resolveStale`) e o DELETE recusado
(`resolveStaleRemove`). O sanitizador reconstrói o registro e descarta o que não conhece, então
um mapa de formato novo era gravado cortado no aparelho e depois subia por cima do inteiro.

- Os três param em `noteUnreadable(summary)` (`pintaCanReadFormatVersion` do core) ANTES de ler o
  conteúdo. O item não desce, não vira `-copia` e não é restaurado; a cópia local, se houver, não
  sobe (o produtor devolve `null`); a marca não avança. Nenhum dos dois lados entra na
  reconciliação por carimbo de tempo (o mesmo desenho do filtro do Molda).
- `getReadIssues()` devolve esses itens e a galeria do Pinta avisa. O aviso é refeito a cada passe.
- `createCreationsCloud({ tool: 'pinta', maxFormatVersion })` no `pinta-client`, no espelho de
  paletas do `molda-client` e no canal `lesson-pinta`: sem o teto, apagar um desenho de formato
  novo seria recusado. O rascunho da aula declara `pintaWriteFormatVersion(kind)` no lugar do 1 fixo.
- A subida só põe `formatVersion` no corpo acima de 1: enquanto a escrita declara 1, o pedido é
  byte a byte o de antes.
- Testes: o bloco "formato mais novo que este código" de
  `community-kids/tests/pinta-cloud-persistence.test.ts`.

## Molda Cenários: faixas na tela e atalho no Molda (20/11/2026, lote 10)

`lib/cenarios-tool-access.ts` traduz as faixas em famílias da oficina (`cenariosToolAccessFromBands`,
`adultCenariosToolAccess` com a régua de `adult-molda-tool-access`, e `cenariosBasicToolAccess`
quando a jornada não chegou). `CenariosClient` recebe `ferramentas` e passa à oficina; ausente =
todas (a equipe). O Kids traduz com `cenariosToolAccessFor` (mesma régua do Molda). O `MoldaClient`
ganhou `cenariosAvailable`: com ele, a galeria do Molda mostra o atalho "Cenários"; as páginas do
Molda perguntam ao members (`checkCenariosAccessReadonly`). O Members confere as faixas no lote:
a tela só decide o que aparece.

## Importação do relevo no Molda Cenários (17/11/2026)

`cenarios/:id/recursos/reservar` reutiliza assinatura condicional e cota. Um POST de lote com `recursos: {espacoId, digests}` primeiro autoriza o cenário, lê cada peça de 8.474 bytes, confere SHA/cabeçalho e só então encaminha a prova para `/members/internal/cenarios/lotes` por HMAC. A prova não vem do navegador. Lotes sem recursos mantêm a porta JWT existente. Erro ou falta de arquivo impede a confirmação; o Members confirma e grava atomicamente. DELETE de cenário ou mundo usa a mesma limpeza posterior de arquivos sem referências das bibliotecas. A DDL é `0157_tiresome_shen`.

## Molda Cenários: o BFF da oficina de cenários 3D (16/11/2026)

`routes/cenarios.ts` (`createCenariosRoutes({ gateway, session })`, espalhado no `createShell` como
`routes.cenarios`): UM handler para `app/api/cenarios/[...caminho]/route.ts` (GET, POST, PATCH,
DELETE). O cliente é o `criarHostHttp` de `@sistemazero/molda-cenarios/oficina`.

- **Repasse** ao members pelo gateway (`/members/cenarios/*`) só dos caminhos da lista `REPASSES`
  (método e formato do caminho conferidos; a consulta da busca de modelos leva só `busca`, `pasta`,
  `cursor` e `limite`). Quem pode usar e de quem é cada espaço é o members que decide.
- **Envio direto ao armazenamento.** `…/modelos/reservar` e `…/capa/reservar` voltam com um endereço
  assinado por arquivo (`r2PresignPutUgc`, tamanho, tipo e `If-None-Match: *` presos, 15 min); a chave do
  members só é assinada se for `cenarios/<espaço>/blobs/<digest>` daquela reserva.
- **Só este servidor afirma que o arquivo chegou**: `POST bibliotecas/:id/modelos` e
  `POST cenarios/:id/capa` conferem SHA-256, tamanho e formato em stream (`r2GetObjectUgc`,
  `server/cenarios-conteudo.ts`, duas leituras por pedido, prefixo GLB limitado a 8 MB) e chamam as rotas internas
  HMAC do members com o ator lido da SESSÃO (`usuarioId` = o perfil no Kids, `contaId`, `equipe`
  pelo papel e conta ativa, `suporte` com qualquer `act`) e o espaço em que procurou. Armazenamento
  fora do ar responde 503 e nada é afirmado; conteúdo inválido responde 422. O Members compara
  a prova `{digest, bytes, tipoDoConteudo}` com a reserva ainda válida. MIME PNG/WebP é preservado
  na DDL 0155. O PUT condicional impede sobrescrever um arquivo por uma assinatura ainda válida.
- **Apagar** biblioteca ou modelos: o members devolve as chaves que ficaram sem dono e elas saem do
  armazenamento depois da resposta (`after`), só as que são arquivo de cenário. A tela recebe `{ok}`.
- **Ler** (`GET espacos/:espacoId/arquivos/:digest[?tipo=modelo]`): confere que o espaço é da
  pessoa (uma consulta a `/members/cenarios/espacos`, lembrada por 60 s por pessoa e espaço: a
  gaveta pede centenas de retratos) e redireciona para um endereço assinado igual dentro da janela
  de 6 horas (`avatarLinkWindow`), com cache longo. Os metadados confirmados de cada hash também
  são consultados no Members e lembrados por 60 s; o MIME nunca vem da consulta do navegador.
  `r2PresignGetUgc` ganhou `signingDate` e
  `responseCacheControl` (opcionais).
- Sessão de suporte que só olha não escreve; `x-sz-viewer` diferente da sessão responde 409.
- ⚠️ O navegador baixa o `.glb` do armazenamento por `fetch` (redirecionado): o bucket UGC precisa
  aceitar GET e PUT das origens dos dois apps, inclusive o cabeçalho `if-none-match` (CORS).
- Testes: `tests/cenarios-routes.test.ts`.

## "Meu avatar" com o pack Cute Characters (13/11/2026)

Canvas aprovado: https://claude.ai/artifact/9AnWm8YaQsFewWWu9eQFSw. O catálogo, as regras e o
sorteio são o `@sistemazero/core/avatar` (o mesmo do Members); os arquivos vêm de
`/api/avatar3d/<arquivo>` (`routes/avatar-files.ts`: sessão + arquivo do catálogo → link assinado do
bucket PRIVADO). O catálogo antigo (`lib/avatar3d-catalog`, `thumb-canvas`, `configurator-shared`,
os repasses do rig antigo) SAIU da plataforma; o jogo ainda usa o de `avatar-quarto` até a etapa dele.

- **`lib/avatar-pack.ts`** (puro): as 14 abas em três grupos (`AVATAR_TAB_GROUPS`: Você, Cabeça,
  Roupa; todo grupo do pack menos as orelhas cai em UMA aba, travado por teste), os tipos dentro da
  aba (`avatarKinds`: grupos do pack; a blusa pela palavra do id, desconhecida vira "Outras"; o rosto
  pelo desenho), `visibleAvatarKinds` (com o filtro, só os tipos com peça), `avatarShopItems` (o
  "Nenhum" primeiro, grátis, pagas da mais barata à mais cara; fantasia como CONJUNTO com o preço
  dele; a peça vestida aparece mesmo fora do filtro), `applyAvatarItem` (as regras do core),
  `avatarRemovedBy` (o aviso "Para vestir X, saiu: Y"; a fantasia conta uma vez),
  `avatarUnownedWorn` (o que está só de prévia; desde 26/11/2026 a loja recebe o mesmo
  "vestível" do editor, inventário mais a peça do avatar guardado, e a mostra como dela) e as poses da Cabine (`AVATAR_POSES`, sem
  `pulo_no_ar` e `correr_frente`: o clipe leva o boneco para fora da foto).
- **`avatar3d/use-avatar-editor.ts`**: a lógica das DUAS peles. ⭐ **Salva sozinho**: 1 s depois da
  última mudança, `PUT /api/members/avatar` `{slots, filter}`, uma gravação de cada vez. Com peça
  paga só de prévia (`status: 'preview'`) grava o último avatar SEM a prévia (as mudanças grátis de
  antes não se perdem). A foto de frente (`capture({portrait: true})` → `/snapshot`) vem depois,
  só com o avatar da tela gravado e sem prévia (também na primeira visita de quem não tem foto).
  Falha vira `error` sem nova tentativa sozinha (`retrySave`); `pagehide` cancela a gravação no ar
  e manda o pendente com `keepalive`; o voltar espera gravar e tirar a foto (`finishBeforeExit`
  → `{ok, saved}`) e, com a gravação falhando, avisa e só sai no segundo toque. Compra
  em dois toques (peça ou conjunto, `POST …/parts/:id/buy`). "Surpreenda-me" = `drawAvatar` com o
  filtro, grátis + o que a pessoa tem. Filtro `null` = a tela pergunta antes de mostrar as peças.
- **Telas**: `configurator.tsx` (Kids: grupos, abas, tipos, filtro Menina/Menino/Todas, o selo
  "Salvo/Salvando…/Só experimentando" no lugar do botão Salvar) e `configurator-adult.tsx` (adulto:
  recebe `editor`, frases em `ADULT_AVATAR_COPY` com Femininas/Masculinas/Todas; classes novas
  `sz-cos-savestate` e `sz-cos-av-notice` no `cosmetics-adult.css` da comunidade). Miniaturas são
  `<img>` do bucket (o desenho ao vivo saiu). Cor do corpo é a aba "Cor" com as 16 bolinhas.
- **`avatar-scene.tsx`** monta o `PackAvatarRig` (pódio e câmera na escala do boneco, ~1,15 m).
- **BFF**: `PUT /api/members/avatar` aceita só `{slots: Record<encaixe, peça>, filter?}` (ids com
  `_`). `lib/types.ts`: `AvatarStateView` (`equipped`, `filter`, `customized`, `owned`, `photoUrl`).
- **Banco de fotos da troca** (`qa/avatar-banco-client.tsx`, `/banco?de=0&ate=199` na prévia com
  `BANCO_DIR`): a foto de frente de cada sorteado de menino da troca, pela mesma cena; as 200 estão
  no bucket público (`community/avatar3d-troca/`) e o `members/scripts/avatar-swap-bank.json` guarda
  foto e peças de cada uma.
- **Prévia local** (sem login, peças fora do git): `AVATAR_QA_DIR=<cópia das peças> bun
  packages/member-shell/qa/avatar-pack-serve.ts` (porta 5282, `?skin=adult`, `/__reset?filtro=`).
- Testes: `tests/avatar-pack.test.ts`, `tests/avatar-editor-hook.test.ts` (o salvar sozinho num
  navegador de mentira, `qa/avatar-editor-hook.fixture.tsx`), `tests/cosmetics-skin.test.tsx` e
  `tests/avatar-seasonal-choices.test.tsx`.
- O jogo recebe o avatar do pack (`arquipelago-host.tsx`, `lerAvatar`: encaixe → peça) e as
  sugestões da festa (`VESTUARIO_DAS_FESTAS`) são peças do pack. `PackRigBoundary` (avatar-quarto)
  em volta do boneco: esqueleto que não baixa não derruba a tela.

## Experiências numa tela só: o arranjo do Faísca (09/11/2026)

Pedido dela: a criança rolava para baixo para apertar um botão e subia para ver o personagem (no
ampliado a cena caía para 168px). Canvas jogável aprovado: https://claude.ai/artifact/8d9ZNWrd2AzMZ1vfWDzSDL
(versão 4; protótipo fora do git em `community-kids/tmp/proposta-uma-tela/`).

- **`Frame` com `arranjo="faisca"`** em TODAS as 15 experiências dos cursos do Faísca (a lista
  sai de `docs/aulas-interativas/faisca/`): a Ilha (`scene-island-discovery`, `scene-door-not`), os
  4 `scene-poder-*` e, desde a segunda rodada do mesmo dia, a Chave do Farol (`WalkEmCameraLenta`,
  `WalkNaBeirada`, `Memory`, `Door`, `Position`) e o Cadê (`ProposedGarden`, o toque e os achados).
  ⚠️ Ela tinha pedido "todas as experiências do Faísca" e a primeira rodada converteu só 8: confira
  pelos manifestos, não pela memória. As ~50 outras telas livres ficam como eram, e a **Nave
  (Construtor)**, que usa as mesmas telas do andar, também (`arranjo={quem.nave ? undefined :
  'faisca'}`):
  - **à esquerda, o JOGO** (`ConsoleVisual`): no celular, o balão do Zappy; as estrelas, a cena NO TOPO
    (nunca centralizada na altura) e "Seus testes" (as 3 fotinhos mais novas, 2 no celular);
  - **à direita, a CRIANÇA** (`ConsoleActions`): a fala do Zappy (texto e "Ouvir" lado a lado), o
    `div.sz-discovery-painel` com o `movimento` e os `controles`, o `abaixoDoPalco`, as
    descobertas (cartões enxutos, "Ainda não testado" só para o leitor de tela) e, no estreito, os
    testes;
  - **as duas colunas metade/metade**, dois cartões separados como antes (regra dela).
- ⭐⭐ **A regra dela:** a cena, a fala do Zappy e os controles ficam à vista SEM depender de rolar,
  no normal e no ampliado. Rolar nas duas colunas pode: as descobertas e os testes ficam abaixo
  quando não cabem (quem rola é o cartão; a cena nunca rola por dentro).
- **O painel** (CSS, contêiner `faisca-painel`):
  - com 26rem ou mais: duas linhas, o andar | as peças empilhadas, metade/metade, e a regra
    (`Modulo largo`) embaixo, na largura toda;
  - estreito: três linhas, andar | caderninho; sumiço | "Jogar de novo"; a regra. Só os módulos
    `compacto` dividem a linha; a câmera e a altura da Ilha ocupam a largura toda. Com só duas
    peças (ponte, símbolos, cabana, porta), elas empilham ao lado do andar.
- **`Modulo compacto`**: sem caixa e com o nome e a dica em `sr-only` (o caderninho, o sumiço, o
  "Jogar de novo", as caixas do encontro, o lápis da memória, a cerca e a velocidade do andar).
  `data-compacto`.
- ⚠️ **Nada da regra em cima da cena:** a peça "Quando tocar → mostrar" do Cadê era `sobrePalco` e
  virou um `Modulo largo` com `Encaixe` no painel. O andar das telas do Farol é o `movimento`
  (`ModuloAndarLivre`, e no andar de uma tecla `ControlesDoAndar so="andar"`; o resto com
  `so="resto"`). No arranjo a `Velocidade` vira coluna (Devagar embaixo de Rápido); a câmera da
  Ilha, que usa a mesma classe, fica de fora (`:not(.sz-discovery-livre-camera)`).
- **`registro`** (prop nova): o retrato do jogo que acompanha a cena, a tira de quadros do andar.
  No arranjo fica embaixo da cena (é do jogo, como "Seus testes"); no celular, depois do painel,
  fora da conta da altura da cena. Sem o arranjo, no lugar do `abaixoDoPalco`.
- ⭐ **O balão da experiência livre SEMPRE tem o Zappy** (`renderFalaDaDescoberta` no
  `scene-activity`, pedido dela de 09/11/2026): o `temDialogo` da parte (a orientação da esquerda
  já com o Zappy) tirava o mascote do balão, e na aula de verdade ela via a fala sem ele. A regra de
  não repetir vale só para a instrução das telas guiadas (`renderDialogue`).
- ⚠️ O CSS do mascote no celular mira `.sz-fala-linha > :not(.sz-fala-balao)`, nunca
  `:first-child`: sem mascote (app sem `dialogueMascot`) o primeiro filho é o BALÃO, que encolhia
  para 44px e a ideia do fim cobria o "Pausar" (o e2e `lighthouse-walk` pegou). No celular
  estreito (< 26rem) o mascote tem 36px e a letra do balão 0,84rem.
- **`aspectoDoPalco`** (padrão 4/3; a Ilha passa 1.1) vira `--sz-palco-aspecto`. A cena tem largura
  `min(100%, --sz-palco-hmax × aspecto)`: no largo, `--sz-palco-hmax` vem do CSS (a janela menos o
  cabeçalho e as estrelas; o encaixe por JS do ampliado fica desligado); no estreito, ela é MEDIDA
  (`useAlturaDaCenaNoCelular`): do topo útil (abaixo da barra do app, `--sz-lesson-stage-top`; no
  ampliado, o topo do cartão) até o topo do rodapé fixo `.sz-lesson-nav-immersive` (no ampliado, o
  fim da janela), menos o que fica acima da cena e o painel abaixo dela, com piso de 6rem (o mesmo
  `max(6rem, …)` do CSS; no largo o piso é 9rem). Mede num rAF e observa a moldura, o visual, a
  caixa do painel e o rodapé. Valor fixo no CSS não servia: cada tela tem um painel de altura
  diferente. ⚠️ Em 375×667 no modo normal (barra do app + rodapé) a cena pode ficar com só 96px:
  é o preço de a fala e os controles ficarem à vista.
- **Estreito** (`useEstreito`): o conteúdo do `.sz-scene-workspace-card` abaixo de 52rem (a mesma
  régua do `scene.css`), por `ResizeObserver`; sem medida conta como largo. No estreito, o balão
  do Zappy de verdade (mascote, texto e "Ouvir" só com o ícone) mora no topo do `ConsoleVisual`
  o tempo todo, então a ideia do fim entra no MESMO balão sem remontar. A faixa "Z" (só visual)
  não existe no arranjo: ela tirava a fala e o "Ouvir" do leitor de tela. A moldura expõe
  `data-arranjo`, `data-estreito` e `data-fim`.
- ⚠️ O CSS do balão usa os ganchos estáveis da `DialogueBlockView` (`sz-fala-linha`, a linha do
  mascote com o balão, e `sz-fala-balao`), nunca as classes do Tailwind dela.
- A dica do Andar e o nome do interruptor ficam `sr-only` (não `display: none`): o leitor de tela
  os lê. A linha das estrelas fica numa linha só, menos com o "Apagar as descobertas?" aberto.
- No ampliado o cabeçalho fica numa linha (no celular, o "Voltar" só com o ícone).
- Testes: `tests/scene-discovery-faisca-arranjo.test.tsx` (onde mora cada coisa, o `compacto`, o
  fim e as telas sem arranjo) e o e2e `community-kids/e2e-scenes/faisca-uma-tela.spec.ts`. O e2e
  roda as 15 experiências em 1366×768, 1024×768, 920×768, 390×844 e 375×667, no normal e no
  ampliado, com as barras do app de verdade (a fixture `?barras`: a barra de cima fixa, as abas do
  celular e o rodapé `.sz-lesson-nav-immersive` de 72px) e com `?zappy` (a parte com a fala do
  Zappy e o mascote do app por CLASSE, como o `size-16`: com estilo na própria peça o CSS do
  celular não o reduziria); os cursos da fixture são `farol`, `cade`, os Poderes e `ilha`.
  Ele confere, entre a barra e o rodapé, também o Zappy no balão e nada em `.sz-discovery-sobre`:
  - a cena, a fala e cada controle inteiros na janela;
  - os botões dentro do seu controle e sem outro por cima;
  - a cena logo abaixo das estrelas;
  - as colunas metade/metade.

## Correções do review do Faísca (08/11/2026)

- `scene-discovery-context.ts` contém o contexto (reexportado pela moldura). O contrato opcional
  `movimento` usa o dono de mídia de `scene-activity`: vídeo pausa, fala convive, retomada exige
  gesto e pedido de foco válido. O `tempo` da Ponte também respeita esse foco. A Ponte oferece
  “Continuar partida” depois da pausa; andar novamente também retoma, sem reiniciar a partida.
- `scene-movement.ts` centraliza direções, delta limitado, RAF e limpeza dos três adaptadores
  `useAndarLivre`, `useMapaLivre` e `useAndar3D`. Soltar, perder foco, esconder a aba, recomeçar ou
  desmontar cancela o movimento. Velocidade, colisões e projeção continuam nos adaptadores.
- Sem `arranjo` (as outras telas livres), `Frame.movimento` coloca uma única cruzeta imediatamente depois do palco. Com `arranjo="faisca"`, ver a seção "Experiências numa tela só" acima. Os módulos de regras
  e memória vêm depois. Na tela estreita, a faixa se adapta à largura e o palco 3D não herda o
  mínimo de 22rem da bancada. Testar com toque e palco/setas simultaneamente visíveis, incluindo
  modo ampliado; ausência de overflow horizontal sozinha não prova usabilidade.
- O progresso dos Símbolos mostra 3 de 3 ao concluir; `sequence.passo` continua em 2, conforme
  a regra do projeto. Descrição acessível e caderninho apresentam a mesma conclusão.
- Regressões: `community-kids/tests/lesson-scene-faisca-media.test.tsx`,
  `lesson-scene-movement.test.tsx`, `e2e-scenes/faisca-percursos.spec.ts` (oito conclusões e
  alternativas) e `faisca-mobile.spec.ts` (320/390 px, toque, normal/ampliado).

## As telas livres do Faísca (08/11/2026)

Proposta "Experiências do Faísca" (Canvas aprovado, v3): as oito experiências livres da Ilha do
Farol e dos quatro Poderes passaram à moldura nova (seção abaixo). Regras pedagógicas em
`docs/aulas-interativas-tecnico/DESCOBERTA-GUIADA.md` ("No Faísca").

- **O personagem anda até as coisas.** Chegar perto (borda de subida, `useChegada`) é o gesto do
  jogo; os botões de gesto ("Encostar…", "Pegar…", "Tocar…", "Esperar 1 segundo") saíram. O motor
  NÃO ganhou ação: a tela traduz o lugar do personagem nas ações de sempre.
- **`scene-faisca-livre.tsx`**: as peças comuns. `useMapaLivre` (o andar no mapa 2D do Farol, com
  `LIMITES_DO_MAPA`), `ModuloAndar` (as setas), `Encaixe` (a peça que encaixa, como o "não"),
  `Troca` (a peça que se troca tocando, com a frase da regra inteira), `CaderninhoDe`,
  `PerguntaGrande`, `useOlhar`, `useRepetir` e `cartoesDaAtividade`. Classes `sz-discovery-livre-*`,
  na seção "as telas livres do Faísca" do `scene-discovery-moldura.css`.
- **Os Poderes** (`scene-poder-ponte|moedas|simbolos|cabana.tsx`, os nomes exportados de antes): os
  palcos (`scene-timed-bridge`, `scene-coin-counter`, `scene-symbol-sequence`, `scene-two-pieces`)
  ganharam a prop opcional `heroi`; sem ela, tudo como antes (bancadas, quizzes e o
  `exploration-stage` usam o mesmo palco). Na ponte, o relógio do jogo anda sozinho e o da partida
  começa no primeiro passo; a fala vem de `discoverySpeech(ponteGuidance(state, has, {rodando}))`,
  porque só a tela sabe se o relógio corre. Nas moedas e na cabana, trocar a peça com o personagem
  parado no baú ou na porta despacha `try-chest`/`try-cabin` de novo.
- **A Ilha** (`scene-island-discovery.tsx`, `IslandDiscovery` e `passoDaSeta`): a câmera é um
  controle de três lugares (Frente, Lado, Cima) e cada número tem − e + na cor do eixo. No contato,
  `islandContact` alimenta o selo do encontro o tempo todo (o "Testar o encontro" saiu), trocar a
  câmera também testa, e as setas seguem a câmera (`passoDaSeta`).
- ⚠️⚠️ **A cena é o jogo do curso** (pedido dela): a porta com o não (aula 3) acontece na ILHA 3D
  (`scene-door-not.tsx` → `scene-ilha-porta.tsx`, `IlhaDoJogo`), não no mapa 2D da Chave do Farol.
  O palco carrega o GLB do jogo por `scene-ilha-glb.ts` (`carregarIlhaDoJogo`, também usado pelo
  `IslandWorld`), usa as áreas de andar e os sólidos do jogo (`podeAndarNaIlha`), a câmera de cima e
  de lado (`VISTA`, az −0,95) acompanhando o personagem, e gira as setas como o `controlWithKeys`
  do runtime (`setasNaVista`). A porta obedece à resposta (`lighthouseDoorAnswer`) e o balão preso
  ao farol diz SIM ou NÃO; parado no farol, encaixar o "não" pergunta de novo na hora. Expõe
  `data-heroi` e `data-vista-az` para o e2e.
- Testes: `scene-poder-ponte-moedas`, `scene-poder-simbolos-cabana`, `scene-door-not`,
  `scene-ilha-ideia` e `scene-despacho`; e2e `community-kids/e2e-scenes/faisca-livres.spec.ts`
  (uma descoberta por experiência pelo teclado e as oito em 390 px).

## A moldura das experiências livres (08/11/2026)

Uma criança testou as experiências do Cadê e do Farol e não entendeu o que fazer. A proposta
aprovada no Canvas "Experiências do Cadê e do Farol" virou a moldura de TODAS as telas livres
(`setup.freeExploration`, as ~60 telas que usam `Frame`). Regras pedagógicas em
`docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md` e `DESCOBERTA-GUIADA.md`.

- **`scene-discovery-frame.tsx` (`Frame`)**: a API de antes continua (`goals`, `completed`, `done`,
  `reset`, `stage`, `hud`, `after`, `children`) e as telas novas passam `cartoes`, `fotos`, `ideia`,
  `ponte`, `mostrarIdeia`, `pulso`, `noPalco`, `sobrePalco`, `abaixoDoPalco`, `controles`,
  `ferramentas` e `raiz`. Anatomia: a linha de cima (placa "Sua vez"/"Você descobriu!", uma
  estrela por descoberta, as ferramentas da tela, o som e o Recomeçar); o palco (selo "Você
  descobriu!" com som a cada descoberta nova); o painel embaixo (os `Modulo` da tela); à direita, o balão
  do Zappy, os cartões e "Seus testes". ⚠️ Os `children` das telas antigas ficam na coluna das
  ações (`ConsolePrancha` logo abaixo da fala), como antes: embaixo da cena eles empurravam o palco
  para fora da tela ampliada (e2e `scene-workspace` e `scene-expansion-width`).
  - ⚠️ **Cartões só de leitura** (decisão dela): nada de botão nem cursor de mão; a criança explora
    na ordem que quiser. Nas telas antigas o cartão feito diz só "Descobri!": o rótulo da meta no
    catálogo fala de bloco ("Em Ao iniciar, …") e as telas livres falam só da ideia.
  - **A ideia no balão**: com tudo descoberto, o balão do Zappy vira o cartão dourado ("A ideia que
    você descobriu" + "No seu jogo: …"), e o "Ouvir" lê as duas frases. Sem `ideia`, vale a fala de
    conclusão que a tela já tinha. `semNoSeuJogo` tira o prefixo da ponte do motor (a moldura o
    escreve em negrito).
  - **Recomeçar** é o botão redondo da linha de cima, com o nome "Recomeçar experiência" para o
    leitor de tela; com alguma descoberta ele pede "Apagar as descobertas? Sim / Não".
  - **Peças exportadas**: `Modulo`, `Filme`, `Redondo`, `TeclaDeSeta` (seta e WASD pela posição da
    tecla, `code`), `Cruzeta`, `Interruptor`, `Velocidade` (Devagar/Rápido), `Caderninho`,
    `BotaoGrande`, e os hooks `useFotinhos` (o `dispatch` com a fotinho de cada gesto e de cada
    descoberta), `useAndarLivre` (4 direções no relógio do navegador) e `useNaTela` (a tecla só
    vale com a experiência na tela, conferida pelo retângulo NA HORA da tecla).
- **`DiscoveryContext.dialogue(text, opcoes?)`** (`FalaDaDescoberta`: `textos`, `pose`,
  `falarSozinho`, `corpo`). Com opções, o `scene-activity` monta a `DialogueBlockView` direto, com o
  Zappy animado quando o app tem `renderInstruction` (o `ZappyAnimated` do `lesson-ui`, o mesmo do
  Kids e do adulto) e as vozes da atividade (MP3 só quando a frase é exatamente uma fala fixa). O
  contexto ganhou `continuar` (só o "Continuar para a pergunta"): as telas novas não mostram o
  Desfazer nem a pista.
- ⭐ **Voz automática**: `DialogueBlockView` ganhou `falarSozinho`. Ligado, a fala toca sozinha
  quando o TEXTO muda (a da abertura fica com o "Ouvir"). A moldura liga depois do primeiro gesto
  da criança e com o som ligado. ⚠️⚠️ **Foco de mídia com tipos** (`lesson-media-focus.ts`,
  `registerLessonMedia(owner, pause, { tipo })`, `midia` | `fala` | `relogio`): a fala e o relógio
  de uma cena NÃO se pausam (a voz automática congelava os quadros do Farol a cada fala nova);
  vídeo segue pausando tudo. A `DialogueBlockView` e o `ZappyOuvirButton` são `fala`; o
  `useRitmoDosQuadros` e o dono da cena (`scene-activity`) são `relogio`.
- **Full review de 08/11/2026 (o que ficou de regra):**
  - o foco de mídia é de MAIS DE UM dono (`comFoco`): quem convive com quem pediu não é pausado e
    continua com o foco (com um dono só, a fala tirava o foco do relógio sem pausá-lo e o bipe da
    cena calava para sempre); pedido antigo do mesmo dono é invalidado por pedido;
  - a voz automática espera a fala ASSENTAR (`FALA_ASSENTA_MS`, 700 ms) antes de tocar: no andar a
    fala trocava a cada aperto da seta e o Zappy recomeçava várias vezes por segundo;
  - desligar o som avisa pela janela (`EVENTO_DO_SOM`) e a `DialogueBlockView` para também o MP3;
  - o `AudioContext` dos sons é retomado a cada som (no iOS ele nasce suspenso fora de um gesto);
  - a seta e o WASD não pegam a tecla com o foco num `video` ou `audio` (`alvoDeTexto`);
  - na posição, o passo que passaria da borda é RECUSADO com o aviso, nunca cortado no 0: cortado,
    a chave saía da grade de 60 e 40 e o alvo (271, 253) ficava impossível;
  - o selo "Você descobriu!" sai na hora quando o Recomeçar apaga as descobertas; o gesto recusado
    não leva a fotinho da próxima mudança (`GESTO_VALE_MS`).
- **Sons** (`lib/scene-sons.ts`): `SONS.descoberta|quadro|encaixe|aparece|nada|ponto|pegar|tranca|
  abre|escreve|borda`, feitos na hora com WebAudio, sem arquivo. A preferência é por aparelho
  (`sz:experiencia:som`, toda leitura em try/catch) e desliga também a voz automática.
- **CSS**: `scene-discovery-moldura.css` (importado pelo `styles/scene.css`), classes
  `sz-discovery-*`, tokens `--szd-*` lendo os `--sz-kids-*` com reserva. Respeita
  `prefers-reduced-motion`; as dicas de teclado (`sz-discovery-so-teclado`) somem em tela de toque.
  ⚠️ A linha de cima e a Velocidade quebram linha em celular estreito (o e2e de 320 px pegou os
  botões passando da borda do console).
- **As 7 telas do Cadê e do Farol**:
  - `scene-discovery-garden.tsx`: o toque (a peça "Quando tocar → mostrar" encaixa num slot sobre
    o jardim; "Esconder de novo") e os achados ("+1"/"continua N" sob o placar; "Nova busca");
  - `scene-walk-camera-lenta.tsx` (`WalkEmCameraLenta`) e `scene-walk-beirada.tsx`
    (`WalkNaBeirada`): `ControlesDoAndar` (tecla de seta → ou D, Velocidade), `FerramentasDoAndar`
    (Pausar, Começo), o `Filme` com a `TiraDeQuadros` e, na beirada, o módulo "Limite da tela" (a
    cerca). O palco do Farol é `PalcoDoAndar` (`scene-farol-palco.tsx`: a tela do jogo, o
    personagem em x 21, pegadas recentes, a tela que pisca no Devagar, a faixa fora da tela, a
    cerca e o 👀; ganchos `data-walk-hero`, `data-personagem`, `data-x`). ⚠️ A Nave segue com os
    palcos dela (`PalcoEmCameraLenta` e `LighthouseWalkStage`). `useRitmoDosQuadros`,
    `TiraDeQuadros`, `SeloDoQuadro`, `BotoesDoRitmo` e `SetaDeSegurar` continuam exportados (o
    `scene-walk-passinho.tsx` usa os de antes);
  - `scene-discovery-controls.tsx`: `Memory` e `Door` com `PalcoFarolLivre` (andar livre, a chave
    pega no chão por proximidade, o caderninho, o balão da porta com a largura medida pelo texto)
    e `Position` (− e +, réguas, aviso de borda, o palpite grande do y, teclado com setas, WASD, +,
    −, X e Y, e o desafio do alvo depois das 4 descobertas). `proximoGestoDaMemoria` decide o que
    pulsa na memória. ⚠️ O lugar anterior da chave (quadrado pontilhado e seta até a chave) é
    desenhado só pelo palco, `MarcaDoLugarAnterior` em `scene-lighthouse-position.tsx`; as réguas
    não repetem a marca, o alvo tem borda contínua e o número vai para o lado depois de subir ou
    descer (20/11/2026: uma criança achou confusa a linha pontilhada, que não diz para onde a chave
    foi, e as duas marcas sobrepostas).
  - As falas vêm do motor (`discoveryGuidance`, as que o Admin grava com voz); a ideia, a ponte e os
    momentos que só a tela conhece (o palpite e o alvo da posição) vêm de `discoverySpeech(id,
    cenario)` do core.
- Testes: `tests/scene-discovery-moldura.test.tsx` (estrelas, cartões só de leitura, ideia no
  balão, voz depois do gesto, telas antigas), os das telas (`scene-walk-camera-lenta`,
  `scene-walk-beirada`, `scene-farol-ideia`, `scene-livre-nave-c`) e, no Kids, os e2e
  `lighthouse-walk.spec.ts` e `lighthouse-position.spec.ts`. Ensaio visual fora do git:
  `community-kids/tmp/experiencias-reais/` (`serve.ts` na porta 5223 e `percursos.mjs`, que percorre
  as 7 até o fim, com o Node).

## Estúdio de desafio: portais no diálogo e coluna Missão (01/11/2026)

Retorno de quem testou a sua ilha: no desafio, os campos dos blocos não aceitavam digitação, a
lista não abria e o botão direito não fazia nada. Causa: o `<dialog>` aberto com `showModal()`
deixa inerte tudo o que fica fora dele, e os portais do Blockly e os menus do Studio moravam no
`document.body`. `arquipelago-challenge-dialog.tsx` passa o próprio diálogo ao
`StudioPortalContainerProvider` do Studio (ver o CLAUDE.md de lá); o Studio põe ali os portais do
Blockly e os menus. ⚠️ Outro diálogo modal com Studio dentro precisa do mesmo provider. A rotina
dos Lumis (Blockly cru, sem Studio) segue com `arquipelago-rotina/blockly-dialog.ts`.

A coluna **Missão** (à esquerda no computador, `lg:w-72`; primeira de duas abas no celular,
Missão e Estúdio, por cima do Estúdio montado para ele não remontar) mostra o pedido, o print
"Como fica" (`desafio.imagem`, opcional), os objetivos obrigatórios com marca de feito (a dica do
objetivo só depois de verificar e faltar; a contagem é só deles) e as dicas. O extra mora numa caixa
só (02/11/2026, antes ele aparecia na lista e de novo embaixo): o título e o texto do
`desafioExtra`, o prêmio (`moedasExtra`) e os objetivos opcionais com a marca; "Para depois dos
objetivos" até os obrigatórios passarem, quando a caixa ganha destaque; feito, "· feito" e o selo
"Extra feito" no rodapé. Recolher fica no `localStorage`
(`sz:arquipelago:missao-recolhida`); o balão de primeira vez (Zappy só no Kids) em
`sz:arquipelago:missao-balao-visto`. O rodapé mantém o progresso e "Verificar projeto". Testes:
`tests/fixtures/arquipelago-challenge-dialog.fixture.tsx`.

## Minijogo Python na área dos pais, 31/10/2026

A prévia usa POST no mesmo BFF familiar da leitura, com o id do desafio na query. A grade
atual do Auth confirma o perfil; a API reconfirma o vínculo e a revisão da cópia aprovada.
A autorização do ambiente recebe o perfil da criança, público Kids e somente leitura.
O player recebe `environmentUrl` só neste contexto. A sessão do responsável nunca usa a
rota de ambiente da criança nem ganha acesso a verificação, edição ou terminal.

## Apresentação de aula compartilhada, 31/10/2026

`components/lesson-ui` é a fonte de apresentação das aulas Kids e adultas. Os hosts fornecem
apenas seus dados e permissões. O compartilhamento não altera a identidade das chamadas nem
libera compartilhamento de Estúdio nas oficinas. O diálogo usa o estado de voz real do player,
e a imagem estática e a animada vêm da mesma exportação ediSVG. O tema de aula é canônico no
UI; o host adulto o seleciona somente quando `.sz-lesson-ui` está montado. Os recursos de
celebração moram em `assets/lesson`, copiados por `scripts/sync-lesson-assets.mjs` nos builds.
A avaliação Kids recebe só os dados do perfil; o host adulto passa nome da própria conta e
idade nula. O progresso prioriza o resultado do servidor e usa a posição apenas sem esse dado.

## Reservas de arte compartilhadas, 31/10/2026

As poses do Pensa e da porta do Arquipélago vêm de `@sistemazero/edisvg/builtins`.
São imagens estáticas exportadas do mesmo projeto que a animação, sem carregar o player.
Quem hospeda (Kids, comunidade ou Admin) sincroniza os assets antes de dev/build. O shell
não importa o jogo nem o editor ediSVG. A referência de animação do módulo é o contrato neutro
ModuleAnimation do core, não um campo de URL ligado a um fornecedor de animação.


## Visitas adultas do Arquipélago (L12, 30/10/2026)

O host reconhece apenas `/visitas-adultas/convite`, `/abrir` e `/conferir`. O host Kids recusa
os três antes da rede. Shims só no app community; nunca criar equivalentes no Kids.
O BFF mantém no-store, corpo de até 1024 bytes e os métodos GET/POST/DELETE previstos.
Não chama a lista de perfis Kids ou tenta descobrir o nome de quem compartilhou. O código
segue no corpo autenticado, nunca em URL. A API é dona do consentimento e da projeção.

## Trajeto familiar do Arquipélago (L10, 30/10/2026)

O BFF repassa PUT de até 129 KB e GET dos percursos conhecidos com `private, no-store`.
A leitura de irmão exige também a lista atual do Auth: perfil ausente é 404 e leitura
indisponível é 502, sem pedir o artefato ao jogo. O serviço reconfirma conta e permissão.
O host aceita apenas os caminhos de percurso conhecidos e bloqueia família no adulto.
Os apps têm shims de leitura/escrita própria; só o Kids tem o shim da trajetória do irmão.
Nenhuma regra de corrida ou armazenamento de amostras mora na plataforma.

## Cores conquistadas do Arquipélago (A02, 30/10/2026)

O host permite `/desafios/cores` nos dois públicos. `arquipelagoCoresConquistadas.GET` repassa
para o gateway com `private, no-store`; os apps Kids e adulto expõem seus próprios route shims.
Identidade vem da sessão, nunca de query/corpo fornecidos pelo jogo. Sem método de escrita.
A porta genérica `servico.buscar` continua na mesma versão. Servidor ou host antigo pode recusar
o caminho: o jogo preserva a última cor confirmada e usa conclusões disponíveis no catálogo.
Testes: `arquipelago-host.test.ts` e `arquipelago-routes.test.ts`.

## Avatar por cima do Arquipélago (L09, 30/10/2026)

`avatar`/`vestir` aceita `MoldeDoVestuarioSchema` V1. O host confere o perfil pela rota de acesso,
abre `ArquipelagoAvatarDialog` com o configurador existente e relê o avatar confirmado ao voltar.
O mesmo resolver fica reservado até a leitura terminar; unmount cancela e invalida o retorno.
O configurador recebe `onReturn` opcional. Sem ele, a navegação completa continua igual.
Com ele, Voltar cancela a prévia e Salvar retorna após PUT e captura. Saída durante operações
em voo é bloqueada. A compra é a mesma de antes, sem preço escolhido pelo jogo.

`SeasonalAvatarChoices` usa somente peças do catálogo autenticado, com categoria compatível,
e preço do serviço. As sugestões recolhem após escolher, para preservar a prévia. No adulto,
ficam dentro do painel existente para manter as áreas da grade. Kids e adulto mantêm suas peles.
Prova local e limitações: `docs/qa/2026-10-30-vestuario/README.md`.

O allowlist `CAMINHOS_DO_JOGO` inclui os seis caminhos exatos de insumos, pedidos e profissões.
Adicionar uma rota no BFF sem esta lista impede a chamada no jogo hospedado. Os testes do host
cobrem ambos os públicos, corpo, AbortSignal e recusa de caminhos arbitrários.

## Publicações do Mural no fliperama (L05, 29/10/2026)

`arquipelagoJogosDoMural` repassa `GET /hub/my-playable-showcase`, valida `JogosDoMuralSchema`
e responde `private, no-store`; `/api/arquipelago/mural` existe nos dois apps. Não recebe autor
ou público do jogo. O Hub deriva ambos da identidade do gateway.
O host aceita `estudio` / `jogo-do-mural` com UUID estrito e mantém a exclusão mútua das
ferramentas. `ArquipelagoMuralPlayer` monta o `PublicPlayer` existente em diálogo, com a pele
do público, devolução de foco e desmontagem ao sair. `embedded` só ajusta a altura ao diálogo;
a página pública continua com `h-dvh`. A leitura do projeto é abortada ao fechar ou reiniciar.
Não copiar fonte de publicação para o jogo: isso perderia a revogação e os runtimes Python/Pro.

## O desenho da criança no jogo: vagas de arte (29/10/2026, etapa 5)

Design em `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`. O bloco de Estúdio da
aula com `content.artSlots` põe nos materiais do jogo o desenho que a criança entregou no bloco de
Pinta de cada vaga, a cada abertura:
- **Leitura**: `GET /api/members/lessons/:lessonId/blocks/:blockId/art-slots` (handler
  `routes.artSlots`, client `members.getArtSlots`, atalhos `route.ts` no community e no Kids) →
  `ArtSlotsView {slots: [{name, mode, replaces, asset}]}`; quem decide acesso e de qual perfil é o
  members.
- **Conversão** (`lib/lesson-art-load.ts`, `loadLessonArt` + `convertPintaWire`): o desenho guardado
  (`pintaAssetFromWire`) vira imagem do Estúdio pelo MESMO exportador do Pinta
  (`exportLoadedAssetForStudio` de `@sistemazero/pinta/studio-library`, PNG nos tetos do Estúdio,
  com as animações). Leitura que falha ou desenho que não converte deixam a vaga vazia e ligam o
  recado `copy.estudio.desenhoNaoVeio`; o bloco nunca quebra por isso.
- **Montagem** (`lib/lesson-art-slots.ts`, `applyLessonArt`, puro): `add` acrescenta ou atualiza a
  imagem com o nome da vaga (id `lesson-art-<vaga>`, `source: 'lesson-art'`) e NUNCA troca uma
  imagem da criança com o mesmo nome; `replace` troca a imagem `replaces` mantendo id e nome (os
  blocos que a usavam passam a mostrar o desenho). Vaga vazia não tira o que já entrou; sem
  mudança volta o MESMO objeto; Pro e Python ficam como estão.
- **Onde roda**: no efeito da semente do `studio-block.tsx`, DEPOIS de escolher a versão (local,
  envio, cadeia, inicial) e antes de montar o editor; só com `player.viewerId` (a prévia e o ensaio
  do Admin não têm desenho de criança). A impressão do conteúdo ignora `lesson-art`, então abrir
  com o desenho não marca o projeto como mudado.
- **Full review (29/10/2026):** a montagem respeita os tetos de materiais do Estúdio
  (`STUDIO_ASSETS_TOTAL_CHARS` 33 milhões e `STUDIO_ASSETS_MAX_COUNT` 128, amarrados ao
  `PROJECT_ASSET_LIMITS` por teste): o desenho que estouraria fica de fora com o recado
  (`onTooBig`), em vez de o saneamento do Estúdio sumir com imagens caladas. A leitura das vagas
  começa junto com a escolha da versão (não depois) e não roda sem internet (`resumeOffline`).
- Testes: `tests/lesson-art.test.ts`.

## Arquipélago Vagalume: a porta do jogo (27/10/2026)

O jogo mora em pacotes próprios (`docs/arquipelago.md`); aqui só fica a porta da plataforma.

- **`routes/arquipelago.ts`** (`createArquipelagoRoutes({ gateway, profiles })`, espalhado no
  `createShell`):
  `arquipelagoAcesso` (GET), `arquipelagoSalvamento` (GET/PUT), `arquipelagoTempo` (POST) e
  `arquipelagoLimiteDaFamilia` (GET/PUT, o app embrulha com o portão dos pais) e `arquipelagoCartas`
  (GET, os cartões da rotina dos Lumis, 27/10/2026) repassam ao gateway
  `/arquipelago/*` com a sessão; corpo JSON de até 96 KB, sem regra de jogo (quem decide acesso,
  revisão, tempo e suporte somente leitura é o `arquipelago-api`). A exceção é o GET do limite
  (28/10/2026): ele lê antes a grade de perfis da conta no Auth e manda os ids dos perfis prontos em
  `?perfis=` (até `PERFIS_DA_FAMILIA_MAXIMO`), para o serviço dizer `algumaCriancaVe`; sem a grade,
  nada segue e o cartão some. `arquipelagoSemanaDaFamilia` (GET, fase1-18) usa os mesmos perfis
  prontos, confere a resposta pelo contrato (fora dele, 502) e põe o NOME de cada criança da grade
  do Auth (o serviço do jogo nunca sabe nomes; id fora da grade sai). A galeria (29/10/2026):
  `arquipelagoGaleria` (GET) e `arquipelagoGaleriaCompras` (POST, corpo até 1 KB), e `/galeria` e
  `/galeria/compras` em `CAMINHOS_DO_JOGO` do host. Recordes e visitas (fase3-12, 29/10/2026):
  `arquipelagoIrmaos` (GET) pede ao serviço os irmãos (sem nomes) e, se houver algum, os irmãos da
  sessão de perfil ao Auth (`profiles.siblings()`, `GET /auth/profile-session/siblings`), junta o
  NOME pelo id e tira quem não está na lista; Auth fora ou resposta fora do contrato → 502.
  `arquipelagoCasaDoIrmao` (GET `:id` uuid) é repasse. As duas sem cache; `/irmaos` e
  `/irmaos/<uuid>/casa` no host (`caminhoDoJogo`). `arquipelagoPermissoesDaFamilia`
  (GET/PUT, corpo pequeno) é repasse. Desde 16/12/2026 (permissões por criança) repassa
  `?porCrianca=1` e o `perfilId` do corpo, e tira do corpo o `porCrianca` devolvido (lê até 8 KB;
  o resto precisa caber em 1 KB, o teto do gateway). `arquipelagoCliente` (GET
  `/api/arquipelago/cliente/:arquivo`) repassa o cliente compilado na mesma origem, só nomes do
  build (`.js`, `.js.map`, `.glb`, `.json`), com o IP de quem pediu e só os cabeçalhos de cache.
  Desafios (27/10/2026): `arquipelagoDesafios` (GET, `?ilha=` conferida), `arquipelagoDesafio`
  (GET `:id` uuid), `arquipelagoDesafioVerificar` (POST, corpo até 4 MB, prazo de 165 s no
  gateway; os shims põem `maxDuration = 180`) e `arquipelagoDesafioRecompensaVista` (POST).
  C02b (30/10/2026): `arquipelagoDesafioAmbiente` (POST, até 2 MB, repasse sem cache ao serviço,
  a decisão do ambiente Python) e `arquipelagoDesafioPro` (POST `/api/arquipelago/desafios/:id/pro`,
  o molde de `lesson-pro-runtime.ts`: abre o desafio no serviço com a sessão, exige a mesma
  revisão, tira o modelo Pro do projeto INICIAL e compila no executor com
  `opaqueStudioRuntimeExecutionId('arquipelago', jogadorId, id, revisao)`). O diálogo
  (`arquipelago-challenge-dialog.tsx`) monta o Python por `useArquipelagoChallengeRuntime`
  (`@sistemazero/studio/challenge-runtime`) e o Pro com o adaptador `proRuntime` nessa rota; a
  paleta do jogo (`blocosPermitidos`) só vale no JavaScript. Nenhum dos dois usa o Estúdio livre
  (vendido à parte). Testes: `tests/arquipelago-routes.test.ts` e
  `tests/fixtures/arquipelago-challenge-dialog.fixture.tsx`.
- **`components/arquipelago-host.tsx`**: `ArquipelagoHost` lê o manifesto, importa a entrada com
  `webpackIgnore`/`turbopackIgnore` e chama `montarArquipelago`; `criarPlataformaDoArquipelago`
  monta a `Plataforma` do contrato com as MESMAS rotas das telas (avatar, quarto, gamificação) e o
  serviço só em `/acesso`, `/salvamento`, `/tempo`, `/cartas` e nos desafios (`caminhoDoJogo`:
  lista com `?ilha=`, o desafio por uuid e o prêmio visto; conferir NÃO, quem manda o projeto é
  o Estúdio de desafio da página). Ferramentas: Pinta, Molda e Estúdio abrem de
  verdade por cima do jogo (`arquipelago-creation-dialog.tsx`), com o jogo pausado.
- **O molde de um objeto (28/10/2026):** o jogo pede `abrirFerramenta({ferramenta: 'pinta' |
  'molda', proposito: 'objeto', molde})` (o projeto azul do modo construção). `lerPedidoDeObjeto`
  (`lib/arquipelago-objeto.ts`, puro) lê o `MoldeDeObjetoSchema` e devolve a tela do Pinta
  (`telaDoPinta`: a `planificacaoDoMolde` do contrato com a frente marcada) ou a caixa do Molda
  (`caixaDoMolda`: 16 unidades da grade por célula, encolhida para caber, com o teto de
  triângulos do molde em `maxTriangles` para o "Leve para a ilha" da oficina), ou a recusa
  (`sem-faces`, `molde-invalido`, `em-breve` para o Estúdio). Depois segue o MESMO caminho de criar
  no jogo (acesso em `/ferramentas/:ferramenta`, posse do perfil); o diálogo passa `initialCanvas`
  ao `PintaClient` e `initialModel` ao `MoldaClient`, e o subtítulo vira "Molde: <nome>". O id
  devolvido é o da criação aberta (`concluir()`), que o jogo guarda em `aparencia`. O nome
  `molde-<objeto>` reabre a mesma criação na segunda vez. Testes: `tests/arquipelago-objeto.test.ts`.
- **`components/arquipelago-porta.tsx`** (27/10/2026, polimento da Fase 0): `PortaDoArquipelago`
  desenha os estados antes de o jogo montar (abrindo, ainda não abriu, erro) na noite do
  arquipélago (céu com estrelas, ilha com farol e casinha em SVG, sem arquivo para baixar), com o
  Zappy só no Kids e a voz de cada público; `AvisoDaFerramenta` cobre o jogo enquanto a
  ferramenta carrega e quando ela falha ("O jogo ficou pausado"). Animações com
  `prefers-reduced-motion`. O diálogo da ferramenta tem cabeçalho com o nome e o ícone dela,
  "Voltar ao jogo" e "Usar no jogo" (`sz-btn-gradient`, a cor de ação de cada pele); voltar com a
  ferramenta ainda abrindo sai na hora, e "Sair sem guardar" só aparece quando guardar falhou.
  Testes: `tests/arquipelago-porta.test.tsx` e a fixture do diálogo.
- **A porta adulta (fase3-13, 29/10/2026):** `arquipelago-porta.tsx` virou só do Kids (com o
  Zappy) e exporta `PeleDaPorta`, `PELE_KIDS_DA_PORTA`, a `Paisagem` e as animações. A adulta é
  outra tela, `arquipelago-porta-adulta.tsx` (a mesma paisagem, o cartão `sz-palco`, `sz-kicker`,
  `sz-h2`, `sz-btn`/`sz-btn-outline`, sem mascote; textos em `TEXTOS_DA_PORTA_ADULTA` e
  `AVISOS_DA_PORTA_ADULTA`), que ⚠️ só entra pela ENTRADA `arquipelago-host-adulto`
  (`ArquipelagoHostAdulto`: o host com `publico="adulto"` e `pele`), no padrão do avatar e do
  quarto adultos. O `ArquipelagoHost` recebe `pele` (padrão, a do Kids) e passa o `Aviso` ao
  `ToolLoadBoundary`. O diálogo da ferramenta muda por `audience` só por classes (`CABECALHO`: no
  adulto, o cabeçalho no palco e a ação `sz-btn`). `soDoKids` (tempo e irmãos) responde 404 sem
  rede fora do Kids. Testes: `tests/arquipelago-porta.test.tsx` (porta do Kids byte a byte, por
  hash), `tests/arquipelago-porta-adulta.test.tsx` e `tests/arquipelago-host.test.ts`.
- Dependência nova: `@sistemazero/arquipelago-contracts` (o único pacote do jogo que a plataforma
  pode importar). Testes: `tests/arquipelago-routes.test.ts` e `tests/arquipelago-host.test.ts`.


## Quarto 3D com as peças do Blender (27/10/2026)

Pedido dela: refazer as peças do quarto no Blender, com prévias nas bandejas como no avatar, e
acrescentar peças novas. Vale para o Kids e o adulto (a cena e as bandejas moram aqui).

- **`FurnitureModel` carrega o GLB** (`room-glb-model.tsx`: `useGLTF(roomGlbUrl(id), false, false)`,
  uma cópia da cena por peça posicionada, `<Suspense fallback={null}>` e uma barreira de erro).
  As primitivas de antes viraram `FurniturePrimitive`, a RESERVA quando o arquivo não baixa (peça
  nova sem reserva cai na caixa). O `Pet3D` faz o mesmo com os bichinhos.
- **Animação:** o GLB pode trazer animações (bichinhos, `aquario`, `lampada-lava`); o
  `RoomGlbModel` toca todas em laço quando o `RoomMotionContext` deixa. O `RoomCanvas3D` liga o
  contexto e o `frameloop="always"` com bichinho, festa ou peça com `animated` no
  `ROOM_ITEM_INFO`, e desliga com `prefers-reduced-motion` e no `staticView`.
- **Miniaturas:** as peças mostram `roomThumbUrl(id)` nas bandejas
  (Kids: loja, troféus, bichinhos; adulto: os mesmos, com `.sz-cos-tile-thumb` e
  `.sz-cos-trophy-thumb` no `cosmetics-adult.css` do community) e cai no emoji (Kids) ou no ícone
  de linha (adulto) sem a imagem. O troféu travado do Kids mostra a miniatura apagada com o cadeado.
- **Catálogo:** 27 peças novas em `ROOM_ITEM_INFO` (espelho do members), nichos novos no
  criado-mudo (0,64) e na cômoda (0,92).
- Os arquivos ficam em `public/room3d/{items,thumbs}` de CADA app; scripts e contrato em
  `community-kids/scripts/room-blender/README.md`; teste em
  `community-kids/tests/room3d-catalog.test.ts`.

## Peças novas do avatar e a aba Enfeite (26/10/2026)

Pedido dela, a partir do Canvas "Provador do avatar": 32 peças próprias, iguais no Kids e no
adulto (lista e ids em `docs/gamificacao.md` §6; os scripts que as geram moram em
`community-kids/scripts/avatar-blender/`).

- **Categoria nova `hairAccessory` ("Enfeite")**, entre Chapéu e Blusa: laço, tiara, coroa de
  flores, presilhas e orelhinhas. Removível (`enfeite-none`), com a paleta das roupas, e o chapéu
  a esconde junto com o cabelo (`AVATAR_HIDE_GROUPS.hat`). No Kids entra no grupo Cabeça
  (`KIDS_AVATAR_CATEGORY_GROUPS`); no adulto, nas frases de `skin.ts` (`categories`,
  `colorHeading`, `itemsHeading`). As duas miniaturas (`thumb-canvas.tsx` e o gerador) a tratam
  como peça de cabeça.
- **Acessório com cor**: `accessory` passou a usar a paleta das roupas (o colar e o cachecol
  novos, e a gravata e a gravata-borboleta, que já tinham `Color_`). Default `#e74c3c`.
- **`AVATAR_FIXED_COLOR_PARTS` + `paletteForPart(categoria, peça)`**: peça de cor embutida numa
  categoria com paleta (brincos de metal, óculos 2, fantasias) esconde a fileira de cores, porque
  a cor não mudaria nada. O configurador usa `paletteForPart` na tela e no "Surpreenda-me".
  ⚠️ O teste do Kids lê os materiais de cada GLB: peça sem `Color_` fora da lista reprova.
- Peças novas têm nome que diz o que são ("Rabo de cavalo alto"); as antigas seguem numeradas.

## As telas da Jornada do Criador voltam ao visual de cada app (26/10/2026)

Pedido dela: o currículo novo tinha trocado as telas aprovadas por componentes genéricos daqui
(`components/creator-journey.tsx`, que só trocavam `kids-carta` por `sz-card`). O arquivo SAIU:
cada app desenha as próprias telas (Kids em `community-kids/src/components/kids/creator-journey/`,
adulto em `community/src/components/community/journey/creator.tsx`, Admin em
`admin/src/components/admin/creator-journey-grid.tsx`). Aqui ficou só a régua que as três leem.

- **`lib/creator-journey-presentation.ts`** (puro): `creatorStageChecklist` (cursos da trilha,
  missão, Poderes, com `required` = `minimumPowers`), `creatorStageMissing`/`creatorStageTodo`,
  `creatorEntryCard(entry, catalog, mine)` (título, capa, faixa 2D/3D, aulas feitas, estado
  `done|progress|start|locked|no-access|planned|unknown` e os dois links), `creatorEntryAction`,
  `creatorEntryNote` (o motivo do cadeado, `role: 'base3d' | 'after-pair'` ou `futureStage`),
  `creatorNextStep` (o que já começou antes do que não começou, depois a ordem da trilha; só o que
  abre de verdade) e as réguas das Maestrias (`creatorMasteryProgress`, `creatorMasteryEntryNote`,
  `creatorMasteryLevelStatus`, `creatorMasteryApprovalLabel`, `creatorMasteryLevelTitle`).
- **Nomes unificados (decisão dela):** os cursos 2D e 3D de cada posto são **Cursos da trilha** no
  Kids, no adulto e no Admin (`CURRICULUM_ROLE_LABELS`: "Curso da trilha 2D/3D", "Missão da trilha",
  "Poder", "Extra"). "Base" e "par" ficam só por dentro (ids, `pairCompleted`).
- **`course-curriculum-context.tsx`**: o papel do curso vira chip da pele (amarelo no Kids,
  `sz-chip sz-chip-acao` no adulto) com "Trilha X" ao lado.
- **Prévia** (`qa/creator-journey-serve.ts`): renderiza os componentes DOS APPS (o Tailwind varre a
  pasta de cada app, `base`), com `/zappy/*` e as capas dos jogos; `/admin-grid` (e
  `?screen=editor`) mostra a grade e o editor do Admin. Fixture novo: `state=coder` e
  `creatorGridFixture`.
- Testes: `tests/creator-journey-ui.test.tsx` (só a régua); as telas têm testes nos apps
  (`creator-journey-screens.test.tsx` no Kids e no adulto) e o e2e
  `community/e2e-journey/creator-journey.spec.ts` cobre as duas peles e a grade do Admin.

## Currículo compartilhado e Maestrias (25/10/2026)

As políticas Kids/adulta podem conter `curriculum`; quando presente ele seleciona a nova
autoridade única do core/Members. Notas históricas abaixo sobre publicação para concluir posição
e trilhas de um curso-base só continuam válidas para políticas sem esse campo.

- As telas moram nos apps (seção de 26/10/2026 acima); `lib/creator-journey-presentation.ts` só
  produz texto, estados e destinos. Nenhuma tela concede acesso, concede Poderes ou recalcula o
  posto.
- Dois cursos-base abrem missão/poderes/extras. Uma identidade de poder conta uma vez mesmo com
  versões equivalentes. Curso concluído libera seus blocos; Mural é opcional na nova jornada.
- Views de curso têm `curriculum?: CreatorCoursePlacement`, `careerLock` e `accessReason`.
  `course-curriculum-context` explica vínculo e exceção comercial com o mesmo progresso.
  O recado de 423 lê `careerLock.curriculum`: núcleo/oficina/projeto levam à área e ao nível da
  Maestria; não inventam uma base de posto como requisito nem retornam ao catálogo genérico.
- `adult-molda-tool-access` traduz as capacidades canônicas `molda`, `molda-intermediate` e
  `molda-professional` nas faixas do editor e do contexto do Pensa, por participante. Uma política
  adulta histórica sem currículo conserva o acesso integral que `molda` concedia.
- `lib/mastery.ts` reexporta transportes do core; clients leem `/members/journey/masteries`
  e `/evidence`. `routes/masteries.ts` fixa audiência no shell, valida área/nível/body limitado,
  rejeita suporte somente leitura e encaminha apenas evidenceId/mensagem ao Members.
  `components/mastery-submission.tsx` apresenta seleção, espera, devolutiva e reenvio.
  Usa `level.available` do servidor para o envio, exclui a evidência da entrega atual e só
  anuncia avaliação pendente quando o POST responde `pending`. Resposta idempotente já revisada
  exige escolher outra versão; mudar apenas a mensagem não abre nova revisão.
- Maestria pede núcleo ou crédito validado, duas oficinas e projeto aprovado em todos os critérios.
  `nucleusCourses` e `workshops[].courses` são fatos individuais; crédito agregado nunca significa
  que cada curso foi concluído. Cada nível conserva a rubrica da versão enviada.
- `qa/creator-journey-serve.ts` é servidor exclusivo de QA em loopback: componentes e CSS reais,
  currículo editorial e alunos fictícios, nenhuma leitura de serviços. Execute no pacote.
  Cenários: fresh/one/pair/mission/power/direct/expired/planned/paused/retained/legend/mastery; telas
  map/post/areas/mastery, peles adult/kids. A API da prévia rejeita escrita explicitamente.
  `/admin-review` monta o formulário real de revisão e um Pinta fictício.
  `?evidence=gallery` monta cópias locais no formato portátil e exercita troca/download sem R2.
  O helper opcional `qa/cache-creator-preview-fonts.ts` guarda fontes públicas em cache ignorado para QA sem rede.

## Jornada Kids canônica (implementação isolada, 19/10/2026)

O caminho Kids traduz a view canônica pelo adapter kidsStudioTier/kids-journey-access; não
calcula liberação por rank fixo ou usa defaults de nível quando Members falha. Produto, paleta
curricular, extensões, linguagem e runtime permanecem autoridades separadas. Preview de equipe
própria vem de endpoint explícito e não concede posto ou earned virtual. Guardas de rota fazem
a autorização real; flags/roles do cliente não habilitam Pro/IA. Preserve remix/leitura de
projetos já existentes e todos os contratos JS/Python. Antigos exemplos resolveStudioTier nos
registros históricos abaixo não são autoridade normal Kids. Gates integrados ainda pendentes.

## Prévia da equipe no Pensa também no perfil da PRÓPRIA conta (20/10/2026)

O Kids obriga toda conta (equipe inclusive) a escolher um perfil antes de aprender, então a equipe
no Pensa está numa sessão de perfil. `loadPensaContext` (`server/pensa/context.ts`) aceita a prévia
da equipe (`kidsPreview`) em dois casos, ambos com papel privilegiado ATIVO, `actor.privileged`,
`actor.profileId === user.id`, vitrine Kids e SEM `act` (suporte nunca): a conta sozinha (como
antes) ou o perfil da própria conta (`activeProfile.accountId === actor.accountId`, contexto não
`parent`). Só no segundo caso o `pensaTeamCapabilities(actor, id, { staffSession: 'own-account' })`
manda o campo à rota interna HMAC do Members: é a afirmação que o Members precisa, porque o `actor`
não carrega impersonação (ver o CLAUDE.md do members). Sem ela o Members devolve a jornada real e a
prévia segue recusada aqui. Cliente comum e adulto: sem mudança. Testes no fim de
`tests/pensa-capabilities.test.ts` (o campo enviado e a prévia aceita; suporte, perfil de outra
conta e equipe inativa recusados; perfil de cliente igual).

## Oferta de continuidade adulta (20/10/2026)

- **`lib/adult-links.ts`**: `COMUNIDADE_ADULTO_CONTINUAR_URL` (constante de produção, como o
  `COMUNIDADE_OFERTA_URL` do Kids) e `comunidadeAdultoContinuarUrl(origem)` com
  `utm_source=plataforma&utm_medium=app&utm_content=<origem>`. Os dois apps usam: o adulto nas
  entradas da continuidade e o Kids no aviso dos 18 anos da área dos pais
  (`areaAdultaContinuarUrl` de `community-kids/src/lib/links.ts` só repassa para cá). Teste em
  `tests/adult-links.test.ts`.
- **`lib/subscription-comeback.ts`**: o botão de voltar para a Comunidade em Compras (adulto) e na
  Conta dos pais (Kids). `comebackSubscriptionId(subs, isProduct)` dá a assinatura mais recente do
  produto SÓ se ela estiver `EXPIRED` (Encerrada); `CANCELED` ainda tem acesso até o fim do período
  pago mais a carência (o botão faria pagar duas vezes) e segura o de uma encerrada mais antiga; uma
  `ACTIVE` do produto esconde todas; `PENDING` não conta. ⚠️ A view pública de "Minhas assinaturas"
  do payments (`MySubscriptionView`) não tem SKU, slug, produto nem público, só a descrição (o nome
  do produto do checkout). Por isso o público sai do NOME: `isAdultComunidadeSubscription` exige
  "adult" ("Comunidade dos Criadores (adultos)", nome que a oferta principal adulta passa a gravar
  no funil) e `isKidsComunidadeSubscription` o exclui (a principal Kids cobra como "Comunidade dos
  Criadores"). Teste em `tests/subscription-comeback.test.ts`.
- **`checkCommunityContinuityAccessReadonly()`** no cliente do members: uma ida a
  `/members/access` com `NCI_ACCESS_REF` (`no-comando-da-ia`) e o Clube da audiência. Aditivo; o
  Kids não chama. Quem lê é o cartão de Cursos do community (ver o CLAUDE.md de lá).

## Peças com a pele da comunidade adulta (19/10/2026)

Pedidos da direção de arte adulta (o CLAUDE.md do community, §"Entrada, páginas públicas…"). O
padrão de tudo abaixo continua sendo o Kids, byte por byte.

- **`createMemberProxy({ publicPaths })`**: caminhos públicos DENTRO de um prefixo protegido (o
  caminho exato e as subrotas). O adulto usa `['/ajuda/entrar']`. Teste em
  `tests/proxy-palette.test.ts`.
- **`PublicPlayer({ skin: 'adult' })`** e `PublicStage({ frameClassName })`: cabeçalho marinho com a
  logo, o nome do jogo e o crédito escritos, botões com texto, a linha de como jogar e os estados
  sem mascote. ⚠️ Lê tokens do adulto (`--topo`, `--topo-borda`, `--topo-texto`).
- **O bloco E-book (livro 3D) é só para ler** (decisão dela, 19/10/2026): o "Baixar PDF" saiu
  do `EbookBlockView` nos DOIS apps; o arquivo se baixa pelo bloco de materiais. O acesso conta
  ao abrir o livro (`onMaterialAccess('opened')`); o `downloaded` antigo segue valendo no core.
- **`lib/help-return.ts`** (`resolveHelpReturn(valor, rótulo)`): a allowlist do `?voltar=` do Como
  fazer saiu do Kids para cá (os dois apps usam "Voltar para a aula" desde 21/10/2026) e devolve também `courseSlug`/`lessonId`.
- **Meu avatar 3D e Meu espaço 3D na pele adulta** (`skin="adult"`, `components/cosmetics`): a
  MESMA lógica (`configurator.tsx`, `room-builder.tsx`) com outra tela (`configurator-adult.tsx`,
  `room-builder-view-adult.tsx`) e as frases de `skin.ts`. ⚠️⚠️ A tela adulta só entra por uma
  ENTRADA própria (`configurator-adult-entry` e `room-builder-adult`, exportadas no
  `package.json`): o `configurator.tsx` recebe `adultView` e o `room-builder.tsx` recebe `view`,
  então quem importa só o Kids nunca baixa a tela adulta (o review de 19/10/2026 achou o pacote do
  Kids carregando os dois). O `AvatarConfiguratorClient` escolhe o `dynamic` pela pele; o
  `RoomBuilderView` virou só do Kids (sem `skin`). As dicas dos troféus adultos chegam do app por
  `trophyHints` (nunca a dica do Kids), e o desenho mora no `cosmetics-adult.css` do community,
  que lê tokens do `globals.css` de lá (`community/tests/adult-cosmetics.test.ts` trava as classes
  e os tokens). Sem o avatar carregado, o painel adulto diz "Carregando" em vez das peças.

## A etapa da jornada adulta nas listas (19/10/2026; removida no lote FA, 07/12/2026)

- O `AdultJourneyBadgeView` saiu (lote FA): o adulto é da faixa Realizador e não tem etapa.
  `RankingEntryView`/`LeagueEntryView` não têm mais `journey`, os tópicos/comentários do hub não têm
  `authorJourney` e o `GamificationMeView`/`PublicProfileGameView`/time do Pensa não têm `journey`.
- **Hub adulto:** `attachAdultPublicIdentities` recebe `{nickname, photoUrl?}` por autor e grava
  `authorDisplayName` e `authorAvatarUrl` SÓ de quem mostra o perfil; quem não mostra sai com
  `authorAvatarUrl` `null`, mesmo que um registro antigo do Hub trouxesse a foto.
- `courseId` obrigatório em `CatalogCourseView`/`MyCourseView`: identidade canônica usada pelas jornadas Kids e adulta.

## Estúdio JS/Python e audiência do host (18/10/2026)

Os dois hosts usam os mesmos editores e rotas; a audiência estática de `createShell` acompanha descoberta, autorização e owners dos hooks. A identidade real do adulto segue para Members/Pensa; o namespace local `adult:<id>` serve apenas ao armazenamento. O BFF recusa contexto de audiência incompatível e o servidor reaplica política e posse na operação.

JavaScript continua padrão para documentos antigos. A página pública usa o player que despacha por linguagem e revisão publicada. Aula Pro JavaScript só compila após vínculo durável editável; Python usa seu ambiente autorizado. Mudança de fonte/autosave não recria o interpretador; perda de acesso, troca de contexto ou revisão de autoria retira sua autorização.

Testes HTTP/Next precisam dos construtores nativos de Request/Response/Headers. Hooks que registram HappyDOM rodam em fixtures de `qa/` chamadas por wrappers descobertos pelo `bun test`; não instalar DOM global no runner BFF. O cache de sessão pertence à vida da página, por isso restaurar apenas `document` depois de um teste não isola o módulo. Preservar asserções e prazos dos casos ao separar processos.

## Objetivos da parte no cartão da criança (18/10/2026)

[`docs/plans/2026-10-18-objetivos-do-estudio.md`](../../docs/plans/2026-10-18-objetivos-do-estudio.md). `components/studio/section-project-check.tsx` (`SectionProjectCheck` → `ObjectivesCard`):
UM botão ("Verificar projeto"), a lista dos obrigatórios e, separada, a dos **Desafios extras**
(5 XP uma vez). Desde 23/10/2026, a faixa mantém progresso e verificação visíveis; o título
abre os detalhes, recolhidos no início e abertos quando há pendência na resposta. A dica só
aparece num objetivo que FALTOU depois de verificar (antes tiraria a
descoberta). O resultado guardado (`savedResults`) volta ao reabrir; o desta tela vence. Mexer no
projeto depois de verificar marca o resultado como "de antes da mudança": o bloco passa
`subscribeProjectChanges` (o `onChange` do Estúdio com `updatedAt`) e só uma edição POSTERIOR à
verificação conta (o autosave do mesmo projeto não). As frases moram em `copy.verificacao` do
`LessonCopy` (o contrato comum desde 21/10/2026). Ganchos `sz-lesson-objectives*`/`sz-lesson-objective*` com
`data-state`/`data-extra`/`data-stale` (invariante 8). O antigo `StudioActivityPanel`, o
`getActivityResult` do envio e o `STUDIO_GATE_NOT_PASSED` saíram. `LessonDetailView.sections[]
.completion` aceita a vista (aluno) OU a `SectionCompletion` inteira (prévia do admin);
`LessonSections` converte com `projectObjectiveView`. O "Verificar" espera a Ponte terminar de ler o
código (`bridgeCodeAhead`, até 3 s) antes de mandar o projeto; o members responde 409
`STUDIO_PROJECT_SYNCING` se ainda chegar lendo.
Com objetivos que RODAM o jogo (`kind` `game`/`function`/`script`), o botão ocupado diz
`verificacao.testando` e o BFF chama o gateway com `timeoutMs: 165_000` (`CallOpts.timeoutMs`,
novo; o padrão segue 60 s). O members responde 424 `PROJECT_CHECK_UNAVAILABLE` ("Não consegui
testar o seu jogo agora. Tente de novo."; 424 e não 503 para o disjuntor do gateway não contar a
queda do executor contra o members) e 429 `PROJECT_CHECK_BUSY`; nada é guardado nesses casos. Se o
executor RECUSA o projeto, a criança lê "Não consegui testar este projeto. Peça ajuda à equipe."
(o motivo só vai ao "Testar agora" da autoria). Parte só com desafios extras: o servidor responde
`passed: false` (não há obrigatório), mas o cartão diz `verificacao.soExtras` ou
`verificacao.cumprido`, nunca "ainda falta".

> **Oficinas ao vivo (14/10/2026):** `createLiveRouteHandler` recebe `support` da sessão
> (`isSupportSession`, qualquer `act`) e recusa toda chamada não-GET com `SUPPORT_SESSION`; a
> prévia do Kids usa a mesma regra. O Members repete a recusa por `x-auth-impersonator-id`.
> `live-recording-status.tsx` ganhou os rótulos de `empty` e `unavailable`.

## Desenho sobre a tela e quadro branco (14/10/2026)

Na sala ao vivo, a PROFESSORA desenha sobre a demonstração que transmite (ou num quadro branco),
como no modo de desenho dos programas de gravação de tela. O desenho entra na PRÓPRIA imagem
publicada: a turma vê e ele fica na gravação (feita das trilhas publicadas). A criança não tem
ferramentas de desenho.

- **Compositor** (`lib/live/screen-annotation.ts`): um `<canvas>` que pinta a cada quadro a aba
  capturada (ou o fundo do quadro, branco ou escuro) e por cima o desenho; `canvas.captureStream(15)`
  é a trilha publicada como `demo` DESDE O COMEÇO do compartilhamento (sem desenho ele só repassa a
  tela). O transporte não troca trilha no meio e não foi mexido: trocar entre tela e quadro, e
  ligar a aba depois de começar pelo quadro, só muda a imagem do compositor. Tamanho = o da aba
  (teto 1920x1080, par), 1600x900 para quem começa pelo quadro.
- ⚠️⚠️ **O relógio do compositor mora num Worker** (`lib/live/background-clock.ts` +
  `background-clock.worker.ts`, `startBackgroundClock`). A
  professora opera a aba de demonstração e a da sala fica em segundo plano, onde o Chrome segura o
  `setInterval` da página em 1 por segundo e para o `requestAnimationFrame`. Medido no Chrome do
  sistema com a aba escondida: relógio na página = 1 quadro por segundo para a turma; Worker = 15
  (o compositor de verdade, 25 s escondido). Sem Worker, cai no `setInterval`.
  ⚠️ O FUNDO DA CÂMERA (`media-camera-effects.ts`) usa o MESMO relógio desde 14/10/2026: com o
  `setInterval` da página, a câmera da professora com efeito caía para 1 quadro por segundo na aba
  escondida e, minutos depois (o Chrome segura em 1 por minuto), o vigia de 4 s a desligava.
  Regra: imagem que vai para a turma nunca anda no relógio da página.
- **15 quadros por segundo na tela e na demonstração** (`liveVideoEncodings` no
  `media-transport.ts`, teto 1,5 Mbps; câmera 20 a 600 kbps): eram 10, e a seta e a caneta
  chegavam aos saltos na tela da criança. O teste amarra ao `ANNOTATION_FPS`. ⚠️ A CAPTURA da aba
  (`captureLiveTab`, `media-devices.ts`) também pede 15: até 14/10/2026 ela pedia `max: 10`, e a
  fonte a 10 deixava a codificação a 15 sem efeito (o Estúdio da professora seguia aos saltos). O
  teste confere o pedido feito ao navegador. Medido com captura de aba REAL no Chrome
  (`admin/tmp/desenho-real/`, descartável): com a fonte a 10 a turma recebia 14,4 quadros por
  segundo, mas só 9,6 imagens NOVAS; com 15, 13,3.
- ⚠️⚠️ **A demonstração é OUTRA aba** (`captureLiveTab({ currentTab: false })`): `preferCurrentTab`
  falso e `selfBrowserSurface: 'exclude'`, então a sala SAI da lista do Chrome. Com o padrão
  (`currentTab` verdadeiro, que é o certo para compartilhar a própria sala) o Chrome punha a SALA
  em destaque, justamente a aba que a validação recusa ("Escolha esta aba…"). ⚠️ A validação pelo
  identificador da aba (`getCaptureHandle`) não se prova no Chrome automatizado: com
  `--auto-select-tab-capture-source-by-title` ele chega `null` sempre, inclusive em HTTPS. Confira
  "Transmitir aba de demonstração" à mão em staging.
- **Modelo puro** (`lib/live/annotation.ts`): formas VETORIAIS (caneta, marca-texto, seta,
  retângulo, círculo, texto), uma camada por superfície (tela e quadro guardam desenhos
  separados), desfazer por versões (forma nova, uma passada inteira de borracha e "limpar tudo"
  desfazem do mesmo jeito, teto de 100 passos), borracha que apaga a forma tocada (e interpola o
  arrasto rápido), conversão da prévia para o quadro com as faixas do `object-fit: contain`, a luz
  mágica que some em 1 s (efêmera, nunca vira forma) e os atalhos.
- **Interface**: `components/live/live-annotation-toolbar.tsx` (barra, `LiveAnnotationSurfaceSwitch`
  e `LiveAnnotationControls`, que fica no painel da professora) e `live-annotation-stage.tsx`, o
  modo desenho: o próprio canvas do compositor numa camada de tela cheia (`useModalA11y`), com a
  barra em cima. Atalhos: P caneta, M marca-texto, A seta, R retângulo, C círculo, T texto,
  E borracha, L luz mágica, Q tela ⇄ quadro, Ctrl+Z desfazer, Esc sai (o desenho fica na
  transmissão até ela limpar). Letras dentro do campo de texto não viram ferramenta, e o Esc do
  campo desiste do texto sem fechar o modo desenho. Alvos de 44px.
- **No hook** (`useLiveMedia`): `capture('demo')` embrulha a aba no compositor; `startBoard`
  publica o quadro sem aba; `shareDemoScreen` põe a aba no compositor que já está no ar. Os dois
  processadores (fundo da câmera e compositor) moram em `processors` e saem pelo `release`, em
  toda saída (parar, recusa da sala, queda da conexão, desmontar). O "Parar de compartilhar" do
  navegador (`track` `ended`) e a troca de aba (`capturehandlechange`) encerram a demonstração
  inteira, quadro incluído. Sem canvas capturável, a aba vai crua como antes, sem as ferramentas.
- Testes: `tests/live-annotation.test.ts` (modelo) e `tests/live-screen-annotation.test.ts`
  (compositor com contexto 2D, vídeo, trilhas e relógio falsos, e o Worker de verdade); no admin,
  `live-annotation-stage.test.tsx` (barra, atalhos, ponteiro, texto, luz) e
  `live-annotation-media.test.tsx` (o hook publica a trilha composta e solta tudo). Provados por
  mutação em cópia (42 mutantes; sobra um equivalente: o `release` do `publish` é coberto também
  pelo `toggle`). Ensaio visual fora do git em `packages/admin/tmp/desenho-visual/`.

## Oficinas ao vivo: a jornada do encontro (23/10/2026)

Proposta aprovada no Canvas "Oficinas ao vivo · proposta" (propostas A a J). Só as peças das
oficinas mudaram: menu, blocos de aula e rodapé da aula seguem como estavam.

- **Quem conduz pode ser professora ou professor.** A tela usa o nome (`teacherNameOf`, os
  `teacherNames` da turma) e, sem nome, uma frase sem gênero ("A sala abriu", "Seu microfone foi
  fechado por enquanto", "A próxima parte abre já já"). Nunca "a professora" fixo em texto de tela.
- **Réguas puras** em `lib/live/journey.ts`: `liveTimeline` (Marcado, sala abre 15 min antes, ao vivo,
  gravação, rever até), `reviewDeadlineLabel` (só na última semana), `isRescheduled` (selo "Data
  nova"), `pickLiveToday` e o evento `followLiveSection`. Testes: `tests/live-journey.test.ts`.
- **`lib/live/device-check.ts`**: o teste do computador lembrado NESTE aparelho (`localStorage`, 30
  dias, toda leitura em try/catch). O `LivePreflight` grava a câmera quando a imagem abre e o
  microfone só quando ouve som. `useDeviceCheck` (`components/live/live-journey.tsx`) devolve `null`
  até montar, para o texto não trocar na hidratação.
- **`lib/live/calendar.ts`**: "Adicionar à minha agenda" monta o .ics no navegador (UTC, lembrete de
  15 min). Aparece para o adulto e na área dos pais, nunca para a criança.
- **"Ir junto"**: o `LessonSections` ouve `LIVE_FOLLOW_SECTION_EVENT` e abre a parte pedida SÓ se ela
  estiver em `openedIds` (o mesmo `levarParaParte` da troca feita por quem conduz, sem o aviso).
  Evento de janela de propósito: uma propriedade nova re-renderizaria a aula memorizada.
- **Sala** (`live-learner-room.tsx`): marcador "A turma está na parte N de M" no cabeçalho, selo de
  prazo, "Quem vai estar lá" e a lista de preparo com o que já está pronto, "Seu computador já passou
  no teste" e "N colegas já chegaram" na porta (`room.presentCount`, só o número), retorno do pedido
  de ajuda na barra, e o fim do encontro em três blocos (gravação, projeto, próximo encontro).
  ⚠️ O próximo encontro vem da agenda (`/api/live/catalog`): a sala do Members carrega só o próprio
  encontro, de propósito. "Este foi o último" só com a agenda inteira (sem `nextCursor`).
- **Barra no celular**: no Kids uma linha só (`auto-fit`); no adulto 3 colunas com palavra legível
  (`mid`), porque a comunidade adulta não usa letra abaixo de 17 px. No computador adulto os rótulos
  dizem a ação ("Ligar microfone").
- **Agenda** (`live-catalog.tsx`): linha do tempo no destaque, "Seu computador já passou no teste",
  selos de prazo e de data nova, a agenda (adulto e pais) e os três passos da vaga na área dos pais
  (`ParentSteps`). Teste de tela: `community-kids/tests/live-catalog-journey.test.tsx`.
- **`server/live-today.ts`** (`loadLiveTodayReadonly`): o encontro de hoje para a Início do Kids, só
  leitura e melhor esforço.

## Cursos ao vivo: a sala é o layout da aula (14/10/2026)

Decisão dela (`docs/plans/2026-10-14-cursos-ao-vivo-design.md`, §§1, 5, 8 e 10): a oficina virou
um CURSO de modalidade ao vivo e a sala é a AULA gravada com a transmissão. Esquerda: a transmissão
FIXA no alto e a orientação curta da parte embaixo; direita: a atividade da parte. A divisória
arrasta; ampliada a atividade, a transmissão vira o flutuante; no celular empilha.

- **`LessonSections` ganhou `stage?: ReactNode` e `sectionControl?: LiveSectionControl | null`.**
  Sem as duas, NADA muda: a árvore, as classes e a navegação são as de sempre (travado em
  `community-kids/tests/live-lesson-room.test.tsx`, primeiro caso).
  - `stage` mora no alto da coluna da esquerda (`sz-lesson-stage`, gancho novo) e é o MESMO nó
    entre as partes (o painel da esquerda nunca desmonta). Com ele, a orientação vai num invólucro
    (`sz-lesson-stage-content`) que continua visível quando a bancada fica abaixo dela.
  - ⚠️⚠️ **Fixa (`sticky`) só ao lado da atividade e no estreito** (`arrastavel || largura < 768`).
    Lado a lado o painel ganha `self-stretch` para a transmissão grudar enquanto a criança rola a
    atividade; empilhado o painel vira `display: contents` e ela gruda no alto da PARTE inteira
    (o bloco de conteúdo do sticky passa a ser o `PanelGroup`). Numa parte só de leitura no
    computador ela fica no fluxo, com a altura contida pela janela (fixa, cobriria o texto). O topo
    do sticky é `--sz-lesson-stage-top` (cada app o põe abaixo da barra fixa dele).
  - ⚠️⚠️ **Nunca `sticky` enquanto flutua**: o `z-20` faria do invólucro um contexto de
    empilhamento e o flutuante (`fixed`, z-85) ficaria preso embaixo da atividade ampliada.
  - **O flutuante é o do vídeo da aula** (`LessonVideoFrame` + `LessonVideoFloatContext`): com
    qualquer atividade ampliada a transmissão flutua sempre (é ao vivo, não há "parada"); o
    interruptor da barra da atividade e o Minimizar a escondem. Com `stage`, o vídeo de seção não
    flutua (um flutuante só). `VideoFloatSlot.label` e `VideoToggle.label` (opcionais) nomeiam o
    que flutua: "Ao vivo" com as partes conduzidas e "Gravação" sem elas (o título cabe no degrau
    pequeno de 300px; "Transmissão" truncava), e o interruptor diz "Transmissão".
  - **`sectionControl`**: a trava passa a ser SÓ "a professora ainda não abriu" (a progressão por
    conclusão não vale no encontro); voltar pode, pular não, e o "Próxima parte" travado diz
    "A professora abre já já" (`aria-describedby`). A MUDANÇA de `currentId` leva a tela junto, na
    hora e localmente (a navegação registrada no servidor vai em tentativa, em silêncio), com o
    aviso `role="status"` "A turma está na parte N" por 6 s. Quem voltou para rever fica lá até a
    professora abrir OUTRA parte. Com o controle, o "Preciso de ajuda" do rodapé some (o pedido de
    ajuda é o da barra da chamada) e a faixa "Pode seguir!" não aparece enquanto ela espera a
    professora. As frases moram em `components/live/live-section-copy.tsx` (a única pasta em que a
    criança lê "professora"; `.tsx` porque o mapa de exports do pacote só abre `components/live/*.tsx`).
  - `onSectionChange` passou a mandar também o `sectionId` (a sala relata a parte à professora).
- **O Estúdio da sala é o bloco Estúdio da aula** ("um projeto só"):
  `LessonPlayerContextValue.liveWorkspace` (`LiveLessonWorkspace`, `lib/live/lesson-slot.ts`)
  faz o `StudioBlockView` virar o `LiveBlockWorkspace` (`live-workspace.tsx`, por `next/dynamic`,
  para as aulas gravadas não pagarem por ele): o projeto ao vivo da criança
  (`GET /api/live/workspaces?sessionId=&blockId=`; a professora acompanha com `&learnerId=`), lease,
  revisões, ajuda da professora e a curadoria DO BLOCO. Sem "Enviar para a equipe"; o Compartilhar
  no Mural continua (`publishToMural`, só o Kids liga). Amplia como os editores (`fixed`, saída
  marcada `editor`, `useReportActivityExpanded`) e ⚠️ reduz sozinho quando a aula o esconde (a
  professora abriu uma parte sem ele): ampliado e escondido, seguiria dizendo "atividade ampliada".
- **`LiveClassroom` recebe a aula pelo slot** `renderLesson(props: LiveLessonSlotProps)`. Contrato
  combinado: `lesson`, `stage`, `sectionControl`, `teacher`, `teacherNotes?`,
  `onSectionReport({sectionId, completedSectionIds})`; acréscimos da sala: `liveWorkspace`,
  `onOutline({sections, attachments})` (as partes para os controles da professora e os anexos para
  os Materiais da barra) e `audience`. Kids e adulto montam o player de verdade com
  `components/live/use-live-lesson.tsx` (`useLiveLesson`): a aula vem pela rota de aula de SEMPRE
  (`/api/live/courses/:slug/lessons/:id` → `/members/courses/:slug/lessons/:id`) e ⚠️⚠️ atualizar é
  RELER o JSON, nunca `router.refresh()` (num build novo ele vira recarregamento e derrubaria a
  chamada). O Admin monta a prévia do documento publicado e busca as anotações da professora por
  `/api/admin/live/lessons/:id/teacher-notes` (o `LiveClassroom` as passa no slot).
- **Réguas puras** em `lib/live/sections.ts`: `learnerSectionControl` (encontro `live` = as
  abertas; recepção = nenhuma aberta, a tela mostra a primeira; fora disso `null`, tudo livre;
  servidor sem a lista = livre, nunca preso), `teacherSectionControl` (todas abertas, acompanhando
  a atual), `nextSectionId`, `chapterSeconds`, `sectionLabel`.
- **Professora**: `LiveTeacherControls` ganhou `sections` ("Partes do encontro": a atual,
  "Próxima parte (N)" e a lista para abrir qualquer uma, comando `open-section`, só com o encontro
  ao vivo). Os cartões (`LiveParticipants` + `participantStatus`) dizem "Parte N · título" pelo
  `activity.sectionId` e o selo "Concluiu a parte da turma" pelo `completedSectionIds` (a conclusão
  é durável; vale com o relato velho). O relato da criança no batimento leva `stepId: null`,
  `sectionId` e `completedSectionIds` (até 60).
- **A criança** (`live-learner-room.tsx`): o palco (`LiveStage`) com "Ampliar a transmissão"
  (tela cheia do navegador; sem ela, cobre a página), a barra da chamada ACIMA do rodapé da aula
  (`sz-live-controls`, publica `--sz-live-bar-height` para a página reservar) e, fora do encontro,
  a gravação no lugar da transmissão (`live-recording-stage.tsx`): Vimeo pronto toca no player das
  aulas com a marca d'água; antes disso, o MP4 (`LiveReplay bare`). Capítulos: trocar de parte leva
  o vídeo ao trecho dela (só na troca, nunca na abertura) e "Ver este trecho" leva quando a criança
  pedir (`LessonVideoControls.seek`, opcional, no `VimeoPlayer` e no `LiveReplay`). Os cartões
  trocam a pele pela plataforma do curso (a carta do Kids ou o cartão sóbrio do adulto).
- **Saiu da sala o roteiro antigo**: instruções, etapas e materiais do `plan`, o
  `LiveLearningActivities` (arquivo e teste apagados), o "suggest-step" e as rotas
  `sessions/:id/learning-*` da lista do BFF. Turma sem `room.lesson` cai no recado "Esta turma é de
  um formato antigo" (`live-legacy-notice.tsx`).
- **BFF** (`lib/live-route-policy.ts`): `GET courses/:slug/lessons/:id` (só a sala da criança),
  `GET lessons/:id/teacher-notes` (só o escopo admin) e o encaminhamento de `blockId`/`learnerId`
  (uuid) na consulta (`routes/live.ts`).
- **Oficinas**: `LiveCatalog` agrupa as turmas por CURSO ("Suas oficinas": encontros, o próximo, as
  gravações para rever); "Conheça as oficinas" ficou só para o roteiro antigo (nada de divulgação).
  `skin="adult"` para a comunidade adulta (⚠️ desde 18/10/2026 a pele adulta usa a classe
  `sz-card-sm` e o token `--topo`, que moram no `globals.css` da comunidade adulta).
- ⭐⭐ **Desempenho** (pedido dela: "criança não tem paciência de esperar e repara tudo"). A sala é
  consultada a cada 3 s e chega como objeto NOVO (o relógio do servidor, o "visto há pouco" de
  cada um); nada disso pode re-renderizar a aula:
  - O `LessonRoom` (`live-learner-room.tsx`) MEMORIZA o elemento da aula (`renderLesson`) com as
    propriedades comparadas pelo conteúdo (a aula, as partes abertas como texto, o projeto ao
    vivo, os relatos), e o palco é UM elemento só (`StageSlot`) que lê o que desenhar do
    `StageContext`, um modelo memorizado com valores estáveis (o modo, quem está na tela, os
    fluxos de mídia, que são ESTADO no `useLiveMedia`). Na chamada o palco nem sabe a parte (só a
    gravação a usa). A professora: o mesmo, com o `TeacherStageSlot`.
  - O `LiveClassroom` compara a turma recebida pelo conteúdo (`admittedKey`) antes de montar o
    `liveWorkspace`; o `renderLesson` dos apps é estável (`useCallback` com os campos do leitor).
  - O `LiveBlockWorkspace` é `memo`, o `StudioBlockView` memoriza a curadoria, e o editor dentro
    do `WorkspaceEditor` é um ELEMENTO memorizado (handlers estáveis, constantes de modo e
    recursos): a barra de status, a ajuda e a consulta do projeto (1 s) não o re-renderizam. A
    consulta do projeto só vira estado quando muda o que a tela usa (`remember`).
  - Nada pula: a porta da sala ("Entrar na sala", "Testar meu computador" num diálogo) mora
    DENTRO do palco em 16:9 (`DoorStage`), então entrar só troca o que está no palco; o palco,
    o placeholder, a gravação (MP4 e Vimeo, carregada por `next/dynamic`) e o esqueleto da aula
    (`LiveLessonSkeleton`) reservam 16:9 desde o primeiro quadro; as câmeras da turma passam POR
    CIMA do vídeo; a linha do "Ver este trecho" fica reservada; o editor reserva a altura dele
    antes de chegar. ⭐ Com a transmissão, a coluna da esquerda é dela em TODAS as partes: uma
    parte sem atividade leva o conteúdo para a direita (`semFerramenta` no `LessonSections`), e a
    transmissão não muda de lugar nem de tamanho quando a professora abre a parte seguinte.
  - Primeiro quadro: a página lê a sala e a aula no servidor (`server/live-room-initial.ts`,
    `loadLiveRoomInitial`, só leitura e melhor esforço) e passa `initialRoom`/`initialLesson`;
    sem isso eram três quadros ("Abrindo…", esqueleto, aula).
  - O código do Estúdio (o `LiveBlockWorkspace` e o editor) é baixado no tempo OCIOSO depois que
    a aula chega, quando ela tem um bloco Estúdio (`useLiveLesson`): sob demanda, sem atrasar a
    transmissão e sem a criança esperar ao chegar à parte dele.
  - Números do ensaio (`community-kids/tmp/sala-visual`, `perf.spec.ts`, 1366×768, Chromium com a
    câmera falsa): 2 minutos de sala parada = **0** renders do Estúdio, do `LessonSections` e do
    palco; troca de parte pela professora = 1,9 s (dentro de 1 consulta), **0** render do Estúdio
    e do palco, 1 do `LessonSections`; deslocamento de layout (CLS) ao entrar e ao conectar = 0, na
    troca de parte = 0,0004; palco à vista em 1,4 s desde a navegação (ensaio sem servidor) e a
    transmissão tocando 155 ms depois do "Entrar na sala".
- **Aula ainda fechada para a vaga** (`403 LIVE_LESSON_CLOSED`, frente curso: a matrícula e a
  chave-mestra não abrem curso ao vivo, a vaga da sessão abre no dia marcado): o `useLiveLesson`
  devolve `closed` e tenta de novo a cada 15 s; os apps mostram `LiveLessonClosed` (a transmissão
  no lugar e "O encontro ainda vai abrir"), nunca um erro cru.
- ⚠️ **Pendente do servidor** (frentes curso e oficina): `occurrence.sections`/`marks`, o comando
  `open-section`, o relato `sectionId`/`completedSectionIds`, `GET /members/live/workspaces?
  sessionId=&blockId=` (e a variante da professora com `learnerId`), a rota das anotações, o acesso
  da aula ao vivo pelo grant (inclusive as partes abertas pela professora: a progressão por
  conclusão do members recusaria `navigation` e atividades de uma parte "trancada") e a gravação
  com `vimeo`/`chapters`. Sem a lista de partes, a sala roda livre e a gravação em MP4.
- Testes: `tests/live-sections.test.ts`, `tests/live-participants.test.ts` (parte e conclusão),
  `tests/live-route-policy.test.ts`; no Kids, `live-lesson-room.test.tsx` (a aula com as props
  novas, de verdade) e `live-classroom-slot.test.ts` (o slot em processo próprio); no Admin,
  `teacher-live-room.test.ts`; no adulto, `live-room.test.ts`. Ensaio visual (fora do git):
  `community-kids/tmp/sala-visual/`.

## Falar em vez de escrever: a voz vira texto para a equipe (14/10/2026)

Decisão dela: a criança FALA a mensagem para a equipe, o servidor transcreve na hora, ela CONFERE
e envia TEXTO. **Nenhum áudio é guardado** (nem disco, nem R2, nem log, nem Sentry); por dentro
tudo continua sendo texto, com uma marca de que veio da fala (o chip "falado" do Admin).

- **`lib/voice/transcription.ts`** (puro): o formato pelos BYTES (`audioFormatFromBytes`: WebM,
  MP4 como `m4a` do Safari, OGG, WAV), as palavras-chave da plataforma (`TRANSCRIBE_KEYWORDS`), o
  prompt (`transcribePrompt`, que DESCREVE a situação: os modelos o leem como o texto antes da
  fala), o filtro de alucinação (`isHallucinatedTranscript`: o texto INTEIRO igual a "Obrigado por
  assistir", "Legendas pela comunidade Amara.org" e afins, nunca remove pedaço; a assinatura
  "amara org" só conta como PALAVRAS inteiras, senão "a Samara organizou" caía) e os tetos (2 MB,
  1 KB, contexto de 200 e o TEXTO: 1000 caracteres por padrão, `PENSA_SPOKEN_TEXT_MAX_CHARS` = 4000
  só quando o formulário pede pelo cabeçalho `x-sz-voice-max-chars`, régua `spokenTextMaxChars`:
  qualquer outro valor vira 1000). ⚠️ Em 14/10/2026 o servidor tinha tirado o teto de TODOS os
  formulários para servir o Pensa; o full review devolveu o padrão.
- **`server/openrouter-transcribe.ts`**: `openai/gpt-transcribe` pelo OpenRouter (a MESMA
  `OPENROUTER_API_KEY`), reserva `openai/gpt-4o-mini-transcribe` (vocabulário no TEXTO do prompt,
  ela não tem `keywords`). Corpo JSON com o áudio em base64, `language: 'pt'`, `temperature: 0` e
  `provider: { data_collection: 'deny', options: { openai: { prompt, keywords } } }`.
  ⚠️⚠️ **Sem `zdr`**: com ele o OpenRouter responde 404 "No endpoints found matching your data
  policy" para TODO modelo da OpenAI (sondagem de 14/10/2026); ela escolheu o gpt-transcribe sem
  a trava, porque ele acertou o vocabulário. Prazo único de 30 s (20 s por chamada), uma nova
  tentativa em 429/5xx/rede, depois a reserva; 401/402/403 param na hora. ⚠️ Nenhum erro, log ou
  Sentry leva o áudio, o texto ou o corpo do provedor (`TranscribeError(reason)` fixo; o corpo de
  erro é descartado sem ler). Não copie o padrão do `pensa-llm.ts`.
- **`routes/voice.ts`** (`POST /api/voice/transcribe`, dentro do matcher do proxy): sessão de
  CRIANÇA (`kids.kind === 'student'`), nenhuma sessão de suporte (nem em modo de escrita),
  `x-sz-viewer` estrito, interruptor, `Content-Type: audio/*`, a escolha dos pais RELIDA a cada
  pedido (`auth.getMyProfile()`). Para ajuda e recados à equipe, `teamMessage` envia
  `x-sz-voice-team-message: 1` e exige `voiceMessagesEnabled` do perfil, com teto de 1000 caracteres.
  Só na ausência do campo vale a resposta antiga `voiceInputEnabled`. Os demais usos continuam
  separados. Desligar vale no pedido seguinte. Leitura em fluxo com teto de 2 MB, bytes mágicos e, POR ÚLTIMO, os limites: UMA
  transcrição por vez por perfil (`inflight`), depois minuto (6) → hora (40) → global (600/h), em
  `globalThis`. ⚠️⚠️ A ordem é do mais estreito para o mais largo porque `check` CONSOME: com o
  global primeiro, as recusas do minuto de UMA criança insistindo gastavam a cota de todas e
  desligavam a fala da plataforma por uma hora (achado do full review, travado por teste com
  `setSystemTime`). Erro que não é `TranscribeError` vira 503 e registra só o NOME. Fora da cota
  de IA compartilhada: pedir ajuda nunca disputa com o Zappy. O contexto da fase vem em `x-sz-voice-context` com percent-encoding
  (emoji num título quebraria o cabeçalho). Resposta `{text}`; erros `VOICE_*` com frase.
- **O gravador** (`lib/voice/use-voice-recorder.ts`) e o **botão**
  (`components/voice-input/voice-input-button.tsx`, `VoiceInputButton`): captura mono com
  cancelamento de eco, supressão de ruído e ganho automático; "Pode falar" só no `start` do
  gravador e 300 ms de cauda no "Parar"; mínimo 0,8 s, máximo 60 s; o medidor (`AnalyserNode`)
  barra o silêncio ANTES de sair do aparelho (é onde os modelos inventam frases). ⚠️ No iOS o
  `AudioContext` nasce DENTRO do clique (nada de `await` antes) e é retomado de novo depois que o
  microfone abre. ⚠️ O filtro de silêncio só vale quando o medidor leu ALGUM som (`meterOk`):
  contexto suspenso lê zeros absolutos, e sem essa guarda toda fala virava "Não ouvi nada" (o
  servidor decide nesse caso). Outra mídia da fase e aba escondida param, DESCARTAM, soltam o
  microfone e DIZEM por quê (`interrupted`); `pagehide` e desmontagem descartam calados. O texto
  entra na caixa somado ao que havia, cortado no teto em unidades UTF-16 (como o `maxLength` e o
  `.max()` contam; `juntarFala` nunca parte emoji e não marca "falado" quando nada entrou), com o
  foco na caixa e o "Ouvir o que eu falei". O botão é UM só (vira "Parar") e fica `aria-disabled`
  quando ocupado, para não perder o foco; "Cancelar" aparece enquanto o microfone abre; o
  contexto é cortado por caractere DENTRO do `try` (o emoji partido travava o botão). Envia por
  `sessionFetch`. Some sem `getUserMedia`/`MediaRecorder`.
- **Onde aparece:** só com `LessonPlayerContextValue.voiceInput` (o Kids passa; o adulto e o Admin
  nunca) no pedido de ajuda (`lesson-sections.tsx`), no recado do Estúdio (`studio-block`), do
  Pinta (`pinta-block`) e da galeria (`lesson-gallery-delivery`); nos Recados o Kids passa
  `voiceEnabled`. O teto maior da transcrição é opt-in do `VoiceInputButton`
  (`transcriptMaxChars`, que o gravador manda no cabeçalho): só o Pensa passa 4000; recados, ajuda
  da fase e o tutor ficam nos 1000 (a ajuda da fase tem caixa de 8000, e mesmo assim não pede). Cada formulário guarda um `*Spoken` que liga com a fala e volta a falso quando a
  caixa é esvaziada ou enviada. ⚠️⚠️ O `useCallback` do envio PRECISA ter o `messageSpoken` nas
  dependências: sem ele o Estúdio e o Pinta mandavam a marca antiga (o lint pegou, 14/10/2026).
  ⚠️⚠️ Todo formulário passa `onBusyChange` e segura o "Enviar" enquanto a fala vira texto:
  enviando no meio, o diálogo do Estúdio, do Pinta e da galeria fechava e abortava a
  transcrição (o recado saía sem a fala), e na ajuda e nos Recados a limpeza do envio apagava o
  texto que chegasse depois. O recado da galeria tem teto de 1000 (o da coluna no banco).
- **Contrato:** `spoken` no `section-help` e no `TeacherReplyBody`, `messageSpoken` no envio do
  Estúdio, do Pinta e da galeria (7º/6º argumento posicional dos clients); `ProfileView` e
  `ProfileWriteInput.voiceInputEnabled?` (opcional: auth antigo = desligado) e
  `TeacherMessageView.spoken?`. `isVoiceInputConfigured()` = `VOICE_INPUT_ENABLED` + chave.
- **Env:** `VOICE_INPUT_ENABLED` (só `true`, sem diferença de maiúsculas, liga; QUALQUER outro
  valor desliga, de propósito: um `enum` estrito derrubava o app inteiro com um "TRUE" digitado no
  Railway), `OPENROUTER_TRANSCRIBE_MODEL` e `OPENROUTER_TRANSCRIBE_FALLBACK_MODEL` (opcionais).
- **Testes:** `tests/voice-transcribe.test.ts` (regras puras, provedor falso: parâmetros, nova
  tentativa, reserva, 401, alucinação, prazo, aborto no meio da chamada, nada do provedor nem do
  áudio nos erros; cada recusa da rota, a ordem dos limites com o relógio e uma por vez) e
  `tests/voice-spoken-forwarding.test.ts` (a marca atravessa o BFF e os clients).
  O botão, os pais e os Recados são testados no Kids (DOM de verdade). Sondagem com gravações de
  ADULTOS: `scripts/sondar-transcricao.ts` (mesma configuração do servidor).

## Pensa: planejamento funcional (16/10/2026)

Contrato vigente: [docs/pensa-planner.md](../../docs/pensa-planner.md) e
[especificação](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md).
A criança define todo o jogo escolhido. Missões descrevem resultado, regras e conferência;
não prescrevem cliques, blocos ou código. ZERO orienta a experiência e não é estado documental.

- server/pensa concentra catálogo, contexto, inspeção, planejamento, ajuda, privacidade,
  proteção e projeção das missões. server/pensa-client e routes/pensa usam /api/pensa
  e /members/pensa, sem seleção de versão nem leitores de payload anterior.
- O BFF deriva capacidades atuais de quem executa cada missão, consulta catálogos/manuais
  oficiais e explica adaptações que precisam de escolha explícita. Falha de leitura é
  recuperável; não equivale a recurso bloqueado. Nunca somar recursos de dois perfis.
- Todos os pedidos conferem sessão, x-sz-viewer, suporte somente leitura e os gates de
  acesso pertinentes. Actor, capacidades, leases e configuração verificada viajam só por
  /members/internal/pensa, com HMAC do consumer member-shell.
- Worker preserva ator/pagador originais persistidos. Definição, esqueleto integral,
  cartões por lote, revisão local/cruzada e auditoria têm manifesto e claims individuais.
  Contexto mede bytes e conserva decisões; reparos não passam por fora do orçamento.
- UUIDs de autoridade são resolvidos no servidor. Replanejamento inclui cartões e critérios
  anteriores, conserva identidades e publica somente candidato completo validado.
- ProjectView retorna disponibilidade e próxima ação. Mutações de projeto atualizam essa
  view; comandos de missão retornam MissionHandoff. Mensagens e revisões têm paginação.
- inspection lê o documento de bilhete autorizado, incluindo programa multipart sem
  baixar partes de assets. Verifica autoria/runtime/extensões e revisão salva. Isso
  comprova configuração, não afirma que o jogo funciona.
- Proteção e restore preservam prepare/copy/verify/commit. Aguardar todas as cópias em voo
  antes de abort/limpeza. Commit revalida recursos e tokens; depois, resolver view nova,
  sem reutilizar observação anterior ao restore.
- Na pausa da fonte das criações (503 `CREATION_SOURCE_MIGRATING`), o BFF repassa o
  `retry-after` e o cliente repete o mesmo pedido depois da espera. A pausa no meio da restauração
  cancela a operação: aí a repetição recebe 409 (lote V2, seção no topo).
- Narração usa referências tipadas de definição/draft/missão/mensagem, nunca texto livre
  do browser. Preservar voz opcional, autorização, cotas, cancelamento e privacidade.
- O cron de limpeza existente também retoma recompensas pendentes; falha de prêmio é
  independente da limpeza. Jobs Pensa nunca finalizam a conta.
- Testes usam respostas determinísticas nas fronteiras pagas. E2E nativo em packages/pensa
  combina app/sessão Kids/BFF/worker/API/PostgreSQL reais; não simular progresso do backend.

## A atualização da aula não derruba a atividade (11/10/2026)

Relato dela (staging, Cadê aula 2 parte 3): com o Estúdio AMPLIADO, "Verificar esta parte"
recarregou a página inteira e o editor voltou ao modo reduzido; numa segunda vez, "recarregou os
bloquinhos". Duas causas, quatro regras:

- **No Next 16 o `router.refresh()` vira `location.replace`** quando o build do servidor mudou
  desde que a aba abriu (todo deploy; o app não fixa `deploymentId`), quando a resposta não é
  Flight (401/403/5xx, redirect) ou quando a árvore diverge duas vezes. A página nova nasce sem
  nada ampliado.
- **O agendador `lib/use-lesson-refresh.ts` (`useLessonRefresh`)**: os dois players passam
  `refreshAfterLearning/Quiz/Studio` por ele. Ele JUNTA os pedidos do mesmo gesto (um refresh só)
  e ESPERA a atividade ampliada fechar (`anyActivityExpandedNow`/`subscribeActivityExpanded` do
  `lesson-activity-expansion`), quando dispara o pendente. Ampliada, a atividade cobre o rodapé
  com "Próxima parte", então nada se perde esperando. ⚠️ Nunca ligue `router.refresh()` cru no
  contexto do player (`community-kids/tests/lesson-refresh.test.tsx` lê as duas fontes).
- **A semente do Estúdio da fase roda uma vez por rascunho**: o efeito lê `content.initialProject`,
  `content.chain` e `studioState.submitted` por `sementeRef`. Nas dependências, o conteúdo chegava
  com identidade nova a cada refresh RSC, o efeito re-semeava e o `StudioCore` desmontava o Shell
  (blocos, código, prévia, desfazer). Conteúdo novo de verdade muda `blockRevision`, que remonta
  pela `key`. Pelo mesmo motivo o jogo pronto (`project-play-activity`) prende o projeto com
  `useState` (o `useMemo` remontava o iframe e reiniciava a partida). ⚠️ O refresh NÃO remonta o
  bloco: as keys do player são estáveis.
- **Só atualiza quando muda algo que a página precisa**: o "Verificar esta parte" só quando passou
  (como o "Verificar minha ação"); a tentativa da experiência e a do jogo pronto/pergunta só na
  PRIMEIRA vez que passam (o progresso já vem na resposta). No Kids, o refresh do "Concluir aula"
  espera a celebração fechar.

## Rascunho da fase guardado na conta (10/10/2026)

O Estúdio e o Pinta da FASE passam a guardar o rascunho na conta sozinhos (selo "Guardado na sua
conta"), e o envio fica só como a entrega à equipe. Decisões da dona: Estúdio e Pinta juntos; em
conflito entre dois aparelhos abre a versão MAIS NOVA e a outra fica guardada neste aparelho
("Outra versão"); o critério "envio em dia" só nas partes que a autora marcar. Tudo é OPCIONAL no
contexto: a comunidade adulta não liga nada disso.

- **Contrato** em `lib/lesson-draft-cloud.ts` (`LessonDraftChannel`: `supported`, `mark`/`setMark`,
  `peek` (o bilhete, sem baixar o blob), `enqueue(blockId, produce, onConflict?)`, `flush`,
  `confirm(blockId, timeoutMs?)`, `getState(blockId)`/`subscribe(listener)`). ⭐ Desde 11/10/2026 o
  estado é do BLOCO (`getState(blockId)`; `subscribe` só avisa que algo pode ter mudado e
  `useLessonDraftState(channel, blockId)` relê): antes a pílula mostrava a fila da ferramenta
  inteira, e o erro de um bloco pintava o selo do vizinho. `LessonDraftCloud` reúne os canais,
  `flushAll` e o coordenador `registerEditor`/`withSavedDrafts`/`isSaving`/`subscribeSaving`. O kids implementa; o
  player recebe por `LessonPlayerContextValue.lessonDrafts?`. Desligado por `LESSON_DRAFTS_ENABLED`
  (padrão ligado, `lib/env.ts`) e em sessão de suporte somente leitura.
- **`LessonPlayerContextValue.onStudioProjectChange?(blockId, project)`** (01/11/2026): o bloco
  Estúdio chama a cada mudança do projeto (o mesmo `onChange` do salvamento automático). Só o
  palco de gravação passa, para a parte gravada seguinte abrir com o que esta montou; sem ele,
  nada muda.
- **Qual versão abre** é `lib/lesson-draft-seed.ts` (`decideLessonDraftSeed`, pura, testada em
  `tests/lesson-draft-seed.test.ts`): local, conta, envio ou a ordem de sempre (`fallback`), com a
  "outra" guardada quando os dois lados mudaram com conteúdos diferentes. ⚠️ O relógio que compara
  é o do SERVIDOR (o local é corrigido pelo `serverNow` do `peek`), e um envio SEM impressão
  (anterior a 10/10/2026) nunca passa por cima de um rascunho local. ⚠️⚠️ Isto SUBSTITUI o "o
  rascunho local SEMPRE vence" da "Ordem de seed do editor" acima: a decisão roda ANTES de o editor
  montar e só depois a ordem de sempre abre o que ficou no disco.
- **Estúdio** (`components/studio/lesson-studio-draft.ts` + `studio-block.tsx`): a "outra" é o
  projeto `lessonStudioBackupProjectId` (`…-outra`), gravado por `validateCloudProjectSnapshot` +
  `replaceLocalProject(project, {namespace: ''})` (o `restoreProjectFromCloud` recusa projeto aberto). A persistência do
  editor é EMBRULHADA (salva e enfileira); o produtor relê o IndexedDB na hora
  (`loadProjectSnapshotForCloud`) com `id` = o do BLOCO (o BFF confere). Enviar = salvar →
  impressão do disco → enfileirar + `flush(4000)` em tentativa → POST com `fingerprint`. ⚠️ A
  ENTREGA À EQUIPE NUNCA DEPENDE DA NUVEM DO RASCUNHO: falha de salvar no disco manda o projeto da
  tela sem impressão (o critério deixa passar); o Pinta faz o mesmo com o desenho da tela. O editor
  fica inerte SÓ durante o avanço (`useLessonDraftEditor`), nunca no envio. Recomeçar grava o projeto
  inicial com `updatedAt` de agora e enfileira. A preparação (qual versão abre) roda uma vez por
  rascunho e quem chega depois ESPERA a mesma promessa (`preparing`): um `router.refresh()` no meio
  dela abriria o disco antigo.
- **Pinta** (`components/pinta/lesson-pinta-draft.ts` + `pinta-block.tsx`): o banco do bloco É o
  rascunho; a "outra" é um segundo banco, `aula-<bloco>-<perfil>-outra`. Trocar de versão remonta
  o `<PintaLesson>` por `key`.
- **"Outra versão"**: botão no cabeçalho do bloco, só quando existe uma guardada, com diálogo de
  confirmação; troca as duas de lugar. **Selo** `components/lesson-draft-status.tsx`. **Aviso**
  `rascunho.mudouProjeto`/`mudouDesenho` quando o projeto mudou depois do envio.
- **`lesson-sections.tsx`** e conclusão do Kids: `withSavedDrafts(lessonId, action, {confirm})`
  salva os editores montados e só então faz o POST. ⚠️ Só os blocos de `confirm` (as partes com
  "envio em dia" que a ação fecha: `upToDateWorkspaceIds(sections, atual, destino)`; voltar = nenhum)
  EXIGEM a confirmação da conta; os outros salvam e sobem em tentativa (4 s) e nunca seguram a
  criança (cota cheia, editor carregando, R2 fora). Falha num bloco exigido ainda passa se
  `matchesSubmission()` (nada enviado, envio sem impressão, ou disco/desenho igual ao envio): reenviar
  sempre destrava. `VIEWER_MISMATCH` vira `code: 'VIEWER_CHANGED'` sem nova tentativa. Salvar e
  confirmar têm prazo (15 s cada); duas ações na mesma fase entram em fila. Editor fora do ar
  (carregando, falhou) não salva nada. `flushAll` é só melhor esforço na saída. `SECTION_LOCKED` recarrega o progresso e mostra
  `copy.secoes.confiraAntes`. O Kids diz `submission-outdated` com "Você mudou o projeto depois de
  enviar. Clique em Enviar de novo" (`itemPendente`; ícone `RefreshCw` na faixa).
- **Preservar versões**: quando a versão local vence, baixar e gravar a outra ANTES de adotar
  a revisão remota. Falha mantém a marca anterior; a próxima subida precisará resolver o conflito.
- ⚠️⚠️ **Conflito na subida (`resolveStudioConflict`/`resolvePintaConflict`)**: conteúdo IGUAL só
  adota a revisão (não gasta a única "outra versão"); diferente guarda a da conta como a "outra" e a
  daqui sobe por cima; mas no **PRIMEIRO CONTATO** (`firstContact`: este aparelho nunca teve marca
  do bloco, ou seja abriu sem conseguir perguntar à conta) a da conta passa para CIMA, a daqui vira
  a "outra" e o editor reabre (`rascunho.trouxeDaConta`). Sem isso, num computador novo com a
  consulta falhando uma vez, o MODELO INICIAL subia por cima do trabalho guardado na conta, e o
  computador de origem passava a abrir o modelo. O bloco devolve `{adopted: {updatedAt}}` e a fila
  marca a revisão sem subir de novo. Durante essa troca o bloco fica `inert` e não enfileira nada
  (`trazendoRef`): um autosave no meio gravaria o trabalho antigo por cima da versão da conta e
  depois o subiria. Trocas de lugar desfazem a primeira escrita se a segunda falha; o Pinta grava
  antes de apagar.
- ⭐ **Versão da conta feita por um Estúdio mais novo (11/10/2026):** o servidor só promove uma
  revisão do Estúdio depois de conferi-la com o Estúdio do deploy de agora, então, se ESTA página
  recusa o documento no conflito (`ProjectDocumentError`: formato futuro, bloco que ela não
  conhece), é a página que está antiga. `keepRemoteAsOther` lança `LessonDraftOutdatedError`
  (`code` = `LESSON_DRAFT_OUTDATED` = `CREATION_CLIENT_OUTDATED`, o mesmo do servidor para cliente
  antigo); o Kids para de subir aquele bloco, o estado vem com `outdated: true` e a pílula troca o
  recado por `rascunho.paginaDesatualizada` com o botão `rascunho.atualizarPagina`
  (`LessonDraftStatus` com `onReload`: o bloco salva o que está na tela e recarrega). Na parte com
  "envio em dia" o `LessonDraftSaveError` sai com `code: 'PAGE_OUTDATED'`/`outdated` e sem o
  "Tentar de novo" (repetir dá o mesmo erro). Antes o selo dizia "vou tentar de novo" e cada
  salvamento baixava a versão da conta para falhar igual. Falha de disco segue sendo falha comum.
- Regressões: `lesson-draft-coordinator.test.ts`, `lesson-draft-persistence.test.ts`,
  `lesson-draft-status.test.tsx`; no Kids, `lesson-draft-cloud.test.ts` e `lesson-sections.test.tsx`.
- **BFF** (`routes/creations.ts`): tipos `lesson-studio`/`lesson-pinta` (`itemId` uuid), `fingerprint`
  na reserva, a validação de projeto do Estúdio também para `lesson-studio` e `serverNow` no
  download; `routes/index.ts` repassa a impressão do envio (`readFingerprint`). ⚠️ A `Tool` da rota
  e o `CreationToolView` seguem ESPELHOS do enum do members (`molda-conformance` do kids trava os 5).

## Acesso infantil — correções do review (10/10/2026)

- A conferência da sessão Kids (`validateKidsAccess`) vai ao Gateway ASSINADA como `member-shell`
  (sem o `x-forwarded-for` da criança); sem `MEMBER_SHELL_HMAC_SECRET` segue anônima.
- `gatewayFetch*` no Kids usa só `verifyAccessTokenLocally` (assinatura/exp + prova `x-sz-session`): o
  Gateway introspecta toda chamada. Mídia, upload, downloads e HMAC seguem com `verifyAccessToken`
  completo.
- `shell.auth.getMyProfileReadonly()` = o próprio perfil pelo `/auth/me` da sessão de perfil (a lista
  `/auth/profiles` é da área dos pais e o Gateway a recusa ao aluno).
- Marca d'água do ALUNO estampa `Perfil <8 do id>` (sem e-mail do responsável; `watermarkIdentity`),
  com cache separado (`<id>-perfil`).
- `studyLeave` com `forgetProfileId` só para o perfil da sessão atual (`PROFILE_MISMATCH`, 403).
  `studyForget` exige sessão de RESPONSÁVEL (`PARENT_SESSION_REQUIRED`), chama o Auth com o Bearer,
  limpa o cookie do aparelho e NÃO encerra a sessão adulta.
- `safeStudyDestination` resolve com `new URL` antes de conferir (recusa `..`, codificação e outra
  origem). `kidsMayUseBff` usa o caminho canônico.
- Proxy: raiz sem sessão → `/login` (ou `/login/aluno` se o navegador tem acesso vivo,
  `hasLiveStudyDevice`); sessão sem contexto Kids → `/login` com `next`; área dos pais preserva o `next`
  em `/login/responsavel`. `POST /api/client-error` vale para os dois públicos sem a prova da sessão
  (mesma origem continua obrigatória).
- Miniaturas: o corpo HMAC leva `rateLimitKey` (hash do cookie do aparelho com domínio próprio).


## Acesso infantil por aparelho (10/10/2026)

A implementação de entrada Kids passa a usar sessões discriminadas `kids.kind`: responsável em `/pais`, criança em `/login/aluno` e `/perfis`. `/login` escolhe o público. O login adulto exige senha ou OTP próprio e não autoriza perfis implicitamente. Cada autorização pertence a um perfil e navegador; o cookie HttpOnly do aparelho é separado da sessão ativa. Os endpoints antigos de seleção/saída de perfil do Kids retornam 410 para a família. A seleção aceita exclusivamente sessões de suporte autenticadas (`act`), sem criar autorização de aparelho; `/perfis` mostra um seletor separado nesse contexto. As descrições antigas do portão de senha e da grade mista de perfis neste documento são históricas.

Especificação e evidências: `docs/plans/2026-10-10-acesso-infantil-design.md`, `docs/superpowers/plans/2026-10-10-acesso-infantil.md` e `docs/qa/2026-10-10-acesso-infantil.md`, na raiz do monorepo.

No navegador, chamadas Kids a `/api/` usam `sessionFetch`, que transporta a identidade do documento em `x-sz-session`. O backend compara essa prova à sessão autenticada antes das mutações; mudar um cookie em outra aba não pode salvar criações sob outro perfil. Não substituir por `fetch` nativo nas operações autenticadas. `GET /api/study/session` é a exceção intencional para detectar mudanças.

O tutorial dos pais usa v3, o tutorial infantil conserva v2. O código da criança não é o OTP enviado ao e-mail do responsável. Ajuda de entrada fica disponível sem login em `/ajuda/entrar`.

> **Contrato vigente das aulas (20/09/2026):** `scene-activity.tsx` é o único player de cena:
> a criança experimenta, faz o palpite e pode responder à pergunta final. Não existem mais
> `scene-sandbox.tsx`, `scene-demo-controls.tsx` ou reprodução de roteiro. A moldura usa
> `scene-display-samples.ts` somente para reservar espaço visual. Trechos históricos abaixo
> que descrevem demonstração ou pergunta curta não são instruções atuais.

> **Jogo pronto (26/09/2026):** `project-play-activity.tsx` usa o player real do Estúdio,
> sem editor ou acesso ao projeto da criança. `completion: 'participation'` registra entrada
> real no iframe; alvos continuam sendo o padrão dos manifestos sem `completion`.
> A ampliação leva o bloco inteiro: badge, título, jogo, pistas e retorno de salvamento.
> `header` e `children` de `ProjectPlayActivityView` mantêm esses elementos na mesma árvore.
> O host verifica a janela emissora e reutiliza `projectPlayComplete` do core. Abrir, ampliar
> e reiniciar não contam como participação; reiniciar após concluir preserva a conclusão.
> `stage` define a proporção. A mesma implementação atende Kids, Community e prévia do Admin.
> **03/10/2026, pedido dela:** as ações (interruptor do vídeo, "Jogar de novo", "Ampliar jogo")
> ficam na MESMA linha do título (`sz-project-play-header`, quebra só sem espaço), como no Estúdio
> e na cena. O palco (`sz-project-play-stage`) mantém a proporção e ENCOLHE em vez de criar
> rolagem: no modo normal o teto vem da altura da janela (`--sz-stage-aspect`), e no ampliado a área
> é `container-type: size` e o palco é `min(100cqw, 100cqh × proporção)`. Com rolagem, as setas do
> jogo rolavam a tela junto. O e2e `project-play.spec.ts` confere sem rolagem, proporção e mesma
> linha. As setas que ROLAVAM a página da aula no modo normal são resolvidas DENTRO do iframe,
> pelo `scrollKeyGuard` do Studio (ver o CLAUDE.md de lá).
> **⚠️ Guardar o jogo não mexe o layout (04/10/2026, relato dela: "a tela dá uma tremida").** No
> clique que conclui o jogo, o botão "Tentar guardar descoberta" entrava durante a espera do
> servidor e saía na resposta (medido: 32px; ampliado, o PALCO encolhia e crescia). Hoje, em
> `learning-activity.tsx`, nada entra nem sai embaixo do jogo nessa hora: o "tentar de novo" mora
> DENTRO da linha de status (`min-h-5`, reservada desde o começo) e só aparece depois de uma
> tentativa que terminou sem guardar (`tentouGuardar`); o `fieldset` não desliga durante a espera
> (piscava a pista; o `change` já ignora gestos com tentativa em andamento); e sem pista não há
> linha de botões vazia. Regra para o que vier: estado de espera não abre nem fecha espaço.
> Testes: `community-kids/tests/project-play-save.test.tsx` e o e2e
> `e2e-scenes/project-play-save.spec.ts` (`layout-shift` do Chromium, com anti-vácuo; os dois
> reprovam a versão anterior).

> **Experiências ampliadas (23/09/2026):** `scene-workspace.tsx` amplia o mesmo player, sem portal,
> remount ou Fullscreen API. `ConsoleVisual` e `ConsoleActions` mantêm HUD/cena antes de
> instrução/controles no DOM. `scene.css` consulta a largura do PRÓPRIO workspace (`52rem`),
> tanto inline quanto ampliado: arrastar a divisória pode ativar duas colunas sem ampliar.
> O cartão interno preserva a moldura do bloco ao ampliar e contém o cabeçalho e o console.
> Com altura de janela abaixo de `34rem`, mantém o fluxo vertical. O console inline limita sua
> altura pela janela e a bancada rola sem levar o palco junto. A contenção fica no cartão interno
> da seção, nunca no slot ancestral, para não limitar o posicionamento fixo da ampliação.
> Nenhuma troca remonta o player.
> Reutiliza `useModalA11y` para Escape, foco e trava de rolagem ao ampliar.
> Os dois painéis do console têm altura natural e só o das ações rola (§"O CONSOLE v2"); legendas e
> comparações nunca são cortadas. QA interativo: `bun run --filter @sistemazero/community-kids e2e:scenes`.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Next.js, React, jose, Zod,
> sharp, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender
> padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes.

**Áudio do aviso de vídeo (08/10/2026):** `LessonVideoGate` recebe `audioUrl` pelo
`LessonPlayerContext.videoGateAudioUrl` e `sectionId` pelo `LessonSections`. No Kids, o
`ZappyOuvirButton` lê a orientação com a gravação fornecida pelo app. Não iniciar som
automaticamente nem contar a narração como vídeo assistido. A chave do botão por seção
encerra a fala sem remontar a atividade. O texto fica em `lib/video-gate-copy.ts`.
O aviso e a atividade ocupam a mesma célula de grid: a altura do aviso participa do fluxo.
Com overlay absoluto, a linha de progresso fazia o cartão ultrapassar a altura reservada
e deixava "Ver o vídeo" sob o rodapé fixo no celular (reproduzido no CI e localmente).

Núcleo COMPARTILHADO dos apps de área do aluno (**community** = adulto e **community-kids** =
infanto-juvenil). Extraído do `@sistemazero/familia` em 06/2026 (regra do usuário: código
reutilizável NUNCA é cópia por app). Consumido como **TS source** via `exports` map (modelo do
`@sistemazero/core`); os apps precisam de `transpilePackages: ['@sistemazero/member-shell']` e
`@source "../../../member-shell/src"` no globals.css (Tailwind v4 só gera classes que o scanner vê).
⚠️ O bloco `studio` (studio-block) puxa o **`@sistemazero/studio`**: os apps consumidores também
precisam de `transpilePackages: ['@sistemazero/studio']` + `@source "../../../studio/src"` +
`frame-src 'self' blob:` na CSP (Monaco/Blockly/preview; terminal OFF dispensa COOP/COEP). O handler
de entrega é `shell.routes.studioSubmit` (`POST /api/members/lessons/:lessonId/blocks/:blockId/studio-submission`).
**Ordem de seed do editor (06/2026):** o `studio-block` semeia em **(1) rascunho LOCAL → (2) ENVIO no
banco → (3) carryover → (4) initialProject**. O rascunho local (por PERFIL, IndexedDB) SEMPRE vence (é o
WIP mais fresco neste navegador — não re-hidrata por cima dele). Sem rascunho local: (2) o ENVIO do aluno
NESTE bloco — "save na nuvem" — retoma o trabalho num navegador NOVO (`shell.routes.studioSubmissionGet`,
`GET …/studio-submission`, client `members.getOwnStudioSubmission`; só busca se `studioState.submitted`);
(3) o carryover (`studioCarryover`, `GET …/studio-carryover`) traz a entrega da aula contínua anterior
(quando o bloco tem `chain`); (4) o template do admin. Os GET (2)/(3) são best-effort/lazy (falha de rede
não trava — cai no próximo) e só rodam sem rascunho local. ⚠️ DB-first foi rejeitado de propósito: re-abrir
após enviar perderia os blocos feitos PÓS-envio (re-introduziria o "perder trabalho" recém-corrigido). Ao semear do carryover o `id` do
projeto é trocado p/ a chave do bloco — **`lessonStudioProjectId(blockId, viewerId)`** (`lib/studio-project-id`).
**Por PERFIL (`viewerId` = id da sessão):** irmãos no MESMO navegador NÃO misturam o rascunho — cada perfil
kids tem o seu (no adulto = id da conta). O `viewerId` chega pelo `LessonPlayerContext` (`viewerId`, setado
pela página da aula dos dois apps a partir de `session.id`); ausente → formato legado sem o segmento.
⚠️ **NÃO use `:` nem char fora de `/^[A-Za-z0-9_-]+$/` no id**: o Studio REJEITA o id do `initialProject`
(`sanitizeProjectForHost` → `boundProjectIdFromBody`) e o troca por um ULID ALEATÓRIO → o autosave grava
sob o ULID e o `load(<este id>)` nunca acha o rascunho (a criança PERDIA tudo no refresh — bug do
`sz-lesson-studio:` colado, corrigido). `blockId`+`viewerId` são UUIDs (charset seguro). Travado por
`tests/studio-project-id.test.ts`. ⚠️ Mudar o formato da chave ORFANA os rascunhos antigos (sem usuário
real em prod, ok).
**Imagens novas do curso chegam ao projeto salvo (05/10/2026):** o projeto que vem de (1), (2) ou (3)
passa por `completeLibraryAssets` (`lib/studio-lesson-seed.ts`), que ACRESCENTA as imagens de
biblioteca (`source: 'library'`) que o `initialProject` tem e o salvo não tem, pelo nome. Nunca troca
nem apaga uma imagem que já existe, e sem falta devolve o MESMO objeto. Foi o que deixou os
personagens novos do Farol e os bichos novos do Cadê chegarem a quem começou o curso antes.
⚠️ No Cadê, quem salvou antes guarda os sprites com as caixas antigas: a imagem nova entra esticada
para a caixa do sprite antigo. Teste: `tests/studio-lesson-seed.test.ts`.

⭐ **Aviso "você está enviando o projeto INICIAL" (08/2026 — anti-sobrescrita):** o caso do
incidente é o editor semeado do TEMPLATE (passo 4 da ordem acima, num soluço de rede do passo 2)
+ "Reenviar" = template por cima do jogo entregue (upsert último-vence). O `studio-block` calcula
`templateWarning` **ao ABRIR o confirm** (no onClick do botão Enviar — o projeto vivo só existe no
`handleRef`): `submitted && isInitialTemplateProject(handleRef.getProject(), content.initialProject)`
→ parágrafo `text-destructive` no Dialog apontando o "Sincronizar com o enviado". NÃO bloqueia
(reenviar o template pode ser recomeço intencional). A régua é PURA em
**`lib/studio-template.ts`** (`isInitialTemplateProject`, testada em `tests/studio-template.test.ts`):
no JavaScript, compara os 3 arquivos canônicos (ausente = `''`), e **`kind:'pro'` em qualquer
lado → false** (no Pro os 3 são `''`, falso positivo garantido); no **Python** a régua é outra:
ambiente diferente (`studioProjectContinuityIssue`: linguagem, tipo, runtime ou modelo) → false, e
senão compara a `tree` (no Pro) ou os `files`, os `assets`, o `python` e as
`installedExtensions` inteiros, então um Pro em Python igual ao inicial AVISA; `assets` diferentes
→ false; entrada torta → false (aviso errado ensina a ignorar avisos). O members guarda a versão
sobrescrita (migração 0066) e o professor restaura pelo admin — este aviso é a 1ª linha de defesa.
⚠️⚠️ **Desde 22/11/2026, duas exceções que tinham deixado o aviso MORTO** (provadas no e2e
`community-kids/e2e-art-slots`, segundo caso): (1) projeto de BLOCOS compara os BLOCOS sem o que o
editor põe sozinho ao abrir (id e posição de cada bloco, `szBehaviorAreasVersion`), mais a página e o
estilo; o `script.js` não entra. O projeto inicial dos manifestos guarda os blocos SEM id e o código
com nomes de evento escritos à mão; ao abrir, o Blockly sorteia os ids e o código regerado os leva,
então os arquivos nunca batiam em nenhuma aula montada por manifesto. O `extraState` de cada bloco
também é comparado sem as chaves `id` (os parâmetros de função e método, `paramsMutator`, são
gravados `{name, id}` e o id é sorteado ao abrir; o nome continua contando; revisão `6367eb39b`).
Com `bridgeCodeAhead` não há aviso; blocos com variável do Blockly (campo com objeto, referência
por id) ou sem `blocks` seguem a régua dos arquivos. (2) O desenho da vaga de arte
(`source: 'lesson-art'`) não conta, junto com a imagem do projeto inicial que ele troca (vaga `replace`, mesmo nome): é o host que o põe a cada
abertura, como a impressão do conteúdo do core já tratava. E o **"Recomeçar"** (e a troca para a
"outra versão") passou a pôr de novo os desenhos das vagas lidos nesta abertura (`lessonArtRef` +
`withLessonArt`): antes o desenho sumia dos materiais até a próxima abertura.

⭐ **`navigator.storage.persist()` (08/2026 — rascunho não é mais despejável):**
**`lib/persistent-storage.ts`** (`requestPersistentStorage` — best-effort, guard de módulo
1×/sessão, try/catch + `.catch()` no promise, nunca lança; a concessão é POR ORIGEM;
⚠️ o Firefox mostra PROMPT ao usuário — decisão de produto: aceito; +
`resetPersistentStorageForTests`; teste em `tests/persistent-storage.test.ts`). Chamada no início
do effect de carga dos TRÊS editores com IndexedDB de criança: `studio-block.tsx`,
`pinta-block.tsx` e o `studio-full-client.tsx` do community-kids (via
`@sistemazero/member-shell/lib/persistent-storage` — o exports map `./lib/*` cobre). Sem isso o
Safari apaga TODO storage de origem não visitada por ~7 dias, e qualquer navegador despeja sob
pressão de disco — o rascunho da criança sumia sem culpado.

## Ajuda e objetivos de seção — 11/09/2026

`section-help` aceita `requestId` UUID: o player mantém a chave ao repetir o mesmo pedido após falha
de rede e usa o `threadId` retornado em Ver conversa. Cada app monta o link de volta ao hash
`#section=<id>` na tela da conversa; o player só abre seção acessível. `helpContext` da mensagem guarda revisão
e pendências. `useTeacherUnread(scope, enabled = true)` revalida por navegação (com `enabled` falso não busca), foco/visibilidade, eventos de leitura/resposta e a cada 30s
em primeiro plano. Compartilhado pelo sino do Kids e pela moldura do adulto (`CommunityFrame`, uma leitura só).
`SectionProjectCheck` mostra cada objetivo e só atualiza progresso após resposta persistida.
Não confundir estrutura verificada no servidor com execução comprovada do jogo.

## O recurso tem nome, sem "IA" solta (20/10/2026)

Pedido da dona para os dois apps: a tela diz **o Zappy** (o tutor do Estúdio; no Kids, também as
falas das aulas, que são da equipe e não gastam), **o Pensa**, **créditos** (o que os assistentes
gastam: Zappy no Estúdio, Pensa, a descrição automática do Mural em `server/openrouter.ts` e o
"Construir" do Pro) e **assistente virtual**, nunca "IA" solta. Aqui: "A conexão do Zappy precisa da
atenção do responsável…" (`routes/studio-zappy.ts`), a recusa de reserva do "Construir"
(`studioBuilderReservationDenied` em `server/studio-builder.ts`, aparece no `job.error` do painel do
Pro): frase de gente por motivo (`Record<StudioAiDenial,…>`, nunca o código `cost-month`), "ideias"
na criança e "créditos" no adulto, e o caminho por público (Kids: "Peça ao responsável para
conferir os limites e a conexão na área da família."; adulto: "Veja quanto resta em Meu perfil." nos
tetos de dia e mês, nada nos de gasto e conexão), testada em `tests/studio-builder.test.ts`; e
"O assistente está consultando…/respondeu" no atendimento (`customer-helpdesk-portal.tsx`). O
autor da resposta automática do atendimento segue **"Assistente de IA"** (`customer-helpdesk-content.tsx`):
é o aviso de transparência, ao lado da equipe. Os guardas `copy-sem-ia` do Kids e do adulto varrem
`components`, `lib`, `routes` e `server` deste pacote (texto de tela pelo parser; o `new Error` de
`server/` e os prompts do modelo não contam). Vocabulário completo nos CLAUDE.md dos dois apps.

## A linguagem das telas de aula: `LessonCopy` (21/10/2026; módulo em 23/10/2026)

Desde a unificação de 21/10/2026, as telas de aula que os dois apps dividem falam a MESMA língua:
**curso → módulo → aula → parte** (o nome "módulo" para o grupo de aulas foi decidido em 23/10/2026,
valendo também para o Admin), com **Próxima parte**, **Partes da aula**, **Verificar projeto**,
**Objetivos do projeto**, **Enviar meu projeto**, **Enviar de novo**, **Concluir aula**, **Baixar meu
certificado**, o material **Passo a passo do projeto** e **a equipe** como quem recebe e responde
("Recados da equipe"). "Aventura" só descreve a história de um curso e "fase", um nível real de jogo;
"Mundo" e "unidade" não nomeiam o módulo (a trilha e o baú do Kids dizem "Módulo N" desde 23/10/2026;
ver o CLAUDE.md do Kids). Regra: Diretrizes Pedagógicas, seção 6 ("Mesmos nomes
nas duas comunidades"); desenho: `docs/plans/2026-10-21-unificacao-aulas-plataforma-design.md`.
Histórico: de 06/10 a 21/10/2026 o Kids tinha o próprio vocabulário (aventura, fase, parte, Mapa da
Aventura) e o adulto dizia seção e professor; a unificação juntou os dois.

- **`lib/lesson-copy.ts`**: o tipo `LessonCopy`, o objeto único **`COMMON_LESSON_COPY`** ("Linguagem comum
  das aulas, decisão de 21/10/2026"), o alias `ADULT_LESSON_COPY` (o mesmo objeto), `PALAVRAS_DA_ESCOLA`,
  `conclusaoRecusada` e os ajudantes `codigoDoErro`/`mensagemDoErro`/**`fraseDoServidor`**.
  **`lib/lesson-copy-kids.ts`** só reexporta `COMMON_LESSON_COPY` como `KIDS_LESSON_COPY`, mais
  `PALAVRAS_DA_ESCOLA` e `conclusaoRecusada`, para preservar os imports do Kids e do Admin.
- **`components/lesson-copy-context.tsx`**: `LessonCopyProvider` + `useLessonCopy()`. O Kids embrulha o
  `(app)` com `KidsLessonCopy` e o Admin escolhe `KIDS_LESSON_COPY` ou `ADULT_LESSON_COPY` na prévia e no
  ensaio; hoje os dois apontam para o mesmo objeto, então a escolha só preserva o encaixe.
- ⚠️ **Texto de tela compartilhada sobre a aula entra no `LessonCopy`, nunca solto no componente.** O guarda
  `community-kids/tests/copy-vocabulario.test.ts` varre o texto visível de `member-shell/src`,
  `community/src` e `community-kids/src` atrás de `PALAVRAS_DA_ESCOLA`, que hoje só aponta as variantes
  antigas (`Concluir fase`, `Próxima fase|seção|etapa`, `Mapa da Aventura`, `Enviar para o professor`).
  Ele não proíbe curso nem aula; detalhes no CLAUDE.md do Kids.
- **`itemPendente(item)`**: o texto de cada item da faixa "o que falta para seguir", trocado pelo `kind`
  com a mesma frase nos dois apps ("Passe no quiz (meta: 70% de acertos)", "Envie o seu projeto",
  "Conclua a parte anterior").
- **`erroDoServidor(erro, padrao)`**: código conhecido vira a frase comum, código desconhecido usa a frase do
  servidor só se ela não casar com `PALAVRAS_DA_ESCOLA`, e o resto cai na `padrao`. ⚠️⚠️ **Erro SEM `code`
  não é do servidor e cai na `padrao`**: o `TypeError: Failed to fetch` da rede chegava à tela, em inglês.
  ⚠️⚠️ O `'ERROR'`/"Algo deu errado." que o `apiSend` INVENTA quando a resposta vem sem envelope (gateway
  em 502/504, rota com `{ ok: false }`) também conta como ausência (`CODIGO_SEM_ENVELOPE`/
  `FRASE_SEM_ENVELOPE` em `lib/api.ts`): antes, concluir a aula com o gateway fora mostrava "Algo deu
  errado." no lugar da frase do componente. O projeto grande demais para conferir (413
  `PAYLOAD_TOO_LARGE` da rota, 2 MB) tem frase própria no `SectionProjectCheck`
  (`verificacao.grandeDemais`), e `VALIDATION_ERROR` tem uma frase que serve para guardar e para conferir.
  Por isso a recusa do download de material (`downloadLessonAttachment`, `reason: 'refused'`) leva o
  `code` do envelope, e a falha simulada do ensaio do Admin (`FalhaSimulada`) também tem `code`. ⚠️ O
  `ApiError` é objeto simples, não `Error`: nunca filtrar com `instanceof Error` antes de chamar (era o
  bug do `section-project-check`, que nunca mostrava a frase do servidor).
- **`conclusaoRecusada(erro)`**: o toast quando o members recusa concluir a aula, com a mesma troca do
  `erroDoServidor` (inclui `IMPERSONATION_READONLY`, "Sessão de suporte é só leitura. Ative o modo de
  edição no banner."); sem frase, "Não foi possível concluir a aula. Tente novamente.".
- **`cena.perguntaMudou`**: o core devolve `PERGUNTA_MUDOU` ("Esta pergunta mudou. Abra a aula de novo.") e
  ⚠️ a constante NÃO muda (contrato com o members); o `SceneConclusion` a reconhece por igualdade e desenha a
  frase do `LessonCopy`, hoje a mesma.
- **`secoes.preparando`/`pronta`/`prontaUltima`** (a faixa "o que falta para seguir") e
  **`secoes.duvida`** (o rótulo do pedido de ajuda): os dois apps leem "parte".
- **`estudio.enviado(quando)` e `pinta.enviado(quando)` são FUNÇÕES** (a data do envio ou `null`): "Projeto
  enviado!" ou "Projeto enviado! Foi <quando>.", nos dois apps. Emendar a data num texto que já fecha com
  "!" saía "enviado! em…". O título da confirmação do Pinta também está no `LessonCopy`
  (`pinta.confirmarEnviar`/`confirmarReenviar`); o botão dela segue "Enviar". ⚠️ O rótulo do recado do
  Estúdio é só "Recado": o componente completa com "(opcional)". O da galeria já vem completo ("Recado
  (opcional)").
- **`secoes.indice` e `secoes.lista` têm nomes DIFERENTES** (o `summary` e o `nav` do índice; dois marcos com o mesmo nome o
  leitor não separa): "Partes da aula" e "Escolha uma parte da aula".
- Testes: `community-kids/tests/copy-vocabulario.test.ts` (o contrato e o guarda), a prévia e o ensaio em
  `admin/tests/lesson-structure-preview.test.tsx` e `lesson-rehearsal.test.tsx`, e a pergunta mudada em
  `community-kids/tests/lesson-experimentation.test.tsx`.

## O que vive aqui vs no app

| Aqui (shell) | No app |
|---|---|
| BFF: sessão/gateway/refresh/clients/mídia/downloads (marca d'água) | `server/shell.ts` (1 chamada `createShell`) + shims |
| Route handlers (`createShellRoutes`) — a LÓGICA inteira de `/api/*` | `route.ts` de 1-3 linhas (`export const { POST } = shell.routes.x`) |
| `createMemberProxy` (anti-CSRF + gate + rotação pré-render) | `proxy.ts` com config do app + `matcher` LITERAL |
| Libs puras (csrf, download-mime, act, format, markdown, types, api, cn…) | — |
| Componentes de DOMÍNIO (vimeo-player, lesson-blocks, quiz-block, ebook 3D, **studio/studio-block** — editor @sistemazero/studio embarcado, dynamic ssr:false, rascunho LOCAL IndexedDB chaveado por bloco, "Enviar meu projeto" (com confirmação + campo OPCIONAL de **recado à equipe** no modal → corpo `message`, ≤1000, trim; o client `submitStudioProject` e o handler `studioSubmit` repassam) + "Expandir" (tela cheia por **overlay CSS** `fixed inset-0 z-50` no card, **NÃO** a Fullscreen API nativa — ela restringe a pintura à subárvore do elemento e some com os menus/diálogos PORTALADOS no body, ex.: o três-pontinhos do editor "não fazia nada"; o overlay cobre a navegação z-40 e o botão "Reduzir"/Esc mora no cabeçalho DENTRO dele; trava o scroll
do body enquanto expandido via `useBodyScrollLock` do ui — REFCONTADO com o `Dialog`, senão a barra de
rolagem fantasma da página atrás voltava ao fechar o "Enviar?"; ⚠️ o estado `expanded` PERSISTE por
projeto num Map de MÓDULO (`expandedByProject`, restaurado no lazy `useState` + espelhado por effect):
o "Enviar meu projeto" dispara `router.refresh()` que RE-MONTA o `StudioBlockView` (a aula
re-renderiza com `submitted:true`) e um `useState` comum voltava a `false` → a criança caía da tela
cheia ao enviar; só "Reduzir"/Esc saem dela agora, F5 limpa o Map) —, anexos, progress-bar, impersonation-banner, user-avatar) — 100% em tokens CSS, vestem o tema do app | Componentes de IDENTIDADE (topnav, user-menu, cards, auth-shell) + globals.css/tokens |
| Helpers de cookie (`sessionCookieNames`/`prefixedCookieName`/`expireCookieOptions`) | CONSTANTES `sz_member_*`/`sz_kids_*` (compile-time POR APP — cookies não escopam por porta em dev) |
| `scripts/boot-check.mjs` (fail-fast REAL de prod — os Dockerfiles dos apps copiam DAQUI) | `instrumentation.ts` (fail-fast de dev, autocontido) |

**Comunidade/fórum (hub, 06/2026):** o shell expõe o **cliente do hub** (`createHubClient` em
`server/clients.ts`, sempre com `?audience=<a do app>`) e os **route handlers `/api/hub/*`**
(`createHubRoutes` em `routes/hub.ts`, montados no `createShellRoutes` e espalhados no `index.ts` como
`routes.hub*`) — leitura de spaces/canais/tópicos/comentários + criar/editar tópico e comentário +
reações/seen/report, repassados ao **`@sistemazero/hub`** via gateway. A LÓGICA (validação Zod de
título/corpo/emoji/motivo) vive aqui; o `route.ts` de cada app vira 1-3 linhas. **Privacidade do
aluno (NÃO regredir):** o BFF **redige o `authorId` de TERCEIROS** nas views de tópico/comentário
(`okRedacted` → `lib/hub-redact`, puro/testado em `tests/hub-redact.test.ts`) — só o id do PRÓPRIO
viewer chega ao browser (por isso `HubThreadView/HubCommentView.authorId` é `string | null`); os
apps comparam o id apenas p/ rotular "Você"/"Colega", ninguém EXIBE o id. Por isso
`createHubRoutes` recebe `{ hub, members, media, session, audience }` (o `session` resolve o viewer
p/ a redação; `members` é p/ a vitrine + avatares em lote; **`audience` liga o modo Clube KIDS** —
ver "Full review do Clube dos Criadores" abaixo). Os
helpers PUROS de anexo (`lib/hub-attachments`: allowlist de MIME, limites, `sanitizeFilename`,
`extForMime`, `isInlineKind`) têm cobertura em `tests/hub-attachments.test.ts`.

**Portal de atendimento (08/2026):** `createHelpdeskRoutes` em `routes/helpdesk.ts` é o BFF
compartilhado de `/api/helpdesk/portal/tickets` (lista, criação, detalhe e mensagens). Ele valida
na borda com Zod, faz a chamada somente pelo gateway e bloqueia mutações em impersonação
somente-leitura. Na criação ele injeta `portal` = `audience` do app (`adult`|`kids`, config
COMPILADA — o cliente não escolhe; o Zod `.strict()` recusa `portal` no corpo): é o que decide
o link do aviso de resposta por e-mail (`/ajuda` vs `/pais/ajuda/atendimento`; o `/responsavel/ajuda` antigo redireciona). A UI reutilizável
`components/customer-helpdesk-portal.tsx` fala apenas com esse BFF e renderiza texto das
mensagens como texto, nunca HTML; a resposta da equipe chega NO portal e não há polling, então o
detalhe tem "Atualizar" (recarrega a conversa sem apagar o rascunho). O aviso por e-mail é eventual:
a resposta e o job entram juntos no Helpdesk, e um worker com retry faz a entrega via messaging.
Os contratos do portal vêm de `@sistemazero/helpdesk-contracts`, sem unions espelhados aqui.
A posse do chamado continua sendo
autoritativa no Helpdesk, por `requesterAccountId` e e-mail normalizado legado. O community expõe
os handlers diretamente; o community-kids DEVE envolver cada handler com
`requireParentGateAccountOnly`, pois um perfil infantil herda o e-mail da conta e não pode tocar
dados de atendimento.

**Full review do Clube dos Criadores (07/2026 — EM PRODUÇÃO):** o Clube KIDS passou a mostrar
ROSTO+NOME de todos os autores de tópico/comentário (o fórum ADULTO fica INTACTO). Mudanças de
contrato (todas testadas + em prod):
- **`redactAuthors` ganhou `revealNames` (3º arg, default `false`):** LIGADA (só o BFF KIDS passa
  `true`) preserva o `authorDisplayName` (1º nome) de TODOS os autores — decisão de produto: o
  avatar é um boneco 3D que a criança MONTA (não a foto real) e o 1º nome sozinho não é sensível,
  então o Clube mostra rosto+nome de todos. O LINK ao perfil público (`authorProfileId`) segue
  GATED no opt-in dos pais (inalterado). DESLIGADA (default) = comportamento antigo do fórum
  adulto (nome só quando público, senão "Colega"). Dois helpers PUROS novos em `lib/hub-redact.ts`:
  **`collectAuthorIds(body)`** (coleta os `authorId` CRUS de página/item ANTES da redação, que os
  zera) e **`attachAuthorAvatars(body, avatars)`** (anexa `authorAvatarUrl`/`authorLevel` pelo
  `authorId` cru, ANTES do redact — estruturais, sobrevivem ao `...item` da redação; autor sem
  avatar no mapa = item intacto/boneco padrão). Cobertura ampliada em `tests/hub-redact.test.ts`.
- **`createHubRoutes` agora recebe `audience` (`MembersAudience`)** além de `{ hub, members, media,
  session }`. Novo helper interno **`okRedactedWithAvatars(r, vid)`**: só na vitrine KIDS
  (`audience === 'kids'`) coleta os authorId, busca `members.listAvatarsByProfileIds(ids)` em LOTE
  (sem N+1), `attachAuthorAvatars` e redige com `revealNames=true`; **best-effort** — falha/ausência
  do members segue sem avatar e NUNCA quebra a carga do fórum (cai na redação normal). No app adulto
  = `okRedacted` puro. Os 3 GETs de leitura (threads do canal, thread, comentários) usam o novo
  helper; os writes (editar tópico/comentário, criar comentário) seguem no `okRedacted` cru.
- **Client novo `members.listAvatarsByProfileIds(ids)`** (`GET /members/avatars?ids=<csv>&audience`)
  → `AvatarsBatchView`. Tipos novos em `lib/types.ts`: **`ProfileAvatarView {photoUrl, level}`** e
  **`AvatarsBatchView {avatars: Record<profileId, ProfileAvatarView>}`**. `HubThreadView`/
  `HubCommentView` ganharam `authorAvatarUrl?`/`authorLevel?` (estruturais, só KIDS, NUNCA PII —
  sobrevivem à redação; ausentes no adulto).
- **Cross-link + notificações:** `hub.createThread` aceita **`playId?`** (Zod `CreateThread.playId`
  `nullish` em `routes/hub.ts`, repassado ao hub; o corpo segue por `stripImageMarkdown`) — é o
  "Mostrar meu jogo no Clube" (o hub valida que o `/jogar` é de vitrine visível de verdade). Novo
  client **`hub.listMyThreads()`** (`GET /hub/my-threads`) + handler **`hubMyThreads`**
  (`GET /api/hub/my-threads` — SEM redação, são só os tópicos DELE) + tipo `HubMyThreadView`.
  Alimenta o sino "novas respostas nas suas conversas" (o app diffa o `commentCount` contra um
  baseline local) e o picker "Mostrar meu jogo" do kids.
- **Badge mirror:** `BadgeSlug` (`lib/types.ts`) ganhou **`'clube-primeiro-post'`** (1ª conversa
  aprovada no Clube — ledger `clube_thread`). ⚠️ Espelha o members — **manter em LOCKSTEP** com o
  `BADGE_SLUGS` do members e o `BADGE_INFO` do community-kids, senão a badge SOME (a UI ignora slug
  desconhecido).

**Markdown de UGC (full review 19/06 — NÃO regredir):** o corpo de tópico/comentário é conteúdo NÃO
confiável de criança p/ criança. Renderize com **`renderUgcMarkdown`** (`lib/markdown`: modo restrito
— SEM `<img>` externo, que seria pixel-rastreador vazando o IP de quem LÊ, e links só como TEXTO) e o
WRITE strippa imagem na origem (`stripImageMarkdown`, aplicado em create/edit de tópico e comentário).
`renderMarkdown` cru (com `![](…)` e `<a>`) é SÓ p/ conteúdo do ADMIN (rich_text/quiz). Imagens
aceitam o sufixo OPCIONAL `{width=NN align=left|center|right}` (autoria do admin — largura % +
alinhamento em bloco; validado por `imageStyleFromAttrs`, valor inválido é ignorado). O `pattern`
inline e o `stripImageMarkdown` consomem o sufixo (senão sobraria como texto). O editor do admin
(`resizable-image.tsx`) EMITE esse sufixo — contrato compartilhado, mexeu num mexa no outro. Os path ids
do hub/perfil (thread/comment/canal/profileId) são validados como UUID na borda (`idFrom`/`UUID_RE`,
espelhando o `hubShowcase`). Cobertura em `tests/markdown.test.tsx`.

**Vitrine "Mural dos Criadores" (06/2026):** `hubShowcase` (`POST /api/hub/showcase`, multipart
`lessonId`/`blockId`/`file?`): no clique "Publicar no Mural" o BFF (1) confere a elegibilidade no
members (`members.getShowcasePayload` — UX 409 antecipado), (2) sobe o print do jogo (quando veio
`file`) re-encodado no R2 **público** (`r2PutObject` → URL) ou deixa `null`, e (3) chama
`hub.createShowcaseThread({ spaceSlug, lessonId, blockId, coverImageUrl })`. ⚠️ **O BFF NÃO envia mais
título/resumo/nome-do-autor/idempotência** — a rota do hub é alcançável por qualquer conta ativa na
borda, então confiar no corpo era um furo (full review 18/06): o HUB re-valida a elegibilidade no
members (S2S), usa o título/resumo AUTORITATIVOS de lá, tira o nome do autor do header confiável
`x-auth-profile-name` (claim `pfl.name`, injetado pelo gateway) e DERIVA a idempotência. **Privacidade:** o
`redactAuthors` zera o `authorId` de terceiros mas PRESERVA o `authorDisplayName` (só a vitrine tem
esse campo) — a parede mostra "por {nome}", os comentários seguem "Você"/"Colega". `HubSpaceView.locked`
(teaser "visível mas bloqueado") flui sem redação.

**"Compartilhar" do Estúdio + link público jogável (06/2026):** `createStudioRoutes` (`routes/studio.ts`,
montado no `createShell` como `routes.studio*`) expõe três rotas consumidas pelo botão "Compartilhar" do
`@sistemazero/studio`:
- **`POST /api/studio/describe`** — rascunho da descrição via **OpenRouter no SERVIDOR**
  (`server/openrouter.ts`, chave `OPENROUTER_API_KEY`/`OPENROUTER_MODEL` no `lib/env.ts`, OPCIONAIS).
  Recebe SÓ os 3 arquivos canônicos (clampados, NÃO o projeto com assets); prompt com cláusula de segurança
  infantil; saída sanitizada + truncada (280). **FAIL-SOFT**: sem chave/timeout/não-2xx → `{description:'',
  fallback:true}` (a criança escreve). Rate-limit in-process por sessão (`globalThis`, réplica única).
- **`POST /api/studio/publish`** (multipart, FORA do matcher do proxy — guard próprio `requireUploadSession`):
  capa: o campo `cover` (print OU upload da criança) → R2 **PÚBLICO** (`r2PutObject`, WebP); OU, quando vem
  `useDefaultCover=1` (a criança escolheu "usar a capa do curso"), `coverImageUrl = payload.defaultCoverUrl`
  (URL AUTORITATIVA do `getShowcasePayload` do members — NÃO confia no cliente). Projeto inteiro (JSON auto-suficiente, assets data URLs)
  passa por `prepareEditableStudioProject` + `studioPublicProject` ANTES de persistir (contrato mínimo: `files` canônicos
  obrigatórios; `extraFiles`/`assets`/`installedExtensions` sempre arrays seguros; limites de tamanho
  rechecados após normalização; JSON inválido → 400, excedente → 413) →
  R2 **PRIVADO** `studio/play/<uuid>.json` (`r2PutObjectPrivate`); chama
  `hub.createShowcaseThreadStudio` (gateway → hub); devolve `{ muralUrl, playUrl }`.
- **`GET /api/studio/play/:id`** — **PÚBLICA (sem login)**: stream do projeto do R2 privado
  (`r2GetObjectPrivate`), MESMA ORIGEM (sem CORS), `Cache-Control: private, no-store` (privacidade
  infantil — o jogo é UGC de criança e NÃO deve ser cacheado em intermediários; o snapshot é imutável,
  mas o custo de re-ler o R2 é aceito de propósito), `X-Content-Type-Options: nosniff`, 404 no miss. É o
  que a página `/jogar/:id` do community-kids consome (renderiza o `StudioProjectPlayer` — só o jogo, sem
  o nome da criança).
- **`POST /api/studio/publish-standalone`** (multipart, FORA do matcher — coberto pelo prefixo
  `api/studio/publish` no negative-lookahead) — o "Compartilhar" do **Estúdio Completo** (produto vendável
  da vitrine kids, SEM aula). Mesma mecânica do `publish` (sessão estrita, `sanitizePlayableProject`,
  capa→R2 público, jogável→R2 privado) MENOS o acoplamento de aula: SEM `lessonId/blockId` e SEM
  `getShowcasePayload`; `title` + `description` vêm da criança. Chama `hub.createShowcaseThreadStudioStandalone`
  — o HUB re-valida a POSSE do produto (S2S `members.checkAccess`). Exposto como `routes.studioPublishStandalone`.
- **`POST /api/studio/cleanup`** (S2S do HUB, rede interna, **HMAC** — FORA do matcher do proxy, `api/studio/cleanup`
  no negative-lookahead) — limpeza de R2 na MODERAÇÃO: ao APAGAR (delete terminal, ≠ hide reversível) um post
  do Mural, o hub avisa `{playId, coverUrl}` e o BFF apaga o snapshot jogável (`studio/play/<id>.json`, R2
  privado — `r2DeleteObjectPrivate`) + a capa (`studio/cover/...`, R2 público — `r2DeleteObjects`, key derivada da
  URL, SÓ sob `studio/cover/`). Verifica o HMAC com **`GATEWAY_HMAC_SECRET`** (env NOVA, opcional; ausente →
  no-op, não apaga nada; assinatura inválida → 401; senão 204). Helpers PUROS (verify + cover-key) em
  **`lib/studio-cleanup.ts`** (fora do route.ts p/ serem testáveis — `tests/studio-cleanup.test.ts`; o member-shell
  NÃO depende do `@sistemazero/core`, então o HMAC é reimplementado com `node:crypto`, EM SINCRONIA com
  `core/security/hmac.ts`). Exposto como `routes.studioCleanup` (shim no kids `app/api/studio/cleanup/route.ts`).

**Estúdio Completo como produto (06/2026):** além do publish acima, o BFF ganhou o gate de acesso —
`members.checkStudioAccessReadonly()` (`GET /members/access?refs=estudio-completo`, RSC sem refresh →
`ProductAccessView { access }`) que o community-kids consome em `/estudio` para decidir entre o editor e o
recado de bloqueado; e o client `hub.createShowcaseThreadStudioStandalone`. A ref do produto é a const
exportada `STUDIO_ACCESS_REF` (`server/clients.ts`, = `estudio-completo`) — TEM que casar com o
`STUDIO_STANDALONE_ACCESS_REF` do hub e o slug do produto no catálogo.

**Certificado de conclusão (06/2026):** `createCertificateRoutes` (`routes/certificate.ts`, montado no
`createShell` como `routes.certificate*`) + o renderizador de PDF `server/certificate-pdf.ts`. O bloco de
aula `kind:'certificate'` (em QUALQUER aula — libera quando as ANTERIORES estão concluídas; ver o members)
é renderizado pelo `CertificateBlockView`
(`components/certificate-block.tsx`, wired no `lesson-blocks.tsx`): lê o estado via
`GET /api/members/lessons/:lessonId/blocks/:blockId/certificate` (passthrough → `members.getCertificateState`,
`{eligible, issued, serial?, issuedAt?}`); emitir/baixar é um **POST** na MESMA rota
(`certificateIssue` → `members.issueCertificate`, idempotente) que devolve o **PDF em STREAM** (mesma origem,
sem CORS — o navegador baixa o blob; impersonação = 403 read-only). **Layout por IMAGEM BASE (26/06):** com
`config.baseImageUrl` (fundo A4 paisagem por curso — logo/título/decoração já desenhados) o renderizador
(`drawOverlayLayout`) desenha o fundo + o conteúdo DINÂMICO por cima no miolo central (abertura `introLine` →
NOME do aluno → `coursePhrase` → `bodyText` parágrafo → data automática → `signatures[]` → QR no canto sup. dir.).
**Assinatura:** a IMAGEM (rabisco) fica ACIMA da linha e o `name` SEMPRE abaixo (rótulo); 1 assinatura
centraliza, 2 ladeiam o robô (frações `sigCentersX` no `OVERLAY`). A página tem a PROPORÇÃO da imagem (sem
distorcer); as posições são FRAÇÕES nomeadas na const `OVERLAY` (ajuste fino se a arte de um curso bater no
texto). ⚠️ **`fetchImage` tem guarda SSRF `isSafeRemoteUrl`** (a config de autoria é buscada SERVER-SIDE) —
rejeita localhost/`.internal`/IP privado/link-local (169.254 metadados de nuvem); a base/assinaturas TÊM que
ser URLs PÚBLICAS (o `ImageUploader` do admin sobe WebP no R2 público — passa; WebP→PNG via sharp). Sem
`baseImageUrl` (ou imagem irbuscável) → `drawBrandedLayout` (moldura/título/nome/curso, compat/fallback). O PDF é montado com **`@cantoo/pdf-lib`**
(fontes built-in, sem browser headless) + **QR** (`qrcode`, dep nova) apontando p/ `${APP_PUBLIC_URL}/validar/:id`
e **cacheado no R2 PRIVADO** `certificates/<id>.v<N>.pdf` (re-download não regenera; `N` é a versão do
desenho, ver abaixo). A página **PÚBLICA**
`/validar/:id` (sem login) busca a validação por `members.validateCertificate(id)` — um **`publicGet`** (sem
Bearer; o gateway injeta o `x-internal-token` na rota `public`) — e o shim `routes.certificateValidate`
(`GET /api/certificates/:id/validate`, FORA do matcher do proxy) também expõe o JSON. **Env nova:
`APP_PUBLIC_URL`** (origem pública absoluta p/ o QR; ausente → QR só com o caminho, degradado — setar em prod).
Tipos em `lib/types.ts` (`CertificateBlock`/`CertificateConfig`/`CertificateIssueView`/`CertificateStateView`/
`CertificateValidationView`). O members é o portão (elegibilidade + registro imutável); o BFF só monta/serve o PDF.
⚠️ **`CertificateBlockView` não tem mais a prop `tone`** (saiu em 06/10/2026): as frases vêm do `LessonCopy`
(`copy.certificado`; o Kids passa as dele pelo `KidsLessonCopy`: "Pegar meu certificado"). O estado de carga é
`role="status"` e a virada de estado vai numa região `aria-live="polite"` (a11y — o leitor anuncia
bloqueado→elegível→emitido).
⭐ **O PDF guardado tem a versão do DESENHO na chave (06/10/2026).** `certificatePdfKey(id)` =
`certificates/<id>.v<CERTIFICATE_LAYOUT_VERSION>.pdf` (`routes/certificate.ts`; a v1 era `certificates/<id>.pdf`).
No mesmo dia o `drawBrandedLayout` (o layout sem imagem base) foi consertado: com `coursePhrase` o PDF dizia
"concluiu" duas vezes ("concluiu com êxito o curso / Cadê Todo Mundo? / concluiu Cadê Todo Mundo?"; hoje a frase
toma o lugar da linha genérica e do título), e o `bodyText` só existia no layout com imagem (hoje entra nos dois,
até três linhas; o `message` é o legado). Como todo download serve o PDF guardado, sem a versão na chave o
conserto e o título novo "Certificado de Criador" só chegariam às emissões NOVAS. ⚠️ Mudou o desenho ou o
texto do PDF? SUBA `CERTIFICATE_LAYOUT_VERSION`: o próximo download de cada certificado já emitido remonta o
PDF com o MESMO registro imutável do members e a config atual do curso, e o da versão anterior fica sem uso no
bucket. Nada mais lê essa chave (conferido em 06/10/2026). O armazenamento é injetável na rota
(`createCertificateRoutes({ storage })`, padrão = o R2 privado) só para o teste conferir a chave, porque
mockar o módulo `server/r2` vazaria para a suíte. Teste: `tests/certificate-pdf.test.ts` (inclui a rota
com um R2 de mentira: monta, guarda e serve na chave versionada, e nunca lê a da v1).

**Pensa:** o BFF, a equipe, as capacidades, o planejamento e a narração usam o contrato
funcional de 16/10/2026 descrito acima e em docs/pensa-planner.md. Schemas vêm de core/pensa;
não recriar DTOs de ciclos, artefatos ou tarefas em lib/types.

**Pinta (editor de assets de jogos, 07/2026):** diferente do Pensa, o Pinta NÃO tem backend — os
desenhos vivem no IndexedDB do navegador (por perfil) e a ponte "Usar no Estúdio" grava direto na
biblioteca pessoal do `@sistemazero/studio` (client-side). O shell só carrega o GATE da página:
**`PINTA_ACCESS_REF = 'pinta'`** + `checkPintaAccessReadonly()` (`server/clients.ts`), que pede
**DUAS refs numa ida** (`refs: 'pinta,estudio-completo'`) — a segunda alimenta o `studioOwned` do
adapter do Pinta (só muda a copy do sucesso da ponte). Sem rotas `/api/pinta` — logo o gate da
PÁGINA é o único, e ele é `meetsFreeCreationLevel` (`coder`/Construtor(a)) desde 14/08.

**Bloco "Em breve" (`coming_soon`, 08/2026):** `ComingSoonBlock {kind, message?}` em `lib/types.ts`
(+ o union `LessonBlockContent` ganhou também o `CertificateBlock`, que faltava) e o `case` no
`BlockRenderer` do `components/lesson-blocks.tsx` — **obrigatório**: sem ele o `default: return null`
some com o bloco e a aula fica VAZIA, o pior resultado possível (numa aula "em breve" ele é o ÚNICO
bloco que o members serve). O componente é sóbrio (público adulto); o kids tem o seu, com Zappy. O
recado padrão é a const exportada `COMING_SOON_DEFAULT_MESSAGE` (usada quando o autor não escreveu o
dele). **O portão é o members** (esconde os outros blocos + anexos e recusa a conclusão com 409
`LESSON_COMING_SOON`) — aqui é só apresentação. O `complete()` dos DOIS players trata o código novo e
desabilita o botão por `blockedByComingSoon`.

**Trava sequencial das aulas (estilo Duolingo, 06/2026):** `LessonOutlineView.locked` (em
`lib/types.ts`, mirror do members) = aula ainda bloqueada porque uma aula publicada anterior não
foi concluída (curso com `sequential_lock` ON; equipe interna e aula já concluída vêm `false`). Só
estrutural — os DOIS apps (community + community-kids) leem o flag e renderizam o nó/linha travado
não-clicável + gate de `nextHref`; abrir aula travada por URL → **423 `LESSON_LOCKED`** do members,
que cada app trata com uma página "aula bloqueada". O gate confiável é o members (`GetLessonService`).

`HubThreadView` ganhou **`playId`** (sobrevive ao `redactAuthors` — só estrutural; teste em
`tests/hub-redact.test.ts`) e, na Fase 5 (07/2026), **`playsCount?`** (contador de jogadas do link
público) e **`challengeKey?`** (tag do Desafio do mês) — ambos estruturais, sobrevivem à redação.
No Clube (07/2026) ganhou também **`authorAvatarUrl?`/`authorLevel?`** (rosto+aura, só KIDS,
estruturais/NUNCA PII — ver "Full review do Clube dos Criadores"); idem `HubCommentView`.
**Gate de nível do remix (24/07/2026):** ganhou **`studioMeta?`** (`{pro, extensions[]}` — snapshot
das ferramentas do projeto, gravado no publish; estrutural, sobrevive à redação) e os DOIS publish
(`studioPublish`/`studioPublishStandalone` em `routes/studio.ts`) passaram a DERIVAR o metadado do
projeto JÁ saneado (`kind === 'pro'` + ids de `installedExtensions`) e enviá-lo ao hub
(`createShowcaseThreadStudio[Standalone].studioMeta`). É COSMÉTICO (selo "remix a partir do nível X"
no card do Mural do kids) — o gate real é a checagem no clique. Helpers PUROS novos em
`lib/studio-tier.ts`: `StudioRemixRequirement`/`StudioRemixCapability`, `studioRemixCovered(cap, req)`,
`studioTierCoversRemix(tier, req)` (= freeStudio + covered) e `remixRequirementFromSnapshot(snapshot)`
(extrai kind+extensões do snapshot jogável cru — a checagem AUTORITATIVA do clique no kids). Testes em
`tests/studio-tier.test.ts`. ⚠️ O `minJourneyLevelForRemix` (o selo "no nível X") SAIU em 02/10/2026:
as ferramentas vêm dos cursos, não de um nível, e o selo do kids ficou só com o cadeado.

⚠️ **`initialExtensions` é SEMPRE `[]` (08/08).** Nenhuma extensão vem instalada
no projeto novo do Estúdio Completo: a criança abre o painel de Extensões e
instala o que quiser entre as de `allowedExtensions` (o que os cursos liberaram).
Instalar não adianta a paleta: os blocos são os da lista conquistada. ⚠️ O Jogo 2D
vinha instalado e isso MASCARAVA um defeito: a
paleta do Construtor parecia completa ao criar o projeto e perdia as áreas
⚡/🔁 ao reabrir. A curadoria de áreas do studio hoje deriva do NÍVEL e não do que
está instalado, então o campo deixou de influenciar a paleta.
Duas exceções, e nas duas a pessoa ainda escolhe na janela "Novo projeto": a Cena Viva na Faísca e
no Explorador, e o Jogo de Treino para quem só tem essa extensão (o essencial do Realizador e do
adulto, 31/12/2026). O campo só marca o ponto de partida; "Em branco" continua sem extensão.

**Fase 5 (07/2026) — plays/jornada/desafio/arte no shell:**
- **Contador de jogadas:** o `studioPlay.GET` (público) deduplica por **`ip:playId`** (TTL 30min,
  in-process `globalThis`/`Symbol.for`, teto anti-OOM 50k entradas) e só o 1º hit da janela chama o
  hub com `resolveStudioPlay(id, countHit=true)` → `?count=1` (o hub funde o UPDATE no resolve).
  Contador de VAIDADE: best-effort é suficiente; F5/refetch não infla.
- **Jornada:** `hub.myShowcaseStatsReadonly()` (RSC, sem refresh) → `{published, plays}` — a home
  e o /perfil do kids exibem "seus jogos já foram jogados N vezes".
- **Desafio do mês:** `members.getChallengeReadonly()` (React.cache) → `ChallengeMeView`
  (tema global + `entered`); `members.checkChallengeAccessReadonly()` pede as DUAS refs
  (`CLUB_ACCESS_REF='clube-dos-criadores'` + `STUDIO_ACCESS_REF`) numa ida — o kids só liga
  card/checkbox com ambas true (o gate REAL é o do hub). O `studioPublishStandalone` aceita o campo
  `challengeKey` no multipart (formato validado FROUXO na borda; posse+mês são do hub, com drop
  silencioso da tag) e o repassa ao `hub.createShowcaseThreadStudioStandalone`. O shim
  `GET /api/hub/channels/:id/threads` encaminha `?challenge=m:YYYY-MM` (prateleira do Mural).
  **Filtros do Mural (11/09/2026):** o mesmo shim encaminha `?sort=recent|plays` (tipo
  `HubThreadSort`; a ordem padrão é a AUSÊNCIA do parâmetro). Valor fora da lista cai na padrão
  em vez de virar o 400 do hub: um filtro não pode derrubar a página. Teste em
  `tests/hub-thread-sort.test.ts`.
- **Missões Pensa nas oficinas:** slots ligam arte salva a missões de criação e integração
  separadas. O plano aceito usa recursos atuais de quem executa, conforme o contrato funcional.
- **Report dos pais (Lote E):** o handler `childrenStats` repassa os campos novos da view do
  members — `submissionsCount`, `week.submissionsSubmitted` (Estúdio + Pinta, apresentados como
  **entregas**) e `games` (jogos do Mural na semana; `null` = hub
  fora, degrada) — mirrors `ChildWeekStatsView`/`ChildWeekGameView` em `lib/types.ts`
  (`ChildStatsView.week?/games?`; `ChildDashboardView` estende). Os aliases
  `projectsCount`/`projectsSubmitted` permanecem como fallback de rollout para members antigo.
  E o handler novo
  **`parentReportPrefs`** (GET/PUT, clients `getParentReportPrefs`/`setParentReportPrefs` →
  `/members/parents/report-prefs`) é o opt-out do e-mail semanal (`ParentReportPrefsView
  {disabled}`, Zod `ParentReportPrefsBody`) — o shim do KIDS gateia os DOIS métodos com
  `requireParentGateAccountOnly` (tela exclusiva dos pais, como children-stats/payments-my). O **`StudioBlockView`** tem a prop `enableShare?`: ligada, constrói o
`StudioShareAdapter` (descreve via `/api/studio/describe`, publica multipart via `/api/studio/publish`) e o
passa ao `<StudioLesson share>` — o botão "Compartilhar" aparece na Topbar do editor. ⚠️ **A CAPA (data URL
do print/upload) vira Blob via `dataUrlBase64ToBlob` (`lib/data-url.ts`, `atob`), NUNCA `fetch('data:…')`**:
a CSP dos apps (`connect-src 'self' https:`) bloqueia `fetch` de `data:` → "Failed to fetch" no publish
(bug 28/06; vale tb no Estúdio Completo `studio-full-client.tsx`). ⚠️ **Só HABILITA
após a ENTREGA ao professor**: o `StudioBlockView` passa `shareDisabledReason` ao `<StudioLesson>`
(`share && !submitted ? '…envie ao professor primeiro' : undefined`) — o botão aparece desabilitado com
dica até o aluno enviar o projeto, e habilita quando `submitted` vira true. Casa com o backend, que barra
publicar sem entrega (`SHOWCASE_NOT_ELIGIBLE`) — antes dava a tela vermelha ao tentar publicar cedo. ⚠️ **O kids liga SÓ
no bloco da ÚLTIMA aula do projeto** (`enableShare={Boolean(content.showcase?.enabled)}` no
`kids-lesson-blocks`): publicar é fim-de-projeto, então nas aulas intermediárias o botão fica OFF (a criança
não solta o jogo antes de terminar). Isso **substituiu o antigo "Publicar no Mural" da `LessonCelebration`**
(`PublishToMural` REMOVIDO — mesma ação, e o Compartilhar ainda dá descrição editável + link público de
jogar; `LessonCompleteResult.showcase` segue vindo do members mas o kids não o consome mais). A
elegibilidade real é do backend (publish 409 `SHOWCASE_NOT_ELIGIBLE` quando o bloco não é de vitrine). O
post publicado é um **snapshot INDEPENDENTE** do rascunho que a criança continua editando (desde 20/11/2026 compartilhar de novo publica uma versão nova atrás do mesmo link; ver a seção do topo).
**Sincronizar com o enviado (28/06):** o `StudioBlockView` passa **`onCloudSync`** ao `<StudioLesson>` (item
⋯ → "Sincronizar com o enviado", só na aula) → abre um Dialog de confirmação (substitui o editor) → no OK,
`apiGet` da entrega (`…/studio-submission` GET) e `handleRef.current.replaceProject({...project, id: projectId})`
(re-chaveia p/ a chave LOCAL → o autosave grava por cima do rascunho defasado); sem entrega → aviso gentil.
Resolve o caso "terminei em outro PC e aqui puxa o rascunho local antigo".
Quando o publish dá certo, o adapter chama `onPublished` → a prop **`onShared`** do `StudioBlockView`
entrega os links ao kids, que abre a celebração do Zappy (`MuralCelebration`); o `ShareDialog` fecha sem
mostrar a própria tela de sucesso (no Estúdio Completo, sem `onShared`, a telinha padrão do dialog vale).
**Economia de IA:** o adapter ainda passa `presetTitle`/`presetDescription` do `content.showcase.title/
summary` (admin) — com resumo, o `ShareDialog` abre preenchido e NÃO chama a IA (a criança edita se
quiser); em branco (ou no Estúdio Completo, que não passa) → a IA gera o rascunho.

**Jornada do aluno + degrau do curso (06/2026; reforma 2D/3D 07/2026):** `lib/types.ts` tem
`StudentLevelSlug` (**8 slugs**: `noob`→`coder`→`hacker`→`explorer`→`elite`→`architect`→
`champion`→`god`) + `StudentLevelView` (com `remaining` por DEGRAU — `StudentLevelRemaining`, 6
chaves `iniciante-2d`…`avancado-3d` + `any`, mirror do members) — `GamificationMeView.level?` e
`PublicProfileGameView.level?` (OPCIONAIS). E `CourseLevelSlug` + **`CourseTrack`** (`2d`|`3d`) em
`CatalogCourseView`/`MyCourseView`/`CourseDetailView` (`level?`/`track?`).
`JourneyCourseLockView.reason` = `future-tier` | `foundation-first` | **`tier-reward`** (24/07 —
bônus `careerSlot=null` é RECOMPENSA da etapa; regra no core/members, apresentação no kids).
**`CourseMilestonesView {completed, showcased}`** (15/08) em `CatalogCourseView.milestones?` e
`MyCourseView.milestones?` — os dois marcos do ledger SEM cruzar (opcionais, tolerando members
antigo; vitrine adulta vem zerada). Passthrough puro: o kids monta com eles o selo do card
("Publique no Mural" × pronta) e o contador da trilha. ⚠️ **Não é o `progress`**: aquele regride
quando a autora publica uma aula nova, o marco não. **`lib/course-tier.ts`**
é o helper compartilhado dos apps de aluno (`COURSE_TIERS`/`COURSE_TIER_LABELS`/`courseTierOf` —
track ausente → `2d`; o admin NÃO importa daqui, duplicação intencional); o filtro `nivel` do
`use-catalog-filters` usa os degraus de `COURSE_TIERS` (7 desde 14/08, com o `primeiros-passos-2d` na frente; só o KIDS usa a divisão — o filtro `nivel` do adulto não tem UI hoje). **`lib/studio-tier.ts`**: `resolveStudioTier` mapeia os 8
ranks → MODO do Estúdio Completo (`freeStudio` a partir do Construtor; **Ponte abre no
`champion`/Gênio** e o Pro abre somente no `god`/Lenda + equipe; desconhecido→noob; remodelo 26/07 —
Mestre/Arquiteto ficaram só-Blocos). Os BLOCOS e as EXTENSÕES não vêm do rank: são os conquistados
nos cursos (sem reserva desde 02/10/2026, ver "Paleta do Estúdio pelo CURRÍCULO"), e o tier bloqueia
projetos antigos ou importados que dependam de uma extensão que os cursos ainda não deram. A matriz completa e o runtime remoto das aulas
estão em `docs/jornada-do-criador.md`. Tudo
passthrough (os clients não mapeiam) — a APRESENTAÇÃO (aura/insígnia/chip) vive no community-kids;
aqui é só o tipo.

**Paleta do Estúdio pelo CURRÍCULO (08/2026; sem reserva desde 02/10/2026):**
`resolveStudioTier(levelSlug, role, unlocks?)` recebe os blocos que a criança conquistou nos cursos
(+ extensões derivadas), e eles são a paleta INTEIRA dela: `allowBlocks` sempre presente para a
criança (pode vir vazio) e o campo novo **`hasPalette`** diz se há bloco. ⭐ Decisão da dona: sem
curso concluído, sem blocos (o Estúdio livre mostra o recado de concluir um curso). A reserva que
existia até então (o Kit essencial do Construtor e o perfil do nível para os outros) SAIU, junto
com o `EXTENSIONS_BY_PROFILE`. ⚠️⚠️ O Estúdio lê `allowBlocks: []` como "sem restrição", então
quem não tem paleta NÃO pode chegar ao editor: a porta é a página (`studioGate` do kids).
⚠️ A **EQUIPE ignora o currículo** (passe livre p/ conferir o Estúdio inteiro). **Régua única:**
`earnedStudioTier(level, role, blocks)` (`server/studio-unlocks.ts`) é o que a página do Estúdio,
o Mural, o Zappy e o Pensa usam; o Zappy e o Pensa NÃO cortam mais pelo nível do posto quando há
lista (só a equipe, sem lista, usa o nível). Falha ao buscar os blocos é "indisponível" (503 no
Zappy, recado de tente de novo no kids), nunca "sem blocos". Client `getStudioUnlocksReadonly()`
(`GET /members/studio/unlocks`, Server Components) e `getStudioUnlocks()` (a mesma leitura COM
refresh, para Route Handlers: o Zappy a busca em PARALELO com posse e rank) + tipo
`StudioUnlocksView`.
**Full review do mesmo dia (02/10/2026), o que ficou de contrato:**
- O `hasPalette` do `earnedStudioTier` só conta blocos que o `SERVER_BLOCK_CATALOG` CONHECE: um
  currículo antigo só com ids que saíram do Studio abriria o editor com a caixa vazia. A lista
  (`allowBlocks`) segue como veio. O `resolveStudioTier` (lib, sem catálogo) conta o tamanho.
- O manual de uma extensão entra no prompt do Zappy quando ALGUM bloco dela foi conquistado, mas o
  TRECHO (`textChunks`) que cita pelo rótulo um bloco ainda não conquistado sai inteiro
  (`citesForbiddenBlock`; rótulos com menos de 8 letras não contam). A redação de ids `sz_*` não
  alcança nome em prosa. Limite registrado: nome de helper do runtime (`drawTileMap`) não é rótulo e
  segue no texto.
- **Decisão: no modo Pro o Zappy continua filtrado pelos blocos conquistados.** O projeto Pro é
  código (Vite), sem blocos nem extensões, então o catálogo e os manuais quase não pesam ali; a
  checagem de EXTENSÃO é que não vale para `kind: 'pro'` (o projeto é liberado pelo `tier.pro`).
- **Decisão: `/estudio/pro/[id]` só checa `tier.pro`**: uma Lenda com zero blocos o abre. É
  inalcançável na prática (a Lenda concluiu e publicou a jornada inteira, e em produção todo curso
  tem a lista) e o modo Pro não usa a paleta.
- `StudioTier.rewardId`/`blockProfileId` SAÍRAM (metadado morto; o core segue com eles). ⚠️ A derivação bloco→extensão e bloco→gaveta
vive em **`server/studio-unlocks.ts`** (`extensionsForBlocks`/`drawersForBlocks`), NÃO no
`lib/studio-tier.ts`: ela importa o `SERVER_BLOCK_CATALOG` inteiro e o studio-tier é consumido por
componentes de CLIENTE (checagem de remix no Mural) — arrastar o catálogo p/ o bundle do navegador
seria caro. Quem resolve é a página (Server Component), que passa o resultado pronto.

⚠️⚠️ **A gaveta é chaveada pelo `palettePath` INTEIRO, NUNCA pela folha (14/08).** `StudioDrawer`/
`StudioDrawerSnapshot` são `{key, family, label, …}`: `key` = caminho inteiro (identidade), `family`
= `palettePath[0]` (a categoria de topo que a criança lê na paleta) e `label` = o resto. Medido no
catálogo real (1467 blocos): **12 nomes de folha se repetem em famílias diferentes**, cobrindo 176
blocos — `🔊 Som` existe em QUATRO (Jogo 2D, 2D Avançado, Jogo 3D, 3D Avançado), `🎨 Aparência` e
`🔤 Texto` em três. Com `at(-1)` as quatro viravam UMA gaveta com a contagem somada, e a criança que
abrisse o Jogo 3D veria a gaveta do Jogo 2D "crescer" em vez de ganhar uma caixa nova. O caminho
inteiro também preserva o segmento do meio dos kits (`Jogo 2D Avançado › 🧙 Kit RPG › 💬 NPCs`).
`groupDrawersByFamily` é o agrupamento que o perfil do kids consome. ⚠️ `extensionsForBlocks` NÃO
mudou: ele usa `entry.extension` (prefixo do tipo), ortogonal ao `palettePath`. Regressão travada em
`tests/studio-unlocks.test.ts` com um par REAL de blocos homônimos.

**Gamificação (06/2026):** tipos em `lib/types.ts` (`GamificationDelta`/`GamificationMeView`/
`LessonCompleteResult`/`BadgeSlug` — mirror das views do members; `QuizAttemptResultView.gamification?`),
client `members.getGamification()` + variante **`getGamificationReadonly()`** (Server Components —
mesmo padrão do `getMeReadonly`: sem refresh/escrita de cookie, 401 → widget some; ambos mandam
SEMPRE `?audience=<a do app>` — **a gamificação inteira é segregada por vitrine**, XP/streak/
badges/ranking kids e adult não se misturam; `{withRanking}` soma `?ranking=true`) e handler
passthrough `shell.routes.gamificationMe` (`GET /api/members/gamification/me`). `markLessonComplete`/
`submitQuizAttempt` agora são TIPADOS (a resposta carrega o delta `gamification` — aditivo; o
community adulto ignora, a vitrine v1 é o kids). `GamificationMeView.streak` ganhou
`freezesAvailable?`/`onVacation?`/`vacationUntil?` e `coins?:{balance}` (todos OPCIONAIS p/ tolerar
members antigo). **Passe livre da EQUIPE (06/2026):** o contrato ganhou a flag `unlimited`/
`balanceUnlimited` (em `coins`, `AvatarStateView`/`RoomEditorView`, `AvatarPurchaseResult`/
`RoomBuyResult`/`StreakFreezeResult`) — quando o ator é equipe (superadmin/admin/staff), o members
reporta moedas VIRTUAIS ilimitadas (saldo real 0) e a UI kids mostra ∞; as compras voltam grátis
(`unlimited:true`). Só estrutural — o gate é do members (`docs/gamificacao.md` §4).

**Expansão Zappy + avatar/quarto/missões/ligas (06/2026 — 6 fases):** o shell virou o BFF de TODA a
gamificação kids. Tipos novos em `lib/types.ts` (mirror das views do members): `MissionView`/
`MissionsMeView`/`MissionClaimResult`, `StreakFreezeResult`/`VacationResult`, `LeagueEntryView`/
`LeagueMeView`, `AvatarConfigInput`/`AvatarPartView`/`AvatarStateView`/`AvatarPurchaseResult`/
`AvatarEquipResult`, `RoomPlacedItem`/`RoomStateView`/`RoomItemView`/`RoomThemeView`/`RoomEditorView`/
`RoomBuyResult`, `PublicProfileIdentity`/`PublicProfileGameView`/`PublicProfileDTO`. Todos seguem o
padrão "view larga/forward-compat" (campos opcionais, `layer`/`category` como `string`) p/ tolerar
catálogo novo no members sem rebuild do shell.

Clients (`server/clients.ts`, sempre `?audience=<a do app>`) + variantes **`*Readonly()`** (RSC,
memoizadas por request via `React.cache()` — dedup layout×página, sem refresh de cookie):
- **Missões:** `getMissions()`/`getMissionsReadonly()` (`GET /members/gamification/missions/me`) +
  `claimMission(slug)` (`POST …/missions/:slug/claim` — idempotente; o members revalida a conclusão).
  ⚠️ **Reforma 07/2026:** `MissionsMeView` ganhou `monthly: MissionView[]` (cadência MENSAL) e
  `MissionView.cadence` virou `'daily'|'weekly'|'monthly'` — mirror do members. Passthrough puro (o
  BFF não mapeia); a cadência/gating/marcos vivem no members (ver o CLAUDE.md de lá §Missões). Só
  ESTRUTURAL aqui, sem lógica nova.
- **Proteção de sequência:** `setVacation(from,to)` (`POST …/vacation` — janela de férias; `null/null`
  limpa). A compra de protetor (`buyStreakFreeze`) saiu em 28/11/2026 (ver o topo).
- **Liga semanal:** `getLeagueReadonly()` (`GET …/league/me`). **Board ENRIQUECIDO na vitrine kids
  (07/2026):** `LeagueEntryView` ganhou `photoUrl?`/`levelSlug?`/`firstName?`/`profileId?` (mirror do
  members) — o members hidrata rosto+nível+1º nome de cada colega; `profileId` só p/ perfil PÚBLICO
  (opt-in) → link p/ `/crianca/[id]` (mesma decisão do Clube/Mural). Passthrough puro (sem lógica no BFF).
- **Avatar 3D (configurador por categorias):** `getAvatar()`/`getAvatarReadonly()` (`GET /members/avatar`
  — `AvatarStateView` ganhou `equipped` como `slots` cat→`{asset,color?}` + `palettes`/`hideGroups`/
  `removable`/`photoUrl`) + `buyAvatarPart(id)` (`POST …/parts/:id/buy`, idempotente, 402 sem saldo) +
  `equipAvatar(config)` (`PUT /members/avatar` — `AvatarConfigInput.slots`; o members é ESTRITO: peça
  grátis OU possuída + cor ∈ paleta) + **`setAvatarPhoto(url)`** (`PUT /members/avatar/photo`). O handler
  **`avatarSnapshot`** (`POST /api/members/avatar/snapshot`, multipart, FORA do matcher — `requireUploadSession`
  PERMITE sessão de perfil, ≠ do `/me/avatar`) sobe o PNG do canvas 3D → `optimizeAndStoreAvatar(file, profileId,
  'avatar3d')` (namespace próprio p/ não colidir com a foto de perfil) → `members.setAvatarPhoto(url)` →
  `removeStaleAvatars(.., 'avatar3d')`. `optimizeAndStoreAvatar`/`removeStaleAvatars` ganharam o param
  `namespace` (default `avatars`). Zod `AvatarConfigSchema` = `slots` `{asset,color?}` (só forma; posse/
  categoria/paleta é portão do members). `PublicProfileGameView.avatar` virou `slots` + ganhou `avatarPhotoUrl`.
- **Quarto virtual:** `getRoom()`/`getRoomReadonly()` (`GET /members/room` — `RoomEditorView` agora
  com `floors`/`lightings` além de `items`/`themes`) + `saveRoom(state)` (`PUT /members/room` —
  last-write-wins, o members canonicaliza contra o inventário/paleta) + `buyRoomItem(id)`
  (`POST /members/room/items/:id/buy` — item/tema/piso/luz pago, idempotente, 402/404/400). ⚠️ O
  `RoomStateSchema` (Zod) e os tipos (`RoomPlacedItem.rot`, `RoomStateView.wallColors/floor/lighting`)
  foram alargados p/ os campos novos do quarto 3D — `rot` é UNIÃO de literais 0|1|2|3 (não `z.number`)
  p/ casar o tipo. **Superfícies (24/07):** `RoomPlacedItem`/`RoomStateSchema` ganharam
  `on?` (itemId do pai) + `slot?` — só FORMA; pai/nicho/posse é portão do members
  (`canonicalizeRoomState`). O renderer 3D vive no community-kids (visual); aqui é só o BFF.
- **Perfil público de OUTRA criança:** `getPublicProfileIdentity(profileId)` (auth S2S → nome + flag
  `publicProfileEnabled`, nunca PII) + `getPublicProfile(profileId)` (members → xp/ranking/conquistas/
  avatar/quarto SEM identidade). O BFF junta os dois no `PublicProfileDTO` p/ a página `/crianca/[id]`;
  o perfil público VIVO é o portão (404 se os pais desligarem) — não confiar em snapshot velho.

Handlers (`createShellRoutes`, espalhados no `index.ts` como `routes.*`): `gamificationMe`,
`missionsGet`/`missionClaim`, `streakFreezeBuy`/`vacationSet` (Zod `VacationSchema`), `avatarGet`/
`avatarBuy`/`avatarEquip` (Zod `AvatarConfigSchema` — só forma; posse/categoria/paleta é portão do
members) + **`avatarSnapshot`** (multipart, FORA do matcher — sobe o PNG p/ o R2 e chama `setAvatarPhoto`),
`roomGet`/`roomSave`/`roomBuy` (Zod `RoomStateSchema`), **`studioActivityDay`** (`POST /api/studio/activity`
— beacon SEM corpo de "criou no Estúdio hoje"; client `members.recordStudioActivityDay()` → `POST
/members/gamification/activity`; o members dá 10 XP/dia que MOVE o streak, gated por posse do Estúdio,
1×/dia — âncora de quem já terminou os cursos e só cria) e `childrenStats` (área dos pais: junta
identidade dos perfis do auth com os stats por perfil do members; gateado por
`requireParentGateAccountOnly` no shim do KIDS) e `familyAvatars` (21/11/2026: a foto do avatar 3D
de cada filho da conta, `{ avatars: { [profileId]: photoUrl | null } }`, para o menu da área dos
pais; os ids saem de `profiles.list()`, nunca do pedido; mesmo portão no shim
`/api/parents/avatares`). Toda escrita passa por `requireWritableSession`
(`readonly` bloqueia; `write` libera o fluxo normal); ids de path validados como UUID na borda.

**Privacidade — `authorProfileId` (perfil público, 06/2026):** o `redactAuthors` (`lib/hub-redact`)
continua zerando o `authorId` cru de TERCEIROS, MAS quando o autor é PÚBLICO (`authorPublic` —
opt-in dos pais, snapshot no hub) expõe um **`authorProfileId`** (o id do perfil) como ALVO do link
p/ `/crianca/[id]`, preservando o `authorDisplayName`. Perfil não público → sem `authorProfileId`
(o fórum cai em "Colega"; o Mural mostra o nome sem link). É só estrutural e sobrevive à redação;
o portão VIVO é o próprio perfil público (404 se desligarem depois). Cobertura em
`tests/hub-redact.test.ts`. **No Clube kids (07/2026) o 3º arg `revealNames` preserva o 1º nome de
TODOS os autores (não só dos públicos) e o BFF anexa rosto+aura em lote — ver "Full review do Clube
dos Criadores".**

> **Fonte da verdade da gamificação** (valores exatos de XP/moedas/marcos, catálogos de avatar/quarto/
> missões, regras de streak/freeze/férias/ligas, modelo de dados e gotchas): **`../../docs/gamificacao.md`**.
> Os tipos/clients/handlers daqui são só o mirror do BFF — qualquer mudança de contrato começa no members
> e se reflete nesse doc.

**Minhas assinaturas (07/2026):** client payments ganhou `listMySubscriptions()`
(`GET /payments/my/subscriptions`) + `cancelMySubscription(id)` (`DELETE …/:id` — o acesso segue
até o fim do ciclo pago + carência); handlers `paymentsMySubscriptions` (GET) e
`paymentsMySubscriptionCancel` (DELETE, `requireWritableSession` + UUID na borda). Tipos
`MySubscriptionView` + `SUBSCRIPTION_STATUS_LABELS` + helper `nextChargeDate(sub)` (próxima
cobrança DERIVADA: última cobrança ?? criação + intervalo; null fora de ACTIVE) em `lib/types.ts`.
O community monta a seção em `/compras`; o kids gateia os DOIS shims com
`requireParentGateAccountOnly` (área dos pais).

**Embaixador da Bolsa (auto-cadastro do responsável, 09/2026):** client members ganhou
`getAmbassadorEnrollment()` (`GET /referrals/me/ambassador`) + `enrollAmbassador()` (POST) —
rotas JWT "me" do referrals via gateway (o gateway injeta a identidade; o serviço faz
get-or-create/LINK pela conta). Handler `ambassadorMe` (`routes.ambassadorMe.GET/POST`; o POST
passa por `requireWritableSession`). Tipo `AmbassadorEnrollmentView` em `lib/types.ts`
(`{enrolled, ambassador?: {code, status, pageUrl, shareUrl, pixKeySet}, stats?, bonus?: {counts +
amountCents — o VALOR do bônus vigente, a copy do app nunca o hardcoda}, created?, emailPending?,
linkEmailSent?}` — URLs ABSOLUTAS, o app não conhece a base do funil; `created` só no POST: true =
o e-mail do link saiu. ⚠️ **`emailPending`**: o e-mail já é de um embaixador e a plataforma não
verifica e-mail, então o referrals NÃO vincula — o magic-link vai para a caixa do dono e a resposta
vem SEM links; o app precisa ter estado próprio p/ isso, senão vira "não cadastrado" mudo).
O kids embrulha o shim com `requireParentGateAccountOnly` (tela exclusiva dos pais).
**Presente Kids e adulto (20/10/2026):** a view ganhou `ambassador.shareUrls?: AmbassadorShareUrls`
(`{ kids, adult }`, tipo do `@sistemazero/core/referrals`); o `shareUrl` fica (é o Kids) para
tolerar referrals antigo, e quem renderiza cai nele quando `shareUrls` falta. O handler repassa o
corpo inteiro (teste `tests/ambassador-me-route.test.ts`). O community adulto agora monta a seção
"Embaixador" em Meu perfil: lê no servidor com `getAmbassadorEnrollmentReadonly()` (sem refresh
nem cookie, só na sessão da própria conta) e escreve pelo shim `api/embaixador`, embrulhado com
`requireOwnAdultAccount` (sem perfil nem claim Kids; GET e POST recusam QUALQUER sessão de suporte,
até no modo escrita, porque o `pageUrl` é a capability-URL que troca a chave Pix).
`hub.getSpaceReadonly(slug)` (RSC, sem refresh) é a leitura do espaço que o cabeçalho do Mural
adulto usa para esconder "Publicar um jogo meu" do visitante (`canInteract: false`).

**Quota compartilhada de IA:** `consumeAiQuota` em server/ai-quota.ts continua servindo
studio-describe e os consumidores existentes. Descrição do Mural recusada permite escrita
manual com indicação da quota. O Pensa usa reservas e claims duráveis em Members para
pensa-planning/pensa-help, com contadores próprios e orçamento externo; não passa pelo
antigo chat SSE nem gera artefatos documentais. Ver a seção funcional acima.

**Perfis estilo Netflix (PR5, kids):** o shell expõe o **client de perfis**
(`createProfilesClient` em `server/clients.ts` → `/auth/profiles*` no auth) e os **route
handlers** `profilesList`/`profileCreate`/`profileUpdate`/`profileArchive`/`profileSelect`/
`profileExit` (em `createShellRoutes`; o `CreateProfileBody` Zod aceita
`publicProfileEnabled?` desde 08/2026 — o pai decide o perfil público JÁ na criação, tutorial
de 1º acesso do kids; o auth aplica no create, parent-only por construção; ⚠️ o `profileAvatar` — upload de FOTO de perfil — foi
REMOVIDO 24/07: a imagem da criança vem só do snapshot do avatar 3D via `avatarSnapshot` +
allowlist `AVATAR_PHOTO_URL_PREFIXES` no members). `select`/`exit` EMITEM tokens novos
e o handler TROCA os cookies (igual ao exchange de impersonação): `select` = entrar/trocar de
perfil (1 clique, sem PIN); `exit` = voltar à área dos pais (gateado pela senha do responsável
no auth). **`exit` REVOGA o refresh da sessão de perfil deixada** (full review F3): captura o
refresh ATUAL antes de trocar os cookies e chama `gateway.logoutRequest`; a revogação da família
anterior precisa confirmar antes de instalar a nova sessão. A família NOVA da conta não é tocada
(família distinta), mas nenhum sucessor concorrente da família antiga fica vivo. Mudança de modo
usa só um access novo; `refresh.ts` resolve primeiro a cadeia de sucessores e serializa
refresh/mode/logout pelo token CANÔNICO (entrada pendente atrás do lock nunca é aguardada, para não
criar deadlock). `select`/`exit` usam `gatewayFetchWithRefreshProof`: o corpo leva esse mesmo refresh
canônico; se o access expirou, libera o lock, rotaciona e remonta a chamada com o sucessor. O Auth
propaga o deadline absoluto da família de suporte para que a troca de perfil não renove as 2h.
O logout só limpa os cookies após o auth confirmar a
revogação da família; indisponibilidade responde 503 e mantém o banner/sessão visíveis para retry.
A claim **`pfl`** do JWT é lida por `parseProfileClaim` (`lib/act.ts`, pura/testada) →
`SessionUser.activeProfile` (`{accountId, name}`). O **proxy** ganhou `requireProfileSelectPath`
(opcional, só o kids usa): conta logada SEM `pfl` na área de aprender → redireciona p/ a grade
(ex.: `/perfis`); a própria rota é isenta.

**Recados (conversas com o professor — canal de retorno, 07/2026):** o shell é o BFF do
"Recados" do aluno (o kids renderiza em `/recados`). Client members (`server/clients.ts`,
`?audience`): `listTeacherThreads`/`listTeacherThreadsReadonly` (caixa), `getTeacherThreadsUnread`/
`getTeacherThreadsUnreadReadonly` (badge do sino — resposta `{count}`), `getTeacherThread(id)`,
`postTeacherMessage(id, body)` (resposta do aluno — corpo `{body}`), `markTeacherThreadRead(id)`.
Handlers em `createShellRoutes` → `routes.teacherThreads{List,Unread}`/`teacherThread{Get,Reply,Read}`
(`/api/members/teacher-threads*`): GET livres (impersonação PODE ler), `Reply`/`Read` gateados por
`requireWritableSession` (modo `readonly` da impersonação) + id validado UUID + Zod `TeacherReplyBody` (≤1000).
Tipos mirror em `lib/types.ts` (`TeacherThread{,Summary}View`/`TeacherMessageView`/
`TeacherThreadContext`/`TeacherMessageRole`). O aluno só RESPONDE (não inicia); o texto renderiza
PLAIN (React escapa — sem markdown de UGC). Contrato do members: ver `../members/CLAUDE.md`
§Conversas com o professor.

## "Guardado na sua conta" — BFF das criações (18/08/2026)

**Versão do documento (06/09/2026):** reserva aceita `formatVersion` opcional,
inteiro 1..65535 sem coerção; ausência continua compatível com clientes legados.
DELETE também encaminha `maxFormatVersion` opcional (inteiro 1..65535, sem coerção,
ausência significa cliente legado 1). Recusa de versão não agenda limpeza R2.
Encaminhar ao members sem confundir com `baseRevision`. `CREATION_CLIENT_OUTDATED`
409 e `details.requiredVersion` atravessam o BFF, sem assinar PUT. Resumo pode trazer
`formatVersion`; tipo opcional permite transição com servidores antigos. Backend
com migration 0075 e guard completo deve preceder escritores de formatos novos.
O ticket também confirma `formatVersion` (07/09): conferir igualdade com a pedida
ANTES de qualquer `presignPut` e encaminhar a confirmação ao cliente. Ausência no
upstream confirma só 1; null/texto/divergência retorna 503 `UPSTREAM_INCOMPATIBLE`.
Não ecoar a versão pedida como se tivesse sido aceita por um Members antigo.

⚠️ A `Tool` da rota (`z.enum(['studio', 'pinta', 'molda'])`) e o `CreationToolView` de
`lib/types.ts` são ESPELHOS de `CREATION_TOOLS` do members (`molda` = a oficina 3D, 04/09/2026):
ferramenta nova entra nos dois, senão o BFF responde 400 antes de o members ser consultado
(`community-kids/tests/molda-conformance.test.ts` trava o lockstep). O resto da rota é genérico
por `:tool`.

`src/routes/creations.ts` (`shell.routes.creationsList/UploadUrl/Commit/DownloadUrl/Delete`), molde
de `routes/hub.ts` (anexos): o members guarda o ÍNDICE (`/members/creations/*`) e AQUI só se assina
o R2 UGC privado — `creationsUploadUrl` chama `members.reserveCreationUpload` (posse + quota +
revisão) e devolve `r2PresignPutUgc` da chave `creations/<perfil>/<tool>/<item>/<rev>.json.gz` com
**Content-Length e Content-Type (`application/gzip`) ASSINADOS** (TTL 600 s); `creationsCommit`
manda `{revision, uploadedParts?}` (bytes/meta são os da reserva), apaga DEPOIS da resposta
(`after()` do Next; `deferCleanup`) e best-effort tudo o que a revisão soltou (`releasedStorageKeys`
do members — manifesto anterior + partes não referenciadas — em LOTE por `r2DeleteObjectsUgc`;
`previousStorageKey` como fallback) e responde só `{item}`; `creationsDownloadUrl` assina o GET da
revisão corrente (TTL 300 s) e um GET por PARTE (`parts: [{hash, bytes, url}]`, TTL 600 s).
**Partes (19/08/2026):** a reserva aceita `parts: [{hash, bytes?}]` (≤128, hash `[a-f0-9]{64}`),
pré-confere o total declarado (> 40 MB → 409 de quota sem ir ao members) e assina um PUT por parte
FALTANTE que o members devolve (`parts: [{hash, bytes, uploadUrl}]`, Content-Length da parte);
antes do commit com `uploadedParts`, HEAD best-effort no R2 (`r2HeadObjectUgc`, 8 em paralelo, na
chave `creationPartStorageKey(perfil, tool, item, hash, revisão do commit)` de
`@sistemazero/core/creations` — a MESMA função do members): 404 definitivo → 409
`CREATION_PART_MISSING {details.hashes}` SEM chamar o members; erro de HEAD ≠ 404 segue. Partes
declaradas mas members SEM `parts` na resposta (members anterior ao protocolo, janela de
deploy/rollback — o DTO dele descarta campos desconhecidos) → 503 `UPSTREAM_INCOMPATIBLE`
(retentável), nunca um ticket sem as faltantes. `r2DeleteObjectsUgc`: lote de até 1000; se o
`DeleteObjects` falhar (checksum SDK×R2) ou recusar chaves, apaga as que faltaram uma a uma
(`DeleteObject`) e avisa uma vez (`createR2UgcObjectStore` recebe o cliente de produção ou o
cliente falso do teste em `tests/r2-delete-objects.test.ts`). O apagar é agendado por `deps.defer` (default `after()` do Next
com fallback; `tests/creations-routes-after.test.ts` prova "responde, depois apaga"). 409 do members apaga SÓ o manifesto recusado (as partes podem estar em outra reserva em
voo). A lixeira apaga em lote `storageKeys` (manifesto + partes). Nome (120) e kind (40) são
CORTADOS (por caractere, não por UTF-16: emoji na borda não vira meio par), não recusados (o
Estúdio aceita 200; um 400 deixava o jogo sem subir para sempre) e a miniatura acima de 12 k é
descartada; `bytes` acima de 40 MB responde 409 `CREATION_QUOTA_EXCEEDED` "grande demais" (a MESMA
resposta do members — um 400 genérico virava "vou tentar de novo" para uma condição permanente);
`baseRevision` (revisão-base do aparelho) passa direto para o members (409 `CREATION_STALE_BASE`
quando outro aparelho subiu antes). `creationsDelete` apaga do R2 o blob que a lixeira soltou
(`storageKey` do members) e responde só `{deleted}`. Um 200 SEM corpo do members vira 502 (o
cliente lia `{ok:true}` como ticket → `fetch(undefined)`). Sessão de suporte em `readonly` bloqueia
as escritas; `write` segue os mesmos gates normais. `x-sz-viewer` SEM sessão de perfil não é mismatch (só sessão de OUTRO perfil). **`x-sz-viewer`**: o cliente manda o perfil que enfileirou
a chamada; se a sessão já é de OUTRO perfil (irmão que entrou no meio de um upload em voo), TODAS
as rotas respondem 409 `VIEWER_MISMATCH` — nem o jogo do A entra no índice do B, nem a lista do B
desce para o IndexedDB do A. Clients em `server/clients.ts` (`listCreations`,
`reserveCreationUpload` (com `parts`), `commitCreationUpload` (com `uploadedParts`),
`getCreationDownload`, `deleteCreation`); views em `lib/types.ts` (`Creation*View`,
`CreationPartTicketView`, `CreationCommitResultView.releasedStorageKeys`,
`CreationDeleteResultView.storageKeys`). O blob nunca toca o Next nem o gateway. Testes:
`tests/creations-routes.test.ts` (R2 falso com `head`/`deleteObjects`). Design:
`docs/plans/2026-08-18-guardar-na-conta-design.md`.

**Limpeza na exclusão de conta (19/08/2026):** `routes/creation-cleanup.ts` expõe o worker
`POST /api/internal/creation-cleanups`, autenticado por bearer comparado em tempo constante
(`CREATION_CLEANUP_CRON_SECRET`). Ele reivindica até 25 jobs no Members via gateway HMAC, apaga
cada prefixo do R2 UGC relendo a primeira página até confirmar vazio e confirma/falha o job. A
rota fica fora do proxy de sessão/anti-CSRF e deve ser acionada pelo scheduler a cada 5 min; a
fila só libera o job após o TTL do PUT + margem. Produção do kids falha no boot sem o segredo.
Desde o lote V2 da virada, a limpeza da conta também apaga as pastas canônicas (ver a seção no
topo).

## Bloco de aula do PINTA (`pinta`, 15/08/2026)

O irmão do bloco `studio`, para DESENHO. `PintaBlockView`
(`components/pinta/pinta-block.tsx`, wired no `lesson-blocks.tsx`) monta o
`<PintaLesson>` de `@sistemazero/pinta/lesson` (import dinâmico no effect — IndexedDB/canvas
não existem no SSR), com "Enviar meu desenho" (recado opcional), **"Baixar o desenho"**
(`.pinta.json` de UM asset — o mesmo envelope que a galeria do Pinta restaura, então a criança
importa lá sem ponte nova), Expandir e o selo "A equipe já viu o seu desenho.".

- ⭐ **O rascunho É o armazenamento injetado.** Diferente do Estúdio (store local próprio +
  seed por prop), aqui o `<PintaLesson>` recebe `createPintaPersistence({namespace})` — um banco
  PRÓPRIO por **bloco + perfil** (`aula-<blockId>-<viewerId>`) — e a regra "o que já está
  guardado vence o desenho inicial" mora dentro do pacote. Por isso o rascunho não aparece na
  ordem de seed daqui: só decidimos qual desenho oferecer como INICIAL quando o armazenamento
  está vazio, e aí a ordem é **entrega → cadeia → desenho do professor**, cada passo lazy e
  best-effort (falha de rede cai no próximo). A regra é PURA (`lib/pinta-seed.ts`
  `resolvePintaSeed`, testada em `tests/pinta-seed.test.ts`) — o componente só liga os fios;
  três ramos dentro de um `useEffect` é o tipo de coisa que regride sem ninguém ver.
- **Cadeia entre aulas (`content.chain`):** com o bloco em cadeia e sem entrega NESTA aula, o
  editor abre com o desenho que a criança entregou na aula anterior —
  `GET …/pinta-carryover` (handler `pintaCarryover`, client
  `members.getPintaCarryover`). ⚠️ A ENTREGA vence a cadeia: se ela já enviou aqui, retomar do
  desenho anterior apagaria o trabalho desta aula. ⚠️ Quem garante que o desenho carregado ENCAIXA
  no bloco é a AUTORIA (o members recusa cadeia com tipos misturados, 409
  `PINTA_CHAIN_TYPE_MISMATCH`) — aqui não há conversão nem checagem de tipo.
- ⚠️ **Sem o namespace próprio o desenho da aula cairia na galeria PESSOAL da criança**, e o
  `setPintaStorageNamespace` global viraria variável compartilhada entre a página do Pinta e a
  aula.
- ⚠️ **`handle.save()` ANTES de `getAsset()`** no envio: o autosave do Pinta é debounced e sem
  isso o professor receberia a versão de um segundo atrás, sem os últimos traços.
- ⚠️ O efeito de carga roda **uma vez por bloco** (`biome-ignore` explícito): re-executar com o
  desenho inicial/estado da entrega nas deps re-hidrataria por cima do que a criança desenha.
- Handlers `pintaSubmit`/`pintaSubmissionGet` (`POST|GET
  /api/members/lessons/:lessonId/blocks/:blockId/pinta-submission`); clients
  `members.submitPintaAsset`/`getOwnPintaSubmission`. Tipos `PintaBlock`/`PintaStateView`
  (= `StudioStateView`)/`PintaSubmissionResultView`/`OwnPintaSubmissionView`; `LessonBlockView`
  ganhou **`pintaState`** em campo próprio (os dois blocos coexistem numa aula).
- ⚠️ **O community ADULTO também compila o pacote**: o renderizador de blocos é compartilhado,
  então o app dele precisa de `transpilePackages: ['@sistemazero/pinta']` + o par
  `@import`/`@source` no globals.css (sem o `@import` os tokens `--color-pin-*` não existem e o
  editor sai sem cor). Idem o admin. Os `railway.json` dos TRÊS e o `ci.yml` listam
  `packages/pinta/**` como gatilho.

## GIF animado no anexo do hub (22/08/2026)

O Pinta passou a exportar a animação da criança em GIF, e o pedido dela foi poder **postar isso no
Clube dos Criadores** — como anexo de uma publicação, igual a qualquer imagem. O anexo de imagem do
hub barrava `image/gif` de propósito: o upload re-encoda tudo para WebP, e WebP a partir de um GIF
fica só com o PRIMEIRO quadro — a animação sumiria em silêncio, com toast de sucesso.

⚠️⚠️ **O MURAL NÃO ENTRA NISTO, e o código reflete a separação.** O Mural é a vitrine dos JOGOS
publicados pelo Estúdio (`hubShowcase` + os dois `studioPublish`), e a capa de lá é uma imagem
PARADA: os três caminhos continuam validando por `UGC_IMAGE_INPUT_MIME`, que segue **sem** gif. O
GIF entrou só no `hubUploadImage`, que é o anexo de POST — Clube, comentários, fórum adulto.

⭐ **A saída não foi afrouxar o re-encode, foi dar um ramo próprio.** `optimizeAnimatedGif`
(`server/image-optimizer.ts`) roda o sharp em modo `animated` e emite `.gif()`: os quadros
sobrevivem E o arquivo que vai ao R2 continua sendo o que o sharp EMITIU, nunca os bytes de quem
enviou. O `hubUploadImage` escolhe o ramo pelo MIME; o resto da rota não mudou.

- **`UGC_IMAGE_INPUT_MIME` continua SEM gif**, e isso é contrato: quem usa esse conjunto para
  decidir "posso aceitar esta imagem parada?" (a capa de jogo do `routes/studio.ts`) segue
  recusando GIF de propósito. Quem quer os dois usa **`isUgcImageInput`**; o animado tem conjunto
  próprio (`UGC_ANIMATED_IMAGE_MIME`).
- ⚠️ **`limitInputPixels` limita UM quadro** (largura × `pageHeight`), não o total: muitos quadros
  pequenos somariam um decode enorme na réplica ÚNICA. Daí o teto de quadros (`MAX_GIF_FRAMES`
  300) E o teto do produto total — os mesmos que a marca d'água já tinha.
- ⚠️ **Sem `.rotate()` no ramo animado**: EXIF não existe em GIF, e o auto-rotate giraria a TIRA
  inteira de quadros como se fosse uma imagem só.
- O resto da cadeia já estava pronto: `UGC_MIME_BY_KIND.image` já listava `image/gif` (exibição),
  `classifyMime` já o classificava como `image`, o `attachment-list` usa `<img>` cru (não
  `next/image`, que congelaria) e o `watermarkImage` já sabia carimbar animado quadro a quadro.
  Faltava só a ENTRADA — e o `HUB_UPLOAD_ACCEPT`, senão a criança nem consegue escolher o arquivo.
- ⚠️ Vale para os DOIS apps (o member-shell é compartilhado): a comunidade adulta também passou a
  aceitar GIF no anexo.
- ⭐ **A escolha do otimizador é `optimizeUgcImage(bytes, mime)`, não um `if` no handler.** Ela é a
  regra que a feature inteira existe para garantir, e solta dentro do `hubUploadImage` (que precisa
  de sessão, R2 e do hub para rodar) ficava sem teste nenhum: apagar o ramo não quebraria upload
  nenhum, o arquivo subiria certinho e só não animaria. ⚠️ Mockar o módulo do R2 para testar o
  handler foi REJEITADO — o registry de mocks do bun é GLOBAL na suíte e três testes importam
  `server/r2` de verdade; seria a armadilha de "CI vermelho, local verde por ORDEM DE ARQUIVOS".
- ⭐ **`UnsupportedImageError`**: as recusas do GIF (ilegível, não é GIF, quadros demais, grande
  demais) são TIPADAS e viram **400 com recado** no handler. Sem isso caíam no `mediaErrorResponse`
  → 500, mensagem interna escondida em produção ("Falha na operação de mídia.") e um alerta no
  Sentry para algo que a criança resolve trocando o arquivo.
- Teste (`tests/image-optimizer-gif.test.ts`): o GIF é montado pelo **codificador REAL do Pinta**
  (import relativo — ele é interno ao pacote), então as duas pontas ficam casadas: o arquivo que a
  criança BAIXA é o que ela ANEXA. Junto vai o anti-vácuo que **prova que o caminho WebP mataria a
  animação** (`pages: 1`) — é a razão de o ramo existir, escrita como teste em vez de comentário.

## Livro 3D e anexos com marca d'água: cache por aluno + fila com prazo (incidente 07/09/2026)

Sintoma em produção: "Preparando seu e-book…" para sempre e depois **524 do Cloudflare** em
TODOS os cursos; staging (mesmo código) funcionava. Não era o PDF (10 MB) nem o R2 (HEAD/GET em
~200 ms de dentro do container): era o caminho **inline** (≤20 MB, o do livro 3D) re-marcando o
PDF a CADA abertura (6–15 s de pdf-lib) atrás do `watermarkGate()` (concorrência 1) **sem prazo
e sem enxergar o cliente ir embora** — só o caminho >20 MB cacheava. Cada recarga da criança
enfileirava OUTRO trabalho e o antigo seguia na fila: a fila passou dos 100 s do Cloudflare e,
dali em diante, toda abertura só a alimentava (estado metaestável; um `railway redeploy` limpou
na hora, mas voltaria). O que mudou, e é contrato:

- **`watermarkedPdfInline()`** (`server/private-delivery.ts`) é a entrega do PDF ≤20 MB nos DOIS
  handlers (`ebookDownload` e o anexo PDF): HEAD no cache por (arquivo, **versão**, aluno) →
  hit serve o stream do R2 **sem gate nem pdf-lib**; miss marca UMA vez dentro do gate e grava em
  `watermarked/<sha256(key)>/<etag>/<user>.pdf`. Falha ao gravar o cache NÃO falha a entrega,
  pois os bytes já estão marcados; falha de marcação **bloqueia** o download com 503, sem servir
  o original. As portas são injetáveis
  (`InlineWatermarkIo`) e o contrato está em `tests/private-delivery-inline.test.ts`.
- ⚠️ **A versão (ETag da origem) ENTRA na key do cache** (`watermarkCacheKey(src, user, etag)`;
  `R2PrivateHead.etag`). O admin substitui um material **sob a mesma key** (foi o caderno do
  Corridino): sem a versão, o aluno seguiria recebendo a marca da versão antiga — o caminho
  >20 MB (`presignWatermarkedPdf`) tinha esse bug latente e passou a receber `srcEtag` também.
  Sem ETag (legado) cai na forma antiga da key.
- **`ConcurrencyGate.run(fn, { signal, waitTimeoutMs })`**: quem espera sai da fila quando a
  request é abortada (`req.signal`, aba fechada/recarga) e desiste após
  `WATERMARK_WAIT_TIMEOUT_MS` (30 s) com `WatermarkQueueBusyError`. ⚠️ `wakeNext` pula esperador
  morto — sem isso o wake-up morria com ele e a vaga ficava presa com a fila cheia (teste
  "esperador morto não prende a vaga"). Concorrência segue 1 (pico de RAM é o mesmo; a vazão
  veio do cache).
- **`mediaErrorResponse`**: `WatermarkQueueBusyError` → **503 `WATERMARK_BUSY` + `Retry-After`**
  (`WATERMARK_RETRY_AFTER_SECONDS`, sem Sentry: é carga, não defeito); `WatermarkQueueAbortedError`
  → 503 mudo. O cliente do livro 3D (`use-pdf-pages.ts`) respeita o `Retry-After`
  (`lib/retry-after.ts`, teto 20 s) e tenta UMA vez mais; se seguir cheio, mostra o recado do
  servidor em vez de "Falha ao baixar o e-book (524)".
- ⚠️ Prefixo `watermarked/` tem lifecycle no bucket: cache expira sozinho e re-gerar é barato.
  Trocar o PDF gera etag novo → cache novo; o antigo morre pelo lifecycle.
- **Proteção obrigatória (19/09):** livro 3D e anexos PDF/imagem privados nunca entregam o original
  quando a marca falha ou o arquivo passa do teto. PDF/imagem externos não passam pela marca e
  são recusados como anexos protegidos; links comuns seguem externos. A falha usa
  `WATERMARK_UNAVAILABLE` (503) para que a autora corrija o arquivo ou o aluno tente novamente.

## A cor do perfil: espelho em cookie, hidratado pelo proxy (17/09/2026)

O `next-themes` saiu dos dois apps de aluno. A preferência de cor é do PERFIL e vive no banco
(`profile_preferences.palette`); o que a torna instantânea e sem flash é um ESPELHO em cookie.

- **`lib/palette-cookie.ts`** (puro): `paletteCookieName` (`__Host-` em prod, régua dos cookies de
  sessão), `encodePaletteCookie`/`decodePaletteCookie` e `paletteValueOf`. ⚠️⚠️ O valor é
  `"<dono>.<cor>"` — **o dono faz parte do valor**. Irmãos dividem o mesmo jar de cookies, e sem o
  dono o perfil que entrasse depois herdaria a cor do anterior até a primeira ida ao servidor. Era
  exatamente essa janela que o `sz:kids:tema-dono` do cliente tentava fechar; com o dono no cookie,
  quem fecha é o SERVIDOR, antes do primeiro byte de HTML.
- **`server/palette.ts`**: `fetchPaletteOnce`, com single-flight em `globalThis` via `Symbol.for`
  (nunca escopo de módulo — o Turbopack dá cópias por bundle, e a rajada de prefetch RSC chega
  junta). ⚠️ 4xx vira `'unavailable'`, NÃO `null`: tratar recusa de sessão como "sem cor" gravaria
  um espelho mentiroso de seis horas.
- **`server/proxy.ts`** ganhou `paletteCookie`: quando o dono do cookie não bate com o `sub` do
  token, ele busca e reescreve o cookie da REQUEST e da RESPONSE (o mesmo movimento da rotação de
  sessão) — o render do mesmo ciclo já lê o valor certo. Gateway fora grava cookie de 60s e se
  auto-cura na navegação seguinte, sem redirect e sem bloquear.
- **`routes/profile-preferences.ts`** fala `/members/preferences` com `{palette}` (zod derivado de
  `PALETTES`) e **grava o cookie em todo 2xx** — inclusive no GET, que é o auto-conserto de um
  espelho atrasado. Layout não pode gravar cookie; route handler pode. ⚠️ A rota legada
  `/members/preferences/kids` foi REMOVIDA do members e do gateway em 17/09/2026, uma release
  depois dos apps; **ordem de deploy: members → gateway → apps**. Cobertura em
  `tests/profile-preferences-route.test.ts` (sessão, viewer, catálogo, espelho só em 2xx).
- **`components/palette-picker.tsx`**: as caixinhas de cor. Radios NATIVOS (setas, Home/End e
  `aria-checked` de graça), nome acessível = rótulo em português, marca de seleção não-cromática,
  alvo ≥44px. ⭐ ZERO hexadecimal no componente: cada caixinha leva `data-sz-palette` e lê
  `--sz-action` de dentro de si — custom property herda e o seletor de atributo pinta a subárvore,
  então a amostra é a cor real da folha gerada. Recebe o valor inicial do SERVIDOR (pintura no
  primeiro quadro, sem esperar rede), pinta otimista, agrupa cliques (o teto do gateway é 60/min e
  é circuito de segurança) e, em falha, volta para a última cor CONFIRMADA — nunca para a cor da
  casa. ⭐ **Uma leitura ao montar, e só aqui:** o espelho vale seis horas e é POR APARELHO, então
  quem trocou a cor no celular via a caixinha antiga marcada no computador — justo na tela que diz
  qual é a sua cor. O GET reconcilia a tela E, no BFF, regrava o cookie do aparelho. ⚠️⚠️ Um
  clique VENCE a resposta, e em DOIS níveis: o guarda `mexeu` protege a TELA, e **escolher ABORTA a
  conferência em voo** — porque a resposta do GET também grava o espelho, e uma leitura lenta que
  saiu ANTES do clique carrega o valor de antes dele: chegando depois do PUT, ela carimbaria a cor
  velha por seis horas, e o proxy, vendo dono e cookie casados, nunca mais perguntaria. Abortada, a
  resposta não é recebida e o `Set-Cookie` dela não vale (é para isso que o `apiGet` aceita
  `signal`). ⚠️ E o efeito NÃO tem marca de "já rodei": no StrictMode do desenvolvimento ela
  sobrevive à remontagem e a segunda montagem desistiria com a resposta da primeira já descartada —
  a conferência ficava morta no `bun dev`.
- **Logout apaga o espelho** (`clearSessionCookies`, que por isso recebe o nome do cookie da cor),
  e o proxy o expira junto quando o refresh é recusado. Ele é do DONO da sessão; fora da área
  logada quem o lê é o layout, sem sessão para conferir contra — deixá-lo vivo deixava a tela de
  login de um aparelho de família vestida com a cor de quem acabou de sair.
- ⚠️ Mora AQUI e não no `@sistemazero/ui`: aquele pacote não tem dep de framework nem CSS próprio
  de componente, e este fala com o BFF e carrega o contrato do `x-sz-viewer`.

## Invariantes (NÃO quebrar)

1. **Parametrização é por FACTORY, nunca por config em escopo de módulo**: o Turbopack separa
   proxy/RSC/handlers em bundles com cópias próprias dos módulos — cada app chama
   `createShell({ cookieBase, audience, serviceName })` no SEU `server/shell.ts` (re-executado por
   bundle com a MESMA config estática). O estado compartilhado REAL (single-flight do refresh,
   gate da marca d'água, JWKS) vive em **`globalThis` via `Symbol.for` DENTRO dos módulos daqui**
   — nunca em closure de factory.
2. **`createShell` NÃO pode tocar o `getEnv()` (zod) em module scope** — roda no import do
   wrapper de cada app e o `next build` (page data collection) explode com env de dev sob
   `NODE_ENV=production`. Cookie names usam `process.env.NODE_ENV` direto; o zod valida no
   primeiro USO real.
3. A única variação entre os apps no BFF é: nomes de cookie (`cookieBase`), vitrine do members
   (`audience: 'adult' | 'kids'` — SÓ listagens) e prefixos protegidos do proxy. Todo o resto lê
   `process.env` (por serviço no Railway) — NÃO adicione parametrização especulativa.
4. Segurança load-bearing herdada do community (ver `packages/familia/CLAUDE.md` p/ o histórico
   completo): cookies `__Host-` em prod (remoção via `expireCookieOptions` — `delete()` pelado não
   desloga), single-flight do refresh (reuse-detection do auth revoga a família), anti-CSRF
   same-origin via Sec-Fetch-Site, guard de mídia ESTRITO (exp NÃO autoriza), gate de concorrência
   da marca d'água (OOM), arquivos >20MB = 302 pré-assinado (downloads-zumbi), storageRef NUNCA ao
   browser. ⚠️ **CORS do 302:** o **livro 3D do e-book** (`ebookDownload`) e o download de anexo por
   `fetch` SEGUEM o 302 até o R2 — leitura CROSS-ORIGIN que exige a regra CORS `community-direct-download`
   no bucket PRIVADO com a ORIGEM do app na allowlist (ebook >20MB cai no 302; ≤20MB faz stream inline,
   sem CORS — por isso PDF pequeno "baixa", mas o livro 3D não renderiza). Origem nova (app/host) →
   `packages/admin/scripts/r2-cors-private.ts` (`--apply`, `--bucket=` p/ prod). Foi o que quebrou o
   community-kids em 25/06 (origem do kids faltava na regra, que só tinha o community adulto). **+ full review 19/06 (lente infantil):** UGC do hub renderizado restrito + strip de
   imagem no write (pixel-rastreador entre crianças); scrub de PII no Sentry (UUID do perfil/e-mail);
   `profileAvatar` AUTORIZAVA o dono ANTES de gravar no R2 (handler REMOVIDO em 24/07 — a foto
   do perfil agora vem SÓ do snapshot do avatar 3D; o padrão authorize-before-write segue valendo
   p/ `meAvatar`/`avatarSnapshot`); `watermarkImage` com `limitInputPixels` (anti OOM); `getMeReadonly`/`getGamificationReadonly`
   memoizados por request via `React.cache()` (dedup layout×página). **+ full review 20/06:**
   `meAvatar.POST` recusa sessão de PERFIL (403 `ACCOUNT_SESSION_REQUIRED`) ANTES da escrita no R2
   — a foto do `/me` é da CONTA; sem isto a criança deixava objeto R2 órfão (espelha o
   authorize-before-write do antigo `profileAvatar`, removido 24/07); `watermarkCacheKey` virou `sha256(srcKey)` (INJETIVO
   — a substituição lossy podia colidir e servir o PDF errado ao MESMO aluno) e `watermarkImage`
   ganhou teto de pixels TOTAIS p/ animados (não só por frame). **Fix aqui = fix nos dois apps;
   mudança aqui RODA NOS DOIS — rode as suítes dos dois.**
5. Réplica ÚNICA por app (single-flight/gate em `globalThis` são por processo).
5b. **O vídeo fala com a aula pelo `LessonPlayerContextValue`, e só por ele** (corrigido em
   03/10/2026: esta linha citava `onVideoEnded`/`onVideoReachedThreshold` no contexto, que não
   existem mais desde que a aula virou seções; o `VimeoPlayer` ainda tem as props `onEnded` e
   `onReachedThreshold`, mas ninguém da aula as liga). O que o contexto tem hoje:
   `onVideoProgress`/`onVideoFlush` (posição), `onVideoCoverage` (trechos assistidos, que o
   `BlockScope` grava e que decidem os 95%), e os dois do vídeo flutuante,
   `onVideoPlayingChange` + `registerVideoControls`. Os três players (`vimeo-player`,
   `lesson-native-video`, `lesson-youtube-video`) os chamam; quem os amarra ao id do bloco é o
   `BlockScope`.
6. **`vimeo-player`: o SDK é o DONO do iframe** (`new Player(divHost, { id })`). NUNCA voltar ao
   padrão "iframe no JSX + `new Player(iframe)`": `destroy()` REMOVE o iframe do DOM real sem o
   React saber — com o double-invoke do StrictMode (e re-runs do effect) o ref vira um iframe
   ÓRFÃO e o vídeo some na navegação client-side, só voltando com F5 (bug real, corrigido
   11/06/2026 — afetava os dois apps).
7. **Exports map: subpaths de componente levam EXTENSÃO** (`"./components/ebook/*":
   "./src/components/ebook/*.tsx"`) — padrão sem extensão resolve no Turbopack mas NÃO no `tsc`
   (o typecheck do consumidor quebra com "Cannot find module").
8. **Ganchos de tema da aula (`LessonSections`) são SÓ classe, sem regra aqui.** Cada app veste a
   aula pelo CSS DELE a partir destes nomes — o kids no `globals.css` dele e, desde `994f2eac`
   (a paleta do Pen), a comunidade ADULTA também, sob o escopo `.sz-aula-adulto`. Ou seja: hoje
   renomear um gancho quebra o desenho dos DOIS apps, não só o do kids. Os nomes:
   `sz-lesson-sections` (raiz, só com a flag `kids`), `sz-lesson-toolbar` (⚠️ desde 13/09/2026 ele
   só RENDERIZA sem a flag `kids`: no kids a barra "O que falta para concluir / Índice da aula"
   saiu inteira. ⚠️ Desde 18/09/2026 o ÍNDICE também saiu dela no adulto — ele mora no cabeçalho da
   seção nos dois apps —, então lá sobra só "O que falta para concluir"; regra do kids para este
   gancho segue sendo regra morta), `sz-lesson-section-head`
   (o `<header>` do cabeçalho da aula. ⚠️ Desde 18/09/2026 ele é UM cabeçalho só, nos dois apps:
   "nome da aula · nome da seção" à esquerda e o índice à direita, SEMPRE na mesma linha. O nome da
   aula vem da prop `lessonTitle` — o player que a passa deixa de renderizar o `<h1>` dele, e o
   cabeçalho VIRA o `<h1>` da página; sem ela (ensaio e prévia do admin) segue `<h2>`. ⚠️⚠️ Ele é o
   ALVO DO FOCO ao trocar de seção (`focus()` + `scrollIntoView`), então é o que leva o leitor de
   tela ao conteúdo novo e o que faz a página subir: CSS que mire a tag precisa de `:is(h1, h2)`,
   senão vira regra morta na página real),
   `sz-lesson-block` (cada bloco), **`sz-lesson-scene`** (a raiz da atividade de cena —
   demonstração e experimentação. ⚠️ Desde 13/09/2026 o BLOCO não desenha cartão próprio: quem
   desenha é o app, e é por este gancho que ele sabe qual bloco é uma cena. ⚠️ Desde 18/09/2026 o
   CONSOLE tem a moldura dele por dentro (borda de 1px e fundo de cartão, `sz-scene-console`) — é
   ele que faz da instrução, do mundo e dos controles uma peça só. O kids já dá cartão a
   TODO bloco; o adulto e o ensaio do admin têm regra própria, e sem ela a cena fica solta na
   página. A cena também tem TETO de largura, `max-w-scene` = `--container-scene` (**680px**
   desde 14/09/2026; nasceu 560 e a dona achou que tinha encolhido demais), que vem
   de `src/styles/scene.css` junto com a paleta `--color-scene-*` — folha que cada app precisa
   `@import`ar, senão as utilitárias `fill-scene-*` não são geradas e o desenho sai preto),
   **`sz-lesson-activity`** (o irmão do anterior: a raiz da pergunta curta e da experiência em
   HTML — sem ele o app não alcançaria esses dois pelo CSS),
   **`sz-lesson-chip`** + `data-chip` (14/09/2026 — o selo de TIPO dos blocos interativos:
   `experimentation`|`demonstration`|`question`|`html`, com ícone e rótulo em verbo — Experimente,
   Observe, Responda, Brinque. Aqui ele é só uma linha em versalete; no kids vira a MESMA pílula
   colorida dos outros blocos. ⚠️ Bloco `interactive` NUNCA passa pelo `renderBlocks` do app — o
   `LessonSections` o manda direto ao `InteractiveLessonBlock` —, então este gancho é o ÚNICO
   caminho para o chip deles; mexeu nele, mexa no `BlockChip` do kids),
   **`sz-lesson-materials`** e a família dele (19/09/2026 — `-title`, `-list`, mais
   `sz-lesson-material` + `data-material` por item, `-action`, `-icon`, `-copy`, `-label`, `-meta`,
   `-cta`, `-required`,
   `-note`, `-figure`, `-video`, `-text`. O bloco de materiais complementares é UM componente
   para os dois apps, e ele não tem cor nenhuma por dentro: o kids o veste com o relevo e a
   bolinha da marca, o adulto com a linha sóbria. Travado em `tests/materials-block.test.tsx`),
   `sz-lesson-requirement` +
   `data-done` (a linha "Atividade concluída/obrigatória"), `sz-lesson-nav` e os três botões
   dele (`sz-lesson-nav-prev|help|next`), **`sz-lesson-status`** e a família dela (30/09/2026 —
   `data-state="pronto|pendente"`, `sz-lesson-status-item` + `data-kind`, `-icone`, `-lista`,
   `-mais`; a faixa "o que falta para seguir", ver a seção própria abaixo), e a DIVISÓRIA do lado a lado:
   **`sz-lesson-split-handle`** (a área de arrasto) + **`sz-lesson-split-grip`** (o fio dentro
   dela). Renomear um deles quebra o desenho em silêncio
   (nenhum teste de lá mira a classe, salvo o do handle); mudar a ESTRUTURA (ex.: o bloco deixar
   de ser irmão logo depois do cabeçalho) também — os dois apps juntam cabeçalho e bloco num
   cartão só pelo seletor de irmão (`.sz-lesson-section-head + .sz-lesson-block`).

## "O que falta para seguir": a faixa do rodapé da aula (30/09/2026)

⭐ **No Kids é um caminho de passos (25/12/2026).** Com `usePecasDoKids()`, `LessonSectionStatus`
desenha `OQueFalta` (`@sistemazero/ui/kids`): um passo por pedido, feito ou por fazer, com o mesmo
desenho do título do bloco (`lib/passos-da-parte.ts`). Faísca e Explorador: desenho, palavra e Ouvir;
Construtor: desenho e frase; do Inventor em diante entra a porcentagem do vídeo. Os passos chegam em
`sectionProgress.sections[].steps` (core), só na parte aberta: os pedidos na ordem de fazer e o envio
por último. Família, Escola e o ensaio do admin seguem com a faixa descrita abaixo.

⭐⭐ Pedido dela: as mensagens do que a criança ainda precisa fazer eram `<p>` soltos no fim do
conteúdo da seção (um por string de `sectionProgress.sections[i].pending`), mais um
`completionMessage` do player no pé, sem ícone, sem cartão e sem estado. Decisão dela: UMA faixa
de uma linha no RODAPÉ FIXO, acima dos botões (é a resposta a "por que o botão está travado?"),
que fica verde quando a parte termina.

- **`lesson-section-status.tsx` (`LessonSectionStatus`)**: `items` (os itens da seção ATUAL),
  `completed`, `fallback` (o `completionMessage` do player, só na última seção e só quando a seção
  não tem itens próprios: aula legada, conta de equipe) e `preview`. Renderiza o primeiro item com
  o prefixo "Para seguir:" (só nas razões que são uma AÇÃO da criança: `lesson`, `LESSON_COMING_SOON`
  e `authoring` saem sem ele) e, com mais de um, um `<details>` nativo com o "+N" que abre os demais
  (teclado e leitor de graça; o alvo de 44px do `summary` é do CSS de cada app). Pronta: o
  `secoes.pronta` do `LessonCopy` ("Tudo pronto nesta seção. Pode seguir!" no adulto, "…nesta parte…" no
  Kids); aula CONCLUÍDA não mostra a faixa.
  Só ganchos e utilitárias sóbrias (invariante 8): o kids veste em `--band-creme`/`--band-menta`
  com o ícone num ladrilho da família do bloco; o adulto, sob `.sz-aula-adulto`, com a linha sóbria.
- **Os itens vêm TIPADOS.** `SectionProgressView.sections[].pendingItems: { kind, text }[]` (core,
  `section-progression.ts`), com `kind` = a `LessonRequirementReason` do requisito ou
  `platform-action` | `project-check` | `authoring` | `locked` | `lesson` | `other`. É o `kind` que
  escolhe o ícone (lucide) e a cor. `pending: string[]` continua existindo, DERIVADO dos itens, por
  compatibilidade (ajuda ao professor, recados, o `SECTION_GATE_INCOMPLETE` da barra do topo). O
  members monta os itens em `section-progression.service.ts` ("Depois de personalizar o avatar,
  toque em "Verificar minha ação"", "Confira o objetivo desta parte no seu projeto"); o ensaio do
  admin monta os dele. ⚠️ `sectionProgressView` tira os REPETIDOS (`kind`+`text`): um requisito
  nasce por bloco, e três descobertas obrigatórias viravam três "Termine o experimento". ⚠️ O
  `SECTION_GATE_INCOMPLETE` da barra do adulto junta as frases com " · " (sem ponto final, o
  `join(' ')` colava uma na outra).
- ⚠️⚠️ **Mensagem de AUTORIA (`kind: 'authoring'`) é para o professor**, não para a criança: fora
  do ensaio (`preview` falso, ou seja, com `LessonPlayerProvider`) ela vira o `secoes.preparando` do
  `LessonCopy` ("Esta seção ainda está sendo preparada" no adulto, "Esta parte…" no Kids). No ensaio do admin sai inteira, e a barra "O que falta para concluir" do
  adulto passa pela MESMA troca (`textoDoItem`): antes ela lia a `action` crua do
  `SECTION_GATE_INCOMPLETE` e a mensagem do professor chegava ao aluno adulto por ali.
- **A copy dos requisitos é a voz da CRIANÇA** (decisão dela, vale também no adulto), em
  `core/src/learning/requirements.ts`: "Veja o vídeo até o fim (você já viu 45%)", "Termine o
  experimento", "Jogue o jogo pronto", "Passe no quiz (nota mínima 70%)", "Envie seu projeto para
  o professor", "Alcance a nota mínima do projeto", "Envie seu desenho para o professor", "Pegue seu
  certificado", "Espere a aula ficar pronta"; sem ponto final (é uma pílula). O `completionMessage`
  dos dois players virou TEXTO na mesma voz.
- **Onde mora:** dentro do `.sz-lesson-nav` no modo imersivo (acima da `.sz-lesson-nav-inner`,
  centrada na coluna dos botões), e logo acima do cartão do rodapé no ensaio. O bloco
  `sz-lesson-nav-message` e o `<p>` "Quando terminar as atividades…" SAÍRAM.
- ⚠️⚠️ **O rodapé fixo publica a própria altura** em `--sz-lesson-nav-height` (no `<html>`, por
  `ResizeObserver`, só no imersivo), e cada app reserva `calc(var(--sz-lesson-nav-height, 7rem) +
  …)` no `<main>` da aula (kids `.kids-aula:has(.sz-lesson-nav-immersive)`, somando a barra de abas
  no celular; adulto `.sz-app:has(.sz-aula-adulto) > main`). Com a faixa o rodapé passou de ~69px
  para ~125px e a reserva fixa (`pb-40`) deixava o fim do último cartão sob ele.
- Testes: `tests/lesson-section-status.test.tsx` (ícone por `kind`, o "+N", pronto, autoria fora
  do ensaio, `fallback`), `core/tests/section-progression.test.ts` (os itens tipados e a queda
  `other` para texto cru), `members/tests/integration/section-progression.test.ts` (as chaves da
  seção incluem `pendingItems`).

## Vídeo antes da atividade + o vídeo flutuante (03/10/2026)

Relato que originou os dois: uma criança testou o Cadê Todo Mundo?, deu play no vídeo e quis
fazer junto já na primeira vez; o vídeo mandou "ampliar a tela", a tela ampliada cobriu o vídeo e
ela ficou sem saber o que fazer.

**1. A tranca (opção do curso, `LessonDetailView.videoBeforeActivity`).** A prévia editorial fica livre.
- Em todas as faixas, a função `videoGateFor` exige opção ligada, player e uma atividade ou
  editor na direita (cena, jogo pronto, Estúdio, Pinta, Molda ou Pensa). Leitura e galeria ficam livres. Vale o PRIMEIRO vídeo da seção COM
  player (`isPlayableVideo`, o mesmo critério do `LessonVideo`: sem link, ou com link do
  YouTube/Vimeo ilegível, o bloco vira "Vídeo indisponível" e trancaria para sempre), pela mesma
  conta do `BlockScope`: progresso do bloco com a MESMA revisão e
  `videoWatchedFraction >= VIDEO_WATCH_THRESHOLD` (95%). Seção (ou aula) já concluída não tranca:
  quem terminou antes de a opção existir não volta a encontrar a atividade fechada. ⚠️ A autora
  editar o vídeo muda a revisão e a tranca VOLTA, como o próprio progresso.
- **Abre ao vivo, e sem depender da rede:** o `BlockScope` passa ao `LessonSectionsContent` o
  quanto o player mediu (`setWatched`, que só re-renderiza a cada 5 pontos ou ao cruzar os 95%),
  e a régua usa o MAIOR entre isso e o progresso guardado (`localWatched`). Antes, a tranca só
  abria quando a gravação voltava do servidor: com a rede falhando, quem viu o vídeo inteiro
  ficava trancada (full review). É também o que faz a pílula "Você já viu N%" andar com o vídeo.
- **O "Pronto! Agora é a sua vez 🎉"** (`LessonVideoGateDone`, `role="status"`
  sempre montado) é um aviso FIXO acima do rodapé da aula (`--sz-lesson-nav-height`), fora do
  fluxo e FORA do painel da atividade, que deixa o toque passar e some em 8 s ou no primeiro
  toque em qualquer lugar. ⚠️⚠️ As duas coisas foram achados do full review: dentro do fluxo,
  sumir no primeiro toque puxava a atividade ~60px entre o toque e o soltar e o clique caía em
  outro lugar; dentro do painel, na aba "Ver exemplo" ele ficava em `display: none`.
- **O desenho** é `components/lesson-video-gate.tsx` (`LessonVideoGate`): véu translúcido sobre a
  atividade (que continua à vista) + cartão `sticky` com o mascote (`videoGateMascot` do
  contexto: o kids passa o Zappy, o adulto fica sem), título, frase, a pílula "Você já viu N% do
  vídeo" (some no 0%) e "Ver o vídeo" (leva o foco ao bloco do vídeo e
  tenta o play). No Kids a pílula é uma barra que enche, com o número só do Inventor em diante
  (`comConta`), e o botão é o amarelo de seguir. O conteúdo da ferramenta fica `inert`, então o botão de ampliar é inalcançável
  sem tocar nos quatro componentes de ampliar. ⚠️⚠️ O invólucro existe SEMPRE (desligado só passa
  os filhos): ele embrulha os editores da aula, e ligar/desligar a árvore os remontaria.
- Não é segurança: nenhuma rota confere. Testes: `tests/video-gate.test.ts` e, na aula de verdade,
  `community-kids/tests/lesson-video-gate.test.tsx`.

**2. O vídeo flutuante (todos os cursos).** Com uma atividade AMPLIADA e o vídeo da seção
tocando, o MESMO vídeo aparece pequeno por cima (estilo picture-in-picture, dentro da página),
arrastável e redimensionável. ⭐⭐ **O botão e o vídeo são peças SEPARADAS (03/10/2026, pedido
dela):** a pílula "Vídeo" que flutuava no canto ficava por cima dos controles do Estúdio ampliado (o
olho e o ⋯ ficavam inclicáveis) e SAIU. No lugar dela há o INTERRUPTOR **`LessonVideoToggle`**
(`lesson-video-float.tsx`), um botão fixo na barra de AÇÕES de cada atividade ampliada, à esquerda
das outras: no Estúdio antes do "Recomeçar", no Pinta antes do "Baixar o desenho", no jogo pronto
antes do "Jogar de novo" e na cena antes do "Voltar à aula". `aria-pressed` diz se o vídeo está à
vista, o rótulo é sempre "Vídeo" (só o ícone abaixo de 640px, nome mantido no `sr-only`).
Desligado, o vídeo segue tocando no lugar dele na aula, embaixo da tela ampliada; ligado, flutua
exatamente como antes. Quem liga as duas pontas é o contexto **`LessonVideoToggleContext`**
(`{on, toggle}`), provido pelo `LessonSectionsContent` só quando há tela ampliada E vídeo na seção:
fora disso o contexto é `null` e o botão não renderiza nada. ⚠️⚠️ O contexto vale para a SEÇÃO
inteira, então cada tela passa `expanded` (o estado DELA): sem isso, numa seção com duas
atividades, a que ficou embaixo da tela ampliada ganhava um segundo interruptor escondido, e o foco
do "Minimizar" (que procura `[data-sz-video-toggle]`) podia cair nele (achado do full review;
regressão no `lesson-video-gate.test.tsx` do kids, provada por mutação). O estado ligado vem no
próprio componente (`aria-pressed:bg-primary`…), para valer no adulto, que não tem regra para o
botão; o kids veste por cima com a TV navy.
- **"Uma atividade está ampliada"** é o store de módulo `lib/lesson-activity-expansion.ts`
  (`useReportActivityExpanded(expanded)` + `useAnyActivityExpanded()`), que as QUATRO peças que
  ampliam chamam: `scene-workspace`, `project-play-activity`, `studio/studio-block` e
  `pinta/pinta-block`. Peça nova que amplia precisa chamar também.
- **"O vídeo está tocando" e "dar play"**: `onVideoPlayingChange` + `registerVideoControls` do
  contexto (ver invariante 5b). O `LessonSectionsContent` guarda qual vídeo toca e um mapa de
  controles; a decisão é só na TRANSIÇÃO de ampliar (tocando → flutua, parado → escondido, com o
  interruptor desligado). Ligar o interruptor flutua e dá play. "Minimizar" esconde (o vídeo segue)
  e devolve o foco ao interruptor (`[data-sz-video-toggle]`) quando ele estava no flutuante ou se
  perdeu; fechar a tela ampliada devolve o vídeo ao lugar sem parar. ⚠️ O modo mostrado é DERIVADO no render (`player && anyExpanded && floatVideoId ?
  escolha : null`): fechar a tela ampliada esconde de novo o painel do conteúdo (modo de abas) no
  MESMO render da devolução do foco, sem um quadro de layout trocado embaixo dela.
- **Outro diálogo por cima** (o "Enviar o seu projeto?" do Estúdio ampliado, o diálogo do Pinta,
  uma celebração do kids): o flutuante fica `invisible` + `inert` e perde a marca de
  acompanhante enquanto existir um `[aria-modal="true"]` que não seja uma tela ampliada
  (`MutationObserver` só com o modo ativo, filtrando `aria-modal`). O vídeo segue tocando.
  ⚠️ Não ponha `aria-hidden` junto: no happy-dom ele derrubava o observador nos testes (medido), e
  `inert` já tira da árvore de acessibilidade. Os diálogos do Estúdio são `<dialog>.showModal()`
  (camada do topo) e já ficavam por cima; o menu ⋯ do Estúdio (`role="menu"`, z-50) não esconde o
  flutuante: com o padrão embaixo no editor (abaixo) eles raramente se encontram.
- ⚠️⚠️ **O vídeo NUNCA muda de lugar no DOM** (invariante 6: o SDK é o dono do iframe). A
  `LessonVideoFrame` (`components/lesson-video-float.tsx`) embrulha SÓ o player dentro do
  `LessonVideo` (o cartão de cada app fica no lugar) e flutuar é trocar a classe e o `style` dela
  para `position: fixed`. A barra, o anúncio e a guarda de foco são irmãos condicionais
  ANTES/DEPOIS do corpo, que fica sempre na mesma posição. O lugar na aula (`sz-lesson-video-slot`)
  guarda a altura medida enquanto ele flutua (`min-height`; o e2e confere em Chromium). No modo de
  abas o painel do conteúdo deixa de ser `hidden!` com o modo do vídeo ativo (`fixed` dentro de
  `display: none` não aparece, e escondido o vídeo precisa seguir tocando). Trava: o teste do kids confere que o `<video>` é o MESMO
  nó antes e depois.
- **Geometria pura** em `lib/lesson-video-float.ts`: sempre num CANTO (soltar o arrasto encaixa no
  canto do quadrante em que o centro parou). ⚠️⚠️ **Os cantos de cima começam logo abaixo da SAÍDA
  da tela ampliada**: cada uma das quatro marca o botão "Voltar à aula"/"Reduzir" com
  `data-sz-expanded-exit` enquanto está ampliada, e o flutuante mede o fundo dele
  (`topInsetBelow`). Achado no navegador: com um número fixo (`FLOAT_TOP_INSET`, hoje só a
  reserva) o vídeo cobria o "Voltar à aula" do jogo pronto em qualquer largura. ⚠️⚠️ **Nem em
  janela baixa** (celular deitado, ~340px úteis no Safari): num canto de cima que não cabe abaixo
  da saída o vídeo ENCOLHE até caber, e se nem o mínimo cabe ele desce para o canto de baixo do
  mesmo lado (`floatRect` devolve o `corner` efetivo); antes a régua "não sair da janela" o
  empurrava por cima da saída. A medida é feita num `useLayoutEffect` (antes do 1º quadro) e a
  transição de lugar só liga depois dele. Padrão de quem não escolheu (`defaultFloatGeometry`):
  em cima à direita no computador; no Estúdio e no Pinta, embaixo à direita (a barra de
  ferramentas do editor mora logo abaixo da saída: eles marcam a saída com o valor `editor`,
  `EXPANDED_EXIT_EDITOR`); no celular, embaixo à direita e com 176px (a atividade ocupa o alto e
  sobra espaço embaixo; lá o título da barra some abaixo de 240px e fica só o ícone). O guardado
  só existe depois que a criança MOVE (o padrão segue a tela ampliada de cada vez). ⭐⭐ **O
  tamanho é um DEGRAU, não pixels** (03/10/2026, decisão dela): pequeno (300; 176 no celular),
  médio (480; 260) e grande (`floatMaxWidth`: 2/3 da largura, ou a largura menos o respiro no
  celular, e na altura o que cabe entre a SAÍDA e o pé, em QUALQUER canto). A alça de arrastar
  parava em `min(560, 55%)`, um terço de uma tela de computador, e "aumentava um pouquinho e
  travava". Degraus a menos de 48px um do outro viram um só (`floatSizeSteps`): o + nunca cresce
  10px. A moldura (`FLOAT_FRAME`, 6px dos lados e embaixo, `px-1.5 pb-1.5`) entra na conta da
  altura. Guardado por perfil em `sz:lesson-video-float:v2:<viewer>` (`{corner, size}`; o `v1`
  era em pixels e não é convertido; torto volta ao padrão campo a campo). Teste:
  `tests/lesson-video-float.test.ts`.
- **Gestos**: a barra arrasta (captura de ponteiro; o corpo ganha `pointer-events: none` durante o
  gesto porque o iframe engole o ponteiro). O tamanho muda pelos botões **"Diminuir o vídeo"** e
  **"Aumentar o vídeo"** (− e +, antes do Minimizar); ⚠️ na ponta eles ficam `aria-disabled`,
  NUNCA `disabled`: o botão que a criança acabou de apertar sairia do foco. Teclado: setas na alça
  de mover andam um canto e Enter/Espaço gira; o novo
  degrau é anunciado ("Vídeo grande."). ⚠️ Trocar de modo, `pointercancel` e `lostpointercapture` encerram o gesto:
  um arrasto interrompido (Esc, um segundo dedo no "Voltar à aula") deixava o vídeo preso no lugar
  solto e o player sem clique. O flutuante é `role="region"` "Vídeo da aula", NUNCA
  `role="dialog"` (desligaria o Esc do Estúdio e do Pinta, que checam `[role=dialog]`).
  `z-index` 85, acima dos 80 da tela ampliada.
- **Acessibilidade das telas ampliadas**: o flutuante leva `data-sz-modal-companion`,
  que o `useModalA11y` do ui inclui no Tab SÓ dos modais que pedem (`companions: true`: a cena e o
  jogo pronto ampliados; ver ui/CLAUDE.md). No FIM do flutuante mora uma guarda de foco
  (`data-sz-focus-guard`) que leva à saída da tela ampliada: o Tab que sai do iframe do YouTube
  (o último foco do vídeo; o Tab de dentro dele nunca chega à página) caía na aula escondida. O
  jogo pronto ampliado torna o resto da página `inert` por `lib/inert-outside.ts`, que poupa o
  caminho até `[data-sz-lesson-float-root]` (o lugar do vídeo); escondido, o corpo do vídeo fica
  `inert`. O interruptor mora DENTRO da barra da tela ampliada, então não precisa de marca de
  acompanhante: ele já é alcançável pelo Tab da modal.
- Ganchos (invariante 8): `sz-lesson-video-gate`, `-veil`, `-card`, `-mascot`, `-title`, `-text`,
  `-progress`, `-action`, `sz-lesson-video-gate-done`, `sz-lesson-video-slot`,
  `sz-lesson-video-frame`, `sz-lesson-video-float`, `-bar`, `-move`, `-minimize`, `-size` (os botões − e +),
  `-body`, `-guard` e `sz-lesson-video-toggle` (o interruptor; era `sz-lesson-video-pill`).
- ⚠️ Fora do escopo, registrado: tocar o vídeo continua parando o relógio de uma cena que esteja
  rodando (`lib/lesson-media-focus.ts`); para "fazer junto" numa cena com ▶ isso pode atrapalhar.
- ⚠️ A tranca só se confere com conta de ALUNO: a equipe recebe a opção desligada, e o "Ver como
  aluno" do admin usa a conta da equipe.
- Testes: `tests/video-gate.test.ts`, `tests/lesson-video-float.test.ts`,
  `community-kids/tests/lesson-video-gate.test.tsx` (a aula de verdade: tranca, abre ao vivo e
  pela medida local com a rede falhando, a atividade e o `<video>` como os MESMOS nós, interruptor,
  diálogo por cima, Tab com `summary` no cartão) e o e2e `community-kids/e2e-scenes/lesson-video.spec.ts`
  (Chromium, 1366×768, 390×844 e 844×340, com a conferência EXPLÍCITA de que o vídeo não cobre o
  "Voltar à aula" e de que o lugar guarda a altura). Lacuna aceita: o ensaio e2e usa o jogo pronto
  e um vídeo nativo; Estúdio, Pinta, Vimeo e YouTube no flutuante se conferem em staging.

## Materiais complementares: o bloco que matou os "materiais de apoio" (19/09/2026)

Relato dela: *"Eu gostaria que os materiais de apoio aparecessem ali na mesma hierarquia dos outros
blocos, dependendo da ordem em que eu colocar… Eu não quero que tenha uma área especial para ele.
Eu quero que ele apareça visualmente no ponto que eu fizer na seção da aula."* E, sobre o que
existia: *"não tem que manter compatibilidade… sem gambiarra e sem puxadinho."*

O que existia eram DUAS coisas, e nenhuma obedecia à ordem dela:
- **`supportBlockIds`** — um LUGAR fora das seções, num `<details>` fechado em posição fixa no pé
  de TODA seção. E o Subir/Descer de lá **não tinha efeito nenhum** para o aluno: o botão
  reescrevia `supportBlockIds`, mas o player listava por `lesson.blocks`, que é a ordem de CRIAÇÃO.
- **O card "Materiais da aula"** — os anexos, pregados no pé da página inteira.

Hoje é um bloco (`kind: 'materials'`, `components/materials-block.tsx`), com uma lista ORDENADA de
itens: `file`, `image`, `text`, `link` e `video`. Os dois caminhos antigos saíram inteiros —
`supportBlockIds` não existe mais em lugar nenhum da pilha, e o `lesson-attachments.tsx` foi
APAGADO (o fork do kids junto).

- ⭐ **O posicionamento saiu de graça, e vale saber por quê:** não existe campo de "duas colunas"
  na seção — a divisão é DERIVADA (`lib/lesson-split.ts`: esquerda = conteúdo, direita =
  ferramenta). Um bloco que não é Estúdio, Pinta nem cena já cai sozinho na coluna da esquerda, na
  ordem de `section.blockIds`. Exceção explícita: `materials.bookPreview: true` mantém o download
  na esquerda e mostra o mesmo PDF em livro 3D na direita, sem duplicar o bloco ou o anexo.
  Travado em `tests/lesson-split.test.ts`.
- ⚠️⚠️ **O item de ARQUIVO aponta para um anexo da aula pelo id, e NUNCA carrega a URL.** O anexo
  já tem a entrega privada inteira por trás (R2 privado, `storageRef` que não chega ao navegador,
  marca d'água por aluno com cache por ETag, 302 acima de 20 MB) e o `content` de um bloco viaja
  CRU para o aluno: um `r2priv:<key>` aí vazaria a chave do bucket E passaria por fora da marca
  d'água, de uma vez só. Quem preenche rótulo, tipo e tamanho é o `toLessonDetailView` do members,
  lendo o anexo; item cujo anexo foi apagado SOME em vez de virar linha morta.
- ⚠️ **Sem vaivém na autoria, apesar disso:** o formulário do item tem o `FileUploader` dentro e o
  editor cria a linha de anexo por baixo (`addMaterialAttachment`, molde do que o e-book já fazia).
  O "subir numa aba e voltar aqui para escolher" era justamente o passo a mais que este bloco
  existe para tirar.
- ⚠️ **O card do pé SUMIU, e por isso o admin avisa:** um arquivo que ela sobe e não coloca em
  bloco nenhum é um arquivo que o aluno não vê. A lista de Anexos marca esse caso em vermelho.
- ⚠️ **Vídeo só vira iframe nos hosts que a CSP dos dois apps já libera** (`lib/video-embed.ts`:
  `player.vimeo.com` e `www.youtube-nocookie.com`). A régua é uma ALLOWLIST comparada por
  IGUALDADE — `includes('vimeo.com')` casaria `vimeo.com.rastreador.net`, e o que está em jogo é
  abrir um iframe de terceiro numa página de criança. O que sai no `src` é sempre uma URL que a
  função MONTOU a partir de um id validado, nunca a de entrada. Outro provedor vira LINK: iframe
  bloqueado pela CSP não avisa nada, e um retângulo branco é pior que um link honesto.
- **O desenho é UM só para os dois apps**, sem cor por dentro: os ganchos `sz-lesson-materials*`
  (invariante 8) são o contrato, e cada app veste no `globals.css` dele.
- **Download é um comando legível, não só um ícone:** a linha inteira continua sendo o botão, mas
  agora exibe “Baixar” à direita; durante o pedido mostra “Preparando…”. Para arquivos opcionais,
  “Baixado” confirma o recebimento pelo navegador. Para arquivos exigidos, também reflete a
  evidência da entrega preparada que o servidor registrou, inclusive após voltar de outra aba;
  isso não comprova que o sistema operacional salvou o arquivo. A prévia do admin continua
  desabilitada.
- **É opcional por padrão.** O bloco não entra em `isCompletionGatingBlock` por si. A autora pode
  marcar itens `file` específicos em `SectionCompletion.materialItems`; nesse caso, cada arquivo
  selecionado e os demais critérios (inclusive 95% de vídeo) precisam ser cumpridos. O botão envia
  bloco, item e perfil na URL autenticada. Após preparar a entrega e a marca d'água, o BFF registra
  a evidência via HMAC no members; falha no registro impede a entrega requerida. O player atualiza
  a seção ao confirmar e mostra `-required` apenas para os arquivos marcados.
- ⚠️ **Todo bloco pertence a UMA seção agora**, e `validateLessonSections` ficou mais simples do
  que era. No core, o `case 'block'` põe o bloco novo na seção pedida ou, na falta dela, no fim da
  ÚLTIMA: um bloco órfão faria a gravação recusar a AULA INTEIRA, e a autora descobriria só na hora
  de publicar.
- **Migrations em DUAS subidas** (`0090` e `0091`) — o porquê está no cabeçalho de cada uma e no
  CLAUDE.md do members.

#### Full review do próprio lote (19/09/2026) — 7 achados

Correção de review é código novo e merece review, e esta rodada pagou de novo. Dois dos sete só
apareceram porque eu abri o navegador e MEDI, em vez de argumentar.

1. ⚠️⚠️ **`var(--interactive)` não existe no app adulto.** Eu escrevi o par sem sufixo no
   `globals.css` de lá; os tokens são `--interactive-text`/`--interactive-text-hover` (o componente
   antigo usava a utilitária `text-interactive`, que resolve para eles). O CSS não avisa: a cor
   caía calada no `foreground` e o link não parecia link. Medido depois do conserto:
   `rgb(27, 92, 243)` contra `rgb(15, 26, 51)` do texto.
2. ⚠️⚠️ **MEDIDO num celular de 390px: "abre em outra aba" (120px) ficava MAIOR que o nome do
   link (108px).** O aviso comia mais da linha que a coisa avisada. Hoje ele é `sr-only` no link e
   no vídeo — o ícone de link externo já diz isso a quem enxerga — e o nome passou a 240px. Nas
   linhas de ARQUIVO a meta continua à vista, porque "JSON · 12 KB" custa 70px e é informação que
   a criança usa para decidir se espera o download.
3. ⚠️⚠️ **O arquivo que ela sobe e não coloca em bloco nenhum ficava invisível sem aviso.** O card
   "Materiais da aula" do pé não existe mais, então um anexo fora de um bloco é um arquivo íntegro
   no R2 e ausente da tela. O aviso está em DOIS lugares de propósito: na lista de Anexos (por
   linha, em vermelho) e em `lessonEditorialWarnings`, que é o painel por onde ela publica — pela
   aba de Anexos ela pode nunca passar.
4. ⚠️ **"2 materialis".** O plural de "material" cai no `-l`. Pego pelo teste que eu escrevi
   justamente para o rótulo da lista do percurso.
5. ⚠️ **No ensaio de autoria do admin o download era um clique mudo:** aquela prévia monta o bloco
   FORA da aula, sem contexto de player, então não há rota de anexo para chamar. Hoje o botão
   nasce desligado e DIZ "baixa na aula" — e o arquivo continua à vista, que é o que ela precisa
   conferir. No mesmo caso, o `label` do item vinha VAZIO (quem o preenche é o servidor): o
   `lesson-structure-editor` passou a espelhar a resolução, lendo os anexos do rascunho.
6. **Narrowing morto** em `lesson-published-diff.ts` (`typeof origem === 'string'`, de quando a
   origem podia ser a string "Materiais de apoio") e o Set dos anexos refeito a cada bloco no
   `inspect` do members.
7. **A a11y da lista sem título:** um leitor de tela anunciava "lista de 3 itens" sem dizer de
   quê. Hoje a `<ul>` ganha `aria-label` **só** quando não há `<h3>` — nomear nos dois casos faria
   o nome ser dito duas vezes seguidas.

⚠️ **O que foi MEDIDO e está de pé:** zero vazamento horizontal em 680, 390 e 314px de coluna (as
três larguras reais da aula), linha de 60px no kids e 44px no adulto (o alvo de toque), UM iframe
só — o do Vimeo — e o Drive virando link. A conferência é `community-kids/tmp/confere-materiais.tsx`
(descartável): ela monta o bloco nas formas que a autora consegue criar, com o CSS dos DOIS apps, e
escreve `tmp/materiais-kids.html` e `tmp/materiais-adulto.html`.

⚠️ **Consequência conhecida do backfill, e é a razão de a autora mover as coisas depois:** um bloco
que estava no apoio era alcançável de QUALQUER seção; no fim da última seção, ele só fica acessível
quando o aluno chega lá (`accessibleBlockIds` segue a seção). O que NÃO muda: a conclusão da aula,
que já contava esses blocos antes (o `toLessonDetailView` sempre os entregou).

## Cenas de aula: experimentação e demonstração

As 45 cenas manipuláveis das aulas (`activity.type` `experimentation` e `demonstration`). O MOTOR (estado,
ações, metas, relógio de quadro fixo, frases, elenco, protocolo com o members) mora em
`@sistemazero/core/learning/scene`, com o CLAUDE.md dele; aqui mora o que a criança vê e toca. A régua desta
casa vale em tudo abaixo: **toque, teclado e leitor de tela levam ao MESMO lugar.**

⭐⭐ Player e servidor rodam o MESMO motor, e a funcionalidade nasce na PRIMEIRA versão (decisão da dona,
17/09/2026): o segmento não leva carimbo de versão e o player não tem caminho para "servidor de outra versão".
O que ele tem é o `servidorRecusou` (`scene-activity.tsx`): 400/422 numa gravação de cena não é falha de rede —
tentar de novo não resolve, então a cena para, a conclusão sai da tela e a saída é "Abrir de novo" com "Esta
experiência mudou." (era "Esta atividade mudou." até 06/10/2026). Ordem de deploy e manifestos a importar:
[`docs/aulas-interativas-legado/raio-x-implantacao.md`](../../docs/aulas-interativas-legado/raio-x-implantacao.md).
Conferência visual das 45 com os componentes de produção: `bun run galeria:cenas` no community-kids.

### Mapa dos arquivos (`src/components/`)

| Arquivo | O que faz |
|---|---|
| `scene-activity.tsx` | O player (`SceneActivityView`): sessão, gravação, palpite, pergunta, rodapé e relógio. Não escreve palco nem peça de bancada. |
| `scene-prediction.tsx` | O palpite antes de mexer: as três peças do PENDENTE (`PalpiteContexto`, `PalpitePergunta`, `PalpiteOpcoes`, que o console monta) e a linha congelada depois da escolha. |
| `scene-console.tsx` | ⭐⭐ O CONSOLE: `SceneConsole`, `ConsoleFala`, `ConsoleMundo` e `ConsolePrancha`. Só moldura. |
| `scene-descobertas.tsx` | ⭐⭐ "O que você já descobriu" (`SceneDescobertas`): a lista das metas, feita com a conclusão, pendente trancada e neutra; as ações da descoberta moram nela; o player anuncia a conclusão automaticamente. |
| `scene-hud.tsx` | ⭐⭐ O PLACAR do jogo dentro do palco: `PlacarDoJogo`, `VidaDoJogo` e `CoracaoDoJogo`. |
| `scene-conclusion.tsx` | "Você descobriu!", a pergunta "Agora explique" e o "Ver a explicação" da revisita (`SceneExplicacao`, montado no fim do bloco das descobertas). |
| `scene-demo-controls.tsx` | A demonstração guiada e a `MontagemTravada`. |
| `scene-sandbox.tsx` | "Agora é sua vez". |
| `scene-frame.tsx` | A faixa de estado (`SceneReadoutBand`, com a `placa` do começo e o `valoresEscondidos` do palpite) e os botões do mundo (`botoesDoMundo`), iguais no player e na vez. |
| `use-scene-clock.ts` | `useSceneClock`, `limiarDoRelogio`, `relogioDaCena`, `estadoVistoDaCena`, `tempoDeLeitura`. |
| `use-scene-voice.ts` | `useSceneVoice`: a voz do ZAPPY (fila de MP3) e, faltando áudio, a do navegador. |
| `zappy-fala-context.tsx` | `ZappyFalaProvider`/`useZappyFala`: quem tem botão "Ouvir" na tela rege a BOCA do mascote. |
| `scene-lugar-reservado.tsx` | `LugarReservado`: o espaço acima da bancada que não encolhe. |
| `scene-bench.tsx` | O vocabulário da bancada: `Medida`, `Chave`, `Escolha`. |
| `exploration-stage.tsx` | `SceneButton` e o despacho do palco (`ExplorationStage`). |
| `scene-lesson-controls.tsx` | O despacho da bancada (`LessonSceneControls`) e as bancadas de `coordinates`, `stage-size`, `draw-loop` e `screen-reader`. |
| `exploration-pieces.tsx` | Fios e peças (`ExplorationPieces`): `world`, `lives` e a bancada do Corre Dino. |
| `experience-connection.tsx` | O fio (`ExperienceConnection`). |
| `scene-canvas.tsx` | O palco único (`SceneCanvas`, `Texto`, `usePalco`). |
| `scene-figures.tsx` | A porta única de figura (`ActorFigure`) e o de-para elenco → arte (`FIGURA_DA_ARTE`). |
| `scene-arte.tsx` | ⭐⭐ A ARTE DO JOGO no palco: `ArteSvg` (uma figura), `FundoDoCenario` (o mundo) e o relógio `RelogioDaArteProvider`/`useRelogioDaArte`. |
| `scene-3d.tsx` | A régua do 3D. |
| `scene-*-stages.tsx`, `scene-*-controls.tsx`, `experience-scene.tsx` | Palcos e bancadas por família (tabela "Cena → palco e bancada"). |
| `lib/scene-controller.ts` | `SceneController`: sessão local, segmentos e rascunho no IndexedDB. |
| `styles/scene.css` | A paleta `--color-scene-*`, o teto `max-w-scene`, o mundo espaço e as peças do console (`sz-scene-console*`, `sz-scene-prancha`, `sz-scene-placa`, `sz-scene-hud-*`, `sz-scene-placar-rotulo`) — cada app `@import`a. |

### O CONSOLE v2: dois painéis num deck (30/09/2026)

⭐⭐ Pedido dela: o bloco de experimento com olho de diretor de arte — "bonito e atrativo, intuitivo,
com o peso certo em cada área". A imagem que ela mandou (o arbusto e a reação ao toque) foi a
direção, não o gabarito; a maquete descartável (`community-kids/tmp/maquete-experiencia.tsx`, que
renderiza os componentes de PRODUÇÃO com o CSS novo por cima) foi aprovada em 30/09 depois de três
ajustes dela. Hoje o console é:

```
┌ deck (cinza-claro, 1px) ─────────────────┬──────────────────────────────────────┐
│ [SUA VEZ]           Descobertas ●○○       │ 🐲 balão do Zappy (Ouvir)            │
│ ┌1º A DESENHAR┐ ┌2º A DESENHAR┐ ladrilhos │ (pista, quando pedida)               │
│ ┏━━━━ o mundo, moldura escura de 4px ━━━┓ │ SUA VEZ · gesto cheio · bancada      │
│ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ │ O QUE VOCÊ JÁ DESCOBRIU              │
│ [↶ Desfazer] [↺ Recomeçar]               │ ✓ a conclusão · 🔒 trancada e neutra │
│ ( i  a frase da situação, largura toda ) │ [💡 Uma pista]                      │
│                                          │ palpite congelado · Agora explique   │
└──────────────────────────────────────────┴──────────────────────────────────────┘
```

- **Arquivos:** `scene-activity.tsx` (o ramo da experiência, com `desfazer`, `recomecar`, `umaPista`,
  `continuarParaPergunta` e `FraseDaSituacao` como constantes), `scene-frame.tsx` (a faixa em
  ladrilhos: `.sz-scene-faixa` com a placa e o medidor, `<dl class="sz-scene-hud">` com um
  `.sz-scene-hud-tile` por leitura), **`scene-descobertas.tsx`** (`SceneDescobertas`, a lista) e
  `styles/scene.css` (bloco "O CONSOLE v2"). O kids veste por VARIÁVEIS (`--sz-scene-deck`,
  `--sz-scene-bezel`, `--sz-scene-apoio`, `--sz-scene-momento-*`, `--sz-scene-situacao-*`,
  `--sz-scene-feita-*`, `--sz-scene-pendente-*`) em `.sz-lesson-sections .sz-scene-console`; o
  adulto e o ensaio do admin ficam com a queda neutra do `scene.css`.
- **A placa virou o MOMENTO** (`.sz-scene-momento[data-momento]`): "Sua vez" com a cena aberta,
  "Você descobriu" depois que ela fecha (`conclusao || revisita`); o "Seu palpite" saiu do código no
  full review (a faixa não é montada no palpite desde 21/09). ⚠️ O CSS mira
  `.sz-scene-placa.sz-scene-momento`: com uma classe só, a `.sz-scene-placa` base (que vem depois
  no arquivo, mesma especificidade) vencia e o momento saía cinza, sem o verde do kids. O nome da cena volta à placa só com o `<h3>`
  `sr-only` (título repetido).
- ⚠️⚠️ **Decisões dela em 30/09 que REVOGAM a maquete de 18/09:** (1) a moldura de tela de jogo é do
  PALCO (`.sz-scene-console .sz-scene-frame`: 4px na `--sz-scene-bezel`, cantos de 16px, justa em
  volta do desenho), e o console perdeu a borda de 4px com o degrau de 6px; (2) a frase da SITUAÇÃO
  mora sob o mundo, no `.sz-scene-mundo-rodape`, começando na esquerda e na largura toda (era o
  fim da coluna de ações); (3) os ladrilhos têm o valor ESCURO e a cor do par só na bolinha antes
  dele ("cada número de uma cor parecia carnaval"); (4) a descoberta pendente fica trancada e
  NEUTRA ("Ainda tem uma descoberta aqui."), e o `pedido` continua disponível na pista.
- ⚠️⚠️ **O `label` de meta pendente NUNCA entra no DOM** (é a conclusão). Travado em
  `community-kids/tests/lesson-scene-console-v2.test.tsx`, que também pina o momento, a situação
  dentro do painel do mundo e cada ferramenta perto do que ela mexe; a ORDEM do fonte está em
  `tests/scene-experience-layout.test.tsx`: faixa → mundo → situação → fala → pista → prancha →
  descobertas → palpite/conclusão.
- **Cada ferramenta mora perto do que ela mexe:** Desfazer e Recomeçar no pé do mundo; Uma pista,
  e Continuar na lista de descobertas. Os NOMES acessíveis não mudaram.
- **A ação principal do momento sai na largura toda:** o gesto sozinho (`.sz-scene-gestos >
  :only-child`) ou o botão que a bancada marca com `sz-scene-acao-principal` (hoje o "Ligar a
  reação ao toque", que passou a `tom="gesto"` enquanto a reação está desligada).
- **Duas colunas** (`@container scene-workspace (min-width: 52rem)`): a CENA com tudo o que
  sobrar e a coluna das ações em `clamp(22rem, 38%, 30rem)` (decisão dela, 01/10/2026: "a cena é o
  principal"; antes 1,15 : 1 com mínimo de 24rem, quase meio a meio no painel dividido; ⚠️ `clamp`
  e não `minmax(22rem, 30rem)`, porque um trilho com máximo fixo enche até o máximo antes de o
  `1fr` receber o resto). Os dois painéis têm SEMPRE a mesma altura (`align-items: stretch`,
  também decisão dela: "se um cresce o outro cresce"; revoga o `start` do review do console v2).
  O painel do mundo nunca rola; ⚠️⚠️ **o das ações rola SOZINHO acima de `max(20rem, 100dvh − 14rem)`, e NUNCA
  tem um rolo aninhado dentro**. A régua é o e2e `scene-workspace.spec.ts`: a 1366×768 o palco e o
  botão de executar precisam estar INTEIROS à vista ao mesmo tempo, em qualquer fonte. Os dois
  erros de 30/09, cada um de um lado: o rolo "só a bancada rola" (`.sz-scene-console-rolo`) cortava
  o botão em 35% (o e2e mede a interseção com os ancestrais que rolam); e a altura NATURAL sem
  teto passava no Windows e caía no Linux do CI, onde a DejaVu Sans é mais larga que a Segoe UI,
  a bancada mede 814-829px e a página rolava para alcançar o botão, tirando o palco da janela.
  Numa tela de 1080px o teto é ~860px e quase nenhuma bancada rola. No AMPLIADO os dois painéis
  enchem a área útil; o das ações rola sozinho e o MUNDO NUNCA ROLA POR DENTRO (o bullet seguinte).
- ⭐⭐ **O palco ENCAIXA pela altura no ampliado, em TODO palco (01/10/2026).** Relato dela: *"está
  dando uma barra de rolagem interna na área da cena... a cena é o mais importante, tem que estar
  sempre visível. Se for para ter barra de rolagem, tem que ser no card inteiro"*. Medido em 56
  experiências × 4 janelas: a regra antiga (`container-type: size` + `width: 100cqh × proporção`)
  errava a borda da moldura por 4px (o rolinho que ela viu, em TODA cena simples) e não alcançava
  palco com legenda, rodapé ou recorte estreito (altura natural, até 270px de rolagem na `camadas`).
  Hoje: o `SceneCanvas` declara em TODA moldura a proporção do que escala
  (`--sz-scene-aspect-desenho` + `sz-scene-frame--fit`: o recorte EM USO, ou a proporção efetiva da
  comparação), o `ConsoleMundo` MEDE o que não escala (bordas, legenda desenhada, texto do rodapé,
  títulos, controles de palco composto) e escreve `--sz-scene-encaixe` (`lib/scene-encaixe.ts`,
  teste `scene-encaixe.test.ts`), e a moldura lê `width: min(100%, var(--sz-scene-encaixe))`. O
  CSS avisa quando a conta vale (`--sz-scene-encaixe-ativo: 1`, só no ampliado em duas colunas).
  ⚠️ O mundo perdeu `overflow: auto`, `min-height: 0` e o `container-type`: se o palco não cabe (o
  `tilemap` recusa o encaixe com `encaixe={false}`, casas de 44px; ou a janela é baixa demais, piso
  de 160px no desenho), o mundo cresce e quem rola é o CARTÃO do mundo (`.sz-scene-console-visual`),
  com a cena inteira dentro. ⚠️ A altura disponível é a do mundo DESCONTANDO o que o cartão já rola:
  sem isso a primeira medida (palco ainda grande) mentiria.
  ⚠️⚠️ **Dois limites de largura, os dois achados medindo as 56:** (a) a COMPARAÇÃO declara
  `--sz-scene-largura-minima` = a largura em que os dois lados ainda cabem lado a lado
  (`ESCALA_ESTREITA` 0,75 × a vista de cada lado), SEMPRE que puder ficar lado a lado — abaixo dela
  o palco empilha, a altura dobra e a conta espirala (a `world` foi parar em 117px); (b) o palco
  com RECORTE ESTREITO declara o limiar como mínimo enquanto não está estreito e como
  `--sz-scene-largura-maxima` enquanto está: o recorte é mais LARGO que o desenho inteiro, então o
  encaixe o fazia crescer, sair do estreito, ficar mais alto, encolher e voltar, sem fim (a
  `variable` a 1280×600). O estado em que o palco está é o que fica; se com isso não couber, o
  cartão rola. E o pé do mundo virou UMA linha no ampliado (botões à esquerda, situação à direita,
  ideia dela) para sobrar altura ao palco; em linha a situação segue embaixo, na largura toda.
  Régua: `scene-workspace.spec.ts` ("ampliado: … cabe inteiro", `expectMundoSemRolagem`). Medido
  depois do conserto (56 × 4 janelas): o mundo nunca rola; o cartão rola só a 1280×600 (piso) e,
  a 1366×657, na `world` da aula 1 do Corre Dino (comparação + HUD alto, 114px) e na `restart`
  (HUD de três linhas, 24px).
- ⚠️ **Fonte larga no CI (Linux)**: a prancha é `grid-template-columns: minmax(0, 1fr)` (a coluna
  implícita `auto` tem o min-content como mínimo, e o rótulo sem quebra do botão de executar
  alargava a bancada: a 320px a página rolava de lado) e os gestos (`.sz-scene-gestos >
  [data-tom]`, idem nas ações da descoberta) QUEBRAM linha (`white-space: normal; height: auto`).
  Para reproduzir aqui: o spec de diagnóstico injeta `* { font-family: Verdana !important }`
  (largura parecida com a DejaVu) e rode `bunx playwright test --config
  playwright.scenes.config.ts` com `SCENE_E2E_PORT` livre (o Playwright RODA nesta máquina para
  este harness; o que não abre é o `chromium.launch()` avulso num script).
- ⚠️⚠️ **Painel que ROLA é `position: relative`** (`.sz-scene-console-visual`,
  `.sz-scene-console-actions` e o `.sz-scene-workspace-card`, 01/10/2026). Um `sr-only` é
  `position: absolute` e toma como bloco contentor o ancestral POSICIONADO mais perto: o
  "Descoberta 2, trancada." da lista, parado abaixo da janela, esticava a área de rolagem do
  DIÁLOGO ampliado (`fixed`) em vez de a do painel (medido: `scrollHeight` 810 contra 768 de
  janela só por causa dele). No Linux do CI, com a lista mais alta, o `scrollIntoView` do
  resultado rolava o diálogo em 51px e o "Voltar à aula" saía da janela (e2e "fichas cabem em
  1366x768, painel 320"); no Windows o span cabia e nada rolava, por isso não reproduzia nem com
  Verdana. `tests/scene-console-bloco-contentor.test.ts` impede a declaração de sumir.
- **Full review de código (30/09/2026), o que mudou:** (a) o momento com as duas classes (acima);
  (b) os palcos COMPOSTOS (`tilemap`, `same-rules-new-skin`, `unique-names`) voltaram a ter a
  moldura nos desenhos de dentro (a regra "filho direto" os tinha deixado sem nenhuma); (c) a
  caixa da pista entra à vista quando o botão (na lista, mais abaixo) a pede (`pistaRef` +
  `scrollIntoView nearest`); (d) a guarda de rolagem da pergunta olha também os ancestrais que
  rolam por dentro (`estaAVista`); (e) `LessonSectionStatus` tira repetidos DEPOIS da troca da
  autoria e diz "Tudo pronto nesta parte!" na última seção (`ultima`); (f) o adulto e o kids sem
  avisos novos de especificidade no biome. ⚠️ Dois achados desse review foram REVERTIDOS pelo e2e
  no mesmo dia: o "mundo não rola no ampliado" (o e2e exige o painel inteiro à vista, e quem
  encaixa o palco é o `--fit`) e o "código morto" do `--fit` (ver "Duas colunas").
- **Review VISUAL nas 59 cenas (30/09/2026, prints do `tmp/confere-console-v2.tsx`), o que mudou:**
  (a) ⚠️ a lista de descobertas sumia abaixo da dobra dentro do painel que rolava por dentro numa
  bancada alta (`lives`, `score`, `entity-state`); a resposta final foi tirar TODO rolo interno em
  linha (a página rola; ver "Duas colunas") — o "só a bancada rola" (`.sz-scene-console-rolo`) durou
  um commit e caiu no e2e; (b) **bandeja sem controle some** (`.sz-scene-prancha:not(:has(button, input, …))`): a
  `tilemap` põe o rádio da letra dentro do palco e saía um "Sua vez" vazio; (c) **valor longo no
  ladrilho** ganha `data-medida="media|longa"` (>12 e >18 caracteres) no `scene-frame.tsx`: degrau
  menor e, muito longo, a linha toda (13 cenas quebravam em 2-3 linhas: "4 quadros por segundo",
  "tocando · 8 por segundo"); o ladrilho é `justify-content: space-between` para o valor alinhar
  quando o rótulo tem duas linhas; (d) **palco com legenda ou rodapé** (`aim`, `camera`, `velocity`,
  `contact`…): a moldura escura vai no `svg` e o texto fica fora dela, sobre o cartão
  (`.sz-scene-frame:has(> svg:first-child + :is(svg, p))`); (e) **o gesto toma a linha** e os
  botões do relógio ficam à esquerda na de baixo (`SceneButton` expõe `data-tom`; `.sz-scene-gestos`
  é `justify-start`): "Mais devagar" caía sozinho e centrado em `gravity`/`impulse`. ⚠️ Ficou para
  ela decidir: o cartão do mundo NÃO estica (o cinza do deck aparece sob ele numa bancada alta) e a
  moldura navy some nas cenas do espaço (o bezel sobre `#0b1020`); e a `aim` desenha o mundo
  transladado dentro do SVG (moldura dobrada, é a cena). ⚠️ No print ESTÁTICO os botões saem
  apagados (`ready` é falso sem hidratação): não é defeito.
- **Review do lote (30/09/2026), o que ele mudou:** (a) ⚠️⚠️ **a pílula "Rodando/Parado" sobre o
  palco SAIU** — ela cobria o texto que ~20 dos 30 palcos com relógio desenham no canto de cima
  ("Pronto para começar", "quadro 0", os corações do `VidaDoJogo`); os dois cantos de cima são zona
  de HUD dos palcos e o ▶ já diz "Parar/Soltar o tempo"; ela também não estava em nenhum quadro da
  maquete aprovada; (b) **a moldura escura é só do filho DIRETO do mundo**
  (`.sz-scene-console-mundo > .sz-scene-frame`): a regra por descendente alcançava o `.sz-scene-frame`
  DENTRO do retrato do palpite (moldura dobrada de 8px com meias-luas), a miniatura da `screen-reader`
  e os dois lados da comparação, e a utilitária `[&_.sz-scene-frame]:border-0` do retrato perde para
  a regra sem camada; (c) os ladrilhos e o momento ficaram nas MEDIDAS da maquete (rótulo
  .6875rem/800, valor 1.25rem/1.1, momento .75rem com `.3rem .75rem`; a bolinha neutra é o
  `muted-foreground` opaco); (d) os dois-pontos entre rótulo e valor voltaram, SÓ para o leitor de
  tela, via `dt::after` visualmente escondido (o Chrome expõe o conteúdo gerado; um `<span>` dentro
  do `dt` quebraria os testes que acham o `dt` pelo `textContent` exato); (e) as duas placas da
  faixa vão numa peça só (`.sz-scene-placas`): com três filhos no `space-between` o medidor caía de
  linha quando o título é repetido; (f) `SceneDescobertas`: cada item ganhou "Descoberta N, feita/
  trancada" `sr-only` e a linha de ações só existe com uma ação de verdade (`Children.toArray`, porque
  um array de `null` é truthy); (g) código morto apagado: o botão de som avulso (só existe na cena
  do som, onde é chave da bancada), `sz-scene-frame--fit`/`--sz-scene-aspect`/`proporcao` do canvas
  e o `data-momento="palpite"` do CSS. Testes: `scene-descobertas.test.tsx` (novo) e a ação principal
  em `scene-touch-response.test.tsx`.
- ⚠️ `scene-motor-3d-consertos-5b.test.tsx` e `lesson-scene-design.test.tsx:178` pinam as classes
  `text-scene-a`/`-b-ink`/`-alert`/`-leaf` no `dd` da faixa: elas ficam, e é por elas que o CSS
  pinta a bolinha (`.sz-scene-hud-tile dd.text-scene-a::before`). O medidor marca a bolinha feita
  com `data-feita` na `.sz-scene-medidor-bolinha` (`lesson-scene-experiencia.test.tsx` lê por ele).
- ⭐ **O fundo do jardim não cobria o palco** (achado da maquete, defeito de produção): um
  `<image>` de SVG que aponta para OUTRO SVG não manda no encaixe de dentro — o `slice` de fora
  vale só para a caixa dele e a raiz apontada ajustava por "meet", deixando ~13px vazios de cada
  lado. `jardimSvgUrl('jardim', { cobrir: true })` (`@sistemazero/studio/arte`) põe o `slice` na
  raiz; as duas cenas do jardim o pedem e `scene-touch-response.test.tsx`/`scene-found-counter.test.tsx`
  travam a regressão.

### O CONSOLE de 18/09/2026 (histórico: a arrumação que o v2 acima refinou)

⭐⭐ Relato dela, depois que as figuras passaram a ser as do Jogo 2D: *"a aparência geral da experiência, e
isso conta instrução do Zappy, cena e controles da cena, tem que parecer que são uma única unidade e fazem
parte de um jogo, para instigar a criança a realmente querer fazer"*. Antes disto o bloco eram QUATRO
retângulos em volta de um desenho de jogo — o cartão do bloco, o balão do Zappy, a moldura da faixa e as
caixas da bancada —, com raios que nem conversavam (20 / 16 / 12).

Hoje é um bloco só (`scene-console.tsx`), nesta ordem:

```
┌─ console ─────────────────────────────────┐
│  [placa]   x 300   y 150        ●●○       │  ← a faixa, no molde do drawScore do jogo
│ ┌──────────── o mundo ──────────────────┐ │
│ └───────────────────────────────────────┘ │
│  🐲 a instrução do Zappy, largura cheia   │  ← e a PISTA logo abaixo dela
│ ╭─ prancha ────────────────────────────╮  │
│ │ [gesto]  [medida]  [chave]           │  │
│ ╰──────────────────────────────────────╯  │
│  o retorno da descoberta                  │
└───────────────────────────────────────────┘
   Desfazer · Recomeçar · Uma pista   Conferir   ← o rodapé ficava FORA do console (18/09; desde
                                                   30/09 estão no pé do mundo e na lista de descobertas)
```

⚠️⚠️ **O MATERIAL continua sendo o do APLICATIVO.** Ela viu três propostas na maquete e escolheu o
meio-termo ("Proposta B"): a ARRUMAÇÃO é nova, mas o cromo segue vestindo o tema do perfil (cartão, borda,
cor de ação), e não o deck escuro do jogo. Isso PRESERVA a regra "mundo é o jogo, cromo é o tema" — o que
mudou foi só onde cada peça mora. Quem veste o jogo é o que está DENTRO do palco, mais o placar.

- ⚠️ **O Zappy ganhou faixa PRÓPRIA, e não um balão por cima do mundo.** Ela viu as duas na maquete: o
  balão sobre o cenário tapava a régua do topo e a marca do `0, 0` — justamente o que a cena do endereço
  ensina. Pôr o balão sobre o desenho ainda exigiria cada um dos 45 palcos reservar essa faixa.
- ⭐⭐ **A PISTA mora colada na fala do Zappy**, e não no pé do bloco. Relato dela na maquete: *"não
  consegui ver onde apareceu a pista"*. Ela nascia depois do rodapé, longe da instrução que a criança
  acabou de ler e fora do console; quem pede ajuda é justamente quem vai reler a instrução.
- **A conclusão** ("Você descobriu! Agora explique") entrou no console, abaixo do mundo, na
  `.sz-scene-console-conversa` — é o mesmo lugar em que o palpite pergunta. ⚠️ A margem no TOPO dela é
  load-bearing: sem ela o cartão encostava no mundo, e ela reparou na maquete.
- **A comparação guardada** ficou FORA do console: ela é um segundo mundo, e dois mundos dentro da mesma
  moldura leem como uma coisa só. O RODAPÉ também: as ferramentas e o "Conferir" são o que a criança
  faz COM a cena, e dentro da moldura viravam mais uma faixa. ⚠️ Substituído em 30/09 (console v2):
  a comparação mora no painel das AÇÕES, depois da lista de descobertas; Desfazer/Recomeçar no pé do
  MUNDO; Uma pista/Continuar na lista.
- **A "Agora é sua vez" usa o MESMO console** (`scene-sandbox.tsx`), com a fala do Zappy chegando
  pela prop `fala`: ela é a experimentação continuando, então não pode ter outra cara.
- ⚠️ As três ferramentas do rodapé passaram de `tom="discreta"` (fantasma) para **`tom="ferramenta"`**
  (contorno). Relato dela: *"quando eu olho parece que são três textos, e quando passo o mouse também nada
  muda"* — o kids mantém o fantasma PLANO de propósito, e o contorno já ganha o relevo e o levantar do app.

**O PALPITE mora no MESMO console**, na ordem contexto → cena parada → pergunta → opções. Desde
21/09/2026 ele não monta a prancha, a faixa, o medidor, o rodapé nem controle algum, mesmo
desativado. `ScenePredictionPreview` desenha somente o retrato inicial sem gesto. Depois da escolha,
a experiência completa é montada. A trava do motor em `dispatch` e `action.current` permanece como
defesa, mas não é usada para justificar controles confusos na tela do palpite.

#### A conferência contra a MAQUETE (18/09/2026) — 7 diferenças

⭐⭐ Ela olhou a tela e disse: *"essa imagem é como você fez a maquete e me disse que ia ficar
assim; essa aqui é como realmente ficou. Está bem diferente, não foi isso que eu aprovei"*. Estava
certa. O `.tsx` da maquete eu já tinha apagado, mas o HTML dela sobreviveu em
`community-kids/tmp/maquete-console.html`, e foi ele que serviu de gabarito. As diferenças, todas
consertadas:

1. ⚠️⚠️ **A MOLDURA.** A maquete é `border: 4px` com `box-shadow: 0 6px 0` (o degrau do 3D do
   Brilliant, na cor da linha do tema) e raio 16; saiu `border: 1px` e sombra nenhuma. É o que faz
   o bloco parecer um console em vez de mais um retângulo, e foi a diferença nº 1 da tela dela.
2. ⚠️⚠️ **A PLACA sumiu fora do palpite.** Na maquete ela mostra o NOME da cena sempre, e vira
   "Seu palpite" na hora de arriscar. Eu a tinha deixado só no palpite, argumentando que o título
   já estava no bloco — mas quando a seção já disse o nome o `<h3>` vira `sr-only`, e aí a placa é
   a ÚNICA vez que o nome aparece.
3. ⚠️⚠️ **A PEÇA da bancada tinha o dobro da altura.** A maquete é uma linha
   (`rótulo · − ▬▬ + · valor`, 62px); a `Medida` de sempre são duas, com `p-4` (90px). Hoje é uma
   linha onde o rótulo cabe — ver o comentário da `Medida` em `scene-bench.tsx` — e o padding da
   maquete nos dois casos, o que encolhe a prancha nas 45.
4. ⚠️⚠️ **Um CARTÃO ARREDONDADO dentro da cena** (a queixa dela, textual: *"na maquete é reta"*):
   o `ScenePredictionPreview` traz uma moldura própria, e no palpite ela virava um segundo cartão
   dentro do console. A regra que zera a moldura do mundo passou a alcançá-lo.
5. ⚠️ **A ordem na conclusão.** A maquete é mundo → conversa → situação → prancha; tinha saído com
   a situação antes da conversa. E o palpite CONGELADO ("Seu palpite: X · Trocar") ficava solto
   ACIMA do console, quebrando a unidade logo na primeira linha.
6. ⚠️ **O desfoque da cortina do palpite não existe na maquete** — eu o tinha somado para as notas
   não soprarem a resposta. A maquete manda, e o risco fica anotado no `ConsolePrancha`.
7. ⚠️⚠️ **`grid gap-3 sm:grid-cols-2` em dez bancadas.** A maquete usa `auto-fit` com piso de
   17rem; o `sm:` olha a JANELA, e num celular (ou na aula dividida ao meio) ele ligava as duas
   colunas com 151px cada. MEDIDO no navegador: seis cenas passavam da moldura com rolagem lateral
   (`stage-size`, `hitbox`, `entity-state`, `camera-3d`, `pick-ray`, `world`). Virou
   `.sz-scene-pecas`. Depois da troca: zero vazamento a partir de 358px de coluna útil.

⚠️ **O que NÃO é diferença, e foi medido:** o balão do Zappy do produto já tem a borda de 2px na
cor da unidade e o bico, como o da maquete — e o MASCOTE só aparece no kids, que é quem injeta o
`renderInstruction` com ele. No ensaio de autoria do admin e na comunidade adulta o balão sempre
saiu sem Zappy e com a borda cinza, desde antes deste trabalho.

⚠️ A conferência das 45 é `community-kids/tmp/confere-console.tsx` (descartável): ela monta o BLOCO
inteiro de cada cena, confere placa, ordem, moldura e padding, e escreve `tmp/console-45.html` para
abrir no navegador.

#### Full review do próprio lote (18/09/2026) — 8 achados

Correção de review é código novo e merece review, e esta rodada pagou. Três dos oito são perdas
silenciosas do refator (o console substituiu peças que ninguém remontou); os outros cinco são
defeitos que o desenho novo criou.

1. ⚠️⚠️ **A placa "Seu palpite" tinha sumido** — ver acima. Era a legenda do cartão que o console
   substituiu; o CSS dela já existia e ninguém a usava.
2. ⚠️⚠️ **A faixa aparecia no palpite com os valores VIVOS**, respondendo a pergunta. Virou o `?`.
3. ⚠️ **O medidor de descobertas aparecia no palpite** dizendo "0 de 3" antes do primeiro gesto.
4. ⚠️⚠️ **A "Agora é sua vez" ficou com a fala FORA do console.** Ela é a experimentação
   continuando, e era a última sobra do desenho antigo: o balão do Zappy solto acima da moldura. O
   player passa o balão pela prop `fala` do `SceneSandbox`, que o põe na `ConsoleFala`.
5. ⚠️⚠️ **O `.sz-scene-console-conversa` era renderizado SEMPRE.** Vazio, as margens de cima e de
   baixo colapsavam num vão morto de 12px entre a frase da situação e a prancha, em toda cena e o
   tempo todo. Hoje a caixa só existe com conclusão dentro.
6. ⚠️⚠️ **O MOLDE da faixa media com "?".** O `LugarReservado` reserva a altura do pior caso, e
   medir com "?" (que cabe sempre numa linha) faria a faixa CRESCER no instante em que a criança
   responde e os números voltam — exatamente o pulo que ele existe para impedir. Hoje `lista()`
   recebe `escondidos` e o molde passa `false`. ⚠️ Medir com o valor real é seguro porque o molde
   é `aria-hidden`, invisível e sai na mesma passada de layout: ele nunca chega à tela nem ao SSR.
7. ⚠️ **A caixa da pista e a frase da situação encostavam nas bordas do console** (a pista também
   no mundo logo abaixo): as duas são filhas diretas da moldura e não tinham respiro. A pista
   ganhou `mx-3.5 mb-2.5`; a situação, uma regra por `[data-lugar-reservado='situacao']`.
8. ⚠️ **`D_DO_CORACAO` lia `arvore()[0]`**, que é o `<defs>` quando o pincel registra um degradê.
   Hoje procura pelo `tag` e lança se não achar — roda uma vez, na carga do módulo.

⚠️ **O que foi MEDIDO e está de pé:** os rótulos do placar em 600, 524, 390 e 314px de palco (o
piso de 12px na tela faz a letra crescer até 23 unidades no menor) não encostam no selo do canto
nem saem do enquadramento; o `inert` não é emitido quando `fechada` é falso; e os avisos sobre o
palco são `absolute` DENTRO do mundo, então o `overflow: hidden` do console não os corta.

### O placar é o do Jogo 2D (`scene-hud.tsx` + `@sistemazero/studio/arte`)

⭐⭐ Relato dela no mesmo dia: *"quando tiver placar dentro da cena, ou em algum outro elemento, a gente tem
que seguir o mesmo design lá da extensão Jogo 2D"*. Estava certa — a cena tinha inventado DUAS linguagens de
placar que não existem em jogo nenhum: o `Cartao` das cenas de número (um retângulo 176×92 com `rx=16` e
borda de 2px) e o HUD solto da `lives` (número 30 à direita, com corações desenhados à mão num terceiro
path). Havia ainda um QUARTO coração, o da ficha do `enemy-type`.

- O jogo escreve o placar com `drawScore` (`game-2d/runtime/arcadeKitsHud.ts`): `label + ' ' + valor`, numa
  linha só, `bold` na fonte da interface, **sem caixa e sem sombra**, à esquerda. As vidas são
  `drawSpriteHealth`: corações vetoriais, lado 22 e vão 6.
- **`PlacarDoJogo` tem duas FORMAS.** `linha` é o `drawScore` literal, e vai onde a cena desenha a TELA DO
  JOGO por dentro (o "Pontos: 3" da `variable`): ali o que a criança precisa reconhecer é o HUD do jogo
  dela. `empilhado` é a adaptação para os CONTADORES da cena (o placar da `score`, os cactos da `restart`, a
  base da `acceleration`, o placar da `lives`), que ela lê de relance enquanto mexe na bancada: mesma forma
  — sem caixa, número gordo, tinta do par —, só que o rótulo sai menor e em versalete acima do número, na
  régua da faixa de estado. Num jogo o HUD tem a tela inteira; aqui ele divide 600 × 310 com a pista.
- ⚠️⚠️ **A versalete é do CSS (`.sz-scene-placar-rotulo`), nunca um `.toUpperCase()` no JSX**: o texto do
  palco é vestido pelo elenco e varrido por teste (o "o elenco veste a cena INTEIRA" do kids lê o texto
  visível), e um "DINO" em caixa alta no DOM escaparia da varredura.
- ⚠️⚠️ **O coração vem de `@sistemazero/studio/arte`** (`caminhoDoCoracao`, portado verbatim do runtime e
  travado por paridade em `arte/__tests__/paridade.test.ts`): um `0.3` virado `0.31` na covinha reprova dois
  casos. Ele é calculado UMA vez numa caixa 1 × 1 (`D_DO_CORACAO`) e usado como `<path transform>` — a
  `contact` desenha dez por quadro, e um `PincelSvg` por coração a cada render seria caro sem mudar um pixel.
  `CoracaoDoJogo` ancora na PONTA DE BAIXO (é assim que os palcos o penduram); `VidaDoJogo` ancora no canto
  de cima, como o `drawSpriteHealth`, e é quem desenha a FILA.
- ⚠️ A vida PERDIDA é o mesmo desenho em CONTORNO, no vermelho da vida (era um cinza inventado na
  `enemy-type`): o lugar dela continua à vista, e é o que permite contar quantas faltam.
- ⚠️ No jogo o HUD é branco porque o fundo é escuro; na cena o céu é claro, então a TINTA vem dos tokens da
  cena (e o halo de 3px do `scene.css` faz o resto).
- ⚠️ Com o console, as varreduras que montam as 45 cenas passaram a montar também a bancada do palpite, e
  três delas encostaram nos 5 s de fábrica do bun. Ganharam prazo PRÓPRIO (30 s): é tempo, não regra.

### O player (`scene-activity.tsx`)

**O percurso da experimentação tem sete estados, sempre na mesma ordem e cada um no seu lugar:** (1) palpite
com o palco coberto; (2) palpite congelado numa linha encostada no palco; (3) "✓ Descoberta N de M" logo
abaixo do palco, na hora do gesto; (4) palpite retomado quando a meta que o responde cai; (5) "✓ Você
descobriu!" + "Agora explique", com o foco na pergunta; (6) certo ou errado com ícone, cor e palavra, e a
regra da cena só depois de responder; (7) "✓ Guardado". Dar a cada tempo o seu lugar é o que impede a tela de
contar a atividade em relógios que não conversam (o palco no presente, um cartão no passado).

- ⚠️⚠️ **Cumprir o objetivo não encerra a cena.** Nada que trava olha `result.passed`: nem o `fieldset` (um
  `<fieldset disabled>` desliga todo `<button>` de dentro, e a cena concluída abria morta ao reabrir a aula),
  nem o guarda do `action.current` (os botões ficariam clicáveis e mudos), nem os gestos diretos no desenho.
  Trava só `!ready || conflict` (gravação abrindo ou aberta em outro lugar) e o palpite pendente; o
  `demoMode` separa os dois tipos de bloco.
- ⚠️⚠️ **A conclusão é um LATCH (`conclusao`), não um espelho de `result.passed`.** Em `layers` e
  `jump-sound` a montagem precisa ficar ASSENTADA, e mexer depois de concluir faz `passed` voltar a falso. O
  latch manda na renderização (a pergunta não some) e no ENVIO (`descobriu = conclusao || result.passed`).
  O servidor também nunca rebaixa um `passed:true`.
- **A frase de sucesso é uma só, vestida** (`fraseDeSucesso` = `sceneSuccess(cena, cast, sceneTargets(activity))`,
  que dá à missão restrita a frase dela): o efeito da conclusão nunca escreve o `result.feedback` cru.
- **As metas exibidas são as que ESTA atividade cobra** (`sceneTargets(activity)` em `sceneGoals` e
  `evaluateExperimentation`): sem isso uma missão de uma meta mostraria as três do modelo e a barra não fecharia.
- ⚠️⚠️ **Concluir NÃO para o relógio**: nas cenas em que o mundo anda sozinho a última meta cai no primeiro
  quadro do que a criança devia olhar (o anel da `group-loop`, os tiros da `cooldown`). O que para o ▶ está em
  "O relógio".

**O palpite (`scene-prediction.tsx`).** `content.prediction` só chega quando foi autorado no bloco; o core não
acrescenta mais o modelo da cena automaticamente.
- ⚠️ Não é o `checkpoint`: não vale nota, não entra na sessão da cena e sobe em `answers.prediction` junto da
  tentativa, para o relatório do professor. A retomada é neutra: "Seu palpite: … Ao testar: …", sem acerto,
  erro, verde ou âmbar avaliativo.
- ⚠️⚠️ **Opções são BOTÕES** (`aria-current` na escolhida, `aria-disabled`), nunca rádios: num grupo de
  rádios a SETA escolhia, congelava o palpite e mandava uma tentativa por seta. A pergunta mora no `legend`.
- ⚠️⚠️ **O palpite pendente não monta a experiência**: só contexto, retrato, pergunta e opções. Por isso não
  há bancada `inert`, valores `?`, controle estático ou botão "Ouvir a tela" duplicado. O ponto único dos
  gestos ainda recusa qualquer despacho prematuro como proteção de estado.
- **Guardado no `localStorage`** (`sz:scene-prediction:<scope>`, scope = perfil, aula, bloco e revisão) com a
  IMPRESSÃO da pergunta (enunciado e opções): pergunta diferente descarta o palpite, porque o deploy troca a
  previsão do modelo sem mudar o `scope`.
- Congela no primeiro gesto: o "trocar" (44px) só existe sem gesto, sem ação além de pistas e sem meta caída
  (`trocavel`). É revelado quando a meta `revealOn` cai (sem ela, na conclusão). Não tranca a REVISITA.
- ⚠️⚠️ **O retomado tem dois tempos:** a comparação neutra (`fraseDoPalpite`) aparece junto do aviso da
  descoberta e some no gesto seguinte (`palpiteNaHora`); a linha permanente repete "Seu palpite: … Ao
  testar: …". Na revisita sem palpite guardado, nada.

**Conclusão automática, pista e missão restrita (27/10/2026).**
- O botão **Conferir foi removido de todas as experiências**, por decisão do responsável. As
  descobertas são reconhecidas durante os gestos e os testes; não há confirmação extra. Zappy,
  lista de descobertas e Uma pista orientam a exploração. Não recriar a antiga resposta “Ainda não”.
- **Continuar ↓** (`tom="gesto"`) continua levando o foco à pergunta após concluir, somente quando
  ela estiver fora da janela (`IntersectionObserver`). Na revisita ele não aparece.
- **Um azul cheio por vez:** o gesto da cena (`gestoEmDestaque` do `botoesDoMundo`) apaga quando o "Continuar"
  acende.
- **"Uma pista"** entra ABAIXO da instrução, que nunca some (quem pede ajuda é quem vai relê-la), com o degrau à
  vista ("Pista 1 de 3"). O degrau volta do servidor (`saved.hintsUsed`); o botão desliga no último degrau e
  SOME ao concluir (o clique mudo contava pista para o professor). Pedir pista não é gesto: não apaga o aviso
  da descoberta nem congela o palpite. A caixa não é região viva; a pista é anunciada no clique. ⚠️ A ação tem
  três degraus (`SCENE_LIMITS.hint`) e o editor aceita dez pistas: a tela mostra todas, a evidência satura em
  três.
- ⚠️ **Missão restrita sem pistas do professor** (`setup.goals` diferente das metas de fábrica, lidas por
  `sceneSetupGoals`, que ignora meta que saiu do catálogo): a escada é UM degrau, tirado da meta que falta
  ("Tente: …"), porque a escada do modelo mandava mexer no eixo que a aula não cobra. Só o player encolhe: o
  members confere `hintsUsed` contra os três do modelo.
- ⚠️ Substituído em 30/09 (console v2): não há mais rodapé de ferramentas (Desfazer/Recomeçar no pé
  do mundo, Uma pista/Continuar na lista de descobertas). Histórico: ferramentas à esquerda, o caminho
  para a frente à direita (`ml-auto`). ⚠️ Os NOMES acessíveis das
  ferramentas são o contrato dos testes; abaixo de 480px elas ficam só com o ícone (`min-w-11`).

**Conclusão e revisita (`scene-conclusion.tsx`).**
- **Revisita = o resultado guardado CONGELADO no primeiro render** (`guardado`: `saved.result`, ou
  `rehearsal.results` no ensaio do admin): concluir agora não vira revisita no meio do gesto. Na revisita o
  palpite não tranca, a pergunta não aparece e não há Conferir; o console nasce em "Você descobriu" (a pílula
  do momento e a lista das descobertas), e o "Ver a explicação" fica FECHADO no fim do bloco "O que você já
  descobriu" (a regra e, quando `verifiedBy === 'server'`, o `feedback` guardado). ⭐ Em 01/10/2026 o cartão
  verde "✓ Você já descobriu isto." que ficava embaixo do título SAIU (decisão dela: o console já dizia isso
  duas vezes); o que não podia sair era a explicação, porque na revisita o cartão "Você descobriu!" com a
  pergunta não aparece e a regra e o porquê só existiam ali. É verdade com o palco vazio, pela metade ou
  montado: sobrevive ao "Recomeçar" e ao F5.
- **Ao concluir**, na primeira vez e só depois de GESTO: "✓ Você descobriu!", foco na pergunta (sem pergunta,
  na faixa), anúncio e gravação na hora. A pergunta fica no `legend` focável, com anel de respiro
  (`data-anel-com-respiro`).
- ⚠️⚠️ **A regra da cena só aparece DEPOIS de responder** (sem pergunta, na hora): nascendo junto da pergunta,
  ela era a resposta com quase as mesmas palavras.
- ⚠️⚠️ **Opções da pergunta são botões** (`aria-current`, `aria-disabled`; o `disabled` tirava o foco de quem
  acabou de acertar) e **ignoram o TOQUE (`detail > 0`) nos primeiros `TEMPO_PARA_LER_A_PERGUNTA_MS`**: o toque
  em série no gesto que conclui caía numa opção. O teclado responde na hora. A tela só rola se a pergunta está
  fora da janela (`block: 'nearest'`).
- **Certo** mostra o `feedback` do servidor (a explicação do professor) e a regra; **errado** é âmbar com a
  palavra do servidor (o gabarito não sai de lá); `PERGUNTA_MUDOU` oferece "Abrir de novo" e a frase desenhada é
  a do vocabulário do app (`copy.cena.perguntaMudou`, ver "A linguagem das telas de aula"). Resposta enviada
  com a cena DESFEITA vira a caixa neutra "Para conferir, deixe a cena como estava quando você descobriu."
  (`aguardaCena`), nunca âmbar. ⚠️ Toda região viva (esta e a de anúncios) existe SEMPRE, com o
  texto por dentro: montada junto do conteúdo, não é anunciada.

**Gravação.**
- Batida de 1 s, mais `online`, `pagehide`, aba escondida e desmontagem; concluir grava na hora. Segmentos em
  `…/learning-progress` e tentativa em `…/learning-attempts`, sempre com `x-sz-viewer`. A sessão da cena
  sobe em `sceneCheckpoint`, a resposta da pergunta em `checkpoint`, o palpite em `prediction`. Rascunho local
  por `scope` e aba (`sz:experience-tab:<scope>`).
- ⚠️⚠️ **Reenvio só com algo novo:** a assinatura é escolha, descobertas e montagem assentada (na
  demonstração, cada volta até o fim). Com a montagem desfeita só uma RESPOSTA nova sobe; remontar reenvia
  sozinho. Sem isso subia uma tentativa por segundo enquanto a criança lia a pergunta.
- ⚠️⚠️ **O carimbo do envio é gravado DEPOIS da resposta:** carimbado antes do `await`, uma falha de rede o
  deixava igual à assinatura para sempre e nada mais saía. O POST é idempotente pelo `attemptId`.
- ⚠️ **`attemptId` novo a cada resposta nova e quando o servidor recusa:** o members reavalia pelo checkpoint
  dele, e com o id fixo `findAttempt` devolveria a tentativa reprovada para sempre. Repetir um pedido perdido
  nunca cria tentativa.
- ⚠️ **O `flush` recebe a escolha da pergunta por PARÂMETRO:** reatribuído a cada render, o que o clique
  alcança é o do render anterior, com a resposta vazia.
- O rodapé só fala de gravação: "✓ Guardado" / "Guardando…" depois de concluir; "Ainda não ficou guardado."
  quando o servidor recusa (na demonstração, "Veja de novo até o fim." + "Tentar de novo"); 409 = "Esta
  experiência mudou ou está aberta em outro lugar." + "Abrir de novo" (depois de um deploy o 409 é quase sempre
  revisão nova do bloco ou regra nova); falha de rede = uma frase + "Tentar salvar". Cópia local que falha e
  rascunho recusado ("Continuamos de onde você parou.", sem tom de erro) não assustam. Na vez, nada.
- ⚠️⚠️ **Gravação RECUSADA não é recusa da criança** (`servidorRecusou`): 400/422 no envio param a cena, tiram
  da tela a conclusão que o servidor não aceitou e mostram "Esta experiência mudou." + "Abrir de novo" (sem
  "versão" no texto). Sem isso o 400 prometia "a gente guarda quando voltar" para sempre. A ordem de deploy
  (members antes de kids) está no raio-x.
- ⚠️⚠️ **Sem ensaio em volta, o avaliador de VERDADE** (`evaluateLearning(previewContent, …)`): a prévia sem
  provedor aprovava qualquer resposta, e o professor nunca lia a explicação que escreveu.

**Voz, som e anúncios.**
- ⭐⭐ **A voz do ZAPPY vem primeiro (17/09/2026).** `activity.vozes` é o dicionário `texto falado → MP3`,
  gerado na AUTORIA pelo botão do admin (guia operacional: `docs/voz-do-zappy.md`). O player monta a
  `falaDoOuvir` de sempre e pergunta ao core `filaDeVoz(falaDoOuvir, activity.vozes)`: ⚠⚠ TUDO OU NADA —
  faltando o áudio de QUALQUER trecho (a pista que o motor monta na hora, a legenda "Parte N"), a fala
  inteira sai na voz do navegador. Misturar as duas numa leitura — o Zappy dizendo a instrução e a voz do
  sistema emendando a pergunta que TRANCA o palco — seria pior que qualquer uma sozinha. O botão aparece
  com `vozDoZappy || voz.temVoz`: com dicionário, a cena fala num aparelho sem voz de sistema nenhuma.
  ⚠⚠ O hook toca a fila num ÚNICO `<audio>` reaproveitado (no iOS o destravamento pelo gesto vale para o
  ELEMENTO; um `new Audio()` por trecho calaria a fala no meio, só no iPhone), e um erro de áudio cai para
  a síntese do que falta em vez de deixar a criança no escuro.
- ⭐⭐ **A BOCA do mascote anda com o áudio (17/09/2026).** O `.riv` do balão (`fala.riv`, no kids)
  monta PARADO e só anima enquanto sai som. O estado nasce aqui e chega ao mascote — que é asset do
  KIDS e entra por SLOT — pelo contexto `zappy-fala-context` (`{podeFalar, falando}`): o provider
  embrulha o `{mascot}` no `dialogue-block.tsx` e o `player.renderInstruction(...)` no
  `scene-activity.tsx`, e o que conta é a POSIÇÃO na árvore, não onde o elemento foi criado. ⚠️ Na
  cena, `podeFalar` sai da MESMA expressão que decide o botão (`podeOuvir`), nunca de uma cópia —
  um Zappy parado esperando um botão que não existe seria o pior dos dois mundos. ⚠️ Os outros seis
  call sites do `renderInstruction` (pista, feedback, entrega por galeria, ação de plataforma,
  prévia) NÃO provêem o contexto: sem áudio para acompanhar, o mascote anima como sempre animou.
  O contrato ponta a ponta é cobrado no kids (`tests/zappy-fala.test.tsx`), que é onde o mascote existe.
- **"🔊 Ouvir"** (`useSceneVoice`, `speechSynthesis` em pt-BR) aparece sem `instructionAudioUrl` e só com
  `temVoz` (a API existe E há voz em português, ou a lista ainda está vazia; recalculado no `voiceschanged`). O
  hook devolve `{ temVoz, falando, falar, parar }`. Ele lê o que PEDE resposta agora (instrução, pergunta do
  palpite com as opções, pergunta final, retorno, pista), fala DENTRO do gesto (o Safari do iOS só aceita o
  `speak()` na ativação; o pedido de foco das mídias vai sem `await`), uma fala por frase (o Chrome corta fala
  longa) e só cancela a fila se for o dono. ⚠️ Com vozes e nenhuma pt, cala: sotaque inglês lendo português é
  pior que nada. Substituído (16/09/2026): `disponivel` → `temVoz`, porque com vozes sem português a tela dizia
  "Voz: ligada" e nada falava.
- **Som só onde `sceneEmitsSound(cena)`** (régua de legalidade do core; hoje só a `jump-sound`). Na
  experimentação dela o som é a chave "Som" da bancada (`SomDaBancada`: uma `Chave` com `aria-pressed`, dentro
  do `fieldset` e da cortina do palpite), acima da peça, porque a cena é SOBRE som. Na demonstração e na vez é
  o botão "Ligar som"/"Silenciar" das ferramentas, sem `aria-pressed` (o rótulo já diz a próxima ação), fora de
  `fieldset`. Substituído (16/09/2026): "Ligar som" em toda cena, sempre no rodapé e sem `aria-pressed` → a
  régua acima, porque nas outras 44 era um botão mudo e na `jump-sound` nascia desligado num canto enquanto a
  instrução mandava contar os sons.
- **Anúncios:** região `aria-live` da moldura com uma `key` por anúncio; dois no mesmo gesto saem numa fala só
  (`queueMicrotask`). ⚠️ Foco, anúncio e "✓ Descoberta" só depois de GESTO (ref `gesto`; soltar o tempo conta):
  num F5 o checkpoint volta concluído e ninguém fez nada agora.
- **A frase da situação** (`sceneSituation` do core; cena nova precisa de um caso lá, senão volta o genérico)
  é o narrador do mundo: `role="status"`, e com o relógio andando `aria-live="off"` (seriam vinte frases por
  segundo); a final é dita uma vez quando ele para. As legendas da demonstração passam pela caixa da instrução
  (`aria-live`), não pela região de anúncios.
- **Um Zappy e um título por tela** (`lesson-section-context.tsx`): com o título já dito no cabeçalho da seção o
  `<h3>` vira `sr-only` (`tituloJaDito`), e com um balão de fala na seção a instrução vira parágrafo com a MESMA
  forma do balão (`temDialogo`). ⚠️ É contexto e não prop (o `renderBlocks` de cada app fica no meio); os
  editores do painel da direita recebem o contexto vazio.

### Demonstração e "Agora é sua vez"

- **Guiada** (`SceneDemoControls`): UM botão principal cujo rótulo diz o que o clique faz agora ("Ver a parte N",
  "Continuar a parte N", "Pausar", "Ver tudo de novo"), "🐢 Mais devagar" (`aria-pressed`) e "Parte ● ○ ○"
  (`role="img"`). ⚠️ Não há "Um passo" na demonstração: 0,2 s mudos num respiro de 0,45 s ensinavam que o
  botão estava quebrado.
- ⚠️⚠️ **A legenda da parte entra DEPOIS de ela tocar**, porque descreve o resultado. Antes, a parte 1 mostra a
  instrução do professor e as outras um convite com o NOME do botão. O anel de destaque só enquanto a parte TOCA.
- `highlight: 'tools'` mostra a bancada REAL numa área `inert` e plana (`MontagemTravada`, com
  `ExplorationPieces travada`), ou nada onde a cena não tem controle; `highlight: 'compare'` mostra a comparação
  guardada só onde `sceneShowsComparison`.
- **Inline** (`presentation: 'inline'`): um botão só ("Ver acontecer", "Pausar", "Continuar", "Ver de novo"),
  nunca `disabled` enquanto toca (tirava o foco); o ▶ emenda as partes e segura cada legenda por
  `tempoDeLeitura` (0,35 s por palavra, entre 2,5 e 5 s); o fim é um ✓ pequeno ("Você viu tudo." para o leitor).
- ⚠️⚠️ **Menos movimento TOCA a demonstração em passos de 0,2 s** (guiada e inline), em vez de aplicar a parte
  de uma vez: na `frames` a legenda "trocando devagar, dá para ver que são dois" ficava sobre um quadro parado.
- **O fim da guiada** é "✓ Você viu tudo!" + **"Agora é sua vez"** (`scene-sandbox.tsx`): a bancada da
  experimentação a partir do estado final, em MEMÓRIA. ⚠️⚠️ Sem controlador, sem batida, sem avaliador e sem
  medidor: a demonstração já foi registrada e a sessão guardada é a do ROTEIRO (o members rejoga os comandos
  dela); um comando de experimentação ali seria recusado e travaria a gravação. Tudo aberto (não há meta a
  esperar). Usa o MESMO `botoesDoMundo`, `LessonSceneControls`, `ExplorationPieces`, `useSceneClock` e as
  mesmas réguas de parar e soltar o ▶ do player. A instrução vira "Sua vez! …", o foco vai à `section` "Sua
  vez", há som onde a cena faz som, e "Ver tudo de novo" recomeça a demonstração com o foco no principal.
- ⚠️ **As `lives` do Desafio** (o roteiro atira: `pontoPorAcerto`): a vez abre numa partida NOVA (a
  demonstração termina sem vidas), com os fios do roteiro, o botão de tiro e sem o fio do ponto por tempo nem
  ▶/passo (`semRelogio`).

### O relógio (`use-scene-clock.ts`)

- `useSceneClock` soma os quadros do `requestAnimationFrame` até o limiar e chama `onTick(segundos)` (num ref:
  nas dependências, reiniciaria o laço a cada render), que devolve `false` para PARAR. Aba escondida não conta
  tempo; teto de 0,1 s por quadro; "🐢 Mais devagar" anda pela metade.
- ⚠️⚠️ **O limiar é UM só** (`limiarDoRelogio`: 0,04 s, ou 0,2 s com menos movimento), no player e na vez. Quem
  sabe o ritmo é o motor (`SCENE_FRAME_RATE`, com a sobra guardada no estado), então o tamanho da fatia não muda
  o mundo. Não volte a escolher limiar por cena. Única exceção, em `relogioDaCena`: a `frames` com menos
  movimento usa a fatia de UM quadro da prévia (`framesPreviewSlice`), mandada `exato`.
- ⚠️⚠️ **Na `frames` a Prévia É o relógio:** `botoesDoMundo` não oferece ▶, passo nem "Mais devagar"; a chave
  "Prévia" liga o relógio do player (`onRunning`) e diz "tocando" só com ele andando (`tocando`).
  `estadoVistoDaCena` mostra a prévia parada quando o relógio para por fora (aba, F5, vídeo, Recomeçar): faixa,
  palco, frase e bancada leem esse estado, e os comandos vão ao motor de verdade. ⚠️ Não mande `play off`
  nessas horas: derrubaria `paused-one` sem a criança ter parado nada.
- **O botão de passo** manda `sceneStepSeconds(cena)` com o nome de `sceneStepLabel(cena)`: "Avançar 1 quadro"
  onde o quadro é o assunto, "Avançar 1 passo" na `once-vs-always` e "Um passo" (quadros inteiros de ~0,2 s)
  nas outras. A `once-vs-always` não mostra ▶ nem "Mais devagar": a criança conduz e conta cada passo antes
  de aprender a palavra quadro. ⚠️ Teste que procura o botão ou conta cliques usa o nome e o passo DA CENA.
- **Quem tem relógio e salto é a régua de legalidade do core** (`isSceneAction` com `advance` e `jump`), nunca
  uma lista aqui: a lista à mão deu à `stage-size` um "Um passo" que não fazia nada.
- **O ▶ para** pelo botão; por `sceneClockShouldStop(cena, antes, depois)` do core (o salto que pousa nas três
  cenas de salto, o Dino sem gravidade que passa do alto, a batida da `circle-collision`); com a aba escondida;
  quando outra mídia da aula toma o foco (`registerLessonMedia`); no conflito de gravação; no fim de uma parte
  da demonstração. ⚠️ Concluir NÃO para.
- **O que um gesto faz com o ▶** (soltar, parar ou nada) é `sceneGestureRunsClock(cena, ação, depois)` do core:
  o pulo solta, também com menos movimento (sem isso a Aula 3 deixava o Dino parado no chão); o `connect` segue
  a `sceneConnectRunsClock` (ligar um fio com o Dino no ar solta; desligar a gravidade com ele acima do topo para); o
  `start` que começa a partida da `restart` e da `score` solta. A bancada ainda solta com `onRunning(true)` o gesto
  que só se vê com o tempo passando (segurar a tecla, ligar o laço, fazer nascer, mexer no encosto, atirar,
  "Tocar na tela", "Próxima tela"). Player e vez usam só as duas réguas do core. Substituído (16/09/2026): as
  condições copiadas no player e na vez → `sceneClockShouldStop` e `sceneGestureRunsClock`, porque a cópia da vez
  não parava o ▶ com o Dino no chão.
- ⚠️⚠️ **Menos movimento não é relógio parado:** o laço anda em passos de 0,2 s e a cena continua acontecendo.
- ⭐ **Quadro em andamento:** nas cenas de quadro longo (`sceneLongFrame` do core) a faixa ganha, enquanto o ▶
  roda, uma barra de 4px na borda de baixo com a sobra do motor (`clock.carry`; `data-quadro-em-andamento`),
  porque a primeira mudança vinha mais de um segundo depois do clique. ⚠️ `aria-hidden`, sem transição e
  absoluta (não empurra o palco); o gesto a zera.

### A moldura: faixa, botões do mundo e lugar reservado

- **A faixa de estado** (`SceneReadoutBand`, `scene-frame.tsx`: os valores de `sceneReadout` do core numa `<dl>`)
  é a tira de CIMA da mesma moldura do palco (`colada`; o player tira a borda do `sz-scene-frame` de dentro).
  Ela liga o número que a criança digita no bloco do Estúdio ao desenho que muda. ⚠️⚠️ **Ela NÃO é
  `aria-hidden`:** é conteúdo estático lido pelo leitor, e quem ANUNCIA a mudança é o `role="status"` da frase
  embaixo do palco. Substituído (16/09/2026): faixa `aria-hidden` → faixa lida, porque escondida tirava de quem
  não enxerga os números que a cena existe para mostrar. 14px, separador por CSS (`after:content`), valores nas
  cores do par (`scene-a`, `scene-b-ink`, `scene-alert`, `scene-leaf`). Desde o console ela é a tira de cima
  dele e tem dois hóspedes: a `placa` do começo (desde 30/09 o MOMENTO "Sua vez"/"Você descobriu" com o título repetido, em `.sz-scene-placas`) e o `valoresEscondidos`, que troca
  cada valor por "?" no momento do palpite (ver "O CONSOLE").
- **O medidor de descobertas mora NA LINHA da faixa**, perto de onde o dedo está: `role="meter"` com o nome "N de
  M descobertas", o texto "Descobertas N de M" à vista e `aria-hidden` (o medidor já diz), bolinhas sem `title`
  (o tooltip mostrava o rótulo da meta, que é a conclusão). ⚠️ No palpite ele não existe: a contagem começa
  no primeiro gesto.
- ⭐ **`botoesDoMundo` devolve uma LISTA** e a caixa pergunta `.length > 0`: um booleano à parte esconderia um
  botão acrescentado e esquecido nele, sem erro nem teste vermelho. Rótulos: "↑ Pular"; na `jump-sound`, onde o
  jeito é o assunto, "✋ Tocar para pular" e "⌨ Apertar Espaço" (o Espaço pula no `keydown` e a marca do botão
  impede o segundo pulo no `keyup`); o ▶ com nome "Soltar o tempo"/"Parar o tempo" e a palavra "Tempo" à vista
  (`aria-hidden`), `min-w-11`.
- ⭐⭐ **Nada acima da bancada entra ou sai do fluxo no meio do gesto** (`LugarReservado`): a altura só CRESCE
  (a maior já vista nesta largura; mudou a largura, recomeça) e o `molde` reserva o que ainda vai aparecer
  (desenhado invisível, medido e TIRADO na mesma passada de layout). Envolve a linha do palpite, a frase da
  situação e os avisos embaixo do palco (o selo "Descoberta N de M" e o "Você achou…"), que nascem quando o palco
  abre. ⚠️⚠️ O molde não fica no DOM: o "Você achou…" é a resposta do palpite, e escondido por CSS a busca por
  texto o acharia. ⚠️ O `ResizeObserver` olha o `div` de dentro e a altura mínima vai no de fora (sem laço).
  Custo aceito: um espaço vazio do tamanho do próximo aviso. Contrato `data-lugar-reservado`
  (`community-kids/tests/lesson-scene-moldura.test.tsx`).

### A comparação guardada

`SCENE_COMPARISONS` (core `catalog.ts`, hoje só `hitbox`) com `sceneShowsComparison(cena)` é a lista ÚNICA: o
"Guardar este jeito" (`tom="discreta"`) e o destaque `compare` da demonstração no player, e a opção "Comparação" do
destaque de etapa no admin. A comparação abre no painel das ações, depois da lista de descobertas (desde 30/09; antes logo abaixo dos botões: "Compare: o que você guardou × agora",
`ExperienceComparison`). ⚠️ O `isSceneScript` aceita `compare` em qualquer cena (roteiro antigo abre); na cena sem
comparação o destaque não desenha nada. Substituído (16/09/2026): a lista do laboratório repetida no player → a
lista do core, porque as cópias já tinham divergido. Não confundir com o modo `comparacao` do palco, que mostra dois
lugares do MESMO mundo.

### A bancada

**O vocabulário é um só** (`scene-bench.tsx`), e é ele que mantém toque, teclado e leitor no mesmo lugar (as
cópias escritas à mão eram onde a régua se perdia):
- **`Medida`**: deslizante, valor à vista e botões −/+ de 44px. O botão DIZ o quanto anda quando anda mais que o
  deslizante ("Aumentar x em 20"). `texto` (string ou função do valor) vira `aria-valuetext` e o valor à vista:
  sem ele o leitor anuncia "altura da câmera, 2". `digitavel` troca o valor à vista por um campo que confirma no
  Enter ou ao sair, arredonda no passo e prende na faixa (digitar "480" mandaria 4 e 48). ⚠️⚠️ **O valor só vai
  ao motor quando o GESTO termina, em toda cena e sem exceção**: no `pointerup`, `pointercancel`,
  `lostpointercapture`, `keyup` ou `blur`; e na hora quando o `change` chega sem dedo nem tecla apertados (o
  ajuste do VoiceOver no iOS não dispara `keyup` nem `pointerup`, e cada ajuste já é um gesto inteiro). Arrastar
  passava por valores que derrubavam metas e revelavam o palpite ("um pouco maior" na `onion-skin`, "de frente"
  na `camera-3d`), e cada valor do caminho era um passo do Desfazer. Enquanto o gesto dura, o valor à vista
  acompanha; os −/+ mandam na hora. Substituído (16/09/2026): a prop `soltar` por chamada (e a constante
  `SOLTAR` do motor) → regra do componente, porque seis medidas tinham ficado sem ela.
- **`Chave`**: liga/desliga com o ESTADO no rótulo ("Reciclar quem saiu: ligado"), nunca a ação do clique, com
  `aria-pressed` e sem caixa própria. `seletor` é para dois VALORES ("O Dino anda: a cada quadro / a cada
  segundo"): sem `aria-pressed`, que diria "não pressionado" para um valor tão vivo quanto o outro.
- **`Escolha`**: vários valores num `fieldset`, o que vale com `aria-current` (sem `aria-pressed`, pelo mesmo
  motivo), `min-w-11` por opção, `fechado` por opção + `nota`.
- **O GESTO** (a ação que move a cena) não mora lá: é um `SceneButton tom="gesto"`.
- Contrato em `tests/scene-identity.test.ts`: nenhuma bancada escreve deslizante à mão, as peças moram num lugar
  só, e o PLAYER não escreve peça de bancada.

**`SceneButton` é o `Button` do app** (`exploration-stage.tsx`): o kids dá o relevo 3D a todo botão por um seletor
que casa `button[data-slot="button"]` com a classe da variante, e o `<button>` cru de antes era o único controle
chapado da tela. ⚠️⚠️ O tom entra por `tom` (`ferramenta` contorno, `discreta` fantasma, `ligado` secundário,
`gesto` primário), **nunca por `!bg-*` no `className`**: o `cn` é tailwind-merge, apagaria a classe da variante e
com ela o relevo. `min-h-11` é requisito do público.

**Fechado não é escondido.** O controle que só faz sentido depois de uma descoberta fica na tela, sem responder,
com o motivo escrito:
- ⚠️⚠️ **Fechado é `fechado` (`SceneButton`) ou `disabled` + `nota` (`Medida`, `Chave`, `Escolha`), nunca o
  `disabled` nativo**, que tirava o controle do Tab e calava o motivo. Fechado põe `aria-disabled`, não liga
  `onClick`/`onPointer*`, perde o relevo (tom discreto, borda tracejada) e leva a nota no `aria-describedby`; a
  `Medida` fechada ignora o `onChange`. O fio fechado tem as duas pontas assim.
- ⚠️ **A nota diz o GESTO que abre, nunca o resultado** ("Abre depois que você fizer o Dino pular e esperar", e
  não "subir sem gravidade"): o resultado é a resposta da previsão.
- ⚠️ **Uma chave nunca fica fechada LIGADA**: um caso do professor que a liga precisa poder desligá-la. Exceção
  consciente: a condição da `acceleration`, ligada no mundo de fábrica e fechada até as metas `base-limit` e
  `variation-limit` que a atividade COBRA.
- **Uma variável por vez** é régua de várias cenas (a área da `hitbox` depois da batida, largura e altura da
  `stage-size` depois da borda, o fogo 2 da `onion-skin` fora do quadro 2, o lado da `velocity` numa missão só
  vertical). Na demonstração e na vez (`more`) tudo abre.
- **Toda porta do motor tem controle na bancada**: sem ele a meta travava para sempre (os testes do core chamam
  `connect` direto, caminho que a criança não tem). Contrato derivado de `scenePorts` nas 45, que também reprova
  controle fechado fora do Tab: `describe('toda porta da cena tem controle na BANCADA')` em
  `community-kids/tests/lesson-scene-design.test.tsx`.

**A peça que muda de caixa** (`PecaQueMudaDeCaixa`, `scene-dino-controls.tsx`) é o gesto do Estúdio de MOVER um
bloco para outro evento: `jump-sound` ("♪ Tocar som"), `spawn` ("Criar cacto", com o intervalo dentro do relógio e
fechado fora dele), `game-state` (o "Se jogando" aninhado no relógio), `controls` ("▷ Começar") e `score` ("＋ Somar
ponto"). À vista desde a abertura.
- Toque sem arrasto ESCOLHE a peça (`aria-pressed`) e acende as caixas livres; o arrasto (`LIMIAR_DO_ARRASTE` de
  10px, captura do ponteiro, fantasma em portal) solta onde o dedo parou, a caixa de DENTRO primeiro; cada caixa
  sem a peça tem "Colocar aqui" (o caminho do teclado). Escape cancela; o foco segue a peça até a caixa nova.
- ⚠️ O nome acessível COMEÇA pelo texto à vista ("Colocar aqui" + ": <peça> em <caixa>" em `sr-only`, WCAG 2.5.3) e
  o símbolo do começo fica fora da fala (`separarSimbolo`).
- ⚠️⚠️ **O arrasto com MOUSE devolvia a peça**: o `click` depois do `pointerup` caía no nó que o React reaproveitou
  para o "Colocar aqui" da origem. Duas travas: `key` distintas (`peca`/`colocar`) e o `onClickCapture` do grupo
  que engole o clique logo depois de um arrasto. O happy-dom não dispara esse `click`; o teste do kids o dispara à
  mão.
- `travada` (na `MontagemTravada`) troca a ajuda por "Toque em Agora é sua vez para mexer.". Caixas são
  `role="group"` com `data-caixa`.
- Substituído (16/09/2026): o fio e a `ConditionPiece` (com `usePieceDrag`) nessas cinco cenas → a peça, porque
  eram três metáforas para o mesmo gesto e o fio nascia escondido até a primeira meta.

**O fio** (`ExperienceConnection`) ficou na `gravity` ("Gravidade → Dino") e nas `lives` (os dois fios juntos,
nenhum atrás de descoberta). Puxar até o destino, ou tocar a origem e depois o destino; a ajuda (14px, no
`aria-describedby` das duas pontas) diz os NOMES ("Puxe o fio até X. Ou toque em Y e depois em X.", "Ligado: Y →
X"). `motivo` fecha as duas pontas e vira a ajuda; o fio que fecha (depois de "Recomeçar") desmarca a origem
escolhida; o destino tem `disabled:` visível (o `fieldset` do palpite o desliga).

**A ordem de desenhar** (`layers`) é uma pilha vertical numerada, 1º em cima, como a do Estúdio, com "Descer"/"Subir"
em cada peça ("Descer Dino para o 2º lugar") e arrasto vertical; o foco segue a peça.

**Começar pelo palco leva o foco à bancada**: `focarNaBancadaDepoisDeComecar` procura, na mesma `section`, o
controle com `data-foco-depois-de-comecar` (`restart`, `score`, `game-state`, `controls`).

**Segurar** (`scene-nucleo-controls.tsx`): na `hold-vs-press` a tecla é UMA ("A tecla: solta/segurada",
`aria-pressed`). Dedo e mouse seguram no `pointerdown` e soltam no `pointerup`; o teclado segura no `keydown` de
Espaço ou Enter (sem repetição) e solta no `keyup`, e o `click` que o navegador gera junto é descartado; o `click`
sem tecla nem ponteiro (leitor de tela) ALTERNA. ⚠️⚠️ Pelo leitor, segurar NÃO solta o ▶ (a segunda ativação é o
toque rápido) e perder o foco só solta a tecla segurada pelo dedo ou pelo teclado (o NVDA leva o foco junto). A
tecla e o "Andar" da `camera` são `SEGURAVEL` (sem seleção nem menu do toque longo). Substituído (16/09/2026): dois
botões e o `e.detail === 0` que alternava → a tecla única, porque a cena ensinava duas teclas onde o jogo tem uma.

**O elenco veste a bancada** (`castText` em todo rótulo, e no helper dos fios da `ExplorationPieces`): a criança lê
a faixa e o controle na MESMA tela.

### O palco

**Um palco só** (`SceneCanvas`, `scene-canvas.tsx`): a moldura (`sz-scene-frame`), o `<svg role="img">` com
`<title>`/`<desc>` por `aria-labelledby`, o rodapé e o `overlay` (controles HTML por cima do desenho, irmãos do
`<svg>`). `interativo` faz do desenho `role="group"` quando ele recebe gesto direto; ⚠️ o caminho de teclado
continua sendo a bancada. `ExplorationStage` só DESPACHA para o palco de cada cena e é exaustivo: cena nova sem palco
é erro de tipo. Substituído (16/09/2026): o palco compartilhado (com o selo `STAGE_LABEL`) → um palco por família,
porque ele desenhava a mesma pista para cenas que precisavam ver coisas diferentes.
- ⚠️⚠️ **O enquadramento é por família, e é deliberado:** `SCENE_VIEW` (560 × 300) é o padrão e cena nova herda;
  o Corre Dino é 600 × 310, e o laboratório, as vidas, os lados da `world` e o `tilemap` têm o seu. As coordenadas
  dos desenhos estão nessas unidades: unificar é redesenhar. Quem foge do comum PASSA `view` (`scene-identity`
  cobra).
- ⚠️ **Lista de cenas como `string[]` guarda código morto em silêncio**: cena que sai de um ramo sai por guarda de
  TIPO (`ehLaboratorio`), nunca por `includes`. Foi assim que ~120 linhas mortas apareceram.

**Cromo é do APP, mundo é do JOGO.**
- ⭐⭐⭐ **Reforma de 18/09/2026 — o mundo do palco é a ARTE DO JOGO 2D.** Ela olhou uma cena ao lado do
  jogo que a criança monta e disse que a cena parecia outra coisa: o Dino era UM `<path>` de silhueta
  chapada, o cacto um contorno, e o céu um retângulo de cor. Hoje o palco chama o MESMO código de
  desenho do runtime da extensão (`@sistemazero/studio/arte`), com um pincel que grava SVG — o Dino com
  barriga, espinhos, olho e perninhas, o cacto com braços e florzinha, a floresta com sol, nuvens e
  morros. Quem desenha figura é o `ArteSvg`; quem desenha mundo é o `FundoDoCenario`.
- ⚠️⚠️ **O que esta reforma REVOGOU:** "a TERRA continua desenhada por cada palco do jeito de sempre…
  o pedido é que ele continue igual" (o fundo do Corre Dino agora vem da arte, como o do espaço) e as
  cores de figura por token (`scene-rock`, `scene-flame`… não pintam mais nada: as cores são as do jogo).
- O CROMO (moldura, faixa, bancada, frase, rodapé, conclusão) veste o app (`card`, `border`, `foreground`,
  `primary`): no kids é o Pen, no adulto o tema dele. Dentro do palco manda o JOGO.
- ⚠️⚠️ **O par sobrevive no cromo** (`scene-a` azul, `scene-b-ink` âmbar, `scene-alert`): diz QUAL medida é qual,
  no palco, na faixa e no controle.
- A regra tem uma direção (`scene-identity`): o cromo não veste a cena. O contrário não se cobra, porque palcos
  carregam cromo legítimo (a alça por cima do SVG, o campo da `screen-reader`).
- **A cena segue o tema:** céu, chão, grade e linha derivam do `--primary` por `color-mix` ⚠️ `in oklab`, nunca
  `oklch`. O par e o encosto não trocam de matiz. Contraste medido em `tests/scene-contrast.test.ts` (o par contra
  o cartão dos dois apps, lido do `globals.css` de cada um; o espaço com os `--primary` que leem a folha).

**O texto do palco.**
- ⚠️⚠️ **O rodapé só DÁ NOME ao que está desenhado, ou não existe.** Se ele explica, é da `success`, não do
  desenho. O desenho também não repete a faixa nem escreve por cima da cena.
- ⚠️⚠️ **A `<desc>` diz o estado, nunca a conta pronta**, com palavras DIFERENTES da frase embaixo do palco (senão o
  leitor ouve duas vezes e a busca dos testes acha dois elementos).
- ⚠️ **Rótulo de controle não carrega a resposta:** `coordinates` é "x"/"y"; o sentido do eixo do 3D só aparece
  DEPOIS da descoberta ("y (altura)", "z (negativo é o fundo)").
- **Número que a criança ainda não viu fica `?`** (as distâncias da `group-loop` antes de medir, a régua do
  fantasma sem o fantasma). Plural por `quantos`, decimal por `decimal`, negativo por `numero`, também dentro do
  desenho.
- Com a conta fora da faixa, da frase e do rodapé, o DESENHO é a fonte: o cubo da `camera-3d` tem lados opostos da
  mesma cor e o topo na terceira (`fill-scene-leaf`), conferido nas 24 posições contra `facesAVista`
  (`tests/scene-camera-3d.test.tsx`).

**A letra no celular.** Os palcos são SVG escalados para a coluna (~0,87 no computador, ~0,52 num celular de
390px), e um `fontSize` de 10 a 15 virava 5 a 8px justo onde mora a descoberta.
- ⚠️⚠️ **Todo texto de palco é `<Texto tamanho={N}>`, nunca `<text fontSize>`**: passa por `palco.letra(N)`, com
  piso `PISO_DA_LETRA` (12px NA TELA). `tests/scene-identity.test.ts` reprova `<text` e `fontSize=` nos palcos;
  `tests/scene-letra-celular.test.tsx` calcula a menor letra de cada `<svg>` das 45 cenas a 314 e a 524px.
- ⭐⭐ **O `SceneCanvas` MEDE a moldura** (`useLarguraMedida`: `ResizeObserver` + medida síncrona no
  `useLayoutEffect`) e entrega um `Palco` `{largura, escala, view, letra, estreito, larguraDoTexto}` pela função
  `children={(palco) => …}` (`desenho: (palco) => …` na comparação) ou por `usePalco()`. Antes de medir vale
  `LarguraConhecidaDaCena` (galeria, testes, um palco que parte a própria área e a declara em `data-parte-da-cena`)
  e, sem ela, `LARGURA_NOMINAL_DA_CENA` (a coluna de 600px: sem medida a cena sai como sempre).
- ⚠️⚠️ **O que muda no estreito é decidido por `palco.estreito`** (escala abaixo de `ESCALA_ESTREITA` no
  enquadramento de fábrica: todo palco num celular, nenhum na coluna do computador), nunca pela estimativa
  `larguraDoTexto`, que é folgada (serve para CABER) e mudava o desenho do computador.
- **Para o texto maior caber, nesta ordem:** menos rótulos; levar para fora do desenho com `legenda` (HTML logo
  abaixo do `<svg>`, dentro da moldura); recortar com `viewEstreito` (`{x?, y?, w, h}`; as coordenadas não mudam)
  ou com `viewEmpilhado` num lado da comparação. ⚠️⚠️ A legenda que cresce RESERVA a altura final (`min-h-*`):
  HTML não empurra a bancada no meio do gesto.
- ⚠️⚠️ **Lado a lado pela largura MEDIDA, nunca pelo `sm:`** (que olha a JANELA): a comparação só fica lado a lado
  quando nenhum lado fica estreito (`ladosCabemLadoALado`), a `screen-reader` só abre duas colunas a partir de
  500px de palco, a `ExperienceComparison` empilha abaixo da escala estreita e `empilhar` força um embaixo do outro
  (os dois lados deitados da `pick-ray`). Substituído (16/09/2026): "lado a lado só a partir de `sm`" → a largura
  medida, porque num computador com a cena numa coluna estreita os dois lados caíam para metade.
- ⚠️ **Sem `container-type` nem `@container`**: contenção na aula já prendeu o "Expandir" do Estúdio e, no Chromium,
  colapsou a grade da bancada para largura zero no primeiro gesto que trocou um rótulo (por isso as três `Medida`s
  do motor ficam no máximo duas lado a lado, `TresMedidas`).
- O que encosta ou corta só se mede com layout, no navegador. Contratos: `data-largura-do-palco` na moldura,
  `data-largura-do-desenho` e `data-escala-do-desenho` em cada `<svg>` (⚠️ não `data-escala`, que a `axis-z` usa
  no cubo).

**O modo `comparacao`**: dois desenhos nomeados na mesma moldura, com os títulos nas cores do par e a divisória na
régua da CENA (`scene-rule`; a linha do Pen sumiria no papel). Usam: `world` (bastidores | tela do jogo),
`cleanup` e `pick-ray` (o que você vê | de lado). ⚠️⚠️ **Quando usar:** os dois estados COEXISTEM no mundo → lado a
lado; a criança ALTERNA entre dois estados (`layers`, `fill-stroke`) → um estado só, porque o gesto é a descoberta e
mostrar os dois tira o experimento. A maioria das cenas de contraste já compara dentro do próprio desenho
(`hold-vs-press`, `delta-time`, `pixel-vector`, `sheet-vs-sprite`, `tilemap`).

**O elenco e as figuras** (`scene-figures.tsx`).
- ⭐⭐ **O elenco troca o DESENHO, não só os nomes**: `ActorFigure({ figure, x, y, ghost, escala, escuro, t })`
  com `figure = actorFigure(cast, papel)` do core é a ÚNICA porta. ⚠️ O `t` é o relógio da CENA, nunca
  `Date.now()`: parado, o desenho é sempre o mesmo quadro (é o que mantém o `renderToStaticMarkup` dos
  testes estável e o palco quieto enquanto a criança lê a pergunta); andando, o Dino corre e a chama pulsa.
- ⭐⭐ **O relógio da arte é CONTEXTO, e quem MEXE a cena é quem o provê** (`RelogioDaArte` em
  `scene-arte.tsx`, no molde do `zappy-fala-context`): o player (`scene-activity.tsx`) e a vez
  (`scene-sandbox.tsx`) somam `elapsed * 1000` dentro do `onTick` e embrulham o `ExplorationStage` no
  `RelogioDaArteProvider`. Sem provider o valor é `0`, ou seja a arte fica PARADA — que é o certo na galeria,
  na prévia do admin e nas 45 varreduras. ⚠️⚠️ O `t` passado à mão VENCE o contexto, e por isso o `ActorFigure`
  **não tem default** para ele: com `t = 0` no parâmetro o contexto nunca chegava e a animação inteira ficava
  desligada com a suíte verde (achado do full review). O contrato é cobrado em `tests/scene-arte.test.tsx`, que
  lê a FONTE dos dois donos: o provider em volta do palco **e** o `setTempoDaArte` no tique — um provider
  esquecido que entrega zero para sempre passa em qualquer teste de comportamento.
- ⭐⭐ **O FUNDO é o `FundoDoCenario`, e ele é a camada de BAIXO.** As marcas que a cena ENSINA (a grade e
  as réguas da `coordinates`, os pontinhos da pista, a régua de altura do laboratório, o alvo tracejado da
  `stage-size`) continuam desenhadas POR CIMA, pelo palco. Onde o fundo cheio competiria com a marca, o
  palco pede `detalhe="calmo"` (menos nuvens, sem cintilar, sem janela acesa) e passa `semDetalhe` com as
  zonas onde ele escreve número — uma estrelinha colada num placar vira ponto final. ⚠️ O fundo é
  RECORTADO na própria área: os morros são mais largos que a tela de propósito, e num palco que desenha a
  tela do jogo dentro de um quadro menor eles vazavam para fora da moldura.
- ⚠️ `data-fundo` leva hoje o CENÁRIO (`corre-dino`, `nave`, `gorilas`, `meu-jeito`), não mais `"espaco"`:
  TODO cenário tem mundo desenhado, e o que a varredura cobra é que seja o mundo CERTO. O Dino, o cacto e a árvore não são exportados: um
  palco que chamasse o Dino direto mentiria para uma turma de nave. Toda figura leva `data-figure` e usa o
  enquadramento do Dino (`(x, y)` = o chão sob ela, ~60 × 60 subindo; a floresta é uma árvore de 138). O corpo do
  Dino e da nave é `currentColor` (quem pinta é o palco). `ArvoreDoMundo` é paisagem, sem `data-figure`;
  `CENARIO_UNICO` põe UMA figura de cenário na `layers` que não é floresta. Substituído (16/09/2026): "o elenco troca
  os NOMES, nunca o desenho" → troca o desenho, porque a criança do Desafio lia "nave" sobre um dinossauro na grama.
- **O CENÁRIO:** o palco passa `mundo={sceneCenario(cast, cena, activity.cenario)}` (o core lê o `cenario`
  DECLARADO no manifesto e, sem ele, deriva dos papéis de `SCENE_ROLES` daquela cena) e o `SceneCanvas` põe
  `data-mundo` na MOLDURA, mais `sz-scene-espaco` quando **`cenarioEscuro(mundo)`**; `styles/scene.css` redeclara
  a paleta inteira ali (CSS comum, fora do `@theme`: o Tailwind só emite variável que alguma utilitária usa).
  ⚠️⚠️ A régua do cromo escuro é `cenarioEscuro`, **nunca `!cenarioTemChao`**: os gorilas têm chão E céu
  noturno, então as duas perguntas se separaram quando o registro passou de dois mundos para quatro cenários.
  ⚠️ Só o palco que desenha um PAPEL passa `mundo`; os abstratos (espelho, lupa, mapa de letras, 3D, ateliê)
  ficam no papel de sempre.
- **A linha do chão só fica onde ela MEDE alguma coisa** (hoje o laboratório e a `jump-sound`, os únicos que
  passam `chao` ao `FundoDoCenario`); nos outros as figuras flutuam por `pisoDoMundo(mundo, chao)`, que sobe
  `FLUTUA_NO_ESPACO` no cenário sem chão e devolve o MESMO número onde há chão (o Corre Dino não muda um pixel).
  ⚠️ A pergunta é `cenarioTemChao(mundo)`, não "é o espaço". ⚠️ Tudo que se apoia no chão sobe junto, senão a
  cena desmonta. Substituído (18/09/2026): o `FundoEspaco`, que desenhava só o céu estrelado — hoje TODO
  cenário tem mundo desenhado, e quem o desenha é o `FundoDoCenario`.
- ⚠️⚠️ **As cores das figuras são as do JOGO, não tokens da cena.** Os tokens de figura (`scene-rock`,
  `scene-flame*`, `scene-fin`, `scene-window`…) seguem em `scene.css` para o que o PALCO desenha em volta
  (pista, pedra de apoio, janela de prédio) e não pintam mais nenhuma figura de elenco. O céu nunca é sorteado
  ao vivo: `sorteioComSemente` torna cada estrela, nuvem e morro função de `(semente, área, deslocamento)`,
  então o mesmo palco sai igual no servidor e a cada gesto (`Math.random` piscaria o céu). As estrelas somem
  atrás de placar (`semDetalhe`); `.sz-scene-espaco svg .text-primary` clareia o personagem só DENTRO do
  desenho.
- ⭐⭐ **O halo do texto vale em TODA cena** (`.sz-scene-frame svg text`: `paint-order: stroke fill`, 3px na cor
  do papel). Nasceu no espaço para apagar a estrelinha que caía como ponto final em "restam.", e subiu para
  todos os palcos quando o mundo virou a arte do jogo: o Corre Dino era um retângulo de cor derivada do tema,
  com contraste garantido por construção, e hoje é céu degradê com sol, nuvem e morro. ⚠️ 3px, medido: o halo
  também engorda a letra sobre fundo CHAPADO (a faixa da `entity-state`, a pílula da `hitbox`) e com 4 ou 5px
  virava uma borda escura visível; o detalhe a dois ou três pixels da letra ele não alcança, e onde isso cai
  num placar quem resolve é o `semDetalhe`. Medido em `tests/scene-contrast.test.ts`, que pinta o fundo de cada
  cenário com um pincel que soma ÁREA por cor e cobra 4,5:1 entre a tinta e o halo — com o anti-vácuo que
  prova que sem halo o par reprova.
- **O elenco no texto:** o `SceneCanvas` aplica `castText` no título e na descrição; texto DENTRO do desenho
  precisa de `castText` à mão. Título e instrução são do PROFESSOR e não se vestem. ⚠️ Texto novo precisa
  sobreviver à troca: a régua só flexiona o que está colado ao nome ("o Dino continua guardado" viraria "a nave
  continua guardado"). ⚠️⚠️ A varredura `describe('o elenco veste a cena INTEIRA…')` de
  `community-kids/tests/lesson-scene-design.test.tsx` passa pelas 45 cenas (nunca por lista curada) e olha o texto
  visível, os `aria-label` e o `<title>`/`<desc>`. "dinossauro" não é termo do elenco (a régua casa "Dino").
  Figuras por cena: `tests/scene-figures.test.tsx`, que compara a descoberta pelo elenco com `SCENE_ROLES`.

**O 3D é DESENHADO em SVG, não renderizado** (`scene-3d.tsx`): uma biblioteca 3D no player custaria o peso dela em
toda cena. É geometria de verdade, a mesma régua nos quatro palcos (`projetorPerspectiva`, `girar` e
`naTelaSemPerspectiva`, `cuboComPerspectiva` e `cuboGirado` com as faces viradas para quem olha, `caminhoDe`,
`TomDaFace`, `SombraNoChao`, `COR_DO_EIXO`), nas convenções do Jogo 3D do Estúdio: y para CIMA, z negativo é o
FUNDO, eixos x vermelho, y verde e z azul. Substituído (16/09/2026): a projeção isométrica à mão de cada palco → a
régua com perspectiva, porque cada palco inventava a própria ilusão e as quatro mentiam do mesmo jeito.
- ⚠️ Nenhum controle do 3D é arrasto livre: "a câmera decide o que se vê" pede voltas contáveis, que o teclado
  alcança.
- ⚠️⚠️ A ordem de desenho é a da PROFUNDIDADE: na `axis-z`, com o cubo no fundo os eixos passam na frente dele; na
  `pick-ray` a reta para na primeira caixa (`PICK_BOXES` vêm do motor), a vista de lado mostra só as caixas que a
  linha cruza e nada da reta depois da parada, e há atalhos de mira para quem não acha o alinhamento no deslizante.
  A sombra fica sempre no chão. Na `mesh` a mancha da pele é um triangulinho (bolinha leria como ponto).

### Cena → palco e bancada

| Cenas | Palco | Bancada |
|---|---|---|
| `once-vs-always` | `scene-once-vs-always.tsx` | `OnceVsAlwaysControls`, no mesmo arquivo |
| `coordinates`, `stage-size`, `draw-loop`, `screen-reader` | `scene-stages.tsx` | `LessonSceneControls` |
| `world` | `scene-world-stage.tsx` | `ExplorationPieces` |
| `gravity`, `impulse`, `hitbox` | `experience-scene.tsx` (`ExperienceScene`, o laboratório) | `DinoSceneControls`; a `hitbox` em `DinoNumbersControls` |
| `layers`, `jump-sound`, `spawn`, `cleanup`, `game-state`, `controls` | `scene-dino-stages.tsx` | `DinoSceneControls` (`scene-dino-controls.tsx`) |
| `restart`, `score`, `random`, `acceleration` | `scene-dino-numbers-stages.tsx` | `DinoNumbersControls` (`scene-dino-numbers-controls.tsx`); a peça da `score` em `DinoSceneControls` |
| `lives` | `scene-art-stages.tsx` | `DinoNumbersControls` + os dois fios da `ExplorationPieces` |
| `velocity`, `variable` | `scene-core-stages.tsx` | `CoreSceneControls` (`scene-core-controls.tsx`) |
| `hold-vs-press`, `group-loop`, `enemy-type`, `camera`, `contact`, `cooldown`, `aim`, `diagonal` | `scene-nucleo-stages.tsx` | `NucleoSceneControls` (`scene-nucleo-controls.tsx`) |
| `tilemap` | `scene-nucleo-stages.tsx` | sem bancada: as letras do texto são os controles |
| `pool`, `entity-state`, `delta-time`, `circle-collision` | `scene-motor-stages.tsx` | `MotorSceneControls` (`scene-motor-controls.tsx`) |
| `axis-z`, `camera-3d`, `mesh`, `pick-ray` | `scene-3d-stages.tsx` | `MotorSceneControls` |
| `frames`, `onion-skin`, `symmetry`, `pixel-vector`, `sheet-vs-sprite`, `fill-stroke`, `shading` | `scene-atelie-stages.tsx` | `AtelieSceneControls` (`scene-atelie-controls.tsx`) |

`LessonSceneControls` monta todas as bancadas (cada uma devolve `null` fora das suas cenas) e `ExplorationPieces`
monta fios e peças (a `DinoSceneControls` vai por ela, para o player, a vez e a `MontagemTravada` a alcançarem igual).
Recebem gesto DIRETO no desenho (na demonstração o despacho ou o `fieldset` do palco o desliga): o laboratório,
`jump-sound`, `game-state`, `controls`, `restart`, `score`, `screen-reader`, `symmetry`, `aim` e `tilemap`.
Testes por família em `tests/` (`scene-dino-numbers`, `scene-nucleo`, `consertos-onda-b-nucleo`, `scene-motor-3d`,
`scene-atelie`, `consertos-onda-a`) e, no kids, `lesson-scene-design`, `lesson-experimentation`,
`lesson-scene-nucleo` e `lesson-scene-motor-3d`.

**Armadilhas por cena** (o motor de cada uma está no CLAUDE.md do core):
- `once-vs-always`: no cenário de nave há céu estrelado e não há chão. Os manifestos do Desafio declaram
  nave **e** asteroide; não complete um elenco parcial dentro do palco, porque um papel inventado pode mudar
  também o cenário derivado. O preset do piloto abre com a nave pronta e com a chama acesa. Ele oferece só
  `move`: primeiro em `Ao iniciar`, depois de recomeçar em `Enquanto estiver rodando`. O HUD mostra o passo
  e os movimentos; o deslocamento da nave prova a diferença. Cada ficha aparece uma vez: clique seleciona e
  o botão contextual da área coloca; arrastar é só um segundo caminho no computador. Como o passo executa a
  montagem, **Avançar 1 passo** vem depois das caixas nesta cena.
- `coordinates`: escala e máximo das `Medida`s vêm da tela DO CASO (`state.place`), com passo 40 na tela de 800 e
  20 na de 480; o endereço é a marca no CANTO DE CIMA da caixa do sprite e o "0, 0" fica na margem.
- `stage-size`: escala FIXA sobre 800 × 480 (diminuir os números não pode crescer o desenho); a borda vem PRIMEIRO e
  largura e altura (`digitavel`) ficam fechadas até ela; o alvo tracejado de 480 × 270 só com a borda à vista, e o
  quanto falta mora na frase. Sem atalho "Usar 480 por 270": fazia pela criança a ligação número × formato.
- `screen-reader`: FALA quando `description.listens` sobe (nunca na montagem, no desfazer nem ao reabrir); a chave
  "Voz" só existe com `temVoz`, e sem voz o painel avisa que a leitura fica escrita; o campo da descrição nasce
  fechado (`readOnly` + `aria-disabled`, motivo no `placeholder`, a primeira tecla vira aviso falado) até a tela
  vazia ser ouvida.
- `world`: criar e desenhar são dois controles independentes, lado a lado desde a abertura; depois de criar o botão
  FICA focável ("✓ O Dino foi criado", `fechado`), senão o foco caía no `body`.
- `draw-loop`: a `Escolha` "Desenhar o Dino: Só no começo / A cada quadro" (os dois valores são vivos) + a chave
  "Limpar a tela antes"; o palco desenha `state.render.drawn` e fica vazio quando limpa sem desenhar.
- `layers` e `jump-sound`: a meta exige a montagem ASSENTADA (ver o latch, a assinatura do envio e `aguardaCena`).
- `gravity`: o ▶ para quando o Dino sem gravidade passa do alto, e ligar a gravidade com ele no ar solta de novo (o
  pedido da cena é "ligue e espere").
- `restart`: fora do JOGANDO e fora da demonstração o palco inteiro é o botão "Tocar na tela do jogo"; o da bancada
  fica fechado JOGANDO, com a nota.
- `frames`: a Prévia é o relógio (ver "O relógio"); "Quadro na prévia" fecha com a prévia tocando, e no motor a
  troca de quadro na mão só conta como descoberta com a prévia PARADA (tocando, quem trocou foi o relógio).
- `onion-skin`: o fantasma é o contorno tracejado do fogo 1 POR CIMA do fogo 2 (o fogo 2 é sempre maior e cobria um
  fantasma desenhado embaixo); as pontas "fogo 1"/"fogo 2" só com o fantasma.
- `symmetry`: duas `Chave`s ("Espelho lado a lado"; "Espelho de cima e de baixo", fechada até `two-sides`). ⚠️⚠️ A
  grade só é papel de desenho com casa de DEDO (`useCasaDeDedo`, `CASA_PARA_O_DEDO` medido no navegador): aí o dedo
  arrasta e pinta (`touch-action: none`); menor, o toque não pinta e a página rola. Mouse e caneta pintam sempre;
  sem medida (happy-dom), não.
- `pixel-vector`: as duas pedras numa lupa só (`rasterizarPedra` é a curva da de vetor rasterizada); a grade fina POR
  CIMA a partir de `LUPA.grade` e os pontos da Caneta a partir de `LUPA.pontos` (core `atelie.ts`).
- `sheet-vs-sprite`: a folha nunca muda de tamanho; um `<svg>` aninhado ESTICA o recorte no quadrado do jogo.
- ⚠️ Os sete do ateliê não desenham papel do elenco: a nave é o desenho da criança no Pinta.
- `aim`: ⚠️⚠️ a alça do alvo é HTML no `overlay` (`data-alca-do-alvo`, 52px, `touch-action: none`), numa caixa com a
  proporção do desenho: o Chromium só respeita `touch-action` na caixa CSS, e no `<g>` do SVG o dedo era cancelado no
  primeiro movimento. Um toque parado (até 4px) não leva o alvo.
- `tilemap`: ⚠️⚠️ a caixa da rolagem é `w-0 min-w-full`: o palco mora num `<fieldset>` do player, que cresce até o
  conteúdo mais largo, e a cena passava da moldura no celular, cortada e sem rolagem. As letras são
  `grid`/`row`/`gridcell` com setas, Home/End e uma só no Tab.
- `group-loop`: a geometria cabe no quadro com o vaivém inteiro (`tests/scene-nucleo.test.tsx` varre 60 s).
- `velocity`: numa missão que só cobra subir e descer (`goals`), "velocidade para o lado" fecha com "Hoje só para
  cima e para baixo."
- `mesh`: `Escolha` "A pele" (`MESH_SKIN_LABELS`: inteira, transparente, sem pele), porque "Ver os pontos: nada,
  metade, tudo" respondia a previsão.
- `pool`: "Reciclar quem saiu" fechada até 3 cactos passarem (ligada antes, confirmava o palpite ingênuo);
  `delta-time`: a nota "Trocar recomeça a corrida." vem ANTES do gesto.
- `random` e `acceleration`: sem ▶ (o relógio delas é o gesto); o sorteio é do navegador (`Math.random()` viaja no
  gesto e o servidor refaz o mesmo mundo).

### Onde a cena mora na aula (`lesson-sections.tsx`, `lib/lesson-split.ts`)

- **A cena vai para a coluna da DIREITA** junto do Estúdio e do Pinta (`ehCenaDeSecao` olha a ATIVIDADE: pergunta
  curta e experiência em HTML também são `interactive` e ficam à esquerda, de ler e responder). A leitura é
  tolerante (`sceneActivityForReading`): cena que cita meta que saiu do catálogo continua sendo cena.
- ⚠️⚠️ **Dividir exige conteúdo dos DOIS lados** (`podeDividir`): a seção cujo único bloco é a cena ocupa a largura
  toda. A visibilidade do painel da direita é `toolIds.length > 0`, nunca `podeDividir` (não dividir não pode virar
  sumiço). Desde 23/10/2026, não há abas de orientação/criação: editores e cenas ficam abaixo
  da orientação em telas estreitas, com 24 px de separação entre os painéis.
- ⚠️ **Empilhado, a bancada cai para o FIM da seção**: trocar a cena de painel pela largura a remontaria na abertura
  de toda aula larga (a medição começa em zero). Os templates já pedem a cena como último bloco.
- ⚠️⚠️ **O editor fica montado entre seções; a cena, não** (`editores` é da AULA, `cenasAtivas` da SEÇÃO): cada cena
  tem controlador, rascunho no IndexedDB e batida de 1 s, e mantê-las vivas custaria isso pela aula inteira.
- ⚠️ **O bloco não desenha cartão**: quem desenha é o app, pelo gancho `sz-lesson-scene` (invariante 8), com o teto
  `max-w-scene`.
- ⚠️⚠️ **A PRÉVIA de autoria monta o bloco pela PROJEÇÃO PÚBLICA** (`publicInteractiveBlock`), com o rascunho em
  `previewContent` (que liga o avaliador local): a previsão e a pergunta chegam pelos resolvedores do core, e
  desenhando o rascunho a prévia não as mostrava e ficava intransponível. Pelo mesmo motivo os testes de render
  montam por `publicInteractiveBlock` (`community-kids/tests/lesson-scene-design.test.tsx`), e não pelo rascunho.
- ⭐ O bloco de ENTREGA por galeria colocado numa seção sumia (o painel filtrava por kind e a lista da ferramenta
  descartava a galeria): a classificação é por PAPEL (`community-kids/tests/lesson-sections.test.tsx`).
- Os números da divisória (pisos, limiar, padrão) e o `autoSaveId` versionado estão na seção seguinte.

## A divisória e a barra do topo da aula (09/2026)

⚠️⚠️ **A divisória tinha 24 x ZERO pixels e ninguém via.** O `PanelGroup` é `items-start` e o
handle não tinha altura PRÓPRIA (o traço dentro dele é `absolute inset-y-0`), então ele media o
conteúdo no eixo cruzado e dava zero — medido no navegador: `24x0` antes, `24x900` com
**`self-stretch`**. A lib acha a zona de arrasto por `getBoundingClientRect()` + `hitAreaMargins`,
então o que sobrava era uma tira no ALTO da coluna, invisível. Era por isso que a dona dizia que
"não tem mais o resize". Quem mexer nas classes do handle precisa preservar o `self-stretch`.
- O handle leva `aria-label` (a lib põe `aria-controls`/`aria-valuenow`, mas nenhum NOME) e
  `tabIndex={arrastavel ? 0 : -1}` (desabilitada, a lib mantém 0 e sobraria um foco morto).
- ⚠️ **`autoSaveId` é VERSIONADO** (`sz:lesson-split:v4:<viewer>`): a lib guarda o layout por
  (autoSaveId, ids dos Panel) e o guardado VENCE o `defaultSize` — e ele é gravado na MONTAGEM,
  sem ninguém arrastar. Mudou o padrão dos painéis? SUBA a versão, senão o valor novo é letra
  morta para quem já abriu uma aula. Os painéis nascem **50/50** desde a `v4` (13/09/2026; eram
  30/70, e a seção com vídeo abria com o vídeo espremido).
- **`onSectionChange?: ({index, total}) => void`** (opcional) avisa a posição no percurso na
  montagem e a cada troca de seção. É como o kids desenha a barra do topo, que mora FORA do
  `LessonSections`. ⚠️ O callback vive num REF: com ele nas deps do efeito, uma função inline do
  consumidor viraria laço de render. O adulto e a prévia do admin não passam a prop.

⭐⭐ **O que a divisória deixa a criança fazer é `lib/lesson-split.ts` (puro, testado), e o número
que importa é o CURSO DE ARRASTO** — não os pisos. Com a régua anterior (piso de **640px** para a
ferramenta) o teto do vídeo era `coluna − 640`: numa coluna de 1108px ele andava **104px**, e a
dona relatou "tento aumentar a área do vídeo e não consigo… só escondendo os menus, e bem
limitado". Os números de hoje:
- `CONTENT_MIN_WIDTH_PX` **320** e `TOOL_MIN_WIDTH_PX` **380** são os pisos do ARRASTO.
  ⚠️ Os 380 NÃO são requisito do editor: o `@sistemazero/studio` vira abas por dentro abaixo de
  1024px de largura PRÓPRIA (`STUDIO_NARROW_MAX_PX`), ou seja ele **já abria em abas** com os 640.
  O número era editorial. Quem quer o editor grande usa o "Expandir".
- ⚠️⚠️ `SPLIT_COMFORT_WIDTH_PX` **1080** é o limiar que LIGA o lado a lado, e é DELIBERADAMENTE
  maior que a soma dos pisos (744). Enquanto o limiar era a própria soma, uma coluna de 1010px
  mostrava a alça com curso ~zero — o que lê como "às vezes funciona, às vezes não". Abaixo do
  conforto a aula empilha a ferramenta depois da orientação, sem duplicar o diálogo do Zappy.
- ⚠️ `SPLIT_DEFAULT_SIZE` **50** mora na régua, e não no componente, porque ele e os pisos são um
  PAR: padrão fora de `[piso, 100 − piso do outro]` é clampado pela lib em silêncio e a aula nasce
  num layout que ninguém escolheu. O antigo 30 já era isso — em 1080px ele ficava ABAIXO do piso do
  conteúdo (30,9%), ou seja o "30/70" era mentira ali.
- O teste (`tests/lesson-split.test.ts`) cobra o CURSO nas três colunas reais do kids (1108, 1260,
  1376) e **reprova com os números antigos** — é o que impede o piso de voltar a subir sem ninguém
  medir o que a criança sente. Ele também trava que o adulto (coluna presa em 792px pelo
  `max-w-6xl` do layout dele) segue empilhado: baixar os pisos não podia ligá-lo por acidente.
- ⚠️⚠️ **O teste deriva os pixels do RESULTADO da régua, nunca das constantes.** A 1ª versão dele
  recalculava o curso a partir de `CONTENT_MIN_WIDTH_PX`/`TOOL_MIN_WIDTH_PX` e passaria inteira com
  a `resolveLessonSplit` devolvendo lixo — testava aritmética, não a função. Pelo mesmo motivo o
  piso de leitura é cobrado como **literal** (300px): comparar com a constante é tautológico, e
  zerá-la mantinha os 35 casos verdes. Validado por mutação: piso 640, padrão 30, piso do conteúdo
  0, fórmula sobre a coluna em vez da sobra, e limiar igual à soma dos pisos — as cinco reprovam.
- Contas de bolso do kids: coluna = `viewport − 660` (menu + lista de aulas abertos), `− 332` (sem
  a lista), `− 392` (sem o menu), `− 64` (sem os dois).

**Ranking geral (full review 06/09/2026):** o BFF valida `limit`, encaminha `cursor` sem
interpretá-lo e espelha `nextCursor` no contrato compartilhado. A primeira página server-side não
envia cursor; as seguintes usam o token opaco do members. O offset permanece apenas no ranking
administrativo.

## Comandos

`bun run typecheck` · `bun test` · `bun run check[:fix]`.
⚠️ A suíte precisa da env de teste (JWT/OpenRouter/gateway/HMAC) e o preload vive no
**`bunfig.toml`** (`[test] preload = ["./tests/setup-env.ts"]`), não só no script — antes só o
`bun run test` funcionava e o `bun test` cru quebrava 10 testes com "Env inválida" / "OpenRouter não
configurado", que lê como suíte podre em vez de comando errado. Os dois comandos valem agora.
Os railway.json do community (e do kids) têm `/packages/member-shell/**` nos watchPatterns e o
ci.yml mapeia `packages/member-shell/*` → deploy dos apps consumidores — mudou aqui, redeploya lá.

## Checklist antes de finalizar

- [ ] `typecheck` + `bun test` AQUI **e nos apps consumidores** (community; kids quando existir) + `check` limpos.
- [ ] `bun run build:community` passa (e `build:kids` quando existir).
- [ ] Mudou contrato (factory/handler/componente)? Atualizou este CLAUDE.md e o(s) do(s) app(s).

## Zappy do Studio (08/2026)

- `createShell` publica os handlers BFF `/api/studio/zappy` (histórico/exclusão),
  `/messages` e `/feedback`; o adapter de UI vive em `lib/studio-zappy-adapter.ts`.
- Cada pergunta revalida sessão, posse do Estúdio, jornada/modo/extensões e cursos liberados;
  impersonação não conversa. Reserva idempotente precede a resposta determinística; somente chamadas
  reais ao modelo consomem o crédito `studio-zappy`.
- **Acesso pela jornada (revisado em 15/10/2026):** jornada **≥ `hacker`**
  (Inventor(a), o 3º degrau), sem flags de liberação. A equipe ignora o nível
  para QA. Não existe allowlist de contas nem degrau configurável: a barra vive em
  **`AI_APPS_MIN_LEVEL`**, compartilhada com o Pensa — os dois CHAMAM a IA, e o custo por uso é o
  motivo de adiar. ⚠️ **O Pinta NÃO usa mais essa barra** (14/08): desenhar não custa por uso,
  então ele abre junto com o Estúdio livre em `FREE_CREATION_MIN_LEVEL` (`coder`/Construtor(a)),
  via `meetsFreeCreationLevel`. `isStudioZappyAllowed` decide quando
  o rank já foi carregado; `isStudioZappyAllowedForRequest` consulta o members nos handlers.
  Slug ausente/desconhecido reprova (fail-closed via `journeyLevelAtLeast` do core). A rota da
  pergunta reutiliza a gamificação que já precisa para montar o tier, sem uma segunda consulta.
  O mesmo gate server-side decide se o host injeta a UI. O nome real não vai ao
  OpenRouter e o contexto do projeto não é persistido.
- Catálogo, manuais, código e base didática são ranqueados por relevância e o prompt total fica em
  até 48 kB. Referências de aula incluem `courseSlug` autoritativo para o host montar a navegação.
- A resposta do modelo passa por `invalidStudioZappyAnswerReason` (zappy-ai), que loga o MOTIVO do
  descarte (`[studio-zappy] resposta do modelo reprovada` — antes era mudo e indiagnosticável em
  staging). O prompt amarra TODO bloco citado no texto a um item de `blockReferences` (validado
  contra o catálogo) e proíbe citar bloco inexistente ("esse bloco ainda não existe" é a saída
  educada); `unknownBlockNamesInText` loga `[studio-zappy] bloco citado no texto fora do catálogo`
  (telemetria, não reprova) — caso real: o Zappy sugeriu "Adicionar sprite ao grupo", que não
  existe no Jogo 2D (08/2026). No modo Blocos, crase inline citando nome de bloco/categoria é DESEMBRULHADA antes da
  checagem de código — a regra do prompt pede a trilha categoria/subcategoria em texto corrido, e
  nome citado não é código (a etapa validada já removia as crases do texto exibido); cerca de
  código e código real seguem reprovados, e PII/URL/referências fora do catálogo (anti prompt
  injection) ficam intactas. Foi o bug do "Não consegui validar essa explicação" em toda resposta
  (08/2026).

### Lote "Zappy mais inteligente" (08/2026) — entender a pergunta, os exemplos e o projeto

Diagnóstico MEDIDO (rodando o montador de prompt real, não por leitura): a busca era substring
crua sem fronteira de palavra — "como faço **ele** pular?" punha `sz_html_image` em 1º ("ele" ⊂
"elemento") — e o bônus de +10.000 para bloco já presente no projeto expulsava das vagas
justamente o bloco NOVO que resolveria a dúvida. Some a isso: zero memória de conversa, um regex
que sequestrava perguntas legítimas para o Pinta, e uma validação que descartava a resposta
INTEIRA por uma referência ruim. Daí a "resposta genérica" que a usuária relatou.

- **`server/zappy-search.ts` (NOVO, PURO — a peça central):** `tokenizeSearchable` normaliza (NFD,
  minúsculas) e quebra também em `_ : -` (`sz_g2d_jump_on_ground` → `jump`, `ground`);
  `scoreTokens(termGroups, tokens)` casa por token exato **ou prefixo comum ≥ 4 chars** (cobre
  pular/pulando, mata "ele"⊂"elemento"); `KID_SYNONYM_GROUPS` (24 grupos à mão: pular/salto/jump,
  colisão/encostar/bater, vida/hp/morrer, ponto/placar/score, atirar/tiro/bala, fase/nível/cena…)
  expande cada termo; stop-words no linguajar de criança (quero, preciso, ele, ela, isso, agora…).
  ⚠️ `jogo`/`bloco` NÃO são stop-words — o peso de categoria é que caiu.
- **`rankCatalog` reescrito** (`zappy-ai.ts`): `textScore = 120·label + 80·type + 40·tooltip +
  15·categoria`; `score = (selecionado ? 100_000 : 0) + textScore·100 + (presente no projeto ?
  250 : 0) + (core ? 1 : 0)`. O bônus de presença caiu 10.000 → **250** (abaixo de 1 acerto de
  rótulo): o Zappy volta a ENSINAR bloco novo, e sem match textual a presença ainda ordena (bom
  para "meu jogo não funciona"). O mesmo `scoreTokens` alimenta manuais e blocos.
- **Memória de conversa (3 pares, ZERO roundtrip extra):** o `reserveQuestion` do members já
  gravava a pergunta — passou a devolver `recentMessages` no MESMO SELECT. O `projectData` ganha
  `conversaRecente` (280 chars/turno, PII já redigida na gravação) e o prompt avisa que a pergunta
  pode ser continuação ("ele", "esse bloco", "e agora?").
- **Não sequestrar:** o ramo `asksForAssetCreation` do `deterministicZappyReply` foi REMOVIDO —
  "como criar um sprite?" ia para o Pinta sem nunca chegar ao modelo. Só pedido EXPLÍCITO da
  ferramenta redireciona (`abra/usar o/no pinta`). Escadas Pensa/jogo-inteiro/off-topic ficam.
- **Não descartar:** `invalidStudioZappyAnswerReason` monta o `byType` do catálogo permitido
  COMPLETO (era o TRUNCADO — referência boa reprovava); `block-reference`/`lesson-reference`
  saíram do descarte-total e agora são **filtradas** (a explicação sobrevive); `code-in-blocks`
  não reprova mais por `class`/`return` em texto corrido nem por UMA tag sem atributo (`<img>`
  citado explicando o bloco de imagem). Sobraram 3 motivos de reprovação.
- **Retry com motivo** (`answerPreparedStudioZappy`): 1ª chamada `maxTokens 2000`/`maxAttempts 2`;
  reprovou E o relógio permite (<~50s do início) → UMA chamada de reparo com o motivo em PT
  (`REJECTION_HINTS`); reprovou de novo → fallback gentil com **`outcome:'rejected'`** e
  `response.rejection = <motivo>` (jsonb, SEM migration). Teto duro de 3 chamadas por pergunta.
- **Receitas internas dos exemplos, por NÍVEL** (`relevantExampleRecipes`): o Zappy consulta o
  índice server-safe `@sistemazero/studio/server-examples` (148 exemplos) filtrado por
  `requires ⊆ tier.allowedExtensions` **+ regra dos ≥80% de blocos permitidos**. ⚠️ **A injeção é
  ANÔNIMA por decisão de produto (a usuária foi explícita): a criança NÃO sabe que os exemplos
  existem e NÃO pode saber.** O payload nem leva `name`/`key` (o modelo não vaza o que não vê) —
  só `{mecanicas, comoFunciona, blocos}` — e o prompt proíbe as palavras "exemplo", "jogo pronto",
  "galeria" e "receita". Serve para o Zappy SABER montar a mecânica e descrever o passo a passo
  como conhecimento próprio. Nada muda na galeria/`showExamples` (segue admin-only).
- **Entender o projeto aberto** (`server/zappy-project-outline.ts`, NOVO/puro): `buildProjectOutline`
  monta a árvore por id/parentId com recuo de 2 espaços e rótulos do `SERVER_BLOCK_CATALOG`
  COMPLETO. ⚠️ Tipo desconhecido **NÃO é ecoado** (vira `blocosDesconhecidos: N`) — o `context.blocks`
  vem do cliente e ecoar texto arbitrário reabriria prompt injection. Bloco que os cursos ainda
  não deram aparece com `(ainda não liberado)` (era `(nível futuro)` até 02/10/2026): existe no
  projeto, mas o prompt proíbe recomendá-lo. O `projectData` troca
  `blocks` cru por `{esboco, blocosRelevantes}` e o `contextAllowedByCatalog` parou de filtrar o
  projeto DELA (a redação por tier vale só para o que é RECOMENDADO).
- **Orçamento de 48KB é contrato** (testes são o freio): ordem de encolhimento `catalog>24 →
  receitas 2→1 → manuais>3 → catalog>8 → receitas 1→0 → manuais>0` — manuais deixaram de morrer
  primeiro (sobreviviam ~1,4KB de 35KB).
- **`suggestions` na resposta:** `array(string 1..60).max(3)` no `RawAnswer` e no JSON schema
  (⚠️ modo estrito: **em `required`**, vazio ok — foi bug real no Pensa), cada uma passando por
  `redactZappyPii` + `isUnsafeZappyText` na validação. Viram chips que PREENCHEM o campo no
  `ZappyPanel` (padrão que a usuária aprovou no Pensa — não enviam sozinhos).
- **Modelo: `OPENROUTER_ZAPPY_MODEL=openai/gpt-4.1-mini`** (staging + prod, 06/08). O gpt-4.1 puro
  durou 20 minutos: preço real do OpenRouter é **$2/M entrada + $8/M saída = 13× o gpt-4o-mini**, e
  este lote engordou o prompt DE PROPÓSITO (receitas + esboço + memória, teto 48KB) — pior caso
  ~$0,042/pergunta, ~$21/mês por conta que estourasse a quota. O **4.1-mini ($0,40/$1,60) é 5×
  mais barato que o 4.1 e uma geração à frente do 4o-mini**, então não volta a ser o modelo que
  dava resposta vaga: ~$0,008/pergunta. O modelo do Pensa é resolvido pelas variáveis
  OPENROUTER_PENSA_SYNTHESIS_MODEL → OPENROUTER_PENSA_MODEL → OPENROUTER_MODEL, sem nome fixo
  no runtime. Os valores de custo acima registram a investigação de 06/08, não uma medição
  da reestruturação funcional atual.
- **Quota:** limites compartilhados permanecem na infraestrutura existente. Pensa registra
  cada chamada real, com reserva e orçamento de fase/unidade, como descrito no contrato vigente.
- **Segurança infantil intacta:** URL, cerca de código, anti-grooming, PII na pergunta e quota
  seguem fail-closed. As flexibilizações são cirúrgicas: tag única sem atributo, `class`/`return`
  em texto, e `ANSWER_PHONE_RE` (telefone com DDD) usado SÓ no lado da RESPOSTA — a redação da
  PERGUNTA mantém o regex largo.

## Jornada do criador — 07/09/2026

Ver `../../docs/plans/creator-journey-rollout.md` para ordem de implantação e rollback.
`server/pensa/context.ts` resolve blocos conquistados, oficinas disponíveis, autoria,
ferramentas do Molda e criações autorizadas por pessoa. Ausência de paleta bloqueia autoria
por blocos; Pro segue sua autorização própria. Planejamento e aceite revalidam recursos,
sem manter tarefas impossíveis como executáveis. Slots de arte e criações têm identidades
separadas; criar e integrar são missões distintas.

`hub.myShowcaseDeliveryReadonly(courseId)` consulta entrega por ator, sem aceitar ID de outro
perfil. Campos aditivos do detalhe do curso: id, milestones e showcaseLessonId.

`createLearningRoutes` atende Kids e Adult, exige perfil ativo e recusa impersonação somente leitura, campos extras e dono enviado no corpo. `x-sz-viewer` deve corresponder à sessão; não concede acesso. `LessonSections` preserva o editor entre seções; `LessonVideo` centraliza Vimeo e retomada. Atividades HTML usam iframe com origem opaca e protocolo validado por instância; checkpoints essenciais são avaliados no members.

## As duas cenas do Farol: o palco é o jogo, a regra é de blocos (04/10/2026)

`collect-and-remember` ("O jogo guardou a chave?", Dia 2) e `lighthouse-key` ("O que a porta
precisa?", Dia 3) do Desafio do Primeiro Jogo. Pedido dela: olhar de UX e diretor de arte sobre a
experiência nova. O que ficou de pé:

- **O palco desenha só o JOGO.** A primeira versão tinha, sob o desenho, dois cartões ("Informação
  guardada temChave = …" e "Aviso do jogo") e uma faixa escura "Chave no chão" sobre o palco: três
  vezes o que os LADRILHOS do console já mostram, e uma quarta linguagem visual na cena. Pior: o
  selo "Descoberta N de M" é absoluto no pé do mundo e ficava EM CIMA desses cartões, justo na hora
  de ler a resposta. Hoje o palco tem o cenário, as figuras e a faixa do aviso; temChave e a chave
  são os ladrilhos (`sceneReadout` do core).
- **`AvisoDoFarol` (`scene-farol.tsx`) é a faixa `fundoAviso` do projeto da criança** (8, 8,
  464 × 28, `#143d35`, texto branco à esquerda), com as MESMAS frases (`AVISOS_DO_FAROL`, espelho de
  `docs/aulas-interativas-tecnico/qa/desafio-farol-projeto.ts`). Na porta, o aviso depois da tentativa é o
  do ramo escolhido ("Você acendeu o farol!…" / "A porta não abriu. Falta a chave.").
  ⚠️ O texto leva `data-sem-halo`: o halo claro do `scene.css` borrava o branco sobre o verde-escuro.
- **`RegraDoJogo` mora na BANCADA**: a regra que a cena executa, montada como os blocos do Estúdio
  nas cores do Caderno (evento dourado, Jogo 2D rosa, Programação laranja; a cor fica na faixa da
  esquerda e o texto na tinta do app, porque branco sobre essas cores não passa contraste). Na
  coleta, "Alterar temChave para verdadeiro" vira o ENCAIXE VAZIO tracejado com "(desligado)"
  quando o interruptor está desligado: é a diferença inteira da experiência, à vista. Na porta, a
  tentativa marca "✓ escolhido" no `então` ou no `senão` e esmaece o outro (com o estado em
  palavras para o leitor). O estado nunca é só cor.
- **"Guardar a coleta" é a `Chave` da bancada** (estado no rótulo, `aria-pressed`, fechada com a
  nota "Recomece a partida para mudar essa regra."), e não um `role="switch"` próprio.
- **O azul cheio segue o próximo passo** (encostar → afastar → recomeçar a partida), e
  "Recomeçar a partida" é contorno, nunca fantasma (a queixa "parece que são três textos").
- ⚠️ **A coleta não tem o "Recomeçar" geral do rodapé**, como a `found-counter`: ele desligava o
  interruptor em silêncio e a quarta meta (recomeçar depois de guardar) não caía por ele.
- **O que anda, anda**: `.sz-scene-anda` (transição de 450 ms, desligada com menos movimento) no
  personagem, na chave que sobe e some (ela não sai do DOM) e no barco que chega.
- **Rótulo de ladrilho em camelCase sai como no bloco** (`data-codigo` no `dt`, `scene-frame.tsx`):
  a versalete transformava `temChave` em "TEMCHAVE".
- Testes: `tests/scene-collect-and-remember.test.tsx`, `tests/scene-lighthouse-key.test.tsx`.

### A terceira: o andar do personagem (`lighthouse-walk`, 05/10/2026)

O Dia 1 do Desafio: três conceitos (o andar a cada quadro, a velocidade, o limite da tela), três
experiências, UMA cena configurada por `setup.goals` (`scene-lighthouse-walk.tsx`). A Nave usa a
mesma cena com `cenario: 'nave'`.
- **A bancada é por CASO** (`goals` do `LessonSceneControls`): a `Escolha` "Velocidade" (com
  "Velocidade 1"/"Velocidade 3") só com metas de velocidade; "Manter dentro da tela" e o terceiro
  bloco da `RegraDoJogo` (com "(desligado)") só com metas de limite. Os rótulos são citados pelos
  roteiros letra por letra.
- **A regra usa os rótulos de VERDADE do Estúdio** (`REFERENCIA-BLOCOS-JOGO-2D.json`), por cenário:
  o Farol é "Mover sprite personagem em 4 direções com setas, velocidade N" (`sz_g2d_top_down`); a
  Nave, "Mover o sprite nave com as setas <- -> (velocidade N)" (`sz_g2d_arrows_x`); os dois limitam
  com "Manter o sprite … dentro da tela". O `cenario` chega pelo `LessonSceneControls`.
- **O tempo mora na BANCADA**: "Avançar 1 quadro" (`sceneStepSeconds`), "Rodar"/"Parar" (o relógio
  do PLAYER via `onRunning`/`tocando`, nunca um segundo laço) e "Recomeçar" (`restart-walk`, que
  CONSERVA seta, velocidade e limite). Por isso `botoesDoMundo` devolve `[]` para ela e o
  "Recomeçar" geral do pé do mundo não existe nela (ele voltaria ao caso e desligaria as escolhas).
  ⚠️ O caso (`setup.actions`) não pode mover o personagem (o core recusa `advance` e `hold-arrow`):
  o Recomeçar volta ao começo de fábrica.
- **O azul cheio segue a META que falta**: o Avançar enquanto falta uma meta de passo (as do andar
  e da velocidade), o Rodar no limite (ou com as de passo feitas), o Parar rodando, e o Recomeçar
  quando o personagem saiu sem o limite.
- **O Rodar para sozinho pela régua do core** (`sceneClockShouldStop`): personagem inteiro fora
  da tela sem o limite (`lighthouseWalkOut`) ou 2 s com o x parado (por passagem de múltiplo:
  apertar Rodar de novo roda mais 2 s). Fora sem o limite, o Rodar FECHA com uma nota à vista
  ("O personagem saiu da tela. Clique em Recomeçar ou ligue Manter dentro da tela.", ou só
  "Clique em Recomeçar." no caso sem a chave), ligada a ele por `aria-describedby`. O Avançar segue
  aberto (mais um quadro fora é só mais um x).
- **`.sz-scene-quebra`** (scene.css) na raiz da bancada: os botões dela QUEBRAM linha. "Segurar a
  seta para a direita: desligado" tem 273px numa linha só e estourava a prancha a 360 e 320 (o
  e2e mede a caixa de cada controle contra a do console a 320, 360 e 390 e reprova sem a classe).
  Opt-in, para não mexer nas outras bancadas.
- **O palco**: o mapa do Farol (ou o espaço da Nave) + a faixa "fora da tela" à direita da borda
  (`fill-scene-b-wash`) + as marcas dos ÚLTIMOS 10 quadros sob os pés e o passo do último quadro
  escrito entre as duas últimas ("+3", "+1", "+0", sempre do lado de dentro da borda): no celular
  1 e 3 de distância viram menos de 2px, e o número é o que se lê. A parte que passa da borda é
  desenhada DUAS vezes por `clipPath`: inteira na tela e a 60% na faixa, com o contorno do CORPO
  tracejado em `stroke-scene-b-ink` (o contorno é que dá os 3:1 sobre a faixa; a conta está em
  `scene-contrast.test.ts`). Só a primeira cópia leva os `data-*`. Sem `.sz-scene-anda`: o salto de
  um quadro é a lição. No celular, `viewEstreito` recorta a faixa do caminho (a figura cresce
  ~40%) e os rótulos descem com ele.
- ⚠️ **"Parte passando da borda" é medida pelo CORPO**, não pela caixa de 64: o personagem tem
  margem transparente (corpo de 16 a 46, `FAROL_HITBOXES`), e com x 433 a caixa já cruzava a borda
  sem nenhum pixel do desenho ter saído. A nave cabe na caixa, centrada e ancorada no chão dela.
- ⚠️ **A `<desc>` diz o DESENHO** (dentro, parte ou fora em relação à borda, e as marcas), nunca o
  quadro, o x ou a seta: esses moram na frase da situação (`role="status"`) e nos ladrilhos, e o
  leitor de tela ouvia a mesma frase duas vezes. A situação do core fala em "o sprite" e "o x", e
  serve aos dois cenários.
- ⚠️⚠️ **A figura é o sprite do PROJETO, nunca do elenco**: o `<image>` do personagem no Farol e o
  `ArteSvg nome="nave"` na Nave, SEM `data-figure` (o `scene-figures.test.tsx` cobra
  `SCENE_ROLES['lighthouse-walk']` vazio, e um `ActorFigure` no ramo da nave o reprovava).
- ⚠️ Fora do alcance da bancada: a régua do motor (tela de 480, começo em 208, velocidades 1 e 3,
  caixa de 64) é a mesma nos dois cenários; tirá-la do cenário pediria levá-lo ao estado e aos
  validadores do core. Os rótulos das metas dizem "o personagem"; a Nave pode trocá-los por
  `setup.goalCopy` no manifesto.
- Testes: `tests/scene-lighthouse-walk.test.tsx`, `tests/scene-nave-walk.test.tsx`; motor em
  `core/src/learning/scene/lighthouse-walk.test.ts`; e2e em
  `community-kids/e2e-scenes/lighthouse-walk.spec.ts`.

### O contador de moedas (`coin-counter`, Faísca Poder 1, 29/10/2026)

A experiência do Poder "Moedas no caminho" (`scene-coin-counter.tsx`). Mesmo princípio das cenas do
Farol: o palco é o JOGO (praia, as seis moedas e o baú nos lugares de `MOEDAS_2D`/`BAU_2D` do
`docs/aulas-interativas-tecnico/qa/moedas-projeto.ts`, o aviso do jogo e o placar "Moedas: N" com o
ícone) e a bancada tem as duas `RegraDoJogo` (coleta e baú) como a criança monta.

- A soma aparece no palco como "antes → +1 → agora" (`coins.last`) e some ao recomeçar.
- "A moeda some" é a `Chave` da bancada; desligada, a linha "Tirar o sprite moeda do grupo" vira o
  encaixe vazio, e encostar de novo na mesma moeda conta outra vez (a meta `counts-again`, só no caso).
- As regras do baú ("Pelo menos 5" / "Igual a 5") ficam como a criança escolheu ao recomeçar.
- ⚠️ Fora do "Recomeçar" geral do rodapé (`scene-activity.tsx`), como a coleta do Farol: ele desligaria
  as escolhas em silêncio. Sem `freeExploration` (faltam os componentes de descoberta).
- Teste: `tests/scene-coin-counter.test.tsx`.

### A porta com duas peças (`two-pieces`, Faísca Poder 2, 29/10/2026)

A experiência do Poder "O segredo da cabana" (`scene-two-pieces.tsx`), no mesmo princípio do
contador de moedas: o palco é o JOGO (praia, a chave do Farol, o emblema e a cabana nos lugares de
`EMBLEMA_2D`/`CABANA_2D` do `docs/aulas-interativas-tecnico/qa/cabana-projeto.ts`, o aviso do jogo
e as duas casinhas "Leva:" com as peças guardadas) e a bancada tem a `RegraDoJogo` da cabana.

- A linha "A pergunta agora" mostra `temChave (…) e/ou temEmblema (…) → resposta`, e a regra marca
  o ramo que a tentativa seguiu (só com o personagem na cabana).
- "e" / "ou" trocam o bloco que junta as perguntas (como "Pelo menos 5" / "Igual a 5"); a escolha
  fica ao recomeçar. Peça já guardada não se pega de novo (botão `fechado`).
- ⚠️ Fora do "Recomeçar" geral do rodapé (`scene-activity.tsx`), como as Moedas.
- Teste: `tests/scene-two-pieces.test.tsx`.

### A ponte apressada (`timed-bridge`, Faísca Poder 3, 29/10/2026)

A experiência do Poder "A ponte apressada" (`scene-timed-bridge.tsx`), no mesmo princípio da
cabana: o palco é o JOGO (praia, laguinho, pedra do sino, ponte e alavanca nos lugares de
`LAGUINHO_2D`/`SINO_2D`/`PONTE_2D`/`ALAVANCA_2D` do `docs/aulas-interativas-tecnico/qa/ponte-projeto.ts`,
o aviso do jogo e o relógio do "depois de" com uma marquinha por segundo, até 4).

- O tempo anda UM SEGUNDO por clique ("Esperar 1 segundo", ação `wait-second`), sem o relógio de
  quadro do player: a criança controla o tempo e observa cada momento.
- "Dentro da alavanca" / "No começo do jogo" mudam o lugar do "depois de" e recomeçam a partida
  (como editar o projeto recomeça o jogo); a regra da bancada mostra o bloco no lugar escolhido.
- Cada puxada com o "depois de" na alavanca soma um relógio (como o jogo: cada encontro roda o
  bloco de novo); no começo do jogo há um só, que já conta na partida nova.
- ⚠️ Fora do "Recomeçar" geral do rodapé (`scene-activity.tsx`), como a cabana.
- Teste: `tests/scene-timed-bridge.test.tsx`.

### A ordem dos símbolos (`symbol-sequence`, Faísca Poder 4, 29/10/2026)

A experiência do Poder "O baú dos símbolos" (`scene-symbol-sequence.tsx`), no mesmo princípio da
ponte: o palco é o JOGO (praia, placa da ordem, as três pedras e o baú nos lugares de
`PEDRAS_2D`/`PLACA_2D`/`BAU_2D` do `docs/aulas-interativas-tecnico/qa/simbolos-projeto.ts`, o aviso
do jogo e o número que o baú consulta à vista: `passo`, ou a contagem no modo "só contando").

- "Na ordem" / "Só contando" mudam o jeito de o baú decidir e recomeçam a partida; a regra da
  bancada troca junto (os três encontros com os dois Se, ou o contador).
- O personagem fica em cima da pedra em que encostou por último (`sequence.at`).
- ⚠️ Fora do "Recomeçar" geral do rodapé (`scene-activity.tsx`), como a ponte.
- O quiz usa o mesmo palco nas cenas 2D (`quiz-simbolos-scene.tsx`: `simbolos-ordem`,
  `simbolos-fora`) e a ilha 3D com as pedras e o baú do Blender em `simbolos-recomeca`
  (`@sistemazero/studio/simbolos-quiz-artes`).
- Teste: `tests/scene-symbol-sequence.test.tsx`.

## "Como fazer": a biblioteca de ajuda do Kids (26/09/2026)

Tutoriais curtos por TAREFA, separados dos cursos: sem progresso, sem XP, sem conclusão, de todo
perfil. O conteúdo mora no members (`help_collections` + `help_tutorials`, só o publicado chega
ao aluno). O que vive AQUI:

- **`components/help-tutorial-view.tsx`** (`HelpTutorialView`): o tutorial como a criança o lê e
  como a prévia do admin o mostra (o MESMO componente, para a prévia ser a página real). Passos
  numerados em markdown (`renderMarkdown`), imagem com alt e "Veja também" por `relatedItems`
  (o host resolve rótulos/rotas em dados serializáveis; jamais passa callback de um Server
  Component ao `HelpTutorialView`, que é Client Component). ⚠️ O vídeo usa o **`VimeoPlayer`
  DIRETO com `watermark`** e SEM os
  callbacks de progresso: decisão da dona, o vídeo do tutorial tem marca d'água como o da aula,
  mas não tem retomada nem exigência de assistir. `parseVimeo`/`youtubeId` saíram de
  `lesson-video.tsx` para **`lib/video-ids.ts`**, que os dois consomem.
- **Link interno no markdown:** `renderInline` aceita `[texto](/como-fazer/<slug>)` (o ÚNICO
  caminho interno; allowlist por prefixo + slug do core), na mesma aba e com `data-sz-help-link`.
  `RenderInlineOpts.helpReturnPath` acrescenta `?voltar=<caminho da aula>` (`helpLinkHref`), e a
  página do tutorial no kids oferece "Voltar para a aula". O item `link` do bloco de materiais
  aceita o mesmo caminho (o DTO do members também) e monta o `voltar` pelo `useLessonPlayer()`.
  Decisão de 03/10/2026: todos os links do Como fazer dentro das aulas abrem na MESMA ABA,
  preservando o retorno. Vale para texto, links e texto dos materiais; links externos mantêm
  nova aba. A regra substitui a decisão anterior de abrir a ajuda em outra aba.
- **Zappy:** `ZappyKnowledgeHitView` virou união (`isZappyLessonHit`/`isZappyHelpHit`); os hits
  de tutorial entram no prompt como `ajudaComoFazer` e o modelo cita slugs em `helpReferences`
  (≤2, validados contra os hits em `validatedStudioZappyResponse`, como `lessonReferences`).
  `ZappyStoredResponseView.helpReferences` chega ao painel do Estúdio como chip "Passo a passo: …"
  (`StudioTutorConfig.openHelp`, o kids abre `/como-fazer/<slug>` em nova aba). A regra "nunca
  escreva link no texto" FICA: o link é chip, não texto.
- Clients: `listHelpCollectionsReadonly`, `listHelpTutorialsReadonly`, `getHelpTutorialReadonly`
  (Server Components, sem refresh). Testes: `tests/help-tutorial-view.test.tsx`,
  `tests/materials-block.test.tsx` (link interno), `tests/studio-zappy.test.ts` (`helpReferences`).

## Minijogos aprovados (desafios-16, 29/10/2026)

Minijogos aprovados: routes/arquipelago.ts repassa jogador e família, com perfis da grade e autorização adicional no serviço. ArquipelagoMinijogoPlayer usa o player real do Estúdio em dialog modal; sem editar a cópia.

Plano e testes: docs/plans/2026-10-29-arquipelago-minijogos.md.

## Mini estúdio dos Lumis (29/10/2026)

`ArquipelagoHost` carrega `arquipelago-rotina-dialog` sob demanda, cancela no descarte ou troca de perfil e compartilha a ponte `arquipelago-rotina` com a plataforma falsa. A página Kids e a adulta usam o mesmo host e a mesma sessão de `/cartas`.

O editor mora aqui desde 29/10/2026, em `components/arquipelago-rotina/` (`RotinaLumiEditor.tsx`,
`blocks.ts`, `blockly-dialog.ts`, `editor.css`); antes era a entrada `@sistemazero/studio/lumi-editor`,
e o Studio passou a depender dos contratos do jogo. ⚠️ Não devolver para o Studio: ele é a ferramenta
geral da plataforma e não conhece jogo nenhum. Do Studio o editor usa só o visual do Blockly
(`@sistemazero/studio/blockly-theme`: `szThemeFor`, `CATEGORY_COLORS`, `ensureWhiteTextContrast`), e
o `blockly` virou dependência direta deste pacote. Aqui e não num pacote novo porque o `ci.yml`
escolhe o que publicar por pasta: o member-shell já publica o Kids, o adulto e o admin, e um pacote
novo exigiria mexer no workflow.

- Entrada `MoldeDaRotina` versão 1; saída `ResultadoDaFerramentaRotina` versão 1, ou `null` ao
  cancelar. `lerCartas` relê as conquistas; guardar exige uma leitura atual.
- A prévia usa o `rotina-execucao` do contrato, o mesmo intérprete do jogo, sobre uma cópia do
  mundo recebido; não grava nem chama o serviço para rodar a rotina.
- A descrição da espécie usa `descricaoDoTrabalhoLumi` do contrato e permanece visível no
  celular. Capacidade afeta os passos da prévia; o intervalo didático não mede o voo real.
- Os portais do Blockly ficam no diálogo durante a edição e voltam ao host ao fechar.
- O jogo não importa o editor: pede `rotina-lumi` pela porta `abrirFerramenta`. O host de QA em
  `tests/fixtures/rotina-lumi-playground.tsx` serve o playground do jogo (o CSS sai de
  `components/arquipelago-rotina/editor.css` pelo `playground/servidor.ts` de lá).
- Testes da conversão: `tests/arquipelago-rotina-blocks.test.ts`.

Contrato e intérprete em `arquipelago-contracts/src/rotina-*.ts`; plano `docs/plans/2026-10-29-mini-estudio-lumis.md`, regras §8.2. Prévia isolada, salvamento V10 intacto, releitura das conquistas e limites mantidos. JavaScript/TypeScript somente; não executa código livre.

## Criações como aparência no Arquipélago (29/10/2026)

`lib/arquipelago-aparencia.ts` implementa `Plataforma.lerAparencia?`: confere acesso à ferramenta
com `viewerId`, baixa somente o id da própria conta via `createCreationsCloud.download` e
confere também o id do documento nativo. O download usa sessão do documento e `x-sz-viewer`;
o Members autoriza por pessoa, público, ferramenta e id. Não substituir por leitura de IndexedDB
nem por URL pública. Não grava nada. Exportadores existentes são carregados dinamicamente pelos
subpaths `molda/studio-library` e `pinta/studio-library`; o jogo não importa essas ferramentas.
Recusas, versões futuras, erro e aborto devolvem null para manter o modelo de reserva. O molde
atual abre modelo clássico e cenário pixel; cenas do Molda e outros formatos ficam na reserva.
A escala da caixa agora vem do contrato. Testes: `tests/arquipelago-aparencia.test.ts` e
`tests/arquipelago-objeto.test.ts`. Regras em §6.16 e plano `2026-10-29-arquipelago-molda-no-mundo.md`.

## Contexto da colheita no mini estúdio dos Lumis

`RotinaLumiEditor` recebe os moldes V1 e V2 dos contratos. A resposta conserva a versão do
pedido. V2 mostra o clima e o humor congelados na abertura e executa o intérprete compartilhado;
não altera a ilha nem presume que o contexto continuará igual depois de fechar. V1 conserva a
prévia sem bônus. Nunca duplicar regras de colheita no componente.
## Apresentação dos desafios durante a implantação, 01/11/2026

O host só acrescenta `apresentacao=1` à lista quando o jogo pede
`apresentacaoDosDesafios: true`. A abertura feita pelo host novo também pede essa vista.
O BFF valida e repassa somente `ilha` e `apresentacao`; chamadas antigas continuam sem a opção.
Assim a API não manda campos novos para um jogo ou uma página antiga com schema estrito.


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


## Bibliotecas e sessão do documento — revisão Família (05/12/2026)

- O player compartilhado usa `sessionFetch`: salvamento e leitura levam a prova da sessão
  que abriu o documento. Não trocar por `fetch` global; o proxy Kids recusa os comandos sem ela.
- As rotas NOVAS de bibliotecas parentais exigem `x-sz-viewer` e a sessão original do documento,
  comparadas ao responsável autenticado. Esses campos não concedem guarda nem licença.
- Sugestões usam paginação Core (`limit`/`after`, cursor UTC6 por perfil). Encaminhar a consulta
  também na rota infantil; no port infantil a consulta é o sexto argumento, depois do body ausente.
- `useCataloguePage<T, M, C>` compartilha cancelamento/epoch e conserva os itens se a continuação
  falha. Não descartar uma página vazia com `hasMore`: a varredura pode ter filtrado todos os itens.
- As provas HTTP com DOM rodam em processos isolados a partir da raiz, para não herdar o preload
  de outro app nem misturar mocks de navegação. Backend controlado não representa Auth implantado.


## Duplas paginadas no BFF (FAM89,05/12/2026)

A lista parental exige viewer e SID do documento e repassa apenas limit/after estritos.
A folha infantil pairs usa a própria sessão Study e o envelope SharedLearningSessionListSchema;
home não carrega outro inventário de convites. Não reconstruir fonte/licença a partir do cursor
nem usar o primeiro catálogo como lookup para join.

## BFF do Mural da família (FAM-90, 05/12/2026)

`routes/family-showcase.ts`, exposta por `createHubRoutes().hubFamilyShowcase`, recebe
somente sessão própria regular com viewer e SID originais do documento. Recusa contextos
Kids/perfil/suporte antes do Gateway; valida query fechada e repetição de parâmetros; mantém
sinal e `private, no-store` nos resultados. `FAMILY_SHOWCASE_CHANGED` é distinto de outage.
O client tem leitura SSR sem refresh e leitura BFF com sinal; a autoridade/roster atuais
continuam no Hub/Auth, nunca no cursor ou nos headers de interface.


## Demos adultas: dono do editor e fila privada (05/12/2026)

Cada editor captura sua fonte; flush final salva somente essa obra. Readonly
fecha adapters anteriores e uma nova permissão cria novo owner. Não usar ref
mutável para retarget de persistência. Exportação usa projeto nativo salvo.

creation-cleanup drena também a fila privada activity-demo-private via HMAC
member-shell. Nunca usar DELETE para essa fila: CAS mantém tombstone na MESMA
chave contra PUT tardio. ACK exige lease/manifest/hash exatos. Erros privados
R2 registram apenas operação/status/código permitido, nunca key/cause/SDK cru.


## Fachada current-owned dos rascunhos adultos (revisão115,05/12/2026)

Adult lesson-studio/pinta/molda usam os oito POST privados do Core current-owned-lesson,
com ator da sessão verificada, documento viewer/SID obrigatório, eco/hash e receipt
privados. Janela original até2s/JWT antes/depois dos signers; nenhum URL parcial.
Bytes podem demorar: confirmar exige RPC atual novo com o mesmo ator, não rearmar
recibo. Codecs/formato Studio+partes, Molda e Pinta8 selado são preservados.
Kids Pinta S2S agora leva subjectKind factual da sessão/perfil; ticket não o escolhe.
Guards de aula não liberam editor FREE nem ativam canonical global. V1 e gate30/90
adultlesson são distintos; a fachada não fabrica histórico/binding em GET.

## As crianças da família nos dois formatos (07/12/2026)

- `server/family-learner-list.ts` (`createFamilyLearnerList({ session, gateway })`): a lista das
  crianças vista pelo responsável, do diretório dos responsáveis (`/auth/parents/learners`), com o
  perfil antigo e o da guarda nova. A criança da guarda nova só entra para quem tem
  `read_progress` (uma recusa do Members derrubaria o lote dos irmãos).
- Usam a lista: `childrenStats`, `familyAvatars` (rotas do shell) e os cartões do jogo
  (`createArquipelagoRoutes({ learners })`, que sem ela cai na lista antiga).
- Motivo: depois da passagem das famílias legadas para o modelo novo, `profiles.list()` (a leitura
  antiga, `canUseLegacySession`) não traz mais a criança convertida.


## Suporte na área da criança (08/12/2026)

- `server/session.ts` aceita `kids.support` só com `pfl` e `act` em leitura; o proxy deixa essa
  sessão passar pelo portão das páginas da criança; `server/media.ts` deixa ler e recusa mutação.
- `routes/support-child-view.ts` (`createSupportChildViewRoutes`, export
  `./routes/support-child-view`): `GET /api/support/children` e
  `POST /api/support/children/:id/view`, só para a sessão de suporte da conta (claim `act`, sem
  contexto Kids nem perfil). A entrada troca os cookies pela sessão da criança e encerra a sessão
  de suporte da conta (para voltar, o suporte entra de novo pelo Admin).
- ⚠️ `authImpersonationMode` recusa sessão com `kids` (a área da criança vista pelo suporte nunca
  troca de modo; achado da revisão de segurança).
- Lacunas conhecidas: downloads de material, Pensa, player de atividades e perfil da criança
  recusam o suporte (só aceitam `kids.kind === 'student'`).

## Conheça a aula (11/12/2026)

`components/conheca/`: o cartão do bloco (`ConhecaBlockView`, nos DOIS renderizadores) e a
experiência guiada (`ConhecaTour`). A experiência aponta para os controles REAIS do player:
`lib/conheca-alvos.ts` acha cada um pelo nome acessível ou pela classe e percebe o gesto pelo DOM
(tela cheia, `aria-expanded`, `aria-valuenow` da divisória). ⚠️ Renomear "Tela cheia", "Ampliar
experiência", "Ampliar jogo", "Voltar à aula", "Expandir"/"Reduzir", "Mudar o tamanho dos dois
lados", `.sz-lesson-nav-help`/`-next` ou `.sz-lesson-video-float-size` quebra o passo
correspondente: troque também em `conheca-alvos.ts` (a prova `community-kids/tests/conheca-browser.mjs`
e o teste `tests/conheca.test.ts` pegam). A experiência desenha DENTRO da tela cheia ou da atividade
ampliada (`hospedeDoTour`), sem `aria-modal` (o vídeo flutuante se esconderia). Estilos em
`styles/conheca.css`, importado pelo Kids, Família, Escola e Admin (regere o `globals.generated.css`
da Família e da Escola).

## Personagem, quarto e sala das oficinas no Kids (25/12/2026)

Uma regra só e dois desenhos: o do Kids, nas peças do design system (as sete faixas), e o da comunidade
adulta. Tela nova do Kids nunca leva `adult ?`; ela entra pelo desenho dela.

- **Personagem:** `useAvatarEditor` manda; `configurator.tsx` desenha o Kids e `configurator-adult.tsx`, o
  adulto. Parte nova da loja precisa entrar em um grupo de `lib/personagem.ts` (o teste cobra).
- **Quarto:** `useMoradaRoom` manda e entrega `MoradaRoomControls`; `quarto-kids*.tsx` desenham o Kids e
  `room-builder-view-adult.tsx`, o adulto. Motivo novo de recusa no core pede uma linha em
  `quarto-textos.ts`. `coresQueMudam` nunca pinta madeira nem metal. A foto do quarto é baixada no
  aparelho e não vai ao servidor. O nome da compra é o da peça.
- **Sala das oficinas:** `LiveLearnerRoom` decide o que aparece, e o desenho vem de um jogo de telas
  (`telas-da-sala.ts`): `live/kids/` ou `live/adulto/`. O app do Kids passa `TELAS_DO_KIDS` pelo
  `LiveRoomOptionsProvider`; sem ele valem as telas do adulto. Estado compartilhado em `use-sala.ts`,
  frases em `sala.ts`, transmissão em `live-stage.tsx`.
  - Tela nova da sala entra na interface `TelasDaSala`: as duas comunidades são obrigadas a respondê-la.
  - No Kids, antes de entrar há a tela de preparar; entrar não depende do teste do computador.
  - A aula guarda a chave dela quando a gravação passa para cima: não remonte o player.
  - O projeto da criança (`live-workspace.tsx`) segue a mesma ideia: `usePecasDoKids()` mais quem cria
    levam a `live/kids/projeto.tsx`; quem conduz e a Família ficam com a barra da casa. Aviso novo para
    quem cria entra nos dois. A moldura do bloco é a `AcoesDaAtividade` da aula gravada.
- `useOwnCertificates` entrega os certificados; cada app desenha os seus.

## Convivência e sessão no Explorador (24/12/2026)

`createComment` repassa `playId` (o jogo citado na resposta do Clube, tipo `HubJogoCitado`); a recusa da
frase livre é do hub e a rota só repassa o erro. `DocumentSessionBoundary` aceita `janela`, o desenho que o
host põe no lugar do aviso padrão quando a criança da sessão mudou.

## Galerias do Explorador (24/12/2026)

`components/creator/explorador-host.tsx` entrega às galerias do Explorador a voz, os links e "Ver os cursos"; os
clientes das quatro ferramentas o montam só nessa faixa. `lib/studio-game-marks.ts` aceita a resolução `restored`.

## O computador das atividades (28/12/2026)

`components/simulador/` desenha a mecânica `simulador` (`core/CLAUDE.md`) com as peças de `@sistemazero/ui/kids/computador`.
Não há CSS próprio: medida, cor e botão vêm da régua da faixa, e `tests/computador-das-atividades.test.tsx` reprova classe ou
cor feita à mão. O pedido, a dica, a devolutiva e o Ouvir moram só no balão do Zappy.

- `index.tsx` junta a mesa, as janelas e a barra; cada programa é um arquivo (`arquivos`, `navegador`, `editores`, `planilha`,
  `dinheiro`, `laboratorios`, `avulsos`) e `desenhos.tsx` tem as figuras citadas em `art`.
- Só aparecem os comandos do que está escolhido. Com arquivo na mão, Copiar e Recortar viram Colar.
- **Na aula** (`na-aula.tsx`) os comandos ficam no cartão da atividade, numa fileira só, no centro (`.kz-pe-da-missao`,
  `ui/src/kids/computador/moldura.css`): Dica, Recomeçar (Fazer de novo no fim), Desfazer e Conferir. **O pé da aula é só da
  aula**, nas sete faixas (pedido dela, 29/12/2026): uma parte pode ter mais de uma atividade, e cada uma recomeça e confere a
  sua. Com o computador mais alto que a tela, a fileira fica presa logo acima do pé. Nada de levar botão de atividade para lá:
  `tests/botoes-no-cartao.test.ts` reprova.
- O selo do cartão e o do pé da aula são o mesmo (`ehFacaVoce`, `lib/passos-da-parte.ts`): basta um momento no computador para a
  atividade inteira ser "Faça você". O momento que não é no computador mostra o cabeçalho de sempre, sem um segundo selo.
- **Digitação** (`rodada.tsx` e `digitacao.tsx`, 29/12/2026): a última letra certa grava e confere sozinha (`praticaDireta`,
  `hasCheckButton` e `decides` do core dizem isso à aula, à biblioteca e ao Admin). O verde aparece na hora, antes de a resposta
  voltar. Sem internet, a frase continua verde e o cartão oferece o Conferir. As rodadas da aula ficam na linha do selo, e "Próxima
  rodada" é a do cartão. Na biblioteca da Faísca, os programas do computador não abrem a janela da estrela
  (`partida-do-jogo.tsx`): o que a criança fez continua à vista. `paraTreinarMais` leva ao fim da atividade as teclas que trocaram.
  Provas: `tests/digitacao-na-aula.test.ts`, com as sete faixas, o teclado de verdade e a queda da internet.
- **Oficina de Ideias** (`simulador/oficina.tsx`, 29/12/2026): na aula e na biblioteca, `OficinaStage`
  (`activity-library/games/faisca-game-stage.tsx`) põe o quadro inicial no estado e calcula o pedido, a dica e a resposta com as
  funções do core, sem esperar o servidor para escrever a frase. O único Conferir é o da atividade. Do Construtor em diante há
  Desfazer. Depois de acertar, "Fazer de novo" vira um treino local: a resposta que valeu continua gravada. `comMaisUma` guarda no
  máximo 60 escolhas por rodada, para o registro não encher.
- **Conferir a Digitação e a Oficina no navegador:** o fluxo `Práticas no navegador` (`.github/workflows/praticas-no-navegador.yml`) roda sozinho em
  push nas branches `ensaio/**`. Ele joga as 798 rodadas publicadas errando e acertando (`playground/praticas-jogar.mjs`), procura palavra partida
  (`palavras.mjs`), fotografa a biblioteca, a aula e o Meu Computador (`praticas-fotos.mjs`, artefatos `fotos-*`) e gera os cadernos em PDF.
- **Página solta**, com o CSS do Kids e sem servidor: `bun playground/computador.mjs` monta `.cache/computador/index.html`.
  `?m=<arquivo>&a=<chave>&r=<rodada>&n=<ações|tudo>&faixa=<faixa>` abre uma rodada; `?aula=computacao/aula-8&parte=3&feitos=1`, a aula.
- `node playground/computador-jogar.mjs 1280x800` joga cada rodada com toques de verdade: conferir sem fazer nada, pela metade e
  pelo caminho certo. `node playground/computador-medir.mjs 390x844` procura texto cortado, letra pequena, alvo menor que 44 px e
  peça para fora da janela. Rodar os dois em 1280x800, 820x1180 e 390x844 ao mudar uma tela ou uma missão.
- `node playground/palavras.mjs 390x844 8 missoes` acusa palavra partida no meio (regra dela de 28/12). Nas peças do
  computador, use `overflow-wrap: break-word`, nunca `anywhere`: com `anywhere` a largura mínima é uma letra.
- **Faísca e Explorador**: um programa e uma ação por vez, sem a fila de passos. A mesa convida com `convitePara` ("Vamos guardar
  o desenho. Toque na Caixa."), e o Conferir antes de começar usa a mesma frase (`ondeAbrir`). No Explorador, preço acima de 5
  vira número com uma moeda, a loja tem a cor do nome, a Variação não aparece (entregava a conta) e a resposta pode ser a própria
  página (`PaginasParaEscolher`). Missão com `offline` ganha a chave da internet nos Ajustes.
- O que a tela manda numa ação composta vai inteiro nela: o Guardar do Texto levava o rascunho do desenho anterior e o primeiro
  toque não guardava.

## O Sonora (29/12/2026)

- **Duas entradas:** `components/sonora/livre.tsx` (Kids `/sonora` e Família `/sonora`: "Minhas músicas" e a mesa) e
  `components/sonora.tsx` (o bloco da aula e das bibliotecas: só a mesa, `atividade.jsx`). A mesa (`mesa.jsx`) é a mesma: o que muda
  nela muda também nas aulas.
- **A galeria** (`galeria-de-musicas.tsx`) usa as peças de `@sistemazero/ui/kids/galeria`. A capa nasce das notas (`capa.ts`) e vai como
  `thumb` para a conta. "Ouvir" toca sem abrir a música. As prontas da Faísca e do Explorador ficam em `prontas.ts`.
- **A faixa da música** (`faixaDaMusica`): a galeria mostra a faixa da criança e as de antes. Uma sequência nunca vira grade.
- **Onde a música está** (`conta.ts`, `EstadoSonora`): `guardado`, `guardando`, `aqui` (ainda não subiu, e "Guardar na conta" tenta de
  novo) e `soAqui` (a conta não guarda músicas: adulto sem o Estúdio, ou perfil sem licença). Em `soAqui` a tela diz que as músicas
  ficam neste computador e **não** oferece "Guardar na conta", que seria recusado.
- **Nome pedido pela família.** Em Minha família → Criações → Músicas do Sonora, o responsável pode pedir a troca do nome.
  O Kids espera a sincronização e reserva o pedido por ferramenta e perfil. Só confirma o nome após a gravação na conta.
  Se o envio falhar ou a música estiver em edição, o pedido continua pendente para uma nova visita.
- **Tirar:** a criança marca (`SONORA_SONG_MARKS_API`, `/api/criacoes/musicas-do-sonora`), e a música volta por 30 dias (`marcas.ts`); a música tirada some também dos sons que o Estúdio oferece. O
  adulto não tem marcas: a tela pergunta antes e apaga de vez.
- **Tamanho:** toda casa e toda peça tem 44 px (no celular, dentro da aula, a casa fica com 40 de largura e 44 de altura). Num notebook
  de 1366x650 o Tocar e a última linha da grade cabem sem rolar, nas cinco abas.
- Prova: `node packages/community-kids/tests/sonora-browser.mjs [--fotos] [--faixa=faisca] [--so=SonEd] [--sem-telas]`, em 1440, 1366x650,
  1024x768, 834, 390 e 320. Roda no CI (`ci-pacotes`). Por dentro da Família: `packages/familia/tests/ferramenta-original-browser.mjs`.

## O alto do Meu Computador (29/12/2026)

- `AltoDoComputador` (`@sistemazero/ui/kids/computador`) põe a plaquinha verde, Voltar, Ouvir, o recado e Apoios em cima da mesa, só no uso
  livre. Num programa aberto quem fala é a janela dele, e a frase sai sem a plaquinha mudar de altura.
- No Família a faixa marinha já traz a volta e o nome: a plaquinha fica só para o leitor de tela, o computador ocupa a página e o recado
  passa por cima da mesa e some sozinho (`ferramentas-no-familia.css`). Um aviso que vale até ser resolvido usa `fica` e continua à vista.
- Prova: `node packages/community-kids/tests/meu-computador-browser.mjs [--fotos]`.

## Ferramentas de curso na Família

O BFF courseTools usa sessão adulta, resposta privada e comandos validados. Em HTML, declare collects para receber learning:course-answers e use window.learning.answer com as chaves declaradas. Preserve learning:family-interests. Para uma atividade pronta, adicione o componente ao registro fechado de platform-activity.tsx com a mesma chave de readyActivities no core.


## Liberação de ferramentas na comemoração

A conclusão lê os cartões liberados pela aula. Se a última aula abre o Plano Telas Aliadas, a ação principal leva ao plano. A conta conserva cada liberação no curso. O cadastro e os jogos de uma criança continuam na ficha compartilhada.

## Atividades prontas da Família

O bloco interativo platform resolve a tela pelo provedor da aplicação. As telas destas doze atividades pertencem ao pacote familia. Evite importá-las pelo shell ou pelo Kids. Preserve a navegação de partes opcionais e a confirmação de conclusão das obrigatórias.
