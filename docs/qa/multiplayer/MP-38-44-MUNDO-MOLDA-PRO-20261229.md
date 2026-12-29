# MP-38 e MP-44: o cenário do Molda no Mundo 3D e o Mundo 3D do Pro (29/12/2026)

Fecha os dois pontos que a matriz ainda deixava abertos no Mundo 3D:

- MP-38: "falta o Molda (a foto do mundo ainda não leva os arquivos do cenário)";
- MP-44: "Falta o Pro do Mundo 3D (recusado com `pro-world`: a foto do mundo da partida ainda é do
  Clássico)".

Worktree `D:/sz-mp38-44-20261229`, branch `feat/multiplayer-mp38-44-20261229`, base origin/staging
`1f8724cbf5`. Nada foi implantado, nenhuma PR foi aberta e a staging não recebeu push. SHA final,
refs e runs do CI: no fim deste recibo.

**O kernel não mudou** (`packages/multiplayer-sim` intocado; o kernel qualificado continua o
`01e42e16…`). **O jogo individual não mudou nem um byte**: nenhum arquivo do runtime individual do
Mundo 3D foi mexido; a variante Multiplayer continua sendo o individual mais os nove ganchos (agora
nas duas variantes, `multiplayerHost.test.ts`).

## 1. O cenário do Molda no Mundo 3D (MP-38)

| Antes | Agora |
| --- | --- |
| compilação com `loadScene` recusada no caminho `$.scene` ("por enquanto, só no Jogo 3D e no Jogo 3D Avançado") | o cenário é lido pelo mesmo leitor do Jogo 3D e vira o chão do mapa publicado |
| a foto com `scene: 'molda'` recusada (`MAP_SCENE_UNSUPPORTED`) | a foto confere que o mundo abriu o MESMO cenário e mede o chão do motor nos pontos que o mapa usa |
| a prévia Multiplayer só aceitava o runtime sem o cenário | as variantes aceitas são a sem o cenário (a de antes) e a completa |
| sem água nem queda do cenário no kernel | a regra do `importedSafety` do motor: afundar 1,2 m ou cair 100 m abaixo do chão mais baixo leva à fogueira tocada ou ao último lugar seco e apoiado |

- **A foto leva o cenário.** O documento da foto é a prévia individual do projeto gravado, que já
  leva o transporte das cenas (`criarTransporteDeCenas3D`: os arquivos do cenário do projeto, com as
  referências conferidas por `assertScene3DReferences`, e o pacote conferido pelo hash de cada
  arquivo no `conferirConteudoCompilado` do motor dos cenários, o mesmo do jogo individual). O
  script da foto (`world-3d/multiplayerField.ts`) passou a anotar o nome de cada `loadScene` pedido
  e, com o cenário aberto, o chão do motor (`groundHeight`) no centro do mundo e em cada fogueira;
  em toda ponte, o chão das duas pontas no instante da chamada (o `heightAt` do `buildBridge`: a
  ponte pode ser montada antes de o cenário chegar). Com o cenário não há grade: o chão é o do
  cenário.
- **O mapa com o cenário** (`compileSceneMap`, `world-3d/multiplayerSceneMap.ts`, carregado sob
  demanda pelo `multiplayerMap.ts`): o `terreno-<hash>` e
  os `map-chao-…` levam as malhas e as placas do leitor (`moldaScenePieces`, as MESMAS peças do Jogo
  3D: `compiler/moldaScene.test.ts` confere byte a byte), sem as quatro paredes dos limites (com o
  cenário o motor não prende a pessoa neles). O mapa só sai se a foto abriu o cenário que o código
  pede (`MAP_SCENE_MISMATCH` com a frase própria, senão). O `terrainCheck` são as 65 × 65 amostras
  da foto: a tela confere o mundo por elas, como no chão em placas. O mapa guarda `scene: { id,
  hash }`. O tamanho do mundo com o cenário vai até 16 km (o cenário do Molda tem até 8 km de base);
  o que não cabe na partida é recusado com a frase do cenário grande demais e o quadro mais
  carregado.
