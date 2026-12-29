# MP-36 (complemento): APIs oficiais do runtime Jogo 3D

**Histórico da entrega externa.** Ver a [revisão da integração](MP-36-integracao-20261202.md) para o estado da frente principal, as correções posteriores e os aceites ainda abertos.

**Branch:** `feat/multiplayer-game3d-runtime-mp36`, numa worktree própria, a partir de `ebaea61b8`.
A branch da ponte (`feat/multiplayer-game3d-mp36`) ficou como estava. Sem push, merge, deploy nem
acesso a banco.
**Data:** 02/12/2026.
**Escopo:** a tarefa `MP-36-tarefa-runtime-oficial-20261202.md`. Este complemento fecha as lacunas
do motor apontadas no [QA da ponte](MP-36.md) e faz a ponte usar só contratos oficiais do runtime.

**A MP-36 continua aberta.** Ficam com a frente principal:

- o adaptador e a base comum de reconciliação;
- o runner e o harness;
- a integração com a prévia e a publicação (MP-21/22/27/31);
- a suíte completa, os tipos globais, Firefox e WebKit;
- o aceite online.

Nada aqui libera o motor no catálogo.

## Commits, em ordem

| Commit | Conteúdo |
| --- | --- |
| `97891810f` | Causa do `check:scene3d-runtime` corrigida na fonte: o Core ganha o subcaminho `./http/await-with-signal` e o `pintaRegionalMaterial.ts` importa dele |
| `03f286720` | Saída dos geradores oficiais (`gen:scene3d-runtime` e `gen:validation-profile`), em commit separado |
| `51aa4ccf7` | APIs oficiais do motor, o contrato tipado `game-3d/runtimeContract.ts`, o fragmento `runtimePresentation.ts`, pausa e retomada no `GAME_3D_LIFECYCLE` e os testes `hostApi.test.ts` |
| `95c4f1256` | `setQuaternion` deixa exato um giro que já é unitário (o quaternion de 32 bits do kernel) |
| `2fd87ce23` | Tipo do teste do quaternion de 32 bits |
| `3e5f4be2f` | A ponte consome as APIs oficiais; os caminhos provisórios saem; fixtures e testes do Bun refeitos |
| `53561cc88` | A página e o e2e do Chromium sobre as APIs oficiais, com a pausa real |
| `c24cb5e13` | Achados da revisão no motor |
| `956657922` | Achados da revisão na ponte |
| (este) | Este relatório, as evidências, a seção nova do `MP-36.md` e a linha "Estado" da MP-36 |

A mudança do motor (`51aa4ccf7`, `95c4f1256`, `c24cb5e13`) e a adaptação da ponte (`3e5f4be2f`,
`53561cc88`, `956657922`) ficaram em commits separados.

## `check:scene3d-runtime`: causa e correção

**Reprodução.** Na base `ebaea61b8` a conferência reprova no Windows e também no Linux. Rodei o
Linux num contêiner `oven/bun:1.3.11` com uma cópia limpa do repositório, e as duas plataformas
geram o mesmo hash (`066e85…`), diferente do arquivo commitado. Então a causa não é a plataforma.

**Primeiro commit que desatualizou o arquivo.** Um `git bisect` numa worktree temporária, com
`bun install` a cada passo, achou o `d5dc31dcb` (30/11, frente principal). Esse commit acrescentou
`bounded-json-response` ao barril `@sistemazero/core/http` e não regenerou o carregador.

**Causa.** O carregador de cenários (`src/three/scene3dBootstrap.ts`) empacotava o barril inteiro só
por causa de um `awaitWithSignal` usado em `src/core/pintaRegionalMaterial.ts`. Um módulo novo no
barril, mesmo sem uso, muda os nomes do pacote minificado: o tamanho continua igual e só os
identificadores mudam. A prova foi gerar o `d5dc31dcb` sem a linha nova do barril: a conferência
passa. Commits posteriores no barril e no documento v3 repetiram o efeito.

**Correção na fonte**, com o seu aval para mudar o Core:

- o Core ganha só um caminho de exportação, `./http/await-with-signal`, para o mesmo arquivo e sem
  nenhum código novo;
- o `pintaRegionalMaterial.ts` importa desse caminho;
- os geradores oficiais regeneraram o carregador e o perfil do studio-runtime, que copia o
  carregador do Pro.

**Repetibilidade:**

- `check:scene3d-runtime` passa no Windows e passa duas vezes seguidas no Linux (contêiner
  `oven/bun:1.3.11`); `check:validation-profile` também passa no Linux;
- mexer no barril `core/http` (tirar duas linhas) já não muda o carregador: a conferência continua
  passando.

**Observações:**

