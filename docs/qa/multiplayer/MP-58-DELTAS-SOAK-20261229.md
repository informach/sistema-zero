# MP-58 · Deltas como o contrato prevê, a recusa na publicação ligada, soak e 30 salas (29/12/2026)

A medida de [`MP-58-RECUSA-E-VOLTA-20261229.md`](MP-58-RECUSA-E-VOLTA-20261229.md) mostrou que, com o retrato
inteiro a cada entrega, quase todos os jogos de hoje passavam de 256 KiB/s. A decisão (pela recomendação,
com a aprovação prévia da dona) foi corrigir a CAUSA: o protocolo. Worktree `D:/sz-mp58-deltas-20261229`,
branch `feat/multiplayer-mp58-deltas-20261229`, a partir da origin/staging `b5c5130e7d` e juntada por merge
com a `eac7cf703e`, a `25511e5101` e a `142d72efb7`.

## Resultado

- **Deltas no protocolo 2, provados byte a byte contra o kernel** (os quatro jogos do harness, 10 mil ticks, com
  perda, atraso, ordem trocada, repetição, troca de geração e volta), no SDK do navegador, no servidor e no pacote
  local Python, com o cliente e a sala antigos negociando o protocolo 1. A saída por sala caiu de 3 a 10 vezes
  (coop 2D 256 para 86 KiB/s, turnos 126 para 12,5, mix 224 para 129) e o buraco entre estados encolheu.
- **A projeção conta com deltas** e o kernel confere que ela nunca fica abaixo do real.
- **A recusa `ROOM_OUTPUT_EXCEEDED` está ligada** (publicação, projeto salvo, rascunho da turma e aviso no
  laboratório). Os 33 exemplos da MP-51 e os jogos da família cabem, menos quatro, relatados abaixo com o número e
  a causa (o teto não subiu e a conta não afrouxou).
- **Soak de 8 h (2 × 4 h) rodou e reprova no crescimento da memória** (273 MB e 251 MB depois do aquecimento;
  teto 91 MB). A causa foi isolada no GitHub: é a memória nativa do processo do serviço ao gravar os checkpoints
  pelo `S3Client` do Bun; o heap do JS fica parado, o kernel fica parado, e o protocolo 1 cresce igual. Não
  vem dos deltas. Ação confirmada perdida: 0 em todos.
- **30 salas não certificadas.** No runner de 4 vCPU (todos os processos, banco, Redis e jogadores na mesma
  máquina) os turnos chegam a 20 salas (30 reprovam no laço de eventos, 33 ms); com deltas a saída deixou de ser
  o limite (12 KiB/s por sala nos turnos), o limite agora é a CPU da máquina. A certificação de 30 precisa do
  ambiente da abertura (MP-59/MP-62), como o recibo de carga anterior já dizia.

## 1. Deltas a 15 Hz e o retrato de referência a 1 Hz (protocolo 2)

**O formato** (`@sistemazero/core/multiplayer/snapshot-delta`, o mesmo no `delta.py` do pacote local):
o delta do estado sobre a ÚLTIMA entrega que a sala mandou àquela conexão. `b` é a base exigida (tick,
revisão e rodada); `u`/`q` são as chaves do estado público/privado que mudaram; `e`/`k` são as listas de
entidades na ordem nova, cada item sendo o número da entidade (igual à base), `{"@": n, ...}` (só as partes
que mudaram, por chaves curtas) ou `{"+": n, "g", "d", ...}` (a entidade nova inteira, na ordem do kernel);
`x`/`o` são os efeitos e resultados do tick. Os vetores da física podem ir em maiúscula (`P`, `R`, `V`, `W`):
o decimal mais curto do número de 32 bits que a física guarda, que quem recebe devolve com `Math.fround`
(só vai assim quando todos os números voltam exatos). O retrato inteiro sai na entrada, na volta, depois de
uma retomada do kernel e a cada segundo (`REFERENCE_SNAPSHOT_TICKS` = 30). A base só muda quando a entrega
sai de verdade: a que o teto de saída segura não vira base. O delta que não casa com o estado de quem recebe
(perdido, atrasado, fora de ordem, repetido, de outra geração) é descartado inteiro, nunca aplicado pela
metade, e o retrato de referência põe a tela em dia.

**A negociação sem quebrar quem não sabe delta:**

