# Mundo 3D na sala online: o mapa montado no studio-runtime (desenho, 23/12/2026)

## A decisão

Para publicar as regras do Mundo 3D, o compilador precisa do mapa de colisões do mundo
(`captureWorld3dCollisionMap`), e montar esse mapa exige rodar o código da criança. O plano proíbe
isso no servidor das partidas. Em 23/12/2026, a dona do produto escolheu montar o mapa no
**studio-runtime**, no mesmo Chromium isolado e sem internet do `/v1/check`. O runtime devolve o
mapa **assinado**. O serviço de salas (`packages/multiplayer`) busca o mapa, confere a assinatura e
só então publica as regras. O serviço de salas continua sem rodar código da criança: ele só monta
o documento (texto) e confere a resposta.

## Quem faz o quê

1. **Serviço de salas** (ao abrir a sala do projeto salvo): confere a cópia selada como hoje e
   chama `compileSavedMultiplayerProject` com a porta `captureWorld3dCollisionMap`. No Mundo 3D, a
   porta monta o **documento da foto**, o MESMO do laboratório (`world3dCapture.ts`: o documento da
   prévia individual com o script confiável `worldCaptureScript(nonce)` depois do motor e o `mp`
   local sombreado por `worldCaptureTransform`), com o `nonce` sorteado na hora. Manda ao runtime
   e confere a resposta.
2. **studio-runtime** (`POST /v1/multiplayer/world-3d-map`): grava o documento no contêiner 3D
   (`ThreeDCheckSandbox`, o do `/v1/check` 3D) e roda `world3d-map.mjs`. O driver abre uma página
   própria do runtime que põe o documento num quadro com `sandbox="allow-scripts"` (origem opaca),
   como o quadro escondido do laboratório. A primeira mensagem do quadro com o `nonce` entrega a
   porta, e só ela vale: o código da criança roda depois e não alcança nem a porta nem a página de
   cima. Toda rede fica bloqueada; só os módulos oficiais do `three` saem da imagem, como no
   `/v1/check`. O Worker assina e responde.
   - O Chromium sobe com `--disable-features=IsolateSandboxedIframes`. Com o quadro `sandbox` num
     processo próprio (o padrão), os pedidos dele NÃO passam pelo `context.route` do Playwright:
     sairiam para a rede e o `three` oficial não chegaria (medido: o `fetch` do quadro levou 9 s até
     falhar na rede, sem passar pela rota). Sem essa separação, o quadro continua com origem
     opaca e todo pedido dele passa pela rota (o `fetch` bloqueado falha em 38 ms).
3. **Serviço de salas** confere a assinatura e o envelope, junta o mapa às regras
   (`withWorld3dMap`) e guarda o mapa publicado com as regras da sala. As telas recebem o mapa no
   jogo da sala (`engineData` do `GET /v1/rooms/:id/artifact`) e cada uma confere o próprio mundo
   contra ele (`world3dRuntimeBridge.ts`), como no laboratório.

## A rota nova do studio-runtime

`POST /v1/multiplayer/world-3d-map`

- **Autenticação:** `Authorization: Bearer <token do pedido>`, conferido ANTES de ler o corpo. O
  token do pedido é derivado do segredo próprio (abaixo). O `INTERNAL_TOKEN` (o do Members) não
  abre esta rota. Sem o segredo configurado, a rota responde 503 e nada roda.
- **Entrada (JSON, até 12 MB):**
  `{ requestId, projectHash, nonce, document }`. `requestId` na régua do `executionId` do
  `/v1/check`; `projectHash` é o hash do compilador (`compilerProjectHash`, 64 hex) do projeto
  conferido; `nonce` tem 32 hex minúsculos e é o mesmo que está no script confiável do documento;
  `document` tem até 11 milhões de caracteres (o teto do documento clássico do `/v1/check`).
- **Prazo:** 90 s para o pedido inteiro, contado do começo; o driver tem até 75 s, e o mundo tem
  até 60 s para ficar pronto (o mesmo prazo da foto do laboratório). Menos de 20 s sobrando para o
  driver é falha do executor.