- **A ordem no compilador:** o cenário é lido ANTES da foto do mundo. Um cenário ausente, grande
  demais ou que o leitor não lê é recusado no caminho `$.scene`, sem chamar o ambiente aprovado.
- **A água e a queda** (`world-3d/multiplayerSceneWater.ts`), a regra de tick `agua-resgate` sobre
  cada corpo dos jogadores, com campos públicos (o resgate é um `transform`, que todos veem):
  - a água é a da consulta do motor dos cenários (`AguasDoTeste`): o mar em todo lugar; o lago e a
    represa pela MESMA regra do `pontoNoPoligono` (a paridade das bordas cruzadas por um raio em
    +x, em pedaços de até oito bordas por expressão, o teto de profundidade 16 do contrato) e fora
    das ilhas; o rio pelos triângulos da lâmina (`prepararConsultaDaAgua(...).superficie`) com o
    plano dos três níveis; escondidas, sem nado e cachoeiras ficam fora;
  - molhado (pés abaixo do nível) e afunda (pés mais de 1,2 m abaixo) são refeitos a cada tick; cada
    água só é conferida por quem está abaixo do nível mais alto dela (barato para quem está no
    seco);
  - a queda é 100 m abaixo do `limiteInferior` da colisão (a mesma conta do `MundoDoTeste` do jogo,
    com o campo: `lerColisaoDaCena` passou a devolver o limite, as águas e as lâminas dos rios, os
    triângulos da `prepararConsultaDaAgua` calculados no leitor);
  - o resgate vai à última fogueira tocada (5 m), com os pés no chão do motor ali, ou ao último
    lugar seco e apoiado (`agua-seguro-x/y/z`), que começa no centro do mundo.
- **Runtime da partida** (`world-3d/multiplayerRuntime.ts`): `WORLD_3D_MULTIPLAYER_VARIANTS` ganhou
  a variante completa (`''`); a aba Investigar continua fora. O documento da partida já levava o
  transporte das cenas (MP-36); o do Mundo 3D com o cenário leva o módulo das cenas antes do motor
  completo com a porta nativa (`multiplayerDocument.test.ts`).
- **O leitor no editor:** o Worker (`editorHost/moldaScene.worker.ts`) repassa as águas e o limite.
  Sem isso, o hash da sala e o do laboratório divergiam: o teste da sala achou (abaixo).

### Paridade com o Mundo 3D individual

`multiplayer/adapters/world3dMoldaSceneParity.test.ts`, kernel qualificado `01e42e16…`.
**Tolerância decidida ANTES de medir: 1 cm**, a do Jogo 3D (MP-36), do Jogo 3D Avançado (MP-37) e do
chão do Mundo 3D (lote D). O lado individual é o **runtime REAL do Mundo 3D** (o completo, o da
criança que usa `loadScene`, numa janela com o renderizador falso), com o módulo das cenas na
janela: o código da criança pede o cenário, o motor o abre (`importedScene`) e a medida usa a
colisão desse cenário aberto (`colisoes`, o mesmo `MundoDoTeste` do `importedGround` e do
`resolveImportedMove` com que o Mundo 3D anda sobre o cenário). A foto sai da mesma janela com a
medida do script da foto. O lado do kernel são as regras com o MAPA PUBLICADO (`withWorld3dMap` com
o cenário lido pelo leitor da partida). Sondas: as da MP-36 (esfera de 3 cm solta 1 cm acima do
chão; do tick 4 ao 8, o centro comparado com a altura em que a mesma esfera encosta nos triângulos
do cenário aberto).

| Cena (fixture real do Molda) | Malhas | Placas | Triângulos no kernel | Sondas | Máx. diferença |
| --- | --- | --- | --- | --- | --- |
| Colinas no terreno de sempre (malha) e uma rampa | 2 | 0 | 8.200 | 49 | 0,42 mm |
| Relevo em campo | 1 | 1 | 4 | 49 | 0,42 mm |
| Relevo em campo com buraco (placa do buraco como malha) | 1 | 0 | 8.116 | 48 | 0,42 mm |

Os 0,42 mm são a folga de contato do Rapier e o arredondamento ao milímetro, os mesmos do Jogo 3D e
do Avançado: o Mundo 3D abre o mesmo cenário pelo mesmo módulo.

