import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { BASIC_SPRITE_SCENE_API_KEYS as SCENE_API_KEYS } from '../../scene-2d/spriteContract'
import { gameTwoDRuntime, gameTwoDRuntimeSource } from '../runtime'

const RUNTIME_FILE = 'game-2d-runtime.generated.js'
const BROKEN_RUNTIME_FILE = 'game-2d-runtime.broken.generated.js'
const RUNTIME_CONTRACT_FILE = 'runtimeContract.ts'
const CLASSIC_CONTRACTS_FILE = 'classicContracts.ts'
const SCENE_CONTRACT_FILE = 'sceneContract.ts'
const SCENE_CONTRACT = readFileSync(join(import.meta.dir, '../../scene-2d/contract.ts'), 'utf8')
// O anfitrião da cena (tipos do navegador) mora num arquivo próprio para o contrato
// público continuar carregável por pacotes de servidor, que compilam sem a lib DOM.
const SPRITE_CONTRACT = readFileSync(
  join(import.meta.dir, '../../scene-2d/spriteContract.ts'),
  'utf8',
)
const SPRITE_HOST = readFileSync(
  join(import.meta.dir, '../../scene-2d/spriteHostContract.ts'),
  'utf8',
)
const SCENE_HOST_FILE = 'sceneHost.ts'
const SCENE_HOST = readFileSync(join(import.meta.dir, '../../scene-2d/host.ts'), 'utf8')
const HOST_CONTRACT_FILE = 'game-2d-runtime-host.d.ts'
const RUNTIME_CONTRACT = readFileSync(join(import.meta.dir, '../runtimeContract.ts'), 'utf8')
const CLASSIC_CONTRACTS = readFileSync(join(import.meta.dir, '../classicContracts.ts'), 'utf8')
const HOST_CONTRACT = `
type GameTwoDRuntimeApi = import('./runtimeContract').GameTwoDRuntimeApi

interface SZGameTileMapAssetMetadata {
  /** Cenário do Pinta: a cena inteira, ou só o sinal quando o jogo não usa bloco de cenário. */
  scene?: object
  hasScene?: true
  sprite?: { frameW: number; frameH: number; animations: { name: string; from: number; to: number; fps: number; loop: boolean }[] }
  tilemap?: {
    grid?: string
    platform?: ArrayLike<number>
    solid?: ArrayLike<number>
    tileSize?: number
    tileset?: { dataUrl?: string }
  }
  /** Caixa de colisão medida no desenho pelo Pinta, em fração do quadro. */
  hitbox?: { x?: unknown; y?: unknown; w?: unknown; h?: unknown }
}

interface Window {
  SZGame2D: GameTwoDRuntimeApi
  SZCarinhas?: {
    quadro(item: SZGameTileMapAssetMetadata | undefined, imagem: HTMLImageElement, expressao: string | undefined, indice: number): { sx: number; sy: number; sw: number; sh: number } | null
    desenhar(ctx: CanvasRenderingContext2D, item: SZGameTileMapAssetMetadata | undefined, imagem: HTMLImageElement, expressao: string | undefined, x: number, y: number, w: number, h: number, indice: number): boolean
  }
  __SZSTUDIO_RUNTIME_INSPECTORS?: Record<string, () => unknown>
  SZGameUIFont: { id: string; family: string; install(): void }
  __SZProjectLifecycle?: {
    run(
      callback: (...args: never[]) => unknown,
      thisArg?: unknown,
      args?: unknown[],
    ): unknown
    endCallback(): void
  }
  __SZGAME_ASSETS?: Record<string, string>
  __SZGAME_ASSET_META?: Record<string, SZGameTileMapAssetMetadata>
  // Sons do projeto, do mesmo bridge das imagens. Opcional porque o mapa não é
  // semeado quando o projeto não tem nenhum arquivo de áudio.
  __SZGAME_SOUNDS?: Record<string, string>
  /** Ponte opcional do player de aula; ausente no jogo exportado. */
  __szReportGroupClick?: (x: number, y: number) => void
  __szReportGameReady?: () => void
  /** Ponte do interceptor do Estúdio: o erro apanhado vira erro de execução com a linha. */
  __szReportCaughtError?: (error: unknown, text: string) => void
  webkitAudioContext?: typeof AudioContext
}
`
const COMPILER_OPTIONS: ts.CompilerOptions = {
  allowJs: true,
  checkJs: true,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  // O runtime histórico ainda não anota todos os parâmetros. As demais opções
  // de strict ficam ligadas, e uma catraca estrutural abaixo impede aumentar
  // esse débito silenciosamente.
  noImplicitAny: false,
  skipLibCheck: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
}
const DEFAULT_COMPILER_HOST = ts.createCompilerHost(COMPILER_OPTIONS)

