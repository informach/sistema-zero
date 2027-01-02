## O estado do Multiplayer em deltas (`multiplayer/snapshot-delta`, MP-58, 29/12/2026)

- `encodeSnapshotDelta(base, next)` / `applySnapshotDelta(base, delta)`: o delta do estado confirmado
  (formato no topo do arquivo). O aplicado tem de sair IGUAL ao retrato inteiro, byte a byte
  (`JSON.stringify`): as chaves na ordem da base e os números como vieram. O vetor da física em
  maiúscula (`P`, `R`, `V`, `W`) leva o decimal curto do número de 32 bits e volta pelo
  `Math.fround`; só vai assim quando todos os números voltam exatos. Mudou o formato: mude o
  `delta.py` do pacote local junto (`multiplayer-python`, `testes/deltas-do-core.generated.json` pelo `gerar.ts`)
  e a projeção de saída (`output-projection.ts`, que conta o pior delta).
- `SnapshotDeltaSender` (a sala, um por conexão) e `SnapshotDeltaReceiver` (quem recebe): retrato de
  referência a cada `REFERENCE_SNAPSHOT_TICKS`; a base só muda com `sent` (a entrega que saiu).
- `projectRoomOutput` conta o pior segundo com deltas; `fullBytesPerSecond` é o protocolo 1. As
  chaves que mudam só num acontecimento da sala (`ROOM_EVENT_PUBLIC_KEYS`) ficam fora do ritmo, como
  os efeitos. `ROOM_OUTPUT_EXCEEDED` (errors.ts) é a recusa na publicação.

## Nome de quem convidou: `referrals/inviter-name` e o direito de abrir salas (MP-47, 29/12/2026)

`inviterFirstNameOf` (`src/referrals/inviter-name.ts`, exportado por `@sistemazero/core/referrals` e
reexportado com `isInviterFirstName` por `multiplayer/hosting-rights`) é a régua única do primeiro
nome de quem convidou: a primeira palavra em NFC, nada com caractere de controle, formatação (marcas
de direção, ZWJ), uso privado ou metade de par, e no máximo `INVITER_FIRST_NAME_MAX` (40) pontos de
código cortados por grafema (`Intl.Segmenter`). Aceita letras e acentos de outros alfabetos, hífen
e apóstrofo. Contatos, links e números não viram nomes, mesmo se o @ vier depois do limite.
Sem nome válido, a página pública usa “Alguém” e a sala mantém “por um convite”. O Referrals aplica ao mandar, o Members ao guardar e
ao ler, o Família ao mostrar. `HostingRightsSchema` aceita `inviterFirstName` opcional (só na forma
da régua e só com a fonte `invite`); `StaffHostingRightsSchema` é o mesmo sem o nome e é o `current`
do `AdminRoomRightsSchema`; `staffHostingRightsOf` tira o nome. A política da remoção adulta do
Members ganhou a v11 (`peer-destination.ts`, as mesmas disposições da v10 do Sonora).

## Regras do Multiplayer: o corpo de peças `tile-platformer` (26/12/2026)

Lote C2 do passo 3 (`docs/qa/multiplayer/PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md`). O controlador
`tile-platformer` é o herói da aventura do Jogo 2D Avançado: o kernel o resolve contra as caixas
paradas com o resolvedor de peças da campanha (`multiplayer-sim/native/src/tiles2d.rs`). O
`validateRules` (`multiplayer/rules.ts`) tem a MESMA régua do `Program::validate` do kernel: 2D,
corpo cinemático, uma caixa no centro sem giro e de até `TILE_BODY_MAX_HALF_EXTENT` (8) células por
lado; onde ele existe, todo colisor não sensor de corpo estático ou cinemático é caixa. Mudou uma das
duas pontas: mude a outra e rode `multiplayer-sim/tests/tile-contact.test.ts`.

**As peças da campanha (MP-35, 27/12/2026, `docs/qa/multiplayer/MP-35-PECAS-20261227.md`).** O
controle do `tile-platformer` não é velocidade: o kernel GUARDA os eixos (andar, cima/baixo e, no
terceiro eixo, correr 0 ou 1) e o pulo SEGURADO (`TileInput`), e o resolvedor faz o aperto, o
buffer, o coiote e o corte a cada passo. Por isso o `validateRules` deixa o terceiro eixo do controle
de um `tile-platformer` ser um número qualquer no 2D (o kernel recusa o que não é 0 ou 1 na entrada).
As zonas das peças são controles de corpos PARADOS: `tile-one-way`, `tile-water`, `tile-ladder` e
`tile-zone` (`TILE_ZONE_CONTROLLERS`), sempre 2D, sensoras, do mundo e de caixas sem giro (a mesma
régua do kernel). Para o corpo de peças, encostar numa caixa sólida parada é só a cabeçada e
encostar numa zona é a célula do centro (`multiplayer-sim/tests/tile-pieces.test.ts`).

**Os inimigos da campanha (MP-35, parte 2, 28/12/2026, `docs/qa/multiplayer/MP-35-PARTE2-20261228.md`).**
`tile-walker`, `tile-spiky`, `tile-shell`, `tile-flyer` e `tile-boss` (`TILE_ACTOR_FIELDS`) são
corpos 2D, cinemáticos, SENSORES, do mundo, de uma caixa no centro sem giro, com os campos públicos
do tipo (o estado que o kernel lê e escreve: `velocidade`, `direcao`, `no-chao`, `casco`, `graca`,
`alcance`, `origem-x`, `origem-y`, `vida`, `vida-inicial`). Não aceitam o efeito `control`. Onde há
inimigos, o `tile-platformer` declara `retorno-x` e `retorno-y` (o dano no passo volta para eles) e,
se declarar `forma`, declara `protegido-ate` junto (`TILE_HERO_HARM_FIELDS`). A mesma régua do
`Program::validate` do kernel: mudou uma ponta, mude a outra e rode
`multiplayer-sim/tests/tile-actors.test.ts`.

# CLAUDE.md — @sistemazero/core

## O registro Multiplayer versão 2: a troca de motor (`studio/project-multiplayer`, 26/12/2026)

MP-31, recibo `docs/qa/multiplayer/MP-31-TROCA-DE-MOTOR-20261226.md`:
- `StudioProjectMultiplayerSchema` é a união da versão 1 (como sempre: sem troca, byte a byte igual) e
  da versão 2 (os mesmos campos e mais `engineSwitch`: `from`, `to` = o `engine` do registro, `ids`
  com pares `[antes, depois]` de peças, objetos, ações, valores, objetivos, fases, equipes, formas e
  as quatro vagas, `removed` com o que era do motor antigo e `previous`, a cópia exata do registro
  anterior). O anterior guardado nunca guarda o anterior dele (um passo de desfazer).
- `studioProjectMultiplayerIssue` lê as versões 1 e 2; 3 ou mais é formato futuro, também dentro de
  `engineSwitch.previous`. A versão do mapa (`engineSwitch.version`) é própria.
- O esquema confere a forma e a coerência entre motores (mesma linguagem, `to` igual ao motor, o
  anterior no motor `from`, ids sem repetir, vagas sem mudar). A correspondência do mapa com as
  regras fica no Estúdio (`assertMultiplayerRecord`), que tem o validador das regras.
- Mudar este arquivo muda o perfil de validação do studio-runtime (regenerar).

## O conteúdo do ano do Construtor: `aula_con_ano` e as 45 aulas (27/12/2026)

- **`AULAS_CONSTRUTOR_ANO`** (`activity-games/aulas-construtor-ano`) é o Faça você das 45 aulas de Matemática do
  Construtor. `AULAS_CONSTRUTOR` (as 25 de antes) fica como está: os testes e os geradores das outras faixas leem de lá,
  e as aulas novas reaproveitam momentos dela por `momentoDeAntes`.
- **`aula_con_ano`** é uma mecânica só, com um quadro por material (`explorador/con-ano-schemas.ts`), e a regra de cada
  quadro mora em `con-ano-regras.ts` (`regraDoCon`: começo, o que está fora, o que falta e a jogada certa). A jogada é
  sempre uma lista de números. Número com vírgula anda inteiro (6,45 é 645); dinheiro, em centavos.
- **As etapas** (`etapasDoCon`) são as do plano à vista: `antes` (a estimativa), `quadro`, `registro` (as lacunas do
  painel) e `cartas` (a pergunta do fim). Quem abre cada uma é a conferência, pelas marcas (`MARCAS_DE_ETAPA`).
- Quadro novo: esquema, regra e desenho (member-shell), mais um caso no
  `member-shell/tests/fixtures/aula-con-ano-dom.fixture.tsx`, que joga as rodadas só com toques.
- **Os jogos 26 a 39 das três bibliotecas** (`catalog-construtor-ano-*.ts`, lidos por `construtor-biblioteca.ts`) usam as
  mesmas mecânicas. O texto de cada jogo é escrito uma vez só, aqui. Mudou uma rodada? Rode
  `docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/gerar-jogos-do-ano.ts` e publique no Admin.

## As bibliotecas e os simulados depois da revisão (25/12/2026)

- **O nome que a criança lê** ("A Ilha dos Bichinhos") sai de `activity-library/learner-names.ts`
  (`libraryLearnerName(slug)`), com o convite e a etiqueta. O `title` do manifesto é o nome interno, da equipe. Para
  mudar: edite ali, rode `bun docs/aulas-interativas-tecnico/qa/nomes-das-bibliotecas.ts --gravar` e publique de novo.
- **"Treinar" das provas** (`activity-games/jogos-de-matematica.ts`): a fonte da questão (`simulados/provas/*.ts`)
  escreve o jogo, e o gerador o põe na família (`:treino-intermediario-07`; em Educação financeira, `:missao-07`). O
  destino só sai do servidor na correção da prova entregue (`trainingGame`); para comparar provas, use
  `familyWithoutTraining`. `JOGOS_DE_MATEMATICA` tem os títulos de cada mapa: jogo que muda de nome muda no mapa, no
  manifesto e ali, e `tests/jogos-de-matematica.test.ts` confere.
- **O retorno do erro em Educação financeira** tem duas linhas: o engano, com os números da mesa, e o próximo passo da
  conta (`orientarArquiteto`). A tela mostra a primeira no primeiro erro e as duas do segundo em diante. O recado de
  cada resposta errada da segunda pergunta está em `arquiteto-enganos.json`, `visionario-enganos.json` e
  `realizador-enganos.json` (`enganoDaResposta`: nível, `jogo.rodada` e a resposta); na Faísca, em `decisoes-enganos.ts`,
  e na Vila do Explorador, em `vila-enganos.ts`. Só o servidor importa esses arquivos.
- **"Ver exemplo" nunca mostra a resposta da rodada.** Quando o gesto não cabe sem ela, o exemplo usa um caso próprio
  (`exemplos-financas.ts`), e `tests/activity-games-exemplos-financas.test.ts` confere todas as rodadas.
- **Campo novo na correção** (o esquema é estrito, e um app antigo recusa a correção inteira): primeiro no ar Members,
  Kids, Família e Admin; só depois as provas que o usam.
- O conteúdo das bibliotecas mora no banco: texto novo só aparece depois de importar e publicar no Admin
  (`docs/operations/publicar-bibliotecas.md`).

## Jogo hospedado e artefato da sala: `multiplayer/hosted-play` e `studio/artifact-authorization` (24/12/2026)

Contratos da MP-26 e da MP-27, pela recomendação aprovada de antemão pela dona (lista no recibo
`docs/qa/multiplayer/MP-26-autorizacao-comum-20261224.md`):
- `multiplayer/hosted-play` (subpath próprio; o editor nunca importa o índice): o pedido S2S do BFF ao
  Members antes de entregar qualquer coisa que execute um jogo do Mural, a decisão
  (`allowed`, `displayState`, `binding`, `execution`, `artifactAccess`) e a conta pura
  `resolveHostedPlayRule`. O jogo individual roda até T + 12 meses de calendário (o calendário de
  `hosting-policy`), depois adormece; sem fonte ou sem dono comprovado é `ambiguous` (sem prazo
  inventado, continua como antes). `rule: 'observed'` = o ambiente ainda não liga a regra.
- `studio/artifact-authorization`: o contexto tipado da leitura de uma revisão no Worker
  (`public-play` ou `room-source`), a decisão presa à revisão exata, o pin da sala (`room-pin`) e as
  capacidades assinadas pelo Worker (`/v1/room-sources/<token>`, `/v1/room-leases/<token>`).
  Mudar este arquivo muda o perfil de validação do studio-runtime (regenerar).

## As salas de jogo da turma: `multiplayer/school-rooms` (23/12/2026)

Contrato APROVADO pela dona (Multiplayer na escola): a regra de entrada (`schoolRoomAdmits`: só a
mesma escola e a mesma turma; a sala da família nunca recebe o crachá), a lista das salas para a
equipe por papel (`schoolRoomStaffMayAct`, `SCHOOL_ROOM_OVERVIEW_ROLES`) e encerrar e tirar com motivo
(`SchoolRoomActionReasonSchema`: três opções; "Outro motivo" com texto de 1 a 200) e o registro de quem
fez (`SchoolRoomLogEntrySchema`). Também os fios internos entre o serviço de salas, o serviço das
escolas e o Auth (`SCHOOL_ROOM_STANDING_PATH`, `SCHOOL_PLAY_SESSION_PATH`, `/internal/v1/school/*`).
A origem da sala no rascunho da aula (`multiplayer/room-origin`, `school-lesson-draft`: escola, turma,
aula, bloco, revisão, `sourceHash` e perfil; o perfil é o autor e a conta do slot, público Kids) foi
aprovada depois. Qualquer outro contrato novo pede aprovação.

## O resultado da partida na Cena Viva: `cenaVivaResult` (23/12/2026)

Contar blocos aprovava o gato que pula antes de andar e o jogo que acaba com zero estrelas. A regra
`{type:'cenaVivaResult', start?: Passo[], tap?: {who, steps}}` (`learning/cena-viva-result.ts`) simula a
partida pelos DADOS da IR (`cv:scene`), sem executar código da criança. Cada passo diz o que acontece
(`does`: walk, jump, meet, star, sound, note, face, light-on, light-off, finish, stop), quem, em qual
"Quando" e quantas vezes; só a ordem conta, e outras coisas podem acontecer no meio. `tap` toca no
personagem depois da fase da bandeira. `stop` é a posição final em relação a outro personagem.
- ⚠️ Regras e tempos são cópia do motor (`studio/.../cena-viva/runtimeEngine.ts`). A prova
  `studio/.../cena-viva/__tests__/cenaResult.parity.test.ts` roda os mesmos programas nos dois: mudou o
  motor, mude aqui.
- Tetos por fase: 30 s de jogo e `MAX_WORK`. Passou do teto, a fase é lida só até ali (`cut`).
- Onde mais mexer num feito novo: DTO do members (`learning.dtos.ts`), editor do Admin
  (`cena-viva-result-rule-editor.tsx`). Um manifesto com a regra num servidor antigo é recusado:
  publique o código antes de importar.
- Testes: `learning/cena-viva-result.test.ts` e o uso real em
  `docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva.test.ts`.

## O Faça você da Computação, Explorador ao Realizador, pela régua da Faísca (22/12/2026)

Régua: `docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`. Mudanças no core, só por acréscimo (campo
ausente = como antes):
- `aula_ct_computacao` e `aula_iv_computacao` (`explorador/aula-ct-computacao.ts`, `aula-iv-computacao.ts`)
  ganharam `config.exemplo` (o plano do "Ver exemplo"), como o Arquiteto, o Visionário e o Realizador. O
  `solutionIssue` recusa exemplo igual a um plano aceito (menos quando toda combinação é aceita) e exige
  opção recusada em cada grupo que tem opção errada. Um manifesto com `exemplo` num core antigo é recusado:
  deploy do core antes de reimportar.
- `aula_rl_computacao`: quando a primeira escolha é aceita e o erro vem depois, o `evaluate` devolve também a
  marca `avancou` (o retorno é o `tente`); erro na primeira continua `['ajustar', 'passo-0']`.
- Em todas essas mecânicas, o `ajuste` responde à primeira escolha errada e o `tente` a quem acertou a
  primeira: o texto do `tente` começa pelo avanço e nunca diz a escolha. Os textos moram nos manifestos, com o
  registro `producao-flat2d/gerador/atividade_20261222.py` de cada faixa.
- Testes: `tests/aulas-{explorador,construtor,inventor,arquiteto,visionario,realizador}-computacao.test.ts`.

## A revisão do Faça você de Matemática, Explorador ao Realizador (22/12/2026)

A régua da Faísca (`docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md`: pedido com uma ação por vez e
sem o dado que entrega a resposta, dicas e retornos que dizem o que observar) levada às outras faixas.
Onde mora cada uma:
- Explorador: direto em `explorador/x1-aulas.ts` a `x4-aulas.ts` (nenhuma faixa lê esses momentos).
- Construtor e Inventor: NÃO nos `k*-aulas.ts`, `nr*-aulas.ts` e `n*-aulas.ts`, que o Inventor, o
  Arquiteto e o Realizador leem como base. A revisão é uma camada por cima
  (`explorador/revisao-do-faca-voce.ts`, `comRevisaoDoFacaVoce`: `prompt`, `hints` e `rever` trocam
  inteiros; `config` e `solution` mesclados campo a campo; mecânica e momento não mudam), com os dados
  em `explorador/construtor-revisao.ts` e `explorador/inventor-revisao.ts`. `AULAS_CONSTRUTOR` e
  `AULAS_INVENTOR` são o curso (base + revisão); `AULAS_CONSTRUTOR_BASE` e `AULAS_INVENTOR_BASE` são o
  de antes. ⚠️ Faixa que parte do Inventor ou do Construtor lê o `_BASE` (o `rr2-aulas.ts` monta as
  aulas R11 e R17 do `AULAS_INVENTOR_BASE`), e o teste que confere "parte do Inventor/Construtor" ou
  "nenhuma outra faixa liga `semAntecipar`" também (os testes `k*`, `n*`, `nr*`, `qr1`, `rr2` e
  `visionario-casos-1`/`-5` já fazem). A revisão do Inventor liga `semAntecipar` em 11 momentos.
- Arquiteto, Visionário e Realizador: nos casos (`qa*`, `wv*`, `rv*-casos.ts`), por cima dos protótipos.
Testes da camada: `tests/aulas-construtor-revisao.test.ts` e `tests/aulas-inventor-revisao.test.ts`.
Mecânicas mudadas na mesma revisão, por acréscimo (campo ausente = como antes):
- `pedidoCurto?: true` no momento 1 de `aula_arq_semelhanca` (`q1.ts`, `ARQ_SEMELHANCA_PEDIDO_CURTO`;
  Arquiteto 15, Visionário 15, Realizador 36) e de `aula_vis_entre_quadrados` (`w3.ts`; Visionário 34,
  Realizador 68): a fala do começo em duas linhas no tablet, igual ao pedido. No momento 2 é recusado.
- `comeco?` em `aula_rea_vistas`, `aula_rea_barras`, `aula_rea_fios` e `aula_rea_balanca` (`y1`–`y3`): a fala
  do começo quando o caso reescreve o pedido (sem ele, a fala montada pelos números volta depois do Recomeçar).
- `aula_arq_pitagoras` momento 2 com `semAntecipar`: o retorno do lado errado não monta mais "o quadrado do
  outro lado é H² − L²".
