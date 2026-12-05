import { expect, test } from 'bun:test'
import { createEmptyProject } from '../core/project'
import { findExtension } from '../official-extensions'
import { parseProjectFilesFromParts } from '../parsers'
import { changePythonExtension, pythonExtensionCodeCheck } from '../python/extensions/operations'
import { resolveJavaScriptClassicExtensions } from '../runtime/javascript/classicDocument'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { createProjectStore } from '../state/projectStore'
import { sanitizeImportedExtensions } from '../state/projectValidation'
import { findExtensionConflict } from './compatibility'
import { lifecycleContractForExtensions } from './lifecycle'
import { multiplayerRemovalNeedsReview } from './multiplayerReferences'

test('importação conflitante não escolhe um motor nem altera a declaração original', () => {
  const source = [
    { id: 'game-2d', version: '2.1.0', installedAt: 1 },
    { id: 'game-3d', version: '0.33.0', installedAt: 2 },
  ]
  const before = structuredClone(source)
  expect(() => sanitizeImportedExtensions(source)).toThrow('extensão principal')
  expect(source).toEqual(before)
})

test('extensão indisponível não desaparece para fazer o arquivo abrir', () => {
  const source = [{ id: 'future-extension', version: '1.0.0', installedAt: 1 }]
  expect(() => sanitizeImportedExtensions(source)).toThrow('preservado')
  expect(source).toHaveLength(1)
})

test('importação preserva a declaração do Multiplayer sem conceder rede ao projeto', () => {
  // MP-29: o complemento existe no catálogo (oculto na loja). Abrir o arquivo guarda a
  // declaração como veio; a execução online continua dependendo de autorização (MP-26).
  const source = [
    { id: 'game-2d', version: '2.1.0', installedAt: 1 },
    { id: 'multiplayer', version: '0.1.0', installedAt: 2 },
  ]
  const before = structuredClone(source)
  const imported = sanitizeImportedExtensions(source)
  expect(imported).toEqual(source)
  expect(source).toEqual(before)
  expect(findExtension('multiplayer')?.manifest.permissions).not.toContain('network')
  // Sem motor, a composição continua recusada e o arquivo, preservado.
  expect(() =>
    sanitizeImportedExtensions([{ id: 'multiplayer', version: '1.0.0', installedAt: 1 }]),
  ).toThrow('preservado')
})

test('lifecycle complementar não disputa o palco nem se apresenta como core', () => {
  const lifecycle = lifecycleContractForExtensions([
    { extensionId: 'game-2d' },
    { extensionId: 'multiplayer' },
  ])
  expect(lifecycle.target).toBe('game-2d')
  expect(lifecycle.companions).toEqual([
    {
      target: 'multiplayer',
      extensionId: 'multiplayer',
      globalName: 'SZMultiplayer',
      attachMethod: 'attachRun',
    },
  ])
})

test('runtime recusa complemento sem principal e duplicações', () => {
  expect(() => lifecycleContractForExtensions([{ extensionId: 'multiplayer' }])).toThrow()
  expect(() =>
    lifecycleContractForExtensions([
      { extensionId: 'game-2d' },
      { extensionId: 'multiplayer' },
      { extensionId: 'multiplayer' },
    ]),
  ).toThrow()
})

test('o Mundo 3D declara o contexto descartável (MP-38) e recebe o Multiplayer como complemento', () => {
  const solo = lifecycleContractForExtensions([{ extensionId: 'world-3d' }])
  expect(solo.managedProjectRun).toBe(true)
  // O reinício individual continua o leve do motor: o descritor não troca o método.
  expect(solo.restartMethod).toBe('restart')
  expect(solo.companions).toBeUndefined()
  const shared = lifecycleContractForExtensions([
    { extensionId: 'world-3d' },
    { extensionId: 'multiplayer' },
  ])
  expect(shared.companions?.map((companion) => companion.globalName)).toEqual(['SZMultiplayer'])
})

test('metadados que omitem conflitos não autorizam duas principais', () => {
  expect(
    findExtensionConflict({ id: 'game-2d', conflictsWith: [] }, [
      { id: 'game-3d', conflictsWith: [] },
    ]),
  ).toBe('game-3d')
  expect(
    findExtensionConflict({ id: 'multiplayer', conflictsWith: [] }, [
      { id: 'game-2d', conflictsWith: [] },
    ]),
  ).toBeUndefined()
})

test('store recusa instalação conflitante e versão indisponível antes de alterar o projeto', () => {
  const store = createProjectStore()
  store.getState().setProject(createEmptyProject('composicao', 'Meu jogo'))
  const primary = findExtension('game-2d')
  if (!primary) throw new Error('Catálogo sem Jogo 2D')
  store.getState().installExtension(primary.manifest.id, primary.manifest.version)
  const before = store.getState().project
  expect(() => store.getState().installExtension('game-3d', '0.33.0')).toThrow('principal')
  expect(() => store.getState().installExtension('multiplayer', '99.0.0')).toThrow('preservado')
  expect(store.getState().project).toBe(before)
})