function parameterNames(parameters: ts.NodeArray<ts.ParameterDeclaration>): string[] {
  return parameters.map((parameter) => parameter.name.getText())
}

function contractMethodSignatures(source: string): Map<string, string[]> {
  const file = ts.createSourceFile(
    RUNTIME_CONTRACT_FILE,
    `${source}\n${SPRITE_CONTRACT}`,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  )
  const interfaces = new Map<string, ts.InterfaceDeclaration>()
  for (const statement of file.statements) {
    if (ts.isInterfaceDeclaration(statement)) interfaces.set(statement.name.text, statement)
  }

  const signatures = new Map<string, string[]>()
  const visited = new Set<string>()
  const collect = (name: string) => {
    if (visited.has(name)) return
    visited.add(name)
    const declaration = interfaces.get(name === 'BasicSpriteSceneApi' ? 'SpriteSceneApi' : name)
    if (!declaration) throw new Error(`interface ${name} ausente no contrato do Jogo 2D`)
    for (const heritage of declaration.heritageClauses ?? []) {
      for (const parent of heritage.types) {
        if (ts.isIdentifier(parent.expression)) collect(parent.expression.text)
      }
    }
    for (const member of declaration.members) {
      if (ts.isMethodSignature(member) && ts.isIdentifier(member.name)) {
        if (
          name === 'BasicSpriteSceneApi' &&
          !SCENE_API_KEYS.some((key) => key === member.name.getText())
        )
          continue
        signatures.set(member.name.text, parameterNames(member.parameters))
      }
    }
  }
  collect('GameTwoDRuntimeApi')
  return signatures
}

function runtimeFunctionSignatures(source: string): Map<string, string[]> {
  const file = ts.createSourceFile(
    RUNTIME_FILE,
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.JS,
  )
  const signatures = new Map<string, string[]>()
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name) {
      signatures.set(node.name.text, parameterNames(node.parameters))
    }
    if (
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      SCENE_API_KEYS.some((key) => key === node.name.getText()) &&
      ts.isFunctionExpression(node.initializer)
    ) {
      signatures.set(node.name.text, parameterNames(node.initializer.parameters))
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return signatures
}

function runtimeSignatureMismatches(source: string): string[] {
  const expected = contractMethodSignatures(RUNTIME_CONTRACT)
  const actual = runtimeFunctionSignatures(source)
  const mismatches: string[] = []
  for (const [name, expectedParameters] of expected) {
    const actualParameters = actual.get(name)
    if (!actualParameters) {
      mismatches.push(`${name}: função ausente`)
      continue
    }
    if (actualParameters.join(',') !== expectedParameters.join(',')) {
      mismatches.push(
        `${name}: runtime (${actualParameters.join(', ')}) ≠ contrato (${expectedParameters.join(', ')})`,
      )
    }
  }
  return mismatches
}

function formatDiagnostic(diagnostic: ts.Diagnostic): string {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  if (!diagnostic.file || diagnostic.start === undefined) return message
  const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
  return `${diagnostic.file.fileName}:${position.line + 1}:${position.character + 1} ${message}`
}

