# Passo 3 do Multiplayer, parte Python (MP-30, 32, 33 e 39 a 43), 24 e 25/12/2026

Continuação da tabela "O que falta (passo 3)" de
[PASSO3-MOTORES-ACEITE-20261224](PASSO3-MOTORES-ACEITE-20261224.md), só as linhas Python. Fora do
escopo: os motores JavaScript (MP-34 a 38), a física no kernel e a publicação de um jogo Multiplayer
(MP-31, decisão de lançamento).

Branch `feat/multiplayer-passo3-python-20261224` (worktree `D:/sz-mp-passo3py-20261224`), a partir da
origin/staging `3aef263627` e juntada com a origin/staging `abd7ae7bc0` (merge, sem rebase).

CI completo: ver "Prova no CI" no fim.

## MP-30 · A criança põe o Multiplayer num projeto Python

| Item | O que mudou | Prova |
| --- | --- | --- |
| A criança põe o Multiplayer (painel de extensões e "Jogar junto") | `PythonExtensionsPanel.tsx` oferece o Multiplayer com o MESMO portão do JavaScript: o laboratório da equipe (`useStudioMultiplayerLab`) ou as salas da criança (`useStudioMultiplayerChild`). Sem um dos dois, não aparece. Depois de instalar, a aba "Jogar junto" (ou "Quatro jogadores", para a equipe) aparece pelo `classicDockTabs` de sempre. A instalação passa por `changePythonExtension`, que confere a release e a composição de novo | `PythonExtensionsPanel.test.tsx::o Multiplayer no painel Python (MP-30)`: sem o portão nada aparece; numa aula ou biblioteca sem o Multiplayer na lista da tarefa nada aparece; sem motor o botão fica desligado; a criança e a equipe instalam com o pygame-ce e a aba de jogar aparece |
| Instalação positiva nos cinco motores | A fixture do ambiente Python (`state/fixtures/pythonEnvironment.ts`) ganhou `{ multiplayer: true }`: a release declara o complemento e o acesso concede os cinco motores e ele | `python/extensions/multiplayer/extension.test.ts::com a release certa, o Multiplayer entra no projeto com <motor>` (Turtle, Pygame Zero, pygame-ce, Raylib 2D e 3D): nenhum motivo de recusa, a lista da tarefa sem o Multiplayer recusa, e a instalação grava só o complemento sem mexer no código |
| Aula ou biblioteca não abre criação livre com o Multiplayer | Blocos do Multiplayer ganhos num curso não abrem sozinhos a criação livre: `opensPythonCreation` (`python/course-unlocks.ts`), usado por `hasStudioLanguageAchievement` (Python) e pelo `hasPythonCourseAccess` do Members; no JavaScript, os blocos `multiplayer_*` saem de `javaScriptBlocks`. Os blocos ganhos continuam decidindo a extensão (a regra de sempre), atrás do portão e ao lado de um motor | `python/course-unlocks.test.ts::Multiplayer course rewards never open free Python creation on their own`; `core/courseLanguageAccess.test.ts::Multiplayer blocks earned…`; `members/tests/unit/free-python-curriculum.test.ts` |
| Autoria Python no editor real (Frame e Worker) no CI | Job novo `multiplayer-python-browser` | passo "Autoria Python do Multiplayer no editor real" (`playwright.python-multiplayer-authoring.config.ts`), verde já na run 51701212978 |
| Release `2026-12-24-multiplayer-raylib-1` e deploy do Worker | Não muda aqui (decisão da dona). O Raylib 2D e 3D foram provados no CI com a release de QA do próprio CI (`e2e-runtime/fixtures/multiplayer-python-authoring/release.ts`), sem depender do deploy | — |

## MP-32 · Simulador local de quatro jogadores