### A água e a queda no kernel

`multiplayer/adapters/world3dSceneWaterKernel.test.ts`, kernel qualificado, o mapa com o cenário
(uma laje plana em y = 0) e as águas como o Molda grava:

| Caso | Resultado no kernel |
| --- | --- |
| Corpo nasce no lago fundo (nível 2 m, pés 2 m abaixo), sem nunca ter estado no seco | volta ao centro (0; 0,9; 0), em pé |
| Corpo na ilha do lago | seco (`agua-molhada` 0), não se mexe |
| Corpo no lago raso (nível 1 m) | molhado, sem resgate; o lugar seguro não muda |
| Corpo no seco | não se mexe e guarda o próprio lugar como seguro |
| Mergulho no lago fundo depois de andar no seco | volta ao último lugar seco e apoiado (-30; 0,9; -30) |
| Mergulho com a fogueira tocada | volta à fogueira (-28; 0,9; -30), com os pés no chão do motor ali |
| Queda a y = -101 (chão mais baixo em 0) | volta ao lugar seguro |
| Rio de 3 m a 1 m: no alto (nível ~2,6 m) e perto do fim (nível ~1,1 m) | no alto volta ao centro; perto do fim, molhado sem resgate |

**Diferenças declaradas:** o "apoiado" do kernel é o corpo encostado no chão do mapa (o cenário e as
pontes); uma parede do cenário também conta, e o motor usa o `airborne` dele. A água do motor só
existe onde o terreno fica abaixo do nível (o `volume` da consulta); aqui a coluna vale em todo o
contorno, o que só difere para quem está debaixo do terreno, num túnel sob a água. O ponto da
fogueira volta com os pés no chão do motor no centro (`groundHeight`), sem a pegada de nove raios
do `importedGround` (no declive, a pessoa nasce até alguns centímetros mais baixa e a física a
apoia).

## 2. O Mundo 3D do Pro (MP-44)

| Antes | Agora |
| --- | --- |
| `labSupport` recusava o Mundo 3D do Pro (`pro-world`): a foto do mundo da partida só saía do documento do Clássico | a foto sai da ÁRVORE do Pro; o laboratório, a sala e o Zappy tratam o Mundo 3D do Pro como os outros motores JavaScript |
| todo 3D do Pro precisava do compilador do servidor (`pro-host` sem ele) | o Mundo 3D do Pro monta pela execução leve com o `three` oficial; os outros 3D do Pro seguem no compilador, como antes |

- **A árvore da foto** (`projectProWorldCaptureTree`/`buildProWorldCapture`,
  `modes/pro/multiplayerBuild.ts`), nunca gravada: a cópia do Multiplayer vira o `mp` local sem
  partida (`PRO_WORLD_CAPTURE_SDK`: toda chamada é aceita e não faz nada, o jogador da foto é o 1, a
  declaração do gerador `SZMultiplayer.attachRun` devolve o contexto; o mesmo `mp` da foto do
  Clássico) e os scripts confiáveis da foto rodam logo depois do módulo do motor conferido, antes do
  código da criança (o `script.js` da conversão é adiado depois dos módulos). A mesma regra da
  página da partida (`proMultiplayerPageProblem`) vale para a foto.
- **Onde a foto monta:** pela execução leve (`planLightProBuild`) com os scripts da foto em TEXTO no
  documento, como módulos em linha logo depois do módulo do motor (`afterEngine`): o studio-runtime
  confere o `nonce` no texto do documento (`parseWorld3dMapRequest`). Quando a execução leve não
  dá e o editor tem o compilador, o artefato do compilador com os scripts no fim da cópia do motor;
  o quadro escondido abre `srcdoc` ou `src` (`createHiddenWorldFrame`, `captureWorldPhoto`).