function compileRuntimeVariants(variants: ReadonlyMap<string, string>): Map<string, string[]> {
  const virtualSources = new Map([
    ...[...variants].map(
      ([fileName, source]) =>
        [fileName, { source: `${source}\nexport {}`, kind: ts.ScriptKind.JS }] as const,
    ),
    [RUNTIME_CONTRACT_FILE, { source: RUNTIME_CONTRACT, kind: ts.ScriptKind.TS }],
    [CLASSIC_CONTRACTS_FILE, { source: CLASSIC_CONTRACTS, kind: ts.ScriptKind.TS }],
    [SCENE_CONTRACT_FILE, { source: SCENE_CONTRACT, kind: ts.ScriptKind.TS }],
    [SCENE_HOST_FILE, { source: SCENE_HOST, kind: ts.ScriptKind.TS }],
    ['spriteContract.ts', { source: SPRITE_CONTRACT, kind: ts.ScriptKind.TS }],
    ['spriteHostContract.ts', { source: SPRITE_HOST, kind: ts.ScriptKind.TS }],
    [HOST_CONTRACT_FILE, { source: HOST_CONTRACT, kind: ts.ScriptKind.TS }],
  ])
  const host: ts.CompilerHost = {
    ...DEFAULT_COMPILER_HOST,
    fileExists: (fileName) =>
      virtualSources.has(fileName) || DEFAULT_COMPILER_HOST.fileExists(fileName),
    readFile: (fileName) =>
      virtualSources.get(fileName)?.source ?? DEFAULT_COMPILER_HOST.readFile(fileName),
    getSourceFile: (fileName, languageVersion, onError, shouldCreateNewSourceFile) => {
      const virtual = virtualSources.get(fileName)
      return virtual
        ? ts.createSourceFile(fileName, virtual.source, languageVersion, true, virtual.kind)
        : DEFAULT_COMPILER_HOST.getSourceFile(
            fileName,
            languageVersion,
            onError,
            shouldCreateNewSourceFile,
          )
    },
    resolveModuleNames: (moduleNames, containingFile) =>
      moduleNames.map((moduleName) => {
        if (moduleName.endsWith('/spriteContract'))
          return { resolvedFileName: 'spriteContract.ts', extension: ts.Extension.Ts }
        if (moduleName.endsWith('/spriteHostContract'))
          return { resolvedFileName: 'spriteHostContract.ts', extension: ts.Extension.Ts }
        if (moduleName === './contract')
          return { resolvedFileName: SCENE_CONTRACT_FILE, extension: ts.Extension.Ts }
        if (moduleName === './runtimeContract')
          return { resolvedFileName: RUNTIME_CONTRACT_FILE, extension: ts.Extension.Ts }
        if (moduleName === './classicContracts') {
          return { resolvedFileName: CLASSIC_CONTRACTS_FILE, extension: ts.Extension.Ts }
        }
        if (moduleName === '../scene-2d/contract') {
          return { resolvedFileName: SCENE_CONTRACT_FILE, extension: ts.Extension.Ts }
        }
        if (moduleName === '../scene-2d/host') {
          return { resolvedFileName: SCENE_HOST_FILE, extension: ts.Extension.Ts }
        }
        return ts.resolveModuleName(
          moduleName,
          containingFile,
          COMPILER_OPTIONS,
          DEFAULT_COMPILER_HOST,
        ).resolvedModule
      }),
  }
  const variantFiles = [...variants.keys()]
  const program = ts.createProgram(
    [HOST_CONTRACT_FILE, CLASSIC_CONTRACTS_FILE, RUNTIME_CONTRACT_FILE, ...variantFiles],
    COMPILER_OPTIONS,
    host,
  )
  const errorsByFile = new Map(variantFiles.map((fileName) => [fileName, [] as string[]]))
  const sharedErrors: string[] = []
  for (const diagnostic of ts
    .getPreEmitDiagnostics(program)
    .filter((item) => item.category === ts.DiagnosticCategory.Error)) {
    const formatted = formatDiagnostic(diagnostic)
    const bucket = diagnostic.file ? errorsByFile.get(diagnostic.file.fileName) : undefined
    if (bucket) bucket.push(formatted)
    else sharedErrors.push(formatted)
  }
  if (sharedErrors.length > 0) {
    for (const errors of errorsByFile.values()) errors.push(...sharedErrors)
  }
  return errorsByFile
}