- Sala online: o `mp.room` passa a dizer a versão da sala (`protocol: 2`); o cliente novo pede
  `mp.protocol { version: 2 }` só quando a sala disse que sabe; a sala manda delta só a quem pediu. A página
  aberta antes da atualização (sem `mp.protocol`) recebe o retrato inteiro em toda entrega, como antes, e a
  página nova numa sala antiga (que não diz a versão) também. `ROOM_PROTOCOL_VERSION` = 2,
  `ROOM_ACCEPTED_PROTOCOL_VERSIONS` = [2, 1].
- Rede de casa (pacote local): a versão de cada conexão é a do envelope do `oi`. O computador com o pacote
  novo pede a 2; a sala de um download anterior recusa com `outra-versao` (a recusa dela, no envelope 1) e ele
  entra de novo com a 1, recebendo o retrato a cada tick. O download anterior que entra na sala nova fala a 1
  e recebe o que sempre recebeu. `protocolo.VERSOES_ACEITAS` = {1, 2}.
- Lançamento `1.0.0` (ainda não publicado nem sucedido, a regra do `pacote-local.md`): `protocolVersion` e
  `localProtocolVersion` 2, com o 1 aceito nos dois; o `sdk-release.test.ts` confere que o código fala a
  versão do lançamento e aceita a anterior.

**Provas:**

- `packages/multiplayer-sim/tests/snapshot-delta.test.ts` (kernel qualificado, nos quatro jogos do harness:
  2D cooperativo, 3D de ação, 3D híbrido com a vez e o mundo de blocos): 10 mil ticks cada, as quatro pessoas,
  entrega a cada dois ticks e na hora do efeito, uma troca de geração no meio e uma pessoa que cai e volta.
  Todo estado aplicado é o do kernel naquele tick: o JSON igual ao do retrato inteiro, byte a byte, e o SHA-256
  do estado público igual ao `publicHash` do kernel. Canal perfeito: nenhum descartado, nenhum buraco maior que
  o ritmo. Canal ruim (5% de perda, até 3 entregas de atraso com a ordem trocada e 3% repetidas, metade do
  replay): descarta e nunca aplica estado errado; o maior buraco cabe no segundo da referência. Os bytes no
  replay (as quatro pessoas): 2D 13,0 MB contra 114,4 MB com o retrato sempre (8,8 vezes menos); 3D 31,1 MB
  contra 213,8 MB (6,9); híbrido 5,1 contra 47,4 MB (9,3); blocos 15,3 contra 212,8 MB (14).
- `packages/multiplayer/tests/integration/snapshot-delta.test.ts` (servidor, kernel e banco de verdade): numa
  sala, quem pediu deltas e quem não pediu veem o mesmo estado público, tick a tick; quem não pediu nunca recebe
  delta; quem pediu recebe quase tudo em delta, nenhum descartado, um retrato por segundo; a volta pela conexão
  nova começa pelo retrato inteiro e segue em deltas.
- `packages/multiplayer-client/tests/host.test.ts`: o host pede deltas só à sala que disse que sabe (a sala
  antiga segue com o retrato; a futura recebe o pedido da versão do host), aplica o delta sobre o retrato e
  descarta o de outra base; a conexão nova não usa a base da antiga.
- `packages/core/src/multiplayer/snapshot-delta.test.ts`: o formato, a ordem das chaves, a entidade nova,
  renascida e que saiu, o número de 32 bits, efeitos, envelope e rodada diferentes, os deltas adulterados.
- `packages/multiplayer-python/testes/test_deltas.py`: o `delta.py` aplica os deltas que o Core escreveu e chega
  ao mesmo estado (`testes/deltas-do-core.generated.json`, gerado pelo `gerar.ts`), e o delta que ele escreve tem
  o mesmo formato; na sala de verdade (servidor e kernel pelo wasmtime), quem fala a 2 recebe deltas e quem
  fala a 1 o retrato, com o mesmo estado público; o pacote novo entra na sala do download anterior, e o download
  anterior entra na sala nova (`testes/protocolo1/`, a sala, o cliente e o protocolo como saíram no lançamento
  anterior). O `test_servidor.py` já existente confere o hash de cada estado recebido (agora montado pelos
  deltas) contra o `publicHash` do kernel em cada tick.
