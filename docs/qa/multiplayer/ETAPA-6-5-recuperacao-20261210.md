# Etapa 6.5: journal, checkpoint, retomada e fencing de processo (MP-23), 10/12/2026

Lote do plano do Multiplayer (servidor online primeiro). Branch
`feat/multiplayer-etapa6-recuperacao-20261210`, worktree `D:/sz-mp-servidor-20261207`, base
`392451bd59` (staging local com as Etapas 6.1 a 6.4b). Sem integrar, sem push na staging, sem PR,
sem deploy. Subplano: `03-servidor-borda-e-recuperacao.md`, seção MP-23; contratos em
`00-contratos-e-decisoes.md` (durabilidade, estados da sala e checkpoints).

## O que funciona

### Diário durável (journal)

- Cada quadro do kernel vira uma entrada do diário da sala (`JournalFrame`): o frame canônico
  exato, a posição (`seq`), a rodada, quem ocupa cada lugar e o hash público que o kernel devolveu.
  `seq` só cresce na sala inteira (todas as rodadas e gerações): é o `durable_tick` da sala e o
  `tick` de `room_input_batches`/`room_checkpoints`. O `durable_cursor` conta as ações confirmadas.
- `RoomJournalWriter` (`application/recovery/checkpoint.service.ts`) grava em lote: comprime,
  cifra (AES-256-GCM, nonce aleatório por objeto, a chave do objeto como dado associado, a chave
  atual do anel `MP_JOURNAL_KEYS`), grava no
  armazenamento privado, RELÊ e confere o hash e a autenticação, e só então registra no banco
  (`appendJournal`) o lote e as ações confirmadas (`room_commands`), na MESMA transação que
  confere a posse e a posição.
- A posse é conferida com a linha da sala travada: mesma geração, mesmo processo, sala aberta e
  `lease_until` no prazo. A eleição trava a mesma linha e só vale com a posse vencida.
- O lote começa logo depois do último durável: lote repetido (`journal-repeated`) ou com buraco
  (`journal-gap`) é recusado na gravação. Checkpoint nunca volta para trás.
- ACK, placar e resultado só saem depois do `commit`:
  - tick com ação, efeito, resultado, entrada ou saída de jogador espera o diário e só então
    entrega o estado e os ACKs;
  - movimento sai na hora e desce em lote a cada segundo;
  - com o prefixo durável 5 s atrasado, a sala para de avançar até o diário alcançar;
  - 60 s sem durabilidade, a sala fecha com `durability-lost`.
- Reenvio de uma ação já no diário recebe o ACK de novo e não entra outra vez, inclusive depois
  de uma retomada (as operações confirmadas voltam do banco). `room_command_operation_uq` (sala,
  perfil, operação) continua sendo a garantia final.

### Chaves do diário (rotação)

- Anel próprio do diário, `MP_JOURNAL_KEYS`: entradas `id:base64` (32 bytes) separadas por vírgula.
  A primeira cifra e as outras ainda decifram. Nada derivado do `INTERNAL_API_TOKEN` nem de outro
  segredo.
- O id da chave vai em cada lote e em cada checkpoint (`key_id`) e no cabeçalho da cópia conferida
  das regras. Girar a chave é pôr a nova na frente e manter a anterior até as salas abertas
  terminarem.
- Lote ou checkpoint com id fora do anel é recusa terminal: a retomada fecha a sala com
  `recovery-key-unknown`.
- Vazia ou `pendente` conta como ausente (a convenção do `ai`). Sem anel, nada é durável. O bucket
  configurado sem anel recusa o boot.

### Checkpoint

- O kernel já expunha `sz_checkpoint`/`sz_restore` (`multiplayer-sim/src/session.ts`); o pool
  ganhou as operações `checkpoint` e `restore` no IPC (quadro de pedido até 4 MiB, como no
  contrato; checkpoint até 2 MiB). O checkpoint do kernel é autenticado pelo próprio kernel com a
  semente privada, a sala, as regras e o kernel.