let cachedRuntimeTypeErrors: Map<string, string[]> | undefined
function runtimeTypeErrors(fileName: string): string[] {
  // Desde 21/11/2026 (lote 4 da missão) o runtime injetado sai sem os comentários de bloco, e
  // os tipos JSDoc moram neles. O typecheck lê a FONTE, que é o mesmo programa: o
  // `bundle.test.ts` prova, com um parser de verdade, que tirar os comentários não muda o código.
  cachedRuntimeTypeErrors ??= compileRuntimeVariants(
    new Map([
      [RUNTIME_FILE, gameTwoDRuntimeSource],
      [BROKEN_RUNTIME_FILE, gameTwoDRuntimeSource.replace('_hitboxOf(a)', '_missingHitboxOf(a)')],
    ]),
  )
  return cachedRuntimeTypeErrors.get(fileName) ?? [`resultado ausente para ${fileName}`]
}

function runtimeFunctionParameterCount(source: string): number {
  const file = ts.createSourceFile(
    RUNTIME_FILE,
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.JS,
  )
  let count = 0
  const visit = (node: ts.Node) => {
    if (ts.isFunctionLike(node)) count += node.parameters.length
    ts.forEachChild(node, visit)
  }
  visit(file)
  return count
}

test('o runtime injetado não contém referências ou propriedades semanticamente inválidas', () => {
  expect(runtimeTypeErrors(RUNTIME_FILE)).toEqual([])
}, 20_000)

test('o typecheck do arquivo composto detecta dependência interna ausente', () => {
  expect(
    runtimeTypeErrors(BROKEN_RUNTIME_FILE).some((error) => error.includes('_missingHitboxOf')),
  ).toBe(true)
}, 20_000)