- Carga: o rollback N → N-1 → N (o N-1 é a origin/staging, que só fala o protocolo 1) com os jogadores novos:
  retratos inteiros do N-1 e deltas do N, nenhum descartado, 0 ação confirmada perdida.

## 2. A projeção de saída com deltas

`projectRoomOutput` conta agora o pior segundo com deltas, para quatro pessoas: um retrato de referência por
pessoa (todas as instâncias vivas, como antes) e 14 deltas com tudo o que as regras deixam mudar entre duas
entregas, pela leitura das regras: posição e velocidade de quem tem corpo que se mexe (`dynamic`,
`kinematic`), controle, teletransporte ou é peça da campanha; o giro de quem tem corpo que se mexe; os campos
que algum efeito escreve (a lista inteira daquele escopo); o dono de quem pode trocar de dono (a instância
também entra no privado de alguém, inteira); a época do teletransporte; as chaves do estado que mudam no ritmo
do tick (tick, revisão, globais, times, objetivos e o sorteio público, só quando as regras os mexem). O que
não pode mudar vai como o número. A instância que nasce entra inteira: até todas em cada delta quando nascem
por regra automática; quando só nascem por ação confirmável, no máximo o que as ações cabem num segundo
(`controlActionsPerSecond` mais a rajada, por pessoa, vezes os nascimentos de uma ação). Os números da física
de corpo vão no decimal de 32 bits (12 caracteres, `-0.123456789`); os de 64 bits, com 19. As chaves que só
mudam num acontecimento da sala (entrada e saída, quem hospeda, fase, vez, rodada, resultado, a janela de
entrada: `ROOM_EVENT_PUBLIC_KEYS`) saem junto com o efeito e ficam fora do ritmo, como os efeitos; o teste do
kernel confere essa parte à parte. `fullBytesPerSecond` é o mesmo jogo no protocolo 1.

**Prova** (`packages/multiplayer-sim/tests/output-projection.test.ts`, kernel qualificado, segundo a segundo,
com o `SnapshotDeltaSender` da sala para as quatro pessoas): a projeção das regras com as instâncias vivas
daquele segundo nunca fica abaixo do que a sala manda, nos quatro jogos (pior razão 4,2 no 2D, 3,0 no 3D,
7,1 no híbrido, 1,9 nos blocos); o que muda por acontecimento num segundo fica muito abaixo da rajada. O maior
segundo real: 30 KiB no 2D, 56,5 KiB no 3D, 12,1 no híbrido, 57,3 nos blocos.

## 3. A recusa na publicação, ligada