- O objeto do checkpoint leva o retrato da autoridade (`AuthoritySnapshot`: rodada, vagas,
  épocas, cursores, a semente da rodada, o estado público) e o checkpoint do kernel, num contêiner
  versionado (`CHECKPOINT_FORMAT_VERSION = 1`), comprimido e cifrado como o diário.
- Checkpoint a cada 5 s e em cada troca de fase (início, pausa, volta, recomeço). O de troca de
  fase é obrigatório: se falhar, fica pendente e nenhum quadro posterior desce antes dele (a rodada
  sempre tem o próprio ponto de partida). O periódico que falha não apaga o último bom.
- Leitura recusa:
  - objeto truncado ou trocado (SHA-256 dos bytes guardados e autenticação do GCM);
  - versão desconhecida (`checkpoint-version`, `journal-version`);
  - checkpoint de outra sala, posição, regras ou kernel (`checkpoint-mismatch`).

### Retomada

- `RoomRecoveryService.recoverRoom(roomId, expectedGeneration): Promise<RecoveryResult>`, com
  `RecoveryResult = { status: 'restored' | 'closed', generation, cursor }`, como no subplano.
- Eleição (`claimRecovery`) por CAS na linha travada: posse vencida, geração esperada e outro
  processo. Na mesma transação:
  - a geração sobe +1 (o gatilho da 0002 exige processo novo);
  - `recovery_deadline` nasce: 60 s desde a última posse do processo que caiu, e vale até o fim
    da queda;
  - quem jogava passa a `reconnecting` até o prazo.
- As regras voltam sem o processo antigo:
  - a cópia conferida do jogo da sala (`DurableRoomArtifacts`) é gravada cifrada no armazenamento
    privado, e relida, ANTES de a sala abrir;
  - a retomada relê a cópia pela origem IMUTÁVEL da sala e confere sala, origem, hash canônico das
    regras (o da linha da sala) e, no projeto salvo, o projeto da origem;
  - no projeto salvo, o projeto volta à memória do processo novo, para o
    `GET /v1/rooms/:id/artifact`.
- O kernel é restaurado com a mesma semente e o diário é repetido quadro a quadro. Cada quadro tem
  de dar o MESMO hash público da primeira vez: é a paridade de estado. Divergência, objeto truncado
  ou versão desconhecida fecham a sala com `recovery-failed`.
- Pronta, a sala passa de `recovering` para `lobby`/`running` com a posse renovada e abre no
  Colyseus do processo novo (`RoomGateway.adopt`). Os jogadores voltam pela borda (6.3) com
  admissão nova na geração nova, no mesmo lugar e época.
- Prazo: passou dos 60 s (na eleição, na conclusão ou na varredura), a sala fecha com
  `recovery-expired` e devolve slot e vaga.
- Quem dispara: a varredura de 5 s de cada processo (`sweepAbandoned`). Com a retomada ligada, a
  sala aberta sem dono volta ou fecha com motivo. Sem armazenamento privado, fecha com
  `owner-lost`, como antes.

### Fencing

- Processo zumbi não grava diário, checkpoint, posse, bilhete de upgrade nem fechamento:
  - com a posse vencida, já antes de alguém se eleger;
  - na geração velha, depois da eleição;
  - nem pelo banco direto, onde o gatilho `room_write_generation_fence` cerca a geração velha.
- Na sala, o ACK só sai com o `commit` aceito E a posse local ainda no prazo.
- Dois candidatos travam a mesma linha: um vence e o outro encontra a geração nova. Slot do autor
  e vaga do anfitrião acompanham a geração (FK com `ON UPDATE CASCADE`). A sala continua sendo
  uma só.

### Redis

O subplano MP-23 não põe o Redis no caminho da retomada: o Postgres é a autoridade (eleição,
posse, diário) e o armazenamento privado guarda os objetos. O Redis entra na MP-24/6.6 (presença e
roteamento de réplicas). O caso "perda de Redis" fica provado pela composição: o processo B da
integração sobe sem Redis nenhum e retoma a sala. Nada foi criado no Railway.

## Arquivos