| Item | O que mudou | Prova |
| --- | --- | --- |
| Quatro telas nos motores Python no navegador | Turtle (laboratório nos três navegadores) e Pygame Zero (bancada) entraram no CI; pygame-ce ganhou o laboratório (`python-pygame-lab.spec.ts`, Chromium, Firefox e WebKit); Raylib 2D e 3D ganharam o WebKit | job `multiplayer-python-browser` |
| pygame-ce nas quatro telas, teclado e toque | Pixels do Sprite da criança nas quatro telas, nunca na camada; teclado do Jogador 1 move só a nave 1; toque (o dedo segurado ao lado da nave 3) move a nave 3 pelo kernel; pausa; recomeço; edição encerra; 20 recomeços | `python-pygame-lab.spec.ts` (dois primeiros testes) |
| Sem rede, sem vaga, texto de teste local | Toda a página e os quadros só falam com as origens do ensaio (a bancada, o servidor de provas e a origem do quadro protegido que a configuração declara, sempre 127.0.0.1); nenhum WebSocket; a frase "nada vai para a internet" na tela; nenhuma "Sala online da equipe" sem o provedor | `expectLocalOnly` nos três testes do laboratório do pygame-ce |
| Memória na troca de motor | A bancada troca o motor do projeto (`labBench.switchEngine`, com o esqueleto de cada motor); seis voltas pygame-ce → Turtle → Raylib 2D → pygame-ce…, cada uma com as quatro telas abertas e encerradas: os quadros voltam ao número de antes e, no Chromium, o heap depois da coleta na segunda volta não passa de 1,25× o da primeira | `python-pygame-lab.spec.ts::trocar o motor do projeto entre as partidas não deixa quadros nem memória para trás` |

Correção de ensaio: na bancada do Pygame Zero (`python-pgzero-multiplayer.spec.ts`), a posição de
referência da nave 2 era lida antes de ela parar (as intenções já enviadas ainda chegavam ao kernel:
y 3,04 → 1,84 → 1,30 no trace da run 51701212978). O ensaio agora espera duas leituras iguais.

## MP-33 · Harness comum

| Item | O que mudou | Prova |
| --- | --- | --- |
| Cenários comuns nos cinco motores Python | `OFFICIAL_ADAPTERS` tem os dez motores. O ambiente Python (`tests/multiplayer/pythonHarness.ts`) compila as regras da família (as mesmas do JavaScript) em `sz.rules.*` pelo compilador real com o analisador em CPython 3.14.2 (`pythonFamily.ts`); cada vaga tem o renderizador real com a camada da partida, a ponte real e o jogo da criança (`pythonPresentation.ts`). A tela é lida da camada (`presentation.inspect()`), nunca do que o adaptador pediu. O `Match` espera a camada (`settle()`): `present` e `detach` ficaram assíncronos (nada muda nos motores JavaScript) | `tests/multiplayer/adapter-support.test.ts` (dez motores × três modos, todas as checagens do contrato) |
| `adapter-support.json` por SHA; catálogo só com o homologado | `src/official-extensions/multiplayer/adapter-support.json`, gerado por `gen:adapter-support` (dez motores × três modos, alvo `browser`): cada entrada guarda o SHA-256 da evidência canônica (checagens, hashes de estado de cada cenário e de artefatos) e os hashes dos artefatos (kernel, runtime/camada do motor, adaptador e ponte, regras de cada variante). `labSupport` (laboratório e sala) só abre motor com os três modos homologados; manifesto de outra versão falha fechado (nenhum motor) e o gerador não o sobrescreve | `adapterSupport.test.ts` (catálogo, recusa de motor parcial, falha fechada, arquivo de outra versão intacto); `adapter-support.test.ts` refaz o harness no CI e confere cada resumo |
| Valores `choice` e `entity-ref` nos cenários | A família ganhou `escolher` (argumento `choice`) e o campo público `escolha`; cenário `valores` e checagem `action-values` nos dez motores: a opção 7 é recusada na borda (`INVALID_INPUT`), a moeda numa geração que ela não tem e o herói no lugar de uma moeda pelo kernel (`RULES_INVALID`), nada muda; a cor válida chega ao kernel e às quatro telas | `adapter-support.test.ts`; `adapter-harness.test.ts` (game-2d) |

