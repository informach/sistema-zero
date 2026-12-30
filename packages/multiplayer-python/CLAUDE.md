# CLAUDE.md: @sistemazero/multiplayer-python

O pacote local do "Baixar fonte" de um projeto Python com Multiplayer (MP-49). Plano:
`docs/superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md` (seção
MP-49) e a revisão de 07/12/2026 no topo do plano. Recibo: `docs/qa/multiplayer/MP-49-*.md`.

## O que é

- `pacote/` vai para o zip, como está (gerado em `studio/src/export/multiplayerPythonPackage.generated.ts`):
  - `servidor_da_sala.py`: a sala da rede de casa (asyncio, biblioteca padrão), até quatro pessoas;
  - `jogar_em_rede.py`: cada computador entra com o endereço que a sala mostrou e roda o programa
    da criança com o `sz` do Estúdio (`runpy`, `sz` no módulo principal, sem import);
  - `sistemazero_multiplayer/`: `sala.py` (montagem dos quadros = `RoomAuthority`), `kernel.py`
    (wasmtime com hash, fuel e memória presa), `protocolo.py`, `cliente.py`, `vista.py` (leitura do
    estado confirmado = `authoring/state.ts`), `partida.py` (o backend do `sz`) e `motores/`.
- O `export/pythonMultiplayerLocal.ts` do Estúdio acrescenta o kernel qualificado
  (`sistemazero_multiplayer/kernel/`) e o `partida.json` (regras compiladas pela plataforma, a
  apresentação do laboratório e o hash de cada `.py` do zip).

## Armadilhas

- **Nunca reescreva regra ou física em Python.** O kernel decide; a sala só monta quadros (a mesma
  ordem da sala online). Mudou `room-authority.ts`? Mude `sala.py` junto: a paridade
  (`scripts/paridade.ts`) compara quadro, hash público, entregas e a vista do `sz`.
- **Queda solta o movimento (lote F, 26/12/2026).** Na queda sem `mp.leave` (conexão morta, lenta
  ou fora do protocolo; nunca na saída consentida nem no fechamento), o `servidor_da_sala.py`
  (`_cair`) chama `Sala.soltar_movimento(vaga)`, o `releaseMovement` da sala online: o último
  movimento da vaga com os valores zero e a sequência acima de tudo o que ela mandou. O canal de
  cada ação vem do `partida.json` (`apresentacao.channels`, que o Estúdio calculou com o
  `multiplayerActionChannel`): a `Sala` exige `canais` e não reclassifica nada. A paridade tem o
  passo `soltar` (rodando, repetido e pausado); `testes/test_servidor.py` prova que a tartaruga
  para depois da queda e o lugar fica.
- **Cópias geradas:** `autoria.py` (= `studio/.../multiplayer/authoring.py`), `contratos.py` e
  `wire.py` (= `multiplayer-sim/python`), `limites.py` (Core) e `requisitos-multiplayer.txt`
  (= `requirements-parity.txt`). Rode `bun packages/multiplayer-python/scripts/gerar.ts`; o CI
  confere com `--check` (ci-demais). Arquivos em LF.
- **Sem vínculo com a plataforma:** nada de URL, conta, token ou endereço no pacote (o teste do
  Estúdio `export/__tests__/pythonMultiplayerLocal.test.ts` varre o zip). O servidor só aceita
  endereços privados/loopback e mensagens da lista de `protocolo.py`.
- **Regras preparadas pelo Estúdio:** mudar um `.py` depois da exportação impede jogar em rede
  (`jogo.py`, `fontes` do `partida.json`); a frase manda baixar de novo.
- **Lançamento (MP-53):** `sistemazero_multiplayer/versao.json`, `DEPENDENCIAS.json` e
  `LICENCAS.txt` são gerados pelo `gerar.ts` do lançamento atual
  (`packages/multiplayer-sim/releases/<versão>.json`) e do mesmo lock dos artefatos
  (`scripts/multiplayer/sdk-release-deps.ts`). O `jogo.py` recusa kernel que não seja o do
  `versao.json` e o `versao.py` recusa Python mais antigo que o mínimo testado (3.14.2). Mudou
  qualquer arquivo de `pacote/` (ou o SDK do navegador, o kernel, o lock)? Rode
  `bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar`: o job
  `multiplayer-pacote-local` reprova quando o SHA-256 dos artefatos não é o do manifesto. Guia:
  `docs/operacao/multiplayer/pacote-local.md`.
- **Protocolo:** `protocolo.VERSOES_ACEITAS` acompanha `acceptedProtocolVersions.local` do
  lançamento; outra versão na entrada recebe a recusa `outra-versao` (frase própria), não "mensagem
  fora do protocolo".