- Novos:
  - `src/application/recovery/{checkpoint,recover-room,replay-journal}.service.ts`;
  - `src/domain/ports/{checkpoint,checkpoint-blob-store}.port.ts`;
  - `src/infrastructure/storage/{r2-checkpoint-store,file-checkpoint-store,journal-cipher}.ts`;
  - `src/infrastructure/origin/durable-room-artifacts.ts`.
- Migration `0008_room_recovery_journal` (pelo `db:generate`, `when` do relógio):
  - `rooms.recovery_deadline`;
  - chave de `room_checkpoints` de (sala, geração, `cursor`) para (sala, geração, `tick`): dois
    checkpoints podem ter o mesmo número de ações confirmadas.
- Alterados:
  - autoridade (`seq`, retrato, `restoreFrom`, deduplicação e recibo da ação);
  - sala do Colyseus (ACK depois do diário, descarga, checkpoints, atraso);
  - pool, IPC e processo do kernel (`checkpoint`/`restore`);
  - `RoomRuntimeStore` (diário, eleição, conclusão);
  - fábrica do runtime (cópia conferida, `resume`);
  - `RoomGateway.adopt`, `sweepAbandoned`, composição e env.

## Testes (negativos primeiro)

| Caso | Onde |
| --- | --- |
| Objeto truncado, de outra chave ou de outro lugar | `tests/unit/room-journal.test.ts` |
| Rotação: lote da chave antiga legível com o anel novo; chave fora do anel → `key-unknown`; anel malformado recusado | `tests/unit/room-journal.test.ts` |
| Configuração: bucket sem anel recusado, anel inválido recusado, `pendente` conta como ausente | `tests/unit/room-journal.test.ts` |
| Variáveis da retomada só no serviço Multiplayer do staging (portão), nunca em produção | `scripts/ci/railway-config.test.ts` |
| Checkpoint lento (1 500 ms, acima do teto do passo) é preparação: nenhum estouro, sala de pé (servidor) | `tests/integration/kernel-pool.test.ts` |
| O mesmo na sala local do Estúdio: três `sz_checkpoint` acima do teto não derrubam a sala | `studio/.../simulator/roomSupervisor.test.ts` |
| Checkpoint truncado (contêiner e checkpoint do kernel), versão incompatível, outra sala/posição | `tests/unit/room-journal.test.ts` |
| Diário repetido ou com buraco (leitura); lote de versão incompatível, truncado ou fora da faixa | `tests/unit/room-journal.test.ts` |
| Diário adulterado (hash de um quadro) e checkpoint do kernel cortado: retomada recusada | `tests/unit/room-journal.test.ts` |
| Armazenamento fora: nada registrado, quadros esperam, checkpoint obrigatório vai antes | `tests/unit/room-journal.test.ts` |
| Paridade: checkpoint + diário = o mesmo estado sem a queda; seguem iguais quadro a quadro | `tests/unit/room-journal.test.ts` |
| Diário repetido/buraco recusado na gravação; checkpoint não volta | `tests/db/room-recovery.test.ts` |
| Processo zumbi (posse vencida e depois da eleição), inclusive pelo banco direto | `tests/db/room-recovery.test.ts` |
| Dois candidatos ao mesmo tempo: um vence, uma sala, slot e vaga na geração nova | `tests/db/room-recovery.test.ts` |
| Prazo vencido na conclusão e sem eleição: `recovery-expired`, slot e vaga devolvidos | `tests/db/room-recovery.test.ts` |
| Queda depois da persistência e antes do ACK; outro processo (sem Redis e com a chave já girada) retoma em menos de 60 s; placar preservado; reenvio não duplica; ação nova só com ACK durável | `tests/integration/process-recovery.test.ts` |
| Processo novo sem a chave de A no anel: a sala fecha com `recovery-key-unknown` | `tests/integration/process-recovery.test.ts` |
| Checkpoint truncado no armazenamento: a sala fecha com `recovery-failed` | `tests/integration/process-recovery.test.ts` |