- **A execução leve do Mundo 3D do Pro** (só ele):
  - o `three` e `three/addons/` OFICIAIS da mesma versão do `package.json` da conversão
    (`PRO_WORLD_OFFICIAL_MODULES`, `0.184.0`): os nomes ficam no código e o mapa de importação da
    página os liga às MESMAS entradas do Clássico (`preview/coreImports.ts`: os addons importam o
    `three` pelo nome), as que o studio-runtime serve da imagem na foto; o Vite empacota o mesmo
    pacote da mesma versão. A origem entra no `script-src` da página; outra versão ou outra
    biblioteca vai ao compilador;
  - o `script.js` com `defer` entra como um módulo em linha que roda o MESMO texto num script comum,
    no escopo global, na vez dele na lista dos adiados (antes do `DOMContentLoaded`);
  - os materiais do projeto convertido (os modelos do Molda da pessoa e dos amigos) entram pelo
    `sz-assets.js` que a plataforma materializa (`buildAssetsRuntime`, o mesmo de
    `materializeProAssets` com `legacyRuntime`); com região do Pinta ou cenário do Molda, o projeto
    vai ao compilador.
- **A sala** (`buildWorld3dCaptureDocument`): o serviço de salas monta a foto do Pro pelo MESMO
  caminho, sem DOM: o `index.html` é lido pelo parse5 (`modes/pro/lightProHtml.ts`, o pedaço da API
  do documento que a execução leve usa). O documento do servidor é igual ao do navegador, byte a
  byte (`multiplayerBuildWorld.test.ts`). O Worker não muda: a foto vai pela rota de sempre
  (`/v1/multiplayer/world-3d-map`). O que a foto do servidor não monta (biblioteca além do `three`,
  região do Pinta, cenário) volta com a dica nova `pro-host` (estúdio, serviço de salas, BFF e
  playground), sem chamar o runtime; a frase da tela é a `online.problem.pro-host` que já existia.
- **O jogo da partida** do Mundo 3D do Pro no laboratório monta pela mesma execução leve (antes,
  `pro-host` sem o compilador). Na sala, a página pede o jogo pela rota `jogo-pro`, que o BFF compila
  no studio-runtime como os outros 3D do Pro (MP-50; sem mudança).
- **O Pro do Mundo 3D com o cenário do Molda** continua fora (a tabela das cópias usa
  `world3DMultiplayerRuntimeWithoutSceneFor`, como o Avançado na MP-37): a foto do Pro não leva o
  carregador do cenário.

## 3. Testes (um arquivo por processo, Bun 1.3.11, Windows, sandbox desligado)

"Antes" é o código da staging com os testes novos (o código desta frente desfeito na árvore por um
patch, refeito depois); "depois", o código desta frente.

