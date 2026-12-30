# MP-58 · Checkpoints no R2 sem o `S3Client` do Bun (29/12/2026)

O soak de 8 h da MP-58 ([`MP-58-DELTAS-SOAK-20261229.md`](MP-58-DELTAS-SOAK-20261229.md), run
[52520044728](https://github.com/informach/sistema-zero/actions/runs/52520044728)) reprovou só no crescimento da
memória (+273 MB e +251 MB depois do aquecimento, teto 91 MB). Os soaks de diagnóstico isolaram a causa na memória
nativa do `S3Client` do Bun 1.3.11, que o `R2CheckpointStore` usava para gravar os checkpoints das salas no R2.
Aqui o cliente foi trocado (a causa), sem mexer em teto, prazo nem caso. Worktree `D:/sz-mp-r2-leak-20261229`,
branch `fix/multiplayer-checkpoint-r2-20261229`, a partir da `feat/multiplayer-mp58-deltas-20261229`
(`00505a2082`) e juntada por merge com a origin/staging `b238bbd7dd` e depois com a `0048f48263` (que já traz a
MP-58). Diferença para a staging: só os seis arquivos do Multiplayer da troca, mais a documentação.

## Resultado

- **O vazamento acabou.** O `R2CheckpointStore` fala com o R2 por `fetch` com a assinatura SigV4 do próprio serviço
  (sem dependência nova). No soak de 1 h, na mesma máquina e no mesmo dia, o processo do serviço foi de +103,2 MiB/h
  (o `S3Client`) para +13,3 MiB/h, a faixa do ensaio sem R2 nenhum (+17,1). No soak de 4 h (o primeiro segmento das
  8 h) a memória ficou em **+6 MB** depois do aquecimento (antes +273 MB; teto 88 MB).
- **Mesmo contrato, mais estrito no erro:** as mesmas chaves, o mesmo bucket e as mesmas variáveis; GET num pedido só;
  só `NoSuchKey` é ausência (o bucket errado passa a ser erro); o erro do R2 sobe com status e código S3.
- **Provado fora do nosso código:** a assinatura bate com os exemplos oficiais da AWS e é aceita pelo VersityGW, que
  confere o SigV4 como o R2 (job `ci-multiplayer`). Caos (R2 lento, fora e cortado), diário com 56 mil gravações por
  sala-hora e rollback N ↔ N-1 passaram com o cliente novo, com 0 ação confirmada perdida.
- **Sem custo:** CPU do serviço e laço de eventos iguais aos do `S3Client` na mesma máquina.
- **O que continua reprovando é a máquina do runner** (CPU por tick e laço de eventos nos processadores mais lentos),
  como antes da troca; nenhum orçamento de memória reprovou.
- **Não houve prova contra o R2 de staging**: o GitHub não tem credencial do R2 e ela não pode vir para este
  computador. A prova fica para o deploy na staging (seção 6).

## 1. A troca

- **`packages/multiplayer/src/infrastructure/storage/s3-sigv4.ts` (novo):** a assinatura AWS Signature Version 4
  do serviço (`node:crypto`, sem dependência nova). O caminho e a consulta assinados são os da própria URL,
  codificados no RFC 3986, e quem monta a URL já a escreve assim: o que vai na rede é o que foi assinado. Conferida
  contra os dois exemplos da documentação da AWS (GET Object com `Range` e a listagem com a consulta fora de ordem:
  a mesma assinatura, caractere por caractere).
- **`R2CheckpointStore` por `fetch`:** o mesmo contrato da porta (`put`, `get`, `delete`, `list`), as mesmas chaves,
  o mesmo bucket e o mesmo estilo de caminho (`<endpoint>/<bucket>/<chave>`), região `auto`. Diferenças, todas para
  menos risco:
  - o GET é um pedido só (antes HEAD e depois GET: dois pedidos, e o objeto podia sumir entre os dois);
  - 404 com o código `NoSuchKey` é ausência (`null`); qualquer outro 404 (o bucket errado, `NoSuchBucket`) é erro.
    Antes o HEAD devolvia 404 sem corpo e tudo virava "não existe", e uma sala com o bucket trocado voltaria do zero
    sem avisar;
  - o erro do R2 chega como `R2RequestError` com `status`, `code` (o código S3 do corpo, ou `HTTP_<status>`) e a
    operação; a mensagem não leva credencial, assinatura nem endereço. Erro de rede chega como o erro do `fetch`.
    Nada é engolido;
  - o corpo do PUT vai com o SHA-256 assinado (`x-amz-content-sha256`; o Bun mandava `UNSIGNED-PAYLOAD`): o R2
    recusa o corpo que chegar diferente. A integridade do conteúdo continua sendo o SHA-256 que a aplicação calcula
    e confere na releitura. Custo medido: 0,5 ms por MiB;
  - sem retentativa no armazenamento, como antes (o `write` do Bun com bytes faz um PUT simples, sem a retentativa
    das partes do multipart: `Blob.zig` e `S3.upload` do Bun 1.3.11). Quem chama decide: o checkpoint periódico
    tenta de novo na próxima volta e o último bom continua valendo;
  - sem `redirect` seguido (um 3xx é erro: a assinatura não vai a outro endereço).
- **Nenhuma variável nova.** As mesmas `MP_CHECKPOINT_R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` e
  `R2_SECRET_ACCESS_KEY`.

## 2. Testes (primeiro reprovando)

- **`tests/unit/r2-checkpoint-store-sigv4.test.ts` (novo):** os exemplos da AWS e um R2 falso no loopback que confere
  a assinatura de cada pedido com uma conta própria (não a do serviço), o `x-amz-date`, o `x-amz-content-sha256`
  contra o corpo recebido, PUT, GET num pedido só, DELETE, a listagem em duas páginas com o token de continuação
  (com entidade XML no token), 404 `NoSuchKey` como ausência, 5xx, 403 e `NoSuchBucket` como erro, a credencial
  errada recusada e a chave inválida recusada antes de qualquer pedido.
  - **Antes da troca:** o arquivo não carregava (o módulo da assinatura não existia), e uma cópia só com os testes
    do armazenamento, rodada contra o `S3Client` antigo, reprovou em 7 de 8: o PUT ia com `UNSIGNED-PAYLOAD`
    (`XAmzContentSHA256Mismatch`), o erro não trazia `status`, e o corpo de uma vista de buffer deu `UnknownError`.
    A assinatura do Bun passou na conferência do R2 falso (o teste confere a assinatura de verdade, não só a forma).
  - **Depois:** 10 de 10.
- **`tests/integration/r2-checkpoint-store-versitygw.test.ts` (novo):** o `R2CheckpointStore` contra o VersityGW
  (servidor S3 que confere o SigV4 como o R2, imagem fixada por digest, região `auto`), na fundação do Multiplayer
  (Docker). Um checkpoint de 3 MiB gravado e relido byte a byte, lotes pequenos, listagem completa e com limite,
  apagar tudo, ausente como `null`, segredo errado recusado (403) e bucket inexistente como erro (`NoSuchBucket`).
  Passou no CI (job `ci-multiplayer`). O `S3Client` antigo nem conversava com o VersityGW (`ConnectionClosed` em
  todo pedido, recibo da carga).
- `tests/unit/r2-checkpoint-store-list.test.ts` (a paginação) segue igual e passa.

## 3. Memória: o soak de 1 h com o cliente novo

O mesmo soak do recibo do vazamento (workflow `multiplayer-carga.yml`, ref `-soak1h-`): 1 h, 8 salas do mix, 2 nós,
jogadores do protocolo 2, os checkpoints no MESMO alvo dos runs de antes (o R2 falso local `load/fake-r2.ts`, falado
pelo `R2CheckpointStore`). Para comparar igual com igual, a tabela recalcula todos os runs com a mesma conta, a do
avaliador (`load/report.ts`): depois do aquecimento, a inclinação por mínimos quadrados de cada amostra (o processo do
serviço e os processos do kernel separados) e o crescimento total (a mediana do último quinto menos a do primeiro).
Por isso os números de antes diferem um pouco dos do recibo do vazamento (+96,6, +100,9 e +14,5 MiB/h).

| Run | Cliente dos checkpoints | Máquina | Serviço (MiB/h) | Kernel (MiB/h) | Crescimento total depois do aquecimento |
| --- | --- | --- | --- | --- | --- |
| [52569313384](https://github.com/informach/sistema-zero/actions/runs/52569313384) | `S3Client` (protocolo 1) | EPYC 9V74 | +97,5 | −17,9 | +57 MB |
| [52569314381](https://github.com/informach/sistema-zero/actions/runs/52569314381) | `S3Client` | Xeon 6975P-C | +98,1 | 0,0 | +67 MB |
| [52644399692](https://github.com/informach/sistema-zero/actions/runs/52644399692) | `S3Client` (a base desta branch, `00505a2082`, rodada hoje junto) | EPYC 9V74 | **+103,2** | −2,0 | +71 MB |
| [52596312901](https://github.com/informach/sistema-zero/actions/runs/52596312901) | nenhum (checkpoints num diretório) | EPYC 7763 | +17,1 | +11,2 | +29 MB |
| [52633248710](https://github.com/informach/sistema-zero/actions/runs/52633248710) | **`fetch` com SigV4** (`c40de1a87a`) | EPYC 9V74 | **+13,3** | +4,0 | +26 MB |
| [52644399160](https://github.com/informach/sistema-zero/actions/runs/52644399160) | **`fetch` com SigV4** (`c40de1a87a`) | EPYC 7763 | **+23,2** | +10,7 | +16 MB |

- **O vazamento sumiu.** Na mesma máquina (EPYC 9V74) e no mesmo dia, o serviço foi de +103,2 MiB/h com o
  `S3Client` para +13,3 MiB/h com o `fetch`; na máquina mais lenta (EPYC 7763), +23,2 MiB/h contra +17,1 do
  diretório sem R2 nenhum. É a mesma faixa do ensaio sem R2 (o que sobra é o aquecimento das conexões, do JIT e do
  alocador numa hora só; as 8 h dizem se fica parado). O crescimento total ficou em +26 MB e +16 MB, dentro do teto do
  avaliador (o maior entre 32 MiB e 5% da base).
- **Sem custo de CPU nem de laço.** CPU do serviço 10,61 ms por tick com o `fetch` contra 10,48 com o `S3Client` na
  mesma máquina; o laço de eventos acima de 20 ms em 2,24% e 0,76% das amostras (os dois nós) contra 2,19% e 0,85%.
  Gravações no R2 por sala-hora iguais (619 contra 624), cada uma relida uma vez.
- **Os dois soaks de 1 h reprovam, como o de base: só por orçamentos da máquina, nenhum de memória.** No EPYC 9V74 o
  laço de eventos p99 dá 33 ms (teto 20) com o `fetch` e com o `S3Client` (run 52644399692, a base sem a troca); no
  EPYC 7763 reprovam também a CPU por tick 2D e 3D, como o run do diretório no mesmo processador e o segundo segmento
  do soak de 8 h do recibo do vazamento. O runner de 4 vCPU divide tudo (nós, kernel, banco, Redis e jogadores); a
  certificação de capacidade é do ambiente da abertura (MP-59/MP-62). 0 sala que caiu e 0 estado descartado.

## 4. Carga, caos, diário, rollback e deltas com o cliente novo

Run [52633249693](https://github.com/informach/sistema-zero/actions/runs/52633249693) (`c40de1a87a`, os cinco
modos, o mesmo R2 falso):

- **Caos: os 10 casos passaram**, com 0 ação confirmada perdida e 0 dono duplo, inclusive os três do armazenamento:
  R2 com 3 s por operação (só o checkpoint espera; o ACK vem do banco), R2 fora por 45 s (a sala para de avançar e
  volta quando o R2 volta) e 12 s de checkpoints cortados com `kill -9` (recusados na releitura; a sala volta em
  25,6 s).
- **Diário: passou.** O modo `r2-por-lote` (cada lote do diário vai ao R2 e é relido: 56 mil gravações por sala-hora,
  cerca de 155 por segundo nas 10 salas) passou com o laço de eventos p99 em 20 e 15 ms: o `fetch` assinado aguenta 90 vezes a
  frequência dos checkpoints sem pesar no laço.
- **Rollback N → N-1 → N: passou** (a N-1 é a origin/staging, com o cliente antigo).
- **Carga e deltas:** os mesmos resultados de máquina do recibo do vazamento (os turnos até 10 salas passam; o 3D e o
  mix reprovam na CPU por tick e no laço do runner de 4 vCPU).

## 5. Soak de 8 h

Run [52633249273](https://github.com/informach/sistema-zero/actions/runs/52633249273) (`c40de1a87a`, ref `-soak-`),
os dois segmentos de 4 h como no recibo do vazamento, 8 salas do mix, protocolo 2, o R2 falso local.

| Segmento | Máquina | Estados (retratos / deltas / descartados) | Inclinação total (MiB/h) | Serviço / kernel (MiB/h) | Memória depois do aquecimento | Teto | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| antes: 1 (run 52520044728, `S3Client`) | Xeon 6975P-C | 451.749 / 10.411.001 / 0 | +85,7 | (não separado nesse run) | +273 MB | 91 MB | reprova na memória |
| antes: 2 (run 52520044728, `S3Client`) | EPYC 7763 | 445.443 / 10.489.860 / 0 | +78,8 | (não separado nesse run) | +251 MB | 90 MB | reprova na memória e na CPU |
| **1 (`fetch`)** | Xeon Platinum 8370C | 445.926 / 10.513.989 / 0 | **+0,8** | +2,3 / −1,5 | **+6 MB** | 88 MB | **passa na memória**; reprova na CPU por tick (2D 3 ms, 3D 7,5 ms) e no laço p99 (33 ms) |
| **2 (`fetch`)** | AMD EPYC 7763 | 449.971 / 10.592.514 / 0 | **+1,45** | (o avaliador dá só o total) | **+3 MB** (3.223.552 bytes) | cerca de 88 MB | **passa na memória**; reprova na CPU por tick (2D 3 ms, 3D 7,5 ms) e no laço p99 (33 ms), como o segmento 1 |

- **A memória ficou parada em 4 h**: +6 MB no total depois do aquecimento (antes +273 MB no mesmo segmento), o
  serviço com +2,3 MiB/h de inclinação e o kernel com −1,5. O teto do avaliador (5% da base de 1.750 MB) é 88 MB.
- **O que reprovou no segmento 1 é a máquina**, não a memória: o Xeon Platinum 8370C (o mais lento dos runners de
  hoje) passa da CPU por tick e do laço de eventos, como o EPYC 7763 no recibo do vazamento e no ensaio sem R2. CPU do
  serviço 11,65 ms por tick (10,07 a 11,45 nos segmentos de antes). 0 ação confirmada perdida, 0 dono duplo, 0 slot
  duplo, 0 cota violada, 0 sala que caiu.

## 6. O R2 de verdade

**Não houve como provar aqui contra o R2 de staging.** O workflow de carga não tem modo com o R2 de verdade (ele foi
feito para nunca tocar no R2), e o GitHub não guarda credencial do R2 (os segredos do repositório e dos ambientes são
só os do Railway e das contas de teste). O teste opt-in `tests/r2/real-r2-checkpoint.test.ts` (grava, relê, a
retomada lê, lista, apaga e a credencial girada recusa) segue pronto e agora roda pelo cliente novo, mas só com
`MP_TEST_R2_*`, e a credencial não pode vir para este computador. O que prova a assinatura fora do nosso código é o
VersityGW (seção 2), que confere o SigV4 como o R2.

A prova no R2 de staging fica para o deploy: o serviço de staging grava os checkpoints de toda sala aberta no bucket
de staging. Depois do deploy, conferir no registro do serviço que não aparece `room.checkpoint_failed` (com
`name: R2RequestError`, o R2 recusou) ao abrir e jogar uma sala (o aceite `qa/aceite-staging-**` abre salas de
verdade), e acompanhar a memória das réplicas no Railway por algumas horas.

## 7. Outros serviços com o mesmo cliente

Só o Multiplayer foi consertado aqui. Os outros usos de cliente S3 em código de produção:

- **`Bun.S3Client` (o mesmo cliente nativo que vazou):** o serviço `members`, em
  `src/infrastructure/gateways/r2-activity-objective-materials.ts`, `src/infrastructure/gateways/r2-profile-merge-objects.ts`
  e `src/infrastructure/live/live-home-projects.ts` (dois clientes). Não foi medido; o vazamento é por pedido, então
  cresce com o volume desses caminhos (materiais dos objetivos, junção de perfis e projetos da casa ao vivo). Vale
  medir a memória do `members` no Railway e, se subir, trocar pelo mesmo caminho (`fetch` com SigV4).
- **`@aws-sdk/client-s3` (JavaScript, não o cliente nativo do Bun):** `admin` (`src/server/r2.ts`), `member-shell`
  (`src/server/r2.ts`), `marketing` (`src/infrastructure/gateways/r2/r2-media-store.ts`) e `live-recorder`
  (`src/server.ts`). Outro código, fora deste vazamento.

## Serviços para deploy

Nada foi publicado. O Multiplayer já roda na produção com o cliente antigo, então o vazamento está lá agora.

1. **multiplayer** (Railway, staging e depois produção): a troca do cliente. **Sem variável nova, sem migration**; as
   mesmas `MP_CHECKPOINT_R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`, o mesmo bucket e as
   mesmas chaves (os checkpoints gravados pelo cliente antigo são lidos pelo novo: o mesmo objeto, o mesmo caminho).
   Pode ir sem drenar à parte: é o rolamento de sempre (a sala é retomada por outra réplica).
Só o **multiplayer**: o perfil do studio-runtime ficou igual ao da staging depois de juntar a `0048f48263` (a
staging regravou o mesmo valor que esta branch tinha regravado no merge anterior), e nenhum app muda.

## Decisões tomadas pela recomendação

- **Assinador próprio, sem dependência nova.** O monorepo não tinha assinador SigV4 de produção (só o do ensaio, em
  `tests/e2e/s3-storage.ts`, e o `@aws-sdk/client-s3` de outros pacotes). O SDK da AWS traria três pacotes ao serviço
  para quatro operações; o `aws4fetch` seria dependência nova. A assinatura do S3 cabe em 120 linhas com
  `node:crypto`, e está presa aos exemplos oficiais da AWS e ao VersityGW.
- **O corpo vai com o SHA-256 assinado** em vez de `UNSIGNED-PAYLOAD` (o que o Bun mandava): o R2 recusa o corpo
  diferente do assinado, e o custo é 0,5 ms por MiB (o laço e a CPU por tick não mudaram no soak).
- **404 só é ausência com `NoSuchKey`.** O bucket errado deixa de parecer "sala sem checkpoint".
- **GET num pedido só** (sem o HEAD antes): metade dos pedidos de leitura e sem a corrida entre os dois.
- **A carga e o caos seguem no R2 falso local**, o mesmo alvo dos runs de antes, para comparar igual com igual; a
  assinatura é provada no VersityGW, que confere de verdade.
- **O `members` não foi mexido**: o brief manda consertar só o Multiplayer e relatar os outros (seção 7).
- **O perfil do studio-runtime foi regravado pela conta do próprio `validation-profile.ts`** (a parte do hash, que não
  precisa das dependências), conferida antes contra o perfil da origin/staging (o mesmo valor); os módulos gerados que
  o perfil cobre não mudaram no merge, e o CI completo confere tudo (`check:validation-profile` no `typecheck-0` e no
  `ci-sandbox`). Depois a MP-58 entrou na staging com o mesmo valor, e o segundo merge não teve conflito.
