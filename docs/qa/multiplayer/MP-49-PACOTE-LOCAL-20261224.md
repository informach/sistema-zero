# MP-49 · Pacote local do "Baixar fonte" do Python (24/12/2026)

Branch `feat/multiplayer-mp49-pacote-local-20261224` (worktree `D:/sz-mp-mp49-20261224`), a partir
da origin/staging `9f8dc5b715` e depois juntada com a origin/staging `1d1dbb1fac` (merge, sem rebase).
Plano: `docs/superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md`,
seção MP-49, com a revisão de 07/12/2026 (sem desktop, broker, binário assinado ou certificado).

## Resultado

- **Código verificado:** `57338fbd58ca8331204e4767c67b4552d1999e19` (ref `qa/multiplayer-mp49-20261224-c`),
  run [`51520543528`](https://github.com/informach/sistema-zero/actions/runs/51520543528): 35 jobs verdes
  na primeira tentativa; o `ci-banco` reprovou por tempo (o `beforeAll` de "os registros da aula no
  Postgres", Members, 5 s) e passou no rerun só do job falho (attempt 2), sem mudança de código.
- **Junção com a origin/staging (sem conflito de código desta entrega) e o recibo:** `704eb0b739df2c38bca7d95155ba333875e4dcbc` (ref
  `qa/multiplayer-mp49-20261224-d`), run [`51532714873`](https://github.com/informach/sistema-zero/actions/runs/51532714873):
  de novo 35 jobs verdes na primeira tentativa (os três `multiplayer-pacote-local` inclusive) e o
  `ci-banco` reprovado por tempo noutro `beforeAll` do Members ("lembretes do curso e dias de
  surpresa", 5 s); rerun só do job falho (attempt 2): verde, run inteiro `success`. O `ci-banco` passa na
  origin/staging (`51512277753`, `c9ac7a4d74`); nada do Members mudou nesta branch. Depois dele, só
  este recibo mudou (commit seguinte, documentação).
- **Matriz do pacote local** (`multiplayer-pacote-local`, CPython 3.14.2, wheels reais):

| Sistema | Job | Servidor, `sz` e paridade | Motores × modos | Teclado do Turtle |
| --- | --- | --- | --- | --- |
| Ubuntu 24.04 x64 (Xvfb + Mesa) | `159246068514` | 13 + 4 casos, 9 paridades | 15 de 15 | andou nos 4 (cooperativo e competitivo) |
| Windows x64 (Mesa llvmpipe) | `159246097017` | 13 + 4 casos, 9 paridades | 15 de 15 | andou nos 4 (cooperativo e competitivo) |
| macOS arm64 | `159246096541` | 13 + 4 casos, 9 paridades | 9 de 9 com janela (Turtle, Pygame Zero, pygame-ce) + Raylib 2D e 3D sem janela | andou nos 4 (cooperativo e competitivo) |

No modo por vez, só quem tem a vez anda pela seta (as outras setas são recusadas pelo kernel, como
devem); o ensaio segue pela ação `move`. Os relatórios JSON de cada sistema ficam nos artefatos
`multiplayer-pacote-local-<sistema>-57338fbd58…` do run.

- **Outras provas no mesmo run:** `ci-estudio` (a suíte do Estúdio, com
  `export/__tests__/pythonMultiplayerLocal.test.ts` e os testes de exportação Python de antes),
  `ci-pacotes` (`@sistemazero/multiplayer-python`, 4 casos), `ci-demais` ("Conferir o pacote local
  do Multiplayer Python", `scripts/ci/*`), `typecheck-0..3` (inclui o Estúdio e o pacote novo) e as
  e2e do Estúdio nos três navegadores.

### Comandos

```bash
bun packages/multiplayer-python/scripts/gerar.ts [--check]
bun test packages/multiplayer-python/tests
bun test packages/studio/src/export/__tests__/pythonMultiplayerLocal.test.ts   # (cd packages/studio)
bun packages/multiplayer-python/scripts/testar-nativo.ts --python <CPython 3.14.2 com wasmtime>
bun scripts/test-local-multiplayer.ts --python <CPython 3.14.2> [--motores ...] [--modos ...] \
  [--raylib-sem-janela] [--relatorio <arquivo>]
bun scripts/multiplayer/pacote-local.ts <motor> <modo> <destino> [programa.py]   # uma exportação
```

Localmente (Windows, CPython 3.14.2, Bun 1.3.11) rodaram: Biome nos arquivos mexidos, os testes Bun
acima um arquivo por vez, `scripts/ci/{ci-paralelo,multiplayer-kernel,typecheck-workflow,
staging-deploy-workflow,ci-focado-plano,production-release}.test.ts`, o `typecheck` do pacote novo,
`testar-nativo.ts` (13 + 4 casos e as 9 paridades) e os 15 ensaios de motores, com placa de vídeo.
As conferências dos gerados (`check:validation-profile`, `check:scene3d-runtime`,
`check:pinta-region-runtime`, `check:region-phaser`) seguiram em dia.

### Teste de outra frente que reprovou no meio do caminho

`packages/studio-runtime/tests/retained-room-revision.test.ts` (MP-27) reprovou no run `51515708170`:
a "capacidade falsificada" trocava o último caractere da assinatura por `A`, e quando o original já
era `A` (1 vez em 16: o último caractere de um HMAC-SHA256 em base64url sem enchimento tem os 2 bits
de baixo zerados) a falsificada era a própria URL válida. Corrigi no commit `57338fbd58` e a
origin/staging trouxe a correção da outra frente (`c9ac7a4d74`, troca por `Q` quando é `A`, que
resolve o mesmo caso). Na junção fica a versão da staging; a explicação do meu commit (que citava
também `B`, `C` e `D`) estava errada nesse detalhe: com os 2 bits de baixo sempre zerados, só o `A`
colide (conferido em 20.000 assinaturas sorteadas).

## O que foi entregue

O "Baixar fonte" de um projeto Python com o Multiplayer (Turtle, Pygame Zero, pygame-ce, Raylib 2D
ou Raylib 3D, em Blocos, Ponte ou Código) passa a levar um **pacote local** para jogar na rede de
casa. O projeto baixado não tem vínculo nenhum com a plataforma: nenhuma conta, token, código de
pareamento, certificado ou endereço do servidor da plataforma.

| Peça | Onde |
| --- | --- |
| Servidor da sala (Python puro, asyncio e biblioteca padrão) | `packages/multiplayer-python/pacote/servidor_da_sala.py` |
| Entrada de cada computador (roda o programa da criança com o `sz`) | `pacote/jogar_em_rede.py` |
| A sala: montagem dos quadros igual à sala online (`RoomAuthority`) | `pacote/sistemazero_multiplayer/sala.py` |
| O kernel `.wasm` pelo wasmtime: hash, memória presa, fuel, sem importações | `pacote/sistemazero_multiplayer/kernel.py` |
| Protocolo (versão, tamanho, só `oi`/`mp.input`/`mp.command`/`mp.leave`) | `pacote/sistemazero_multiplayer/protocolo.py` |
| Conexão com volta pela mesma chave | `pacote/sistemazero_multiplayer/cliente.py` |
| Leitura do estado confirmado (= `authoring/state.ts`) | `pacote/sistemazero_multiplayer/vista.py` |
| O backend do `sz` (o `sz` em si é a cópia de `authoring.py`) | `pacote/sistemazero_multiplayer/partida.py`, `autoria.py` |
| Portas dos cinco motores | `pacote/sistemazero_multiplayer/motores/{turtle,pgzero,pygame,raylib}.py` |
| Cópias geradas (sz, contratos, limites, wasmtime com hashes) | `packages/multiplayer-python/scripts/gerar.ts` (`--check` no ci-demais) |
| O pacote no zip, com o kernel e o `partida.json` | `packages/studio/src/export/pythonMultiplayerLocal.ts` |
| As regras compiladas no editor para o download | `packages/studio/src/official-extensions/multiplayer/editorHost/pythonDownloadPort.ts` |
| Instruções no LEIA-ME e o manifesto (`multiplayerLocal`) | `packages/studio/src/export/pythonSourceMetadata.ts` |

### Como funciona

1. No editor, o botão "Baixar" compila as regras com o MESMO compilador e o mesmo analisador Python
   do laboratório das quatro telas (quadro de análise da distribuição aprovada do projeto) e busca o
   kernel servido pelo app (`/multiplayer/multiplayer_sim-<hash>.wasm`, conferido pelo hash).
2. O zip leva a fonte da criança como sempre, mais `servidor_da_sala.py`, `jogar_em_rede.py`,
   `requisitos-multiplayer.txt` e `sistemazero_multiplayer/` com o kernel e o `partida.json`
   (regras canônicas e o hash delas, o hash do kernel, a apresentação do laboratório, os canais das
   ações e o hash de cada `.py` do zip).
3. Em casa: `python servidor_da_sala.py` mostra o endereço (ex.: `192.168.0.12:47900`); cada
   computador roda `python jogar_em_rede.py 192.168.0.12:47900`; Enter no terminal da sala começa.
   O servidor só escuta no endereço da rede de casa e no próprio computador e recusa conexões de
   endereços que não sejam privados ou deste computador.
4. A sala monta o quadro de cada tick como a sala online e roda o kernel. Cada computador recebe só
   a sua projeção (público, o privado dele, os efeitos e resultados dele). O programa da criança
   roda com o mesmo `sz` do navegador; as poses confirmadas vão para os objetos de verdade do motor.

## Provas

Os testes negativos pedidos (servidor real com quatro, reconexão sem placar duplicado, kernel com
hash diferente, quinto recusado, mensagem fora do protocolo/tamanho, nada da plataforma no zip,
download sem Multiplayer inalterado) foram escritos junto com o servidor e a exportação, não antes
deles; onde indicado, há controle negativo. Nenhuma prova foi pulada.

### Servidor real, quatro clientes e recusas (`testes/test_servidor.py`, 13 casos)

Exportação real (Turtle cooperativo), servidor asyncio de verdade numa thread, kernel pelo wasmtime
e clientes por socket:

- quatro entram (vagas 1 a 4), a rodada começa com os quatro e cada um recebe só a sua projeção; o
  **quinto** recebe a recusa `cheia` com a frase exata, antes e depois de a rodada começar;
- **reconexão sem placar duplicado:** a vaga 1 marca um ponto (`contador` = 1), a rede cai sem
  `mp.leave`, a biblioteca volta sozinha com a mesma chave para a MESMA vaga, o reenvio da mesma ação
  (mesmo `operationId`) não conta de novo (10 ticks depois, `contador` = 1) e uma ação nova conta
  (`contador` = 2), igual nos quatro. Controle: sem a deduplicação da sala, o teste continua verde
  porque o próprio kernel recusa a operação repetida (`recent_operations` em `native/src/session.rs`);
  as duas camadas ficam;
- quem cai e não volta perde o lugar no prazo (o kernel recebe a saída) e outra pessoa ocupa a vaga;
- **outro jogo** (hash das regras diferente) é recusado sem ocupar lugar;
- **mensagens fora do protocolo** encerram a conexão com `protocolo`: tipo desconhecido com comando
  de shell, campo a mais (`url`), `operationId` fora do formato, ação `__import__`, tamanho acima de
  4 KiB, versão 2 truncada e `NaN`; o lugar continua guardado para a mesma chave;
- entrada sem `oi` ou com chave fora do formato é recusada;
- **só a rede de casa:** privados, loopback e link-local passam; `8.8.8.8`, `200.160.2.3`,
  `::ffff:8.8.8.8`, `2001:4860:4860::8888`, `0.0.0.0` e nomes não passam; o endereço mostrado é
  privado ou 127.0.0.1; a sala escuta no endereço da casa e no 127.0.0.1 na MESMA porta (com
  `--porta 0`, o sistema escolhe uma e o segundo endereço usa a mesma; antes, cada um ganhava uma
  porta diferente, achado no ensaio);
- **kernel com hash diferente** é recusado pela classe do kernel e pelo carregamento do jogo, mesmo
  trocando também o hash no `partida.json`; **regras alteradas** e **código mudado** (um `.py` editado
  ou novo; venv com `pyvenv.cfg` não conta) são recusados com a frase;
- **fuel:** um passo com 100 unidades para com `RUNTIME_BUDGET_EXCEEDED` e a instância parada não é
  usada de novo; **memória presa:** `memory.grow` recusado; o módulo não tem importações.

### O `sz` com a sala (`testes/test_partida.py`, 4 casos)

Com um motor de ensaio sem janela: consultas e eventos como no navegador (`when_started` uma vez,
registro tardio recebe o começo, `when_shared_changed` dispara com o valor novo), as mesmas
mensagens para usos errados (`Confira os valores usados neste bloco da partida.`, função assíncrona
recusada), vínculo e controles (`bind_player` em cada vaga, controle só do próprio personagem, a seta
move pelo kernel e as outras telas veem a pose confirmada) e o fim da execução quando a rodada
recomeça.

### Paridade com a sala online (`scripts/paridade.ts` + `testes/paridade_sala.py`)

Roteiro sorteado com semente fixa (400 ticks: entradas, saída e troca de ocupante, controles com
`seq` repetido e tick fora da janela, ações repetidas, pausa, recomeço) na `RoomAuthority` real e na
`Sala` do pacote. Iguais em cada passo: quadro do kernel, hash público, entregas de cada vaga e as
respostas e eventos do `sz` de duas vagas. Windows local:

| Regras | Passos | Quadros | Ações repetidas | Recusas |
| --- | --- | --- | --- | --- |
| Turtle cooperativo | 965 | 382 | 33 | 59 |
| Turtle por vez | 978 | 382 | 24 | 33 |
| Turtle ação competitiva | 965 | 382 | 33 | 59 |
| Naves cooperativo | 961 | 382 | 20 | 56 |
| Naves por vez | 933 | 382 | 27 | 56 |
| Naves ação competitiva | 961 | 382 | 20 | 5 |
| Parque 3D cooperativo | 904 | 382 | 12 | 50 |
| Parque 3D por vez | 972 | 382 | 33 | 72 |
| Parque 3D ação competitiva | 904 | 382 | 12 | 50 |

Controle negativo: aceitar `seq` igual ao último (`>=` no lugar de `>`) na sala do pacote faz a
paridade divergir no passo 64.

### O zip do Estúdio (`packages/studio/src/export/__tests__/pythonMultiplayerLocal.test.ts`, 7 casos)

- **download sem Multiplayer inalterado:** com e sem a porta oferecida, os mesmos arquivos, os mesmos
  bytes e os mesmos avisos; a porta nunca é chamada; nada do pacote no zip nem no LEIA-ME;
- com Multiplayer: biblioteca idêntica à gerada, kernel com o hash qualificado, `partida.json` com
  regras/hash/canais/escala e o hash de cada `.py` do zip, LEIA-ME e manifesto;
- **nenhum endereço da plataforma nem segredo no zip:** nenhum `://`, domínio, cabeçalho interno,
  nome de variável de segredo, `Bearer`, chave PEM ou bilhete; nenhuma sequência longa com cara de
  chave (só os SHA-256 hexadecimais conferidos);
- sem a porta do editor, no Pro, com nome ocupado ou com kernel diferente do qualificado, a fonte sai
  e o aviso diz por que o pacote não entrou;
- os limites do `sz` do pacote são os do navegador (`PYTHON_MULTIPLAYER_LIMITS`).

`packages/multiplayer-python/tests/pacote.test.ts` (4 casos, sem Python): arquivos LF, sem `://`,
cópias exatas do `sz` e dos contratos, wasmtime e hashes da qualificação de paridade e os tipos de
mensagem do jogador iguais aos da sala online.

### Cinco motores e três modos com as wheels reais (`scripts/test-local-multiplayer.ts`)

Para cada motor, um venv instalado SÓ pelos comandos do LEIA-ME (com `--only-binary=:all:`):
`requisitos-multiplayer.txt` com `--require-hashes`, e pygame-ce 2.5.8 + numpy + pgzero 1.2.1
`--no-deps` (Pygame Zero), pygame-ce 2.5.7 (pygame-ce) ou raylib 6.0.1.0 (Raylib). Para cada modo: a
exportação real, `servidor_da_sala.py --porta 0 --comecar-com 4` no endereço da rede que ele mostra,
quatro `jogar_em_rede.py` com o jogo de verdade e um quinto recusado com a frase. Cada computador
confere: o começo uma vez, os quatro personagens andando (pose confirmada no objeto do motor), a vez
passando pelos quatro (modo por vez, pelo prazo da vez que a sala manda ao kernel) e o placar
compartilhado (Turtle cooperativo). Windows local (CPython 3.14.2, placa de vídeo): os 15 ensaios
verdes.

Achados e corrigidos pelos ensaios: as duas portas diferentes com `--porta 0`; a chave do lugar que
começava com `-` virava outra opção do `argparse` (agora `--chave=...`); o processo do jogo sem
`-X utf8` escrevia os acentos errado num terminal redirecionado; o Turtle que termina sem
`turtle.done()` depois de a janela fechar.

## Decisões tomadas pela recomendação

Tudo abaixo foi escolhido pela minha recomendação, com a aprovação prévia da noite de 23/12. A
dona pode rever qualquer item.

**Core:** nenhuma mudança em `packages/core`. O pacote usa os limites e contratos do Core pelas cópias
geradas (`limites.py`, `contratos.py`, `wire.py`) e o editor importa o índice
`@sistemazero/core/multiplayer` só dentro do módulo do pacote local, que é carregado sob demanda
quando o projeto tem o Multiplayer (o caminho comum do "Baixar" não muda).

1. **O nome no Python é `sz`, sem import**, igual ao Python do navegador (`sz.rules.*` nas regras e
   `sz.<op>` na tela; no JavaScript é `mp`). O `sz` do pacote é a cópia exata de `authoring.py`, então
   o programa baixado roda sem mudar nada, com as mesmas mensagens e limites.
2. **As regras são compiladas no editor, na hora do download**, pelo mesmo compilador e analisador do
   laboratório das quatro telas. O pacote não compila nada: o `partida.json` guarda o hash de cada
   `.py` do zip e, se um `.py` mudar (ou aparecer um novo), `jogar_em_rede.py` não abre a partida e
   pede para fazer a mudança no Estúdio e baixar de novo. Pastas de ambiente (com `pyvenv.cfg`) não
   contam. Alternativa rejeitada: reescrever o compilador ou as regras em Python.
3. **A sala é um porte da montagem de quadros da `RoomAuthority`** (sem diário, banco ou retomada: a
   partida em casa é volátil). Provado por paridade com a `RoomAuthority` real e o kernel em processo,
   em 9 conjuntos de regras (Turtle, naves e parque 3D × três modos): o mesmo quadro, o mesmo hash
   público, as mesmas entregas e as mesmas respostas do `sz` a cada passo.
4. **A leitura do estado confirmado é um porte de `authoring/state.ts`** (e do plano de efeitos),
   provado na mesma paridade (consultas e eventos de duas vagas a cada passo).
5. **Kernel:** o MESMO arquivo qualificado (`multiplayer_sim-8d36713…wasm`), pelo wasmtime 51.0.0
   com os mesmos 12 hashes da qualificação de paridade (`pip --require-hashes`); fuel de 100 milhões
   na abertura e 10 milhões por tick, memória de 32 MiB presa, sem importações e sem SIMD (a mesma
   configuração do replay de paridade). O hash é conferido no nome do arquivo, no `partida.json` e nos
   bytes; instância que parou nunca é reusada.
6. **Protocolo:** TCP com 4 bytes de tamanho e JSON `{v, tipo, dados}`. Do jogador para a sala, no
   máximo 4 KiB (o envelope de controle da plataforma) e só `oi`, `mp.input`, `mp.command` e
   `mp.leave`, com os campos exatos da sala online; qualquer outra coisa encerra a conexão (o lugar
   fica guardado). Da sala para o jogador, no máximo 2 MiB + 4 KiB.
7. **Rede de casa:** a sala escuta no endereço privado deste computador e em 127.0.0.1, na mesma
   porta (47900, ou `--porta`), e recusa conexões que não venham de endereço privado, link-local ou
   deste computador. O endereço é descoberto sem mandar pacote (UDP `connect` para 10.255.255.255).
   `--so-este-computador` fica só no 127.0.0.1.
8. **Lugares:** até quatro, cada um preso a uma chave aleatória que existe só na memória do
   `jogar_em_rede.py` daquele computador. Quem cai tem 60 s para voltar (o `reconnectMs` da
   plataforma) e volta ao mesmo lugar; a ação reenviada com o mesmo `operationId` não conta duas
   vezes (a sala e o kernel recusam a repetição). O quinto recebe "A sala já tem quatro pessoas.
   Espere alguém sair para entrar."
9. **Ritmo e limites da plataforma:** 30 ticks por segundo; controles 30/s com folga 10, ações 5/s com
   folga 5, 64 controles na fila por jogador, 32 ações na sala; a conexão que acumula mais de
   256 KiB sem ler é derrubada e volta pela chave.
10. **Começar, pausar, recomeçar e fechar** pelo terminal da sala (Enter, p, r, s) ou
    `--comecar-com N`. O mínimo é 2 pessoas (o mesmo do laboratório).
11. **Recomeço da rodada:** o `jogar_em_rede.py` roda o jogo num processo filho e o abre de novo,
    com a mesma chave, quando a rodada recomeça (código de saída 75).
12. **Apresentação no computador:** o objeto de verdade ligado com `sz.bind_player` recebe a pose
    confirmada (Turtle: `teleport` e direção; Actor: `pos` e `angle`; Sprite/Rect: centro do `rect`;
    `Vector2`/`Rectangle`/`Vector3`: os campos). As entidades sem objeto ligado aparecem na camada da
    partida com a aparência do laboratório (`labPythonPresentation`) e as formas dos colisores
    (`pythonCanvasShapes`), em quatro cores fixas por vaga, com uma linha da sala (endereço, vaga,
    vez, vencedor). Ganchos: `ontimer` e `bind_all(add='+')` no Turtle; `pygame.display.flip/update`
    no pygame-ce e no Pygame Zero (mais um agendamento de 30 Hz no relógio do Pygame Zero);
    `end_drawing`, `begin_mode_3d` e `end_mode_3d` no `pyray`.
13. **Controles:** setas ou WASD → a ação de movimento (`mp.input`, até 30 por segundo, só quando a
    direção muda); Espaço e E → os botões do laboratório, pelo canal de cada ação
    (`multiplayerActionChannel`: movimento vai como controle, o resto como ação).
14. **`sz.follow_player`:** no Raylib 3D a câmera do jogo anda junto com o personagem (mantém a
    distância que o jogo escolheu); nos motores 2D a tela já mostra o quadro inteiro e a chamada só
    confere o personagem.
15. **Sem previsão local:** cada computador mostra o estado confirmado (30 por segundo, latência de
    rede de casa).
16. **Python mínimo 3.12** (o `teleport` do Turtle). A versão do projeto (3.14.2) é a qualificada.
17. **Pacote novo no monorepo**, `@sistemazero/multiplayer-python`: testes Bun sem Python
    (`bun test tests`), `typecheck` pequeno, gerador com `--check` no ci-demais e as provas com Python
    em `scripts/testar-nativo.ts`.
18. **CI:** job novo `multiplayer-pacote-local` (Ubuntu, Windows e macOS), exigido pelo
    `deploy-staging`. No Linux, Xvfb e Mesa; no Windows do CI (sem placa de vídeo), Mesa llvmpipe
    conferido pelo hash, ao lado do `python.exe` base.
19. **Não criei `export/turtleDesktop.ts`** (o plano listava): o Turtle não tem dependência pip, e o
    pacote local dos cinco motores mora em `export/pythonMultiplayerLocal.ts`.
20. **Python Pro com Multiplayer:** a fonte sai sem o pacote e com aviso (o laboratório também não
    abre o Pro). Sem a porta do editor (outro host) ou com um arquivo da criança no nome de uma peça
    do pacote, idem; o resgate da fonte nunca depende da partida.

### Frases e instruções novas

- LEIA-ME (projetos com Multiplayer): a seção "Este jogo tem o Multiplayer: até quatro pessoas jogam
  juntas na MESMA rede de casa…", com o `pip install --require-hashes -r requisitos-multiplayer.txt`,
  os três passos (`python servidor_da_sala.py`, `python jogar_em_rede.py 192.168.0.12:47900`, Enter
  para começar; r, p e s), as teclas, o mínimo de pessoas, a frase do quinto, o firewall, as regras
  preparadas pelo Estúdio e o kernel conferido.
- Avisos do "Baixar": "O pacote para jogar em rede de casa não foi incluído: …" com o motivo (Pro,
  sem compilador das regras, nome ocupado ("Renomeie o seu arquivo…"), erro de escrita do Python na
  linha N, problema nas regras, kernel que não é o qualificado, analisador fora do ar).
- Terminal da sala: "Sala aberta!", "Endereço da sala: …", "Em cada computador da casa (inclusive
  neste), quem vai jogar roda: …", "Quando todos entrarem, aperte Enter aqui para começar.",
  "Jogador N na sala (N de 4).", "Jogador N caiu. O lugar fica guardado por 60 segundos.",
  "Rodada N começou com N jogadores.", "Ainda faltam pessoas…", "A rodada acabou. Aperte Enter para
  começar a próxima.", "Partida pausada…", "Sala fechada.".
- Recusas: "A sala já tem quatro pessoas. Espere alguém sair para entrar.", "Este computador tem
  outra versão do jogo. Baixe o mesmo projeto pelo Estúdio.", "Só computadores da mesma rede de casa
  podem entrar nesta sala.", "A mensagem não é do jogo. A conexão foi encerrada.", "Este computador
  não está recebendo a partida a tempo. Tente entrar de novo.", "A sala foi fechada.".
- Jogador: "Você entrou na sala como jogador N. Esperando a partida começar...", "Na sala: N de 4 (a
  partida precisa de pelo menos 2).", "Não encontrei a sala em …", "A rodada recomeçou. Abrindo o
  jogo de novo...", "O código mudou depois que o Estúdio preparou as regras da partida (…)", "Falta o
  pacote wasmtime…", "O arquivo do kernel não é o que veio com este jogo…", "Este jogo precisa do
  Python 3.12 ou mais novo…".
- Na janela do jogo: "Sala … · Você é o jogador N · N jogando · Sua vez / Vez do jogador N / Venceu
  o jogador N / Fim da rodada · voltando para a sala...".
- Erros do `sz` nos objetos: "Escolha uma tartaruga / um Actor / um Sprite (com rect) ou um Rect / um
  Vector2 ou um Rectangle / um Vector3 desta execução para participar da partida." (as mesmas
  palavras das portas do navegador).

## O que fica de mentira nos ensaios

- **Ninguém aperta teclas.** No Turtle, o ensaio gera as setas no próprio Tk (`event_generate`,
  pela mesma ligação `bind_all` que a biblioteca usa) e o relatório diz se o personagem andou por
  elas; num CI sem gerenciador de janelas o Tk só entrega a tecla à janela com foco. Depois, e nos
  outros quatro motores, o programa do ensaio anda pela ação `move` (`sz.request_action`). O caminho
  do teclado dos motores pygame-ce/Pygame Zero/Raylib (`key.get_pressed`/`is_key_down`) só é provado
  pelo motor de ensaio de `testes/test_partida.py` (direção → `mp.input` → kernel → pose).
- **Os quatro "computadores" são processos na mesma máquina**, ligados pelo endereço da rede que a
  sala mostra (IP privado do runner) e não por quatro máquinas numa rede de casa de verdade.
- **Pygame Zero e pygame-ce rodam com o SDL sem janela** (`SDL_VIDEODRIVER=dummy`); Turtle e Raylib
  abrem janelas de verdade (Xvfb no Linux, Mesa por software no Windows do CI).
- **As regras são as das fixtures dos motores** (MP-39 a MP-43) e o programa de cada ensaio é um
  jogo pequeno escrito para o ensaio; a porta do editor é substituída por uma porta de teste que
  compila com o parser de servidor (o mesmo analisador `analyzer.py`, fora do navegador) e lê o
  kernel versionado.
- **`testes/test_partida.py` usa um motor de ensaio sem janela** (guarda as poses e as teclas).
- **A paridade usa a `RoomAuthority` com o kernel no próprio processo** (`inProcessKernels`, o mesmo
  dos testes do serviço) e marca o diário como durável a cada passo (na sala de casa não há diário).

## Limites e o que falta

- **Raylib com janela no macOS não roda no CI:** os runners macOS do GitHub não têm placa de vídeo e
  o GLFW do raylib exige OpenGL acelerado no macOS ("NSGL: Failed to find a suitable pixel format",
  run `51515708170`). Ali o Raylib 2D e 3D passa pelo caminho qualificado sem janela (wheels pelo
  LEIA-ME, ganchos no `pyray`, structs e pose com o raylib real), explícito no relatório do job. A
  partida com janela do Raylib foi provada no Linux (Xvfb + Mesa), no Windows do CI (Mesa llvmpipe) e
  no Windows local com placa de vídeo. Num Mac de verdade, o raylib usa a placa de vídeo do Mac; falta
  alguém abrir uma vez num Mac.
- **O botão "Baixar" no navegador não tem e2e próprio:** a porta do editor
  (`pythonDownloadPort.ts`) reúne peças que já rodam no laboratório (o mesmo `compileForLab`, o mesmo
  quadro de análise, agora em `analysisParserHost.ts`, e o mesmo `loadCommittedKernel`). O que monta o
  zip é provado no teste do Estúdio e nos ensaios com a exportação real; a ida do botão até o quadro
  de análise numa página de verdade fica para a conferência logada.
- **Rede de casa de verdade:** os ensaios usam quatro processos na mesma máquina, pelo endereço
  privado que a sala mostra. Quatro computadores numa rede Wi-Fi de casa (e o firewall de cada
  sistema) ficam para a conferência da dona.
- **Mudar o código no computador** impede jogar em rede até baixar de novo pelo Estúdio (decisão 2).
- **A camada da partida no computador é mais simples que a do navegador:** formas dos colisores,
  quatro cores, um anel no seu personagem e a linha da sala; sem os traços do desenho do Turtle,
  padrões, nomes, reações ou o seletor de câmera do navegador. No 3D, caixas e esferas dentro da
  câmera do jogo.
- **Não há previsão local** (decisão 15) nem retomada da sala depois de fechar o servidor.
- **MP-50/MP-53** (exportação web e releases verificáveis) e a promoção do runtime continuam fora
  desta entrega.