- ⚠️ **Protocolo 2: o estado em deltas (MP-58, 29/12/2026).** A versão de cada conexão é a do
  envelope do `oi`: a sala responde nela e, na 2, manda o delta (`mp.delta`, `delta.py`, o MESMO
  formato do Core `snapshot-delta.ts`) sobre a última entrega daquela conexão e o retrato inteiro de
  referência a cada segundo, na entrada e na volta; na 1 (um download anterior), o retrato a cada
  tick, como antes. O `Conexao.entrar` pede a 2; a sala de um download anterior recusa com
  `outra-versao` (dita por ela, `pela_sala`) e ele entra de novo com a 1. Trocar de versão no meio da
  conexão é fora do protocolo. Provas (`testes/test_deltas.py`): o `delta.py` com os casos que o Core
  escreveu (`testes/deltas-do-core.generated.json`, gerado pelo `gerar.ts` a partir de
  `scripts/deltas-do-core.ts`), o 2 e o 1 na mesma sala com o mesmo estado, e o pacote novo com a sala
  e o cliente do lançamento anterior (`testes/protocolo1/`, os arquivos do protocolo 1 como saíram:
  não edite).
- **Testes:** `bun test tests` (sem Python). Com o CPython 3.14.2 e o wasmtime:
  `bun scripts/testar-nativo.ts --python <exe>` (servidor, `sz`, paridade) e, na raiz,
  `bun scripts/test-local-multiplayer.ts` (os cinco motores e os três modos, um venv por motor
  instalado pelo LEIA-ME). Pesado: só no CI (job `multiplayer-pacote-local`, Windows/macOS/Linux).
- **Ambiente simulado (28/12/2026, `docs/qa/multiplayer/MP-49-SIMULADO-20261228.md`):** três jobs do CI
  rodam o zip que o botão "Baixar o código" entrega no navegador: `multiplayer-baixar-fonte` (spec
  `studio/e2e-runtime/python-multiplayer-download.spec.ts` nos três navegadores e
  `scripts/test-local-multiplayer.ts --baixados`), `multiplayer-rede-de-casa` (quatro contêineres numa
  rede Docker `--internal`, `scripts/multiplayer/rede-de-casa.ts`) e `multiplayer-raylib-mac`
  (`--gl-por-software-mac`: `testes/mac_gl_por_software.py` tira o `NSOpenGLPFAAccelerated` só no venv do
  ensaio; o runner não tem placa de vídeo).
- **Exemplos de referência no pacote local (MP-51, 29/12/2026):** `scripts/test-local-multiplayer.ts
  --baixados <pasta> --exemplos` joga os zips dos exemplos Python que o e2e baixou. O venv do ensaio
  recebe `testes/ensaio_exemplo.py` por um `.pth` (como o `mac_gl_por_software.py`); ele só age com
  `SZ_ENSAIO_EXEMPLO` (o plano do exemplo, dado só aos computadores): envolve a `Partida` no ponto
  seguro, põe a direção das setas no `direcao()` da porta do motor e as teclas do exemplo onde o
  programa e a porta as leem (evento `KEYDOWN` e `key.get_pressed` do pygame, `is_key_pressed` do
  pyray, o `onkey` da tela e o ouvinte de teclas da porta no Turtle), e imprime `RELATORIO` com a
  decisão da sala no fim. Nada disso vai no zip. O Espaço dos exemplos (marcar, pegar a bandeira) é
  o botão do controle do personagem (`teclas_de_acao`), não um pedido do programa: um ensaio que
  só chame o ouvinte do programa não marca nada.
- **`--registro` (escondido, só ensaios):** a sala escreve o `publicHash` do kernel por tick e as
  entradas (vaga e endereço); cada `jogar_em_rede.py` escreve o hash que `registro.hash_publico`
  recalcula do estado público recebido (JSON do kernel: ordem dos campos e números do JavaScript). Mudou o
  JSON do kernel (`canonical.rs`)? O teste do registro em `testes/test_servidor.py` reprova.
- **Endereço da sala sem rota padrão:** a sonda UDP falha numa rede sem saída; aí vale o endereço privado
  do nome do computador (nunca loopback, link-local ou público). Toda queda aparece no terminal
  ("Jogador N caiu..."), inclusive a da conexão lenta.
- **A volta rápida depois da queda (MP-58, 29/12/2026, `docs/qa/multiplayer/MP-58-RECUSA-E-VOLTA-20261229.md`).**
  A rede que some não fecha o TCP: o `cliente.py` lê pelo `_Leitor` (`select` a cada 0,25 s, nada se
  perde) e, com a rodada correndo (`status` da sala `running`) e estados já chegando nesta conexão,
  3 s sem nenhum byte (`SILENCIO_MAXIMO`) derrubam a conexão e a volta pela chave começa na hora. No
  saguão, na pausa ou esperando a próxima rodada a sala fica calada sem ninguém ter caído: o vigia não
  arma. A volta tenta logo e depois a cada segundo (`TEMPO_DA_TENTATIVA` de 2 s) até o prazo da sala
  (`reconnectMs`); a janela de 60 s da sala não muda. O ensaio `multiplayer-rede-de-casa` exige a volta
  em até `VOLTA_MAXIMA_SEGUNDOS` depois que a rede volta.
