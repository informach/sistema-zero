import { describe, expect, test } from 'bun:test'
import { cenaVivaExpansionProject } from '../../../e2e/fixtures/cena-viva-expansion/project'
import type { LearningProfile } from '../../core/levels'
import { buildClassicFileMap } from '../../export/fileMap'
import { identityMinifiers } from '../../export/minify'
import { normalizeSZIR } from '../../ir'
import { programmingChildBodyEntries } from '../../ir/programmingExecution'
import { cenaVivaBlocks } from '../../official-extensions/cena-viva/blocks'
import { cenaVivaExamples } from '../../official-extensions/cena-viva/examples'
import {
  cenaRegularCategory,
  exploradorToolbox,
  faiscaToolbox,
} from '../../official-extensions/cena-viva/faisca'
import { isCenaCommand, isCenaScene } from '../../official-extensions/cena-viva/ir'
import { cenaVivaManifest } from '../../official-extensions/cena-viva/manifest'
import { buildProjectFromIR } from '../../projects/projectFromIR'
import {
  collectUnknownBlockTypes,
  sanitizeImportedProjectSnapshot,
  sanitizeStoredProject,
} from '../../state/projectValidation'
import { SERVER_BLOCK_CATALOG } from '../blockCatalog'
import { requiredExtensionsForBlockState } from '../blockClipboard'
import { evaluateStudioProjectStructure, projectCheckAuthoring } from '../projectCheckAuthoring'
import { buildCoreToolbox, isPaletteBlockAllowed } from '../toolbox'

const NEW_TYPES = [
  'sz_frame_cv_sinal',
  'sz_cv_se',
  'sz_cv_repetir_ate',
  'sz_cv_iniciar_estrelas',
  'sz_cv_acrescentar_estrelas',
  'sz_cv_retirar_estrelas',
  'sz_cv_reiniciar_estrelas',
  'sz_cv_enviar_sinal',
] as const

function cenaTypes(contents: readonly unknown[]): string[] {
  return [
    ...new Set(
      contents.flatMap((value) => {
        const entry = value as { kind?: string; type?: string; contents?: readonly unknown[] }
        if (entry.contents) return cenaTypes(entry.contents)
        return entry.kind === 'block' && entry.type && /^(sz_cv_|sz_frame_cv_)/.test(entry.type)
          ? [entry.type]
          : []
      }),
    ),
  ].sort()
}