- A trava de "caminho local" do gerador (`fonte.includes(raiz)`) reprova com raízes curtas, como
  `/w`, porque esse texto aparece no código minificado. O CI usa um caminho longo, então isso não
  muda nada lá. Fica registrado para quem rodar o gerador numa pasta curta.
- **A imagem do studio-runtime precisa ser reconstruída** com o perfil novo antes do próximo
  deploy dele.

## APIs oficiais do `window.SZGame3D`

O contrato tipado fica em `game-3d/runtimeContract.ts` (`Game3dHostApi`,
`GAME_3D_HOST_API_KEYS`) e é conferido contra o runtime real. A API didática não mudou:
`setRotation` em graus, `setScale` uniforme, `createBox`/`createSphere`/`createCylinder` e
`createModelFile` continuam iguais em efeito, com as mesmas chaves de cache e o mesmo teto de 300
objetos.

**Cena vigente: `currentScene()`.**

- É `null` antes da criação e depois do descarte.
- Uma cena descartada sai do registro e nunca volta.
- Na troca de cena pelo projeto, vale a última cena viva.
- Se a fábrica falha antes de criar a cena, fica `null`; se cria e depois falha, vale a cena
  nova.

**Ciclo de vida: `onLifecycle(fn)`.**

- **Avisos:**
  - `scene`: troca fora de um recomeço, juntada numa microtarefa;
  - `restart`: um só, no fim do recomeço, mesmo com a fábrica falhando;
  - `pause` e `resume`;
  - `dispose`: um só.
- **Sem reentrância:** os avisos saem de uma fila, nunca no meio de uma chamada. Quem pausa dentro
  de um aviso recebe a pausa depois.
- **Erro de quem escuta:** um ouvinte que lança erro não para os outros nem vira "erro no Ao
  iniciar".
- **Recomeço depois do descarte:** um recomeço ainda na fila das regras não roda mais.

**Pausa do anfitrião: `pause()`, `resume()` e `isPaused()`.** O `GAME_3D_LIFECYCLE` passa a
declarar `pauseMethod` e `resumeMethod`.

- É separada do fim de jogo e da tela de início da criança.
- **Solta as teclas e ignora:**
  - teclado;
  - botões do kit;
  - clique da criança;
  - arrastar da câmera enquadrada e da órbita;
  - olhar em primeira pessoa;
  - setas dos passos em grade.
- **Congela** laços, regras e animações, e o jogo continua desenhando.
- Um recomeço durante a pausa continua pausado; o descarte geral encerra a pausa.

**Giro e escala.**

| API | Comportamento |
| --- | --- |
| `setQuaternion(obj, x, y, z, w)` | Convenção do Three (mão direita, y para cima, w por último). Um giro já unitário (até 1e-6) entra exato; os outros são normalizados. Não finito ou nulo é recusado (devolve `false` e nada muda) |
| `getQuaternion(obj)` | Lê o giro atual |
| `setScaleXYZ(obj, x, y, z)` | Só positiva: escala negativa espelharia o objeto e o sentido dos giros (a "rotação espelhada") e é recusada, como não finito |

Testes: 90° em y leva a frente (+z) para +x, igual ao `setRotation(0, 90, 0)`; `-q` é o mesmo
giro; o determinante fica sempre positivo.

**Cápsula: `createCapsule(scene, { radius, height })`.**

- Altura total, em pé, com geometria compartilhada pelas mesmas medidas.
- Altura menor que o diâmetro vira esfera.
- A colisão local do objeto continua sendo a caixa dele. O collider da partida é do kernel.

**Camada de apresentação: `createPresentationLayer(scene, { budget })`.**

- **Objetos de quem hospeda o jogo**, fora do registro `_objects`, da mira e do clique do projeto
  (`_pickSet`), de `_solids`, de `_models` e dos grupos.
- **Teto próprio:** 300 por cena, somando as camadas. Os limites de recurso continuam valendo, e o
  projeto mantém as suas 300 vagas.
- **Recursos:**
  - a geometria primitiva é a mesma da cena, com contagem de usos;
  - cada objeto tem material próprio;
  - textura e GLB vêm do cache do documento;
  - remover descarta só o que era do objeto.
- **GLB tardio:** não é pendurado num objeto já removido.
- **Sem ciclo:** `add` recusa juntar um modelo dentro da própria peça.
- **Ciclo de vida:** a camada morre com a cena, e depois disso não cria nem remove mais nada.
- **Câmera:** a câmera que segue e as funções de sempre (mover, girar, pintar, esconder, textura)
  valem para os objetos da camada.

**Câmera de quem hospeda: `hostFollowCamera(scene, obj, { distance, height })` e
`releaseHostCamera(scene)`.**

