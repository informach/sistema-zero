# Borda: corpo do pedido e conexão reaproveitada (23/12/2026)

Achado no ensaio do Multiplayer (o ensaio foi contornado em `e7e7d1893f`, no Members falso). Este
recibo trata a causa na borda real (`packages/api-gateway`).

## Causa

É o cliente `fetch` do Bun 1.3.11, não o servidor. Com corpo em stream (`duplex: 'half'`, que a borda
usava para repassar `request.body`), quando o upstream responde antes de ler o corpo (token interno
errado, 401/403, rota que não existe, validação que recusa cedo), o `fetch`:

1. para de mandar o corpo (o resto dos pedaços e o terminador `0\r\n\r\n` do chunked nunca saem);
2. devolve a conexão ao pool keep-alive;
3. manda o pedido SEGUINTE, de qualquer pessoa, nessa mesma conexão.

O upstream ainda está dentro do corpo do pedido anterior e lê o cabeçalho do seguinte como tamanho de
pedaço: 400 (ou, com `Content-Length`, espera o resto para sempre). O servidor do Bun está certo: se o
cliente termina o corpo, ele descarta o que não leu e o pedido seguinte passa.

Prova (`bun scripts/qa/borda-corpo-conexao.mjs lado`): um servidor TCP cru responde 403 logo depois
dos cabeçalhos e registra o que chega na conexão:

```
"POST /recusa HTTP/1.1\r\n…Transfer-Encoding: chunked\r\n\r\n",
"5\r\nhello\r\n",
"GET /seguinte HTTP/1.1\r\n…"        ← o "world" e o "0\r\n\r\n" nunca chegaram
```

Issues do Bun: não há uma aberta para o lado do cliente (buscas no oven-sh/bun por fetch + keep-alive
+ corpo em stream/early response). As próximas são do lado do servidor:
[#35283](https://github.com/oven-sh/bun/issues/35283) (Bun.serve não drena nem fecha depois da
resposta adiantada; fechada como *not planned*) e
[#46242](https://github.com/oven-sh/bun/issues/46242) (drenagem sem teto e `Connection: close`;
aberta). No 1.3.11 também conferimos: o `fetch` ignora `Connection: close` na resposta e reaproveita a
conexão do mesmo jeito.

Achado junto, na mesma leitura do corpo: depois que alguém tocou em `request.body` (o `onParse` do
Elysia toca), `request.text()`/`request.arrayBuffer()` nunca terminam se o cliente cai no meio do
corpo, e o pedido fica pendente para sempre. Lido pelo `Response` (`new Response(body).text()`), a
leitura rejeita com `AbortError`. O `ensureRawBody` (HMAC, re-assinatura, webhook, auditoria com alvo
no corpo) lia pelo `Request`.

## Reprodução

`bun scripts/qa/borda-corpo-conexao.mjs reproduzir` (só o Bun, upstream `Bun.serve` que responde 403
sem ler):

| Corpo do 1º pedido | 64 B | 3 MiB |
| --- | --- | --- |
| stream (`duplex: 'half'`, o que a borda fazia) | 15/15 seguintes com 400 | 15/15 |
| stream + `keepalive: false` | 0/15 | 0/15 |
| bytes (`Content-Length`) | 0/15 | 0/15 |

Pela borda de verdade, `tests/integration/proxy-body-connection.test.ts` falhava antes da correção:
o pedido seguinte voltava 400 e o upload de 5 MB depois dele também.

## Correção

A stage de proxy lê o corpo de entrada inteiro (`bufferRequestBody`, em
`src/infrastructure/proxy/request-body.ts`, pelo `Response`) e repassa bytes (`ArrayBuffer`). Com bytes, o `fetch`
manda `Content-Length` e escreve o corpo todo mesmo quando a resposta chega antes (conferido com o
servidor TCP cru: os 9.437.184 bytes chegam antes do pedido seguinte). Não depende de nenhum serviço
lembrar de ler o corpo.

- Memória: limitada pelo `MAX_REQUEST_BODY_BYTES` (9 MiB), que o `maxRequestBodySize` do Bun.serve já
  recusava antes de qualquer leitura (é o mesmo teto que o `ensureRawBody` já lia inteiro nas rotas HMAC).
- O teto da rota (`maxBodyBytes`) passa a valer também para o corpo chunked: 413 depois da leitura.
  Antes só valia para o `Content-Length` declarado.
- Cliente que cai no meio do corpo: 499 e nada vai ao upstream. Antes, um corpo pela metade chegava ao
  serviço e era abortado lá.