- **Limites:** limite de taxa por projeto (`BUILD_RATE_LIMITER`, chave `mundo3d-<projectHash>`);
  o mapa que o driver devolve tem no máximo 4 MiB de JSON (o maior mapa válido tem 50 mil
  colisores e 65 x 65 alturas); fora disso, falha do executor.
- **Saída 200:**
  `{ ok: true, envelope, map, signature }`, em que `map` é o JSON do mapa como TEXTO (os bytes
  assinados) e `envelope` é
  `{ version: 1, projectHash, documentSha256, nonce, issuedAt, expiresAt, mapSha256 }`.
  O mapa vale por 10 minutos (`expiresAt`).
- **Recusas do mundo (422, sem assinatura):** `WORLD_WEBGL` (o Chromium não criou a cena),
  `WORLD_ENGINE` (o motor não entregou a foto), `WORLD_PENDING` (o mundo não ficou pronto no
  prazo: depende de valores da partida ou chama `mp` de um arquivo JS extra). Falha do executor:
  500 `WORLD_MAP_FAILED`. Pedido fora da régua: 400.

## A assinatura e a conferência

- **Segredo próprio, um só:** `MULTIPLAYER_WORLD_MAP_SECRET` no Worker (segredo do Cloudflare, em
  staging e produção) e `MP_WORLD_MAP_SECRET` no serviço de salas (o mesmo valor). Nunca o
  `INTERNAL_TOKEN`/`STUDIO_PRO_RUNTIME_TOKEN` do Members. Do segredo saem duas chaves por HMAC-SHA256
  com rótulos diferentes: o **token do pedido** (`sz-mp-world3d-map/request/v1`) e a **chave da
  assinatura** (`sz-mp-world3d-map/signature/v1`). O token viaja no pedido; a chave da assinatura
  nunca viaja, então quem só intercepta o pedido não consegue assinar um mapa.
- **O que é assinado:** HMAC-SHA256 com a chave da assinatura sobre as linhas
  `sz-mp-world3d-map/v1`, `projectHash`, `documentSha256`, `nonce`, `issuedAt`, `expiresAt` e
  `mapSha256` (o SHA-256 dos bytes do texto `map`).
- **O serviço de salas recusa** (comparação em tempo constante): assinatura errada; mapa
  adulterado (o `mapSha256` não bate com o texto recebido); projeto diferente (`projectHash` não é
  o do projeto que ele está compilando, ou `documentSha256` não é o do documento que ele mandou);
  resposta de outro pedido (`nonce` diferente); mapa velho (`expiresAt` vencido, `issuedAt` no
  futuro além de 30 s de folga, ou validade maior que 15 min). Depois da assinatura, o mapa ainda
  passa pela conferência de forma e de orçamento de sempre (`withWorld3dMap`).

## O prazo da criação da sala

A criação da sala tem 7 s de servidor (`SAVED_PROJECT_RESOLVE_TIMEOUT_MS`) dentro dos 10 s da
borda, e esses prazos NÃO mudam. Um contêiner com Chromium e o mundo montando não cabem nisso.
Por isso a foto é **preparada à parte**:

- o serviço guarda o mapa conferido por `projectHash` na memória do processo (até 32 projetos),
  e o mapa vale até o `expiresAt`;
- sem mapa pronto, o primeiro pedido de criação começa a preparação em segundo plano (prazo de
  120 s, no máximo 4 ao mesmo tempo; o mesmo projeto não começa duas) e espera até 3 s por ela;
  ainda sem mapa, a criação responde **202** `{ preparing: { retryAfterMs } }` e nada é criado.
  Não é uma recusa: um 503 (`OWNERSHIP_UNRESOLVED`) a cada repetição contaria como falha do serviço
  no disjuntor e na saúde da borda (`proxy-engine.ts`) e poderia derrubar as outras salas;
- o editor, ao ver o 202, continua em "Abrindo a sala online…", mostra "Preparando o mundo da
  partida… Isso pode levar até um minuto." e repete a MESMA criação (mesma chave de
  idempotência) no intervalo pedido, por até 3 minutos somados; passado isso, para com a frase
  `online.problem.preparing`;
- com várias réplicas, cada uma prepara o próprio mapa; a repetição pode cair noutra réplica e
  esperar mais uma preparação (custo aceito nesta etapa).

## Variáveis novas