| Arquivo | Antes | Depois |
| --- | --- | --- |
| `multiplayer/adapters/world3dSceneWaterKernel.test.ts` (novo, tabela acima) | 0/5 (a foto com o cenário recusada) | 5/5 |
| `multiplayer/adapters/world3dMoldaSceneParity.test.ts` (novo, tabela acima) | 0/3 (a foto com a grade; o mapa recusa o cenário) | 3/3 |
| `multiplayer/compiler/moldaScene.test.ts` (o Mundo 3D compila com o chão do cenário, as mesmas peças do Jogo 3D e o mesmo hash duas vezes; a foto de outro cenário e o mundo que não abriu o cenário recusados; o cenário ausente recusado antes da foto) | 9/12 (os três casos novos reprovam) | 12/12 |
| `multiplayer/compiler/world3d.test.ts` (o Mundo 3D sem o leitor falha fechado antes da foto, sem a frase de trocar o cenário) | 8/9 | 9/9 |
| `world-3d/__tests__/multiplayerHost.test.ts` (as duas variantes; a troca sem cenário do Pro) | reprova (a troca do Pro não existe) | 13/13 |
| `world-3d/__tests__/multiplayerScene.test.ts` (novo: a variante Multiplayer COMPLETA, runtime real, abre o cenário pelo `SZScene3D`, entrega a porta, a foto diz `scene: 'molda'` e a pose confirmada vale sobre o cenário) | passa também na staging (a composição da variante já existia; o que a staging recusava era aceitá-la na prévia, coberto acima) | 1/1 |
| `world-3d/__tests__/multiplayerLoteD.test.ts` (a foto com cenário sem o cenário compilado) | 8/9 | 9/9 |
| `multiplayer/server/savedProjectRules.test.ts` (o Mundo 3D com o cenário na sala com o hash do laboratório; o Mundo 3D do Pro abre a sala com as regras do Clássico e o documento da foto da árvore do Pro) | os dois casos novos reprovam | 31/31 |
| `runtime/javascript/multiplayerDocument.test.ts` (o documento do Mundo 3D com o cenário) | (caso novo) | 1/1 do caso novo; o arquivo inteiro roda no CI |
| `modes/pro/multiplayerBuildWorld.test.ts` (novo: a árvore da foto, a foto e o jogo pela execução leve, outra versão do three e o Jogo 3D do Pro no compilador, o documento sem DOM igual ao do navegador) | reprova (as funções não existem) | 6/6 |
| `multiplayer/editorHost/labInputs.test.ts` (o Mundo 3D do Pro abre) | 8/9 | 9/9 |
| `multiplayer/knowledge.test.ts` (o Zappy do Mundo 3D do Pro) | 18/20 | 20/20 |
| `multiplayer/tests/unit/world3d-map.test.ts` (o cliente manda a árvore do Pro com o nonce em texto; com biblioteca a mais, `pro-host` sem chamar o runtime) | reprova | 15/15 |
| sem regressão: `world3dWaterKernel`, `world3dBridgeParity`, `world3dTerrainParity`, `multiplayerMap`, `multiplayerBuild`, `lightProBuild`, `multiplayerBuildMolda`, `panelCopy` | | 3/3, 1/1, 4/4, 9/9, 11/11, 28/28, 3/3, 3/3 |
| `projects/__tests__/initialBundleBudget.test.ts` (o pacote que abre o modo Ponte; medido aqui com uma cópia temporária do teste com prazo maior, apagada depois) | 4.753.070 bytes, acima do teto de 4.750.000 (no CI da ref `-c`: 4.753.066) | passa (o mapa com o cenário sob demanda e a lâmina do rio pronta do leitor) |
| `e2e/multiplayer-editor-lab-pro.spec.ts` (o Mundo 3D do Pro: a foto da árvore do Pro e as quatro telas, `@webgl`) | só no CI: Chromium, Firefox e WebKit | ver "CI" |

## 4. Arquivos gerados

Bun 1.3.11 e CPython 3.14.2 local, com a origin/staging juntada:

- `gen:pro-engine-copies`: a tabela das cópias não muda; a tabela ACUMULADA dos carregadores do Core
  (`core/src/studio/pro-multiplayer-loaders.generated.json`) ganhou o carregador da variante completa
  do Mundo 3D (a linha do motor aceita as duas variantes). Por isso
  `studio-runtime/runtime/validation-profile.json` foi regenerado (`gen:validation-profile`;
  `check:validation-profile` verde);
- `gen:adapter-support`: o `adapter-support.json` regravado (as fontes do adaptador do Mundo 3D
  mudaram); dez motores × três modos aprovados;
- sem diferença: `check:multiplayer-bootstrap`, `check:scene3d-runtime` e `release-artifacts.ts`.

## 5. Mudanças no Core

Só o gerado: `core/src/studio/pro-multiplayer-loaders.generated.json` (um hash a mais no Mundo 3D).
Nenhum contrato, limite ou regra do Core mudou.

## 6. O que publicar no studio-runtime

O Worker não ganhou código. Ele precisa ser publicado porque lê a tabela dos carregadores do Core e
porque o perfil de validação mudou (`validation-profile.json`). Conferir depois do deploy, na
staging, com a equipe:

1. Um Mundo 3D clássico com o cenário do Molda e o Multiplayer: "Quatro jogadores" abre as quatro
   telas com o cenário desenhado e os jogadores andando no chão dele; a sala online abre com o mapa
   do servidor (a foto no Chromium do runtime abre o cenário).
2. Água do cenário: um jogador que entra no lago fundo volta à margem; na ilha, nada acontece.
3. Um Mundo 3D convertido para o Pro: "Quatro jogadores" abre as quatro telas; a sala online e o jogo
   publicado em `/jogar/<id>/sala` abrem (o jogo pela rota `jogo-pro`, a foto pela rota do mapa).

## 7. Mudanças de comportamento