Falas fixas que entregavam a conta foram trocadas para todas as faixas (balança, vistas, área, tabela, casas e
guardar do Construtor; `aula_exp_*` do Explorador; `aula_rea_*`; os separadores com `listar`/`reserva`; "Toque no
x" em `w1.ts`, que também mudou o pedido do protótipo `w1-aulas.ts`, só a gramática). Os componentes do
member-shell acompanham: o total da 2ª lacuna fica "__" até a 1ª ser registrada (tabela, área, guardar, vistas).
Os vídeos: os `<faixa>_video/checar.py` aceitam que o vídeo diga um número que o momento 1 já mostra na tela
(`dados_na_tela`: o pedido, os números da config e da pergunta da previsão), porque o pedido não repete mais o
dado. Depois de mudar um caso: `faca-voce-<faixa>.ts`, `gerar_conteudo.py --faixa <f>`, `storyboards.py` e
`conferir.py` da faixa (o storyboard copia o pedido; o conferir acusa vídeo que diz a resposta nova).

## Os jogos de Matemática do Realizador com caso próprio (22/12/2026)

`activity-games/aulas-realizador.ts` tem DOIS catálogos, no molde do Visionário. `AULAS_REALIZADOR_BASE`
são os protótipos de 19/12 (`rr1`–`rr4`, `y1`–`y3`): nunca mudam (os testes `aulas-realizador-rr*`/`-y*`
importam o `_BASE`). `AULAS_REALIZADOR` (o que o curso usa) = `comCasosDoRealizador(BASE, CASOS_RV1…11,
REVER_DO_REALIZADOR)` (`explorador/realizador-casos.ts`): o caso próprio de cada momento (`rv1-casos.ts` a
`rv11-casos.ts`: `prompt`, `hints`, `config` e `solution` mesclados campo a campo, `prever` e `situacao`;
a fala da razão certa da situação nova é a `explanation`) e o "No vídeo:" dos vídeos flat 2D
(`rever-do-realizador.ts`, ESCRITO pelo
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/rever_no_core.py`, não à mão).
Conferência: `realizador_video/catalogos.ts --comparar registros/catalogos-antes.json` (só `realizador/`
muda) e `registros/repetidos.ts --falhar` (nenhum caso igual ao de outra faixa, de um protótipo ou de
outra aula do Realizador). Testes: `tests/aulas-realizador-casos-1..11` (o curso) e
`tests/aulas-realizador-rr*`/`-y*` (os protótipos). Os testes das outras faixas que conferiam "nenhuma
outra faixa liga `semAntecipar`" olham o `AULAS_REALIZADOR_BASE`.
Mecânicas mudadas na mesma revisão, só por acréscimo (campo ausente = como antes; as outras faixas não
mudam): `semAntecipar?: true` em `aula_rea_mediana` e `aula_rea_balanca` (`y3.ts`); a semelhança
`aula_arq_semelhanca` (`q1.ts`) ganhou `retangulo-8-15-17` (também em `ARQ_SEMELHANCA_RETOS`) e
`isosceles-10-10-16`; `aula_arq_separadores` (`q2.ts`) aceita `listar?: 2..6` (momento 1) e
`reserva?: 1..2` (momento 2), e só com um deles até 6 objetos e 8 posições (`arqListar`,
`arqTotalDeObjetos`, `arqComReserva`); `aula_vis_separadores` (`w3.ts`) aceita `filaLonga?: true` (7 e 8
peças; `VIS_SEP_MAX_PECAS`, `VIS_SEP_MAX_PECAS_LONGA`); `aula_vis_tabela_casos` (`w4.ts`) aceita
`eventos?: {nomes, faces}` só nas moedas (`visTabelaFaces`, `visTabelaNomes`, `visTabelaFala.semAlvo`);
`aula_con_pistas` (`k3.ts`): `aulaConPistasFora`, no momento 1 com o cartão de OUTRA forma que a da
regra, a conclusão certa é "não dá para saber", sem `desenho` e com 3 falas. Os componentes do
member-shell `n1-paridade` (casa de 56 px no 7 × 7), `q1-semelhanca`, `q2-separadores`,
`w3-separadores`, `w4-tabela` e `k3-pistas` acompanham (conferir num navegador).

## O "Ver exemplo" da Computação do Realizador (22/12/2026)

`activity-games/explorador/aula-rl-computacao.ts` (Oficina do Bairro) ganhou `config.exemplo`, como o
`aula_vs_computacao` do Visionário e o `aula_aq_computacao` do Arquiteto: o plano que o "Ver exemplo"
monta. `configIssue` recusa exemplo impossível; `solutionIssue` recusa exemplo que use uma escolha aceita
num grupo em que há escolha recusada, ou que seja, inteiro, um plano aceito (`exemploSemResposta`). Os 30
exemplos estão nos manifestos de `docs/aulas-interativas/realizador/computacao/nativo/` (registro em
`producao-flat2d/gerador/atividade_20261222.py`). Um manifesto com `exemplo` num core antigo é recusado:
deploy do core antes de reimportar. Teste: `tests/aulas-realizador-computacao.test.ts` (o exemplo existe e o
mesmo exemplo com o primeiro plano aceito é recusado; o Rever é conferido em `vozes/zappy-atividades`).

## O dinheiro dos laboratórios do Realizador (22/12/2026, Educação financeira)

`activity-games/realizador-laboratorios.ts`: a escala do dinheiro dos laboratórios do Realizador, no molde
do Visionário, em blocos por nível (`ESCALA_BASICO`, `ESCALA_INTERMEDIARIO`, `ESCALA_AVANCADO` e os
`SEM_ESCALA_*`, com o motivo: FGC, só percentuais, meses ou peças), `escalaDoLaboratorioDoRealizador` e
`nivelDoRealizador`. ⚠️ Nunca a mesma escala do Visionário no mesmo jogo (os mesmos reais voltariam); os
testes conferem. `orientarArquiteto` (`arquiteto-retorno.ts`) passa o retorno do laboratório `fin_realizador`
(o engano e o próximo passo) pela escala, com `reaisNaEscala` do Visionário. Os casos, textos, exemplos e laboratórios dos
`realizador*-cenas.json` e gabaritos saem dos registros
`docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/*_{basico,intermediario,avancado}_20261222.*`
(os laboratórios a partir dos retratos `laboratorios_base_<nível>_20261222.json`): NÃO edite à mão. Testes:
`tests/activity-games-exemplos-realizador-{basico,intermediario,avancado}.test.ts` e, depois do
`bibliotecas/gerar-jogos.ts`, `tests/activity-games-realizador.test.ts`.

## Telas da criança no Multiplayer (23/12/2026, MP-45, contratos aprovados por ela)

- `multiplayer/reactions.ts` (subpath `@sistemazero/core/multiplayer/reactions`): as seis reações
  prontas (`boa`, `haha`, `uau`, `valeu`, `de-novo`, `espera` → "Boa!" … "Espera!"), o pedido
  `{reaction}` e o repasse `{slot, reaction}` (sem campo a mais), `reactionAllowedAt` (uma a cada
  `reactionIntervalMs` = 2 s, por pessoa) e `ROOM_REACTION_SHOW_MS` (3 s na tela). Sem texto livre.
- `multiplayer/invitation.ts`: `cancelled` em `ADMISSION_STATUSES` (quem pediu cancelou enquanto
  esperava) e `ADMISSION_CANCEL_ACTION` (`POST /v1/admissions/:id/cancel`, sem corpo).

## Convidados gratuitos do Multiplayer (22/12/2026, Etapa 5.4, MP-15)

- Subpath `@sistemazero/core/family-identity/sponsored-play` (purpose `sponsored-play`): até
  `SPONSORED_GUESTS_MAX` (3) convidados por responsável, código de entrada de 32 bytes em base64url
  (`SponsoredGuestCodeSchema`, vale `SPONSORED_GUEST_CODE_TTL_MS` = 24 h, uso único), os contratos
  de criar/listar/apagar/gerar código/trocar pela sessão (`SponsoredGuest*Schema`), o próprio perfil
  do convidado (`SponsoredGuestSelfSchema`), a prova S2S da sessão (`GuestSessionProof*Schema`) e
  as rotas do Auth (`SPONSORED_GUESTS_PATH`, `GUEST_SESSION_*_PATH`, `GUEST_SELF_PATH`).
- O apelido é montado (`sponsored-play-nickname.ts`, SEM zod e sem imports: a borda e o navegador
  leem): bicho (`SPONSORED_GUEST_ANIMALS`, com gênero) + cor (`SPONSORED_GUEST_COLORS`, concordando)
  + número 1..99, "Raposa Roxa 14". `sponsoredGuestNickname(parts)` lança fora das listas;
  `parseSponsoredGuestNickname(texto)` só aceita a forma exata. Lista inicial; a equipe pedagógica
  revisa. Id novo entra no fim; nunca renomear nem tirar (convidados e tokens vivos guardam).
- `security/guest-session.ts`: a claim `guest` do token (`{sessionId, accountId, nickname}`, sem
  campo a mais; `parseGuestSessionClaim`) e o cabeçalho `x-auth-guest-session-id`
  (`GUEST_IDENTITY_HEADERS`).
- Multiplayer: `HOSTING_EDGE_IDENTITY_HEADERS` ganhou `x-auth-guest-session-id`;
  `HostingSessionSchema.kind` ganhou `guest`; o `participate` usa `HostingParticipantSchema`
  (`audience` `kids|adult|guest`), e o `HostingAuthorSchema` (autor, `host`) continua sem `guest`:
  convidado nunca hospeda. `SubjectStandingRequestSchema.audience` ganhou `guest` (o convidado
  existe, é desta conta e a conta está ativa). ⚠️ Estritos: Members, Multiplayer e Auth sobem na
  mesma onda. Teste: `tests/sponsored-play.test.ts`.

## O dinheiro dos laboratórios do Visionário (22/12/2026)

`activity-games/visionario-laboratorios.ts`: `ESCALA_DOS_LABORATORIOS` (nível → jogo → k), `SEM_ESCALA`
(os jogos que mantêm os números do Arquiteto, com o motivo: FGC, só percentuais, meses ou peças),
`escalaDoLaboratorio`, `nivelDoVisionario` e `reaisNaEscala(texto, k)` (cada "R$ 1.234,50" vezes k). Os
laboratórios do Visionário usam as calculadoras do Arquiteto (member-shell) com os MESMOS valores nos
controles (gabarito e avaliação iguais) e o dinheiro da tela, do Ouvir e do retorno k vezes maior.
`orientarArquiteto` (`arquiteto-retorno.ts`) passa o engano e o próximo passo do `fin_visionario` pela escala;
o Arquiteto e o Realizador não mudam. O conteúdo é do registro
`docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_laboratorios_20261222.ts`
(parte do retrato `laboratorios_base_20261222.json`; NÃO edite os laboratórios dos `visionario*-cenas.json`
à mão). Teste: o bloco dos laboratórios de `tests/activity-games-exemplos-visionario.test.ts`.

## Os jogos de Matemática do Visionário com caso próprio (22/12/2026)

`activity-games/aulas-visionario.ts` tem DOIS catálogos, no molde do Arquiteto. `AULAS_VISIONARIO_BASE`
são os protótipos de 18/12 (`wr1`–`wr4`, `w1`–`w4`), de onde o Realizador (`rr1`–`rr4`) parte: nunca
mudam com a revisão do Visionário (os `rr*-aulas.ts` e os testes de protótipo importam o `_BASE`).
`AULAS_VISIONARIO` (o que o curso usa) = `comCasosDoVisionario(BASE, CASOS_WV1…8, REVER_DO_VISIONARIO)`
(`explorador/visionario-casos.ts`): o caso próprio de cada momento (`wv1-casos.ts` a `wv8-casos.ts`:
`prompt`, `hints`, `config` e `solution` mesclados campo a campo, `prever` e `fronteira`; a fala da
condição certa é a `explanation`) e o "No vídeo:" dos vídeos flat 2D (`rever-do-visionario.ts`,
ESCRITO pelo `docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/rever_no_core.py`,
não à mão). Conferência: `visionario_video/catalogos.ts --comparar registros/catalogos-antes.json` (só
`visionario/` muda) e `registros/repetidos.ts --falhar`. Testes: `tests/aulas-visionario-casos-1..8`
(o curso) e `tests/aulas-visionario-w*.test.ts` (os protótipos).
Mecânicas mudadas na mesma revisão, só por acréscimo (as outras faixas não mudam): `semAntecipar?: true`
também em `aula_con_casas` (`k1.ts`), `aula_inv_invariante` (`n3.ts`) e `aula_vis_entre_quadrados`
(`w3.ts`); a tabela `aula_con_tabela` (`k2.ts`) joga até 30 casas; o polígono `aula_con_diagonais`
(`k5.ts`) vai até 16 lados (até 13 diagonais; pentadecágono e hexadecágono); a semelhança
`aula_arq_semelhanca` (`q1.ts`) ganhou `retangulo-5-12-13` e `escaleno-13-14-15` (`ARQ_SEMELHANCA_RETOS`,
área do maior até 999). Os componentes `k2-tabela`, `k3-caixas`, `k5-diagonais` e `q1-semelhanca` do
member-shell acompanham (conferir num navegador).

## Os jogos de Matemática do Arquiteto com caso próprio (22/12/2026)

`activity-games/aulas-arquiteto.ts` tem DOIS catálogos. `AULAS_ARQUITETO_BASE` são os protótipos de
18/12 (`qr1`–`qr3`, `q1`, `q2`), de onde o Visionário (`wr1`–`wr4`) e o Realizador (`rr2`, `rr4`)
partem: nunca mudam com a revisão do Arquiteto. `AULAS_ARQUITETO` (o que o curso usa) =
`comCasosDoArquiteto(BASE, CASOS_QA1…6, REVER_DO_ARQUITETO)` (`explorador/arquiteto-casos.ts`): o
caso próprio de cada momento (`qa1-casos.ts` a `qa6-casos.ts`: `prompt`, `hints`, `config` e
`solution` mesclados campo a campo, `prever`, `revisar`; a fala do cartão certo é a `explanation`) e
o "No vídeo:" dos vídeos flat 2D (`rever-do-arquiteto.ts`, ESCRITO pelo
`docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/rever_no_core.py`, não à mão).
⚠️ Faixa nova que parte do Arquiteto importa o `_BASE` (ou decide conscientemente partir do caso
próprio). Conferência: `arquiteto_video/catalogos.ts --comparar registros/catalogos-antes.json` (só
`arquiteto/` muda) e `registros/repetidos.ts --falhar`. Testes: `tests/aulas-arquiteto-casos-1..6`
(o curso) e `tests/aulas-arquiteto-q*.test.ts` (os protótipos).
Mecânicas mudadas na mesma revisão, sem mudar as outras faixas: `semAntecipar?: true` na config de
`aula_inv_restos`, `aula_inv_paridade` (`n1.ts`), `aula_con_guardar`, `aula_con_trocas`,
`aula_con_produtos` (`k4.ts`), `aula_con_divisao` (`k5.ts`), `aula_arq_candidatos`, `aula_arq_regras`
e `aula_arq_pitagoras` (`q1.ts`): troca as falas fixas que diziam o valor de uma lacuna vazia (os
componentes do member-shell `n1-paridade`, `k5-divisao` e `q1-pitagoras` também escondem o número
até o registro). Ausente = como antes; ligam o Arquiteto e o Visionário. A barra (`aula_con_fracoes`) aceita até
36 peças (`CON_FRACOES_MAX_PECAS`; tesouras só até 24) e o polígono (`aula_con_diagonais`) até 14
lados (16 desde a revisão do Visionário); os componentes `k1-fracoes` e `k5-diagonais` diminuem a peça e o número do triângulo acima
dos tamanhos de antes (conferir num navegador).

## As marcas valem para o Molda e o Pensa (19/12/2026)

`parent-controls/guardian-studio-games`: `STUDIO_GAME_MARK_TOOLS` = `studio`, `pinta`, `molda`,
`pensa` (vira CHECK no members). `MOLDA_MODEL_NAME_MAX` (48) e `moldaModelName` (a mesma régua do
Pinta, CÓPIA do `normalizeAssetName` do Molda, cortada em 48; as duas passam pelo `assetName`
privado); `PENSA_IDEA_NAME_MAX` (120, o `varchar` do título) e `pensaIdeaName` (sem controle,
espaços juntados, 1 a 120). O nome novo nos contratos (`pendingName`, `renames[].name`) vai até
`STUDIO_GAME_MARK_NAME_MAX` (120, o maior); cada ferramenta corta pela própria régua antes. A baixa
da ideia pelo responsável: `pensaIdeaFileName` (o `.pensa.json` do "Baixar uma cópia") e
`GuardianPensaIdeaDownloadSchema` (`{profileId, id, name, updatedAt, fileName, document}`).
`@sistemazero/core/pensa`: `PensaBoardSaveSchema.cover?` (data URL webp/jpeg em base64, até 20 mil,
`PENSA_BOARD_COVER_*`), a capa do quadro da Faísca. Teste: o bloco novo de
`tests/guardian-studio-games.test.ts`.

## As marcas valem para o Pinta (19/12/2026)

`parent-controls/guardian-studio-games`: `STUDIO_GAME_MARK_TOOLS` (`studio`, `pinta`, vira CHECK no
members), `PINTA_DRAWING_NAME_MAX` (48) e `pintaDrawingName` (a régua do nome do Pinta: sem acento,
minúsculas, hífen, cortado em 48; CÓPIA do `normalizeAssetName` do Pinta, conferida pelo teste de
paridade `pinta/src/core/pintaDrawingNameParity.test.ts`). Teste: o bloco novo de
`tests/guardian-studio-games.test.ts`.

## Realizador = a ferramenta original (18/12/2026)

`creator-tools/band-visual.ts`: `creatorToolIsOriginalForBand(tool, band)` é verdadeiro para
`pinta`, `molda` e `studio` na faixa `realizador` (o Pensa nunca). Decisão dela: o Realizador (e o
Família, que é Realizador) usa o Pinta, o Molda e o Estúdio validados antes da personalização por
faixa, sem "Mais ferramentas" recolhido, dicas rápidas nem galeria da faixa. Quem lê: o
`useCreatorPresentationState` e o `studioPresentationForTier` do member-shell. Teste: casos em
`creator-tools/pedagogical-presentation.test.ts`.

## Os jogos do Estúdio na área do responsável (18/12/2026)

Subpath `@sistemazero/core/parent-controls/guardian-studio-games` (com zod, fora do índice do
`parent-controls`): `GUARDIAN_STUDIO_REMOVED_DAYS` (30) e `studioGameRemovedExpiresAt`, os tetos
(`GUARDIAN_STUDIO_GAMES_LIMIT` 60, `GUARDIAN_STUDIO_REMOVED_MAX` 200, nome até 60),
`studioGameName` (sem controle, espaços juntados; vazio = `null`), os vocabulários que viram CHECK
no members (`STUDIO_GAME_MARK_KINDS`, `STUDIO_GAME_MARK_RESOLUTIONS`), a lista do responsável
(`GuardianStudioGamesSchema`: os vivos com `pendingName` e os tirados com `expiresAt`), o nome novo,
as marcas para o aparelho da criança (`StudioGameMarksSchema`) e o tirar e o confirmar. As
ferramentas da aba Criações (`GUARDIAN_CREATION_TOOLS`) NÃO mudaram: baixar e trazer um jogo do
Estúdio ficam para depois. Teste: `tests/guardian-studio-games.test.ts`.

## O Simulado do Realizador (19/12/2026)

- Faixa `simulado-realizador:` (`REALIZADOR_SIMULADO_FAMILY_PREFIX`; a olímpica usa
  `simulado-realizador:olimpica:<prova>` para a régua do Canguru e da 2ª fase reconhecer a prova),
  `skillKey` `realizador-aula-NN` (68 aulas). `activity-games/realizador-basico.ts`: os 25 jogos do
  Básico, `JOGO_DA_AULA_DO_REALIZADOR` (pelas chaves das rodadas), `realizadorLessonOf`, a ideia de
  usar no dia a dia por jogo (`CASA_DO_JOGO_DO_REALIZADOR`); `lessonOfSkill` e o `practice` leem.
- Questão: `config.readingParts?` (`{know: 1..5, asks}`, "Ler em partes", pública) na escolha e
  no número; `solution.whereItAppears?` ("Onde isso aparece", só na correção, pelo
  `toActivityAssessmentReview`). Apoio: `calculator?` (uma vez `true`, fica).
- Investigue: `linear-vs-linear` (dois planos fixo + por unidade, `money`), `thousands: 'dot'`
  (milhar com ponto) e `compound-doubling` com `params.ruleOf` 70 (padrão, o Visionário) ou 72.
- Plano: `ASSESSMENT_PLAN_GOALS` ganhou `0` (sem meta; o members só aceita no Realizador) e
  `calculator` (`on|off|null`, a olímpica). `20` e `25` (0351) são da prova de Educação financeira,
  de 100 minutos em quatro trechos; as metas de cada prova saem de `metasDaProva` (member-shell).
- Relatório: `activityAssessmentReport({ audience })` só muda o Realizador: `owner` (tudo),
  `link-scores`/`link-process` (o recorte do link, `shareLevel` scores/process) e `guardian` ou
  ausente (só a entrega, `done`). Sem tempo por questão nem Ouvir em nenhum.
- O link do resumo: `ASSESSMENT_SHARE_LINK_DAYS` (30), `ASSESSMENT_SHARE_LINKS_MAX` (5), o token
  (`ASSESSMENT_SHARE_TOKEN_PATTERN`, 32 bytes base64url), `AssessmentShareLink*Schema`,
  `assessmentShareLinkExpiresAt`/`Live`, `RealizadorOwnSummarySchema` e `AssessmentSharedSummarySchema`.
- A sondagem: subpath `@sistemazero/core/activity-learning/realizador-placement` (SEM zod: a tela
  roda no navegador) com os itens, os objetivos, os percursos e `realizadorPlacementSuggestion`
  (até 3 certas → base; objetivo base até 4 → base; ir longe com 6 → olímpica; senão a
  intermediária); `RealizadorPlacementInputSchema` no índice (só objetivo, sugestão e escolha).
- Desenhos: `explorador-desenhos-realizador-{base,intermediaria}.ts` (`rb-`, `ri-`, `ra-`).
- Teste: `tests/activity-assessment-realizador.test.ts` e `tests/realizador-basico.test.ts`.

## O Simulado do Visionário (18/12/2026)

- Apoio da resposta (`ActivityInteractionSupportSchema`): `estimate` (0|1|2, vale a mais nova),
  `consulted` (abriu a folha de consulta com a questão na tela; uma vez `true`, fica, como o
  `clockShown`) e `skipReason` (`ACTIVITY_SKIP_REASONS`: start|long|think|none, vale o mais novo).
- Questão de escolha: `config.estimate?: {bands: [3]}` (pública) com `solution.estimateBand` (só
  na correção); a definição recusa um sem o outro. Item c: `config.partPrompts?` (três
  `{label, placeholder}`); `justificationPartsAnswer(parts, prompts?)` junta com os rótulos da
  questão, e o `parseActivityInteractionState` confere a junção com eles.
- `activity-interactions/investigate.ts` (no barril): o Investigue da correção, um registro FECHADO
  de tipos (`linear-vs-factor`, `fence-area`, `compound-doubling`, `sine-period`, `model-vs-data`),
  `ActivityInvestigateSchema` (params por tipo, até 200 passos) e `investigateActivity(spec, valor)`
  → linhas e barras (`share` 0..1, `beyond`, `series`). O conteúdo nunca traz fórmula.
  `toActivityAssessmentReview` leva `estimateBand` e `investigate`.
- Plano (`activity-learning`): `shareLevel` (`ASSESSMENT_SHARE_LEVELS`: done|scores|process; nulo =
  não escolheu) e `todaySections` (1|2|null) no input e no plano; não se manda `shareProcess` junto
  com `shareLevel`. `assessmentShareLevel(plan)`: o escolhido, senão `process` se o processo foi
  mostrado, senão `scores`.
- Relatório nas famílias `simulado-visionario:` (`VISIONARIO_SIMULADO_FAMILY_PREFIX`):
  `done` = só a entrega (total 0, sem questões, sem tempo); `scores` esconde o processo (método,
  riscadas, verificar, `estimateInBand`, `consulted`, `skipReason`); `process` mostra tudo, com
  `estimates`, `consultedQuestions` e `skipReasons`. Em qualquer nível, `activeSeconds` e `readAloud`
  por questão saem `null` (o tempo do trecho é somado antes). `plan.todaySections` só no Visionário.
- `activity-games/visionario-basico.ts`: os 25 jogos, `JOGO_DA_AULA_DO_VISIONARIO` (42 aulas, pelas
  chaves das rodadas de cada jogo), `visionarioLessonOf` e a ideia para casa;
  `lessonOfSkill` lê `visionario-aula-NN` e o `practice` usa o Básico do Visionário.
- Desenhos da 1ª fase: `explorador-desenhos-visionario-fase1.ts` (`vf1-`).
- Teste: `tests/activity-assessment-visionario.test.ts`.

## O trabalho do Visionário, a Proposta da parte e o interruptor (18/12/2026)

- `creations/visionario-work.ts` (só pelo subpath `@sistemazero/core/creations/visionario-work`,
  fora do barril `creations`): o campo único `visionario` (`VISIONARIO_WORK_KEY`) no topo do asset
  do Pinta (vetor e pixel) e do documento do Molda, AO LADO do `arquiteto` (que o Visionário segue
  usando): Proposta (objetivo, público, critérios `parte|meu`, primeira versão e "fora desta
  versão"), marcos (estimativa e real em encontros, 1 a 20), testes com pessoas (só um RÓTULO de
  quem testou, pergunta `aberta|tarefa|induz`, `bate` `sim|parcial|nao`; nunca nome, foto ou voz),
  licenças (`minha|livre|referencia|naosei`) e "o que mudei" por id de referência do Arquiteto,
  limites, próximo passo, fase (`prototipo|arte`), versão do protótipo, intenções por animação, o
  que quer aprender e, no Molda, a escala (só 0,5, 0,8 ou 1 metro por bloco) e as cotas. Tetos em
  `VISIONARIO_WORK_LIMITS`. Nenhum tipo novo de referência: um cliente do Arquiteto apagaria.
- `sanitizeVisionarioWork(raw)` nunca lança (getter que lança, Proxy) e devolve `undefined` quando
  nada sobra. Regras do Arquiteto: itens a mais saem, id inválido ou repetido derruba o item (fica
  o primeiro), textos aparados e cortados, enum que DEFINE o item fora do vocabulário derruba o
  item. Primeira versão e "fora" dividem o teto E os ids (o mesmo id nunca está nas duas). Teste
  que cita critério inexistente fica com o critério vazio. Mapas por id de fora (licenças, "o que
  mudei", intenções) só com chaves no padrão (1 a 64) e ⚠️ nunca `__proto__`.
  `withoutVisionarioWork(doc)` tira a chave (mesma referência quando não há).
- Contas puras (Pinta e Molda não se importam): `perguntaInduz` (palavras da intenção que a
  pergunta repete, sem acento; curtas e comuns não contam), `resumoDosTestes` (a pergunta que
  induz fica fora da conta), `folgaDasEstimativas` (média de real menos estimado nos marcos
  feitos), `metrosDe` e `crescerPor` (comprimento ×k, área ×k², volume ×k³).
- Marcos e "O que eu quero aprender" (comuns ao Pinta e ao Molda): `visionarioNovoMarco(work, nome,
  estimativa, id)`, `visionarioAvancarMarco(work, id)` (a fazer → fazendo → feito com o real = a
  estimativa → a fazer sem real), `visionarioAjustarReal(work, id, ±1)` (só no feito),
  `visionarioRenegociarMarco(work, id, estimativa, recado)` (recado obrigatório),
  `visionarioNovoAprender(work, texto, id)` (sem repetir, sem diferença de maiúsculas) e
  `visionarioSemAprender(work, id)`. Devolvem o PEDAÇO novo (`{marcos}`/`{aprender}`) ou `null` ao
  recusar (vazio, teto, id inválido ou usado, item que não existe); encontros por
  `visionarioEncontros` (1 a 20). O id vem de quem chama (o Pinta sorteia, o Molda numera).
- `learning/lesson-brief.ts` (subpath `@sistemazero/core/learning/lesson-brief`, também no barril
  `learning`): a Proposta da parte, `brief?` nos blocos do Pinta e do Molda (`publico` até 120,
  `criterios` até 6 sem repetir, `pedirTeste: true`); o objetivo é o título da parte.
  `lessonBriefIssue` (forma inteira, chaves desconhecidas recusadas), `lessonBriefView`,
  `lessonBriefFromForm`. ⚠️ O members é estrito: sobe com o leitor antes de o Admin gravar.
- **Interruptor** `VISIONARIO_FORMATO` (`named-versions.ts`): `{ grava: false }` no passo A (commit
  9deca8da80) e `{ grava: true }` no passo B (o commit seguinte, só o interruptor e os testes; na
  produção, primeiro o deploy do passo A). Com ele:
  personagem e cenário vetoriais declaram `PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION` (5) à
  nuvem, o Pinta grava o carimbo 4 e o envelope 13, o Molda o `formatVersion` 6
  (`moldaWriteFormatFloor` = 6) e `creationEditorBand('visionario')` liga (pede também o Arquiteto
  e o Inventor gravando). ⚠️ O 5 é a ÚLTIMA vaga do vetor abaixo do teto de nuvem 6: o Realizador
  decide antes se sobe o teto (com o rollout de leitor) ou grava como o Visionário.
  `moldaContentFingerprint` aceita o 6 e ignora o campo. No Pinta o mesmo interruptor (com o
  `FAIXA_NO_PIXEL.liga`) também grava as VERSÕES do pixel (`versions` no `pixel-sprite`/
  `pixel-background`, 18/12/2026, `pinta/src/core/pixelVersions.ts`, envelope 13). ⚠️ O pixel não
  tem carimbo: um leitor anterior apaga `versions` calado ao regravar, então a produção recebe o
  leitor delas no MESMO passo A, antes do `grava` ligado.
- Testes: `visionario-work.test.ts`, `lesson-brief.test.ts`, o `brief` em `molda-block.test.ts` e
  em `pinta-lesson-model-change.test.ts`, e o caso do Visionário em `pinta-format.test.ts`,
  `molda-format.test.ts` e `named-versions.test.ts` (os testes ligam o objeto e restauram).

## O trabalho da faixa para a equipe ler (18/12/2026, Visionário)

`creations/faixa-work-summary.ts` (subpath `@sistemazero/core/creations/faixa-work-summary`, fora do
barril, puro e sem zod): `faixaWorkSummary(doc)` lê `arquiteto` e `visionario` do topo do asset do
Pinta ou do documento do Molda pelos saneadores (`sanitizeArquitetoWork`, `sanitizeVisionarioWork`)
e devolve `{faixa, secoes: [{titulo, linhas}]}`: Proposta (objetivo, público, critérios com a
origem), critérios do Arquiteto com estado e evidência, testes com pessoas (`resumoDosTestes`,
barreiras e cada registro), decisões, créditos (`FAIXA_CREDITO_ROTULOS`: Feito por mim, Referência,
Contribuição, Sugestão de IA) com a licença (`VISIONARIO_LICENCA_ROTULOS`) e "o que mudei", limites
e marcos (estimativa, real e a folga). Nunca lança; sem trabalho, `null`. Quem lê é o Admin
(`faixa-work-panel.tsx`). Teste: `src/creations/faixa-work-summary.test.ts`.

## A versão que o Molda declara à conta (18/12/2026)

`creations/molda-format.ts` (subpath `@sistemazero/core/creations/molda-format`, fora do barril):
`MOLDA_SCENE_FORMAT_VERSION` (2), `moldaWriteFormatFloor()` (5/4/3/2 pelos interruptores
`ARQUITETO_FORMATO`, `INVENTOR_FORMATO`, `CONSTRUTOR_FORMATO`: o passo publicado, nunca o conteúdo)
e `moldaDeclaredFormatVersion(versaoDoJson, tetoDeLeitura)` (a do JSON, nunca abaixo do piso; torto
ou acima do teto = o piso). A régua única do rascunho da aula e da criação livre do member-shell:
a conta nunca rebaixa um item e o `sceneToJson` escreve pelo conteúdo, então declarar só a do JSON
prendia quem apagou a última versão. Teste: `src/creations/molda-format.test.ts`.

## O trabalho do Arquiteto e os interruptores da faixa na aula e no pixel (17/12/2026)

- `creations/arquiteto-work.ts` (só pelo subpath `@sistemazero/core/creations/arquiteto-work`, fora
  do barril `creations`): o campo único `arquiteto` (`ARQUITETO_WORK_KEY`) no topo do asset do Pinta
  e do documento do Molda, com critérios (estado, contexto do "Conferir", evidência e a impressão de
  quando foram marcados), a comparação A|B (votos `A|B|E` por critério, `escolhida`), decisões,
  pendências (mínima/depois), referências (`mim|reuso|ajuda|zappy`, "como informou"), cores com nome
  (`#rrggbb`) e variações, e no Molda relações entre peças e previsões. Tetos em
  `ARQUITETO_WORK_LIMITS`.
- `sanitizeArquitetoWork(raw)` nunca lança (também com getter que lança) e devolve `undefined`
  quando nada sobra. Regras: itens a mais saem, id inválido ou repetido derruba o item (fica o
  primeiro), textos aparados e cortados; o enum que DEFINE o item (lado, tipo da referência, tipo da
  relação) fora do vocabulário derruba o item, o estado do critério volta a `hipotese` (que nunca
  guarda impressão) e o contexto vira `null`; decisão que cita critério inexistente fica com o
  critério vazio, voto de critério inexistente sai; cor só `#rrggbb` (gravada em minúsculas);
  variação só com cores que existem (sem nenhuma, sai) e `variacao` só com uma variação que existe;
  relação só com duas peças distintas. Ids próprios no padrão do Inventor (1 a 40); versões e nós do
  Molda até 64. ⚠️ `__proto__` nunca é id (viraria chave de `notas`/`cores`).
  `withoutArquitetoWork(doc)` tira a chave (mesma referência quando não há).
- `creator-tools/tool-names.ts` (subpath `@sistemazero/core/creator-tools/tool-names`): o nome e a
  letra comuns de cada ferramenta (`{ nome, tecla }`) do Pinta vetor, do Pinta pixel e do Molda. A
  faixa escolhe quais mostra; nunca renomeia nem troca a letra. No Molda, as do Visionário: Cotas
  (K, `dimensions`) e Corte (C, `section`, 18/12/2026; Ctrl/Cmd+C segue copiar).
- **Três interruptores** em `creations/named-versions.ts`, todos no passo A (`false`):
  `ARQUITETO_FORMATO.grava` (com ele, o personagem e o cenário vetoriais declaram
  `PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION` = 4 à nuvem em `pintaWriteFormatVersion`, o Pinta
  grava o envelope 12 e o Molda o `formatVersion` 5, e as telas do Arquiteto ligam),
  `FAIXA_NA_AULA.liga` (os blocos de aula abrem a tela da faixa de quem estuda) e
  `FAIXA_NO_PIXEL.liga` (as telas de faixa do Pinta em pixel e os campos de trabalho no pixel).
  Passo A: só os leitores sobem (o teto de nuvem 6 já cobre o 4). Passo B: um commit que só troca
  o interruptor, depois de A verificado na staging; na produção, primeiro o deploy com `false`. Os
  testes ligam o objeto e restauram no `afterEach`.
- Testes: `src/creations/arquiteto-work.test.ts`, o caso do Arquiteto em `pinta-format.test.ts`
  (com os três interruptores do formato restaurados) e `src/creator-tools/tool-names.test.ts`.

## O trabalho do Inventor e o formato dele (17/12/2026, Pinta e Molda do Inventor)

- `creations/inventor-work.ts` (só pelo subpath `@sistemazero/core/creations/inventor-work`, fora
  do barril `creations`, que os pacotes do studio-runtime importam): o plano por partes
  (`InventorPlanPart`: estado, `dependsOn`, como conferir, estimativa e quanto levou), o registro de
  hipóteses (`InventorTest`, com a conferência ligada), os créditos (`mim | reuso | ajuda`) e as
  conferências do "Conferir no jogo" (`InventorChecks`: tamanho, visivel, contato → a impressão do
  conteúdo de quando foi marcada). Saneadores que nunca lançam (`sanitizeInventorWork`; dependência
  que fecharia ciclo cai), `inventorPartWaitsFor`, `inventorCheckState` (hipótese, conferido ou
  mudou; sem a impressão de agora, a marcada conta como mudou), `withoutInventorWork`. Os mesmos
  campos no Pinta (vetor) e no Molda (cena). Os textos são da criança: nunca vão à voz da plataforma.
- ⚠️ A impressão das conferências é a do conteúdo SEM estes campos (e sem as versões): marcar uma
  conferência não pode mudar o desenho. O Pinta tira os campos antes de chamar
  `pintaContentFingerprint` (`content-fingerprint.ts` NÃO mudou: ele entra nos pacotes do
  studio-runtime); `moldaContentFingerprint` aceita o formato 4 e já ignora os quatro campos (mas
  conta a marca `noContact` das peças, que muda o jogo).
- `INVENTOR_FORMATO = { grava: false }` (`named-versions.ts`): o passo A. Com `grava`, o personagem e
  o cenário vetoriais declaram `PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION` (3) à nuvem
  (`pintaWriteFormatVersion`), o Molda grava o `formatVersion` 4 e as telas do Inventor ligam. O
  passo B é um commit que só troca para `true`, depois de A verificado. Na staging os dois passos
  subiram juntos em 17/12/2026 (como o Construtor); na produção, primeiro o deploy com `false`,
  depois o commit que só troca para `true`. Os testes que medem o Construtor sozinho desligam o
  `grava` do Inventor e restauram depois.
- Testes: `src/creations/inventor-work.test.ts` e o caso do Inventor em `pinta-format.test.ts`.

## Versões nomeadas e o formato do Construtor (17/12/2026, Pinta e Molda do Construtor)

- `creations/named-versions.ts` (só pelo subpath `@sistemazero/core/creations/named-versions`, fora do barrel de `creations`):
  `NamedVersion<T>`, `appendNamedVersion(versions, version, limits, measure?)` (no fim; passou dos
  tetos saem as mais antigas; uma sozinha grande demais = `null`), `restoreNamedVersion` (guarda o
  agora como "Antes de voltar a …"; `options.measure` opcional), `CREATION_VERSION_LIMITS` (12, 60,
  4 M chars) e o interruptor `CONSTRUTOR_FORMATO.grava` (objeto, para os testes ligarem os passos). Na staging os
  dois passos subiram juntos (`true`) em 17/12/2026, por decisão dela; na produção, a ordem vale:
  primeiro um deploy com `false` (passo A), depois o commit que só troca para `true` (passo B).
  `measure` existe porque o Molda guarda pixels em `Uint8Array` (no arquivo, base64).
- `creations/pinta-format.ts`: `PINTA_VECTOR_WRITE_FORMAT_VERSION = 2` e
  `isPintaConstrutorVectorKind`. Personagem e cenário vetoriais declaram 2 só com `grava`
  (passo B); no passo A, 1. O leitor (teto 6) já aceita 2. Detalhes no comentário da constante.
- `creations/molda-content-fingerprint.ts`: aceita os formatos 2 e 3 e IGNORA `versions` (o 3 tem a
  impressão do mesmo modelo em 2).
- Testes: `src/creations/named-versions.test.ts` e `src/creations/pinta-format.test.ts`.

## O plano de jogo no quadro do Pensa (17/12/2026, Pensa do Família, lote A)

`pensa/board-plan.ts` (exportado em `@sistemazero/core/pensa`):
- `PENSA_BOARD_SLOTS` (`ideia`, `personagem`, `desafio`, `vencer`, `cenario`, `movimento`, `erro`,
  `anotacao`): a pergunta que um cartão responde. O nó ganhou `slot?` (só `text` e `image`); cada
  lugar aparece uma vez por quadro, menos `anotacao` (`PENSA_BOARD_UNIQUE_SLOTS`). Decisão e Dúvida
  seguem no `role` de sempre. Ids de lugar nunca mudam (os quadros guardam).
- `PensaBoardPlanSchema` (`plan?` no documento): o plano mora DENTRO do quadro (CAS e versões de
  sempre). Missões `{id, text, from, later, doneAt}`; `later` = "Fica para depois" e não conta.
- `pensaBoardPlanSummary(plano)` (`{done, total, next}` ou `null` com o plano torto): o resumo que
  o Members põe na lista (`plan`, junto de `cards`, a contagem de cartões; os dois opcionais).
- `PensaBoardMissionsRequestSchema` / `PensaBoardMissionsSuggestionSchema`: o pedido e a resposta
  da sugestão automática (BFF `POST /api/pensa/boards/:id/missions`).
- ⚠️ O nó e o documento são estritos: o Members precisa do core novo antes do Família gravar
  `slot` ou `plan` (a staging sobe tudo junto). Quadro de antes, sem os campos, continua valendo.
- Teste: `src/pensa/board-plan.test.ts`.

## `billing_view_scope` na autoridade da família (16/12/2026, Mesa da família, lote 6)

`FamilyCommerceAuthorityRequestSchema` aceita `{op: 'billing_view_scope', accountId, familyId?}` e
o `ResultSchema` devolve `family: {familyId, familyVersion, principalAccountId, adultAccountIds (1
até a capacidade, sem repetir), adultFirstNames, callerCanManageBilling} | null` com a janela de
sempre (`isCurrentFamilyCommerceProof`). Quem lê é o Payments (cobrança da família); o Auth
responde. Teste: `tests/family-commerce-authority.test.ts`.
Revisão de segurança: o pedido aceita `regularSessionId?` (uuid) e o resultado `session?:
{authenticatedAt: inteiro >= 0} | null` (estrito; só vem quando a sessão foi pedida).

## Criações na área do responsável e a folha do Pinta (16/12/2026)

- `parent-controls`: `pintaPaperSize?` em `ParentControls` (opcional: Members antigo não manda),
  `PINTA_PAPER_SIZES` (`pequena|media|grande`), `DEFAULT_PINTA_PAPER_SIZE` (`media`, no
  `DEFAULT_PARENT_CONTROLS`), `PINTA_PAPER_SIZE_PIXELS` (320 × 240, 480 × 360, 960 × 540),
  `PINTA_PAPER_SIZE_LABELS`, `isPintaPaperSize`, `pintaPaperSizePixels(size)` e
  `parentPintaPaperSize(controls)` (ausente ou fora da régua = média). O patch aceita o campo.
- Subpath novo `@sistemazero/core/parent-controls/guardian-creations` (com zod, fora do índice do
  `parent-controls`, que o navegador importa sem zod): ferramentas (`pinta|molda`), a lista e a
  baixa (`GuardianCreationsSchema`, `GuardianCreationDownloadStoredSchema` com a chave só até o BFF,
  `GuardianCreationDownloadSchema` com o link), os envios (`GuardianCreationDrop*Schema`,
  `CreationDrops*Schema`, `CreationDropAckSchema`), os tetos (`GUARDIAN_CREATION_DROP_MAX_BYTES`,
  `GUARDIAN_CREATION_DROPS_PENDING_MAX` = 10), as extensões, `guardianCreationDropKey`,
  `isGuardianCreationDropKey` e `guardianCreationDropFileName`.
- Testes: `tests/parent-controls.test.ts` e `tests/guardian-creations.test.ts`.

## Criança extra depois de assinar (16/12/2026, Mesa da família, lote 6)

`commerce/family-order.ts`: `FamilyAccountExtraQuoteRequestSchema` (`{extras: 1..3}`),
`FAMILY_EXTRA_REFUSAL_CODES`/`FamilyExtraRefusalCode` (os códigos 409 da recusa),
`FamilyAccountExtraQuoteViewSchema` (`plano`, base com o fim e as extras, componentes com
`remainingDays`/`referenceDays`, total, meios, `monthlyCents` e `joinsMonthly`) e
`FamilyAccountExtraOrderRequestSchema` (chave, cotação, aceites 1..3, pagador sem e-mail, Pix ou
cartão; sem família, licença nem crédito). A resposta do pedido é a
`FamilyAccountSubscribeOrderViewSchema`. Todos estritos e novos: nada muda para os leitores antigos.
Teste: `tests/family-extra-contracts.test.ts`.

## Recados do responsável, aula da conversa e vagas (16/12/2026, Mesa da família, lote 6)

- `support-routing`: `GuardianConversationSummarySchema` ganhou, OPCIONAIS, `lastMessagePreview`,
  `lastMessageRole` (`student|teacher`), `courseTitle`, `lessonId`, `lessonLabel` (até 40, "aula
  3"), `lastMessageSequence` e `withdrawable`. `GuardianConversationWithdrawCommandSchema`
  (`{expected: {lastMessageSequence, workflowStatus}}`, estrito): o corpo do cancelamento do
  pedido já entregue.
- `conversations`: `lessonLabel` (até 40) e `lessonTitle`, opcionais e anuláveis, no resumo e na
  vista da conversa do adulto.
- `profile-admission/allocations`: cada vaga da página traz `startsAt?` (instante).
- Teste: `tests/familia-mesa-lote6-recados.test.ts`.

## Visitas da equipe, marcações das boas-vindas e números da anual (16/12/2026, Mesa da família, lote 6)

- `consents`: `ParentSupportViewsSchema` (`{profileId, views: [{at, until, staffName}]}`, até
  `PARENT_SUPPORT_VIEWS_MAX` = 5, estrito, `until >= at`, `staffName` anulável): a resposta de
  `GET /auth/parents/profiles/:id/support-views`.
- `family-membership`: `FamilyWelcomePurposesSchema` (1 a 3 de `FAMILY_WELCOME_PURPOSES`, na ordem,
  sem repetir). `UpdateAdultPublicIdentitySchema.welcomePurposes?` (com `welcomeAudience` junto, os
  dois têm de combinar por `welcomeAudienceForPurposes`) e `AdultPublicIdentityViewSchema
  .welcomePurposes?` (opcional: o Auth só manda quando há marcações gravadas).
- `family-commerce/package-board.ts`: `FAMILY_PACKAGE_ANNUAL_MONTHLY_CENTS` (anual / 12, para
  baixo no centavo) e `FAMILY_PACKAGE_ANNUAL_SAVINGS_CENTS` (12 mensais menos a anual), calculados
  de `FAMILY_PACKAGE_BOARD`; `FAMILY_PACKAGE_BOARD_TEXT` ganhou `capacidade` ("2 adultos e 2
  crianças"), `anualPorMes` ("R$ 265,83 por mês") e `economiaNoAno` ("R$ 374 a menos no ano"). O
  `inclui` não mudou (o funil lê). Para as telas do Família, `itensDoPacote` (`{titulo, detalhe}[]`,
  os cinco itens da prancha `Pacote`, sem "pais", o último é a capacidade); o
  `sem-pais-na-tela` e o `copy-sem-ia` do Família também leem esse quadro. Testes:
  `tests/family-package-board.test.ts`, o bloco "lote 6"
  de `tests/consents.test.ts` e o caso "lote 6" de `tests/family-membership.test.ts`.

## `creatorBandArquitetoMais` (16/12/2026)

`creator-tools/pedagogical-presentation.ts`: verdadeiro para arquiteto, visionario e realizador. O
member-shell liga com ele o `features.arquiteto` do Estúdio (a janela "Trazer materiais"). Teste no
`pedagogical-presentation.test.ts`.

## Jogadas no Mural da família (16/12/2026, Mesa da família, lote 5)

`FamilyShowcaseItemSchema.playsCount` (inteiro ≥ 0, opcional): o Hub preenche em
`GET /hub/showcase/family`. Opcional para o member-shell, que confere a resposta estrita, aceitar
o Hub de antes; por isso o Família (com o core novo) sobe antes do Hub. Teste:
`tests/family-showcase-page.test.ts`.

## Reações curadas do fórum adulto (16/12/2026, Mesa da família, lote 5)

`creations/community-access.ts` (`@sistemazero/core/creations`): `ADULT_FORUM_REACTIONS`
(`ajudou`, `obrigado`, `tambem-passo`; até 16 caracteres, o teto do Hub), `ADULT_FORUM_REACTION_LABELS`
("Ajudou", "Obrigado", "Também passo por isso") e `isAdultForumReaction`. O Hub só aceita essas
chaves no `clube-dos-criadores-adulto`. Chave nova entra no fim; nunca renomear (as reações
guardadas usam a chave). Teste: `tests/adult-forum-reactions.test.ts`.

## Quem apresenta o curso (16/12/2026, Mesa da família, lote 4)

- Subpath `@sistemazero/core/course/presenter` (sem zod no caminho das funções; os schemas usam
  zod): `MAX_COURSE_PRESENTER_NAME_LENGTH` (80), `MAX_COURSE_PRESENTER_PHOTO_URL_LENGTH` (2000),
  `normalizeCoursePresenterName` (junta espaços e apara; vazio = `null`),
  `coursePresenterNameIssue`, `normalizeCoursePresenterPhotoUrl`/`isCoursePresenterPhotoUrl` (só
  `http(s)://`, como a capa), `CoursePresenterNameSchema`, `CoursePresenterPhotoUrlSchema` e
  `CoursePresenterViewFieldsSchema`. Não confundir com as assinaturas do certificado
  (`course/certificate.ts`).
- `band-tracks`: `LearnerTrackItemView.presenterName?` (opcional e anulável; o Members só manda
  para o adulto). Teste: `src/course/presenter.test.ts`.

## Oficinas e bibliotecas na Mesa da família (16/12/2026, Mesa da família, lote 4)

- `live/contracts.ts`: `LiveSessionSummary` ganhou, OPCIONAIS, `encounterNumber`/`encounterCount`
  ("encontro N de M", pela ordem das sessões) e `attended: boolean | null` ("Você esteve": só no
  catálogo da própria pessoa adulta com vaga ativa; `null` = ainda não se sabe).
  `live/evidence.ts` `liveSessionAttendance(learnerId, sessionId, occurrences)`: a mesma régua do
  `liveEnrollmentEvidence` (admitida num encontro `live` ou `ended`); `false` só com encontro
  encerrado. Teste: `tests/live-evidence.test.ts`.
- `activity-attempts/catalogue-page.ts`: as páginas do RESPONSÁVEL (`GuardianCataloguePageSchema`)
  usam esquemas próprios (`GuardianCatalogueLibraryPageSchema`, `GuardianActivityCataloguePageSchema`)
  com, opcionais, `access` (`'included' | 'standalone'`, `GUARDIAN_LIBRARY_ACCESS`) por biblioteca e
  na página de atividades, e, por atividade, `suggestedAges` (`{from,to}` da ficha ou `null`) e
  `learnerProgress` (`GUARDIAN_LEARNER_ACTIVITY_PROGRESS`). ⚠️ O `ActivityCataloguePageSchema` da
  criança continua estrito e recusa esses campos (a criança nunca recebe idade nem andamento).
- `access-rights/index.ts`: o `covered` do `ProfileCoverageSchema` ganhou `viaDigitalCatalog?`, só
  dentro do processo do members (a rota S2S nunca manda: o arquipelago-api lê estrito).
  Teste: `tests/familia-mesa-lote4-bibliotecas.test.ts`.

## Transcrição da aula e dúvida do curso (16/12/2026, Mesa da família, lote 4)

- `learning/lesson-transcripts.ts` (`@sistemazero/core/learning/lesson-transcripts`):
  `LessonTranscriptsSchema` (`{lessonId, transcripts: [{blockId, lang, paragraphs}]}`, estrito, até
  50 vídeos, 1000 parágrafos de até 2000 caracteres, sem `blockId` repetido; lista vazia = a aula
  não tem transcrição) e `vttToTranscriptParagraphs(vtt)`, puro: tira o cabeçalho, os blocos
  NOTE/STYLE/REGION, os ids, os tempos, as marcas e as entidades, junta a fala repetida seguida e
  abre parágrafo na pausa de 2,5 s ou depois de ~450 caracteres no fim de uma frase (corte duro em
  1200).
- `learning/course-help.ts` (`@sistemazero/core/learning/course-help`): `CourseHelpRequestSchema`
  (`{body, requestId?, spoken?}`, texto aparado de 1 a 8000) e `CourseHelpReceiptSchema`
  (`{threadId}`): a dúvida sobre o curso inteiro, sem parte.
- Teste: `tests/familia-mesa-lote4-aula.test.ts`.

## Onde parei e ideia para casa (16/12/2026, Mesa da família, lote 4)

`learning-identity/course-next-step.ts`: `CourseNextStepKindSchema` (`onde_parei | ideia`);
`PutCourseNextStepBodySchema.kind` e, na vista, `kind`/`doneAt` OPCIONAIS (o members só manda
quando o pedido falou de tipo; o members antigo recusa `kind` no corpo estrito: mande só para a
ideia); `MarkCourseIdeaDoneBodySchema` (`{done}`); `CourseNextStepEntrySchema` e
`CourseNextStepsResponseSchema` (`{nextSteps}`, até `COURSE_NEXT_STEPS_LIMIT` = 200 de cada tipo;
`doneAt` só na ideia). Teste: `course-next-step.test.ts`.

## Convite para várias crianças e quem sugeriu (16/12/2026, Mesa da família, lote 3)

`family-identity/guardian-management.ts`: `IssueGuardianInvitationSchema` aceita `profileId` OU
`profileIds` (1 a `GUARDIAN_INVITATION_MAX_PROFILES` = 10, sem repetir; `replaces` só com uma
criança); `guardianInvitationProfileIds(command)` devolve a lista. Opcionais novos:
`GuardianInvitationIssuedSchema.invitations`, `GuardianInvitationPreviewSchema.profiles`,
`GuardianManagementViewSchema.guardians[].acceptedAt` e o schema novo
`GuardianInvitationAcceptedSchema` (`{profileId, authorizationVersion, profiles?}`).
`activity-guidance`: `GuardianActivitySuggestionSchema.suggestedByName` (opcional e anulável, até
64). ⚠️ Os schemas são estritos: o Auth e o Members que mandam os campos novos precisam do BFF que
os conhece. Teste: `tests/familia-mesa-lote3-contratos.test.ts`.

## Autorizações: leitura agregada e "antes e agora" (16/12/2026, Mesa da família, lote 3)

`consents/index.ts`: `CONSENT_PURPOSE_LABELS` (os nomes que a família lê, iguais aos do cartão do
Família), `ParentConsentOverviewSchema`/`ParentConsentOverviewItemSchema` (`{profileId, items}`,
até 1.000 linhas, sem repetir finalidade + aplicação; cada linha com `purposeLabel`, `context`,
`contextName` só na escola, `state` = efetivo com `withdrawn` quando a última decisão é retirada,
`effective`, `policy` publicada com `publishedAt`, `lastDecision` com `decidedBy`
`you|other_guardian|support`, `ownDecision`, `versionChanged`, `blockedByGeneralDecision`). O
`versionChange` da revisão ganhou, OPCIONAIS, `previousTextBody`, `previousPublishedAt` e
`publishedAt`. Teste: bloco "Mesa da família, lote 3" de `tests/consents.test.ts`.

## `ParentDashboard.courses` (Mesa da família, lote 2, 15/12/2026)

`family-identity/parent-dashboard.ts`: `courses` é opcional (o members de antes não manda) e tem até
20 itens estritos (`courseId`, `title`, `currentLesson`, `totalLessons`, `completedLessons`): os
cursos começados e não concluídos da criança, os mais recentes primeiro. O Início do Família mostra
o primeiro na semana da criança ("Cadê Todo Mundo? · Aula 2 de 3"); sem o campo, só não mostra.

## A faixa de cada criança para a moldura do Família (Mesa da família, 15/12/2026)

`family-identity/parent-dashboard.ts`: `ParentChildBandsSchema` (`{bands: [{profileId, band}]}`,
até 100, estrito; `band` nula quando não há faixa conhecida). É a resposta do
`/members/parents/children-bands`, lida pelo member-shell (`getChildBandsReadonly`) para pintar a
bolinha de cada criança no menu do Família.

## `cena-art`: a arte pronta da Cena Viva e do Pensa (15/12/2026)

- `src/cena-art/index.ts` (subpath `@sistemazero/core/cena-art`): `CENA_READY_ART` (personagens e
  cenários em SVG no traço da Cena Viva), `cenaReadyArt`, `cenaReadyArtById`, `cenaReadyArtOfKind` e
  `svgDataUrl`. `src/cena-art/icons.ts` (`/cena-art/icons`): `CENA_ICONS`, os ícones das ações.
- Vieram de `studio/src/official-extensions/cena-viva/` (o studio só reexporta), para o Pensa
  Faísca usar as mesmas figuras sem depender do studio.
- ⚠️ Módulos PUROS, sem nenhum import: entram na janela leve de criação da Cena Viva e no motor
  (o teste `cenaVivaStartSpeech.test.ts` do studio confere). O `id` de cada figura é o `pronta:<id>`
  dos projetos salvos e o `figura:<id>` dos quadros do Pensa: nunca renomear.
- Os personagens olham para a DIREITA (16/12/2026, "olhos para o lado"): o bloco Virar da Cena
  Viva espelha a figura e precisa que ela tenha um lado. Personagem novo segue a regra.

## `pensa/faisca.ts`: as ações e a história da Faísca (15/12/2026)

- `FAISCA_ACTIONS` (ícone de `CENA_ICONS`, verbo, gaveta e o bloco da Cena Viva de cada ação),
  `FAISCA_DRAWERS` e `faiscaAction`, exportados em `@sistemazero/core/pensa`. O quadro do Pensa e a
  ponte com o Estúdio leem o mesmo catálogo.
- `readPensaFaiscaStory(doc)`: a ideia de um quadro de cinco lugares só com ids (`quem`, `onde`, os
  três passos com `acao`/`figura`) e o título. Nunca leva o balão escrito pela criança. Quadro sem
  os cinco lugares = `null`. Teste: `src/pensa/faisca.test.ts`.
- Subpath próprio `@sistemazero/core/pensa/faisca` (sem zod: o host e o Estúdio leem no navegador).
  `faiscaFigureArticle` (o artigo da figura, "o sapo", "a lagoa") e `pensaIdeaProjectId(boardId)`:
  o id do projeto do Estúdio de uma ideia, `ideia-<32 hex>` (o uuid do quadro sem hífens; quadro
  inválido lança). ⚠️ `pensa-<32 hex>` é do jogo das missões do Pensa: os dois nunca se cruzam.
- O nome que nasce da história (19/12/2026, galeria "Minhas ideias" da Faísca):
  `FAISCA_DEFAULT_TITLE` ("Minha ideia"), `faiscaStoryTitle({quem, onde})` ("O gato na praia",
  "O sapo", "Uma ideia na floresta", "O foguete de noite": artigo da figura de `cena-art`, "de"
  só na noite; desenho ou nada = "Minha ideia") e `faiscaTitleIsAuto(title, anterior)` (o título
  ainda é o de fábrica ou o automático da história de antes; só então acompanha a história).

## Classificação completa de dificuldade e BNCC (09/12/2026)

- `src/missao-saber/classification-data/` contém a revisão editorial explícita das 896 atividades
  versionadas, incluindo 28 bancos e suas 336 questões. `pedagogical-review.ts` valida o catálogo;
  consultas exigem namespace + key e devolvem cópias. Não reexportar no barrel público/infantil.
- `pedagogical-review-catalog.ts` compartilha as regras sem importar dados. O Admin usa
  `pilot-pedagogical-review.ts`, recortado da mesma fonte `piloto-pecas.json`, para classificar os
  nove modelos. Nunca puxar o catálogo completo ou os bancos reservados pelo módulo do piloto.
  `missao-saber-pilot-review.test.ts` confere paridade e a separação dos bundles de autoria/aluno.
- Cada vínculo BNCC tem código válido, evidência e chaves de etapas reais. São vínculos parciais;
  `bncc: []` com justificativa expressa ausência de correspondência direta, nunca pendência oculta.
  Não atribuir códigos pelo título, pelo ano, pelo motor ou por uma operação auxiliar isolada.
- `reviewedContentSha256` congela o conteúdo examinado, incluindo variantes, soluções e faixa.
  `scripts/missao-saber/review-content.ts` exclui só os metadados BNCC/classificações acrescentados
  pela própria revisão. Os geradores nunca renovam os hashes: mudança exige nova leitura editorial.
- O inventário e as quatro tabelas em `expansao-missao-saber/` são determinísticos; gerar e conferir
  com `generate-review-queue.ts` e `generate-classification-tables.ts`. O inventário falha diante
  de item sem revisão, revisão órfã, conteúdo alterado ou evidência/código/questão inconsistente.
- `MISSAO_SABER_CLASSIFICATION_REVISION = 2`; acervo usa fonte×100 + adaptação1 + editorial2,
  e piloto/laboratórios/peças usam versão3. Preservar snapshots, identidades, políticas e soluções.
  Atualizar manifestos não importa, não publica e não executa consolidação de banco da plataforma.

## Dificuldade relativa à faixa e ao tema (09/12/2026)

- Subpath `learning-difficulty`: básico/intermediário/avançado, intervalo ordenado e marcação
  `pedagogicalClassifications` por `ageBand + topic`. `rubricVersion: 1`; `proposed` é proposta,
  `reviewed` é revisão editorial, nunca validação com estudantes, domínio ou publicação.
- Campo opcional em `ActivityRecord`/rascunho e `CourseBandMarkings`. Ausente/vazio é pendente;
  não derivar do `record.levels` (referência curricular 0–12), de `courses.level` (legado global),
  da idade, da duração, da interface ou dos apoios. Não materializar defaults em revisões antigas.
- A projeção pública usa `toLearnerPedagogicalClassifications`: apenas `reviewed` da faixa explícita,
  sem a justificativa privada da curadoria. Faixa nula não escolhe outra. Sem marcação aplicável,
  omite o campo novo no DTO. No catálogo/player, a faixa é a referência do conteúdo; nas trilhas,
  é a faixa efetiva da sessão. Exibir a faixa junto à dificuldade evita apresentar nível da pessoa.
- A dificuldade não modifica `challenge` das trilhas (que continua referência à faixa seguinte),
  autorização, repertório, apoios ou conclusão. Testes: `tests/learning-difficulty.test.ts`.

## Catálogo autoral completo em manifestos (08/12/2026, lote 3)

- `src/missao-saber/` é conteúdo editorial privado, sem export no entrypoint público.
  Snapshot de 59 partes com hashes, origem e ledger fixos. O conversor não tem I/O e recebe a captura.
- `scripts/missao-saber/generate.ts` gera 18 manifestos, índice e referências das trilhas em
  `docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/`.
  `--check` confere bytes; `--activity=<id-fonte>` gera uma atividade avulsa.
- 493 atividades (435 unidades do catálogo, 58 investigações), 3.308 itens preservados e
  174 passos abertos; cinco bibliotecas de prática e cinco de avaliação reservada. Partes da mesma
  biblioteca mantêm origem/chave; o importador acrescenta sem apagar o restante. Cada parte respeita
  50 atividades e 2 MiB. Variantes doméstica/profissional conservam todos os dados da fonte.
- `capture.ts --source=<checkout> --check` recaptura somente módulos puros da revisão fixada.
  Conteúdo original alterado, identidade duplicada ou família reservada em treino impedem gerar.
- A classificação inicial por faixa/área é explícita e editável; não inventa BNCC nem aprovação.
  Testes percorrem todos os itens e soluções em `tests/missao-saber-converter.test.ts`.


## Ampliação do acervo Missão Saber (08/12/2026, lotes 1–2)

- Interações também aceitam `choice`, `numeric` e `justification`, com figuras declarativas
  `graph`/`nets`. Soluções, aliases numéricos privados e rubricas não entram na projeção inicial.
  O parser aceita notação brasileira, frações e unidades explícitas, sem executar expressões.
- Justificativa enviada é `recorded`, nunca `passed`. `review` contém rubrica e, quando existe,
  uma resposta de referência. Comprimento do texto é limite de entrada, não nota.
- `variant.interactionPolicy?: {mode: mastery|practice|assessment}` aciona a política v3.
  Ausência conserva as políticas antigas; justificativas também derivam v3. Prática e avaliação
  exigem envio sintaticamente válido (`isActivityInteractionAnswered`), sem exigir acerto.
  `saved` nunca conclui. A política v3 fixa aceitação por etapa; justificativas exigem `recorded`.
- Avaliações têm dicas ocultas por padrão em `toLearnerActivityContent`; o serviço só solicita
  `revealAssessmentHints` após concluir. Ocultar visualmente não substitui a projeção no servidor.
- `learning?` conserva identidade editorial, habilidade, família de problema, propósito,
  referência escolar, etapa e trilhas no conteúdo/manifesto. Não é identidade de família de usuários
  e não vai no DTO infantil. Níveis 10–12 correspondem aos três anos do Ensino Médio; idade segue
  sugestiva. Sem defaults novos nos documentos já publicados.
- Provas: `activity-question-interactions.test.ts`, `activity-response-modes.test.ts` e regressões
  de interações, biblioteca e manifestos. O snapshot editorial fica separado do entrypoint público.


## Manifestos portáteis de bibliotecas e atividades (08/12/2026)

- Subpath `@sistemazero/core/activity-manifests`, sem framework ou I/O. V1 admite biblioteca
  completa e atividade individual. A biblioteca tem `sourceNamespace`, `key`, `contentVersion`,
  metadados em `library` e `activities[]`; cada entrada mantém sua própria origem/chave/versão,
  permitindo exportar acervos de fontes diferentes. Nenhum UUID de destino vai no cabeçalho.
- `PortableActivityContentSchema` mantém conteúdo editorial interativo, solução privada,
  proveniência e guias inline. IDs de objetivos/critérios/variantes/etapas viram `key`; referências
  viram `criterionKeys`. Chave de etapa é local à variante. Projetos, anexos, documentos e
  configuração do Estúdio são recusados explicitamente, nunca descartados para exportar.
- `materializeActivityManifestContent(content, resolveId)` e
  `exportActivityManifestContent(rawDraft, resolveKey)` usam resolvedores estáveis do serviço.
  UUIDs/chaves repetidos no mesmo escopo e referências inexistentes são recusados. Exportação
  não portátil lança `ActivityManifestPortabilityError` com código e problemas por caminho.
- Limites distintos: manifesto de 2 MiB UTF-8 e até 50 atividades; comando de importação aceita
  mais 64 KiB para decisões/metadados. Cada conteúdo materializado reserva 4 KiB no teto de 1 MiB
  do salvamento normal. A medição troca as chaves por UUIDs antes de conferir o tamanho.
- Comandos `PreviewActivityManifestCommandSchema`/`ApplyActivityManifestCommandSchema` e visões
  `ActivityManifestPreviewViewSchema`/`ActivityManifestApplyViewSchema` são estritos. Decisões
  identificam `kind + sourceNamespace + key`; o servidor decide conflitos, autoridade e quais
  ações podem ser tomadas. `canonicalActivityManifestValue` só serializa dados para o hash do
  serviço; a função não cria aprovação, licença, publicação ou identidade de destino.
- `/activity-manifests/pilot` é autoria privada. Os 3 arquivos de biblioteca e 9 individuais em
  `docs/aulas-interativas-tecnico/manifestos-bibliotecas/` são gerados dos modelos curados do Missão Saber.
  `bun run gen:activity-manifests` regenera; `bun run check:activity-manifests` confere os bytes
  formatados pelo Biome. Testes: `activity-manifests{,-generated}.test.ts`.

## Biblioteca: desafios interativos com o mesmo histórico (08/12/2026)

- `activity-library`: `variant.modality?: 'project' | 'interactive'`; ausência mantém projeto.
  Nunca materialize um default em revisões legadas: seus bytes/hash e regras devem continuar iguais.
  Interativa usa `format: 'solve'`, `baseline: null`, `solution: null`, `requiredChanges: []` e
  etapas `interactive` ou `reflection`. O caminho de projeto conserva construção, alteração autoral,
  documentos e experimentação obrigatórios. Não usar projetos fictícios para publicar um puzzle.
- Workspace editorial `{kind:'interactive', interaction: ActivityInteractionDefinition}` contém
  solução privada. `toLearnerActivityContent` projeta por allowlist com `toLearnerActivityInteraction`.
  O schema público também recusa a solução; nunca espalhar o workspace editorial no DTO infantil.
  A etapa interativa tem um critério `interactive_check`, `scope: creator_action`, sem mudança autoral,
  com `ruleRef = INTERACTIVE_CRITERION_RULE_REF` (`interactive-response-v1`). O `native_check` continua
  exclusivo do Estúdio. Guias inline `homeGuidance?`/`professionalGuidance?` substituem arquivos só
  para interativas; `learnerDocument: null` usa as instruções inline da modalidade.
- `/activity-interactions` é framework-free e seguro para o navegador: schemas, estados parciais,
  projeção pública e helpers visuais. `/activity-interactions/evaluate` avalia no servidor a definição
  fixada; `/activity-interactions/pilot` contém conteúdo com soluções e só entra na autoria da equipe.
  Motores iniciais: `ordering`, `grid_path`, `pattern`. Não executar código editorial arbitrário.
- `activity-attempts`: `RecordActivityInteractionCommandSchema` recebe `save|submit`, estado,
  `operationId`, `expectedVersion`, etapa e apoio. Não aceita resultado declarado. O serviço confere
  o estado contra a configuração da revisão. `view.interactions?` traz a última resposta própria de
  cada etapa; `facts.interactions?` alimenta o requisito `interactive_response`. Salvar ou responder
  errado depois de um acerto invalida aquele acerto para conclusão; apoio não reduz mérito.
- A prova é entregue num pedido só (25/12/2026): `SubmitActivityInteractionsCommandSchema`, pela mesma rota, com até 60
  respostas em `items`, uma operação e uma versão. O servidor grava todas ou nenhuma, e repetir a entrega não grava de
  novo. Só vale no modo `assessment`; nos jogos, cada etapa vai quando a criança a termina.
- A lista de atividades de UMA biblioteca vem de 100 em 100 (`ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT`), porque o mapa só abre
  com o acervo inteiro; as outras listas seguem com 20.
- Política v1 continua lendo/concluindo projetos antigos. V2 aceita uma etapa e exige resposta
  conferida de cada desafio; reflexão continua declaração separada. Telemetria agregada não é usada
  como evidência de conclusão. Testes: `tests/activity-interactive-contracts.test.ts` e os testes
  anteriores de biblioteca, autoria, Estúdio, reflexão e tentativas.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026)

Subpath novo `@sistemazero/core/profile-merge` (não reexportado no barrel). Os pares
(`members`, `hub`, `institutions`), os passos na ordem (`auth_fence`, `members`, `hub`,
`auth_link`, `institutions`; a volta na ordem inversa), as origens das três coortes, a máquina de
estados, a prévia por serviço (`moves`, `kept`, os itens que colidem e o `inventoryHash`) e o hash
da prévia, as escolhas item por item (`profileMergeChoicesCover`, `profileMergeChoicesOf`), o
registro e o hash do consentimento, o pedido aos pares, o propósito relido no Auth (janela de 2 s,
com os fatos de F: a conta criadora, a família e o nascimento em UTC6) e o recibo com hash. ⚠️ O
módulo usa o `sha256Hex` do Node: a tela do Família só importa tipos dele (`import type`). Prova:
`tests/profile-merge.test.ts`. Desenho: `docs/implantacao/escola/README.md`, "Lote M".

## A Cena Viva saiu das extensões em construção (C7b-a, 07/12/2026)

- `studio/unreleased-extensions.ts`: só o Multiplayer na lista. Com a trava da voz gravada
  (`studio/recorded-voice.ts`) no lugar, o projeto da Cena Viva vai ao Mural e ao mural da escola,
  é remixado e vira modelo de aula. A paridade com o `catalogVisibility: 'unlisted'` do Estúdio
  (`unreleasedParity.test.ts`) tirou o `unlisted` dela junto.
- `studio/creation-refusal.ts`: `StudioCreationRefusedError` (código `STUDIO_CREATION_REFUSED`) e
  `isStudioCreationRefusal` (pela classe ou pelo código, porque host e Estúdio podem ter cópias do
  módulo): a recusa de criar um projeto, separada da falha de rede. O member-shell lança ao
  autorizar a criação JavaScript; a escolha do palco da Cena Viva diz a frase certa.
- Mexer em `studio/` muda o `validation-profile.json` do studio-runtime (regenerado com o Bun 1.3.11).


## A voz gravada da criança nunca fica pública (proteção do menor, 07/12/2026)

- `studio/recorded-voice.ts` (função pura, molde de `unreleased-extensions`):
  `studioProjectHasRecordedVoice(project)` é verdadeiro quando algum som (`kind: 'audio'`) tem a
  marca do gravador do Estúdio (`capture: 'microphone'`). **Só a marca conta** (revisão de 07/12):
  o nome `fala-<n>` dava falso positivo num som enviado do computador, e nenhuma tela ligava o
  gravador antes da marca, então não há gravação sem ela fora do desenvolvimento.
- Código `STUDIO_RECORDED_VOICE` e três frases: `STUDIO_RECORDED_VOICE_REFUSAL` para quem publica
  ("Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas
  antes."), `STUDIO_RECORDED_VOICE_VIEWER_REFUSAL` para quem só vê ("Este jogo não pode ser aberto
  aqui.": visitante do `/jogar`, remix, colega e professora no mural) e
  `STUDIO_RECORDED_VOICE_TEAM_REFUSAL` para a equipe (modelo e exemplos da aula, desafios do jogo).
- Quem recusa: o BFF do member-shell (publicar, reativar versão, jogar/remix), o mural da escola
  (`SCHOOL_WALL_RECORDED_VOICE`) e o members (conteúdo da equipe). Entrega à professora e galeria
  da aula não conferem.
- `parent-controls`: `parentAllowsRecordedVoices(body)` liga o gravador só com
  `recordedVoices === true` (ao contrário das outras chaves, sem o campo fica desligado).
- O arquivo novo em `studio/` mudou o `validation-profile.json` do studio-runtime (regenerado com
  Bun 1.3.11); a imagem do Worker só muda no próximo deploy dele.
- Testes: `src/studio/recorded-voice.test.ts`, `tests/parent-controls.test.ts`.


## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- `journey/state.ts` ficou só com os limiares antigos das ferramentas (`CREATIVE_TOOL_LEVELS`,
  `CreativeToolId`, `MoldaToolBand`). Saíram `JourneyCourse`, `JourneyCourseMilestones`,
  `CourseJourneyState`, `courseJourneyState`, `nextJourneyCourse` e `journeyCourseQualified`: o
  "Continuar" do Kids e do Família segue a ordem das trilhas (cada app tem a sua régua).

## A criança sem a Jornada (07/12/2026, trilhas por faixa, lote FK)

- `journey/mastery-records.ts` ficou só com o formato da revisão gravada (`MasteryReviewInput`,
  histórico lido pelo members); saíram os schemas e as vistas do envio, da fila e da revisão.
- `studio/runtime-authorization.ts` sem o contexto `mastery-review` (schemas e a decisão). O
  `validation-profile.json` do studio-runtime foi regenerado (Bun 1.3.11); a imagem do Worker só
  muda no próximo deploy dele.
- Saíram `journey/kids-tools.ts` (`kidsCreativeToolAvailability`), `ParentJourneyView`,
  `creativeToolAvailability` e `ToolAvailability` de `journey/state.ts` (fica o `CreativeToolId`).

## Faixas etárias, capacidades, socioemocionais e BNCC (trilhas por faixa, 07/12/2026)

Frente em `docs/implantacao/trilhas-faixas/README.md`. Quatro módulos puros:

- `age-bands`: `AGE_BANDS` (faisca, explorador, construtor, inventor, arquiteto, visionario,
  realizador), `AGE_BAND_DEFINITIONS` (idades, nome e cor padrão, anos escolares sugeridos),
  `ageInFullYears` (29/02 faz aniversário em 01/03 nos anos comuns), `ageBandForBirthDate`,
  `nextAgeBandChangeOn`, `suggestedAgeBandForGrade`, `effectiveAgeBand` e `rankingVisibleByDefault`.
  O `today` é SEMPRE `saoPauloDayKey()`, nunca o dia em UTC (entre 21h e 0h o aniversário erraria).
  **Qual faixa vale** é `effectiveAgeBand`: turma vigente > a maior entre o piso da última turma
  encerrada e a idade > nada. O Auth guarda a data, o institutions a faixa da turma; o members compõe.
  `AGE_BAND_DEFAULT_CAPABILITIES` é o valor inicial da política (cada faixa contém a anterior; Pensa e
  Zappy juntos no Construtor, porque `pensa` depende de `ai`).
  Contrato S2S do Auth: `ProfileAgeBandsRequestSchema` (1 a 100 uuids, estrito) e
  `ProfileAgeBandsResponseSchema` `{ today, bands: [{ profileId, band }] }` via `profileAgeBandFact`.
  ⚠️ Sem o dia da próxima mudança: com a faixa, ele revelaria a data de nascimento.
  `band-authoring` (T5): áreas (`DEFAULT_LEARNING_AREAS`, slug permanente em `area-slug.ts`, módulo
  leve que a ficha da atividade usa sem carregar a BNCC), configurações das faixas (o banco guarda só
  o que mudou; `ageBandSettingsView` junta com `AGE_BAND_DEFINITIONS`, que ganhou `defaultPhrase`) e
  as marcações do curso (`CourseBandMarkingsSchema`, só códigos do catálogo da BNCC;
  `effectiveCourseBncc`).
  A faixa da TURMA mora em `institutions`: `SCHOOL_CLASS_AGE_BANDS` (sem `realizador`),
  `isSchoolClassAgeBand`, `suggestedSchoolClassAgeBand(grade)` e o contrato S2S
  `ProfileClassBandsRequestSchema/ResponseSchema` (`school-age-bands.ts`: a turma vigente e o piso).
  **Proteção do menor (07/12/2026):** `allowedSchoolClassAgeBands(grade)` (a sugerida, qualquer uma
  abaixo ou a logo acima; nunca duas acima) e `isAllowedSchoolClassAgeBand` são a régua ÚNICA do
  serviço das escolas (400 `SCHOOL_CLASS_AGE_BAND_TOO_HIGH`, constante aqui) e do seletor do Escola.
  Teste: `tests/institution-school-age-bands.test.ts`.
  **Em casa, a idade decide o Zappy e o ranking (07/12/2026):** `learnerToolsView` recebe `ageBand`
  e tira o que `AGE_GATED_CAPABILITIES` (`ai`) a faixa da idade não libera, com o que depende dele
  (`ageBlockedCapabilities`: o `pensa`); sem idade, sem Zappy pela faixa. A política da faixa da
  idade vale sempre (a criança de 9 anos numa turma Explorador tem o Zappy já na primeira leitura).
  O `legacyJourney` (a Jornada antiga congelada) passa pela mesma régua nessas capacidades
  (revisão de segurança de 07/12, consequência da decisão "em casa, a IA segue a faixa da idade"):
  `ai`/`pensa` do legado só valem se a faixa da idade os libera; o resto do legado continua. Quem é
  Realizador pela idade (o adulto, com a Jornada adulta) fica fora dessa régua (nunca retirado).
  Em `upcoming`, o que a idade segura só é prometido quando a faixa que vale é a própria faixa da
  idade (aí a próxima faixa só vem com a idade); com a turma ou o piso acima, nunca. `rankingVisibleByDefault`/`parentRankingShown` recebem a faixa pela
  IDADE, nunca a efetiva.
- `creator-tools`: `CREATOR_CAPABILITIES` (as nove da Jornada + `pinta-complete`), dependências,
  `effectiveCapabilities({ band, retained, legacyJourney })` e `CreatorCapabilitySetSchema`, que
  recusa conjunto com dependência faltando. `retained` = o que alguma faixa já liberou e o members
  guardou (nada liberado é retirado); `legacyJourney` = o que a Jornada concedeu. Só o `pinta` da
  Jornada implica `pinta-complete` (`LEGACY_JOURNEY_CAPABILITY_IMPLIES`); o da faixa é o essencial. O vocabulário antigo de
  `journey/kids-policy.ts` segue só enquanto a Jornada não sai do código.
- `socioemotional`: seis competências em cinco domínios do guia; prática registrada, nunca nota.
- `bncc`: `catalog.generated.ts` (1.660 habilidades) é GERADO de `docs/referencias/bncc-habilidades.json`
  por `bun run --cwd packages/core gen:bncc`; o CI roda `--check`. Não edite o gerado. `bnccYears`
  lê os anos do código (EF15 = 1º ao 5º, EI03 = crianças pequenas, EM13 = Ensino Médio) e
  `AGE_BAND_BNCC_YEARS` liga cada faixa aos anos de referência do guia.

## D3 do Sistema Zero Escola (06/12/2026)

- `institutions/school-teaching.ts`: `schoolLessonGalleryWorks(blocks, tool)` (os editores da aula da
  ferramenta da galeria, fora da galeria; o Molda nunca) e `schoolTabletCompletion`, em que a galeria
  obrigatória só fecha sem trabalhos da aula para o mínimo dela ou com `lessonDrafts: 'closed'`.
- `learning/gallery-delivery.ts`: `SchoolLessonGalleryDeliveryInputSchema` (cada `itemId` é o id de um
  bloco da aula), `SchoolLessonGalleryVerifiedSchema` e `galleryCopyItemPrefix` (a mesma pasta da
  galeria da conta). Nada em `core/src/studio`: o perfil de validação do studio-runtime não muda.
  Teste: `tests/institution-school-tablet-completion.test.ts`.
- Revisão do D3: `learning/gallery-config.ts` (sem zod) guarda `GalleryDeliveryConfig`,
  `isGalleryDeliveryConfig` e `isGalleryBlock`; `gallery-delivery.ts` reexporta, e
  `schoolTabletCompletion` só conta a galeria que o Members aceita. `GallerySubmissionItem` ganhou
  `contentFingerprint` opcional (a impressão conferida, só na galeria da aula da escola).
  `materializeStudioGallerySnapshot` lê também o manifesto selado v2 (`StudioSealedManifestSchema`,
  partes pelo hash, materiais conferidos depois da leitura); a v1 segue igual. Testes:
  `src/learning/gallery-studio-source.test.ts` e `tests/institution-school-tablet-completion.test.ts`.

## C2b do Sistema Zero Escola (05/12/2026)

- `studio/runtime-authorization.ts`: terceiro ator da decisão da aula, `school_tablet_session_v1`
  (só a sessão do crachá, `userId` igual à sessão). É o que a PÁGINA do tablet recebe: o BFF confere
  o ator escolar completo antes de trocar. O Members nunca emite. Mexer aqui muda o perfil de
  validação do studio-runtime (`bun run gen:validation-profile` no pacote).
- `institutions/school-teaching.ts` `schoolTabletCompletion`: o Python e o Pinta da aula concluem no
  tablet; só fecham o certificado, o "em breve", a galeria obrigatória (não experimento e no critério
  de uma parte; sem como saber, fecha), a ação na plataforma e o material. Teste:
  `tests/institution-school-tablet-completion.test.ts`.
## Janelas factuais e descoberta parental (revisão117/119,05/12/2026)

`learning-identity/current-actor.ts` prende UTC e relógio monotônico ANTES do RPC.
Cada fonte reduz o orçamento pela sua duração factual e pelo JWT. O deadline local
projetado segue para os consumidores SQL; recaptura não renova prazo nem reabre
negação/expiração. `context.checkedAt` é início local, não carimbo factual do Auth;
use os frames quando o contrato exigir o instante da fonte.

Leaf `family-identity/guarded-profile-discovery`: diretório privado paginado de IDs,
com a sessão `own_parent_session` já existente e eco/janela estritos. Descoberta não
autoriza consentimento; cada perfil exige a guarda atual e `manage_consents`.



## Gravação do encontro online (proposta Família, Etapa 4, 05/12/2026)

`live/recording-policy.ts` (em `@sistemazero/core/live`): `LiveRecordingPolicy {purpose,
retentionDays}` (finalidade única `cohort_replay`, "Rever o encontro, só a turma"; prazo
`LIVE_RECORDING_RETENTION_DAYS_MIN..MAX` = 1..90), `liveRecordingPolicyIssue` (a frase da recusa ou
`null`), `liveRecordingPolicyOf` (null no presencial ou sem política), `sameLiveRecordingPolicy`
(false se um lado é null), `LIVE_RECORDING_TERMS_VERSION` + `liveRecordingConsentText` (o texto
que a família lê; mudar o texto = subir a versão, e as autorizações antigas deixam de valer),
`liveRecordingConsentValid` (decisão concedida, na versão atual e na MESMA política),
`liveRecordingGate` (`off | onsite | missing-consent {missing} | allowed`) e
`liveRecordingRetainUntil`. Contratos: `LiveCohort.recordingPolicy?`, `LiveEnrollment.recordingConsent?`,
`LiveRoomView.recordingGate?` (só professora) e `recording.retainUntil?`. Teste:
`tests/live-recording-policy.test.ts`.

## Turma ao vivo online ou presencial (proposta Família, Etapa 4, 05/12/2026)

`live/delivery.ts` (em `@sistemazero/core/live`): `LiveDeliveryMode` = `WorkshopDeliveryMode` de
`learning-context` (`WORKSHOP_DELIVERY_MODES`/`WorkshopDeliveryModeSchema`, agora a fonte única do
enum, também usado no `LearningContext` `workshop`). `LiveCohort.deliveryMode?` e
`LiveCreateCohort.deliveryMode?` (ausente = `online_live`: turma antiga e Admin antigo).
`liveDeliveryModeOf`, `liveDeliveryUsesMedia` (só online tem transmissão, gravação e verificação
operacional), `LIVE_CAPACITY_LIMITS` (online 8, presencial 20: referências da decisão preservada 7,
até a prova de carga; a sala de 40 é do Escola), `liveCapacityIssue` (a frase da recusa) e
`LIVE_DELIVERY_MODE_LABELS`. Teste: `tests/live-delivery.test.ts`.

## Medição agregada do Jogo de Treino (Etapa 3, 05/12/2026)

`activity-attempts/measurements.ts` (exportado em `@sistemazero/core/activity-attempts`):
`ActivityMeasurementsCommandSchema` (`{items}`, 1 a 60; rodada `{stepId, afterCompletion, correct, firstTry}`, com
`firstTry` só junto de `correct`; tempo `{stepId, afterCompletion, seconds}` de 1 a 1800), o recibo `{recorded}` e o
relatório da equipe (`ActivityMeasurementReportSchema`: `since` + linhas por revisão, variante,
etapa e "depois de concluir", com `days` = dias com registro, nunca crianças). Sem perfil em
nenhum dos contratos. `afterCompletion` é obrigatório e declara a fase observada na coleta,
não o estado na entrega atrasada nem prova de aprendizagem. Perguntas fora do jogo e comparação justa ainda não têm contrato (dependem
do conteúdo piloto). Teste: `tests/activity-measurements-contract.test.ts`.

## `activity-library`: frases do Contar (Jogo de Treino, Etapa 3, 05/12/2026)

O workspace `reflection` ganhou `statements?` (1 a `ACTIVITY_REFLECTION_STATEMENTS_MAX` = 6 frases
de até `ACTIVITY_REFLECTION_STATEMENT_MAX` = 160 caracteres, sem repetir): os cartões "Escolha o que
vale para você" do canvas. Ausente = só o texto livre (o conteúdo publicado antes continua igual).
A projeção da criança leva o workspace inteiro. O relato continua um só (`statement` até
`PARTICIPATION_STATEMENT_MAX`): o player junta as frases escolhidas e o texto. Teste:
`tests/activity-reflection-statements.test.ts`.

## `activity-library`: Estúdio da variante (Jogo de Treino, Etapa 3, 05/12/2026)

`activity-library/studio-config.ts`: `ActivityVariantStudioSchema`, opcional na variante (`studio`),
estrito: `level` (um de `ACTIVITY_STUDIO_LEVELS`), `allowBlocks` (1–2000, sem repetir, cada um
aparado com 1–128 caracteres), `allowExtensions` (`StudioCatalogIdSchema`, 1–16, sem repetir) e
`assembler`. Só vale com projeto base do Estúdio (a recusa aponta `variants.N.studio`) e viaja na
projeção da criança (`learner.ts`). Não é gabarito: só monta a tela.
- `ACTIVITY_STUDIO_LEVELS` é CÓPIA de `BLOCK_LEVELS` (o core não importa o Estúdio). O teste
  `studio/src/core/activityStudioLevels.test.ts` falha se os dois divergirem.
- ⚠️ Com `allowExtensions` presente, a lista RESTRINGE: projeto base com extensão fora dela não abre
  no Estúdio. Ela precisa incluir todas as extensões que o projeto de partida já usa.
Teste: `tests/activity-studio-config.test.ts`.

## `activity-library`: ficha da atividade (nível 0–9, idade sugerida e áreas; Etapa 3, 05/12/2026)

`activity-library/record.ts` (estudo "Jogos que a criança constrói", seção 6; proposta: "a autoria
permite níveis, faixas etárias sugeridas… Idade não é diagnóstico nem bloqueio automático").
- **Nível preso à BNCC, não à idade**: `ACTIVITY_LEVELS` (0 = Educação Infantil, 1–9 = 1º a 9º
  ano), `ActivityLevelRangeSchema` (`{from,to}`, um nível ou faixa contínua como "0–1"). Idade
  sugerida 3–17 (`ActivitySuggestedAgesSchema`, opcional na ficha).
- **Áreas**: `ACTIVITY_AREAS` (8 de Pensamento Computacional, 10 de Matemática); `primaryArea` e até
  2 `secondaryAreas` de qualquer disciplina, sem repetir. ⚠️ Revisões publicadas guardam os ids: o
  catálogo só CRESCE, nunca retira nem renomeia id (a revisão antiga deixaria de ser lida).
- `content.record` é OPCIONAL (`ActivityRecordSchema`): revisões de antes continuam válidas, sem
  nível. No rascunho (`ActivityDraftRecordSchema`) a área principal pode ser `null`; a prévia
  (`publication-readiness`) aponta `SCHEMA_INVALID` em `['record','primaryArea']`.
- Referência curricular ganhou `practice?: 'playing' | 'building'` ("praticado ao jogar" ×
  "exercitado ao construir").
- **Projeções**: a criança (`toLearnerActivityContent`) e o catálogo (`ActivityCatalogueItemSchema`)
  recebem SÓ `levels` (ou `null`): nunca idade nem áreas. O guia de mediação recebe
  `record: ActivityRecordViewSchema | null` (`toActivityRecordView`: rótulo do nível, referência
  BNCC, idade como sugestão, áreas com nome e disciplina) e `practice` (ou `null`) em cada
  referência. Rótulos: `activityLevelsLabel` ("Nível 2", "Níveis 0 a 1"),
  `activityLevelsReference` ("2º ano"), `activitySuggestedAgesLabel`.
- Nada aqui decide acesso, licença ou começo: nenhum nível trava.
- Teste: `tests/activity-record.test.ts`.


## `activity-library`: conferência automática por objetivo do Estúdio (P1-11 F3, 05/12/2026)

`activity-library/studio-objectives.ts`: o critério `native_check` aponta, pelo `ruleRef`
`studio-objective:<id>` (`studioObjectiveRuleRef`, `parseStudioObjectiveRuleRef`), para um
objetivo guardado na VARIANTE (`ActivityVariantSchema.studioObjectives`, opcional: revisão antiga
continua lendo). O formato é o dos objetivos das aulas (`SectionJavaScriptProjectCheck`, validado
por `isSectionCompletion`; só JavaScript, até `ACTIVITY_STUDIO_OBJECTIVES_MAX` 20, ids únicos).
`resolveActivityStudioObjective(content, {variantId, criterionId, ruleRef})` é a régua do servidor
(congelada; `null` quando não casa; `optional` não vale: o critério decide).
`studioObjectiveAssociationIssues` alimenta o `diagnoseActivityDraft` com o código novo
`RULE_REF_UNRESOLVED` (critério fora da convenção, conferência fora de projeto do Estúdio,
variante sem o objetivo, uma falta por variante). ⚠️ Os objetivos são gabarito: a projeção da
criança (`toLearnerActivityContent`) e o guia de mediação são listas de permitidos e não os levam.
Teste: `tests/activity-studio-objectives.test.ts`.

## `activity-guidance`: "Experimentar como adulto" (proposta Família, Etapa 3, 05/12/2026)

`OpenGuardianActivityDemoCommandSchema` (`{operationId, revisionId, variantId?}`, a variante `null`
por padrão = a primeira versão para casa), `GuardianActivityDemoSchema` (a demonstração: ids,
`revisionCurrent`, o conteúdo da criança da variante e `steps[]` com `kind`
project|playtest|reflection, `projectStepId` e `latestRevision`) e `activityDemoProjectKey(demo,
etapa, sha)` (a chave do projeto no R2 privado, nunca escolhida pelo navegador).
`ACTIVITY_ATTEMPT_ERROR_STATUS` ganhou `ACTIVITY_DEMO_NOT_FOUND` (404).

## `activity-guidance`: guia de mediação e sugestões (proposta Família, Etapa 3, 05/12/2026)

Subpath novo `@sistemazero/core/activity-guidance`: `SuggestActivityCommandSchema`
(`{operationId, revisionId, variantId?}`, a variante `null` por padrão: a criança escolhe),
`WithdrawActivitySuggestionCommandSchema`, `GuardianActivitySuggestion[List]Schema` (com `mine` e
o andamento), `LearnerActivitySuggestion[List]Schema` (o "Para fazer", sem quem sugeriu),
`ActivityMediationGuideSchema` e `toActivityMediationGuide` (projeção pura do conteúdo publicado:
só variantes `home`, sem solução, projeto base nem regra). `ACTIVITY_ATTEMPT_ERROR_STATUS` ganhou
`ACTIVITY_SUGGESTION_NOT_FOUND` (404). `activity-library/materials.ts` passou a ser a fonte dos
rótulos `ACTIVITY_TOOL_LABELS`, `ACTIVITY_DEVICE_LABELS` e `ACTIVITY_FORMAT_LABELS` (Admin e
Família).


## Mensalidade em revisão: a fila da equipe (proposta Família, 04/12/2026)

`commerce/family-order.ts`, Payments (admin) ↔ equipe, todos estritos:
`RecurringAmountReviewItemSchema` (a mudança em revisão: assinatura, consumidor, chave, de/para em
centavos, item, quando pediu e quando entrou em revisão, motivo, valor atual, estado da assinatura,
e-mail do cliente), `RecurringAmountReviewListSchema` (até 100), `RecurringAmountReviewDetailSchema`
(a mudança + a Efí lida agora ou `null`, `canConfirm`, `canRestore`) e
`RecurringAmountTeamResolutionRequestSchema` (`{consumerId, key, resolution:
new_amount|previous_amount, note}` com a nota de 10 a 500 caracteres depois do trim). O
`RecurringAmountReceiptSchema` do funil NÃO mudou (o Payments traduz os estados da equipe).

## Criança extra na mensalidade: contratos (proposta Família, 04/12/2026)

`commerce/family-order.ts`: `RECURRING_RIDER_STATES` (`joining`, `active`, `leaving`, `ended`,
`review`), `FamilyRecurringRiderViewSchema` (`{orderId, componentId, state, monthlyCents,
coveredUntil, joinedAt, leftAt, leaveRequestedAt}`), `FamilyRecurringRidersRequestSchema`
(`{accountId, familyId}`) e `FamilyRecurringRiderLeaveRequestSchema` (`+ orderId, componentId`),
todos estritos: BFF → funil. Para a porta da conta (família vinda do Auth, nunca do corpo):
`FamilyAccountRidersViewSchema` (`{managesBilling, riders}`) e `FamilyAccountRiderLeaveRequestSchema`
(`{orderId, componentId}`); para o crédito do curso (passo 7), `FamilyAccountCourseCreditsViewSchema`
(`{otherAdult, courses: [{sourcePaymentId, name, accessEndsAt, authorized}]}`, até 50) e
`FamilyAccountCourseCreditRequestSchema` (`{sourcePaymentId}`, só o curso). Equipe → funil (extra em conferência): `FamilyRiderReviewItemSchema` (`{orderId, componentId,
familyId, monthlyCents, direction: join|leave, key, subscriptionId, note, joinedAt,
leaveRequestedAt, updatedAt}`), `FamilyRiderReviewListSchema` (até 100),
`FamilyRiderReviewRetryRequestSchema` (`{orderId, componentId, key}`),
`FamilyRiderReviewEndRequestSchema` (`+ note` de 10 a 500 depois do trim) e
`FamilyRiderReviewOutcomeSchema` (`{orderId, componentId, state, note}`). Ao lado dos `RecurringAmount*` (funil → Payments) e de
`riderCycleComponent` (`family-commerce/rider-cycle.ts`). ⚠️ Na geração do ciclo o comando de
entrega leva `fundedAt` = início do período: `ComponentFulfillmentCommandSchema` confere a vigência
coterminal como `[fundedAt, endsAt]`.

## Quadro do pacote das duas portas (proposta Família, 04/12/2026)

`family-commerce/package-board.ts`: `FAMILY_PACKAGE_BOARD` (R$ 297 / R$ 3.190, 2 adultos, 2
crianças, até 3 extras a R$ 49,90 / R$ 539, o que inclui e oficinas à parte) e
`isFamilyPackagePlan`; por extenso, `FAMILY_PACKAGE_BOARD_TEXT` e `familyPackagePrice` ("R$ 297",
"R$ 49,90"), o MESMO quadro nas portas do funil e no cadeado do app Família (`/pacote`). É o que
as páginas de venda MOSTRAM; a cobrança é a cotação do Catalog. O
teste do Catalog (`family-pricing-eligibility.test.ts`) prova que bate com a tabela oficial.
`FAMILY_PACKAGE_OFFER_CODES` (base e criança extra por condição) e `familyOfferSlug(código)`
(`family-v2-<código>`) são a fonte única dos códigos: a tabela do Catalog gera as ofertas com eles,
a preparação grava o slug e o funil procura a oferta por ele (`family-pricing-source.test.ts` do
Catalog confere). Assinatura pela conta (`commerce/family-order.ts`):
`FamilyAccountSubscribeQuoteRequestSchema` (`{plano, extras: 0..FAMILY_EXTRA_PROFILES_MAX}`) e
`FamilyAccountSubscribeQuoteViewSchema` (cotação, componentes `base`/`extra` com termos e meios,
total, meios comuns e crédito do curso com `owner: 'self'|'other'`), estritos. O pedido:
`FamilyAccountSubscribeOrderRequestSchema` (chave, cotação, aceite por componente com versão e hash
dos termos, `courseCredit` com o valor aceito, pagador SEM e-mail, que vem da conta, e `payment`
Pix ou cartão tokenizado), `FamilyAccountSubscribeStatusRequestSchema` (`{orderId}`) e
`FamilyAccountSubscribeOrderViewSchema` (estado, valores, por componente `paid`/`delivered`/
`inReview`/`period`, cobranças com o Pix aberto; nenhum id de pagamento nem motivo interno). O
pagador e o cartão do pedido familiar são `FamilyOrderPayerSchema` e `FamilyOrderCardSchema` (os
limites do Payments; o funil usa os mesmos), e `FAMILY_ORDER_CHARGE_STATES` os estados da cobrança.
`FAMILY_COURSE_CREDIT_REFUSALS` é a lista dos motivos (o tipo `FamilyCourseCreditRefusal` sai dela).
Biblioteca avulsa (05/12/2026, "avulsos para não assinantes"): `FamilyLibraryOfferListSchema`
(Catalog → funil, página `{items, hasMore, nextCursor}` com `mensal`/`anual` como `{priceCents}`
ou `null`), `FamilyLibraryOfferPageQuerySchema` (`{limit?, q?, after?}`, padrão 20/máximo 50 por
página, sem teto global), `FamilyLibraryOfferLookup*Schema` (ID+slug e eco exato),
`FamilyAccountLibraryOffersViewSchema` (funil → Família, `{includedInSubscription, items,
hasMore, nextCursor}`: com o catálogo inteiro pela assinatura a lista vem vazia e sem
continuação). Cursor Catalog vincula a busca; o da Conta vincula também conta+família atuais,
sem conceder acesso. Página vazia com continuação é válida. `FamilyAccountLibraryQuoteRequestSchema`
(`{libraryId, slug, plano}`) e `FamilyAccountLibraryQuoteViewSchema` (UMA parte com termos,
garantia e meios). O pedido e o acompanhamento são os da assinatura pela conta, com
`courseCredit: null`.

## Saída antecipada e devolução por componente: contratos (proposta Família, 04/12/2026)

Em `commerce/family-order.ts`: `LicenseEarlyEnd*` (funil → Members: encerrar na data e devolver o
período comprado por fonte), `PartialRefund*` (funil → Payments: devolução parcial de um
pagamento, uma por componente) e `FamilyEarlyExit*` (Admin → funil: pedido, linhas com a
`FamilyRefundMemorySchema`, estados e a visão da família com a prévia de hoje). A fórmula é a de
`family-commerce/proration.ts` (`refundUnusedDays`): pago em dinheiro × dias não usados do
intervalo que o componente comprou, no fuso do contrato, arredondada uma vez por componente e
limitada ao saldo ainda não devolvido (exemplo da proposta: R$ 265,81 por 180 dias, saída com 90
→ R$ 132,91, provado no teste do funil).

## Crédito do curso avulso: a regra (proposta Família, 04/12/2026)

`family-commerce/course-credit.ts`: `familyCourseCredit` decide o crédito de UM curso avulso na
primeira assinatura da família ("Regra proposta do crédito"; tabela `standalone_course_credit`):
pagamento liquidado e não estornado, sem uso anterior, dentro do prazo original do curso (vitalício
não expira), titular e quem contrata entre os adultos confirmados (o outro adulto precisa da
autorização do titular), valor = o pago pelo curso limitado à base depois do cupom (pode zerar a
base; extras ficam de fora); só curso avulso (`standaloneCourse`) e cupom só acumula com
`couponStackingAllowed`. A alocação é `applyCourseCreditToBase` (`commerce/family-order.ts`): só a
linha da base; na mensal vale para o primeiro ciclo. Função pura; quem fornece os fatos e reserva o crédito vem nos próximos
incrementos. Teste: `tests/family-course-credit.test.ts`.
`familyCourseCreditCents(paid, {netCents, recurring})` é quanto do pago abate a base (o
`FamilyCourseCredit.base` da regra): no anual, até a base inteira; no mensal, ou a mensalidade
inteira (o primeiro mês sai sem cobrança, proposta "base R$ 0"), ou no máximo a base menos
`PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS` (R$ 3, mínimo de cartão da Efí), porque a primeira cobrança vai
ao cartão. Valor pago entre os dois abate só até o mínimo; o que sobra aparece como não usado antes
do aceite. `familyCourseCreditFitsBase` confere o valor do pedido pela mesma régua e
`familyCourseCreditCoversFirstMonth` diz quando o primeiro mês é zerado (o funil monta esse mês como
licença de um mês financiada só pelo crédito).
`familyBaseIsAnnual(base)` (`family-quote.ts`): base `one_time` cujo período cobre 12 meses civis de
São Paulo. A outra base avulsa é o mês zerado do mensal: `familyAnnualRenewal` devolve `not_annual`
para ela e `familyBaseOfferMode` diz que a criança extra coterminal dela é a mensal (cobrada pelos
dias que faltam do mês). `coTermProblem` usa a mesma régua.
`courseCreditOwnerAuthorized` é o `ownerAuthorized` da regra: o próprio titular contrata, ou existe
a autorização viva exata (`CourseCreditAuthorizationFact`: família, pagamento, titular e o adulto
que contrata). Nunca transfere o crédito para outra família: os adultos confirmados continuam
conferidos pela regra.

Fatos de família do crédito: `FamilyCommerceAuthorityRequestSchema` ganhou
`{op:'course_credit_scope', accountId, familyId}` (`family-identity/index.ts`). O resultado traz a
janela curta de sempre (≤ 2 s, `validCommerceWindow`) e `family: {familyVersion,
principalAccountId, adultAccountIds}` ou `null`; `adultAccountIds` são os adultos ATUAIS (1 a
`FAMILY_ADULT_CAPACITY`, sem repetição, importado de `../family-membership`). É de onde sai o
"titular e quem contrata entre os adultos confirmados". Os leitores antigos (`checkout_scope`,
`selection_scope`) conferem o `op` e recusam o novo. Teste: `tests/family-commerce-authority.test.ts`.

Contrato funil ↔ Payments (mesmo arquivo): `CourseCreditSourcesRequestSchema` (contas e até 50
pagamentos), `CourseCreditSourceFactSchema`, `CourseCreditReserveCommandSchema`,
`CourseCreditStartCommandSchema` (1 a 10 cobranças, chave e `chargeId` sem repetir),
`CourseCreditApplyCommandSchema` (`zeroCharge`) e `CourseCreditReceiptSchema` (estado em minúsculas;
motivo da devolução só quando devolvido). Teste: `tests/family-course-credit.test.ts`.

## Avisos de 30 e 7 dias do plano de 12 meses (proposta Família, 04/12/2026)

`family-commerce/family-quote.ts`: `familyAnnualNoticeDue({periodEnd, now, sent})` devolve o
prazo devido agora (de `FAMILY_SUBSCRIPTION_RULES.annualNoticeDays`, em dias civis de São Paulo até
o fim): o menor prazo já alcançado, se ainda não enviado. Um aviso perdido não sai atrasado depois
do seguinte (no D-5 sem nenhum enviado vai só o de 7), e nada sai no dia do fim nem depois. Quem
envia é o funil. Teste: "avisos de 30 e 7 dias" em `tests/family-annual-renewal.test.ts`.

## Renovação do plano de 12 meses com novo aceite (proposta Família, 04/12/2026)

`family-commerce/family-quote.ts`: `familyAnnualRenewal(base, agora)` é a régua única da janela
("Plano de 12 meses: aviso 30 e 7 dias antes do fim, com novo aceite para renovar"): `open`
(`startsAt` = fim do período atual, `endsAt` = +`FAMILY_ANNUAL_RENEWAL_MONTHS` pelo calendário de
São Paulo) a partir de 30 dias civis antes do fim (o maior aviso de `FAMILY_SUBSCRIPTION_RULES`) até
o dia do fim; `not_yet` com `opensOn`; `not_annual` (mensal), `renewed` e `ended`.
`FamilyPlanBaseSchema.renewed` é opcional e só `false` explícito abre a janela (documento antigo
nunca renova no escuro). O componente da cotação ganhou `renewsLicense {licenseId, licenseVersion,
startsAt, endsAt}`: só no `family_contract` de 12 meses (`one_time`, `fixed`), contra a base
congelada na mesma cotação, com a janela aberta e as datas exatas. Numa cotação de renovação a
criança extra NÃO leva `coTerm` (entra no período novo pelo preço cheio). O funil traduz para a
aquisição `renew_license` que o contrato do pedido já tinha. Teste: `tests/family-annual-renewal.test.ts`.

## Pausa mensal da família (proposta Família, 04/12/2026)

`family-commerce/subscription-rules.ts`: `FamilyPauseReminderDays` (30 | 60),
`isFamilyPauseReminderDays` e `familyPauseReminderAt({paidEndsAt, requestedAt, days})`: o lembrete
conta de `max(fim pago, pedido)` (só do pedido quando o fim pago é desconhecido); entrada inválida
lança. É a régua única do Payments (agendar) e da tela (explicar). Pausa = cancelar a próxima
renovação + lembrete, nunca reativação automática. Teste: `tests/family-pause-reminder.test.ts`.

## Fim da assinatura a pedido (proposta Família, 04/12/2026)

`commerce/family-order.ts`: `SUBSCRIPTION_END_BY_REQUEST_ORIGINS` (`CUSTOMER`, `ADMIN`,
`CONSUMER`, `PLAN_CHANGE`) e `subscriptionEndedByRequest(origem)`: encerramento a pedido de uma
pessoa tira a carência ("Cancelar o mensal: acesso até o fim do período pago"); `NONPAYMENT` e
`EXTERNAL` mantêm. `SubscriptionEndCommandSchema` (`{operationId, orderId, componentId}`) e
`SubscriptionEndReceiptSchema` (`completed` com até `SUBSCRIPTION_END_MAX_SOURCES` fontes, ou
`not_delivered`): funil → Members.

## Regras da assinatura familiar (proposta Família, 04/12/2026)

`family-commerce/subscription-rules.ts` (`@sistemazero/core/family-commerce`):
`FAMILY_SUBSCRIPTION_RULES` (carência 7 dias, tentativas D0/D3/D7, lembretes da pausa 30/60,
avisos do plano de 12 meses D-30/D-7, arrependimento 7 dias) e `familyGraceAccessEnd(fimPago)`
(fim do acesso = fim pago + carência; o período pago não muda). O Catalog prova que os números são
os da tabela oficial; Members (acesso) e Payments (regularização) leem daqui.
`commerce/family-order.ts` ganhou `FAMILY_ORDER_BILLING_SOURCE` (`family-order-v1`), a origem que o
funil grava na assinatura da base e o Payments reconhece.

## Catálogo digital da família e proporcionalidade (proposta Família, 04/12/2026)

- `ResourceRef` ganhou `{kind:'digital_catalog', audience:'family'}`: o grant do pacote familiar
  cobre todo `course` e toda `activity_library` de `catalogAudience: 'family'`, inclusive as
  publicadas depois da compra. NÃO cobre oficina, biblioteca institucional nem Arquipélago (jogo,
  jornada e criação livre continuam com grants próprios). A regra é única:
  `grantResourceCovers(concedido, pedido)`; o SQL usa `resourcesCovering(pedido)` (o próprio
  recurso e o catálogo). Não comparar grants por JSON em código novo.
- `FamilyOfferBenefits.digitalCatalog` (padrão false: documento antigo continua válido) só vale no
  pacote completo (capacidade familiar, comunidade, criação livre e jogo). `benefitDelivery` emite
  o grant; `FamilyQuoteCoverage.activeFamilyPlan.includesDigitalCatalog` é obrigatório.
- `family-commerce/proration.ts`: `contractDaysBetween` (dias civis de São Paulo, fim exclusivo),
  `prorateByRemainingDays` (extra no meio da base: preço de referência × dias restantes ÷ dias do
  período) e `refundUnusedDays` (pago × dias não usados ÷ dias do período DAQUELE componente,
  limitado ao saldo não devolvido). Meio para cima, uma vez por componente, em BigInt; devolvem a
  memória de cálculo. Exemplo da proposta em `tests/family-proration.test.ts`: 53900 com 180/365
  = 26581; 90/180 desses = 13291.
- `ProrationMemorySchema` refaz a conta na validação (memória que não sai das próprias datas e
  do preço é recusada). `FamilyPlanBaseSchema` / `activeFamilyPlan.base` (opcional e anulável:
  documentos antigos continuam válidos) e o componente `coTerm` da cotação (`{licenseId,
  licenseVersion, proration}`): só em `additional_profile` com base congelada na mesma cotação,
  mesmo período e modalidade, entrada = `quotedAt`, bruto = referência, líquido = cobrado.
- Criança extra numa base vigente no PEDIDO (`commerce/family-order.ts`): `benefitDelivery` recebe
  `existingLicense` (exclusivo com `parentComponentId`) e emite o pai
  `{kind:'existing_family_license', licenseId, expectedLicenseVersion}`. O
  `PurchasedOfferComponentSchema` exige então duração `co_termed` com `parentComponentId =
  licenseId` e `parentContractVersion = expectedLicenseVersion` ("Perfil extra na base vigente
  termina junto com ela."). `fundingGroups` a põe em `oneTime` (cobrança única, sem acordo). O
  teto `FAMILY_EXTRA_PROFILES_MAX` (3, `family-quote.ts`) é o que o Members confere na entrega; o
  Catalog prova que é igual ao `max_per_family` da tabela. Teste: `tests/family-order.test.ts`.
- `isFamilyBaseDelivery(delivery)` (`purchased-offer.ts`): a entrega é o plano principal da
  família (`resource_access` com capacidade de perfis, jornada Kids e sem biblioteca). Régua única
  do período da base no Members (`purchaseSourceTerm`) e da recusa de segunda base no funil.

## Bônus do embaixador no pacote familiar (proposta Família, 04/12/2026)

`referrals/family-bonus.ts` (`@sistemazero/core/referrals`): `FAMILY_REFERRAL_BONUS` (9000/26000,
igual à `referral_bonus` da tabela; o Catalog confere), `FAMILY_BONUS_BASIS_KEYS` e
`familyBonusBasisMetadata`/`readFamilyBonusBasis` (oferta, lista, pago elegível, ciclo 1 ou 12;
parcial, pago acima da lista ou malformado = `null`) e `proportionalReferralBonusCents` (`floor(bônus
× pago ÷ lista)`, teto 1). O funil grava; o serviço de indicações lê. Teste:
`tests/referrals-family-bonus.test.ts`.

## Mural "Da minha família" (proposta Família 1.8, 04/12/2026)

`family-membership/family-showcase.ts` (exportado por `@sistemazero/core/family-membership`):
`FamilyShowcaseRosterRequestSchema` (Hub → Auth), `FamilyShowcaseRosterSchema`
(`{viewerId, adults, children}`, tetos `FAMILY_SHOWCASE_ROSTER_*`), `FamilyShowcaseItemSchema` e
`FamilyShowcaseViewSchema` (até `FAMILY_SHOWCASE_LIMIT` 48; `authorKind` adult|child,
`displayName` público, `isViewer`). Todos estritos: campo a mais é recusado.

## Pertença adulta à família (04/12/2026)

`family-membership/index.ts` (`@sistemazero/core/family-membership`): capacidade de 2 adultos,
convite de 7 dias, 30 dias de espera depois de uma saída comum (`familyReplacementAvailableAt`),
versão dos Termos de participação e os schemas dos comandos/respostas do Auth e da fonte interna
de apelidos (`AdultPublicIdentitiesResponseSchema`, ≤200). `family-membership/nickname.ts`
(`/family-membership/nickname`) é a régua do apelido adulto SEM imports (o Família a usa no
navegador): tamanho, contato, caracteres, nome completo, e-mail e `reserved` (imitar a equipe:
"equipe…", "admin…", "sistema zero", "suporte", "moderador"). O Hub grava "Equipe Sistema Zero"
para a equipe sem apelido; mudou a lista, confira `hub/src/domain/identity/adult-author-name.ts`.

## Portador da sessão do responsável (04/12/2026)

`security/guardian-session-carrier.ts` (exportado por `@sistemazero/core/security`):
`resolveGuardianSessionCarrier` é a ÚNICA regra de "esta sessão porta o responsável" (Kids
`parent` ou SID regular, nunca os dois; perfil, suporte e desktop nunca), com os leitores dos
headers do Gateway `gatewayKidsContextFromHeaders` e `guardianSessionFromGatewayHeaders`. Auth,
Members e arquipelago-api usam a mesma função. Só lê identidade: guarda e autorização são do
Auth. Login recente: `GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS` (15 min) e `isRecentGuardianAuth`
(hora `0` ou no futuro nunca conta), régua do Auth (`PARENT_AUTH_MAX_AGE_SECONDS`) e do funil.
Teste: `src/security/guardian-session-carrier.test.ts`. ⚠️ `gatewayKidsContextFromHeaders`
também devolve `{kind:'school', institutionId}` (a sessão do crachá, E5): quem recusa um contexto
Kids recusa o `school` também, nunca o trata como a sessão de um adulto.

## Biblioteca de atividades: autoria (P1-10, 02/12/2026)

`commercial-directory.ts`: seleção privada por UUID ou slug (até100 referências, não o inventário),
echo completo, identidade comercial imutável e vendabilidade separada, janela de até2s. O texto
canônico inclui id/slug/título/header.version; SHA256 é calculado/conferido nos serviços. O DTO
e o barrel continuam portáteis no navegador, sem importar `node:crypto`. Nenhum fato de acervo,
preço, licença, aprovação humana ou dado de aluno entra nesse contrato.

`activity-library` (puro): `ActivityLibrarySlugSchema` é slug LIVRE (2..60; `school` e
`autonomy_coexistence` são só exemplos). Não recrie um enum de tipos: benefícios, cotação
(`FAMILY_QUOTE_MAX_LIBRARIES = 20`, sem repetição), concessões e diretório usam o slug.
- `library.ts`: visão e comandos com `requestId`/`expectedVersion`; `curriculumFramework`
  (ex. `BNCC`) é a política que exige referência curricular. O conteúdo não tem `libraryKind`.
- `publication-readiness.ts`: `diagnoseActivityDraft(content, library)` → faltas por caminho;
  `qualifyEditorialReview` (ponto de partida que já cumpre tudo, lacuna autoral ausente, solução
  que não cumpre, inconclusivo); `ACTIVITY_SERVER_REFUSAL_CODES` só o servidor emite.
- `drafts.ts`: o publicar leva `reviewId` (nunca `reviewed: true`), `previewId` e `contentSha256`.
- `materials.ts`: licença mora no registro do material (`licenseRef` + `licenseNote`), não na
  referência; `ACTIVITY_MATERIAL_CONFIRM_CONSUMER = 'admin-bff'`.
Guia: `docs/implantacao/fase-1/bibliotecas.md`. Testes: `activity-library{,-authoring}.test.ts`.

## Histórico de aulas: comandos e visões (02/12/2026)

learning-identity/lesson-history: LESSON_HISTORY_SOURCES (as 11 fontes),
CaptureLessonHistorySchema (limit1..200, reason5..1000), ClassifyLessonHistory(Batch)
Schema (≤50 itens, id/subjectId únicos, reason20..2000, confirmLearnerHistory) e as
visões Plan/Preview/BatchResult/Coverage. Puro: proposta e efeitos ficam no Members.

## Projeção do acompanhamento parental (02/12/2026)

family-identity/parent-dashboard é DTO mínimo de read_progress: jornada,
gamificação recorded/not_recorded, contadores/semana/skills/tópicos e limits.
Sem origem/ator/SID/prova ou direitos comerciais. CreatorJourneyViewSchema
valida o currículo projetado, reutiliza Rubric e preserva títulos do catálogo
sem trim/max adicional. Core23/104; SQL real do serviço valida o DTO público.
As flags de recorte precisam aparecer na UI; não converter not_recorded em XP0.

## Diretório parental explícito (02/12/2026)

Subpath family-identity/parent-directory discrimina legacy_profile (DTO privado
legado) e guarded_profile (GuardedProfileSummary). Não converte guarda em domínio
financeiro, admissão ou licença. Página estrita até100, IDs únicos crescentes e
cursor da última entrada; dados privados no resumo canônico são recusados. Testes
3/13; com contratos familiares13/69. Consumidor UI/progresso ainda pendente048003.

## Vigência comercial por componente

`commerce/family-order` correlaciona componentId e aquisição/período congelados;
ciclo recorrente exige fim. Meses contratuais usam America/Sao_Paulo preservando
hora/milissegundos, via addSaoPauloCalendarMonths. O helper UTC legado mantém
sua semântica. Zero meses devolve cópia do instante, inclusive na hora repetida;
horário local inexistente é recusado, não transformado em licença ilimitada.

## P1-02: fonte de propósito adulto v2 (01/12/2026)

account-removal/purpose: requeststrictpurpose/op/targetadult, semator/SID/proof/
profileIDs; respostaAuthminimalconfirmationouabsence/lease<=2s/hashrequest+facts.
Confirmação devecorresponderop/target/temporeal, semcopiaraceitação/SID/reason/
payload. Propósitoatestadohistoricamenteverificávelnãoégrantcomercial nem
autorizaçãoinfantil. Missingfactual≠dependência/corrupção. AuthDIreal/Members
gatewaypreparedSEM DIatédeploy. SQL252/1306/HTTP140/563/Core+gateway20/104,
reviewlimpo; semDDL/execução/purga. Guiafonte-proposito-remocao-adulta.md.
P102/021001/V2operacional/corteabertos.


## P1-02: confirmação adulta v2 preparada (01/12/2026)

account-removal/confirmation comcommandoperation/case/targetadult/hashes/reason,
actualownSupadminconfirmacceptance<=2s+TTL/autor/versãocercada/capturemetadata
correlacionados; nonceUID+comandocompleto e propósito hashversionado. Case ganha
confirmed/aceitaçãoadult_removal_confirm_v2; payloadcapture/cancelmantêmrefines.
ReceiptmínimonãoexpõeSID/prova/snapshot/reason. NãoaceitaallowDeleted/nativeReady.
Core12/62(new4/18), Auth246/1267/HTTP139/556, reviewTTLcorrigido e deltafactory
credenciaisemSQLreal. OpconfirmAuthSEM DI/rotas/worker/finalizaçãofísica.
Guia confirmacao-remocao-adulta.md. P102/021001/V2operacional/corteabertos.


## P1-02: caso adulto durável (01/12/2026)

account-removal/case usa projeções factuais existentes em arrays integrais,
sem operador/paginação/cap200; valida origem/targetadult/ordemUUID/duplicatas.
Comandos capture/cancel/read estritos; nonceUID+comando, receipt mínimo e
recordaceitação própria superadmin atual/purposecapturaoucancel<=2s.
Scopehash/capturehash/cancelhash versionados; TTL720h e contagens persistidas
separadas do payload. Draft/cancelled nunca autorizam execução/purgaV2.
Core4/22(novo)/regressão8/44; Auth232/1188/HTTP139/556/reviewindependentelimpo.
Guia casos-remocao-adulta.md; P102/021001/V2operacional/corte abertos.


## P1-02: inventário de remoção adulta (01/12/2026)

Novo subpath account-removal: pedido estrito purpose/actor/targetadult, cinco
cursores independentes e limite1..200. Fatos privados de conta e relações,
origem/custódia/µs/estado/versão mínimos, ausência explícita e páginas com total
antescursor/ordem/nextCursor. Operador real superadmin próprio, correlação de
sujeitos e janela<=2s; hash versionado request+facts. Não é aprovação de remover,
classificação de histórico, capacidade de execução ou licença. Perfis a preservar
não dependem da presença do criador; linksaccount excluemprofileUUIDigual.
Core4/22/regressão5files16/92; AuthSQL218/1099 HTTP138/543, revisão independente
limpa. SemDDL/execuçãoV2; guia `preflight-remocao-adulta.md` em docs/implantacao/
fase-1. P102/021001/consumidores/corte permanecem abertos.


## P1-02: fatos de ciclo dos destinatários para jobs (01/12/2026)

Core/learning-identity exporta conversation-delivery-lifecycle: purpose literal,
operationId/1..50IDs únicos, ordem/ausência e origem/status/admission/versão/UTC6/
custodyNULL mínimos, sem pessoa/SID/nome ouboolautorização. Framelease<=2s e
documento canônico request+records; fatos NÃO aprovamjob/existêncialedger/licença.
WorkerMembers deverá validar propósito confirmado real antesefeito. Contrato3/19
gateway5/16, regressãoCore/4gateways34/168; AuthSQL208/1009 eHTTP137/536, review
independente limpo. SemDDL/DI operacional doconsumidor; produtor temDI noAuth.
Guia ciclo-destinatarios-jobs.md, P102/021001 abertos.

## P1-02: fonte atual de destinatários (01/12/2026)

Core/staff exporta recipient-directory: search literal/cursorUUID/limit1..100 e
select1..100 IDs normalizados únicos, ordem/ausência explícitas. Registros perfil
comorigemcadastro/displaypúblico/status/admission/detailsVersion/UTC6/custodyNULL
oureal/familyState, semdadosprivados. Operadorread próprioTEAM_ROLE correlacionado;
paginação/namespace/fatos estritos. Snapshotcanônico v1 cobre records/page, sem
sergrant/classificação/bearer. Sourceprofile não dependeusuáriocriador ativo.
Core4/23 e novogateway6/19 (juntos10/42), regressãoCore+3gateways26/133; AuthSQL
202/973 HTTP136/530. Reviewindependente limpo; MemberssemDI. Nãoinferirelegibilidade
ouausênciadevínculo institucional porcustódiafamiliar. Guia destinatarios-atuais.md.

## P1-02: fontes de identidade histórica (01/12/2026)

Core/learning-identity exporta HistoryIdentityInspectionRequest/Inspection e
canonicalHistoryIdentityRecords: ator próprio/1..200IDs únicos, operador manage
admin atual, respostas na mesma ordem porID, account/profile/creation separados.
Preserva ambos namespaces/ausências/divergências sem classificar. Campos mínimos,
strictprivacy, datasSQL UTC6dígitos e serialização de chaves fixas; hash só dos
fatos, não token/permissão. Contrato3/16, regressão18/45 com aprendizagem/staff;
AuthSQL195/928 eHTTP135/524, review limpo. Consumidor não composto.

## P1-02: contrato de autoridade da equipe para conversas (01/12/2026)

Core/staff exporta conversation-authority: pedido estrito com conta/SID reais e
finalidade read/reply/manage, UUID canônico e ator readonly. Decisão resolved
tem papel TEAM_ROLES, users.version real >=0 e janela <=2s; denied não tem
autoridade. Prova global de sessão, não licença ou autorização de instituição/
conversa. Não converter em StudySID/VerifiedActor infantil. Core2/12; produtor
Auth SQL190/894 e HTTP135/524, review independente limpo; consumidor pendente.

## Morada: encaixe pela base, vários por encaixe, troféu único (01/12/2026)

Proposta aprovada "Montar o quarto" (https://claude.ai/artifact/BQjvY3KHCGJxvEVcws6Enu). Vale para o
quarto da plataforma, o jogo e o members (todos validam pelo core).
- ⚠️ **O `center` do encaixe é o centro da BASE** (arte: `slot(nome, centro_base, tamanho)` no
  `artes-3d/codigo/arte/moveis_base.py`). A `position` do filho é o deslocamento a partir dela: X/Z
  em volta do centro, Y para cima (peça em pé = `-min[1]`). `moradaSlotBox` dá a caixa do filho.
- `validateMoradaHouse`: saiu "encaixe já ocupado"; vários objetos por encaixe, sem encostar
  (`moradaSlotOverlap`, > 1 cm nos três eixos). `moradaFitsSlot` aceita a régua de antes
  (`|pos|×2 + pegada`) OU a caixa sobre a base: ⚠️ nunca pode ficar mais estrita que antes, porque
  a leitura do members valida e casa recusada não abre mais. Troféu e vitrine
  (`isMoradaTrophyTier`) valem UMA vez na casa toda ("troféu repetido").
- `reconcileMoradaHouse` deixa um troféu/vitrine de cada (o do quarto primeiro, depois o que tem
  mais peças em cima) e tira os dependentes dos outros, sem mudar o documento recebido.
- `build.ts`: `moradaInstanceWorld` (posição no cômodo subindo pelos pais), `moradaSurfaces`
  (encaixes sem `part`; `exclude` tira a peça e o que está em cima dela), `moradaPlaceOnSurface`
  (passos de `MORADA_SURFACE_STEP`, 5 cm), `moradaFreeSpot` (de baixo para cima, da esquerda para
  a direita: "Em cima…" e o troféu que vai direto para a vitrine), `moradaFloorSpotNear` (o
  "Descer" ao lado do móvel), `moradaUniqueProblem`, `moradaSize` (P < 30 cm, M < 1 m, G),
  `isMoradaMiudeza` (< 5 cm) e `moradaTrayTab` (as abas da loja, saiu do `matchesTab` do
  member-shell para o jogo usar).
- `moradaPlace`: móvel e peça de apoio no chão voltam SEMPRE ao chão (a base não passa mais a
  altura; só a peça de teto guarda a dela); opção `height` (centro da peça de parede, passo
  `MORADA_HEIGHT_STEP` de 10 cm, preso entre o chão e o alto da parede); troféu repetido recusa;
  base vinda de um encaixe sai dele. `moradaOverlap` compara também a faixa de altura e conta a
  peça de apoio solta no chão.
- ⚠️ Deploy: a regra nova é mais permissiva (vários por encaixe): o members precisa estar no ar
  antes de uma tela gravar isso; o jogo compila o core no bundle (publicar junto).
- Testes: `house.test.ts` (base, régua antiga aceita, troféu repetido e leitura) e o bloco
  "quarto mais fácil" de `build.test.ts`.

## P1-02: ator real no contexto de aprendizagem (01/12/2026)

ResolvedLearnerStorageScopeSchema exige verifiedActor readonly, produzido pelo
Auth. kind=learner, actorId/SID/perfil efetivo e authorizationVersion devem casar
com o pedido e a versão do scope. Não construir VerifiedActor nos consumidores a
partir de três UUIDs ou preencher uma família financeira como custódia. FamilyId
vem do perfil atual (legado pode ser null); supportCaseId=null é sustentado pela
recusa de impersonação/desktop no leitor de sessão. Ator acompanha a janela
checkedAt/validUntil; não é autorização reutilizável de guarda, consentimento ou
licença. Negativa não contém ator verificado nem proveniência. Core13/17 passou.
Contrato privado ainda sem consumidor composto atualizado dentro da P1-02,
sem adaptador de resposta antiga ou novo endpoint de compatibilidade.


## Certificado: carga horária, emissor e papéis das assinaturas (30/11/2026)

Subpath novo `@sistemazero/core/course/certificate` (sem dependências; roda no navegador):
`MIN/MAX/DEFAULT_WORKLOAD_HOURS` (1, 200, 1), `isWorkloadHours`, `formatWorkloadHours` ("1 hora" /
"N horas"), `CERTIFICATE_ISSUER` (razão social e CNPJ da Informach, os mesmos do rodapé do funil),
`CERTIFICATE_SIGNATURE_ROLES` (`company`, `instructor`), `signatureCredentialLines`,
`signatureCredentialsIssue` (até 2 linhas, 200 caracteres e 60 por linha: mais que isso a linha passava
por cima da outra assinatura no PDF) e `certificateSignatureCaption` (as linhas
embaixo do nome no PDF). O manifesto de aula confere as assinaturas do bloco de certificado
(`isManifestCertificateSignatures`).

## Fundação da nova fase 1 familiar (29/11/2026)

`/profile-admission` inclui comando estrito de preparação da criação, com fonte
selecionada e declarações separadas de responsabilidade e idade. `/assurance`
define InitialProfileAgeDeclarationSchema: referências/versões/hash e confirmação
sem campo de resultado aprovado. Auth deriva ator/custódia e avalia as políticas
reais; o DTO não concede guarda, idade suficiente, admissão ou produto. A nova base
accepted_creation_declaration em `/family-identity` exige aceite real se ativa.
O recibo de reserva em `/profile-admission` tem conferência checkedAt/validUntil
de até2s; alocação continua durável. Cancelamento usa operação própria e referência
original exatas, com recibo terminal próprio, sem TTL autorizador.

- Contratos aditivos de runtime: `/contracts` (instantes UTC, versões, centavos, operação e erro), `/family-identity` (família, responsáveis, custódia, ator e aferição), `/access-rights` (recurso, concessão e decisão) e `/learning-context` (origem, execução da Jornada e contexto).
- A identidade UUID vem de `/identity`; chaves editoriais de blocos continuam textuais. Não transformar `familyId` em `userId`, nem usar família de rotação de refresh como entidade familiar.
- Família financeira e autoridade por perfil são permissões diferentes. Avatar/quarto são nativos; os schemas rejeitam concessão comercial desses recursos. Permissão por licença ou delegação exige fonte; indisponibilidade permanece distinta de recusa.
- Contextos e execuções recusam revisão da Jornada contraditória com a atribuição. O schema não prova pertença, vigência ou autoridade: o serviço deve consultar a fonte atual e conferir as referências no comando real.
- Os subpaths novos não são reexportados no barrel raiz. Não importar os documentos de proposta em produção. O registro de implementação fica em `docs/implantacao/fase-1/execucao.json`; schemas sozinhos não concluem fluxos de Auth/Members.
- Prova focada: `tests/family-platform-contracts.test.ts`. Tipos, builds e suítes completas ficam no GitHub, conforme regra da frente.
- `/family-identity` também define o cadastro privado parental: mudanças de metadados, versões de cadastro/guarda, pedido idempotente e recibo mínimo. Voz, visibilidade e direitos não entram nesses comandos. O schema de entrada valida edição não vazia; a leitura conserva nomes legados sem truncar. Autoridade atual é conferida no Auth, não concedida pelo DTO. A factory preparada ainda não implica integração da área dos pais.
- Autoedição no estudo usa contratos próprios: somente apelido/telefone, versões de cadastro/autorização e recibo mínimo. O alvo é derivado do JWT pelo Auth; DTO não concede poder nem expõe nome completo/nascimento. O backend está registrado aditivamente; interface e ativação familiar continuam pendentes.
- `/profile-admission` define reserva familiar por fonte para identidade pendente e recibo de provisionamento. Depende de access-rights/family-identity sem import inverso/ciclo. Não é licença, sessão ou prova aceita do navegador. Members revalida fonte/capacidade; Auth deve produzir a custódia real da intenção durável. Não presumir que DTO/recibo conclui a admissão ou concede Jornada.

## A área das instituições, o cartão da criança e o acompanhamento da família (29/11/2026, Famílias e Escolas, lote 19)

Contrato: `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 6.2, 12 e 14.4 (nomes e
assinaturas de lá; o `institutions`, o members, o auth, a borda, o member-shell, a comunidade
adulta e o Kids programam contra eles).
- Arquivo novo `src/institutions/area.ts`, reexportado pelo `index.ts` de
  `@sistemazero/core/institutions`. ⚠️ Importa VALORES do `./index` (`institutionPhrase`,
  `shortPersonName`, `normalizeInvitationEmail` e `assignmentProgressSentence`, que chega pelo
  `export *`) e só os lê dentro das funções; do `./assignments`, da Jornada e dos conjuntos, só
  TIPOS. Sem zod (o Kids e a comunidade importam valores no navegador). O teste lê o arquivo e
  confere os imports. O Biome põe os três `export *` do fim em ordem alfabética (`area` antes de
  `assignments` e `walls`): nenhum dos três lê valor de outro no nível do módulo.
- Quem tem área (regras 90 a 93): `INSTITUTION_AREA_KINDS` (clínica e parceira),
  `INSTITUTION_AREA_ROLES`, `institutionAreaLinks` (um por instituição, a coordenação vence, escola
  e aluno fora), `AREA_MENU` e `areaMenuFor` (`null`, a visita, = o da coordenação). Constantes:
  `STAFF_VISIT_WINDOW_MINUTES` 120, `AREA_CHILDREN_MAX` 200, `AREA_PROGRESS_MAX_GROUPS` 10,
  `AREA_STOP_GAP_MINUTES` 30, `CHILD_PLAN_CACHE_MS` 60 s. `AREA_JOURNEY_LEVELS` é LITERAL (o
  teste compara com `JOURNEY_LEVEL_SLUGS`): mudou a Jornada, mude aqui.
- As vistas (`InstitutionSpaceSummaryView`, `…OverviewView`, `…ChildrenView` nas duas formas,
  `…ChildFileView`, `…ProfessionalsView`, `ChildPlanCardView`, `EnrollmentFollowUpView`) e as
  guardas das leituras do auth e do members (`parseProfileAgesRequest/Response` e
  `parseJourneyLevelsRequest/Response` saíram junto com as rotas no E1a/E1b; a faixa etária agora é
  `ProfileAgeBandsRequestSchema/ResponseSchema` de `age-bands`) e `ageOnDay` (29/02 faz aniversário em 1º/03). `InstitutionEnrollmentView`
  ganhou `endedBy?` (opcional: o serviço antigo não manda).
- Evidências (`@sistemazero/core/lesson-sets`): `parseLessonEvidenceRequest` devolve
  `ParsedLessonEvidenceRequest` (era `Required<LessonEvidenceRequest>`), com `timelineSince` e
  `skillsSince` `null` quando ausentes; os dois só com UM perfil, nunca depois do `until` nem mais
  de 40 dias antes. `parseLessonEvidenceResponse(…, opts)` lê `timeline`/`timelineTruncated` e
  `skills` só com `opts` e só quando vierem (sem `opts`, a resposta é a do lote 18); a linha do
  tempo volta em ordem de tempo e, acima de 200, os 200 mais novos com `timelineTruncated`.
  Acréscimo: `LESSON_EVIDENCE_TIMELINE_KINDS`.
- Frases (sem artigo ou pronome para a criança e o profissional, sem travessão, dia e hora de São
  Paulo): `institutionPhraseLower`, `areaKindNoun`, `areaGreeting`, `relativeDayText`,
  `childSituationText`, `attendedPlanLine` (`detail` vazio = sem segunda linha),
  `professionalRowStatusText`, `attentionText`, `planWeekFacts` (regra 100: uma frase por aula no
  dia em que começou, "parou" = 30 min sem verificar depois de verificação que falhou; o quiz é
  outra frase; a conclusão fecha a história), `planFocusSkills`, `planWeekSummaryText` (semana de
  segunda a domingo) e o nome do arquivo, `childPlanLessonStates`, `childPlanCardTexts`,
  `followUpTexts` e as fixas `AREA_TEXTS`, `FOLLOW_UP_TEXTS`, `CHILD_PLAN_TEXTS` (`as const`: as
  chaves têm tipo). As únicas frases com "ele"/"ela" falam do plano ou da família (o teste lista).
- Acréscimos ao contrato: `isInstitutionAreaRole`, `AreaJourneyLevel`, `areaClockText` ("14h05"),
  `areaVisitText` (a faixa da visita), `followUpCardTexts` ("Quem acompanha"), `familyPlanTexts`
  (o bloco da aba Progresso), `enrollmentEndedByInstitutionText` e, em `followUpTexts`,
  `seesTitle`/`doesNotSeeTitle`. O nome curto que fecha a frase não ganha ponto dobrado.
- Testes: `tests/institution-area.test.ts` e o bloco do lote 19 em `tests/lesson-sets.test.ts`.

## Conjuntos de aulas e o motor de tarefa e plano (29/11/2026, Famílias e Escolas, lote 18)

Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2 a 5, 12 e 14.3 (nomes e
assinaturas de lá; o members, o `institutions`, a borda e o Admin programam contra eles).
- Subpath novo **`@sistemazero/core/lesson-sets`** (registrado no `package.json`). ⚠️ Sem zod: o
  Admin importa VALORES no navegador. Só `../skills` e o TIPO `LessonSection` de `../learning` (o
  teste lê o arquivo). `LESSON_SET_STATUSES` vira CHECK no members (o publicado se lê "Em uso").
  `parseLessonSetInput` (sobrecarga por modo; frases em `LESSON_SET_INPUT_ISSUES`; nome contado
  como o `char_length`), `lessonSetStatusTransitionIssue` (o mesmo estado devolve `null`),
  `lessonSetSuggestedTitle` (sempre cabe em 120), `lessonSetSkills` (partes e objetivos; empate
  pela ordem de `SKILL_IDS`), `lessonSetSummary`, `lessonSetIssueText` e, acréscimos,
  `lessonSetIssuesFor`, `lessonSetUsable`, `lessonSetLessonLabel`, `LESSON_SET_ADMIN_TEXTS` (12.1)
  e `LESSON_SET_STATE_ISSUES`.
- Evidências: `parseLessonEvidenceRequest` (uuids minúsculos, sem repetir, tetos 12 e 60; `until`
  ausente ou no futuro = agora, só ISO com fuso) e `parseLessonEvidenceResponse`, a guarda do
  `institutions`: perfil ou aula não pedidos, repetidos ou faltando = `null`; fora de ordem volta na
  ordem pedida; remonta campo a campo (campo a mais nunca passa adiante).
- `src/institutions/assignments.ts`, reexportado no FIM do `index.ts` junto do `walls.ts`. ⚠️ Só
  importa TIPOS do `./index`. Listas que viram CHECK no `institutions`: `ASSIGNMENT_KINDS`,
  `_STATUSES`, `_END_REASONS` e, acréscimos, `_OPEN_STATUSES` (o único do plano aberto) e
  `ASSIGNMENT_LIST_STATES` (o `?state=`).
- Datas (regra 81): `assignmentDayStart` = 00:00 de São Paulo do dia; `assignmentDueAt` = 00:00 do
  dia SEGUINTE (exclusivo); acréscimos `assignmentDueDay` (o dia que a tela mostra) e
  `assignmentReviewDue`; `assignmentWeekStart` = segunda 00:00 de São Paulo.
- Réguas: `parseAssignmentInput` (frases da 12.3 em `ASSIGNMENT_INPUT_ISSUES`; o plano é de UMA
  criança também no rascunho, porque o banco guarda `plan_profile_id`; os campos do plano numa
  tarefa são ignorados; a nota sem a grade devolve `ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE`, que o
  serviço compara por igualdade para o 409), `parseAssignmentPatch` (a tabela da 4.6, `state: true`
  com `ASSIGNMENT_STATE_ISSUES`; acréscimo `ctx.currentStartsAt` para comparar a entrega com o
  começo guardado do rascunho) e, acréscimo, `assignmentPassCheck` (passar o rascunho: o começo
  nunca antes de agora).
- Fatos (regras 76, 77, 82 e 85): `assignmentRecipientFacts` só conta aula do RETRATO que a
  evidência traz `available`; data depois de `until` é ignorada; `lessonsDoneAt` e
  `objectivesMetAt` só com o fato verdadeiro; `currentLessonId` = a primeira sem conclusão ou com
  objetivo obrigatório por cumprir; `quizBestScore` inteiro (quiz sem tentativa vale 0).
  `assignmentGrade` conta em inteiros (4,85 dá 4,9). `assignmentSituation`, `assignmentSituationText`,
  `assignmentProgressSentence` (no plano sem aula no ar, "deste plano combinado") e o acréscimo
  `assignmentDone` (o `done` das listas).
- Resultado e atraso (acréscimos, regras 83 e 84): `assignmentResultFromFacts` (o que o ciclo grava,
  com a nota), `assignmentLateUntil` (o prazo + 30 dias civis, exclusivo), `assignmentLateWindowOpen`
  e `assignmentLateResult` (atualiza contagens, "fez", "cumpriu" e as datas; "no prazo", "já tinha
  feito", a nota e o corte ficam).
- `restrictAssignmentSummary`: conjunto e curso com id e nome vazios (o tipo pede o campo), sem
  aulas, objetivo, ritmo, revisão, habilidades, resultado, fechamento e `done`.
- ⚠️ `saoPauloMidnight` LANÇA no dia em que a meia-noite não existe (início do horário de verão, como
  em 4/11/2018). Hoje São Paulo não tem horário de verão; se voltar, o `assignmentDueAt` da véspera
  do início lança.
- Testes: `tests/lesson-sets.test.ts` e `tests/institution-assignments.test.ts`.

## O mural de cada instituição (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 2, 3, 13 e 15.3 (nomes e
assinaturas de lá; o hub, o `institutions`, a borda, o member-shell, o Kids, o `studio` e o Admin
programam contra eles).
- Arquivo novo `src/institutions/walls.ts`, reexportado no FIM do `index.ts` de
  `@sistemazero/core/institutions`. ⚠️ Ele importa VALORES do `./index` (ciclo, como o
  `learning/legacy-layout.ts`): nada de lá pode ser lido no nível do módulo, só dentro das funções
  (as constantes do `walls.ts` são literais). O subpath roda no navegador: o teste confere que o
  arquivo só importa `./index` e `../creations/community-access` (sem zod).
- Vocabulário que vira CHECK no hub: `WALL_KINDS` (`criadores|instituicao`), `WALL_SEGMENTS` (com
  `WALL_SEGMENT_LABELS`) e, acréscimos ao contrato, `INSTITUTION_WALL_STATUSES` (sem `preparando`)
  e `WALL_MODERATION_SOURCES` (`equipe|instituicao`). Valor novo exige migration lá.
- `wallSegmentOfGrade` (regra adotada 4) LANÇA `RangeError` com ano ausente ou fora do
  vocabulário: o vínculo sem ano não tem segmento (regra adotada 60) e quem chama confere o `g`.
- Slug: `institutionWallSlug` (`mural-<uuid>` minúsculo; id que não é uuid LANÇA),
  `parseInstitutionWallSlug` (só a forma canônica: `MURAL-…` ou o uuid em maiúsculas = `null`) e
  `isKidsWallSlug` (Criadores Kids ou instituição). `CREATORS_WALL_SLUG` = `CREATOR_SHOWCASE_SLUGS.kids`.
- `INSTITUTION_WALL_STAFF_ROLES` (o profissional nunca), o interruptor só na clínica
  (`institutionMuralDefaultOn`, `institutionMuralToggleable`, `isMuralToggleRole`) e
  `institutionWallChannels` (escola: três segmentos; clínica e parceira: `parede`).
- `parseInstitutionWallSyncInput`: o corpo do `PUT /hub/internal/institution-walls/:id`. Recusa
  participante repetido (também em maiúsculas), acima de `MAX_WALL_PARTICIPANTS` (1000), versão que
  não é inteiro positivo, tipo ou situação fora do vocabulário; devolve o nome normalizado e os
  uuids minúsculos; fora da clínica a lista sai vazia; campo desconhecido é ignorado.
- `defaultWallSlug` (regra adotada 63): só os murais com `canPublish`; o do post de agora, senão os
  Criadores, senão escola, projeto e clínica.
- Frases (sem artigo ou pronome para a criança, sem travessão; instituição por `institutionPhrase`):
  `wallName`, `wallNavLabel` ("Mural · <nome>" com dois do mesmo tipo), `wallGradeLabel`,
  `wallSubtitle`, `wallShareAudience`, `wallAuthorLine`, `wallCareTexts`, `wallRemovedByPhrase`,
  `muralConsentTexts`, `muralAdminTexts`, os recados `WALL_*_MESSAGE` e, acréscimos,
  `WALL_EMPTY_PUBLISH_HINT` (o "ele" é o jogo) e `MURAL_PENDING_SYNC_MESSAGE`. `isNewWallPost`:
  menos de 7 dias (7 dias exatos já não é novo).
- `InstitutionEnrollmentView.mural?: EnrollmentMuralView | null` (opcional: o serviço antigo não
  manda; `null` fora da inscrição `confirmada` de clínica). O `index.ts` só importa o TIPO do `walls.ts`.
- `@sistemazero/core/parent-controls`: `CLUBE_OFF_BY_PARENT_MESSAGE` (a tela neutra do Clube).
- Teste: `tests/institution-walls.test.ts`.

## O plano de cortesia e a contagem das famílias pagantes (29/11/2026, Famílias e Escolas, lote 16)

Contrato: `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seções 2, 3, 10 e 12.3 (nomes e
assinaturas de lá; o `institutions`, o members, o funil, o Admin, o member-shell e o Kids programam
contra eles).
- `@sistemazero/core/time`: `saoPauloMidnight(AAAA-MM-DD)` (00:00 de São Paulo pela base de fusos;
  dia que não é data LANÇA `RangeError`).
- `@sistemazero/core/family-tier`: o `sourceId` de cada mês da cortesia
  (`institution:<instituição>:cortesia:<cortesia>:<AAAA-MM>`, 102 caracteres:
  `INSTITUTION_COURTESY_SOURCE_PATTERN`, `institutionCourtesySourceId`, que LANÇA com id ou mês
  torto, e `parseInstitutionCourtesySourceId`); `INSTITUTION_ENTITLEMENT_ORIGINS` e
  `institutionEntitlementOrigin` (a `origin` que o `/members/commerce/access` expõe; o lote 29
  distingue a vaga da escola por ela); `isPaidCodePlanEntitlement` (a régua 2.1 da família pagante
  pelo código: `payment`/`subscription`, slug do plano em texto, sem `institution:`). ⚠️ Espelho
  SQL na rota `code-plan-payers` do members: mudou aqui, mude lá. `activeFamilyPlan` aceita
  `origin`: matrícula de instituição sem oferta nunca é a Comunidade manual (a cortesia conta pelo
  SKU da oferta).
- `@sistemazero/core/family-plan` (continua sem zod e sem `../commerce`): `FamilyPlanAccessItem.origin`
  e o `manual` com `courtesy?: { accessUntil }`. `resolveFamilyPlanCurrent` tira a cortesia
  (`origin: 'institution-courtesy'`) dos planos pagos sem ler a oferta; plano pago vence, a
  Comunidade manual vence a cortesia, senão `{state: 'manual', sku: 'plano-familia-codigo',
  courtesy: {accessUntil: maior validade}}`. Cortesia sem validade, quando decide, = `unknown`.
  Item `institution` é ignorado. Revisão: `courtesyPlanEnding(current, now)` = a cortesia que não
  renovou (o dia de São Paulo de hoje ≥ o último dia do mês liberado, tirado da validade; a
  renovação dos últimos 5 dias já teria movido a validade para o mês seguinte). Daí até vencer, o
  `planTargetQuote` cota como `none` (`purchase`, com a elegibilidade ao código ainda exigida): o
  e-mail de fim manda a família à tela Planos, e sem isso ela perdia o acesso antes de poder
  comprar. `COURTESY_GRACE_DAYS` nasce no `family-tier` (o `family-plan` lê) e o `institutions` a
  reexporta.
- `@sistemazero/core/institutions`: `ENROLLMENT_PLAN_SOURCES` ganhou `cortesia` (o CHECK do serviço
  muda: migration lá) e nasceu `FUNNEL_ENROLLMENT_PLAN_SOURCES` (o
  `ConfirmInstitutionEnrollmentInput.planSource` ficou com ele: a cortesia nunca vem do funil). As
  constantes (`COURTESY_PAYERS_PER_SLOT` 20, `_MAX_SLOTS` 50, `_RENEWAL_WINDOW_DAYS` 5,
  `_GRACE_DAYS` 2, `_INVITE_TTL_DAYS` 30), as listas que viram CHECK no `institutions`
  (`COURTESY_STATUSES`, `_OPEN_STATUSES`, `_END_REASONS`, `_INDICATED_VIA`, `_GRANT_STATUSES`) e
  `COURTESY_STAFF_ROLES`. Réguas: `courtesySlots` (`min(floor(n/20), 50)`), o mês e a validade
  (`courtesyMonthOf`, `courtesyLastDay`, `courtesyAccessUntil` = 00:00 de São Paulo do dia 3 do mês
  seguinte, `courtesyRenewalWindowOpen`), `attributeCodePlanPayers` (cada conta para UMA
  instituição: onde pagou, senão a inscrição elegível mais antiga) e `courtesyRenewalDecision` (o
  JSDoc lista a ordem; motivos `parada`, `instituicao`, `inscricao`, `contagem`, também em
  `courtesyNoRenewalReason`, o `renews` das views). Nada encerra antes da validade.
  ⚠️ Acréscimo ao contrato: `InstitutionCourtesyItemView.rank` (a posição entre as ativas; `null`
  fora da `ativa`), porque `courtesyItemSentence(item, COURTESY_PAYERS_PER_SLOT)` escreve
  "enquanto houver <20·k>" e a vista não dava o k.
- Frases (sem artigo ou pronome para a criança, sem travessão): `courtesyDayLabel` (dia civil ou
  instante lido em São Paulo, `3 de dezembro`, `1º de dezembro`; serve ao e-mail de fim),
  `courtesyCountSentence` (a contagem e o dia), `COURTESY_COUNT_FOOTNOTE` e `courtesyItemSentence`.
- Testes: `tests/institutions-courtesy.test.ts`, blocos do lote 16 em `tests/family-tier.test.ts` e
  `tests/family-plan.test.ts`, e `src/time/sao-paulo.test.ts`.

## Conta e Planos: o estado do plano, o crédito e a régua da troca (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 3, 8.1 e 11.3 (nomes e
assinaturas de lá; o funil, o member-shell e o Kids programam contra eles).
- Subpath novo **`@sistemazero/core/family-plan`** (registrado no `package.json`). ⚠️ SEM zod e sem
  importar `../commerce`: o navegador importa VALORES dele (só `../family-tier` e `../time`; o teste
  lê o arquivo e confere). Por isso `MAX_EXTRA_PROFILES_PER_ACCOUNT` (3) nasce aqui e o
  `@sistemazero/core/commerce` o REEXPORTA (o contrato escrevia o contrário).
- Constantes (`PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS` 300, `PLAN_CHANGE_RENEWAL_MARGIN_DAYS` 2,
  `CODE_PLAN_EARLY_RENEWAL_DAYS` 30, `PLAN_CHANGE_REMINDER_AFTER_DAYS` 2,
  `PLAN_CHANGE_EXPIRES_AFTER_DAYS` 30, `EXTRA_PROFILE_OFFER_SLUG`), `isExtraProfileOffer` (SKU
  `perfil-extra`), `familyPlanRank` (código 1, Comunidade 2), as listas que viram CHECK no funil
  (`PLAN_CHANGE_STATUSES`, `_OPEN_STATUSES`, `OLD_PLAN_CANCEL_STATES`, `PLAN_TARGET_MODES`,
  `PLAN_TARGET_REASONS`: valor novo exige migration lá) e os tipos (`FamilyPlanOfferSummary`,
  `FamilyPlanCurrent`, `PlanTargetQuote`, `PlanChangeView`, `FamilyPlanOptionsView`,
  `FamilyPlanCheckoutChange` e, acréscimo, `FamilyPlanAccessItem` e `FamilyPlanSubscriptionFacts`,
  os itens e as assinaturas que `resolveFamilyPlanCurrent` lê).
- **`planChangeCredit`**: dias de São Paulo, `⌈pago × faltam ÷ total⌉` (total ≥ 1, faltam ≥ 0),
  nunca acima do pago; período ou valor inválido LANÇA `RangeError` (não se inventa crédito).
- **`planTargetQuote`**: a régua da 3.4, a primeira linha que casa decide (o JSDoc lista as 11). O
  dia do fim é o do `paidUntil` e nunca fica no passado (a carência vira hoje). Ordem e intervalo
  iguais, ou intervalo desconhecido: lado seguro, `scheduled` (`downgrade`). Em `not-yet`, o
  `availableOn` leva o dia em que a renovação abre. ⚠️ A anual da Comunidade aceita cartão e Pix: a
  cotação da oferta como vem do catálogo é a do CARTÃO; a do Pix é a mesma oferta com
  `paymentMethods: ['pix']` (alvo pago adiantado = `one_time` ou sem `card`).
- **`resolveFamilyPlanCurrent`**: presente não conta; plano PAGO vence o manual (sem oferta e
  `all_kids_courses`); vence a assinatura renovando, depois o que termina mais tarde (empate: o plano
  maior). `overdue` = `ACTIVE` com o período pago terminado num dia ANTERIOR ao de hoje (no dia da
  renovação a cobrança pode estar a caminho). `busy` = operação pendente, cancelamento sem confirmar
  e, do lado seguro, status fora de `ACTIVE`/`CANCELED`/`EXPIRED`. Sem `paidPeriod`, o `paidUntil` é a
  validade da matrícula (com a carência) e a troca na hora sai `period-unknown`. Leitura incompleta
  (mapa de SKUs nulo, oferta não lida, resumo ausente, assinatura sem resposta, avulsa sem validade)
  = `unknown`.
- `@sistemazero/core/commerce`: origens `{kind: 'family-plan', offerRef, changeId?}` e
  `{kind: 'extra-profile', slot}` (1 a 3). ⚠️ Os ramos por origem precisam dos casos (funil
  `commerceOriginKey` e `store.recover`, member-shell `originConfig` e `placeFor`: o último ramo do
  `originConfig` lê `origin.offerRef` e não compila sem o ramo do `extra-profile`).
- `@sistemazero/core/institutions`: `InstitutionEnrollmentView.institutionSellsCodePlan` (obrigatório:
  o serviço preenche no `list` e no `get`), `CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES` e
  `CodePlanEligibilityView` (a rota interna da elegibilidade).
- Testes: `tests/family-plan.test.ts` (cada linha da régua e a ordem, o crédito e a virada da
  meia-noite, o estado) e os casos das origens em `src/commerce/commerce.test.ts`.

## O código da instituição e a inscrição da família (29/11/2026, Famílias e Escolas, lote 14)

Contrato: `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seção 9.3 (nomes e assinaturas
de lá; o serviço `institutions`, o funil, o member-shell e o Kids programam contra eles).
- `@sistemazero/core/institutions` (só acréscimos no fim): `institutionSellsCodePlan` (em uso e com
  `codigo`), `INSTITUTION_CODE_PUBLIC_STATES` e `institutionCodePublicState` (preparando, pausada e
  encerrada pela situação; em uso sem `codigo` = `sem-plano`; senão `disponivel`),
  `institutionCodeStateMessage` (as frases da 7.3), `InstitutionCodePublicView` (`kind:
  'instituicao'`; o lote 28 acrescenta `'bilhete'`), as listas da inscrição
  (`INSTITUTION_ENROLLMENT_STATUSES`, `_OPEN_STATUSES`, `_ENDED_BY`, `ENROLLMENT_PLAN_SOURCES`,
  `ENROLLMENT_CONFIRM_OUTCOMES`, que viram CHECK no banco do serviço), as views e os corpos
  (`InstitutionEnrollmentView`, `...OptionsView`, `CreateInstitutionEnrollmentInput`,
  `...CheckView`, `ConfirmInstitutionEnrollmentInput`, `...ConfirmView`).
- **Texto:** `institutionPhrase(nome, 'sujeito' | 'de' | 'em')` põe o artigo pela PRIMEIRA palavra
  (sem acento, minúscula) numa tabela curta (clínica, escola… feminino; colégio, projeto…
  masculino); fora dela, sem artigo. `enrollmentAuthorization` monta a caixa e o texto da
  autorização (com profissional, com a equipe, ou o da escola) e roda NO SERVIDOR.
  ⚠️ Nenhuma frase usa artigo ou pronome para a criança ou o profissional (o teste varre).
  Mudou o texto? Suba `ENROLLMENT_AUTHORIZATION_VERSION` (`inscricao-2026-12-v1`): a inscrição grava
  versão e texto, e o serviço recusa a versão antiga.
- `shortPersonName` (`Camila Souza Lima` → `Camila L.`), `normalizeChildName` (NFC, aparado, sem
  caractere de controle, de 3 a 60: a MESMA régua do `PROFILE_NAME` do auth, que a rota interna de
  criar o perfil também usa; recusa em `CHILD_NAME_ISSUE`) e `childBirthDateIssue(valor, agora)` (a
  régua do auth: data real, não futura, menos de 18 anos pelo dia civil de São Paulo; `null` = ok).
  Mudou o teto do nome no auth? Mude `CHILD_NAME_MAX` junto.
- `@sistemazero/core/family-tier`: `CODE_PLAN_DEFAULT_OFFER_SLUG` (`plano-familia-codigo-mensal`),
  `FamilyPlanProductSku` e `isFamilyPlanProductSku`, `isCodePlanOffer(oferta)` (SKU do produto ou
  slug) e `activeFamilyPlan(itens, skusDasOfertas)` → `none | active(sku) | unknown`: presente não
  conta, a Comunidade vence o plano pelo código, e sem plano achado com oferta não lida (ou o mapa
  `null`) é `unknown` (quem decide nunca libera no escuro). Acerto da revisão: o item aceita
  `accessType?`, e a matrícula sem oferta (concedida à mão) com `accessType: 'all_kids_courses'`
  conta como a Comunidade. ⚠️ No lote 29 as vagas pagas pela escola (`sourceId` `institution:`,
  manual e `all_kids_courses`) precisam ficar de fora (o `/commerce/access` terá de expor a origem).
- `@sistemazero/core/commerce`: origem `{kind: 'institution-enrollment', enrollmentId}` (uuid). ⚠️
  Os `switch` na origem precisam do caso (funil `commerceOriginKey`, member-shell `originConfig`).
- `@sistemazero/core/skills`: `PARENT_ENTRY_COURSE` (`{courseSlug, courseTitle}` do curso para pais
  de entrada, o mesmo das dicas do Mapa), lido pela tela "pronto" (B4).
- Testes: `tests/institutions-enrollments.test.ts`, blocos do lote 14 em `tests/family-tier.test.ts`
  e `tests/skills.test.ts`, e o caso da origem em `src/commerce/commerce.test.ts`.

## Catálogo e compra: grupo de planos, perfil extra e meio de pagamento (29/11/2026, Famílias e Escolas, lote 13)

- `@sistemazero/core/family-tier`: `EXTRA_PROFILE_PRODUCT_SKU` (`perfil-extra`) e
  `FAMILY_TIER_NEUTRAL_PRODUCT_SKUS`: o perfil extra é NEUTRO na régua (sozinho dá `NONE`, junto do
  plano pelo código continua `plano-pelo-codigo`; não abre Arquipélago, ranking nem Mural). O
  espelho SQL do members exclui os mesmos SKUs. O GRUPO de planos mora aqui, uma vez só:
  `FAMILY_PLAN_GROUP` (`plano-da-familia`), `FAMILY_PLAN_PRODUCT_SKUS` (`comunidade-dos-criadores`
  e `plano-familia-codigo`; o perfil extra fica fora) e `familyPlanGroupOf(sku)` (o grupo ou
  `null`). Funil e member-shell travam por ele ("nunca dois planos"); trocar de plano é do lote 15.
- `@sistemazero/core/commerce`: `OFFER_PAYMENT_METHODS` (`pix|card|boleto`),
  `isOfferPaymentMethodList` (1 a 3, sem repetir, só conhecidos) e `offerAllowsPaymentMethod(lista,
  meio)` (lista ausente = todos). `CommerceCatalogOfferSchema.content` ganhou `paymentMethods?` (sem
  repetir, pela mesma `isOfferPaymentMethodList`) e `extraProfiles?` (1 a `OFFER_MAX_EXTRA_PROFILES`
  = 10, o teto que o catálogo também usa). ⚠️ O navegador não importa VALOR deste subpath (o `commerce-copy` do member-shell
  repete a régua só com tipos, para o zod não ir ao bundle).
- Testes: `tests/family-tier.test.ts` (bloco do lote 13) e `tests/commerce-payment-methods.test.ts`.

## O degrau da família (29/11/2026, Famílias e Escolas, lote 12)

Subpath novo `@sistemazero/core/family-tier` (registrado no `package.json`): a régua PURA do
degrau da CONTA a partir das matrículas ATIVAS (quem chama filtra status e validade).
- Constantes: `INSTITUTION_SOURCE_PREFIX = 'institution:'` (o `sourceId` que os lotes 16 e 29
  gravam, `institution:<id>:...`) e `CODE_PLAN_PRODUCT_SKU = 'plano-familia-codigo'` (o SKU que o
  lote 13 dá ao produto do plano pelo código). ⚠️ O plano é um combo e cada componente leva o SKU
  DELE no snapshot; o que marca o plano em todas as matrículas é a oferta: slug igual ao SKU ou
  começando por `CODE_PLAN_OFFER_SLUG_PREFIX` (`plano-familia-codigo-mensal`, `-6-meses`).
- `familyTierOrigin` (`instituicao`, `plano-pelo-codigo`, `neutra` = as visitas ao Mural de
  `FAMILY_TIER_NEUTRAL_COMMUNITY_REFS`, ou `outra`), `resolveFamilyTier` → `FAMILY_TIERS`
  (`nenhum`, `instituicao`, `plano-pelo-codigo`, `completo`; vale o maior, sem somar),
  `isFullPlanTier` (só `instituicao` e `plano-pelo-codigo` fecham) e `familyTierView`
  (`{familyTier, fullPlan}`, o formato das respostas internas do Members).
- ⚠️ Trava NEGATIVA: qualquer matrícula ativa `outra` mantém tudo como antes. A coorte do ranking
  repete a régua em SQL (`members/.../gamification.repository.ts`, `countsAsOtherEntitlement`): mudou
  aqui, mude lá. As constantes não podem ter curinga de LIKE (o teste confere).
- Teste: `tests/family-tier.test.ts`.

## Convites e pessoas da instituição (28/11/2026, Famílias e Escolas, lote 11)

`@sistemazero/core/institutions` ganhou os tipos do contrato do lote 11
(`docs/familias-e-escolas/contratos/lote-11-api.md`), lidos pelo serviço `institutions`, pelo Admin
e pela página do convite na comunidade adulta: `INSTITUTION_PERSON_STATUSES` (`pending`,
`expired`, `active`, `ended`, `revoked`, com `INSTITUTION_PERSON_STATUS_LABELS`),
`InstitutionPersonView`, `INVITATION_PUBLIC_STATES` (`valid`, `expired`, `used`, `revoked` e, desde
os acertos da revisão, `ended` e `unavailable`), `institutionReceivesPeople` (só `preparando` e
`em_uso` recebem pessoas),
`InvitationPublicView`, `InvitationAcceptedView`, `INSTITUTION_INVITATION_TTL_DAYS = 14`,
`normalizeInvitationEmail` (NFC, aparado e minúsculo; `null` quando não parece e-mail ou passa de
254) e
`maskInvitationEmail` (a dica `pa***@exemplo.com.br`: duas letras do nome, uma quando ele é curto, e
o domínio inteiro). Só acréscimos no fim do arquivo. Teste: `tests/institutions-invitations.test.ts`.

## Vínculos com a instituição (28/11/2026, Famílias e Escolas, lote 10)

`@sistemazero/core/institutions` ganhou o vocabulário do vínculo (que mora no auth, vira a claim
`inst` do token e o cabeçalho `x-auth-institutions` da borda): `INSTITUTION_LINK_ROLES` (os papéis
da equipe + `aluno`, com rótulos e `linkRolesFor(kind)`), `INSTITUTION_GRADES` (`ef1`…`ef9`,
`em1`…`em3`, com rótulos; só no aluno), `INSTITUTION_LINK_STATUSES` (`pending` = aluno antes do
bilhete, `active`, `ended`), o tipo `InstitutionLinkClaim {i, k, r, g?}` (nomes curtos: viaja no
token), `MAX_INSTITUTION_LINK_CLAIMS = 10`, `INSTITUTION_LINKS_HEADER` e as funções puras
`parseInstitutionLinkClaims` (recusa o que não é lista, descarta a entrada fora do formato, junta a
repetida por instituição e papel, corta em 10; nunca lança), `formatInstitutionLinksHeader`
(`id:tipo:papel[:ano]` por vírgula) e `parseInstitutionLinksHeader` (tolerante). ⚠️ Os ids viram
CHECK no banco do auth (gerados destas listas): valor novo exige migration lá. Teste:
`tests/institutions.test.ts`.

## O Mapa de habilidades para a família (28/11/2026, Famílias e Escolas, lote 6)

`@sistemazero/core/skills` ganhou, em cada habilidade, a dica "Como apoiar" (`support`, sem
pronome) e a aula do curso para pais que trata do assunto (`parentLesson`: slug e título do curso,
número e título da aula), a vista `ChildSkillsView` (semana, mês e `SkillHighlight`) e as frases
(`sortSkillCounts`, `skillPhrase`, `skillPracticeText`, `skillTimesLabel`, `skillHighlightSentence`,
que usa o NOME da criança, nunca pronome). Teste: `tests/skills.test.ts`.

## Habilidades e a marcação nas aulas (28/11/2026, Famílias e Escolas, lote 5)

`@sistemazero/core/skills`: a lista ÚNICA das seis habilidades do Mapa (`SKILL_IDS`: `planejar`,
`dividir`, `passos`, `testar`, `persistir`, `criar`; ids que nunca mudam), cada uma com as três
faces e os códigos da BNCC Computação (`SKILLS`; Planejar e Persistir sem código), `isSkillList`
(de 1 a 6, sem repetir) e `SKILL_LIST_ISSUE`. A marcação `skills?` é opcional na parte
(`LessonSection`), no objetivo (JavaScript e o esquema estrito do Python) e na questão do quiz
(`ManifestQuiz`), conferida por `validateLessonSections`, `isLearningManifest`, `isSectionCompletion`
e `isManifestQuiz`; a exportação do manifesto leva a da parte (objetivos e questões viajam inteiros).
A view do aluno nunca leva o campo (as projeções são campo a campo). Teste:
`src/learning/skills-marking.test.ts` e `tests/skills.test.ts`.

## Bloco de aula do Molda (29/11/2026)

`learning/molda-block.ts`: `MoldaLessonBlock`, `moldaLessonBlockIssue` (forma inteira, chaves
desconhecidas recusadas, vaga com exploração recusada), `MOLDA_LESSON_TEMPLATE_IDS`,
`MOLDA_LESSON_TOOL_TIERS` e `MOLDA_LESSON_MAX_TRIANGLES` (CÓPIAS do Molda; o
`packages/molda/src/lesson/core-conformance.test.ts` confere). Entrou no manifesto
(`isManifestContent`), no espaço de trabalho da seção, no "envio em dia"
(`SubmissionWorkspaceKind`), nos requisitos (`MOLDA_GATE_NOT_SUBMITTED`, `moldaState`), no layout
legado e no `CHILD_ONLY_BLOCK_KINDS`. Vagas: `MoldaArtSlot`/`moldaArtSlotIssue`, a variante `molda`
de `ArtSlotCourseBlock`, `modelNames?` no Estúdio e as chaves novas `replace-model:<jogo>:<vaga>`
(as antigas não mudaram). `moldaContentFingerprint` (subpath próprio `@sistemazero/core/creations/molda-content-fingerprint`; `v1:`, sem id/nome/datas/`thumb`, só
`formatVersion: 2`; `null` quando os `pixels` das camadas não são texto, o documento em memória
passado no lugar do `sceneToJson`) e `CreationStorageTool` `lesson-molda`.
⚠️ Review de 29/11/2026: a vaga em modo `add` colide com QUALQUER material de mesmo nome do jogo
que a importa (`addCollision`): Molda contra `imageNames` também, Pinta contra `modelNames` também,
porque o `applyLessonArt` do member-shell procura o material pelo nome em todos os tipos e pula
calado o tipo diferente. A chave segue `add-collision:<jogo>:<vaga>`; a frase nomeia o tipo do
material que existe (e só oferece "trocar a imagem" ao desenho). Áudio, fonte e outros tipos do
Estúdio ainda não entram na conta (o curso só cruza os nomes de imagem e de modelo 3D).

## `collectionMemory`: a memória gravada dentro de uma guarda do encontro (26/11/2026)

Caso real do Jardim Secreto em produção: a criança guardou `temRegador = verdadeiro` dentro de
`Se temRegador = falso` no encontro com o regador (pega uma vez só), e o objetivo "lembrar" reprovava
sempre. `evaluatesCollectionMemory` (`learning/collection-memory.ts`) agora procura a gravação também
nos ramos de `if` do corpo do encontro com o item (até 4 níveis) que podem rodar com a memória ainda
FALSA: `condition(cond, nome, false, constantes)` escolhe o ramo (verdadeiro → então, falso → senão,
desconhecido → os dois). Não contam: `Se falso`, a variável que nunca muda, um `Se temRegador` (só
abre depois de pegar) e o senão de uma guarda verdadeira; a gravação continua presa ao encontro com o
item. Testes: `collection-memory.test.ts` (bloco "memória gravada dentro de uma guarda") e
`docs/aulas-interativas-tecnico/qa/jardim-secreto.test.ts` ("lembrar" com a guarda, 2D e 3D).
Chega às aulas com o deploy do members (avaliador do servidor) e dos apps que avaliam no cliente.

## Modo construção da Morada: o motor compartilhado (26/11/2026)

`morada/build.ts` (exportado por `@sistemazero/core/morada` e, para o jogo, pelo
`@sistemazero/avatar-quarto/morada/catalog`) decide ONDE uma peça cai, para o quarto da plataforma
e para o Arquipélago. Puro: recebe a casa e devolve a instância. Proposta aprovada: artifact
"Modo construção" (https://claude.ai/artifact/JumYepv6zU68fEo8843m8t).

- **Vãos pelas colisões** (`moradaWallOpenings`): o catálogo não tem medida de abertura; o vão é o
  intervalo entre as colunas da altura toda, com o peitoril dando o chão e a verga o alto (sem
  peitoril = porta). ⭐ **O par janela ↔ vão é o da ARTE** (`encaixes.generated.ts`, gerado por
  `scripts/morada/encaixes.ts` do `vao` de cada janela, porta e encaixe; `--check` confere):
  `moradaAuthoredOpening`, e `moradaOpeningFits` aceita qualquer abertura do MESMO tamanho da que a
  arte desenhou. A moldura passa do vão de propósito (óculo 0,9 m no vão de 0,6 m; janela quadrada
  de Natal 1,5 m no de 1,2 m): a régua só de tamanho errava 37 dos 88 pares (óculo no vão em arco,
  porta em arco na passagem, a de Natal sem parede). A régua do tamanho fica para peça sem `vao`;
  `moradaOpeningWallsFor` põe a parede da arte primeiro (a porta usa a de 2 m: um trecho a menos).
- **`moradaPlace(house, pieceId, ponto, {rotation, base, roomId})`** → `{instance, replace?, valid,
  reason?, wallId?}`: janela e porta grudam na face da parede mais perto (até
  `MORADA_WALL_REACH`), viradas como ela; num vão que serve entram nele; numa parede lisa o trecho
  troca pela parede com o vão do tamanho (`replace`), completado com paredes lisas e com as cores e
  materiais do trecho; o que vai na parede gruda na face de dentro; o de chão anda pela grade de
  0,5 m pelo CENTRO da caixa e não ocupa outra peça (tapete não bate). `reason` é a frase curta para
  a criança. `applyMoradaPlacement` grava. `roomId` (padrão o da base ou `house.roomId`) serve ao
  Arquipélago, que edita a casa inteira.
- **`moradaRemove(house, id)`**: tira a peça e o que está apoiado nela; JANELA que sai fecha o vão
  (o trecho volta a parede lisa, com as cores) quando nenhuma outra peça usa o trecho e o trecho só
  tem vão de janela. ⚠️ Porta que sai DEIXA a passagem aberta (revisão de 26/11/2026: fechar o vão
  da porta trancava o quarto, e o jogo recusava o acesso). Peça do quintal (sem `roomId`) não fecha
  nada.
- **Revisão de 26/11/2026 (full review do modo construção):**
  - a troca de trecho (`replace`) só acontece numa parede LISA: trecho que já tem abertura recusa
    com "Este trecho de parede já tem uma abertura. Leve até uma parede lisa." (antes a porta ou o
    arco do trecho virava parede com janela e o quarto podia ficar sem saída);
  - MOVER janela (`base` com id que já está na casa) fecha o vão de onde ela saiu (`closeOldOpening`,
    só vão de janela; no mesmo trecho ou no mesmo vão nada muda), senão ficava o buraco antigo;
  - `moradaRemoveProblem(house, id)`: tirar a ÚLTIMA parede com passagem (vão de porta) devolve
    "Esta é a passagem do quarto. Deixe pelo menos uma porta." (o quarto recusa no cliente). ⚠️ A
    regra de acesso do jogo (`moradaAccess` do Arquipélago, pela grade) continua só no jogo: levar
    para o core/servidor custaria CPU por gravação e recusaria casas já guardadas sem saída;
  - **`moradaBoundaryMargin(piece)`** é a folga da borda ÚNICA: `validateMoradaHouse`,
    `moradaInsideRoom` e o `moradaFitsRoom` do member-shell usam a mesma (antes cada um tinha a sua
    e a janela de Natal ficava verde na tela e era recusada ao salvar).
- `moradaRotateAroundCenter` (o pivô das paredes é a PONTA; girar por ele as arrastava),
  `moradaInstanceCenter`, `moradaWalls(house, catalog, roomId?)`, `moradaInsideRoom`,
  `moradaOverlap`, o desfazer (`pushMoradaHistory` com `key` para juntar os passos de um arraste em
  `MORADA_HISTORY_MERGE_MS`, até `MORADA_HISTORY_LIMIT` 60; `undo`/`redoMoradaHistory`) e os tipos do
  catálogo de construção (`MORADA_BUILD_TYPES`, `moradaBuildType`).
- As "lacunas" de 26/11/2026 (`janela_quadrada_1m` sem janela, `janela_quadrada_natal` sem parede)
  eram do par por tamanho, não da arte: não falta peça. Rodou `morada:migrar`? Rode também
  `scripts/morada/encaixes.ts` (e o `--check`).
- `validateMoradaHouse`: janela e porta (`janelas`, `portas`, `encaixes`) ficam no plano da parede
  da borda e passam metade da espessura para fora; a folga delas é `max(0,2, fundo/2 + 0,01)`. As do
  pacote de Natal têm 0,45 m, e a casa com elas era recusada ao salvar ("peça fora da área").
- Trecho curto demais para a parede da janela diz "Este trecho de parede é curto…", não "Ainda não
  tem parede…" (essa fica só para peça sem nenhuma parede no catálogo).
- Testes: `src/morada/build.test.ts` (vãos, encaixe, troca com cores, vão ocupado, parede lateral,
  quadro, grade, tapete, fora do quarto, mover sem bater em si, fechar o vão, porta inicial, janela
  dupla, desfazer e refazer).

## Origem `offer` e a oferta comercial completa (25/11/2026)

`commerce/index.ts`: `CommerceOriginSchema` ganhou `{kind:'offer', offerRef}` (a página de um curso
na área dos pais). O lugar do botão nunca entra na origem: viaja ao lado (`place`).
`CommerceCatalogOfferSchema` lê também `guaranteeDays` e, no `content`, `allowsCoupon` e
`pageSellable` (todos opcionais). Consumidores com `switch` na origem precisam do caso novo
(funil `commerceOriginKey` e `store.recover`, member-shell `originConfig`).

## Restrições compartilhadas com Python (22/11/2026)

`scripts/pinta-scene-python-schema.ts` deriva a tabela estrutural do cabeçalho
regional para o leitor Python privado. Preserva explicitamente refinamentos de
propriedades e flags dos padrões registrados; novos tipos/palavras-chave não
suportados interrompem a geração. O gerador oficial do Estúdio grava/confere a
tabela junto do compositor. Não confundir `PintaRegionSceneHeaderSchema` com
admissão: semântica, orçamento, cabeçalhos e payloads continuam obrigatórios.
Limites/padrões nomeados em `pinta-scene.ts` conservaram os valores anteriores.
Provas e alcance: `qa/admissao-python-de-cenas-regionais-2026-11-22/`, no
diretório da missão. Não ativa formato, receita ou extensão Python.

## Admissão de metadados regionais em duas fases (22/11/2026)

`preparePintaRegionScene` e `preparePintaRegionImageData` conferem cabeçalhos,
referências e orçamento sem decodificar células. Retornam planos congelados,
com fonte JSON privada e uma única tentativa de `decode`. Os leitores existentes
continuam preparando/decodificando em uma chamada; resultados e contratos
publicados não mudaram. Outra tentativa exige preparar novamente o texto.

`readPintaRegionImageWorldMetadata` confere todos os destinos antes do primeiro
chunk: IDs/nomes/escala, ausência de mundo aninhado, 16 MiB cumulativos de texto
descomprimido e 4 MiB de índices. O resolvedor recebe o PNG capturado e o saldo
de descompressão. Só devolve o registro se todas as cenas forem decodificadas.
É admissão de metadados/índices, não parser PNG, orçamento de pixels ou loader
de runtime: essas fronteiras ainda precisam ser integradas. Não usar a extração
simples das fixtures como descompressor de arquivos desconhecidos. Provas em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/admissao-de-mundos-regionais-2026-11-22/`.

## Contexto de consultas regionais (22/11/2026)

`studio/pinta-scene-query.ts` cria uma visão em memória de cena 4 admitida e
imutável. Cada contexto possui índices fracos por grade e reutiliza o leitor
compartilhado. As funções de objetos, início, consulta pontual, geometria e
movimento continuam nos núcleos existentes; conjuntos descontam sua origem
antes da transformação e a broad phase visita somente células armazenadas.
Criar outro contexto quando o snapshot mudar. A visão contém funções e não é
DTO/JSON. Não passar uma cena 4 bruta às funções geométricas que pedem essa visão.

O início padrão conserva a casa zero se ela ainda estiver dentro do mundo;
somente o fallback sem marcador é limitado aos bounds assinados. Métodos de
geometria não escolhem física: o player deve respeitar `physics` explicitamente.
O player público segue aceitando cenas 1–3; isto não resolve seu raster legado
de colisões, host, loader PNG 5 ou capacidades de nuvem.

O gerador de geometria captura as funções antes do build e encurta somente
identificadores locais numa closure controlada, mantendo aliases da API. Rodar
`gen-pinta-scene-transform.ts --check` e os testes dos tetos dos dois motores;
não aumentar o orçamento para acomodar fontes não compactadas. Provas em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/consultas-de-cena-regional-2026-11-22/`.

## Leitura de células regionais compartilhada (22/11/2026)

`creations/pinta-region-reader.ts` recebe o leitor anterior do Pinta: consulta
pontual, índice por contexto e visita esparsa por chunks/ordem global. O editor
reexporta as mesmas funções. Grades são imutáveis e já admitidas pelo codec;
não substituir guards de documento/conta por este acesso em memória. Helpers
de chaves/ordem/índice também atendem aos mutadores, sem chaves físicas ou cache
global. Provas e 512 comparações históricas em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/leitura-regional-compartilhada-2026-11-22/`.
Ainda não é integração de jogo/regiões no host ou capacidade publicada.

## Leitor interno de cenas regionais (22/11/2026)

`studio/pinta-region-image.ts` prepara metadados Pinta 5 em PNG: entrada JSON
descomprimida até 16 MiB UTF-8, cena 4 pelo leitor compartilhado e seu teto de
8 MiB, nome/raiz coerentes, escala com peça integral e física explícita. Conserva
o teto anterior de 4 MiB de índices por destino: `maxIndexBytes` só pode reduzi-lo,
permitindo ao loader descontar o que já admitiu. O leitor genérico de cena também
aceita somente redução do próprio teto, antes do primeiro payload. Mundo aqui
é descritor; o loader precisa validar/capturar seus PNGs filhos e orçamentos
acumulados. Não inclui dataVersion 5 nas receitas/capacidades públicas. Provas em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/envelope-png-regional-2026-11-22/`.

O emissor privado do Pinta agora declara `physics: 'legacy' | 'precise'` na
cena 4: formato de armazenamento não decide o modo de colisão. O leitor mantém
o campo opcional para os primeiros documentos privados, recusando física legada
explícita com colisões autorais de objetos. Os consumidores futuros devem honrar
esse modo sem mudar os jogos de cenas 1–3. Recibos do emissor em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/emissor-de-cena-regional-2026-11-22/`.

`studio/pinta-region-scene.ts` prepara leitura de cena 4, sem incluí-la na API
ativa `readPintaScene` (1–3). JSON de até 8 MiB UTF-8; origem/chunks do codec
compartilhado, cabeçalhos de todas as definições antes de qualquer decodificação.
Cada mapa mantém 32 camadas/2.048 chunks/4 MiB. O teto agregado deriva do tamanho
base64 e do arquivo, sem ampliar os formatos publicados. O retorno contém
`Int16Array`; não é o DTO serializável. Não ativar PNG 5/runtimes por essa leitura.
`PintaSceneBaseSchema` é apenas a estrutura reutilizável; a validação semântica
completa continua obrigatória. `validatePintaSceneCells` reúne essas regras para
as duas representações, conservando as cenas antigas. Provas em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/leitor-de-cena-regional-2026-11-22/`.

## Publicação clássica com versões (20/11/2026)

`studio/classic-publication.ts`: `StudioClassicPublication` (`publicationVersion: 1`,
`programmingLanguage: 'javascript'`, `kind: 'classic'`, revisões `{id, sourceHash, artifactHash,
createdAt, classic: true}`), `isStudioClassicPublication` e `studioClassicPublicationReceiptText`.
Entrou na união `StudioPublication`/`isStudioPublication` (em `python-publication.ts`);
`isStudioProPublication` continua recusando (a revisão clássica não tem `validation`). O serviço
de versões (`studio-runtime`, `promote-classic`) e o BFF usam. Teste:
`tests/studio-classic-publication.test.ts`.

## Respostas em percursos alternativos do Faísca (08/11/2026)

- `try-cabin` recalcula a porta em cada comparação de `freeExploration`: trocar de “ou” para “e”
  com uma peça fecha a porta no novo teste. A bancada conserva a abertura persistente do jogo.
- `moedasGuidance` pede nova partida (`coin-compare-restart`) quando faltam moedas disponíveis
  para comparar o sumiço. O reinício existente conserva descobertas e a escolha de sumiço;
  alternar a escolha não recria moedas. A fala está sincronizada em `zappy-etapas.json`.
- Regressões nos testes `poderes-simbolos-cabana` e `poderes-ponte-moedas`.

## Cenário `ilha` e as falas do Faísca (08/11/2026)

Com as telas livres do Faísca (CLAUDE.md do member-shell):

- **Cenário `ilha`** (`scene/cenario.ts`): o jogo 3D da Ilha do Farol. Usa o fundo e as figuras do
  Farol como reserva de algum palco 2D e vem DEPOIS do `farol` na lista, para o `CENARIO_DA_FIGURA`
  continuar dando `farol`. `cast.ts`: o `lighthouse-key` aceita `ilha` declarado (o padrão segue
  `farol`). Os mapas exaustivos (`NOME_DO_CENARIO` do Admin, `NO_JOGO` do member-shell) têm a
  entrada. O curso da Ilha declara `ilha` na aula 3 (`tests/learning.test.ts`).
- **Falas novas por id e prefixo da cena** (os slots de voz `discovery:<id>`, o Admin grava):
  `island-view|position|contact-*` (`island-3d.ts`, `ISLAND_SPEECH` + `islandGuidance`; saíram
  `islandAxisFocus` e `islandNextAxis`), `door-not-*` (`discovery-guidance.ts`,
  `portaDoNaoGuidance`), `bridge-*`, `coin-*`, `symbols-*` e `cabin-*` (`guidance-*.ts`). Cada
  experiência tem `-idea` e `-bridge` ("No seu jogo:"). No máximo 12 palavras.
- **`ponteGuidance(state, has, tela = {})`** é exportado pelo `scene/index.ts`: com
  `{rodando}` a tela diz se o relógio corre (os ids `bridge-clock-*`).
- O catálogo e as ações não mudaram; quem fala com a criança em cada descoberta é o `goalCopy` do
  manifesto. Testes: `ilha-ideia`, `ilha-porta-do-nao`, `poderes-ponte-moedas`,
  `poderes-simbolos-cabana` e `cenario.test.ts`.

## O andar começa onde começa o jogo, e as falas das experiências novas (08/11/2026)

Junto com a moldura nova das experiências livres (CLAUDE.md do member-shell):

- **O começo do andar é por cenário.** `SceneStart.cenario` (copiado por `sceneStart` da atividade)
  e `lighthouseWalkOrigin(start)`: x 21 no Farol (`LIGHTHOUSE_WALK.startFarol`, espelho de
  `FAROL_LAYOUT.personagem.x` do Studio) e 208 nos outros (a Nave não mudou). `openScene` põe o
  `walk.x` e o `trail` na origem, e `walk-speed` livre, `restart-walk` e a régua do
  `stopped-after-release` (`quadroDoAndar(s, livre, origem)`) comparam com ela. O CASO continua sem
  escolher a posição (`isSceneSetup`). ⚠️ Teste que monta `SceneStart` à mão para o Farol precisa
  do `cenario: 'farol'`, senão abre em 208.
- **Falas novas** em `discovery-guidance.ts`: curtas (no máximo 12 palavras nas experiências do
  Cadê e do Farol) e com os controles novos; ids novos para a ideia e a ponte de cada experiência
  (`slow-idea`, `slow-bridge`, `border-idea`, `memory-idea`, `door-bridge`, `touch-idea`,
  `count-bridge`… com `-nave` onde a Nave fala diferente) e para os momentos que só a tela conhece
  (`position-guess`, `-guess-up`, `-guess-down`, `-target`, `-target-done`, `slow-out`). A ponte
  começa com "No seu jogo:", como a voz lê. `discoverySpeech(id, cenario?)` devolve uma fala pelo id
  (com a variante `-nave` quando há). Todas entram nos slots de voz (`discovery:<id>`), então o
  Admin as grava com a voz do Zappy.
- Testes: `lighthouse-walk.test.ts` ("o começo do andar segue o cenário"), `livre-revisao.test.ts`
  e os caminhos de `tests/fixtures/exploration-paths.ts` (mais segundos para sair da tela a partir
  do x 21).

## Jornada do Criador: currículo compartilhado (25/10/2026)

`journey/creator-curriculum.ts` contém o contrato puro usado pelas duas audiências. O campo
opcional `curriculum` fica DENTRO das políticas Kids/adulta já versionadas. Sua presença escolhe
a nova autoridade; `steps`/`tierAccess` Kids e `stages` adultos históricos deixam de decidir a
progressão. Sem `curriculum`, a projeção histórica continua funcionando. Não criar uma segunda
política, nem interpretar níveis/dimensões dos tiers antigos como os postos novos.

São sete postos (`noob` até `champion`) e Lenda (`god`). Cada posto vincula UUIDs de base 2D,
base 3D e missão; a missão reúne a transferência em ambas as dimensões no mesmo curso. A
conclusão do curso deve exigir os objetivos de aplicação configurados nas aulas: o core recebe
esse marco durável, não tenta inspecionar projetos. A ordem é 2D → 3D → missão/Poderes/extras.
Promoção exige o par, a missão e um Poder distinto em Faísca ou dois nos demais postos. Variantes
2D/3D ou cursos equivalentes de um Poder contam uma vez por `mechanicId`. Extras nunca são
requisitos de promoção. Publicação no Mural não substitui nem condiciona conclusão.

`projectCreatorJourney` é a projeção comum; `resolveCreatorJourneyCourseLock` aplica seu acesso.
As views Kids/adulta expõem essa projeção em `.curriculum`; os arrays antigos são compatibilidade,
não representam o quorum de Poderes. `creatorJourneyCoursePlacements` identifica todos os usos
de um curso, inclusive crédito de Maestria. As interfaces não devem reconstruir gates por conta.

Ferramentas têm grants após `base2d`, `base3d`, `pair` ou um `courseId` do próprio posto.
Cada Maestria também pode liberar `grants` ao concluir seu núcleo em um nível elegível. Faixas
avançadas do Molda devem vir do curso/núcleo que as ensina. Dependências reais são conferidas
antes de novas concessões. Posto herdado não inventa capacidades novas; licença, paleta por
curso, linguagem e autorização do runtime continuam contratos separados.

`retainedCourseIds` e `creatorJourneyOpenCourseIds` transportam direitos pedagógicos por UUID.
Members congela esses direitos no ledger `creator_journey_course_grants` sob a mesma versão da
política; Kids usa `earned.courseAccess.creatorCourseIds` como ponte. Alterar o par de um posto
não fecha missões, Poderes ou extras já abertos. Pisos de posto e capacidades congeladas também
são preservados. Pausa impede novas promoções/ferramentas/conquistas, mas mantém o posto atual
aberto e permite expandir 2D → 3D → pós-par com conclusão real, sob o posto congelado.

As seis Maestrias são `python2d`, `python3d`, `javascript2d`, `javascript3d`, `arte2d` e
`modelagem3d`. Cada uma tem I → II → III, núcleo, duas de três oficinas distintas e todos os
critérios da rubrica aprovados na MESMA entrega imutável. Não combinar critérios de projetos
diferentes. `evaluateCreatorMasteries` recebe aprovações e conquistas verificadas pelo Members;
`reviewedAt`/“já conferi” de uma aula não é aprovação de Maestria. Núcleo/oficinas podem receber
créditos explícitos e auditados. `projectCourseId` é guia opcional; a entrega usa evidência existente
e não exige um curso adicional. Blocos, Ponte e Pro são formas de criação, não áreas distintas.
`masteryAdmissions` recebe somente recibos de submissões já verificadas pelo servidor: uma
entrega preserva a admissão daquele nível após edição do par ou da entrada da área, sem concluir
o nível nem abrir o seguinte. O Members conserva também a definição enviada. O hub passa
`retainedCourseIds` ao avaliador para mostrar os cursos adquiridos; acesso isolado a um curso não
prova admissão a uma área. Pausa permite estudo/reenvio/revisão e continua segurando novos selos.
`CreatorMasteryJourneyFacts` agrupa definições enviadas, admissões, aprovações e conquistas;
`withCreatorMasteryDefinitions` aplica o contrato preservado somente aos níveis já iniciados.
Jornada, gates de cursos/ferramentas e hub usam os mesmos fatos. Crédito de núcleo aprovado pode
conceder sua ferramenta antes do selo, sem inventar oficinas concluídas. Capturas de direitos
também precisam desses fatos completos; ler apenas conquistas perde créditos e níveis iniciados.

Uma conquista conserva a rubrica com a qual foi aprovada. `CreatorMasteryAward.capabilities`
guarda as ferramentas da definição avaliada; a projeção preserva esse recibo mesmo se o núcleo
foi creditado. Nunca inferir novas capacidades retroativamente da definição atual de um nível
antigo. `mastery-records.ts` define os transportes do envio, avaliação e créditos humanos.

Testes focados: `creator-curriculum.test.ts`, `creator-journey-adapters.test.ts`, contratos
históricos Kids/adulto e `journey-state.test.ts`. Captura/migração e concorrência são verificadas
pelos testes PostgreSQL de Members. O catálogo em rascunho aparece indisponível, sem conclusão
fictícia; referência inexistente ou audiência/modalidade incorreta impede publicar a política.

## Jornada Kids histórica sem curriculum (19/10/2026)

Requisitos, capacidades e tierAccess normais vêm da política persistida e do earned; não usar
CREATOR_JOURNEY_LEVELS como autorizador Kids. A tabela fixa não autoriza o currículo novo.
Nomes/ordem/limites de 49 posições pertencem à política histórica sem `curriculum`, não à nova formação. Seed é artefato de
provisionamento, sem fallback leitor. Posto/capacidades e 21 direitos por etapa são monotônicos;
expanded implica entry, reward não. Pausa retém a regra e congela novos postos/ferramentas.

O resolvedor Kids antigo e a tabela rank→faixa Molda sem consumidor produtivo foram movidos
para fixtures de teste, conservando a prova de paridade. MoldaToolBand continua vocabulário
estrutural; KIDS_MOLDA_BAND_CAPABILITIES traduz capacidade em faixa. Currículo, matrícula,
paletas e JS/Python mantêm seus contratos. Não remover helpers Adult ou migrar documentos de
projeto sob o pretexto de limpar a jornada.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/API que encostar aqui — não confie só na
> memória. Para pesquisa e padrões, use o **MCP do Octocode**.

Guia operacional deste package. Leia antes de editar.

> **Contrato vigente das aulas (26/09/2026):** o bloco interativo aceita
> `experimentation`, `html` e `project-play`. O jogo pronto usa um snapshot clássico do Estúdio
> de até 1.500.000 caracteres. `completion: 'participation'` conclui com participação;
> `'targets'` ou campo ausente exigem todos os alvos. O campo ausente preserva os manifestos
> antigos. `projectPlayComplete` centraliza a avaliação; essa evidência é do cliente, não uma
> prova antitrapaça. Projetos Pro, checkpoint e palpite não são aceitos no jogo pronto.
> As 56 cenas não têm `script` nem executor de demonstração;
> palpite, pistas e pergunta final continuam anexados à experimentação. Menções a
> demonstração ou pergunta curta nas notas históricas abaixo não descrevem mais o contrato.

## Jornada Kids configurável — política histórica sem curriculum (18/10/2026)

`journey/kids-policy.ts`, `kids-projection.ts` e `kids-validation.ts` definem uma única
política Kids versionada: `active`/`paused`, sete avanços e sete regras de acesso às etapas.
O seed histórico reproduz os oito postos/49 posições; não existe fallback para constantes no
leitor normal. O oráculo anterior fica nos testes de paridade. As políticas por audiência são independentes.
Posto, capacidade global, licença, paleta curricular e linguagem/runtime são conceitos separados.

Pausa retém requisitos e regras de base, congela posto/app capabilities e admite expansão
pedagógica pela conclusão real da base sob posto congelado. Earned preserva entry/expanded/reward
por etapa: expanded implica entry; reward não implica entry. A mesma elegibilidade pura alimenta
projeção/congelamento e autorização. `resolveKidsJourneyCourseLocks` processa um lote com uma
projeção e cache limitado por etapa; o resolver singular delega ao lote.

Catálogo desconhecido nunca equivale a base ausente. Requisitos de slot preservam o retrato do
curso histórico; requisito por courseId não herda outro ocupante da posição. Pro depende de
Estúdio, sem dependência técnica da Ponte. `KidsJourneyCourseFact.graduationOnly` deriva de
`course.level === 'lenda'`: formatura não pode ser requisito para chegar ao topo, mas mantém
acesso por matrícula sem novo gate. Curso normal fora da escada também pode ter `tier: null`.

Os testes canonical/policy/parity/pause/journey/journey-state preservam esse comportamento
para políticas publicadas que ainda não contêm `curriculum`.

## Créditos do Zappy e do Pensa: o recurso tem nome (20/10/2026)

`ai-credits/credits.ts` (`resolveAiCredits`) é o medidor dos dois apps. Pedido da dona: a tela
nomeia o RECURSO, nunca "IA" solta. Kids (padrão) conta **ideias** ("✨ 13 ideias hoje", rótulo
"Ajuda do Zappy: …"). Adulto (`audience: 'adult'`) conta **créditos**: "13 créditos hoje",
"Créditos sem limite", "Os créditos de hoje acabaram", leitor de tela "Zappy e Pensa: …" e o
esgotado "… só sem o Zappy e o Pensa até renovar." (a mesma frase do painel de Meu perfil da
comunidade). Teste: `credits.test.ts` reprova "IA"/"pedido" em toda frase adulta. ⚠️ O
`pensa/src/components/AiCredits.test.tsx` (outro pacote) fixa a unidade adulta.

## Posição na jornada adulta (19/10/2026)

`adultJourneyPosition(view)` (`journey/adult-policy.ts`): a etapa atual é a primeira não concluída
(`{position, total, stageId, title}`); com todas concluídas, `position = total = stages + 1` e
`title: null` (a Lenda). Jornada não configurada ou vazia → `null`. A view de cada etapa traz
também `requirements` e `capabilities` (cópias, nunca aliases da política). É a régua única que o
members (listas) e o community (anel, chip, página da etapa) usam.

**Piso (20/10/2026):** `projectAdultJourney(policy, version, milestones, frozen, reachedPosition)`
recebe a posição mais alta já alcançada (gravada pelo members em `adult_journey_reached`). Etapas
abaixo do piso saem `completed` (sem `missing`) e contam como anteriores concluídas; a posição vira
`max(calculada, piso)`, limitada a `stages + 1`. O piso não concede capacidade (só conclusão real e
`frozen`). Piso inválido (`null`, < 2, não inteiro) é ignorado (`normalizeAdultJourneyFloor`).

## Objetivos que RODAM o jogo (18/10/2026)

`learning/project-execution.ts`: as regras `behavior`/`functionReturns`/`script`
(`isSectionExecutionRule`, limites em `EXECUTION_LIMITS`), o contrato do executor
(`ExecutionObjectiveRequest`, `ExecutionObservation`, `ProjectCheckResponse`) e a régua ÚNICA de
julgamento (`judgeExecutionObservation`, com o motivo para a equipe). `SectionProjectCheck.rule` é
`SectionObjectiveRule` (estrutura OU execução); `isSectionCompletion` aceita até 8 de execução por
parte; `projectObjectiveKind` dá `game`/`function`/`script`. A ida 3D (`approachObject3d`) aceita até
`MAX_WALKABLE_RECTS` (32, era 8 até 29/10/2026) retângulos de chão: com a pedra e os coqueiros
sólidos, o chão da Ilha do Farol sai recortado em 20. Testes: `tests/project-execution.test.ts`.

## Regra causal do jogo autoral: `gameCausality` (30/10/2026)

`learning/game-causality.ts`: encontro com efeito, lembrança, decisão que usa a lembrança,
recomeço por tecla e "sumir" num encontro, num jogo 2D de nomes LIVRES (só o personagem é
dado). Só conta código que pode rodar: ramo de condição constante (`Se falso`, `x e falso`),
laço de zero voltas e bloco desativado ficam de fora. A decisão dobra a condição com o valor
inicial e o valor guardado; contagem (`pontos = pontos + 1`) e condição que depende de outra
coisa ficam "desconhecidas" e bastam com um ramo que age. Nasceu da revisão do projeto autoral
do Farol (um `Se falso` em volta de tudo passava nas regras de presença de bloco). Atravessa
a fronteira: `GAME_CAUSALITY_STEPS` no DTO do Members, `projectCheckAuthoring` do Estúdio e os
dois editores de objetivos do Admin. Testes: `game-causality.test.ts` e
`docs/desafios-do-jogo/farol/farol.test.ts`.

## Impressão do conteúdo e "envio em dia" (10/10/2026)

O rascunho do Estúdio e do Pinta da fase passou a subir sozinho para a conta, e o envio virou só a
entrega à equipe. Duas peças do core sustentam isso:

- **`creations/content-fingerprint.ts`**: `canonicalJson` (MOVIDO byte a byte do kids: os hashes das
  partes já guardadas no R2 dependem dele; não "melhore" a ordenação), `sha256Hex`,
  `CONTENT_FINGERPRINT_PATTERN` (`v1:<64 hex>`), `studioContentFingerprint` e
  `pintaContentFingerprint`. A impressão é calculada no CLIENTE (rascunho e envio, pela mesma
  função) e o servidor só a guarda como texto opaco. Estúdio: os três arquivos, `extraFiles`, a
  árvore (Pro), os ids das extensões ordenados, o `kind` e os assets PRÓPRIOS (os de
  `source: 'library'` ficam fora: o `completeLibraryAssets` acrescenta imagens novas do curso e
  marcaria todo mundo como mudado). Pinta: o `pintaAssetToWire` sem id, nome e datas. Mover bloco
  NÃO muda a impressão. ⚠️ Renomear o projeto muda depois da próxima edição de bloco: o `index.html`
  regerado leva `<title>` com o nome (benigno, reenviar resolve). ⚠️ Mudou o que entra na conta? Suba o `v1`: impressões
  de versões diferentes nunca são iguais, e a régua abaixo deixa passar quando falta um lado.
- **`CreationStorageTool`** ganhou `lesson-studio` e `lesson-pinta` (o rascunho por BLOCO de aula).
- **`SectionCompletion.submissionUpToDate?: true`** (`learning/section-progression.ts`): a parte só
  fecha quando o último envio é igual ao projeto de agora. `submissionUpToDateWorkspace` diz qual
  bloco ela confere (Estúdio ou Pinta incorporado, fora da galeria e do `purpose: 'experiment'`,
  cuja seção DONA passa `isFinalProjectSection` e vem antes ou é esta); sem isso o
  `sectionCompletionIssues` recusa publicar. `submissionFreshness({submission, draft})` é a régua
  pura: `missing` (nada enviado), `outdated` (impressões diferentes E o rascunho guardado DEPOIS do
  envio, os dois no relógio do servidor) ou `fresh`. ⚠️ Faltando a impressão de qualquer lado
  (envio antigo, rascunho que nunca subiu), deixa passar: o critério lembra a criança, nunca a
  prende por algo que o sistema não sabe. A pendência nova é `'submission-outdated'`.
- Teste: `tests/submission-up-to-date.test.ts` (impressão, régua e autoria).

## Cursos ao vivo: modalidade e anotações da professora (14/10/2026)

`course/modality` (gravado ou ao vivo; só o gravado entra na Jornada) e
`LessonSection.teacherNotes` (até `TEACHER_NOTES_MAX`). `isTeacherNotes` é a régua única: o
`validateLessonSections` e o `isLearningManifest` a usam, e a mensagem fala em "parte" (o guarda
de vocabulário do Kids varre o `core/src`). A view do aluno nunca leva o campo: quem garante é o
members (ver o CLAUDE.md de lá).

## Oficinas ao vivo: contrato de 14/10/2026 (`src/live/`)

Campos novos, todos opcionais para o cliente tolerar servidor antigo: `LiveLessonPlan.studio`
(`LiveStudioConfig`, a curadoria do bloco Estúdio), controles `cancel`, `admit-all` e
`lower-hands.before`, `LiveControlRequest.expectedVersion` opcional (só as transições o
conferem), `LiveUpdateCohort`, `LiveCohort.teacherNames`, `LiveOccurrence.conductorId`,
`LiveSessionSummary.occurrenceState`/`recordingPublished`, `LiveLessonAccessView.canEnterLobby`,
`LiveRoomView.planRevision` só com plano, `LiveWorkspaceView.readOnly`,
`LiveMediaPublication.displayName`, `LiveChatMessage.authorId: string | null` (colegas sem id na
visão da criança) e os estados de gravação `empty` e `unavailable`. ⚠️ Estado novo em
`LiveRecordingState` quebra quem indexa um objeto de rótulos pelo estado (o member-shell tem um).
Regras e motivos: `packages/members/CLAUDE.md`, seção das oficinas.
Cursos ao vivo (lote de 14/10): `LiveRecordingSourceView` (`{ storageKey, bucket, title? }`, o
bucket REAL do gravador) e `LiveWorkspaceView.studio` (a curadoria do bloco Estúdio da aula
publicada, na abertura por bloco). Só acréscimos.

## Pensa: definição, plano funcional e progresso (16/10/2026)

`@sistemazero/core/pensa` contém os schemas estritos e tipos inferidos do contrato único.
`PensaGameDefinition` registra intenção, requisitos, elementos e adaptações; `PensaPlan` organiza
missões de configuração, funcionalidade, arte, integração e teste. Missão contém objetivo,
regras e conferências, sem instruções de cliques ou montagem de blocos.

`validatePensaPlan` exige cobertura integral, ordem de dependências, executor real e teste final.
Capacidades pertencem a cada pessoa, nunca à união fictícia dos desbloqueios da equipe.
`analyzePensaChange` e `invalidatePensaProgress` preservam entregas e pedem reconferência nas
partes afetadas. `reconcilePensaMissionVersions` atribui versões de conteúdo no servidor.
`resolvePensaAvailability` e `nextPensaMissionFor` calculam a próxima ação, inclusive quando uma
missão concluída precisa ser conferida novamente. Pro dispensa configuração de extensões.

O draft admite sugestões pendentes e adaptações sem recibo. Somente o aceite explícito gera
revisão aceita e recibos atribuídos pelo servidor. O navegador não define capacidades,
autoria, datas de aceite ou evidência técnica de configuração.

Sem contratos, aliases ou leitores do Pensa anterior. Limites ficam em `PENSA_LIMITS`;
regressões comportamentais em `tests/pensa.test.ts`. O core continua sem framework/banco.

## O que é

**Lib compartilhada, sem framework**: as utilidades de baixo nível que TODOS os backends do
monorepo reusam (auth, catalog, members, payments, messaging, funnel, fiscal, hub, marketing,
helpdesk…). Runtime: **Bun**. Linguagem: **TS (ESM)**. **Não sobe servidor, não tem banco, não
tem porta.**

## Regra de ouro (dependência)

`core` é a **base da pirâmide**: é importado por todos, e **NUNCA importa de pacote de serviço/app**
(`auth`, `catalog`, `members`, `ui`, `member-shell` etc.) — isso criaria ciclo e vazaria regra de
negócio para dentro da lib comum. Só depende de Bun/TS e do runtime. Mantenha-o **framework-free**
(sem Elysia/Next/React/Drizzle aqui). Mudou um contrato daqui? Ele reverbera em toda a frota — trate
como mudança de API pública (é dependência de `watchPatterns` no CI: mexer em `core` redeploya
backends + funnel + fiscal).

## Como é consumido

Importe pelos **subpaths** (intenção explícita), não pelo barrel raiz:

```ts
import { hmacSign, safeEqual, RateLimiter } from '@sistemazero/core/security'
import { createLogger, serializeError } from '@sistemazero/core/logging'
import { DomainError, ValidationError } from '@sistemazero/core/errors'
import { type Result, ok, err } from '@sistemazero/core/result'
import { toErrorEnvelope, EdgeError } from '@sistemazero/core/http'
import { saoPauloDayKey } from '@sistemazero/core/time'
```

Use `import type` para tipos (`verbatimModuleSyntax`). O barrel raiz (`@sistemazero/core`) existe
por conveniência, mas prefira o subpath. Os subpaths são declarados no campo `exports` do
`package.json` — **subpath novo entra lá** (senão o import não resolve).

## Módulos (`src/`)

| Subpath | O que mora | Arquivos |
|---|---|---|
| `/identity` | padrão de UUID das identidades e a **lista ÚNICA de papéis** (`USER_ROLES`, `TEAM_ROLES`, `TEAM_ADMIN_ROLES`, `TEACHING_ROLES`, `SUPERADMIN_ONLY`, `isUserRole`, `isTeamRole`, `isTeachingRole`). A borda e o auth leem daqui; papel de instituição (gestão, professor de escola…) NÃO entra: mora no vínculo. O `professor` de `USER_ROLES` é outro: quem faz o conteúdo do Sistema Zero (melhoria do admin, Lote 16), fora de `TEAM_ROLES`; `TEACHING_ROLES` = equipe + professor, usado só nas rotas de conteúdo que a borda libera, e o Members o restringe aos cursos em que é autor ou revisor | `index` |
| `/security` | HMAC de borda, hash, comparação constante, IP do request, rate limiter | `hmac` · `hash` · `safe-equal` · `ip` · `rate-limiter` |
| `/logging` | logger estruturado + serialização segura de erro (redige segredos) | `logger` · `serialize-error` |
| `/errors` | hierarquia de erros de domínio compartilhada (base do `shared/errors` dos serviços) | `domain-errors` |
| `/result` | `Result<T,E>` (ok/err) — fluxo de erro sem exceção | `result` |
| `/http` | envelope de erro `{error:{code,message}}` + erros de borda (edge) | `error-envelope` · `edge-errors` |
| `/time` | calendário civil compartilhado, sem converter data de negócio em instante UTC | `sao-paulo` |
| `/learning/scene` | as **45** cenas de aula: ações, catálogo, motor, avaliação, **elenco** (`cast`: nomes E figura, `actorFigure`), **cenário** (`cenario`: qual JOGO a cena retrata — o fundo, o chão e o elenco de fábrica), **caso e missão** (`setup`) e o que a cena diz de si (`readout`). ⚠️ Cena nova: checklist em "Cenas de aula" abaixo (o TS reprova o que faltar, o palco do member-shell incluído) | `actions` · `state` · `engine` · `nucleo` · `atelie` · `pistas` · `pilha` · `catalog` · `evaluate` · `readout` · `cast` · `cenario` · `questions` · `session` · `index` |
| `/creations` | contratos puros de identidade/armazenamento compartilhados por apps e serviços | `object-deletion` · `pinta-palette-library` · `storage-keys` |
| `/usage-time` | **tempo de uso** da área da criança (Famílias e Escolas, lote 4): o relógio por perfil com o id da aba (`advanceUsageClock`, batimento de 15 s, concessão de 20 s; só a pausa da aba que bateu por último para o relógio), a divisão pela meia-noite de São Paulo, `usageStatus` (aviso e fecho pelo limite dos pais), os últimos 7 dias e `formatUsageDuration` | `index` |
| `/journey` | **Jornada do Criador**: currículo compartilhado de sete postos com pares 2D/3D, Poderes por quorum e seis Maestrias; projeções Kids/adulto das políticas persistidas, direitos adquiridos, critérios e recibos imutáveis. As 49 posições e tiers antigos continuam apenas para políticas históricas sem `curriculum` (ver `docs/jornada-do-criador.md`). | `creator-curriculum` · `mastery-records` · `catalog` · `kids-policy` · `kids-projection` · `kids-validation` · `kids-tools` · `kids-seed` · `adult-policy` · `state` · `index` |

## Cenas de aula (`src/learning/scene/`)

As 45 cenas das aulas interativas. O mesmo motor serve a demonstração (o roteiro conduz) e a
experimentação (a criança conduz), no navegador (o player do member-shell) e no servidor (o members
rejoga os comandos e avalia); o admin monta os blocos com as mesmas réguas. Nada aqui desenha: palco e
bancada moram no member-shell, com a tabela cena → palco/bancada no `packages/member-shell/CLAUDE.md`.
⚠️ O 3D (`axis-z`, `camera-3d`, `mesh`, `pick-ray`) é DESENHADO à mão em SVG (`scene-3d.tsx` do
member-shell), não renderizado: uma biblioteca 3D pesaria em toda cena do player.

Deploy, ordem dos serviços (members ANTES de kids e community) e manifestos a importar:
[`docs/aulas-interativas-legado/raio-x-implantacao.md`](../../docs/aulas-interativas-legado/raio-x-implantacao.md).

### Mapa: arquivo → responsabilidade

| Arquivo | O que mora |
|---|---|
| `actions.ts` | `SCENE_IDS`, `SCENE_GROUPS`, as portas (`SCENE_PORTS` e o `PORTS` de cada cena), a união `SceneAction` e `isSceneAction`, a régua ÚNICA de legalidade (player, validador de roteiro e DTO do members perguntam a ela); `SCENE_LIMITS` e as listas (`MIRROR_MODES`, `SYMMETRY_PIECES`, `SHEET_CROP_WIDTHS`, `MESH_LEVELS`, `MESH_SKIN_LABELS`, `MAP_TILES`); o relógio (`SCENE_FRAME_RATE`, `sceneFrameRate`, `sceneStepLabel`, `sceneStepSeconds`, `sceneLongFrame`); `SceneSetup` |
| `state.ts` | `SceneState` (um grupo por assunto), `initialScene` (o mundo de fábrica), `hydrateSceneState`, `isSceneState` (campo a campo), `cloneScene` (à mão), `observe`, `sceneCactiOnScreen` e as constantes de cena (`POOL_CROSSING`, `DELTA_RACE`, `HITBOX_*`, `DRAW_LOOP_LANE`…) |
| `engine.ts` | `openScene` (abre o caso) e os `esquecerOGesto*`, `stepScene` (o motor, puro), o quadro (`umQuadro`) e as réguas exportadas: `facesAVista`, `scenePickPath`, `sceneBrainLabel`, `sceneDescriptionSays`, `PARADA_DO_SALTO`/`TOPO_DO_SALTO` e as do ▶ (`sceneClockShouldStop`, `sceneGestureRunsClock`) |
| `nucleo.ts`, `atelie.ts` | As réguas puras do núcleo do Iniciante 2D (de `hold-vs-press` a `tilemap`) e do ateliê (de `frames` a `sheet-vs-sprite`), sem importar o estado |
| `pistas.ts`, `pilha.ts` | `PISTA_DA_META` (a meta a que cada degrau da escada de pistas serve); `ScenePilha` e `LAYERS_CAMADAS` (a `layers` apresentada como o painel Camadas do Pinta) |
| `catalog.ts` | `SCENE_MODELS` (título, instrução, metas `SceneGoal`, pistas, roteiro, `successNoCaso`), `sceneGoalIds`, `sceneDefaultGoalIds`, `SCENE_COMPARISONS`/`sceneShowsComparison` |
| `evaluate.ts` | `sceneGoals`, `evaluateExperimentation`, `evaluateDemonstration`, `sceneSuccess`, a pista (`sceneHint`, `sceneHintStep`, `sceneHintDone`) |
| `readout.ts` | O que a cena diz de si: a faixa (`sceneReadout`) e a frase (`sceneSituation`); `drawLoopOnScreen`, `screenReaderSays` |
| `cast.ts` | O elenco (`castText`, `SCENE_FIGURES`, `actorFigure`, `SCENE_ROLES`, `sceneCenario`) e o português que a plataforma gera (`quantos`, `decimal`, `numero`) |
| `cenario.ts` | O CENÁRIO: `SCENE_CENARIOS` (os quatro jogos que os cursos ensinam), `SceneCenarioId`, `cenarioTemChao`, `cenarioEscuro`, `fundoDoCenario`, `isSceneCenario`, `CENARIO_DA_FIGURA` |
| `questions.ts` | `SCENE_QUESTIONS`: a previsão e a explicação de cada cena |
| `voz.ts` | A voz do Zappy: `chaveDeVoz`/`textoFalado` (a chave do dicionário É o texto falado), `SceneVozes`/`isSceneVozes`, `filaDeVoz` (tudo ou nada por fala), `falaDoPalpite`, `falaDaInstrucao`, `falaDaPergunta` e `textosFalaveisDaCena` (o que o gerador do admin grava). ⚠⚠ Mora aqui porque gerador e player precisam produzir a MESMA string — duas cópias que divirjam dão áudio que o player nunca encontra |
| `voz-quiz.ts` | A voz do Zappy no QUIZ: `falaDaPerguntaDoQuiz` (enunciado + "Letra A: …", com `letraDaAlternativa`), `falaDaExplicacaoDoQuiz`, `textoDoMarkdownParaFala`, `falasDoQuiz` (o que o admin grava), `isQuizVozes` (até 60), `vozesPublicasDoQuiz` (⚠⚠ o GET leva SÓ as perguntas: a explicação é gabarito) e `audioDaExplicacao` (que o `gradeLearningQuiz` devolve como `explanationAudioUrl` na correção) |
| `audio-url.ts` | `isSceneAudioUrl` (módulo próprio só para o `voz.ts` usá-la sem fechar ciclo com o `index.ts`) |
| `session.ts` | A sessão da experimentação (`stepExperiment`, `SESSION_LIMITS`), o pacote guardado (`packExperiment`, `readExperimentSession`, só com os grupos fora do padrão), os segmentos (`applyExperimentSegment`, `SceneConflictError`) e `sceneEmitsSound` |
| `index.ts` | As duas atividades, `isSceneSetup`, `isSceneScript`, `sceneStart`, `sceneTargets`, `sceneScript`, `sceneModelFor`, `sceneHintsFor` e a leitura tolerante (`sceneSetupGoals`, `sceneUnknownSetupGoals`, `sceneActivityForReading`) |
| `learning/index.ts` | O bloco: `isInteractiveBlock`, a projeção pública (`publicInteractiveBlock`, `PUBLIC_ACTIVITY_FIELDS`, `isPublicInteractiveBlock`), `blockPrediction`/`blockCheckpoint`, `learningHints`, `evaluateLearning`, `PERGUNTA_MUDOU` |

Fora do core: o DTO TypeBox do members (`packages/members/src/interfaces/http/learning.dtos.ts`, que deriva
das listas e dos limites daqui) e o editor do admin (`packages/admin/src/components/editor/scene-action-editor.tsx`
e `scene-cast-editor.tsx`). Os testes ficam ao lado dos arquivos (`src/learning/scene/*.test.ts`); os caminhos
de gesto compartilhados, em `tests/fixtures/exploration-paths.ts`.

### Checklist: cena, meta, ação ou campo novo

- **Cena nova.** `SCENE_IDS`, `PORTS`, `SCENE_MODELS`, `SCENE_QUESTIONS`, `SCENE_ROLES`, `PISTA_DA_META`, as
  leituras e a situação do `readout.ts` e, se ela tiver tempo, `SCENE_FRAME_RATE`. No member-shell, o palco (o
  `ExplorationStage` é exaustivo: cena sem palco é erro de tipo) e a bancada. As metas entram na tabela
  `CENAS` do `pedidos-no-motor.test.ts`, e o `tests/scene-figures.test.tsx` do member-shell reprova o palco
  que desenhe papel a mais ou a menos que `SCENE_ROLES`.
- **Meta nova.** `SceneGoal` com `pedido` (obrigatório, regras em "Texto e elenco") e `soNoCaso: true`
  quando ela só existe para um caso (fica fora da missão de fábrica, `sceneDefaultGoalIds`). A ORDEM no
  catálogo é a do "Conferir" em cadeia, e a meta do `revealOn` precisa cair antes da conclusão. O degrau de
  pista que serve a ela vai no `PISTA_DA_META`. Ela obedece à régua "a meta só cai quando a criança VIU".
  ⚠️ Id de meta não muda: sessões, manifestos e `revealOn` o citam; meta nova é ACRÉSCIMO. A descoberta
  guardada não é validada contra o catálogo, então sessão com meta que saiu continua abrindo.
- **Meta que sai.** A autoria (`isSceneSetup`) passa a recusar o id velho, e o editor do admin NOMEIA cada
  objetivo que a cena não tem. A leitura (`sceneSetupGoals`, `sceneActivityForReading`) descarta o id
  desconhecido — senão o bloco do banco some da aula e trava a seção obrigatória —, e NADA entra no lugar:
  quem autora conserta. A consulta ao banco antes de importar está no doc de implantação.
- **Ação ou porta nova.** Ação no fim da união `SceneAction`, com o `case` de `isSceneAction` dizendo em que
  cena ela vale; porta em `SCENE_PORTS` e no `PORTS` da cena. No mesmo passo o `SceneActionSchema` do members
  e o editor do admin (os dois leem `SCENE_PORTS`). ⚠️ Ação que sai da bancada SAI do core
  (união, `isSceneAction`, motor, DTO do members e lista `TODAS` do admin): a funcionalidade nasce na primeira
  versão e não carrega gesto de antes. O editor do admin NOMEIA a ação que a lista da cena não oferece
  ("<nome> · não vale nesta cena" quando o domínio a recusa, "<nome> · não cabe aqui" quando ela é legal e só
  não é oferecida ali), porque o motor trata ação ilegal como no-op.
- **Campo novo na atividade** (como `setup`, `cast`, `presentation`, `pilha`, `vozes`): o tipo e o validador em
  `index.ts`, `PUBLIC_ACTIVITY_FIELDS` em `learning/index.ts` (⚠️ fora da lista ele não chega ao navegador, e
  a criança abre uma cena diferente da que o servidor avalia), o `InteractiveBlockSchema` do members e o
  editor do admin.
- **Campo novo no estado.** Todos os passos:
  1. o tipo em `SceneState` e o padrão em `initialScene`;
  2. `hydrateSceneState`: GRUPO novo entra na lista de padrões, `gruposComPadrao()` (é o que deixa um retrato
     gravado antes de a cena ter aquele assunto abrir como a de fábrica, e é o que tira o grupo no padrão do
     retrato gravado: fora da lista, ele vai inteiro em todo retrato de TODA cena e encosta no teto do
     servidor). ⚠️⚠️ A régua para no grupo: CAMPO faltando dentro de
     um grupo presente NÃO é completado, o retrato é inválido e quem chama o trata como ausente. Preencher
     campo a campo fabricava estado incoerente e meta falsa (um `drive` sem âncora fechava "a posição mudou
     sozinha" com a velocidade em zero);
  3. `isSceneState` (e a função `is*` da família) com o TETO do campo;
  4. `cloneScene`, escrito à mão: array ou objeto aninhado sem cópia vaza entre estados;
  5. `esquecerOGesto*` quando o campo CONTA gesto ou guarda história (ver "O caso").
- **Lista que o motor empilha** tem CORTE no motor (`.slice(-MAX)` com o teto do validador:
  `SOUND_BEATS_MAX`, `START_TRIES_MAX`, `VELOCITY_TRAIL_MAX`, `MARCAS_NO_PAPEL`, `TILEMAP_MARKS_MAX`), não só
  teto no validador: sem corte, a 25ª casa trocada na `tilemap` tornava o retrato inválido, e a criança lia
  "esta descoberta mudou, recomece" no meio do mapa.
- **Figura nova no elenco.** `SCENE_FIGURES` e `SCENE_FIGURE_NAMES`; o desenho na ARTE DO JOGO
  (`@sistemazero/studio/arte`) e a entrada no `FIGURA_DA_ARTE` do `scene-figures.tsx` do member-shell; o
  TypeBox do members (deriva da lista); `NOME_DA_FIGURA` no `scene-cast-editor.tsx` do admin (os dois
  últimos são `Record`, reprovam a falta). ⚠️ Em que CENÁRIO ela entra é o que decide o mundo dela:
  `SCENE_CENARIOS` no `cenario.ts` (a tabela figura → cenário é DERIVADA dele, não uma lista à parte).
- **Régua nova ou alterada em `nucleo.ts`/`atelie.ts`.** Elas existem para motor, faixa e palco não
  recopiarem números. ⚠️ Nem toda régua tem os três leitores: antes de mudar uma, `git grep` quem a lê.
  Régua lida só por teste não prova nada sobre o motor (a `tilemapCoinRow` era gabarito de teste enquanto o
  motor reescrevia a regra em linha; hoje motor e régua leem `isTilemapCoinRow`).

### A régua das metas: a meta só cai quando a criança VIU

⚠️⚠️ É o defeito que os reviews mais pegam. Meta que cai pelo estado inicial, por acidente, por metade do
gesto ou por um valor que não mudou ensina que descobrir é apertar qualquer coisa. Os casos abaixo
aconteceram e estão travados por teste (o comentário de `SCENE_FRAME_RATE` manda conferir esta tabela
quando um ritmo mudar):

| Cena | Caía por | Hoje pede |
| --- | --- | --- |
| `entity-state` | contar a diversidade DEPOIS da mudança (um toque fechava duas metas) | `own` com as três em estados distintos; `independent` com diversidade ANTES do toque e o relógio já andado |
| `pick-ray` | caixas disjuntas: "parou na primeira" sem nada atrás; depois, mirar no pedaço comum fechava as duas metas | `first` com duas caixas no caminho (`scenePickPath`), `face` com uma só |
| `camera-3d` | a cena ABRE com duas cores à vista, e `recenter` era incondicional | ter GIRADO até ver; `back` pede ter SAÍDO do começo (e é `soNoCaso`) |
| `shading` | a forma nasce chapada: desligar a sombra de saída era um no-op | `flat` só depois de ter ligado a sombra |
| `circle-collision` | "afastar de novo", que o relógio (que só aproxima) nunca permite | `formula`: mudar um raio TROCAR o resultado com a distância parada; `approach` afasta nas duas cenas de distância |
| `pool` | ligar a reciclagem de saída fechava "parou"; um corpo por chamada do ▶ | o cacto atravessa em `POOL_CROSSING` quadros; `grows` com três fabricados; `recycled` com um cacto que já estava na tela; `steady` 4 s com a reciclagem ligada depois de `grows` |
| `contact` | "afastar e voltar" caía no afastar; `drain` contava chamadas do ▶ | `drain` e `once` no terceiro quadro da encostada (`CONTACT_SEEN_FRAMES`); `apart` com `once` numa encostada anterior, um quadro com os dois longe (`hit.away`) e o terceiro quadro da encostada nova |
| `variable` | a caixa nasce fora da tela e com zero: o 1º "somar" e o 1º "mostrar" fechavam meta | `changed-hidden` e `shown` só depois de `stored` |
| `velocity` (`stopped`) | a cena nasce com velocidade ZERO: o 1º passo fechava "com zero fica parado" | ter visto o relógio mover alguma coisa (`moves`) |
| `velocity` (sentidos) | medidas POR FATIA (com ±1 no ▶ nunca passavam de meio pixel); com o y no batente o sinal estava certo e nada andava | o caminho desde a âncora (`drive.anchorX`/`anchorY`, onde a velocidade foi escolhida) naquele sentido; `down`/`up` pedem também três quadros (`drive.steps`) |
| `delta-time` | trocar para segundos de saída fechava "chegaram juntas" | `together` na chegada, depois de `apart` |
| `tilemap` | contava TROCAS; depois, a marca por linha seguia contando um `#` apagado | `same-letter`: a mesma peça (`#` ou `o`) em duas LINHAS, só com as marcas vivas de cada casa (`tilemapMarkedRows`) |
| `draw-loop` | limpar SEM desenhar fechava "a tela congela" | a tela vazia é vazia (`render.drawn` sem nada); `frozen` só sem limpar e com algo desenhado |
| `spawn` (`every-frame`) | um "Um passo" com 6 cactos num tufo que ninguém conta | 1 s de relógio e 20 cactos |
| `axis-z` (`shadow`) | num caso que abre no ar, mexer só no x fechava | ter mexido na ALTURA e mexer x ou z com o cubo no ar |
| `enemy-type`, `aim`, `stage-size` | o deslizante no batente reenvia o MESMO valor | o valor mudar de verdade |
| todas as de tempo | um quadro por chamada: o mesmo gesto dava números diferentes no ▶, no passo e no roteiro | o relógio de quadro fixo |
| `score` (`score-start`/`score-end`) | a sobra de ANTES do gesto atravessava: "o placar ficou parado" caía 0,05 s depois de bater | nas cenas de `sceneLongFrame` o gesto recomeça o quadro |
| `symbol-sequence` (`count-vs-order`, exploração livre) | "só contando" com a ordem errada caía no primeiro gesto, sem a criança ter visto o baú que confere a vez | no modo livre, só depois de ter visto o baú que confere a vez responder (`right-order`, `out-of-turn` ou `middle-start`) |
| `timed-bridge` (`in-time`, exploração livre) | ir à ponte no segundo 0 contava "a tempo" também com o relógio da partida, onde não há contagem que comece na puxada | a exceção do segundo 0 vale só com o relógio da alavanca (`place === 'lever'`) |
| `motion-amount` (`no-change`, exploração livre) | a Prévia abria tocando: o relógio fechava "desenhos iguais" 0,25 s depois de abrir, sem gesto | no modo livre a Prévia abre parada (`openScene`), e o "Tocar a Prévia" da criança é o teste |
| `fixed-vs-read` (`follows`/`box-marks`, exploração livre) | um tiro lido longe do 400 fechava "segue a nave"; as marcas com o número escrito e a nave no 400 fechavam por coincidência | no modo livre, `follows` pede dois tiros lidos com a nave em lugares diferentes; `box-marks` só com o número lido |
| `invincibility` (exploração livre) | trocar a proteção no meio das batidas fechava a meta da proteção nova sobre batidas decididas pela outra | no modo livre, trocar a proteção recomeça as batidas |
| `spawn` (`same-fall`, exploração livre) | medir de 20 em 20 antes de 40 em 40 nunca comparava | no modo livre, as duas medidas guardadas e iguais, em qualquer ordem |
| `lighthouse-walk` (`step-speed-*`, exploração livre, o tamanho do passinho da Nave) | um quadro só, ou um passinho de 33 ms na velocidade de verdade, fechava a meta; trocar o passinho no meio da caminhada misturava as marcas | no modo livre, `LIGHTHOUSE_WALK.runSeen` passinhos seguidos em câmera lenta; trocar o passinho volta ao começo (as escolhas ficam) |
| `lighthouse-key` (`not-flips-*`, o caso do não da Ilha do Farol) | nova (02/11/2026): uma tentativa só não compara as duas perguntas | as DUAS perguntas testadas com a MESMA chave (`asked-*` guarda cada situação); trocar a chave ou a pergunta limpa a tentativa; o modo liga pelas metas (`lighthouseKeyNotCase`), e a porta do Farol fica igual |
| `score-goal` (cena nova, a meta do jogo da Nave, Dia 5) | nova (02/11/2026): a vitória por acaso no começo da partida, ou a placa "testada" fora da partida | `igual-conta` só com a vitória no 26 com ≥; `maior-pula` só com a vitória no 27 com > (o 26 passou à vista); `placa-fixa` só no MEIO de uma partida (um acerto, sem vitória); trocar o sinal recomeça a partida; o caso só escolhe o sinal |
| `velocity` (`moves`/`left`, exploração livre, o cacto do Corre Dino) | começando pelo −5, `moves` e `left` caíam no mesmo passo e o número positivo nunca era testado; um passo de 5 px fechava a meta | no modo livre, `moves` é o positivo levando para a DIREITA e `left` o negativo para a esquerda, cada um com três quadros naquele sentido (`drive.steps`); `stopped` segue depois de `moves` |
| `restart` (`clean-track`, exploração livre, o Corre Dino) | a comparação obrigatória (só depois de `screen-only`) prendia quem começava tudo de novo primeiro: via a pista limpa e a meta não caía | no modo livre, `clean-track` cai com `match.cleared > 0` (o recomeço TIROU cactos que estavam na pista), em qualquer ordem; fora dele continua pedindo `screen-only` antes |

⚠️ **Dois recomeços na exploração livre (02/11/2026).** O `reset` livre é o "Recomeçar experiência" do
rodapé e APAGA as descobertas (`stepExperiment` volta a `initialExperiment`). O "Voltar ao começo" que
algumas telas têm no meio dos controles (`RESTART_CASE_SCENES`: `two-clocks`, `velocity`,
`collision-pair`, `invincibility`, e desde a frente C do Corre Dino `number-line` e `acceleration`) é a
ação `restart-case`: o mesmo recomeço do `reset` do motor, que guarda descobertas e escolhas (na
`acceleration` livre, a pergunta como a criança deixou; fora do modo livre o recomeço religa a condição
de fábrica). Fora do modo livre ela não faz nada. Os recomeços do motor dentro de um
gesto (`shield`, `command-target`) partem de `initialScene`, nunca de `openScene`: o gesto pode estar nas
ações do caso, e `openScene` as repete (recursão sem fim). Testes: `livre-revisao.test.ts`.

Regras que saem da tabela:
- Meta de COMPARAÇÃO pede o primeiro termo visto antes: `stopped` depois de `moves`, `landed` depois de
  `floating`, `alike` depois de `stairs`, `axis-decides` depois de `two-sides`, `size-apart` depois de
  `crop-whole`, `score-start` depois de `score-idle-wrong`, `restarted` depois de `screen-only`.
- Chegar não é reenviar: `origin` pede CHEGAR em 0, 0 vindo de outro lugar; `target` pede mudar o tamanho.
- Meta de tempo conta QUADROS da cena, nunca chamadas de `advance`.
- O deslizante do player manda o valor ao motor só quando a mão SOLTA (regra do `Medida`, member-shell): a
  passagem por valores intermediários derrubava meta (arrastar o fogo de 40 a 0 fechava `even-step`).
- ⚠️ Missão VAZIA reprova (`evaluateExperimentation`): um filtro de `targets` que não casa nada faria a
  atividade passar com evidência zero, em silêncio.
- A `jump-sound` pede a montagem FICAR no arranjo descoberto (`settled`: o som no pulo), só quando a
  atividade cobra essa meta; `pedidoDoArranjo` diz o que falta. ⚠️ Condição de conclusão que a faixa não
  mostra vira META, não `settled`. Substituído (16/09/2026): a `layers` exigia no `settled` o Dino de volta
  na frente → a meta `back-in-front`, porque a faixa dizia "2 de 2" sobre uma cena que não concluía.

### O caso da atividade (`setup`)

⭐⭐ É o que faz um modelo render mais de um uso: o elenco troca QUEM está no palco; o `setup` troca DE
ONDE ele parte (`actions`) e O QUE conta como descoberta (`goals`).
- `openScene(start)` abre a cena de verdade; `initialScene` é o mundo de fábrica. As ações do caso passam
  pelo motor (é o que garante um estado alcançável) e ⚠️ a evidência é zerada depois delas. Toda abertura
  passa por `openScene`, inclusive o `reset` (recomeçar volta ao CASO).
- `reset` e `hint` são recusados dentro do caso (`isSceneSetup`). `goals` só vale na experimentação; na
  demonstração o campo é recusado (campo sem efeito é armadilha para quem autora).
- `sceneTargets(activity)` é a fonte única do que a atividade cobra; `evaluateExperimentation`, `sceneGoals`,
  `settled` e `sceneSuccess` recebem a lista.
- ⚠️ `setup` é PÚBLICO (`PUBLIC_ACTIVITY_FIELDS`): sem ele, o navegador abriria o mundo de fábrica enquanto o
  servidor avalia o caso do professor.
- Um caso não abre com um salto parado no chão (`setup: [jump]` sem relógio): o motor desfaz o salto. Salto
  com relógio segue abrindo no ar.
- ⚠️⚠️ **O caso não pré-semeia a memória do gesto** (`esquecerOGesto`, `esquecerOGestoDaSegundaMetade`,
  `esquecerOGestoDoNucleo`). O mundo é do professor; a história é da criança, e começa vazia. Sai tudo o que
  CONTA gesto (apertos, tiros, trocas, escutas, batidas, sorteios, traços) ou guarda "onde eu estava"
  (fantasmas, âncoras, rastros, marcas do papel e do mapa); fica o que é MUNDO. ⚠️ Campo novo que conta
  gesto entra nessas funções no mesmo commit: a lista cresceu em rodadas de review, sempre pelo campo
  esquecido. Os casos que confundem:
  - o DERIVADO vai com a população: os contadores da `crowd` são recalculados dos cactos que sobraram
    (`born − removed − vivos` virava negativo e a `cleanup` abria com os números se desmentindo);
  - na `random` e na `acceleration` os cactos do caso SÃO memória (as raias sorteadas, a fileira dos 5
    segundos) e saem; na `cleanup` saem os que já estão fora da tela; na `pool` sai a pista inteira e fica
    só a chave da reciclagem; na `delta-time` sai a corrida e fica só o modo;
  - o pico de um salto do caso que já pousou sai (o primeiro salto da criança fechava `other-height`); com
    o Dino no ar o voo é mundo e fica;
  - a `group-loop` NÃO zera `hunt.ticks`: as distâncias SÃO o relógio, e zerar trocaria o mais perto no
    primeiro quadro;
  - `clock.carry` zera: o caso não deixa meio quadro adiantado.

### Demonstração

- `isSceneScript` valida a forma E toca o roteiro (`playsOut`): cada `waitFor` precisa acontecer, depois de
  um `advance` na última ação do passo. ⚠️ Sem roteiro autoral, a demonstração com `setup` confere o roteiro
  do MODELO a partir do caso (`isDemonstrationActivity`): um caso que já liga a reciclagem faria o
  `waitFor: 'grows'` da `pool` nunca chegar. O roteiro usa `SCENE_LIMITS.scriptAdvance`; o caso, `advance`.
- ⚠️⚠️ A etapa consome o `advance` INTEIRO (`stepDemonstration`): o `waitFor` é a promessa conferida na
  autoria e não encurta o tempo (encurtado, "avance 1 s" virava 2,5 px). A sobra de um tique abaixo de
  0,001 s é consumida na hora, nunca descartada. `session.test.ts` toca os 45 roteiros com o relógio REAL do
  player (quadros com tremida, semente fixa): fatias exatas não pegam esses defeitos.
- Roteiro que ENCOLHEU desde a sessão guardada recomeça a demonstração do zero, sem perder `viewed` (rever
  nunca desconclui).
- `presentation`: `guided` (as etapas à vista) ou `inline` (o roteiro com um ▶ e nada mais, no meio da
  explicação). O motor é o mesmo.
- `highlight: 'compare'`: `SCENE_COMPARISONS` + `sceneShowsComparison(cena)` são a lista única (o "Guardar
  este jeito" e a comparação no player, a opção "Comparação" do admin). `isSceneScript` segue aceitando
  `compare` em qualquer cena: o roteiro antigo abre, o destaque não desenha nada e o admin avisa.
- Descoberta feita durante a demonstração não credita a criança (`sceneEvents`).

### A Cena Viva no quiz de previsão (11/12/2026)

- `predictionScene` continua uma lista FECHADA: cada id é uma demonstração desenhada no member-shell,
  e uma cena sem desenho mostraria à criança a de outra pergunta. A Cena Viva entra como UM id a
  mais (`'cena-viva'`, `learning/scene/cena-viva-previsao.ts`), o primeiro que não é de um curso: o
  palco parado vem do bloco, em `predictionStage` (cenário, elenco de 1 a 6 personagens prontos, um
  de cada, numa casa 6 × 4, e o placar de 0 a 3 estrelas opcional).
- `validatePredictionQuiz` exige o palco na Cena Viva e recusa palco em outra cena; o
  `isManifestQuiz` passa por ela. O palco não tem gabarito e vai à criança copiado campo a campo
  (`copiaDoPalcoDaPrevisao`). Quem mais lê: o DTO e a projeção do members, a importação e o
  construtor do admin, o player do member-shell. Testes: `tests/manifest-quiz.test.ts`.

### A previsão é seletiva; a pergunta final continua sendo da cena

⭐⭐ `SCENE_QUESTIONS` mantém modelos de previsão e a explicação das cenas num só lugar. Desde
21/09/2026, porém, o modelo de previsão é material de **autoria**, não conteúdo herdado pela criança.
- `scenePredictionTemplate(block)` devolve o modelo que o admin pode copiar para o bloco.
- `blockPrediction(block)` devolve somente `block.prediction`. Sem escolha explícita do autor, a experiência
  abre direto e `publicInteractiveBlock` não inventa um palpite.
- `blockCheckpoint(block)` continua sendo a porta da pergunta final: o campo do bloco vence e, quando não foi
  dispensada por `semPerguntaFinal`, vale a pergunta do modelo vestida pelo elenco.
- A previsão não vale nota e é PÚBLICA inteira (`correctChoiceId`, `revealOn`, `shows`, copiados campo a
  campo): o player precisa deles para retomar o palpite. O gabarito da PERGUNTA segue podado.
- Toda previsão do modelo tem `revealOn` (a meta que a bancada de hoje faz cair e que MOSTRA a resposta) e
  `shows` em toda opção errada (o que a cena mostrou, no PASSADO). Previsão escrita numa demonstração pode vir
  sem `revealOn` (volta no "Você viu tudo!"). `questions-order.test.ts` cobra no modelo e nos manifestos v6.
- `isInteractiveBlock` recusa `revealOn` que não é meta da cena. ⚠️⚠️ Só na AUTORIA: o
  `isPublicInteractiveBlock` roda no NAVEGADOR, contra o catálogo do navegador, então descarta o `revealOn` e
  lê a atividade por `sceneActivityForReading`. Com o members um deploy à frente, uma meta nova derrubava a
  atividade inteira em "precisa de uma configuração válida".
- A cena aceita pergunta anexa (`block.checkpoint`): a sessão mora em `answers.sceneCheckpoint`, e não mais
  na chave `answers.checkpoint` da alternativa escolhida (era essa colisão que proibia a pergunta).
- ⭐⭐ **`block.semPerguntaFinal`** (17/09/2026, decisão da dona): a aula dispensa a pergunta do fim daquela
  cena, e a criança só mexe. Escrever a sua TROCA a pergunta; este campo a TIRA — é a única porta para isso.
  Campo de BLOCO (mora ao lado do `checkpoint`, não na atividade), só `true`, e `isInteractiveBlock` o recusa
  fora da experimentação de cena ou junto de um `checkpoint` escrito (campo sem efeito e ordens contrárias).
  Sem pergunta, quem conclui o bloco e a seção é a DESCOBERTA, e o palco mostra a frase de sucesso na hora
  (`SceneConclusion` já fazia isso). Fora do core: o `InteractiveBlockSchema` do members (campo de bloco não
  declarado é recusado com 400) e a caixa "Esta cena entra sem a pergunta do fim" no editor do admin, que sai
  na troca de tipo (`trocarTipo`). Primeiro uso: `stage-size` e `screen-reader` da Aula 1 do Corre Dino, que
  tem quatro cenas seguidas e daria oito momentos de responder na primeira aula da criança.
- A explicação dá a palavra final (`withAttachedQuestion`). Enquanto a cena não fecha, a pergunta não
  reprova; errar e não ter respondido têm recados diferentes, sem nunca dizer qual é a certa; uma resposta
  que não é opção da pergunta de agora devolve `PERGUNTA_MUDOU`, que o player reconhece para oferecer "Abrir
  de novo" (`tests/learning-player-consertos.test.ts`).
- A opção errada é o erro típico PLAUSÍVEL, nunca espantalho. ⚠️ A ORDEM das alternativas é conteúdo: a
  certa não fica sempre no mesmo lugar nem alterna em vaivém (`questions-order.test.ts` mede no catálogo e
  na ordem real de cada curso). Mexeu numa ordem, rode o teste. ⚠️ Id de escolha que muda de SENTIDO ganha id
  novo (o palpite guardado e o relatório mostram a frase pelo id); frase reescrita com o mesmo sentido fica.

### O relógio de quadro fixo

⭐⭐ O mesmo tempo dá o mesmo mundo em qualquer fatiamento: o ▶ em fatias irregulares, o botão de passo e o
roteiro. `SCENE_FRAME_RATE` (`actions.ts`) é o ritmo de cada cena com tempo e a régua de legalidade do
`advance` (cena fora dela não tem relógio); o porquê de cada número está no comentário da tabela. Cite a
constante (`sceneFrameRate`, `sceneLongFrame`), não copie os números.
- ⚠️⚠️ O motor ACUMULA (`clock.carry`) e roda a lógica uma vez por quadro inteiro (`umQuadro`). A sobra é
  FRAÇÃO de quadro, nunca segundos (em segundos, subir o ritmo de uma cena soltaria vários quadros de uma vez
  numa sessão salva). O quadro só fecha quando o tempo dele PASSOU; a folga `1e-6` é de quadro (20 fatias de
  0,05 s somam 0,9999999999999999). Número por segundo entra dividido pelo ritmo, e com ritmos inteiros a
  conta fica exata.
- `sceneStepLabel`/`sceneStepSeconds`: "Avançar 1 quadro" anda um quadro onde o quadro é o assunto; "Um
  passo" anda os quadros inteiros mais perto de 0,2 s. A `once-vs-always` é a exceção didática: usa
  **"Avançar 1 passo"**, anda um quadro por clique e não oferece ▶ nem velocidade, porque o piloto ainda
  não apresentou a palavra "quadro" e a contagem precisa ficar sob o controle da criança. ⚠️ `frames` e
  `delta-time` ficam "Um passo" de propósito (lá "quadro" é o desenho da animação, ou o quadro de outro
  computador).
- ⚠️⚠️ Nas cenas de `sceneLongFrame` o GESTO recomeça o quadro (fim do `stepScene`, e o `undo` do
  `stepExperiment`); a mesma régua liga a barra do quadro em andamento no player.
- A legenda de um `advance` que não fecha quadro FICA (zerada, piscaria a cada fatia do ▶). Nas cenas de
  salto sem nada no ar e na `restart` fora da partida o `advance` também não a apaga.
- ⚠️⚠️ `SESSION_LIMITS.advanceSeconds`/`advanceFrames`: o comando da CRIANÇA pede no máximo 1 s e 30
  quadros (é CPU do members por requisição); o caso e o roteiro não passam por aí. Fixture de teste que manda
  `advance` maior na experimentação reprova: fatie (`tempo(n)` em `tests/fixtures/exploration-paths.ts`).
- **Quando o ▶ para ou solta.** O player e a bancada do "Agora é sua vez" leem só duas funções do motor:
  `sceneClockShouldStop(cena, antes, depois)` (nas três cenas de salto, nenhum voo depois do tique; o Dino
  sem gravidade passando de `PARADA_DO_SALTO`, pela `sceneJumpLeftView`; a batida da `circle-collision`, pela
  `sceneClockReachedStop`) e `sceneGestureRunsClock(cena, comando, depois)` (`true` solta, `false` para,
  `null` deixa: `jump` solta; `connect` pela `sceneConnectRunsClock`, em que desligar a gravidade acima da
  parada PARA; `start` na `restart` e na `score` com a partida jogando solta). `relogio-do-player.test.ts`
  trava as duas.
  Substituído (16/09/2026): uma cópia dessas regras em cada tela → as duas funções do core, porque a bancada
  da vez tinha divergido e não parava o ▶ com o Dino no chão.

### Texto e elenco

- **Um narrador por coisa.** A legenda (`state.caption`) é do GESTO e dura um passo: o `stepScene` a zera em
  toda ação que não é `hint` nem `advance`. A situação (`sceneSituation`) descreve o ESTADO quando não há
  legenda (⚠️ a legenda vem NA FRENTE da situação, então ela também é narradora); a faixa (`sceneReadout`)
  dá até três números. ⚠️ Nenhum dos três diz a REGRA da cena nem a resposta da previsão: a regra mora no
  `success` e na explicação. Não reintroduzir legenda "de estado" (que repete a situação) nem legenda que diga
  a regra: mais de 30 saíram por um dos dois motivos. `observe()` não escreve o `label` da meta na legenda (o
  `label` é a conclusão; quem comemora é a moldura do player).
- **A pista.** O nível 1 é a situação + o degrau (`sceneHint`): mudou a frase da situação, confira a pista 1 com
  elenco de nave. `degrau` responde primeiro aos estados sem saída e à meta que FALTA; depois a escada do
  modelo PULA o degrau cuja meta já caiu (`PISTA_DA_META`), e sem degrau restante vem o `pedido` da meta que
  falta. `sceneHintStep` devolve o texto com as metas do degrau, e o player troca a caixa por "✓ Feito!"
  quando `sceneHintDone`. ⚠️ A pista do manifesto vence a do modelo (`learningHints`): onde a do modelo é
  melhor, o manifesto fica sem pista.
- **`pedido`** (obrigatório em `SceneGoal`) é o gesto que a meta pede, com o nome do botão da bancada de
  HOJE; é o que o "Conferir" e o "Ainda falta" dizem no lugar do `label`. Nunca o resultado dela nem o de
  outra meta; sem pronome; o tempo é "deixe o tempo passar" ou o ▶ (o botão de passo tem dois nomes), e na
  `acceleration` é o botão "Passar 5 segundos". ⚠️⚠️ `pedidos-no-motor.test.ts` confere RODANDO O MOTOR: o
  texto igual ao do catálogo, a meta cair pelo pedido isolado, o "Conferir" em cadeia fechar a cena (também
  nos casos dos manifestos v6) e a meta do `revealOn` MOSTRAR a resposta antes de cair (as exceções ficam
  comentadas em `revelaNaConclusao`).
- `sceneSuccess(cena, elenco, metas)`: a frase da missão restrita (`successNoCaso`, chave = as metas em ordem
  alfabética unidas por `+`), senão a de sempre. Player e avaliador leem a mesma.
- **Elenco** (`cast.ts`): troca NOMES e DESENHO, nunca o motor. `castText` flexiona artigo, contração, plural
  e o adjetivo predicativo ("a nave está escondida"). ⚠️⚠️ Texto que o elenco veste NÃO usa pronome de
  terceira pessoa (`ele`, `dele`, `nele`): a régua só flexiona o que está colado ao nome, e decidir o
  referente não é coisa que varredura faça. Repita o nome. Vale para catálogo, perguntas, pedidos e legendas
  do motor (`cast.test.ts` varre o texto que o elenco realmente veste).
- `quantos(n, um, varios)`, `decimal` e `numero` (vírgula e o sinal de menos U+2212) moram no `cast.ts`
  porque motor, faixa e bancada escrevem número na tela. `readout.test.ts` varre faixa, situação e legenda em
  TODO passo do roteiro de cada modelo. Na faixa, `liga(on, gênero)` concorda com o rótulo.
- **Figura**: `actorFigure(cast, papel)` = a declarada; senão a que o NOME pede (`figureFromName` sobre
  `SCENE_FIGURE_NAMES`); senão a de fábrica do papel. ⚠️⚠️ Derivar do nome é o que dá o desenho certo aos
  manifestos publicados sem `figure`. ⚠️ Os nomes vão num `Map` ("constructor" num objeto literal devolveria
  uma função do protótipo). "bala" não é sinônimo de tiro: no Brasil é doce. `castText` apara o nome (o
  editor do admin guarda como digitado).
- **Cenário**: ⭐⭐ `sceneCenario(cast, cena, declarado?)` responde QUAL JOGO a cena retrata —
  `corre-dino`, `nave`, `gorilas` ou `meu-jeito` (`cenario.ts`). Era `sceneWorld`, que só dizia
  `terra`/`espaco`; isso bastava enquanto o mundo era um retângulo de cor e deixou de bastar quando o
  palco passou a desenhar a ARTE DO JOGO. O campo `activity.cenario` (opcional, escrito pelo professor)
  VENCE; sem ele vale a derivação, que é o que mantém de pé os manifestos já publicados.
  A régua, na ordem: nave, asteroide, tiro, gorila, banana ou prédio desenhado → aquele cenário; senão,
  papel desenhado DECLARADO com figura do Corre Dino → `corre-dino`; senão, pedra ou chama → `meu-jeito`.
  ⚠️ Papel não declarado não puxa para o Corre Dino (o editor do admin avisa esse caso).
  ⭐⭐ **Os 38 blocos de cena dos três cursos v6 DECLARAM o campo** (20 `corre-dino`, 8 `nave`, 10
  `meu-jeito`), então na prática a derivação é rede, não o caminho: quem manda é o CURSO, e uma cena do
  Desafio montada com o elenco de fábrica do Corre Dino continua mostrando a nave. Quem escreve o campo
  é a receita histórica (`CENARIO_DO_CURSO` em `docs/aulas-interativas-legado/qa/cenas-editorial.ts`), e
  `packages/core/tests/learning.test.ts` cobra as duas metades: toda cena declara, e o que ela declara
  é o cenário do curso dela.
  ⚠️⚠️ Quem pergunta por chão usa **`cenarioTemChao`**, nunca uma comparação com literal: `gorilas` tem
  chão apesar do céu escuro, e `meu-jeito` não tem apesar de não ser o Desafio. E quem pergunta por céu
  escuro usa **`cenarioEscuro`**: são duas perguntas diferentes desde que o registro passou de dois
  mundos para quatro cenários, e confundi-las põe o cromo claro sobre a cidade noturna dos gorilas.
  ⚠️ O campo atravessa a fronteira inteira: `PUBLIC_ACTIVITY_FIELDS` nos dois tipos de atividade e o DTO
  TypeBox do members (`SceneCenarioSchema`) — sem ele lá, o `normalize` do Elysia tira o campo do payload
  em silêncio e o player volta a derivar.
- `sceneEmitsSound(cena)` decide o "Ligar som" pela legalidade da porta `sound` (hoje só a `jump-sound`);
  `session.test.ts` amarra a régua ao motor.

### Por cena: o que não é óbvio

A regra de cada meta está no motor, comentada. Aqui fica o que costuma pegar quem mexe.

**A tela e o mundo**
- `once-vs-always`: `ONCE_GOAL_CARDS_BY_PRESET` declara qual ficha comprova cada meta; não deduza a
  missão pelos ids históricos `paint`/`create`. No piloto, a nave já existe e a única ficha é `move`:
  a criança testa em `Ao iniciar`, recomeça e testa a mesma ficha em `Enquanto estiver rodando`; as metas
  `once` e `always` guardam essa comparação. O validador rejeita qualquer área desconhecida antes de ler
  os demais campos do retrato.
- `coordinates`: a tela é a do CASO (`place.width`/`height`; a ação `stage` só num caso). O endereço usa
  `SCENE_LIMITS.addressX`/`addressY`: ⚠️ `placeX`/`placeY` medem a tela do Corre Dino para `draw-loop` e
  `hold-vs-press`, e alargá-los mudaria essas cenas. O fantasma fica onde a sequência no mesmo eixo e sentido
  começou.
- `screen-reader`: `description.said` é a frase ouvida COM texto e a subida de `listens` faz o palco falar.
  `sceneDescriptionSays` reconhece objetivo e controle por RADICAL, sem acento; ⚠️ "espaço" e "foge" são
  EXATAS ("espaçonave", "fogo"), a letra "a" não é tecla, e "espaço" depois de palavra de lugar ("no
  espaço") não é a barra.
- `stage-size`: `resized` e `target` só com a BORDA à vista.
- `draw-loop`: o Dino anda uma casa por quadro, desenhado ou não (`render.x`); `render.drawn` guarda ONDE
  estão os desenhos, e `drawLoopOnScreen` (= o tamanho dessa lista) é o número da faixa e do palco. O quadro
  limpa antes e desenha depois; ⚠️ as chaves `loop`/`erase` não zeram o rastro, só o quadro limpa.
- `world`: criar e desenhar são independentes; `hidden` cai pelos dois caminhos.

**O Corre Dino**
- `gravity`: a gravidade age NO AR, por trechos (`flight.base`): ligar ou desligar no meio recomeça o trecho
  da altura e da velocidade de agora, sem teletransporte. `floating` passa de `SALTO_SEM_VOLTA`.
- `impulse`: o pulo guarda a marca e o impulso anteriores (`flight.before`/`beforeForce`); `other-height` pede
  o impulso máximo numa das marcas e `DIFERENCA_DE_ALTURA` entre elas.
- `jump-sound`: abre com o impulso máximo (dois Espaços no mesmo pulo); `sound.beats` é a linha do tempo;
  `quiet-air`, `key-sound` e `tap-sound` são `soNoCaso`; a conclusão pede o som no pulo ligado (`settled`).
- `layers`: três metas em ordem (`front`, `covered`, `back-in-front`). ⚠️ `pilha: 'camadas'` (só nesta cena,
  PÚBLICA) apresenta a pilha como o painel Camadas do Pinta, que se lê AO CONTRÁRIO da lista de blocos do
  Estúdio: muda só o texto que fala da lista (faixa, pedidos, pistas via `LAYERS_CAMADAS` e
  `sceneHintsFor`, bancada); ações, metas e motor são os mesmos. Ausente = `blocos`.
- `spawn`: ligar o relógio guarda o trecho sem relógio (`crowd.untimedBorn`/`untimedSeconds`).
- `cleanup`: abre com `CACTOS_DA_LIMPEZA`; "na tela" é `sceneCactiOnScreen` (0 a 480) para faixa, retrato e
  palco; `invisible-stored` pede DOIS fora da tela ainda no grupo.
- `game-state`: `waiting` pede 2 s na tela de início com a peça dentro do Se e nenhum nascimento; mudar a
  peça limpa a pista.
- `controls`: o Enter fecha `start-key` com ou sem o fio do toque; o toque exige o fio.
- `restart`: o toque é `start {input: 'tap'}`, resolvido pela TELA e pela escolha do fim; tocar jogando não
  faz nada (no jogo é o pulo).
- `hitbox`: a área é dita em PORCENTAGEM, como no Estúdio (`sceneAreaPercent` sobre `HITBOX_DINO_SIZE`), e o
  motor guarda a largura. Abre em 130% com o cacto a 149; `contact` pede o vão visível
  (`HITBOX_VISIBLE_GAP`) e `area-contrast` pede DIMINUIR a área depois de `contact`.
- `score`: mudar a peça zera pontos, sobra e fileira.
- `random` e `acceleration`: ⚠️⚠️ o sorteio é DE VERDADE e viaja no gesto (`sample.unit`, o `Math.random()`
  do navegador); o motor só o transforma e o servidor refaz o mesmo mundo. Não têm ▶ geral: o tempo mora no
  gesto ("Passar 5 segundos"). Na `acceleration` a condição nasce ligada e IMPEDE diminuir, sem puxar a base
  de volta para −9; com a base já abaixo, a pista manda recomeçar.
- `velocity`: usa `SCENE_LIMITS.driveX`/`driveY` (a faixa fora da tela, com y negativo, onde a pedra do
  Desafio nasce); o quadro parado também conta passo e rastro.
- `variable`: guardar a primeira vez CRIA a caixa (guardar 0 vale); somar sem caixa é recusado com legenda.
- `lives`: `shoot` soma ponto e as vidas ficam; `lifeline.last` guarda a causa para o palco.

**O núcleo do Iniciante 2D** (réguas em `nucleo.ts`)
- `hold-vs-press`: UMA tecla (`hold`); o `press` é o "Apertar uma vez", que afunda e solta. Afundar leva as
  duas raquetes ao começo, e o caso não deixa a tecla segurada.
- `group-loop`: as distâncias vão e voltam com o relógio (`huntDistances`); `hunt.measured` é a foto de cada
  régua, e `nearest` compara a foto. `auto` é a troca do mais perto depois de `HUNT_LOOP_SEEN_TICKS` de laço
  ligado; `choose` com o laço ligado é recusado.
- `enemy-type`: a porta `copy` (copiar a ficha ao nascer); `all-change` no quadro seguinte à mudança, com dois
  antigos na tela; `copied` com um antigo no número velho e um novo no número novo. A pista cheia tira o mais
  antigo em vez de recusar (a recusa deixava `copied` impossível).
- `camera`: `window` pede a janela MUDAR de lugar com a câmera seguindo, depois de o Dino ter sumido; `follows`
  pede ligar a câmera com o Dino FORA. `CAMERA_WALK_MAX` é o fim do "Andar"; o motor aceita o mundo inteiro.
- `contact`: as duas regras ao mesmo tempo, uma pista cada; o encosto é distância 0 dos desenhos
  (`contactTouching`; o palco posiciona com `CONTACT_DRAWINGS`). Um "fim de jogo" recomeça as duas pistas.
- `cooldown`: os tiros VOAM; `burst` no terceiro tiro sem recarga em 1 s de relógio; `spaced` pede o vão à
  vista; o aperto recusado aparece por `COOLDOWN_REFUSED_SECONDS` e some. Recarga abaixo de 0,001 s acabou (a
  sobra binária recusava o tiro de quem esperou).
- `aim`: o tiro sai com "Atirar" e o acerto é conferido no TRECHO do quadro (`aimDistanceToPath`); sem legenda
  de quadro (dependeria da fatia do ▶). O acerto no disparo (alvo em cima do Dino) não fecha `follows`.
  `AIM_TARGET_MARGIN` é a folga da bancada; o motor aceita a tela inteira.
- `diagonal`: sem relógio; o gesto é `stride` ("Andar 1 segundo"). `faster` e `same` são comparações com os
  fantasmas; a distância vem dos componentes sem arredondar.
- `tilemap`: a marca é da CASA (`tilemapMark`, `#3:4`, com o formato travado por `TILEMAP_MARK`) e só as
  vivas contam; `coin-row` olha só a linha escrita (`isTilemapCoinRow`).

**O motor e a porta do 3D**
- `pool`: o cacto atravessa com um NÚMERO (`nursery.onScreen`); sem reciclagem cada saída fabrica o próximo,
  com reciclagem o mesmo número volta.
- `entity-state`: `brain-scope` guarda o estado em cada torre ou no jogo; no jogo, mudar uma muda as três
  (meta `shared`, a crença errada testável). `SCENE_ROLES` é vazio (são torres, não o elenco);
  `sceneBrainLabel` concorda com a TORRE ("parada", "mirando").
- `delta-time`: uma corrida até `DELTA_RACE.chegada`; `count` recomeça na largada.
- `circle-collision`: `encostam` compara `distance <= a + b` SEM arredondar (motor, palco e faixa fazem a mesma
  conta), e o relógio anda inteiros e só aproxima ATÉ a batida. Substituído (16/09/2026): comparar
  arredondando no milionésimo → sem arredondar, porque o relógio de quadro fixo deixa a distância inteira e a
  faixa dizia "ainda não" no instante da batida.
- `axis-z`: o y cresce para CIMA e o z NEGATIVO é o fundo (as convenções do Jogo 3D do Estúdio); a faixa pinta
  cada número com a cor do eixo (tom `leaf` no `SceneReading`).
- `camera-3d`: `facesAVista` é a régua ÚNICA das faces (motor e palco); nem faixa nem legenda contam cores,
  que é a tarefa da criança.
- `mesh`: `see-points` com `MESH_LEVELS`; `MESH_SKIN_LABELS` é como faixa, bancada e admin dizem os degraus
  (os ids não mudaram). `skin` pede a pele sobre pontos JÁ vistos (a revelação e a conclusão não caem no
  mesmo gesto).
- `pick-ray`: `PICK_BOXES` (a da frente é a menor); `scenePickPath(x, y)` devolve as caixas no caminho, da
  mais perto para a mais longe, e `scenePickLetter` dá a letra.

**O ateliê** (réguas em `atelie.ts`; o desenho é a nave do Pinta, e `SCENE_ROLES` fica vazio)
- `frames`: `paused-one` pede parar a prévia RÁPIDA depois de vê-la pulsar. ⚠️ `frame` com a prévia tocando
  no motor PARA a prévia e não conta meta nesse toque (o relógio do player para por fora: aba escondida, F5).
  `framesPreviewSlice(ritmo)` é a fatia do ▶ da prévia: um quadro da animação por fatia, mandado exato.
- `onion-skin`: o fantasma é o contorno TRACEJADO do fogo 1; as metas do `shift` pedem o quadro 2
  (`onionFireZone`).
- `symmetry`: os dois espelhos são DUAS chaves, como no Pinta (`MIRROR_MODES` com `xy`, `mirrorAxes`,
  `mirrorModeFor`, `mirrorCopyAxes`), sempre no MEIO do desenho; com as duas ligadas nenhuma meta cai. ⚠️⚠️ A cópia COLADA no traço não
  conta (`symmetryCopySeparated`): é o desenho da resposta errada. `mirror.strokes`/`copies` contam GESTOS,
  e é o que faixa e painel do professor mostram.
- `pixel-vector`: uma lupa para as duas pedras, e só o zoom conta (degraus em `LUPA`).
- `sheet-vs-sprite`: o jogo abre VAZIO (`sheet.loaded`) e em 54; `size-apart` pede o tamanho fora de
  `TAMANHO_PARECIDO`, depois de `crop-whole`. ⚠️ O `cut` é o "Quadro do recorte" da bancada (e o pulsar do
  fogo na parte 3 da demonstração): preso ao que cabe na largura de agora, ele carrega o jogo.
- `fill-stroke` e `shading`: os rótulos do Pinta; `shade` ligado com o sol já do outro lado também é `side`.

### Leitura do que está guardado, e deploy

- O retrato guardado passa pela hidratação antes do validador: `readExperimentSession` chama
  `hydrateSceneState` (o GRUPO ausente recebe o padrão de fábrica; o grupo presente vale como veio, inteiro) e
  só então `isSceneState` confere campo a campo. Desde 10/10/2026 todo checkpoint DEPENDE dela: os grupos no
  padrão nem são gravados (bullet abaixo). A cena vai gravada no pacote, e retrato de outra cena é recusado
  (as cenas dividem ids de meta).
- ⚠️⚠️ **O retrato grava só os grupos FORA do padrão** (`semGruposNoPadrao`, 10/10/2026). Inteiro, o estado
  de todas as cenas com os quatro retratos do Desfazer abria a 1,2 KB do teto de `MAX_LEARNING_STATE_BYTES`
  (32.000): no quarto gesto da `found-counter` (Cadê, aula 2) a gravação passou, o servidor voltou 400 e a
  criança via "Esta experiência mudou." sem nunca concluir. Hoje o caminho de descoberta de cada cena (o do
  fixture) fica abaixo da METADE do teto, e `retrato-enxuto.test.ts` reprova quem passar; num passeio
  aleatório de 1.500 gestos o pior caso medido foi ~15,3 KB (`fixed-vs-read`). ⚠️⚠️ A lista
  `gruposComPadrao()` e os padrões viraram FORMATO GRAVADO: grupo nunca sai da lista (o retrato que o omitiu
  deixaria de ser lido) e mudar o valor de um padrão muda o que as sessões guardadas leem. O leitor anterior também completa o
  grupo ausente, então não há ordem de deploy, mas os DOIS lados precisam da versão: o members grava o
  retrato, e o player o ECOA na tentativa (`controller.answers()`), que passa pelo mesmo teto. Members,
  community-kids e community.
- ⚠️⚠️ **Retrato incompleto é INVÁLIDO, e quem chama o trata como ausente** (17/09/2026): no members, a
  linha guardada que não hidrata vale como sessão inexistente — a cena recomeça limpa e a gravação nova
  substitui a linha. Antes ela virava 409 em toda gravação daquele bloco, para sempre.
- ⭐⭐ **A funcionalidade nasce na PRIMEIRA versão** (decisão da dona, 17/09/2026): nada de carimbo de versão
  das regras, flag de compatibilidade, tolerância a player anterior nem substituição de meta que saiu. Mudou
  uma regra? Muda para todo mundo.
- ⚠️⚠️ O pipeline NÃO garante a ordem dos serviços, e reimportar manifesto recomeça o progresso em andamento:
  a ordem (members ANTES de kids e community), a consulta ao banco e os manifestos estão em
  [`docs/aulas-interativas-legado/raio-x-implantacao.md`](../../docs/aulas-interativas-legado/raio-x-implantacao.md).

## Comandos (de dentro de `packages/core`)

| Comando | O quê |
|---|---|
| `bun test` | testes (rode com **sandbox off** — gotcha do monorepo) |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run check` / `check:fix` | Biome |

## Checklist antes de finalizar

`SectionCompletion.materialItems` seleciona IDs de arquivos de blocos `materials` explicitamente
incluídos em `blockIds`. O validador exige itens `file` existentes e o avaliador combina todos os
arquivos selecionados com outros critérios da seção, como 95% do vídeo. Progresso do download é
`answers.downloadedMaterialItemIds` na revisão corrente do bloco; o cliente não pode gravá-lo pelo
POST genérico de aprendizagem.

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Nada de framework nem de import de pacote de serviço/app entrou aqui.
- [ ] Subpath novo? Adicionou ao `exports` do `package.json`.
- [ ] Mudou contrato público? Ciente de que redeploya os consumidores (é dependência de todos).

## Ações iniciais das experiências (02/11/2026)

`scene/actions.isSceneSetupAction` é a régua única do Admin, da validação de manifesto e
de `openScene`. Reinícios (`reset`, `restart-case`) e pistas não são estado de partida.
Uma chamada direta com configuração inválida ignora essas ações, sem voltar recursivamente
ao próprio caso. `restart-case` continua sendo uma ação de interação nas cenas que a oferecem.

## Período confirmado de renovação (24/10/2026)

`@sistemazero/core/billing` valida períodos ISO canônicos e a evidência
`VERIFIED_PERIOD | REVIEW_REQUIRED`, sem dependência de framework. Período desconhecido
não vira concessão. `core/time.addUtcCalendarMonths` preserva a regra de calendário do
Members. A data financeira `paidAt` não substitui o início original de cobrança atrasada.

## Fronteira do fingerprint Molda e do contrato Python (LG07, 29/11/2026)

O cálculo Molda tem uma única implementação em src/creations/molda-content-fingerprint.ts.
Importe pelo subpath específico, sem reexportá-lo no barrel src/creations/index.ts. O módulo
content-fingerprint.ts de Studio/Pinta conserva seus bytes: o contrato Python assinado o empacota.
Acréscimos não usados também mudam composição/minificação, como demonstrou o CI. O módulo Molda
reutiliza canonicalJson/sha256Hex; mantém v1 e a exclusão de id/nome/datas/miniatura. O teste de
Envio em dia importa a função pelo arquivo próprio. Qualificar perfil sem regeneração e as
impressões digitais no GitHub; não excluir entradas da assinatura nem trocar imagem por acaso.

### Identidade institucional versionada (revisão 001, 29/11/2026)

`institutions/identity-sync.ts` exporta os schemas `InstitutionIdentityCommand`, `InstitutionIdentityReceipt` e a prévia `EnrollmentChildAuthorizationPreview`. Referência estável identifica origem e sujeito; versões positivas de inteiro PostgreSQL controlam `prepared|active|ended`. Preparação não significa autorização; tombstone vence versões antigas. Auth possui o ledger e a projeção; Institutions possui a confirmação canônica e sua fila de entregas. Não derivar autoridade de um convite pendente ou da mera criação de perfil.


## Paginação das duplas (FAM89,05/12/2026)

`SharedLearningSessionListSchema` é o envelope canônico: sessions(limit20), nextCursor e hasMore.
Cursor UTC6 tem perfil e finalidade guardian_sessions/learner_sessions. Não reduzir timestamp
para Date/milissegundos nem aceitar array legado como página. Continuação não concede licença
ou guarda; a fonte atual continua obrigatória em cada leitura.

## Página do Mural da família (FAM-90, 05/12/2026)

`family-membership/family-showcase.ts` publica query/cursor/view fechados, com UTC6,
viewer, rosterHash e continuação coerente. O limite 48 é por resposta, nunca quota de jogos.
O módulo continua seguro para browser: o hash é calculado no Hub, sem crypto de servidor no DTO.
A validação de transporte aplica-se a cada página; a coleção acumulada pela interface pode
conter mais de 48 itens e não deve ser revalidada como uma única página de transporte.


## Papéis de arquivos Python e grafo de imports (10/12, motor isolado)

`studio/python-file-roles.ts`: correspondência privada entre arquivos de snapshots
verificados. Entry point é raiz pela configuração; demais papéis exigem namespace
próprio do host, fonte/SDK atestados. `StudioPythonFileNamespaceRequiredError` pede
a projeção quando ela ainda não existe; não é erro do aluno nem fallback por nome.
`target`, `modelFile` e `reached` não importam nem executam programas. `pairs` devolve
cópias. Nomes/paths são retornados para preparar sondas dos arquivos REAIS, nunca
reescritos no projeto. Um candidato precisa ser observado/julgado depois.

`prepareStudioPythonNamespace.importGraph()` conserva a origem de cada import no
instante da projeção, mesmo quando o alias depois é sobrescrito. O histórico é por
import, não por exportação de star; retorna registros copiados. Work/bytes continuam
limitados. `STUDIO_PYTHON_NAMESPACE_MODULES_MAX` é o único teto conjunto de módulos
SDK/próprios/namespace, compartilhado com o mapeador. O teto do inventário só do SDK
é separado. Empate e duas instâncias do mesmo arquivo nunca são resolvidos por
filename. Qualificação e limites atuais no plano dos objetivos semânticos.


## Origem de imports dos papéis Python (10/12, motor isolado)

`python-symbol-roles.ts` não usa mais a grafia do import como assinatura. O callback
privado `importIdentity` recebe owner/file/binding; sem ele a origem é desconhecida,
nunca nominal. O componente continua produzindo candidatos, não prova de execução
ou de uso de uma API. O host que fornece origem precisa usar fonte/SDK atestados.

`python-import-roles.ts` prepara esse callback a partir do namespace verificado.
`importGraph` agora conserva binding e índice de cada ocorrência, além da origem
antes de alterações posteriores. Origens SDK são canônicas; módulos próprios usam
papéis de arquivo e declarações usam o papel do binding. Múltiplas ocorrências têm
ordem preservada. Origem opaca/mutada não recebe nome nominal de fallback. Propostas
de declaração que entram novamente em um arquivo em preparação falham tecnicamente;
a proteção de recursão é retirada em finally, sem contaminar a próxima tentativa.

O mapa de arquivos inclui as inicializações dos pais de cada módulo filho que o
loader realmente carregou. Pais vêm da hierarquia real e podem ser pacotes próprios,
SDK ou namespace; só arquivos próprios viram dependências de arquivo. Não inferir
um __init__.py inexistente pelo path. Valores de module continuam sem ser JSON;
este suporte identifica dependências e não libera module como objetivo final.


## Caminhos de membros em módulos próprios (10/12, motor isolado)

`python-member-roles.ts` resolve caminhos explícitos de2 a32 segmentos a partir
do namespace alcançado e dos papéis de arquivos/bindings já comprovados pelo host.
`namespace.members()` fornece cópias dos slots projetados, com storage e origem;
não importa módulos nem executa getattr ou código para enumerar membros.

Cada intermediário exige módulo próprio concreto e correspondência única. O
segmento final exige binding de storage no arquivo atual, não igualdade de valor
nem grafia. Alterar uma função no mesmo storage não pode fazer o resolvedor
observá-la em outro lugar: a sonda precisa recusar o comportamento errado ali.
Um arquivo com duas instâncias carregadas, aliases indistinguíveis, propostas
conflitantes entre modelos e callback que aponta a binding inexistente falham
tecnicamente. Modelo inicial legitimamente sem o caminho pode ser complementado
pelo modelo final; não há veredicto de ausência ou aprovação por esse resultado.

Namespaces/objetos/sprites/SDK como intermediários ainda exigem prova própria e
não entram neste recorte. Índices de slots por módulo são preparados uma vez,
com orçamento global e snapshots limitados. O consumidor deve atestar os leases
de fonte/SDK e a autorização antes/depois, além de autorizar a execução. A normalização
de acessos vinculados dentro dos corpos foi acrescentada no lote seguinte; o
julgamento e os objetos/atributos locais continuam pendentes.


## Acessos vinculados fora dos hashes Python (10/12, motor isolado)

O analisador nativo emite `accesses` v1 com ID local, escopo, raiz vinculada,
caminho e modo read/write/update/delete. A tabela inventaria também operações
que não declaram uma variável; assinaturas usam tokens `access` e conservam o
token do vínculo raiz. Nenhum texto é substituído no hash e nenhuma fonte é
reescrita. IDs de acesso nunca servem como correspondência entre arquivos.
O leitor v2 confere referências, ordem dos IDs, escopos, nomes e orçamentos;
a tabela é opcional apenas para ler compilações antigas. O consumidor novo
exige capacidade `python-bound-member-evidence-v1` e tabela presente.

`python-access-roles.ts` associa o acesso a storage próprio ou origem SDK
curada, usando papéis já comprovados de arquivo/declaração. Preserva o modo e
o storage mesmo se a função atual for substituída; execução decide o resultado.
Raiz local/sombreada, objeto ou namespace opaco não ganha assinatura nominal.
Sem projeção há demanda explícita; sem prova o resolvedor fica sem assinatura,
não transforma acesso em binding nem usa grafia para desempatar. Guardas de
reentrada e atestação atual continuam obrigatórias.

O perfil alfa de arquivo não interpreta IDs locais de acesso: enquanto não tem
prova desses membros, não usa esse corpo como âncora de arquivo. O grafo de
imports e as correspondências únicas continuam disponíveis. Isso é conservador,
não é equivalência universal nem liberação do julgamento. Ainda faltam objetos,
sprites, SDK implícito/star e fluxo/conceitos locais.


## Handles de sprites em módulos próprios (10/12, motor isolado)

`projectSprite` usa o mesmo endereço com arquivo/hash e instância de cada módulo
das sondas de valor/função; não aceita resposta scalar/legacy nem objetos/SDK
como intermediários. O SDK ORIGINAL precisa anunciar a capacidade
`python-project-sprite-probes-v1`, além de module-probes-v1; um compilador mais
novo não supre essa capacidade. Nunca fazer fallback de leitura nominal.

A receita só prepara o alvo e o observador devolve a identidade reconhecida
pelo adaptador de tipos do SDK. Isso não comprova origem de classe imutável,
presença, renderização, posição, movimento nem objetivo pedagógico: antes de
julgar, ligar o handle ao frame autoritativo e aos critérios. O reconhecedor
existente cobre RawTurtle, Actor e pygame.Sprite; o aceite real deste lote usa
Turtle. As outras famílias exigem qualificação específica ao ampliar o uso.

O observador retém até 512 objetos emitidos por execução descartável, impedindo
reutilização de ID entre observações. Colisão, falta do adaptador, erro de dono
e esgotamento da cota são técnicos; objeto ausente/não reconhecido é observação
found:false. Não trocar o storage atual pelo objeto de origem de uma cópia.
Nenhum getter de objeto é percorrido por essa sonda.


## Pose de projectSprite no frame aplicado (10/12, motor isolado)

A nova capacidade `python-project-sprite-frame-v1` é independente da identificação
do objeto. O preparo de projectSprite exige ambas no SDK ORIGINAL, junto da
capacidade de módulos; não reclassificar um SDK anterior ou usar o compilador
como substituto. Sem contrato visual, a indisponibilidade é explícita.

O envelope de frame de projectSprite exige pose explícita: amostra aplicada
pelo renderer ou null. Campo ausente é falha técnica, não ausência de desenho.
Pose em valor/função é inválida, mesmo null; sprite não encontrado não pode
carregar pose não nula. A sonda antiga sprite conserva a pose opcional para
compatibilidade com distribuições imutáveis. Endereço/hash/instâncias continuam
validados contra a sonda original no canal da execução.

Posição do objeto Python não é posição apresentada. Os limites dos adaptadores
continuam relevantes: Turtle é o aceite real deste lote; Actor/pygame e outros
objetos exigem suas provas. A amostra não aprova um objetivo nem comprova todos
os conceitos/fluxos. Compor julgamento e migrar critérios ainda são gates.


Pygame e proveniência de desenho (10/12): o preparo de projectSprite verifica
`supportsPythonSpriteDrawEvidence` com as extensões do snapshot ORIGINAL. Para
python-pygame, exige `python-pygame-group-draw-evidence-v1`, além das capacidades
de módulo/sprite/frame. Um SDK anterior que só forneça pose derivada de rect não
é admitido como se trouxesse a evidência nova. Turtle/pgzero não herdam essa
exigência específica. A condição é compartilhada por Core, Members e sessão.
Não interpretar uma pose como visibilidade pixel a pixel ou conceito aprovado.


Assinaturas Python com raiz local (10/12, lote isolado qualificado):
prepareStudioPythonRoleResolution usa o binding léxico nativo da raiz junto ao
mesmo índice alfa dos tokens binding para path/mode de acesso. Conserva nomes
literais de atributos/APIs e read/write/update/delete; não consulta curadoria de
módulo para uma raiz local, mesmo homônima a import global. Isto identifica o
papel estrutural de uma função, não objeto runtime, propriedade renomeada ou
correção. As sondas/namespace públicos continuam restritos aos módulos próprios
atestados, e acessos com raiz de módulo mantêm a exigência de identidade curada.


Aceite do lote local: corpus48600681375 (35 casos/17 execuções), focal48600681918
(168 contratos), matriz48601946676 (1169 funcionais e tipos) e imagem48601946238
(12 cenários/252 observações). Fonte produtiva b8afc636d7, qualificada com perfil
na fonte ccb1a2b222. Isso não amplia prepareStudioPythonAccessIdentities para
objetos runtime nem constitui aprovação de objetivo. Conciliação da base e
julgamento/destinos/migração/desempenho público ainda impedem liberar o motor.
## Bloco Conheça a aula (11/12/2026)

`learning/conheca.ts`: o contrato do bloco `{ kind: 'conheca', tema }` (cinco temas: vídeo,
experiência, jogo, Estúdio, botões), os passos de cada tema com o controle REAL que apontam
(`CONHECA_ALVOS`) e as falas nos três jeitos (`estiloConheca`: `mostra` na Faísca, `tenta` no
Explorador, `dicas` nas demais faixas, nos adultos e sem faixa). Uma experiência serve a todas as
faixas: a autoria nunca escolhe faixa. Nunca trava a aula (`case` vazio em `requirements.ts`) e
`sectionCompletionIssues` recusa o bloco como critério. `conhecaParteIssue` só AVISA a autoria
quando a parte não tem o controle do tema. Entra no manifesto v5 (`isManifestContent`).

## Frases do Mural e do Clube (24/12/2026)

`@sistemazero/core/mural/frases` guarda as frases prontas do Mural e do Clube e as respostas do recado. A
tela oferece estas frases e o hub confere as do Mural (`ehFraseDoMural`): mudar uma delas muda a regra do
servidor, então o hub sai junto com o Kids. `PedidoMuralSchema.playId` é opcional e só vem no pedido já
publicado.

## Marcas das criações (24/12/2026)

`parent-controls/guardian-studio-games`: a criança resolve a marca com `deleted`, `applied` ou `restored`
(`STUDIO_GAME_MARK_CHILD_RESOLUTIONS`). `creations/content-fingerprint` ignora o `title` do Pinta, como ignora o nome.

## O que falta para seguir, e os objetivos em figuras (25/12/2026)

- **`SectionProgressView.sections[].steps`** (`learning/section-progression.ts`): tudo o que a parte pede, na ordem de
  fazer, com `done` e o `blockId` de quem pede. Só vem na parte aberta que ainda não fechou. `pendingItems` continua
  sendo só o que falta.
- **`learning/objective-symbols.ts`** (`projectObjectiveSymbols`): o objetivo da Cena Viva em até cinco figuras, as mesmas
  dos blocos. Repete o que a frase já diz; a seta certa, quantas casas e quantas vezes ficam na regra, que
  o navegador não recebe. A aula recebe `lessonObjectiveView(check)`, nunca a regra. Bloco novo na Cena Viva entra em
  `DO_BLOCO` ou `DA_ESCOLHA`; sem isso o objetivo dele aparece só com a frase.
- Testes: `tests/objective-symbols.test.ts` e `tests/section-progression.test.ts`.

## O computador das atividades (28/12/2026)

`activity-games/explorador/simulador/` (`@sistemazero/core/activity-games/simulador`): a mecânica `simulador`, uma só nas
sete faixas (`config.band`). O estado é um registro de ações (`play.steps: [chave, valor][]`), refeito por
`reproduzir(config, steps)`; a tela e o servidor usam a mesma máquina.

- `contrato.ts`: a missão (`SimConfig`) e a resposta (`SimSolution`, privada). Campo novo entra opcional: conteúdo já
  publicado e tentativa em andamento continuam valendo. Os campos antigos `model`, `data` e `labels` viram um painel por
  `painelDe`. Contrato novo pede o members publicado antes dos apps.
- **Passos e dicas são da missão** (`steps[{title, app, say, tip, done}]`), nunca adivinhados pelo texto do pedido. Sem
  `steps`, valem o pedido e as dicas da rodada. `configIssue` recusa passo já feito no começo, passo que entrega a
  resposta de uma pergunta e passo num programa que a missão não tem; `solutionIssue` exige que o exemplo resolva a
  missão e cumpra todos os passos.
- `conferencia.ts`: `rules[{key, accept, hint, when}]`. A `hint` diz o que olhar; `when` dá uma frase própria a cada resposta
  errada. As marcas (`campo:<id>`, `arquivo:<id>`, `ajustar`) destacam o lugar na tela.
- `maquina.ts`: `executar(config, estado, ação)` devolve `''` ou a frase que explica por que não deu.
- **Programa sozinho** (29/12/2026): com um `apps` só, Digitação ou Oficina de Ideias, `praticaDireta(config)` diz qual, e a
  atividade abre sem mesa. A frase da rodada vem de `fraseDaDigitacao(faixa, typing)`, nunca da tela. Na Digitação a última
  letra certa já decide a rodada (`decides`), e `hasCheckButton` é falso.
- **A Oficina de Ideias** (29/12/2026): `oficina/rodada.ts` é a fonte de tudo o que a tela diz: `inicioDaOficina` (nenhum pedido
  abre resolvido), `falaDaOficina` (o pedido, e o efeito de cada escolha), `combinadoDaOficina` (as linhas do pedido),
  `dicaDaOficina` e `conferirOficina`, que devolve `{ certo, fala, rever }`. A conferência do servidor usa a mesma fala. Cada ação
  `['oficina', valor]` leva o quadro inteiro, então errar, mexer e acertar é só a última ação. O teste
  `oficina-empreendedorismo.test.ts` percorre toda escolha de todo pedido das sete faixas: pedido novo entra em `cenarios.ts`.
- Limites: 240 ações, 7400 caracteres no registro, 36 arquivos.
- **O conteúdo** não se escreve em JSON: as missões ficam em `docs/aulas-interativas/<faixa>/simuladores/missoes/*.ts`, e
  `docs/aulas-interativas-tecnico/computador/README.md` ensina a escrever, gerar e conferir. O título do manifesto é
  `Laboratório <1 a 3> · <nome>` (interno; a lista vem do Members na ordem dos ids, e o número põe as paradas
  na ordem da ilha); quem aprende lê só o nome (`activityLearnerTitle`).
- **Só para ler** (`soParaLer`): onde a missão pede para escrever em partes (`write.lines`), abrir outro texto não
  ocupa a folha; o Texto mostra o arquivo em cima dela. Na regra, `nao` vale quando a chave não existe
  (`em:senhas:nuvem`: o arquivo não foi para lá).
- Testes: `tests/simulador.test.ts`.
- **Conferência:** o desenho (`rascunho:`, `campo:`, `citar`) é comparado como texto, nunca como número. Nome escrito pela
  criança: `~passarinho|ave` aceita um nome com uma dessas palavras, com até uma letra trocada. `offline` na missão começa sem
  internet. Pergunta `inside` sem painel pede o Navegador e uma resposta por página. Mudou a conferência? Members no ar antes de
  publicar o conteúdo que depende dela.

## Ferramentas de curso na Família

Use o ponto de entrada @sistemazero/core/course-tools. Nova ferramenta entra em tools com chave, endereço, desenho, textos e requires. Para uma informação, defina a chave em infoNames, o formato em answersSchema e um teste de coleta. Os índices do mapa antigo em topics.ts são permanentes. Registre cada atividade pronta em readyActivities com collects e, se houver, pair. O verificador checkTools é compartilhado. A lista vazia mantém o tipo oculto.


## Plano Telas Aliadas no catálogo do curso

`course-tools/index.ts` contém a ficha e os requisitos. A chave `participar` aceita tempo, corrido e parar. Os comandos e seus limites ficam em `plan-commands.ts`. A semana de `plan.ts` recebe o catálogo pelo servidor. O mapa usa outra ordem de bits, com dois tipos de vídeo no primeiro uso. A tela chama Comunicar de Conversar. Confira a ordem e os avisos em `tests/plan-tools.test.ts` e `packages/members/tests/unit/plan-week.test.ts`.

### O que eu digo agora?

Dizer é a primeira opção do catálogo. Use dizerTool e mantenha a ativação explícita por curso. O índice 7 representa Outro assunto e o índice 8 a escolha em aberto. Os dois usam a frase sem assunto.

## Atividades prontas da Família

O registro readyActivities em course-tools define as dezesseis chaves, os dados recolhidos e as descrições. Cada entrada traz as instruções e o objetivo. As quatro atividades de frustrações têm coleta vazia e só concluem ao chegar a Na sua casa. Mantenha as chaves ao revisar textos. O importador de learning confere readyId e collects e platformCompleted interpreta as respostas. Confira os exemplos em docs/propostas/vilao-em-aliado-2026-12-30/atividades.