`compileSavedMultiplayerProject` (o compilador do servidor, para o projeto salvo, a publicação e o rascunho da
turma) passa as regras compiladas pela projeção; acima de 256 KiB/s devolve `reason: 'output'` e o serviço de
salas responde `ROOM_OUTPUT_EXCEEDED` (Core, 422). Frases: a da criança no Core ("Este jogo tem coisas demais
se mexendo ao mesmo tempo para jogar online. Tire algumas e tente de novo. Seu projeto está guardado."), a da
turma e a do painel do Estúdio (adulto e inglês), sem travessão; a linha nova no índice dos incidentes. O
laboratório de quatro telas roda o jogo e avisa com a mesma conta ("Aqui no teste o jogo roda, mas a sala
online não abre: tem coisas demais se mexendo ao mesmo tempo. Tire algumas (a que mais pesa: {modelo}) e teste
de novo."), com os números em "Detalhes". O executor dos exemplos da MP-51 confere a saída de cada exemplo (a
checagem `saida-da-sala`). Vermelho provado: o teste da recusa e o do aviso reprovam com o código de antes.

**Os jogos medidos** (KiB/s, com deltas; entre parênteses, o retrato inteiro em toda entrega):

| Jogo | Com deltas | Antes | Cabe |
| --- | --- | --- | --- |
| Os 33 exemplos da MP-51 (30 e os 3 híbridos) | 55 a 139 | 182 a 369 | sim, todos |
| Coleta da família (Jogo 2D), nos três modos | 244 | 538 | sim |
| Corrida 2D do kernel (`2d-race.json`) | 230 | 525 | sim |
| Jogo 2D Avançado (MP-35), nos três modos | 113 | 335 | sim |
| Jogo 3D (MP-37), nos três modos | 181 | 458 | sim |
| Naves: Pygame Zero, pygame-ce e Raylib 2D (MP-40) | 136 a 149 | 284 a 295 | sim |
| Turtle de desenho (MP-39), nos três modos | 239 | 1.228 | sim |
| Mundo 3D da família, nos três modos | 187 | 570 | sim |
| **Jogo 3D Avançado** (o da família, `game3dAdvancedRules`), nos três modos | **284** | 575 | **não** |
| **Corrida 3D do kernel** (`3d-race.json`) | **320** | 746 | **não** |
| **A coleta da família em 3D** (o contrato comum dos adaptadores em 3D, 8 faíscas) | **297** | | **não** |
| **Mundo 3D com a água do cenário do Molda** (a coleta com 1 a 4 faíscas) | **257 a 372** | | **não** |

**Os que passam do teto, e por quê** (o teto não subiu e a conta não afrouxou):

- **Corrida 3D (320 KiB/s):** 22 entidades, 15 com corpo que se mexe em 3D (13 números da física cada uma em
  todo delta); as 8 faíscas nascem por ação (até 40 por segundo pelo ritmo das ações) e pesam 151 KiB/s.
- **Jogo 3D Avançado (284):** os heróis renascem por regra automática (a queda), então podem chegar inteiros em
  todo delta (109 KiB/s); as balas e as moedas nascem por ação.
- **A coleta em 3D com 8 faíscas (297):** as mesmas 8 faíscas da coleta, agora com corpo 3D. Com 4, 232.
- **Mundo 3D com a água do Molda:** a regra da água escreve cinco campos públicos em cada corpo a cada tick
  (molhado, afundando e o ponto seguro em três eixos); só os quatro heróis pesam 152 KiB/s.

A projeção é o pior segundo que as regras permitem; o real medido no kernel é bem menor (a corrida 3D mandou no
máximo 56,5 KiB num segundo). Ajustes nos testes (nenhum teto mudou): os testes que abrem a sala online com a
coleta em 3D (servidor, Pro e os ensaios online) usam `onlineFamilyProject` (4 faíscas em 3D; sem faísca no caso
da água do Molda), e o caso da água confere que a versão com faíscas é recusada. Os adaptadores e o laboratório
seguem com a coleta de 8. `room-output.test.ts` guarda a medida de cada jogo.

## 4. Carga, soak e 30 salas

Tudo pelo workflow `multiplayer-carga.yml`, no GitHub (nada pesado na máquina local). Os relatórios brutos ficam
nos artefatos dos runs (30 dias).

### O antes e o depois dos deltas (modo `deltas`, a mesma máquina e a mesma pilha)

Run [52532480522](https://github.com/informach/sistema-zero/actions/runs/52532480522), SHA `a7517502f1`, Intel
Xeon 6975P-C (4 vCPU). Cada cenário roda com os jogadores do protocolo 1 (o retrato inteiro a cada entrega) e
depois com os do protocolo 2 (deltas), com o mesmo número de salas e a mesma duração.

| Cenário | Protocolo | Estados recebidos (retratos / deltas) | Saída KiB/s por sala | ACK p50 / p95 / p99 (ms) | Entre estados p50 / p95 / p99 (ms) | CPU do serviço (ms/tick) | Laço p99 (ms) | RSS pico (MB) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coop-2d, 8 salas | 1 | 96.364 / 0 | 256,0 | 55 / 116 / 159 | 40 / 250 / 1000 | 8,94 | 15 | 1805 |
| coop-2d, 8 salas | 2 | 6.468 / 182.086 | **85,6** | 76 / 144 / 187 | 40 / **100 / 150** | 9,26 | 15 | 1757 |
| ação 3D no teto, 4 salas | 1 | 12.042 / 0 | 255,9 | 51 / 113 / 152 | 150 / 1000 / 5000 | 16,70 | 15 | 1681 |
| ação 3D no teto, 4 salas | 2 | 2.275 / 50.039 | 256,0 | 93 / 192 / 247 | **40 / 150 / 1000** | 18,40 | 20 | 1716 |
| turnos privados, 8 salas | 1 | 98.038 / 0 | 125,9 | 35 / 52 / 72 | 70 / 100 / 100 | 5,36 | 7,5 | 1746 |
| turnos privados, 8 salas | 2 | 6.437 / 91.595 | **12,5** | 34 / 54 / 72 | 70 / 100 / 100 | 5,40 | 7,5 | 1763 |
| mix, 8 salas | 1 | 71.179 / 0 | 223,5 | 100 / 216 / 307 | 70 / 250 / 500 | 9,94 | 20 | 1975 |
| mix, 8 salas | 2 | 6.324 / 139.832 | **129,2** | 152 / 320 / 400 | **40 / 150 / 250** | 10,31 | 20 | 1975 |

Nenhum delta descartado em nenhum cenário. Como ler:

- No 2D e nos turnos a sala manda a mesma coisa com um terço a um décimo dos bytes, com a mesma CPU (±4%).
- No 3D no teto de corpos e no mix, o protocolo 1 já batia no teto de saída e a sala SEGURAVA entregas (buraco de
  até 5 s entre estados no 3D). Com deltas cabem todas: o 3D recebe 4,3 vezes mais estados e o mix 2 vezes mais.
  Por isso a CPU do serviço sobe (+10% no 3D, +4% no mix) e o ACK fica mais lento nesses dois: é o trabalho de
  entregar o que antes ficava para trás, na mesma máquina de 4 vCPU em que rodam o kernel e os jogadores. O 3D no
  teto continua a 256 KiB/s (ele é o jogo feito para ficar no limite) e reprova no orçamento de CPU por tick do
  kernel (7,5 ms contra 5), como já reprovava antes dos deltas na máquina mais lenta (recibo de 24/12).
- O remetente ficou mais leve entre o primeiro run (2b20b4ea, run 52520037189) e este (a7517502): o laço p99 do
  mix com deltas caiu de 33 para 20 ms. A comparação estrutural e o cache por par (base, estado) evitam montar o
  JSON para comparar.

### Rampas (modo `carga`, protocolo 2) e as 30 salas

Salas sustentadas por cenário (a maior rampa que passa no laço de eventos, no ACK, na admissão e na saída) e, à
parte, o portão de CPU por tick do kernel (2 ms no 2D, 5 ms no 3D), como a ferramenta grava:

| Run | Máquina | coop-2d | turnos privados | ação 3D no teto | mix | Portão de CPU por tick |
| --- | --- | --- | --- | --- | --- | --- |
| [52520037189](https://github.com/informach/sistema-zero/actions/runs/52520037189) (2b20b4ea) | Xeon 6975P-C | 10 (20 reprova: laço 33 ms) | **20** (30 reprova: laço 33 ms) | 0 (laço 33 ms em 4) | 4 | reprova só no mix (3D 7,5 ms em 4 salas) |
| [52532480522](https://github.com/informach/sistema-zero/actions/runs/52532480522) (a7517502) | EPYC 9V74 | 8 (10 reprova: laço 33 ms) | 10 (20 reprova: laço 33 ms) | 4 | 4 | reprova no coop (3 ms), no 3D e no mix (7,5 ms) |

A ferramenta grava `sustainableRooms` 0 no primeiro (o 3D não sustentou nenhuma) e 4 no segundo, com
`recommendedMaxActiveRooms` 2 (70%). **As 30 salas não foram certificadas**: no runner hospedado tudo divide 4
vCPU, e o que estoura é o laço de eventos e a CPU por tick, não a saída (com deltas os turnos mandam 12 KiB/s por
sala). `CERTIFIED_CAPACITY` continua `null`. A medição de 30 precisa das réplicas da abertura (MP-59/MP-62).

### Caos, rollback e diário com o protocolo 2

Run 52532480522: os 10 casos de caos (kill -9, Redis perdido, R2 lento e fora, R2 incompleto com kill -9, banco
lento, rede dividida, zumbi, kernel travado, bilhete repetido, relógio desalinhado) passaram com 0 ação confirmada
perdida e 0 dono duplo, nenhum delta descartado. O rollback N → N-1 → N passou com os jogadores novos recebendo
retratos do N-1 e deltas do N (15.259 retratos e 7.085 deltas na ida; 5.030 e 28.413 na volta). O diário passou.

### Soak de 8 h

O job hospedado não passa de 6 h, então as 8 h rodam em dois segmentos de 4 h, um depois do outro (`soak` e
`soak-2`), cada um com a pilha nova, 8 salas do mix e os jogadores do protocolo 2. As salas não atravessam de um
segmento para o outro (o prazo de retomada é de 60 s, e entre dois jobs há a subida de uma máquina nova): é a mesma
carga por 8 h, em duas máquinas, e cada segmento é avaliado sozinho. Run
[52520044728](https://github.com/informach/sistema-zero/actions/runs/52520044728), SHA `2b20b4ea21`.

| Segmento | Máquina | Estados (retratos / deltas / descartados) | Saída KiB/s por sala | ACK p50 / p95 / p99 (ms) | Laço p99 (ms) | CPU do serviço (ms/tick) | Memória depois do aquecimento | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 (4 h) | Xeon 6975P-C | 451.749 / 10.411.001 / 0 | 129,8 | 127 / 288 / 378 | 20 | 10,07 | +273 MB (85,7 MiB/h) | reprova só na memória |
| 2 (4 h) | EPYC 7763 | 445.443 / 10.489.860 / 0 | 110,9 | 434 / 781 / 974 | 33 | 11,45 | +251 MB (78,8 MiB/h) | reprova na memória e na CPU da máquina mais lenta |

Em ambos: 0 ação confirmada perdida, 0 sala com dois donos, 0 slot duplo, 0 cota violada, 0 sala que caiu. O EPYC
7763 é a máquina que já reprovava na CPU por tick no recibo de 24/12.

**De onde vem a memória** (soaks de diagnóstico de 1 h; cada amostra separa o processo do serviço dos processos do
kernel que ele abre):

| Run | O que mudou | Serviço (MiB/h) | Kernel (MiB/h) |
| --- | --- | --- | --- |
| [52569313384](https://github.com/informach/sistema-zero/actions/runs/52569313384) | protocolo 1 (o antes dos deltas) | +96,6 | −21,0 |
| [52569314381](https://github.com/informach/sistema-zero/actions/runs/52569314381) | protocolo 2 | +100,9 | −2,0 |
| [52596312901](https://github.com/informach/sistema-zero/actions/runs/52596312901) | protocolo 2, checkpoints num diretório (sem o `S3Client`) | **+14,5** | +12,6 |

No run [52583241067](https://github.com/informach/sistema-zero/actions/runs/52583241067) o nó do ensaio mediu o heap
depois de um coletor completo a cada 10 min: 60 a 70 MB e cerca de 960 mil objetos vivos do começo ao fim, enquanto a
memória residente subia. Conclusão: não há objeto do JS preso (nem dos deltas), o protocolo não muda nada, e o
crescimento some quando os checkpoints não passam pelo `S3Client` do Bun (`R2CheckpointStore`, o mesmo cliente que
fala com o R2 em produção). É memória nativa do cliente S3 do Bun 1.3.11, cerca de 40 a 50 MiB por hora por nó com
4 salas. **Pendente, fora desta entrega:** trocar o cliente dos checkpoints (um PUT por `fetch` com a assinatura
SigV4, medido de novo no soak) ou um Bun que corrija o vazamento; depois disso, repetir as 8 h. As refs de
diagnóstico (`-protocolo1-`, `-heap-`, `-arquivo-`) ficaram no workflow para essa repetição.

## Gerados

Conferidos aqui (os rápidos) e no CI completo (todos):

- `check:validation-profile` (o perfil do studio-runtime mudou: o Core de multiplayer entra no runtime) e
  `pro-multiplayer-loaders.generated.json` do Core.
- `check:multiplayer-bootstrap`: os cinco `*Bootstrap.generated.json` da prévia (2D, 3D, gk, g3k, Mundo 3D),
  que levam o cliente com o `SnapshotDeltaReceiver`.
- `check:pro-engine-copies` e `check:scene3d-runtime`: sem mudança, conferidos.
- `gerar.ts --check` do pacote local: `limites.py` (`referenceSnapshotHz`), `versao.json` (protocolo 2,
  aceita 1), `multiplayerPythonPackage.generated.ts` do Estúdio e `testes/deltas-do-core.generated.json`
  (os deltas que o Core escreve, para o `test_deltas.py`; sem seno e cosseno, que mudam de sistema para sistema).
- `check:adapter-support`: sem mudança (conferido pelo CI no `ci-estudio`).
- Manifesto `packages/multiplayer-sim/releases/1.0.0.json` (`release-artifacts`): `protocolVersion` 2 e os dois
  zips. O do navegador foi gravado pelo que o CI montou (artefato `multiplayer-sdk-release-<sha>` do Ubuntu, run
  52532443449: `9e0121c2…`, 5.757.732 bytes, igual ao que o macOS e o Windows montaram no mesmo run); o do pacote
  local, `c778eaa7…`, 5.362.114 bytes. Os três `multiplayer-pacote-local` (Ubuntu, macOS e Windows) conferem o
  manifesto no CI.

## Mudanças no Core

- Novo `multiplayer/snapshot-delta.ts` (subpath `@sistemazero/core/multiplayer/snapshot-delta`): o formato, o
  remetente e quem recebe.
- `multiplayer/output-projection.ts`: a projeção com deltas (`bytesPerSecond`), o protocolo 1
  (`fullBytesPerSecond`), `deltaBytes` e as chaves de acontecimento (`ROOM_EVENT_PUBLIC_KEYS`,
  `ROOM_EVENT_PRIVATE_KEYS`).
- `multiplayer/errors.ts`: `ROOM_OUTPUT_EXCEEDED` (422), o 27º erro.

## Serviços para deploy

Nada foi publicado. O que a entrega pede, na ordem:

1. **multiplayer** (Railway): o servidor que negocia o protocolo, manda deltas e recusa `ROOM_OUTPUT_EXCEEDED` na
   abertura do projeto salvo. Sem migration e sem variável nova.
2. **Os apps que levam o editor e o SDK do navegador**: community-kids, community (o pacote `familia`), admin e
   escola (só staging). A página que estiver aberta antes do deploy segue no protocolo 1 com o servidor novo (provado
   pelo rollback N ↔ N-1 e pelo teste de integração).
3. **studio-runtime** (Worker): o `runtime/validation-profile.json` mudou. A decisão do deploy do Worker é da
   sessão principal.

O pacote local (o download do Python) sai pelo lançamento `1.0.0`, ainda não publicado.

## Decisões tomadas pela recomendação

- **As chaves de acontecimento ficam fora do ritmo da projeção** (`ROOM_EVENT_PUBLIC_KEYS`: entrada e saída, quem
  hospeda, fase, vez, rodada, resultado, janela de entrada): elas mudam num acontecimento, como os efeitos, e o
  teste do kernel confere essa parte à parte. Contá-las em todo delta reprovaria jogos que cabem.
- **Os vetores da física vão no decimal de 32 bits** (`P`, `R`, `V`, `W`) só quando todos os números voltam exatos
  com `Math.fround`; senão vão como estão. A projeção conta 12 caracteres por número de corpo.
- **O lançamento `1.0.0` foi editado no lugar** (protocolo 2, aceita 1): ainda não foi publicado nem sucedido, a
  regra do `pacote-local.md`. O zip do navegador gravado é o que o CI montou (o `release-artifacts` não roda aqui).
- **Os testes que abrem a sala online com a coleta em 3D usam `onlineFamilyProject`** (4 faíscas; sem faísca no
  caso da água do Molda), e o caso da água confere que a versão com faíscas é recusada. Os adaptadores e o
  laboratório seguem com as 8 faíscas. Nenhum teto mudou.
- **A recusa ficou ligada mesmo com quatro jogos acima do teto** (Jogo 3D Avançado, corrida 3D, a coleta 3D com 8
  faíscas e o Mundo 3D com a água do Molda): o brief pede relatar, não subir o teto nem afrouxar a conta.
- **O soak de 8 h em dois segmentos de 4 h**, pilha nova em cada um, sem encurtar o tempo (a retomada das salas
  entre jobs não cabe no prazo de 60 s).
- **O vazamento do `S3Client` não foi consertado aqui**: é anterior aos deltas, acontece no protocolo 1, e trocar o
  cliente dos checkpoints de produção pede a prova contra o R2 de verdade. Fica diagnosticado, com o caminho.
- **O orçamento de bundle do Estúdio** (`BridgeMode` 4.750.315 bytes contra 4.750.000, run 52543572054) reprovou
  igual na origin/staging pura (`9891964af8`, run 52531290933, 4.750.305 bytes): não foi consertado aqui. Depois do merge
  da staging `25511e5101` ele passou (run 52558126282).
- **Um teste do Estúdio parou com `Out of memory` no runner** (`mp35-integration-review`, cenário `botoes`, run
  52558126282) e passou na reexecução do job, sem mudança de código; no run anterior, com o mesmo código do
  Multiplayer, ele tinha passado.