Local (só arquivos isolados, como combinado): `bun test tests/unit/room-journal.test.ts` (8/8),
`tests/integration/kernel-pool.test.ts -t "checkpoint lento|teto"` (2/2), `roomSupervisor.test.ts`
do Estúdio (23/23),
`scripts/ci/railway-config.test.ts -t "6.[45]"` (2/2),
`tests/unit/room-authority.test.ts` (8/8) e `tests/unit/room-authority-review.test.ts` (5/5);
`bunx biome check` nos arquivos do pacote.

CI: ver "Execução" abaixo.

## Pendências

- O bucket privado do R2 e as variáveis estão declarados em `.railway/variables.ts`, atrás do
  portão do Multiplayer, mas não existem no Railway nem no Cloudflare (a coordenação cria na 6.6):
  `MP_CHECKPOINT_R2_BUCKET`, `MP_JOURNAL_KEYS`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
  `R2_SECRET_ACCESS_KEY`. ⚠️ Como `.railway/variables.ts` declara `preserve`, as cinco precisam
  existir no painel do staging (pode ser com `pendente`, que conta como ausente) antes de este lote
  chegar à origin. Sem os valores reais, a retomada fica desligada e a sala sem dono fecha com
  `owner-lost`.
- Coletor de objetos órfãos e compactação do diário depois do checkpoint: os objetos de uma sala
  ficam no armazenamento depois que ela fecha.
- O processo que perdeu a posse sem cair (banco fora por mais de 10 s) não se elege para a
  própria sala: o gatilho exige outro processo. Com uma réplica só, essa sala fecha no prazo; com
  as réplicas (6.6), outra retoma.
- O cliente ainda não descobre sozinho a geração nova depois da retomada (MP-24: binding opaco e
  reconexão depois da eleição); nos testes, o jogador pede o lugar na geração nova.
- Turno e direito em tempo real (MP-25): o prazo de turno é em ticks do kernel; a retomada não
  fabrica tempo, mas também não converte o tempo parado em evento de fim de vez.
- Perda do processo do KERNEL dentro de um serviço vivo continua fechando a sala
  (`kernel-failed`); a retomada cobre a perda do processo do serviço.

## Decisões (tomadas pela coordenação em 10/12, pelo mais recomendado e robusto)

1. Chave da cifra própria do diário, com anel e id de chave por objeto (rotação sem perder as salas
   abertas). Nada derivado do `INTERNAL_API_TOKEN`.
2. As regras da sala voltam da cópia conferida gravada pelo serviço no bucket privado, relida pela
   origem imutável da sala.
3. As variáveis do R2 e do anel ficam declaradas agora; o bucket e as variáveis no painel ficam
   para a 6.6, junto com a ativação.
4. `sz_checkpoint` entra na preparação depois do lote do limite do passo. Feito: a staging local
   `dfc825024e` foi juntada, e `sz_checkpoint` está em `KERNEL_SETUP_OPERATIONS` (servidor) e em
   `ROOM_KERNEL_SETUP_OPERATIONS` (Estúdio), conferidos iguais no teste de paridade.

## Execução

- CI completo no SHA `c69191d16a` (ref `qa/multiplayer-etapa6-5-final-20261210`): run 48521271989, **success** em todos os jobs, sem rerun.
- Rodada anterior (antes do merge com o limite do passo), SHA `64d74e2d19`: run 48517234174, tipos e `ci-multiplayer` verdes, inclusive a retomada de ponta a ponta (processo A cai antes do ACK; processo B, sem Redis e com a chave girada, retoma em menos de 60 s; placar preservado; reenvio sem duplicar).
- Primeira rodada, SHA `dd5078dfdb`: run 48511873564, 3 falhas do lote corrigidas em `b0486dbd52` (teto do IPC no passo, testes que contavam salas de outros, espera da geração 2).
- Variáveis: o serviço só entra na IaC com o portão `RAILWAY_MULTIPLAYER_SERVICE_ID`; com ele fechado, as variáveis novas não mudam o plano do deploy. Elas são criadas no painel na ativação (6.6), junto com o bucket privado.