- Retry: igual. Corpo em bytes não tem retry, como o stream não tinha; só string ou corpo vazio.
- A resposta continua em stream (`idleTimeoutStream`), e o WSS do Multiplayer não passa por aqui.
- `ensureRawBody` lê pelo `Response`, e o pedido não fica mais pendente quando o cliente cai.
- `marketing`: o PUT do upload ao Drive (stream de até 2 GB para o Google) tinha o mesmo defeito. Vai
  com `keepalive: false`, porque um handshake a mais num upload desse tamanho não pesa.

Alternativas descartadas:

- `keepalive: false` em todo pedido com corpo: resolve, mas dobra a latência dos pedidos pequenos (abaixo).
- Abortar ou descartar o stream quando a resposta chega antes: o `fetch` já devolveu a conexão ao pool.
  A borda não controla isso.
- `Connection: close` na recusa: o `fetch` do Bun ignora.

Medida (`bun scripts/qa/borda-corpo-conexao.mjs medir`): cliente → proxy `Bun.serve` → upstream que
lê tudo, local, p50 em ms. A máquina era compartilhada e os números oscilam entre execuções, mas a
ordem se repete:

| Corpo | stream (antes) | corpo lido (agora) | `keepalive: false` |
| --- | --- | --- | --- |
| 1 KiB | 0,32–0,35 | 0,28–0,30 | 0,62–0,66 |
| 64 KiB | 0,51–0,62 | 0,36–0,62 | 0,65–0,72 |
| 5 MiB | 35–38 | 21–28 | 15–17 |

Numa execução com a máquina livre, o corpo lido deu 0,15 ms (1 KiB) e 7,6 ms (5 MiB), contra 0,18 e
14–16 ms do stream. Ler o corpo antes não custa latência.

## Testes

- `packages/api-gateway/tests/integration/proxy-body-connection.test.ts`: borda escutando numa porta,
  upstream `Bun.serve` real e a mesma conexão keep-alive.
  - 403 e 404 sem ler o corpo, seguidos de outro pedido: nenhum 400 e nada misturado (6 rodadas).
  - Corpo de 3 MiB recusado cedo, seguido de outro pedido.
  - Upload de 5 MiB em stream chega inteiro (sha256), com `Content-Length` e sem chunked no upstream.
  - O teto da rota vale para o corpo em bytes e para o texto UTF-8 já lido pela auditoria.
    Com ou sem Content-Length, o limite exato passa e um byte a mais devolve 413.
  - Cliente que cai no meio do corpo, numa rota comum e numa auditada: nada chega ao upstream.
  - A resposta do upstream continua em stream, e o POST sem corpo passa.
  - Ao parar a borda, nenhum pedido fica pendente.
- `packages/marketing/tests/unit/google-drive-upload-connection.test.ts`: o Drive recusa o PUT no meio
  do vídeo e o pedido seguinte na mesma origem passa. Sem a correção, ficava pendurado.
- Locais (Bun 1.3.11, um arquivo por processo): os dois arquivos novos e os vizinhos do gateway
  (`integration/*`, `multiplayer-wss`, `audit-stage`, `auth-*`, `hmac-consumer-routes`, `pipeline`,
  `transforms`, `proxy-cancellation`, `protected-route-telemetry`) passaram. O typecheck do
  api-gateway e o do marketing passaram, e o Biome também.

## Decisões tomadas pela recomendação

Nada aqui precisou do `packages/core`. Para conferir:

1. Ler o corpo na borda antes de repassar, em vez de `keepalive: false` em todo pedido com corpo. As
   duas corrigem, mas o `keepalive: false` dobra a latência dos pedidos pequenos (medida acima).
2. O `maxBodyBytes` da rota passa a valer também para o corpo chunked (413). Antes ele só valia
   para o `Content-Length` declarado, e o corpo chunked maior que o teto da rota chegava ao serviço.
3. O `ensureRawBody` passou a ler pelo `Response`, porque o pedido do cliente que cai no meio do
   corpo ficava pendente para sempre. É um defeito do mesmo lugar, achado no teste.
4. O PUT do upload ao Drive (`marketing`) vai com `keepalive: false`, e não com o corpo lido: o
   vídeo chega a 2 GB.
5. Corpo em bytes continua sem retry, como era em stream. Não ampliei o retry dos PUT/DELETE.
6. Os dois JSON de aula sem formatação que reprovam o `ci-demais` (Biome) são da outra frente e
   também reprovam na origin/staging. Não mexi neles.