- Acompanha um objeto por cima do modo de câmera do projeto, sem mudar o modo, o alvo, a distância
  nem a câmera da criança.
- Ao soltar, a pose de antes volta e o modo do projeto segue valendo.

## A ponte sobre as APIs oficiais

**O que mudou na ponte:**

- A cena é a vigente (`currentScene`).
- As réplicas ficam na camada de apresentação dela.
- O ciclo de vida chega pelo `onLifecycle`:
  - recomeço e troca de cena viram um aviso `restart`, fora das chamadas do adaptador;
  - a pausa do jogo vira `stop`;
  - o `disposeAll` descarta a ponte.
- Uma ponte criada com o jogo já pausado nasce parada.
- O giro vai por `setQuaternion` e as medidas por `setScaleXYZ`. A cápsula das regras é cápsula de
  verdade, sem esticar: a forma da peça passa a ter `size` em vez de `scale`.
- A câmera do próprio herói é a de quem hospeda. Ela é solta quando o herói deixa de ser do
  jogador, sai da cena, na troca de cena (mesmo com a cena anterior viva), na limpeza e no
  descarte.
- Entre a troca de cena e o aviso, nada vai para a cena que saiu (`STALE_HANDLE`).

**Caminhos provisórios que saíram (sem fallback):**

- a cena entregue pelo anfitrião (`world()`) e o `window.__mpScene` do projeto da fixture;
- a fábrica embrulhada (`projectFactory`) e a detecção do recomeço na chamada seguinte;
- `stop`, `resume` e `restart` da ponte;
- o limite próprio de 200 peças e o `raycast` vazio nas peças;
- a cápsula feita de cilindro;
- a troca do `import()` do GLTFLoader no texto do runtime:
  - no Bun, o atraso por janela vem de um portão no MÓDULO do leitor (`gltfGate.ts`,
    `mock.module` só do `GLTFLoader`, com o parse real);
  - no Chromium, vem da rede.

**O que continua igual:**

- A janela de teste do Bun ainda troca a linha `import * as THREE from 'three'` pelo parâmetro
  `THREE`, para usar o renderizador falso. É o mesmo procedimento dos testes do motor e não muda o
  comportamento do runtime.
- Não há segunda simulação física: o kernel decide tudo o que é compartilhado.
- O jogo individual roda igual com e sem a ponte, inclusive depois de uma partida descartada.

## Verificação local (rodada final, com as fontes congeladas)

**Testes Bun:** um arquivo por processo, em sequência, sem compilação de tipos ao mesmo tempo. Estes
testes provam cena e transformações; pixel só no navegador.

| Grupo | Resultado |
| --- | --- |
| Jogo 3D: os 39 arquivos de `game-3d/__tests__`, mais `runtimeSource`, `three3dModelsRuntime`, `threeRenderBudgetRuntime` e os testes de `src/extensions` | 47 arquivos, 1014 passaram |
| `hostApi.test.ts` (dentro do grupo acima) | 28 passaram |
| `game3dPresentation.test.ts` | 6 passaram |
| `game3dRuntimeBridge.test.ts` | 24 passaram |
| `game3dKernel.test.ts` (kernel qualificado, quatro janelas, passos explícitos, três modos) | 10 passaram |
| `game3dCycles.test.ts` (100 recomeços, 10 encerramentos) | 1 passou |
| Simulador, Jogo 2D, 2D Avançado, contrato comum e harness da MP-33 | 40 passaram |
| `scene3dPro` e `pintaRegionalMaterial` | 14 passaram |

**Ciclos no Bun:** objetos do jogo (3), geometrias (9), réplicas (14 por tela) e listeners ficam
estáveis; a memória cresceu de 9 a 23 MiB entre as rodadas, abaixo do teto de 64 MiB.

**`hostApi.test.ts` cobre:**

- cena vigente: antes da criação, recomeço, cena que não volta, troca e descarte pelo projeto,
  fábrica que falha antes e depois de criar a cena, descarte geral;
- ciclo de vida: fila sem reentrância, ouvinte com erro, cancelar a escuta;
- pausa: teclas, clique, laços e desenho, e o recomeço durante a pausa;
- quaternion e escala: exato, normalizado, recusas, eixos e espelhamento;
- cápsula;
- camada de apresentação: contagem, mira, teto por cena, recursos, GLB tardio, morte com a cena,
  câmera e ciclo;
- câmera de quem hospeda: projeto isométrico e projeto manual;
- recomeço na fila depois do descarte, pausa encerrada no descarte e passos em grade na pausa.

**Chromium (WebGL real):** `bunx playwright test --config e2e/multiplayer-adapter-game3d.config.ts`.
Os 3 testes passam, em cerca de 1,2 min.