test('a dívida de parâmetros JS sem tipo não pode crescer', () => {
  // 856 → 868: os 12 parâmetros do áudio de arquivo (loadSound/_startClip/
  // _requestClip/playClip/stopClip/playTrack/setSoundVolume/_clipKey).
  // 869 → 881: os 12 da animação de uma vez (_startAnimation/playAnimationOnce/
  // animationEnded).
  // 881 → 884: os 3 do atirador de lado (_enemySideShootAct).
  // 884 → 896: os 12 da VISTA de todos os inimigos (registrar, guardas,
  // encaminhamentos e o proxy que defende a lista derivada).
  // 896 → 893: a catraca DESCEU. Os três modos do perseguidor passaram a ser três
  // linhas da mesma função na tabela de eixos, e o _enemyTrackMove (o só-X
  // escrito à mão) saiu. Baixar o número em vez de deixar a folga é o que mantém
  // a catraca cobrando de verdade.
  // 893 → 907: +14 parâmetros intencionais para o contrato de apoio do quadro,
  // transporte por plataforma móvel, salto centralizado e plataformas de mão
  // única. São funções de runtime exercitadas pelos testes de clareza de movimento.
  // 907 → 995: +88 parâmetros dos contratos explícitos de layout de mapa,
  // Mundo, câmera configurável e Fase. O último é do reset central que também
  // inicializa corretamente os modos reversos; baixar este teto continua
  // obrigatório quando uma refatoração remover parâmetros.
  // 995 → 1028: +33 dos contratos de movimento varrido, índice espacial do
  // terreno, palco lógico responsivo e mapas encaixados. O teto é o valor
  // medido, sem folga: qualquer parâmetro novo continua quebrando a catraca.
  // 1028 → 1032: +4 da ponte entre inimigo e terreno do Mundo.
  // 1032 → 1091: +59 das primitivas clássicas isoladas (ações semânticas,
  // toque multibotão, movimento, tiles vetoriais, contatos, cascos e HUD pixel).
  // 1091 → 1100: +9 do evento semântico de ação, incluindo o registro estável
  // e o despacho dos callbacks de projeto pelo ciclo de vida gerenciado.
  // O teto continua sendo o valor medido, sem folga.
  // 1100 → 1104: +3 do `_clampHudTextX`, a rede que impede o placar de sair pela
  // borda direita do palco (o x é escolhido no bloco, mas a largura depende do VALOR
  // e da fonte proporcional), e +1 do `_swimHeld`, que faz a natação ler o toque
  // além do teclado — sem ele uma fase de natação é injogável no celular.
  // 1104 → 1109: +2 do `_enemyFarFromWorld`, que tira do `_enemyResolveGround` a
  // conta de "saiu do mundo" para o laço do Atualizar poder aplicá-la a TODOS os
  // inimigos (quem voa nunca passava por lá e ficava caindo para sempre, contando no
  // grupo), e +3 do `_setShellMotion`, que passou a ser o único dono do casco: ele
  // liga/desliga o movimento e devolve o dano de contato, e é o que faz o casco
  // parado ser inofensivo e o casco chutado machucar.
  // 1109 → 1111: +2 do `_recordTileOverlaps`, o varredor das peças que a criança
  // ATRAVESSA. O contato de tile só nascia da resolução de colisão, então moeda,
  // lava e água — justamente as que se atravessa — nunca geravam evento nenhum.
  // 1119 → 1121: +2 do `showImageScreen`, a TELA feita de imagem — ela cobre o palco
  // reusando a geometria do cenário e ANUNCIA a tela, que é o que o "Desenhar o
  // cenário" não faz e o que a torna um bloco em vez de uma receita.
  // 1118 → 1119: +1 do `useFont`, que NÃO troca a fonte (os bytes são escolhidos por
  // quem monta o documento, antes de o jogo rodar) e sim CONFERE se o que o bloco
  // pediu foi o que chegou, avisando a criança quando a escolha não pôde ser lida.
  // 1111 → 1118: +7 do `drawPixelScore`, o campo de placar na fonte de PIXEL. O
  // "Escrever texto pixel" só aceita texto LITERAL, e os números do placar são
  // variáveis: sem um irmão que aceite valor, o HUD tinha que usar a fonte
  // proporcional e o jogo ficava com DUAS tipografias na mesma tela.
  // 1121 → 1122: +1 do `_actionDownByTouch`, a leitura da ação SÓ pelo dedo. Os
  // helpers antigos de movimento passaram a ler a camada semântica para o pad de
  // toque alcançá-los e herdaram junto o mapa de TECLAS dela: a tecla z e o ESPAÇO
  // viraram pulo em todo jogo de plataforma que já existia.
  // 1122 → 1135: +2 da receita vetorial compacta, +9 do carregador preguiçoso
  // de campanha (inclui elenco e voltada) e +2 da leitura de dados da fase. Eles substituem
  // milhares de blocos/objetos vivos no editor e no preview.
  // 1135 → 1141: +5 da caixa de colisão medida no desenho (_artHitboxOf,
  // _applyArtHitbox, _artBoxOf) e +1 do `_spriteFlipped`, que virou o DONO ÚNICO
  // da regra de espelho (o desenho e a caixa liam duas réguas diferentes).
  // Nenhum bloco novo: a caixa vem pela ponte.
  // 1141 → 1151: +10 dos cinco facilitadores do Pong/Breakout — `paddleBounce` (3),
  // `_paddleReflectAxis` (2), `bounceOnEdgePair` (3) e `arrowsY` (2). Os dois
  // valores de tela (`stageWidth`/`stageHeight`) não têm parâmetro.
  // 1151 → 1157: +6 do lote de desempenho — `_applySmoothing` (2), `_crispBatch` (3)
  // e `_crispBatchEnd` (1). Eles REMOVEM trabalho: o ajuste de nitidez saiu de uma
  // leitura e duas escritas de contexto POR CÉLULA de mapa para um par por mapa.
  // 1157 → 1158: `_readSmoothing(ctx)` preserva a escolha real do Canvas livre;
  // a leitura continua uma vez por MAPA dentro do lote, não uma vez por célula.
  // +42 parâmetros de texto, layout, dados e seleção por clique; APIs tipadas
  // em JSDoc e verificadas contra o contrato público pelo arquivo composto.
  // +6 parâmetros com JSDoc: identidade de clique por alvo e publicação no HUD acessível.
  // +13: destruição, vínculos reais de grupos, limpeza de clique, ação com
  // recarga e alcance da parada de música. APIs novas com JSDoc e contrato público.
  // +2 líquidos: centralização explícita (cinco), desenho perde os três opcionais.
  // 1221 → 1235: +14 do fundo de imagem no sprite de texto —
  // `_scheduleSpriteImageRedraw` (4, EXTRAÍDO do desenho para os dois donos de
  // imagem compartilharem um agendador só), `_drawTextBackgroundImage` (5),
  // `setTextImage` (3), `_textBackgroundImage` (1) e `_paintsBackground` (1).
  // +1: `_drawTextBackgroundImage` leva também o tamanho FINAL na tela, que é quem
  // decide nitidez (a medida local mentiria na placa reduzida pela criança).
  // 1236 → 1238: +2 do `_applySpriteTextSize` (sprite, style) — o dono único da
  // regra "o tamanho pedido manda; sem pedido, vale a medida". Ele entrou junto
  // com a saída da razão recuperada por divisão, que não tinha função própria.
  // 1238 → 1239: +2 do `scaleTextSize` (sprite, factor) e **−1** do
  // `_drawTextBackgroundImage`, que perdeu o `telaW`: ele existia só porque o
  // desenho rodava sob um ctx.scale e a medida local mentia sobre o tamanho na
  // tela. Sem a escala, as duas são a mesma coisa e o parâmetro perdeu a razão.
  // 1239 → 1240: +1 do `_releaseClipElement(el)`. Soltar o arquivo de som era
  // `el.src = ''` inline, e pôr a fonte em VAZIO dispara o evento `error` do
  // elemento (medido no Chrome: MEDIA_ELEMENT_ERROR "Empty src attribute") —
  // com o `onerror` ainda pendurado, a própria limpeza do "jogar de novo"
  // acusava TODOS os sons carregados. Soltar de verdade (tirar o atributo,
  // remandar carregar, desligar o aviso) não cabe numa linha inline.
  // 1240 → 1241: +1 rótulo acessível do botão de direção no modo sem ações.
  // 1241 → 1242: +1 detector de SVG para preservar a suavização ao ampliar vetores.
  // +83: shared scene factory (79) and basic host adapter (4). Its public API is
  // contextually typed by SceneTwoDApi, and host callbacks by SceneHost.
  // 1325 → 1328: a cena ganhou o aviso de criador rodando no laço (`rebuilt(old,
  // message)`, 2) e o modo de repetição da camada (`repeatMode(value)`, 1).
  // 1328 → 1337: a terceira revisão da cena. Na fábrica (4): a cota própria do aviso
  // de criador no laço (`warn(message, reserved)`, +1), a lista do que foi desenhado
  // (`remember(kind, name)`, 2) e a imagem que ainda não chegou (`picture(name)`, 1).
  // No anfitrião (5): a nitidez por imagem (`smoothing(ctx, img, width)`, 3) e a
  // repintura da cena sem laço (`late(name, redraw)`, 2).
  // 1337 → 1336: `finite` passou a entregar `Number.isFinite` direto ao `every`.
  // 02/10: scene controller, typed engine adapters and shared HUD replace the manual object renderer.
  // 02/10 revisão: operações separadas, famílias persistentes, cópias nativas e isolamento de eventos.
  // Este contador inclui parâmetros com tipagem contextual do adaptador; o teste semântico acima cobre todos.
  // +12: shared projection/decorations, mold event, pause host and family cleanup.
  // +6 (full review 02/10): o painel e o drawHud recebem `hud` e `controls` (4), e as duas
  // varreduras novas das pistas (recriar só destrói cópias; o rodapé lê os controles).
  // +4: observação opt-in, em `_inspectOwnData(object, key)` e
  // `_inspectGroupItems(group, limit)`; os quatro têm tipos JSDoc explícitos.
  // +1: `_inspectSpriteBounds(sprite)` tem tipo JSDoc e reutiliza a projeção oficial.
  // +1: `_inspectSpritePosition(sprite)` tem JSDoc GameTwoDSprite explícito.
  // +1: `_inspectContactBounds(sprite)` tem JSDoc GameTwoDSprite e lê a caixa de colisão sem mutar.
  // +4 (29/10/2026): `onTouchGroup(getSprite, getGroup, fn, id)`, tipado pela interface
  // pública do contrato, como o `onOverlap` ao lado.
  // +2: despacho comum de tecla e borda do pad; ambos com JSDoc explícito. O contador
  // sintático também conta parâmetros tipados, e a prova semântica acima continua exigida.
  // +1 (19/11): pageHide(event) no ciclo de vida compartilhado preserva o jogo
  // quando event.persisted indica BFCache. A guarda semântica acima permanece.
  // +6 (22/11, recorte dos sprites fora do palco): `_drawSprite(ctx, sprite, fora)`, o corpo do
  // `drawSprite` público (que segue com os dois do contrato), `_cullRect(ctx)` e
  // `_offStage(s, r)`, todos com JSDoc; a prova semântica acima cobre os três.
  // +1 (22/11): `_newTileMap(options)`, o corpo do createTileMap sem a conta do "rodando sem
  // parar" (o cenário do Pinta cria um mapa a cada porta), com JSDoc.
  // +1 (24/12): expressão opcional de drawFrame, tipada no contrato público e no JSDoc.
  expect(runtimeFunctionParameterCount(gameTwoDRuntime)).toBeLessThanOrEqual(1506)
})