describe('Cena Viva ampliada nos consumidores do Estúdio', () => {
  test('catálogo do servidor expõe os novos encaixes e escolhas fechadas do editor', () => {
    const entries = SERVER_BLOCK_CATALOG.filter((entry) => entry.extension === 'cena-viva')
    expect(entries).toHaveLength(32)
    expect(entries.map((entry) => entry.type).sort()).toEqual(
      cenaVivaBlocks.map((block) => block.type).sort(),
    )
    for (const type of NEW_TYPES) {
      const entry = entries.find((candidate) => candidate.type === type)
      expect(entry?.level).toBe('iniciante-2d')
      expect(entry?.parameters.every((parameter) => !parameter.textual)).toBe(true)
    }
    for (const type of ['sz_cv_se', 'sz_cv_repetir_ate']) {
      const entry = entries.find((candidate) => candidate.type === type)!
      expect(entry.connections.children).toEqual([
        { name: 'FAZER', kind: 'statement', checks: ['CVCommand'] },
      ])
      expect(
        entry.parameters
          .find((parameter) => parameter.name === 'COND')
          ?.options?.map(([, value]) => value),
      ).toEqual([
        'luz-acesa',
        'luz-apagada',
        'estrelas-0',
        'estrelas-1',
        'estrelas-2',
        'estrelas-3',
      ])
    }
    for (const type of ['sz_frame_cv_sinal', 'sz_cv_enviar_sinal']) {
      const entry = entries.find((candidate) => candidate.type === type)!
      expect(
        entry.parameters
          .find((parameter) => parameter.name === 'SINAL')
          ?.options?.map(([, value]) => value),
      ).toEqual(['sol', 'lua', 'coracao'])
    }
  })

  test('Faísca e Explorador só oferecem os incrementos autorizados pelo repertório do host', () => {
    const original = ['sz_frame_cv_comecar', 'sz_cv_pular']
    const expanded = [...original, ...NEW_TYPES]
    const offers = (profile: LearningProfile) => [
      cenaTypes(
        faiscaToolbox('pronta:gato', {
          allowed: (type) => isPaletteBlockAllowed(type, profile),
        }).contents,
      ),
      cenaTypes(buildCoreToolbox([cenaRegularCategory()], profile, ['cena-viva']).contents),
    ]
    for (const offered of offers({ level: 'iniciante-2d', allowBlocks: original }))
      expect(offered).toEqual([...original].sort())
    for (const offered of offers({ level: 'iniciante-2d', allowBlocks: expanded }))
      expect(offered).toEqual([...expanded].sort())
    for (const offered of offers({
      level: 'iniciante-2d',
      allowBlocks: expanded,
      grantedBlockIds: original,
    }))
      expect(offered).toEqual([...original].sort())
    for (const offered of offers({
      level: 'iniciante-2d',
      allowBlocks: expanded,
      grantedBlockIds: [],
    }))
      expect(offered).toEqual([])
    // Retomar um programa conserva a oferta de edição dos blocos que ele já contém.
    for (const offered of offers({
      level: 'iniciante-2d',
      allowBlocks: original,
      currentBlockTypes: ['sz_cv_se'],
    }))
      expect(offered).toEqual([...original, 'sz_cv_se'].sort())
  })

  test('Explorador: as gavetas ficam direto na coluna e no mesmo lugar depois do primeiro bloco', () => {
    const blocos = ['sz_frame_cv_comecar', 'sz_cv_andar', 'sz_cv_som']
    const paleta = (
      profile: Partial<LearningProfile>,
      ids: Parameters<typeof buildCoreToolbox>[2] = ['cena-viva'],
    ) =>
      exploradorToolbox(
        buildCoreToolbox(
          [cenaRegularCategory({ gavetas: true })],
          { level: 'iniciante-2d', ...profile },
          ids,
        ),
      )
    const nomes = (toolbox: ReturnType<typeof paleta>) =>
      toolbox.contents.map((item) => ('name' in item ? item.name : item.kind))
    expect(nomes(paleta({ allowBlocks: blocos }))).toEqual(['Quando', 'Mover', 'Som'])
    // Com blocos na mesa e o histórico de ferramentas, nada entra em cima nem muda de lugar.
    expect(
      paleta({ allowBlocks: blocos, projectTools: blocos, currentBlockTypes: blocos }),
    ).toEqual(paleta({ allowBlocks: blocos }))
    // Quem ganhou outros blocos os vê embaixo das gavetas, com as Áreas de que eles precisam.
    const comOutros = nomes(paleta({ grantedBlockIds: [...blocos, 'sz_js_repeat'] }))
    expect(comOutros.slice(0, 4)).toEqual(['Quando', 'Mover', 'Som', '🗂️ Áreas do projeto'])
    expect(comOutros.length).toBeGreaterThan(4)
    expect(comOutros).not.toContain('Cena Viva')
    // Sem nenhum bloco da Cena Viva liberado, a paleta comum fica como está.
    const semCena = buildCoreToolbox([], { level: 'iniciante-2d' }, [])
    expect(exploradorToolbox(semCena)).toBe(semCena)
  })

  for (const palco of ['2d', '3d'] as const) {
    test(`${palco}: o aplicativo novo reabre um projeto da extensão 0.1.0 sem migrar seu conteúdo`, () => {
      const example = cenaVivaExamples.find((entry) => entry.name === 'Dança dos sinos')!
      const ir = normalizeSZIR(structuredClone(example.ir))
      const scene = ir.behavior.start.find(isCenaScene)!
      scene.stage.palco = palco
      scene.stage.elenco[0]!.auto = true
      const original = buildProjectFromIR(`Projeto antigo ${palco}`, ir)
      original.installedExtensions = original.installedExtensions.map((usage) => ({
        ...usage,
        version: '0.1.0',
      }))
      const payload = JSON.parse(JSON.stringify(original))
      expect(cenaVivaManifest.version).toBe('0.2.0')
      expect(collectUnknownBlockTypes(payload.blocksState, original.installedExtensions)).toEqual(
        [],
      )
      const reopened = sanitizeStoredProject(payload)
      expect(reopened).not.toBeNull()
      expect(reopened?.id).toBe(original.id)
      const imported = sanitizeImportedProjectSnapshot(payload).project
      for (const project of [reopened!, imported]) {
        expect(project.installedExtensions[0]?.version).toBe('0.1.0')
        expect(project.files).toEqual(original.files)
        expect(project.ir).toEqual(original.ir)
        expect(project.blocksState).toEqual(original.blocksState)
        expect(JSON.stringify(project.blocksState)).toContain('"auto":true')
      }
      expect(payload).toEqual(original)
    })

    test(`${palco}: importar preserva todos os blocos, corpos, ids, palco e código`, () => {
      const original = cenaVivaExpansionProject(palco)
      const payload = JSON.parse(JSON.stringify(original))
      expect(collectUnknownBlockTypes(payload.blocksState, original.installedExtensions)).toEqual(
        [],
      )
      const imported = sanitizeImportedProjectSnapshot(payload)
      expect(imported.warnings).toEqual([])
      expect(imported.project.id).not.toBe(original.id)
      expect(imported.project.blocksState).toEqual(original.blocksState)
      expect(imported.project.ir).toEqual(original.ir)
      expect(imported.project.files).toEqual(original.files)
      expect(payload).toEqual(original)
      expect(collectUnknownBlockTypes(payload.blocksState, [])).toEqual(
        expect.arrayContaining([...NEW_TYPES]),
      )
      // O novo sinal não abre uma via para instalar Cena Viva colando em outro motor.
      expect(requiredExtensionsForBlockState({ type: 'sz_frame_cv_sinal' })).toEqual([])
      expect(() =>
        sanitizeImportedProjectSnapshot({ ...payload, installedExtensions: [] }),
      ).toThrow()
    })

    test(`${palco}: publicar conserva o código e seleciona o runtime do palco`, async () => {
      const project = cenaVivaExpansionProject(palco)
      const { files, warnings } = await buildClassicFileMap(project, identityMinifiers)
      expect(warnings).toEqual(
        palco === '3d'
          ? [expect.stringContaining('primeira abertura deste projeto 3D precisa de internet')]
          : [],
      )
      expect(files['public/script.js']).toBe(project.files['script.js'])
      const runtime = String(files['public/sz-ext/cena-viva.js'])
      expect(runtime).toContain('iniciarEstrelas')
      expect(runtime).toContain('repetirAte')
      expect(runtime).toContain('enviarSinal')
      expect(runtime.includes("import * as THREE from 'three'")).toBe(palco === '3d')
      expect(String(files['public/index.html'])).toContain('sz-ext/cena-viva.js')
    })
  }

  test('objetivos reais distinguem o sinal escolhido e os comandos dentro dos novos corpos', () => {
    const project = cenaVivaExpansionProject('2d')
    const workspace = { kind: 'studio', initialProject: project }
    const rules = [
      { type: 'usesBlock', blockType: 'sz_cv_esperar', withinBlock: 'sz_cv_repetir_ate' },
      { type: 'usesBlock', blockType: 'sz_cv_enviar_sinal', withinBlock: 'sz_cv_se' },
      { type: 'usesBlock', blockType: 'sz_frame_cv_sinal', fields: { SINAL: 'sol' } },
      { type: 'usesBlock', blockType: 'sz_cv_se', fields: { COND: 'estrelas-2' } },
    ] as const
    for (const rule of rules) {
      expect(projectCheckAuthoring(workspace).issues(rule)).toEqual([])
      expect(evaluateStudioProjectStructure(rule, project)).toBe(true)
      expect(evaluateStudioProjectStructure(rule, { ...project, blocksState: null })).toBe(false)
    }
    expect(
      evaluateStudioProjectStructure(
        { type: 'usesBlock', blockType: 'sz_frame_cv_sinal', fields: { SINAL: 'coracao' } },
        project,
      ),
    ).toBe(false)
    expect(
      evaluateStudioProjectStructure(
        { type: 'usesBlock', blockType: 'sz_cv_retirar_estrelas', withinBlock: 'sz_cv_se' },
        project,
      ),
    ).toBe(false)
    expect(
      projectCheckAuthoring({ kind: 'studio', initialProject: {} }).issues(rules[0]).length,
    ).toBeGreaterThan(0)
  })

  test('análise de execução encontra os corpos novos sem transformá-los em eventos', () => {
    const project = cenaVivaExpansionProject('2d')
    const ir = normalizeSZIR(project.ir!)
    const scene = ir.behavior.start.find(isCenaScene)!
    expect(scene).toBeDefined()
    const scripts = programmingChildBodyEntries(scene)
    expect(scripts).toHaveLength(7)
    expect(scripts.every((entry) => entry.execution === 'deferred-callback')).toBe(true)
    const controls = scripts
      .flatMap((entry) => entry.body)
      .filter(isCenaCommand)
      .filter((command) => command.method === 'se' || command.method === 'repetirAte')
    expect(controls).toHaveLength(3)
    for (const command of controls) {
      const bodies = programmingChildBodyEntries(command)
      expect(bodies).toHaveLength(1)
      expect(bodies[0]).toMatchObject({
        path: ['body'],
        timing: 'immediate',
        execution: 'sync-callback',
        body: command.body,
      })
    }
  })
})
