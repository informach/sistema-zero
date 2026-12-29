/**
 * O alvo `web-export` do harness (MP-50): a cópia exportada de cada motor, aberta fora da
 * plataforma. Não roda cenários: a partida online de uma cópia acontece no player oficial da
 * plataforma, que é o alvo `browser` (e a regra de hospedagem da MP-26). Aqui se confere o que a
 * cópia leva e o que ela faz numa origem de outra pessoa:
 *
 * - `export-manifest`: o manifesto da cópia tem o motor, o modo e o `rulesHash` da compilação real
 *   do projeto, e o player oficial da publicação;
 * - `export-source`: o código do aluno sai como está (o `script.js` e, no Pro, a árvore);
 * - `export-copy`: o motor é o mesmo da plataforma e o Multiplayer é o runtime da cópia;
 * - `export-offline`: numa origem HTTPS de outra pessoa, nenhuma rede, `mp.*` para com o aviso,
 *   o aviso fica fora do código do jogo e o botão abre só o player oficial, sem `opener`;
 * - `export-popup-blocked`: num arquivo local com a janela bloqueada, o endereço aparece para abrir
 *   à mão, e nada de rede;
 * - `export-no-secret`: nada de bilhete, sala, convite, endereço da borda ou API de rede no que a
 *   cópia acrescenta;
 * - `export-pro`: o mesmo projeto convertido para o Pro, exportado: só a cópia intacta da
 *   plataforma é trocada, o motor copiado e o descritor do projeto ficam como estavam;
 * - `export-python-refused` (motores Python): a cópia web é recusada com a frase, sem pacote,
 *   porque o ambiente Python da cópia ainda não tem o `sz` exportado.
 */
import { createHash } from 'node:crypto'
import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_ENGINE_LANGUAGES } from '@sistemazero/core/multiplayer'
import { unzipSync } from 'fflate'
import { compiledMultiplayerRecord } from '../../src/core/multiplayerProject'
import {
  findAll,
  openExternalPage,
  type PopupPolicy,
} from '../../src/export/__tests__/fixtures/exportedPage'
import { exportProject, PYTHON_MULTIPLAYER_EXPORT_REFUSAL } from '../../src/export/exportProject'
import { identityMinifiers } from '../../src/export/minify'
import {
  MULTIPLAYER_EXPORT_MANIFEST_PATH,
  MULTIPLAYER_EXPORT_README_PATH,
} from '../../src/export/multiplayerExportFiles'
import {
  proMultiplayerCopyPaths,
  resolveProMultiplayerDescriptor,
} from '../../src/modes/pro/multiplayerDescriptor'
import { MULTIPLAYER_EXPORT_TEXT } from '../../src/official-extensions/multiplayer/exportCopy'
import { multiplayerRuntimeSource } from '../../src/official-extensions/multiplayer/runtime'
import { type AdapterCheck, CheckLedger, type CheckName } from './contract'
import { compileFamilyRules, type FamilyEngine, familyProject } from './fixtures'
import type { AdapterEvidence } from './harness-core'
import { proProject } from './proTarget'

export const WEB_EXPORT_PLAY_ID = '0b9a2f4e-1c3d-4e5f-8a7b-6c5d4e3f2a1b'
export const WEB_EXPORT_ORIGIN = 'https://kids.sistemazero.com.br'
const PLAYER = `${WEB_EXPORT_ORIGIN}/jogar/${WEB_EXPORT_PLAY_ID}`
/** Kernel de teste: a cópia leva o `kernelHash` que a compilação do projeto gravou. */
const KERNEL = 'c'.repeat(64)

export const WEB_EXPORT_JS_CHECKS = [
  'export-manifest',
  'export-source',
  'export-copy',
  'export-offline',
  'export-popup-blocked',
  'export-no-secret',
  'export-pro',
] as const satisfies readonly CheckName[]
export const WEB_EXPORT_PYTHON_CHECKS = [
  'export-python-refused',
] as const satisfies readonly CheckName[]

export const WEB_EXPORT_PENDING: readonly string[] = [
  'A partida online da cópia acontece no player oficial da plataforma: os cenários dela são os do alvo browser, e a regra de hospedagem é a da MP-26.',
  'A sala a partir do player da publicação (criar, convidar e entrar) é da MP-45.',
  'Cópia web Python com Multiplayer: recusada até o ambiente Python da cópia ter o sz exportado (nova release do ambiente e deploy do studio-runtime).',
  'Navegador real (Chromium, Firefox e WebKit): o e2e de export roda no CI; aqui a página é uma janela falsa do Bun.',
]

const FORBIDDEN = [
  /ticket/i,
  /bilhete/i,
  /token/i,
  /segredo/i,
  /secret/i,
  /roomId/i,
  /convite/i,
  /wss?:\/\//i,
  /api-gateway/i,
  /\/api\//i,
  /\bfetch\b|WebSocket|XMLHttpRequest|EventSource|sendBeacon|postMessage/,
]

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const decoder = new TextDecoder()