test('volume ZERO deixa mudo de verdade (não cai em fallback)', () => {
  // ⚠️ Defeito real (revisão de 08/2026): `setSoundVolume` usava
  // `_positiveFiniteNumber`, que só aceita `> 0`. O zero caía no fallback 8 e
  // "pôr o volume em 0" deixava o som em 80% — o OPOSTO do que o bloco promete,
  // justo no valor que a criança mais tenta (o rótulo diz "0 (mudo)").
  // Guarda de FONTE porque avaliar o runtime inteiro custaria caro aqui; o
  // comportamento equivalente é exercitado em `preview/__tests__/audioBridge`.
  const inicio = gameTwoDRuntime.indexOf('function setSoundVolume')
  expect(inicio).toBeGreaterThan(-1)
  // Sem os comentários: o próprio aviso que explica o defeito CITA o helper
  // proibido, e a guarda tropeçaria nele em vez de no código.
  const corpo = gameTwoDRuntime
    .slice(inicio, inicio + 700)
    .split('\n')
    .filter((linha) => !linha.trim().startsWith('//'))
    .join('\n')
  expect(corpo).not.toContain('_positiveFiniteNumber')
  expect(corpo).toContain('Math.max(0,')
})

test('as funções públicas mantêm a ordem de parâmetros do contrato TypeScript', () => {
  expect(runtimeSignatureMismatches(gameTwoDRuntime)).toEqual([])
})

test('a guarda de assinatura detecta uma troca de parâmetros', () => {
  const swapped = gameTwoDRuntime.replace(
    'function flyFree(sprite, speed)',
    'function flyFree(speed, sprite)',
  )

  expect(runtimeSignatureMismatches(swapped)).toContain(
    'flyFree: runtime (speed, sprite) ≠ contrato (sprite, speed)',
  )
})