1. **Mundo 3D com cenário do Molda:** abre a partida (antes recusado na compilação, no mapa e na
   prévia), com o chão, a água e a queda do cenário no kernel. Mundos sem cenário compilam com as
   mesmas regras e o mesmo hash de antes (os campos novos da foto não entram no mapa sem cenário).
2. **Mundo 3D do Pro:** abre as quatro telas e a sala (antes `pro-world`). No laboratório, o jogo da
   partida e a foto montam no navegador, sem o compilador do servidor.
3. **Sala:** a dica nova `pro-host` para o Mundo 3D do Pro que a foto do servidor não monta.

## Decisões tomadas pela recomendação

1. **No Mundo 3D o cenário é o chão do MAPA**, não os corpos `cenario-molda-` do Jogo 3D: a
   apresentação, a ponte de réplicas e a conferência das regras do Mundo 3D só conhecem os prefixos
   do mapa (`terreno-`, `map-`), e o hash do terreno passa a cobrir o cenário. As peças são as do
   mesmo leitor (paridade por construção, medida acima).
2. **O cenário é lido antes da foto:** a recusa do cenário não gasta o ambiente aprovado.
3. **A foto confere o cenário pelos `loadScene` anotados** e pelo `scene: 'molda'` do motor; o hash
   dos arquivos é conferido pelo motor dos cenários na carga (o mesmo do jogo individual), e o
   documento da foto, pelo hash que o runtime assina.
4. **A água do cenário é regra do kernel, não colisor:** a condição é a do motor (o ponto dos pés
   contra o nível do ponto), e só uma regra reproduz o "último lugar seco"; um sensor tocaria pela
   lateral da cápsula. O "apoiado" do kernel é o contato com o chão do mapa (o kernel não expõe o
   "no chão" nas regras); diferença declarada.
5. **Sem paredes nos limites com o cenário:** o motor não prende a pessoa nos limites quando o
   cenário está aberto (`if (!importedScene) clamp`).
6. **As pontes com o cenário usam o chão do motor no instante da chamada**, anotado pela medida: é o
   que o `buildBridge` lê (a ponte pode ser montada antes do cenário chegar).
7. **O Pro do Mundo 3D pela execução leve com o `three` oficial**, só no Mundo 3D: é o que deixa a
   foto do Pro montar no servidor sem o compilador (a rota do Worker não muda) e no navegador sem o
   studio-runtime (o laboratório do Pro nos três navegadores no CI, sem um compilador de teste). Os
   outros 3D do Pro ficam no compilador, como antes (nada muda para eles).
8. **Os scripts da foto em texto no documento** (módulos em linha depois do motor) e não no fim da
   cópia dentro do mapa de módulos: o studio-runtime confere o `nonce` no texto do documento, e no
   mapa de módulos ele vai escapado.
9. **O pacote do editor não cresce:** o mapa com o cenário mora num módulo carregado sob demanda e a
   lâmina do rio vem pronta do leitor (o Core dos cenários no grafo do Estúdio levava a consulta da
   água ao pacote do modo Ponte: 4.753.066 bytes contra o teto de 4.750.000 no run da ref `-c`;
   depois da mudança, o teste do teto passa, medido aqui com o mesmo build do teste).
10. **O documento sem DOM pelo parse5**, com só o pedaço da API que a execução leve usa, no lugar de
   um DOM inteiro no serviço de salas; a igualdade com o documento do navegador é testada.
11. **A dica `pro-host` nova** para o Mundo 3D do Pro que a foto do servidor não monta, com a frase
    que já existia para o Pro sem compilador; repetir a criação não resolve.
12. **O Pro do Mundo 3D com o cenário do Molda continua fora**, como o Avançado do Pro na MP-37.
13. **Sem ensaio online novo** com o cenário no `multiplayer-editor-online-modes.spec.ts`, pelo mesmo
    motivo da MP-36 (a suíte bate o teto de salas no WebKit): o caminho da sala está provado no
    serviço (`savedProjectRules`, o mesmo hash do laboratório) e o kernel, na paridade.

## O que falta e o motivo real