type Files = Record<string, Uint8Array>

function text(files: Files, path: string): string | null {
  const bytes = files[path]
  return bytes ? decoder.decode(bytes) : null
}

async function exported(project: unknown): Promise<{ files: Files; warnings: string[] }> {
  const result = await exportProject(project as never, {
    minifiers: identityMinifiers,
    platformOrigin: WEB_EXPORT_ORIGIN,
    publicationPlayId: WEB_EXPORT_PLAY_ID,
  })
  return {
    files: unzipSync(new Uint8Array(await result.blob.arrayBuffer())),
    warnings: result.warnings,
  }
}

/** Abre a cópia do Multiplayer numa origem de outra pessoa e conta o que ela tenta fazer. */
function offline(copy: string, source: string, origin: string, popups: PopupPolicy) {
  const page = openExternalPage(origin, { popups })
  const loaded = page.run(copy)
  const stopped = page.run(source) as Error | null
  const notice = findAll(page.body, (node) => node.attributes.has('data-sz-multiplayer-copia'))
  const open = notice[0]
    ? findAll(
        notice[0],
        (node) => node.tagName === 'button' && node.textContent === MULTIPLAYER_EXPORT_TEXT.open,
      )
    : []
  open[0]?.click()
  const link = findAll(page.body, (node) => node.tagName === 'a')[0]
  const blocked = findAll(
    page.body,
    (node) => node.textContent === MULTIPLAYER_EXPORT_TEXT.blocked,
  )[0]
  const problems = [
    loaded ? `a cópia não carregou: ${String(loaded)}` : null,
    stopped?.name === 'MultiplayerUnavailable'
      ? null
      : `mp.* não parou com o aviso (${String(stopped)})`,
    page.network.length ? `rede: ${page.network.join(', ')}` : null,
    notice.length === 1 ? null : `${notice.length} avisos na página`,
    page.windowListeners.includes('message') ? 'a cópia escuta message' : null,
    page.opened.length === 1 && page.opened[0]!.url === PLAYER
      ? null
      : `janelas pedidas: ${JSON.stringify(page.opened.map((item) => item.url))}`,
    popups === 'allow' && page.opened[0]?.popup?.opener !== null
      ? 'a janela aberta manteve o opener'
      : null,
    popups === 'block' && (blocked?.hidden !== false || link?.href !== PLAYER)
      ? 'o endereço para abrir à mão não apareceu'
      : null,
  ].filter((problem): problem is string => problem !== null)
  return problems
}

function report(
  ledger: CheckLedger,
  name: CheckName,
  scenario: string,
  problems: readonly string[],
) {
  ledger.expect(name, scenario, problems.length === 0, () => problems.join('; '))
}