- O runtime carrega como na prévia (um módulo com o texto composto, sem nada acrescentado), e o
  projeto da criança roda num módulo à parte.
- **Pixels:** as quatro telas desenham o próprio herói (amarelo) e os outros (azul) como cápsulas,
  e também a plataforma.
- **Teclado e câmera:** seta e espaço reais movem só o herói 1; a câmera dele acompanha, e as
  outras não se mexem.
- **Pausa do jogo pelo ciclo de vida real:** a seta segurada não anda; ao retomar, volta a andar.
- **GLB:** chega em tempos diferentes por tela, e a tela 4 fica no cubo de reserva, sem mudar o
  kernel (`misplaced 0`, `diverged 0`).
- **Axe:** sem violações sérias nos dois temas.
- **Cem ciclos:**
  - réplicas (14) e listeners (4) estáveis;
  - geometrias (8 a 9) e texturas (3) da GPU sem crescimento;
  - heap de 6,4 MB para 8,0 MB.
- **Toque:** não se aplica a este projeto. Os botões de toque do motor só existem nos kits, que a
  fixture não usa; o clique e o teclado da criança param na pausa, e isso está testado no Bun.

**Evidências:**

- `MP-36-runtime-painel-escuro.png` e `MP-36-runtime-painel-claro.png`: as quatro telas, com o
  visual Kids;
- `MP-36-runtime-navegador-pixels.json`;
- `MP-36-runtime-navegador-ciclos.json`.

**Tipos e conferências:**

- Tipos só do escopo (`tsc` com um `tsconfig` temporário cobrindo o motor, a ponte, as fixtures e
  o e2e): sem erros.
- Biome nos arquivos tocados e `git diff --check`: limpos.
- Conferências geradas, todas passando:
  - `check:scene3d-runtime`;
  - `check:game-3d-examples`;
  - `check:game-3d-scene-example`;
  - `check:pro-engine-copies`;
  - `check:pro-runtime-declarations`;
  - `check:validation-profile`.
- As cópias e declarações do Pro não cobrem o Jogo 3D; as conferências delas continuam iguais.

## Revisão independente

**Como foi feita.** Um revisor sem o meu raciocínio leu o diff e o runtime e rodou sondas próprias.
Os sete achados foram corrigidos (`c24cb5e13` e `956657922`), e cada teste novo reprova no código
anterior: 6 no motor e 2 na ponte.

**Os achados:**

1. **Alto: câmera presa.** A câmera que segue, emprestada do projeto, deixava um projeto
   isométrico, em terceira ou em primeira pessoa preso no modo manual. Também herdava a distância
   da ponte. Agora é a câmera de quem hospeda, por cima do modo do projeto.
2. **Médio: recomeço depois do descarte.** Um recomeço na fila ressuscitava a cena depois do
   `disposeAll` e avisava `restart` depois de `dispose`.
3. **Médio: controles que vazavam da pausa.** As setas dos passos em grade enfileiravam na pausa e
   andavam depois. O arrastar da órbita e o olhar em primeira pessoa também seguiam ativos.
4. **Médio: câmera na troca de cena.** Na troca para uma segunda cena com a primeira viva, a câmera
   da primeira ficava seguindo uma réplica removida.
5. **Baixo/médio: ciclo na camada.** `layer.add` aceitava um ciclo, e a remoção estourava a pilha.
6. **Baixo: descarte sem `try/finally`.** Um erro no meio do descarte geral prendia os avisos.
7. **Baixo: pausa e comentário.** A pausa sobrevivia ao descarte geral, e um comentário apontava um
   teste que não existe.

## Necessidades que continuam com a frente principal

**Adaptador:** `createGame3dAdapter` sobre a base comum. O contrato que ele usa é o
`Game3dRuntimeHost`: os avisos `restart`, `stop` e `dispose` vêm da ponte, e `clear` e `dispose`
são do anfitrião da sala.

**Prévia (MP-21/22):**

- chamar `pauseMethod`, `resumeMethod`, `restartMethod` e `disposeMethod` do
  `GAME_3D_LIFECYCLE`; hoje nenhum anfitrião chama `pauseMethod`;
- fornecer a camada de texto do Multiplayer (`hud`), o `reportError` e o `assetResolver`
  aprovado, no lugar de `approvedAsset` e do mapa `__SZGAME_ASSETS_3D`.

**Studio-runtime:** reconstruir a imagem com o perfil de validação novo.

**Ainda abertos:**

- suíte completa, tipos globais, Firefox e WebKit;
- reconexão com entidade removida e fim do direito;
- servidor, SDK, Pro/export, catálogo e aceite online.