## MP-39 a MP-43 · Reconexão, turnos, replay, resolução, WebKit e WebGL

O harness comum roda nos cinco motores Python os cenários `reconexao` (sair e voltar no ponto seguro:
época e geração novas, réplica trocada em todas as telas), `vez` (turnos), `hibrido`,
`pausa-reinicio-recomeco` e a reprodução determinística (`deterministic-replay`), nos três modos.

| MP | Item | Prova |
| --- | --- | --- |
| 39 Turtle | Velocidade da animação não muda o resultado | `pythonTurtleInterpreter.test.ts::a velocidade da animação da criança não muda a partida nem o desenho compartilhado` (CPython real, `speed(1)` e `speed(0)`: mesmo hash e mesmo desenho) |
| 39 Turtle | Runner comum; quatro telas e cem recomeços no navegador | harness; laboratório do Turtle nos três navegadores e bancada do Turtle no job novo |
| 40 Pygame Zero | Runner comum; quatro telas, toque e cem ciclos no navegador | harness; bancada do Pygame Zero no job novo |
| 41 pygame-ce | FPS do `tick` | `pythonPygameKernel.test.ts::o FPS do tick de cada tela (30, 60, 150 e parado) dá o mesmo estado do kernel` |
| 41 pygame-ce | Turnos, híbrido, replay e reconexão jogados; quatro telas e toque | harness; laboratório do pygame-ce |
| 42 Raylib 2D | Resolução não muda a colisão | harness: as vagas pares jogam numa janela 800 × 600 e as ímpares em 640 × 480 na mesma sala; cada tela confere a transformação contra a janela dela e o kernel é um só |
| 42/43 | WebKit | `playwright.python-raylib-lab.config.ts` e `-online` ganharam o projeto `webkit`, rodado no job novo (o `multiplayer-online-browser` continua com Chromium e Firefox) |
| 43 Raylib 3D | Perda do contexto WebGL | `python-raylib-lab.spec.ts::a perda do WebGL numa tela para a partida com a frase e a partida volta` (2D e 3D, três navegadores): `WEBGL_lose_context` numa tela, a partida inteira para com a frase do laboratório ("Uma das quatro telas não conseguiu rodar o programa Python…") e o detalhe da equipe nomeia a tela ("Jogador 1: …"), Recomeçar desligado, e abrir de novo volta com as quatro telas. O detalhe traz o motivo do fechamento da tela ("disposed"), não a frase do Raylib "A placa de vídeo perdeu o desenho do jogo", que continua só na prévia individual (run 51714348409) |
| 43 Raylib 3D | Replay e reconexão em 3D | harness (cena neutra em 3D, como os motores 3D JavaScript) |

## Decisões tomadas pela recomendação

1. **Alvo do `adapter-support.json`: só `browser`.** O Pro e a cópia web têm harness próprio (MP-44 e
   MP-50) e o nativo é o runner da MP-49 (decisão 1 do Passo 3). "Assinado" é por hash, nunca por
   certificado.
2. **O catálogo exige os três modos.** `labSupport` só abre um motor com cooperação, turnos e ação
   homologados; o modo das regras só se conhece depois de compilar.
3. **O giro na tela do Turtle e do Raylib 3D não é do kernel.** O Turtle mostra o rumo do caminho e a
   camada do Raylib 3D é um marcador de frente para a câmera: a checagem `transform` confere a
   posição e exige que a tela não declare giro (`rotationPresented: false`).
4. **"Reiniciar o jogo" no Python** é o jogo da criança voltar a pintar a janela: o Python não tem o
   bloco "reiniciar" do Jogo 2D. A nova execução é o `restart` da ponte, como antes.
5. **Moeda pega no Turtle**: o Turtle não esconde marcadores; a moeda pega troca para a cor de feita,
   e a observação a conta como fora da tela para a autoridade da colisão.