async function javascriptChecks(engine: FamilyEngine, mode: MultiplayerMode, ledger: CheckLedger) {
  const hashes: Record<string, string> = {}
  // O fotógrafo do Mundo 3D precisa de um documento, como no ambiente do alvo browser.
  if (engine === 'world-3d' && !globalThis.document) {
    const { GlobalRegistrator } = await import('@happy-dom/global-registrator')
    GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
  }
  const compiled = await compileFamilyRules(mode, KERNEL, engine)
  const record = await compiledMultiplayerRecord(compiled)
  const base = familyProject(mode, engine)
  const project = { ...base, multiplayer: record }
  const before = JSON.stringify(project)
  const { files } = await exported(project)
  const manifestText = text(files, `public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`)
  const manifest = manifestText ? JSON.parse(manifestText) : null
  report(
    ledger,
    'export-manifest',
    'clássico',
    [
      manifest ? null : 'sem manifesto',
      manifest?.multiplayer?.engine?.engineId === engine ? null : 'motor diferente no manifesto',
      manifest?.multiplayer?.manifest?.mode === mode ? null : 'modo diferente no manifesto',
      manifest?.multiplayer?.rulesHash === compiled.manifest.rulesHash
        ? null
        : 'rulesHash diferente',
      manifest?.online?.player === PLAYER ? null : 'player oficial ausente ou diferente',
    ].filter((item): item is string => item !== null),
  )
  report(
    ledger,
    'export-source',
    'clássico',
    [
      text(files, 'public/script.js') === base.files['script.js']
        ? null
        : 'script.js mudou na cópia',
      JSON.stringify(project) === before ? null : 'o projeto mudou ao exportar',
    ].filter((item): item is string => item !== null),
  )
  // O motor da cópia é o mesmo da exportação sem o complemento (o runtime da plataforma).
  const solo = await exported({
    ...base,
    installedExtensions: base.installedExtensions.filter((item) => item.id !== 'multiplayer'),
  })
  const copy = text(files, 'public/sz-ext/multiplayer.js') ?? ''
  report(
    ledger,
    'export-copy',
    'clássico',
    [
      text(files, `public/sz-ext/${engine}.js`) === text(solo.files, `public/sz-ext/${engine}.js`)
        ? null
        : 'o motor da cópia não é o da plataforma',
      copy.includes('data-sz-multiplayer-copia') && copy !== multiplayerRuntimeSource
        ? null
        : 'o Multiplayer da cópia não é o runtime da cópia exportada',
    ].filter((item): item is string => item !== null),
  )
  hashes['export-copy'] = sha256(copy)
  hashes['export-manifest'] = sha256(manifestText ?? '')
  report(
    ledger,
    'export-offline',
    'https-externo',
    offline(copy, base.files['script.js'], 'https://exemplo.github.io', 'allow'),
  )
  report(
    ledger,
    'export-popup-blocked',
    'arquivo-local',
    offline(copy, base.files['script.js'], 'null', 'block'),
  )
  const added = [
    copy,
    manifestText ?? '',
    text(files, `public/${MULTIPLAYER_EXPORT_README_PATH}`) ?? '',
  ]
  report(
    ledger,
    'export-no-secret',
    'clássico',
    FORBIDDEN.filter((pattern) => added.some((item) => pattern.test(item))).map(
      (pattern) => `a cópia leva ${pattern}`,
    ),
  )

  // O mesmo projeto convertido para o Pro pela conversão real e exportado.
  const pro = { ...(await proProject(mode, engine)), multiplayer: record }
  const proWithLink = {
    ...pro,
    proMeta: { ...pro.proMeta, publication: { playId: WEB_EXPORT_PLAY_ID } },
  }
  const proBefore = JSON.stringify(proWithLink)
  const proFiles = (await exported(proWithLink)).files
  const paths = proMultiplayerCopyPaths(engine)
  const proCopy = text(proFiles, paths.sdk) ?? ''
  const engineCopy = pro.tree[paths.engine]
  const descriptor = resolveProMultiplayerDescriptor(proWithLink.tree, proWithLink)
  const proSource = Object.entries(proWithLink.tree).flatMap(([path, node]) =>
    node.kind !== 'file' || path === paths.sdk || text(proFiles, path) === node.content
      ? []
      : [path],
  )
  report(
    ledger,
    'export-pro',
    'pro',
    [
      descriptor.ok ? null : 'o descritor do projeto Pro deixou de valer',
      JSON.stringify(proWithLink) === proBefore ? null : 'o projeto Pro mudou ao exportar',
      engineCopy?.kind === 'file' && text(proFiles, paths.engine) === engineCopy.content
        ? null
        : 'o motor copiado mudou na cópia',
      proCopy === copy ? null : 'o Multiplayer da cópia Pro não é o runtime da cópia exportada',
      proSource.length ? `fonte mudou: ${proSource.join(', ')}` : null,
      text(proFiles, `public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`) === manifestText
        ? null
        : 'o manifesto do Pro não é o do clássico',
      ...offline(proCopy, base.files['script.js'], 'https://exemplo.github.io', 'allow'),
    ].filter((item): item is string => item !== null),
  )
  hashes['export-pro-copy'] = sha256(proCopy)
  return hashes
}

async function pythonChecks(engine: EngineId, ledger: CheckLedger) {
  const project = {
    formatVersion: 3,
    id: `web-export-${engine}`,
    name: 'Coleta da família',
    programmingLanguage: 'python',
    kind: 'classic',
    installedExtensions: [
      { id: engine, version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
    ],
  }
  let refusal: unknown = null
  let produced = false
  try {
    await exportProject(project as never, {})
    produced = true
  } catch (error) {
    refusal = error
  }
  report(
    ledger,
    'export-python-refused',
    'python',
    [
      produced ? 'um pacote foi gerado' : null,
      refusal instanceof Error && refusal.message === PYTHON_MULTIPLAYER_EXPORT_REFUSAL
        ? null
        : `recusa diferente: ${String(refusal)}`,
    ].filter((item): item is string => item !== null),
  )
  return {}
}

export async function verifyWebExport(
  engineId: EngineId,
  mode: MultiplayerMode,
): Promise<AdapterEvidence> {
  const ledger = new CheckLedger()
  ledger.pass('target-supported', 'registro')
  const python = MULTIPLAYER_ENGINE_LANGUAGES[engineId] === 'python'
  const artifactHashes = python
    ? await pythonChecks(engineId, ledger)
    : await javascriptChecks(engineId as FamilyEngine, mode, ledger)
  const expected: readonly CheckName[] = python ? WEB_EXPORT_PYTHON_CHECKS : WEB_EXPORT_JS_CHECKS
  const seen = new Set(ledger.list().map((check) => check.name))
  const missing = expected.filter((name) => !seen.has(name))
  ledger.expect(
    'checks-complete',
    'registro',
    missing.length === 0,
    () => `faltaram: ${missing.join(', ')}`,
  )
  const checks: AdapterCheck[] = ledger.list()
  return {
    engineId,
    mode,
    target: 'web-export',
    passed: checks.every((check) => check.passed),
    stateHashes: {},
    checks,
    artifactHashes,
    environment: 'bun-window-falsa',
    scope: 'local',
    adapter: 'export',
    pending: WEB_EXPORT_PENDING,
  }
}