- **Serviço de salas** (`.railway/variables.ts`, lista `multiplayer`):
  `MP_WORLD_MAP_RUNTIME_URL` (a base do studio-runtime do ambiente) e `MP_WORLD_MAP_SECRET`.
  Sem as duas, o Mundo 3D continua recusado como hoje (`RULES_INVALID`: o servidor não tem o
  ambiente aprovado da foto).
- **studio-runtime:** segredo `MULTIPLAYER_WORLD_MAP_SECRET` (`wrangler secret put`, staging e
  produção). Sem ele, a rota responde 503.

## Runtime fora do ar: falha fechada

Runtime fora do ar, prazo vencido, resposta fora da régua, assinatura ou envelope recusados: a
preparação falha e a sala NÃO abre. O serviço guarda a falha por 30 s (para não martelar o
runtime) e recusa com `OWNERSHIP_UNRESOLVED` (503, sem 202): a criança vê "Não conseguimos
preparar este jogo agora. Tente novamente daqui a pouco." e nada é publicado. As recusas do mundo
(`WORLD_PENDING`, `WORLD_WEBGL`, `WORLD_ENGINE`) e o código na página também não abrem sala:
`RULES_INVALID` com a dica `world-pending` (o editor mostra a frase do laboratório,
`online.problem.world-pending`), `world` (o executor não montou a cena) ou `page`, e nunca viram
mapa.

## Página gerada pelo Estúdio

O projeto em branco e o gerador de blocos colocam `<script src="script.js"></script>` no fim
do corpo de `index.html`. A prévia remove essa referência e insere o programa uma única vez,
depois do motor. O laboratório, a montagem da partida e a captura do servidor usam a mesma
verificação. A referência padrão nessa posição é permitida. Scripts adicionais, atributos
de evento, scripts no cabeçalho ou em páginas extras continuam impedindo a partida.

Para testar a foto, use o projeto completo de
`packages/studio/e2e/fixtures/multiplayer-editor-lab-world-3d/project.ts`. O terreno isolado
de `familyProject` não inicia o motor e resulta em `WORLD_PENDING`. Confirme a abertura das
quatro telas do laboratório e a partida entre dois navegadores com o mesmo projeto.

## Provas

- studio-runtime: `tests/world3d-map.test.ts` (rota: sem token, com o token do Members, sem
  segredo, corpo fora da régua, mapa assinado que confere, recusas do mundo, mapa grande demais) e
  `tests/world3d-map-driver.test.ts` (o driver num Chromium de verdade com documentos sintéticos:
  a porta, outro `nonce`, a criança escrevendo na página de cima, rede bloqueada, recusas; roda com
  `SZ_CHECK_CHROMIUM`, como as outras provas de navegador do executor).
- serviço de salas: `tests/unit/world3d-map.test.ts` (assinatura, adulterado, projeto diferente,
  documento diferente, outro `nonce`, mapa velho, runtime fora do ar, recusas do mundo, código na
  página, preparação, espera e teto de preparações), assinando com o código REAL do runtime (o
  contrato entre os dois pacotes); `saved-project-origin.test.ts` (as recusas e o `engineData`) e
  `http-api.test.ts` (o 202 da preparação e a recusa com `hint`).
- Estúdio: `compiler/world3d.test.ts` (a falha da porta sobe tipada, nunca vira diagnóstico),
  `savedProjectRules.test.ts` (o Mundo 3D abre com o mapa conferido, com o mesmo resultado do
  laboratório; falha fechada sem ele; o documento da foto do servidor) e `labOnline.test.ts`
  (repete a mesma criação enquanto o mapa é preparado, com teto; o mundo recusado diz o motivo).
- Navegador: `multiplayer-editor-online.spec.ts` ganha o Mundo 3D (Chromium; Firefox pulado pelo
  WebGL, como o 3D). No ensaio, só o que é da Cloudflare fica de mentira: o studio-runtime do
  `online-stack.ts` roda o driver REAL da foto (`world3d-map.mjs`, com o `npm ci` do executor) e
  assina com o assinador REAL do runtime e uma chave de teste sorteada. Medido aqui com o documento
  real do projeto do ensaio: o driver devolve o mapa do mundo (65 x 65 alturas, limites de
  -58,5 a 58,5).
