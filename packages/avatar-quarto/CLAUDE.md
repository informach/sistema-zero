# CLAUDE.md — @sistemazero/avatar-quarto

## Encaixe pela base, arrastar e pulinho (01/12/2026)

Proposta aprovada "Montar o quarto" (https://claude.ai/artifact/BQjvY3KHCGJxvEVcws6Enu).
- ⚠️ **O que vai em cima de um móvel fica na BASE do encaixe** (o `center` do catálogo e o nó
  `slot_*` do GLB já são a base). Até 01/12/2026 `piece.tsx` descia metade da altura do encaixe e a
  peça afundava no móvel (o abajur de 27 cm aparecia 5 cm acima da escrivaninha). O jogo tinha a
  mesma conta em `moradaTransform` (consertado junto). Trava: `tests/morada-slot-base.test.ts`.
- Vários por encaixe: `MoradaHouseView` agrupa os filhos por encaixe (um portal por encaixe, cada
  peça com a chave dela; antes uma chave por `slot.id` repetiria).
- Props opcionais novas (sem elas, nada muda): `onGrab(instance, ponteiro)` (apertar e arrastar
  mais de `MORADA_GRAB_PX`, 6 px: a câmera fica parada desde o apertar, o consumidor assume o
  arraste, e o clique que fecha o arraste não escolhe a peça), `bounce` na peça e
  `bounce: {id, n}` na casa (pulinho de 150 ms; nada com `paused`). `onSelect` recebe também
  `{clientX, clientY, pointerType}` (o "tocar perto" do quarto Kids).
- **`morada/editor`** (entrada nova, só o editor do quarto Kids e, no lote E, o do jogo): peças de
  cena sem regra própria (as regras são do core). `MoradaDropTargets` desenha, com uma peça na mão,
  as placas invisíveis dos tampos (`moradaSurfaces`, só para peça que vai em cima e cabe), das faces
  de dentro das paredes (só peça de parede) e um chão de 40×40; avisa `onTarget(alvo, ponteiro)` e
  `onTap` num toque de menos de 6 px. `MoradaSelectionBox`/`moradaWorldBox` (contorno da escolhida,
  também dentro de um encaixe), `MoradaSmallMarker` (anel de tamanho fixo com o nome, drei `Html`),
  `MoradaHint` (a frase junto da peça na mão), `MoradaHeightGuide` (linha, sombra no chão, metros e
  a alça `role="slider"` de arrastar em pé) e `moradaProjector` (ponto do cômodo → pixel).

## Quarto, casa e pets Morada (14/11/2026)

- O desenho aprovado está em `docs/plans/2026-11-14-morada-design.md`.
- O contrato e o catálogo são reexportados por `morada/catalog`. O jogo importa por esta porta;
  a plataforma pode usar o core diretamente para suas regras de edição.
- `morada/piece` preserva as origens autorais, lê materiais externos, cores por célula da paleta,
  texturas por material, partes móveis e slots. `prepareMoradaScene` clona ossos e materiais por
  montagem, preserva as geometrias do cache e esconde as malhas autorais de colisão.
- `MoradaPieceView` recebe `instance`, `catalog?`, `paused?`, `interactive?`, `onSelect?`, `onMove?`,
  `onLoad?` e `attachments?`. `onMove` habilita o arraste em passos de 0,5 m; o consumidor valida
  a posição. Sem callback, não há edição. `interactive` habilita abrir portas/gavetas.
- `MoradaHouseView` monta cômodos e instâncias, põe filhos no slot da instância pai e mantém o
  objeto acompanhando a parte móvel. `onPieceLoad` permite ao jogo ler os nós para sua física.
- `MoradaPetView` recebe o id do pet e o clipe opcional; `MoradaRoomPet` é o passeio do quarto,
  com pausas, limites nativos e obstáculos das caixas do catálogo. O personagem e o jogo não
  compartilham esqueleto com os pets; cada montagem tem seu mixer.
- Os renderizadores antigos de quarto, pets e reservas em primitivas saíram. De `quarto/`,
  ficam apenas dados/regras puros que os leitores históricos ainda usam. Os oito troféus são
  peças do catálogo Morada. A estante usa as peças e os slots da biblioteca nova.
- Os modelos, miniaturas e texturas são privados, em `/api/morada3d/`, com nomes endereçados por
  conteúdo. Não copiar GLBs de packs para `public/` ou para o git.

## O avatar do pack Cute Characters (13/11/2026)

- `avatar/pack-rig.tsx` (`PackAvatarRig`, `PackRigBoundary`, `PACK_IDLE_POSE`) e
  `avatar/pack-instance.ts`: o esqueleto do pack (metros, em pé, frente +Z) com uma peça por
  encaixe, presas pelo NOME do osso, e a textura única aplicada pela anotação do GLB. A barreira de
  erro tira o boneco sem derrubar quem o mostra quando o esqueleto não baixa (bucket privado).
- `avatar/pack-catalog.ts`: repassa o catálogo do `@sistemazero/core/avatar` para o jogo (que não
  importa o core) e `avatarDoPack` (o avatar que chega da plataforma, só com peças conhecidas).
- `avatar/pack-clips.ts` (14/11): `semDeslocamento(clipe, nome, {vertical})` tira o andar do `Hips`
  numa cópia do clipe (o jogo anda pela física), com o vertical mantido, sem a tendência (escada) ou
  com teto (pulo); `alturaNoComeco` dá a altura do `Hips` em pé. A plataforma não usa.
- ⚠️ **O avatar antigo SAIU (14/11/2026):** `AvatarRig`, `asset-part`, `catalog.ts`, `instance.ts` e
  `visible-parts` foram apagados, com as cópias de `public/avatar3d` dos apps e os scripts do Blender
  que as geravam. O avatar é só o do pack; `measure.ts` (medir o boneco) segue em uso. As seções
  datadas abaixo que falam do `AvatarRig` são histórico.
- **Sem pisca-pisca (14/11/2026, relato dela no configurador):** cada encaixe tem uma camada
  (`CAMADA_DO_ENCAIXE`: corpo 0, o que veste a pele 1, o que cobre outra peça 2) e o
  `prepararPecaDoPack` põe `polygonOffset` na cópia do material: onde duas peças quase coincidem (a
  luva sem dedos sobre a mão, a barra da camiseta sobre a calça), a de cima ganha. Encaixe novo
  entra na tabela. A cena do configurador (member-shell, `avatar-scene.tsx`) tem a caixa de
  sombra do tamanho do pódio com `normalBias` (sem isso as peças se sombreavam e piscavam) e a
  câmera de 0,3 a 30 m (o retrato, 0,1 a 20): com "perto" pequeno, numa placa de 16 bits de
  profundidade a roupa e a pele brigavam. Prova: mapa de pixels que mudam entre quadros parados.
- **Poses da cabine:** `PACK_LOOP_POSES` (parado e olhando) seguem em laço; as outras fazem o
  movimento uma vez e congelam em `instanteDaFoto` (`pack-clips.ts`: o maior giro somado dos ossos
  desde o primeiro quadro, o auge do golpe). Com menos movimento, direto na pose final. `poseTake`
  (o configurador conta as escolhas) refaz o movimento quando a mesma pose é escolhida de novo.

## Várias montagens do avatar (30/10/2026)

`avatar/instance.ts` prepara ossos e texturas de esqueleto próprios por montagem. Nunca montar
o `rootBone` vindo diretamente do cache do GLTF em dois pais. Peças compartilham geometria,
mas têm materiais tintáveis e morphs próprios. A pele pertence ao rig, e o material opcional
`materialOverride` pertence ao chamador. O descarte respeita esses donos; não libera originais
do cache. `AvatarRig` repassa esse material às peças, sem alterar o visual das outras montagens.
As regressões reais de Three estão em `tests/avatar-instance.test.ts`. O teste de fronteira
normaliza separadores de caminho para também funcionar no Windows.

O avatar 3D e o quarto 3D, divididos de propósito pela plataforma e pelo jogo **Arquipélago
Vagalume** (27/10/2026). É o ÚNICO código 3D que os dois lados compartilham (decisão da dona):
mudar aqui muda o avatar e o quarto na plataforma E no jogo.

- **De onde veio:** os arquivos saíram do `member-shell` sem mudar comportamento. Nos caminhos
  antigos ficaram repasses de uma linha (`export * from '@sistemazero/avatar-quarto/...'`), então
  nenhum import da plataforma mudou. Código novo deve importar daqui.
- **O que tem:** `avatar/` (catálogo, `AvatarRig`, peças, medição, peças visíveis), `quarto/`
  (catálogo, coordenadas, chão, paredes, luzes, móveis por GLB com reserva em primitivas,
  bichinhos) e `use-reduced-motion`.
- **O que NÃO entra aqui:** telas, Tailwind, sessão, rotas, regras de compra. O configurador do
  avatar, o editor do quarto e as bandejas continuam no member-shell; a regra de jogo continua no
  `packages/arquipelago`.
- **Fronteira (teste):** `tests/fronteira.test.ts` reprova import que não seja react, three ou
  React Three Fiber, e arquivo de `src` sem entrada no `exports`.
- Os arquivos (`/avatar3d/*`, `/room3d/*`) continuam servidos pelo `public/` de cada app; as URLs
  saem dos catálogos (`baseGlbUrl`, `partGlbUrl`, `roomGlbUrl`, `roomThumbUrl`).
- Consumido como TS source: os apps Next listam `@sistemazero/avatar-quarto` no
  `transpilePackages`, os `.railway/services` de admin, community e community-kids observam a
  pasta e o CI de staging redeploya os três quando ela muda.

## Pausa compatível do quarto (30/10/2026)

`RoomPausedContext` (padrão `false`, no módulo `room-glb-model`) congela o mixer próprio sem
reiniciar as ações ao retomar. `RoomMotionContext` continua habilitando animação ou pose neutra.
`Pet3D.paused` é opcional e congela passeio, giro e fase do pássaro, cujo relógio é local.
O jogo fornece suas regras de pausa e conforto; nenhuma regra de sessão entra neste pacote.
Prova com mixer Three real e efeitos React em `arquipelago/tests/quarto-pausa.test.ts`,
isolada em processo próprio para não contaminar os outros testes.

## O passeio do bichinho com ponto a evitar (31/10/2026)

O passo do `Pet3D` mora em `quarto/pet-walk.ts` (`petWalkStep`, puro). Props opcionais, só do
jogo: `onPosition(x, z, rumo)` a cada quadro e `avoid` (ref de `PetAvoid`: a criança perto e à
frente faz parar e virar; `nudge` que muda dá um passinho para o lado livre; `lift` sobe o
passarinho; os dois últimos valem também com menos movimento). Sem elas o passeio é idêntico ao
de antes, sorteio por sorteio: `tests/pet-walk.test.ts` compara 4.000 passos com a cópia literal
do laço antigo. O "Meu quarto" não passa nada.