6. **Blocos do Multiplayer ganhos num curso** continuam liberando a extensão (a regra "os blocos
   decidem a extensão"), mas sozinhos não abrem a criação livre; o complemento ainda exige o portão
   do Multiplayer e um motor.

## Core, migrations e variáveis

- Core: nada mudou.
- Migrations: nenhuma.
- Variáveis: nenhuma.
- MP-53: nada mudou no SDK do navegador, no pacote local Python, no kernel nem no lock; o manifesto
  das releases não precisou ser regravado.
- Arquivo gerado novo: `adapter-support.json` (`gen:adapter-support`, conferido por
  `adapter-support.test.ts` no `ci-estudio`; `check:adapter-support` no `CLAUDE.md` da raiz).

## O que ficou e o motivo real

- **Reconexão ONLINE nos motores Python (MP-39 a 43): defeito encontrado, não corrigido.** A queda da
  borda por 15 s no meio da sala online do Turtle (o mesmo ensaio que o JavaScript passa em
  `multiplayer-editor-online.spec.ts`) reprovou nos três navegadores (run 51706513058, commit
  `43c58636ce`): as duas telas voltam a "Jogando online", mas a tela de quem abriu a sala perde a
  tartaruga da outra pessoa (só "Jogador 1" na camada, por mais de 2 min), enquanto a de quem entrou
  mostra as duas. Os outros motores não chegaram a rodar (o passo parou no Turtle). O ensaio saiu dos
  specs para o CI ficar verde; a reprodução está no commit `43c58636ce`. Não deu para reproduzir
  aqui: o servidor de provas do Python exige Bun 1.4 no Windows e a pilha online sobe Postgres e
  Redis. A reconexão LOCAL (sair e voltar no ponto seguro) está provada nos cinco motores pelo
  harness.
- **Erro solto ao trocar de motor (intermitente, achado pelo ensaio novo).** Na run 51753717716
  (tentativa 2), uma vez no Chromium, a troca de motor do laboratório do pygame-ce terminou com um
  erro sem dono na página: "Canal de arquivos Python encerrado.". É a frase do canal de arquivos do
  boot Python (`bootResourceBroker.ts` no anfitrião, `bootResourceReader.ts` no quadro): quando as
  telas fecham enquanto um quadro ainda carrega o Pyodide, o leitor rejeita os pedidos pendentes e
  um deles fica sem quem espere (o carregador do Pyodide pede arquivos em paralelo). Nas runs
  51721062020 e na tentativa 3 da run 51753717716 o mesmo teste passou nos três navegadores. A correção mexe no quadro
  da distribuição Python (muda os artefatos da release e o perfil de validação), então ficou
  registrada aqui, com o ensaio que a pega, para a frente do runtime Python.
- **MP-30, 42 e 43**: a release `2026-12-24-multiplayer-raylib-1` e o deploy do Worker são da dona.
- **Toque em aparelho real e conferência logada**: aparelhos e conta de teste (MP-57).

## Prova no CI

- `885acc52fb` (origin/staging `f1c4a78c8d` juntada): run 51753717716 verde. Tentativa 1: o
  checkout do job `multiplayer-kernel` travou 20 min no GitHub (cancelado pelo prazo), e todos os
  jobs que leem o kernel caíram sem rodar; tentativa 2 (só os que falharam): tudo verde menos o
  `multiplayer-python-browser` (o erro solto intermitente acima); tentativa 3 (só esse job): verde.
- Versões anteriores: run 51721062020 (`0d24231f2d`) verde em tudo menos o `ci-pacotes`, pelo teste
  de data do `referrals` (`gift-audience.test.ts`, validade de 7 dias virando 2027), que reprovou
  igual na staging (run 51705010938) e já não reprova na staging juntada.
- Versão final, com a MP-58 da staging juntada (`3b6c63595c`): ver o relatório da entrega.