- **Conferência no ambiente** (seção 6): depende do deploy do studio-runtime, que é da coordenação.
- **Aparelho real** (MP-57): dependência da dona, como antes.
- **Mundo 3D do Pro com bibliotecas além do `three`, região do Pinta ou cenário do Molda na sala:**
  a foto do servidor não os monta (dica `pro-host`). No laboratório, com o compilador do editor, a
  foto sai do artefato. Fechar isso pede a foto compilada pelo Vite no contêiner da foto (o caminho
  do `/v1/check` do Pro), uma mudança do Worker.
- **Pro do Mundo 3D com o cenário do Molda:** a foto do Pro não leva o carregador do cenário.

## CI

Refs `qa/multiplayer-mp38-44-20261229-a` a `-e` (as anteriores apagadas). Cada push teve o CI focado
cancelado e o completo disparado.

- `-a` (`b64547feed`, run `52479040299`): cancelado na fila pela versão com as correções.
- `-b` (`0699303d5d`, run `52479625119`): `typecheck-2`, `typecheck-3` e `ci-demais` verdes; o e2e
  novo do Mundo 3D do Pro chegou às quatro telas no WebKit e no Firefox e reprovou só na conferência
  do próprio ensaio (procurava `three.module.js`; o `three` passou a ir pelo mapa de importação),
  corrigida; o `ci-pacotes` reprovou em dois testes do `community-kids` ("a biblioteca sem mapa",
  uma corrida de tempo que passou no run seguinte). Cancelado.
- `-c` (`47df4a369b`, run `52483484439`): `typecheck-0/2/3`, `ci-demais`, `ci-banco`, `ci-sandbox`,
  o kernel e os e2e do WebKit e do Firefox verdes (o Mundo 3D do Pro: WebKit 17,2 s, Firefox 9,5 s).
  Reprovaram: o `ci-estudio`, no teto do pacote do modo Ponte (4.753.066 bytes; corrigido, decisão
  9) e no `adapter-support.json` regravado antes das últimas mudanças do mapa (regravado de novo); o
  `ci-pacotes` e o `typecheck-1`, iguais aos da staging `1f8724cbf5` (run `52465067240`, jobs
  `162302952141`, o teste do Core "orientação cresce por faixa ... Realizador", e `162302952271`, o
  Admin sem memória). Cancelado para juntar a staging.
- `-d` (`ce0b0c05ec`): empurrada e trocada pela `-e` antes do CI (a staging andou de novo).
- `-e` (**`fa52b65dd2`**, com a origin/staging `c5b2601ef3` juntada por merge, run **`52496401162`**):
  48 jobs; **todos verdes menos o `ci-pacotes`** (e o agregador `ci`, que reprova só por ele: os
  outros resultados da parte são `success`). Verdes, entre outros: os quatro `typecheck`,
  `multiplayer-kernel`, `ci-estudio` (a paridade do cenário no Mundo 3D, 0,42 mm nas três cenas no
  Linux; os testes novos; o teto do pacote inicial; o `adapter-support.json`), `ci-multiplayer`,
  `ci-banco`, `ci-sandbox`, `ci-demais`, os três `multiplayer-pacote-local-*`,
  `multiplayer-online-modos`, `multiplayer-python-browser`, `multiplayer-dispositivos` e os e2e do
  Estúdio: **o Mundo 3D do Pro nos três navegadores** (Chromium 18,7 s, Firefox 9,5 s, WebKit
  20,7 s), e o `multiplayer-online-browser` (a sala online com o Mundo 3D, a foto pelo driver real do
  studio-runtime).
- **O `ci-pacotes` é da staging, igual:** a staging juntada (`c5b2601ef3`, sem nenhum commit desta
  branch) foi posta numa ref de QA (`qa/multiplayer-mp38-44-20261229-staging`, run `52501134205`) e o
  `ci-pacotes` reprovou do mesmo jeito (job `162423085737`): os dois testes do `familia` "a família
  pausa o mensal com o lembrete escolhido e vê a data do lembrete" e "assinaturas adultas na UI real
  em DOM isolado". No run `52496401162` são os mesmos testes (job `162407130169`). Esta branch não
  mexe no `familia`. O run da staging foi cancelado depois do job; a ref foi apagada.
- O commit seguinte ao `fa52b65dd2` só acrescenta este trecho do recibo (sem código).