test('não deixa Multiplayer órfão nem apaga blocos em uso para desinstalar', () => {
  const store = createProjectStore()
  const project = {
    ...createEmptyProject('remocao', 'Meu jogo'),
    installedExtensions: [
      { id: 'game-2d', version: '2.1.0', installedAt: 1 },
      { id: 'multiplayer', version: '0.1.0', installedAt: 2 },
    ],
    blocksState: { blocks: { blocks: [{ type: 'multiplayer_join', id: 'sala' }] } },
  }
  store.getState().setProject(project)
  expect(() => store.getState().removeExtension('game-2d')).toThrow('principal')
  expect(() => store.getState().removeExtension('multiplayer')).toThrow('referências')
  expect(store.getState().project).toBe(project)
  store.getState().setProject({ ...project, blocksState: null })
  store.getState().removeExtension('multiplayer')
  expect(store.getState().project?.installedExtensions.map((item) => item.id)).toEqual(['game-2d'])
})

test('referências em sombras também impedem remoção', () => {
  const project = createEmptyProject('referencias', 'Meu jogo')
  expect(multiplayerRemovalNeedsReview(project)).toBe(false)
  expect(
    multiplayerRemovalNeedsReview({
      ...project,
      blocksState: {
        blocks: {
          blocks: [
            {
              type: 'controls_if',
              inputs: {
                IF0: { shadow: { type: 'multiplayer_connected' } },
              },
            },
          ],
        },
      },
    }),
  ).toBe(true)
  expect(pythonExtensionCodeCheck([], { id: 'multiplayer' }, 'remove')).toBe('multiplayer')
})

test('referência indireta e código avançado não são confundidos com extensão sem uso', () => {
  const project = createEmptyProject('fonte', 'Meu jogo')
  const indirect = parseProjectFilesFromParts({
    html: [],
    cssSource: '',
    jsSource: 'const rede = SZMultiplayer; rede.playerNumber();',
  }).ir
  expect(multiplayerRemovalNeedsReview({ ...project, ir: indirect })).toBe(true)
  const advanced = {
    ...project.ir!,
    version: 2 as const,
    html: [],
    css: [],
    extensions: [],
    behavior: {
      start: [
        { type: 'rawJS' as const, code: 'window[chave].sendAction();', advanced: true as const },
      ],
      events: [],
      loops: [],
    },
  }
  expect(multiplayerRemovalNeedsReview({ ...project, ir: advanced })).toBe(true)
  expect(
    multiplayerRemovalNeedsReview({
      ...project,
      extraFiles: [
        { name: 'rede.js', language: 'javascript', content: 'window[chave].sendAction();' },
      ],
    }),
  ).toBe(true)
  const commentOnly = parseProjectFilesFromParts({
    html: [],
    cssSource: '',
    jsSource: '// SZMultiplayer',
  }).ir
  expect(multiplayerRemovalNeedsReview({ ...project, ir: commentOnly })).toBe(false)
})

test('remoção Python não deixa complemento órfão nem muda a fonte', async () => {
  const source = documentFixture('python', 'classic')
  if (source.programmingLanguage !== 'python' || source.kind !== 'classic')
    throw new Error('Fixture não é Python clássico')
  const project = {
    ...source,
    assets: [],
    installedExtensions: [
      { id: 'python-turtle', version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
    ],
  }
  const before = structuredClone(project)
  const store = createProjectStore()
  store.getState().setProject(project)
  await expect(
    changePythonExtension({
      store,
      expected: project,
      policy: () => ({ environment: null }),
      extension: { id: 'python-turtle', version: '1.0.0' },
      action: 'remove',
    }),
  ).rejects.toThrow('principal')
  expect(store.getState().project).toBe(project)
  expect(project).toEqual(before)
})

test('player e exportação recusam catálogo inválido em vez de executar uma parte', () => {
  expect(() => resolveJavaScriptClassicExtensions(['game-2d', 'game-3d'])).toThrow('principal')
  expect(() => resolveJavaScriptClassicExtensions(['game-2d', 'desconhecida'])).toThrow()
  expect(() => resolveJavaScriptClassicExtensions(['multiplayer'])).toThrow()
  const companion = resolveJavaScriptClassicExtensions(['game-2d', 'multiplayer'])
  expect(companion.extensions.map((ext) => ext.manifest.id)).toEqual(['game-2d', 'multiplayer'])
  expect(companion.installedPermissions).not.toContain('network')
  const individual = resolveJavaScriptClassicExtensions(['game-2d'])
  expect(individual.extensions.map((ext) => ext.manifest.id)).toEqual(['game-2d'])
  expect(individual.installedPermissions).not.toContain('network')
})
