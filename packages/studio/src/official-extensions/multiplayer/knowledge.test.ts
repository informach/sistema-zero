import { describe, expect, test } from 'bun:test'
import type { EngineId } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import { SERVER_BLOCK_CATALOG } from '../../blockly/blockCatalog'
import { MULTIPLAYER_REFERENCE_INDEX } from '../../examples/serverExamples'
import { PYTHON_MULTIPLAYER_EXPORT_REFUSAL } from '../../export/exportProject'
import {
  PYTHON_MULTIPLAYER_CODECS,
  PYTHON_MULTIPLAYER_PALETTE,
} from '../../python/extensions/multiplayer/catalog'
import { SERVER_MECHANIC_DOCUMENTS } from '../serverKnowledge'
import {
  MULTIPLAYER_ENGINE_NAMES,
  MULTIPLAYER_SCREEN_PHRASES,
  multiplayerPromptContext,
} from './ai'
import { multiplayerBlocks } from './blocks'
import { labSupport } from './editorHost/labInputs'
import { playTogetherText } from './editorHost/playTogetherCopy'
import {
  getMultiplayerKnowledge,
  inferMultiplayerMode,
  MULTIPLAYER_ENGINE_SUPPORT,
  MULTIPLAYER_OFFICIAL_BLOCK_IDS,
  MULTIPLAYER_PROGRESSION,
  multiplayerEngineOf,
  multiplayerOfficialBlocks,
  nextMultiplayerStep,
} from './knowledge'
import { multiplayerManifest } from './manifest'
import { multiplayerRuntimeSource } from './runtime'
import { MULTIPLAYER_PALETTE } from './toolbox'

const ENGINES = Object.keys(MULTIPLAYER_ENGINE_NAMES) as EngineId[]
const languageOf = (engineId: EngineId) =>
  engineId.startsWith('python-') ? ('python' as const) : ('javascript' as const)

/** Texto que a criança lê ou que o Zappy repete para ela. */
const CHILD_FORBIDDEN = [/servidor/i, /\bpais\b/i]

function expectChildVocabulary(text: string, where: string) {
  for (const word of CHILD_FORBIDDEN) expect(word.test(text), `${where}: ${word}`).toBe(false)
}

describe('MP-52: o conhecimento do Multiplayer sai das fontes reais', () => {
  test('os rótulos são os da paleta (catálogo do servidor no JavaScript, títulos no Python)', () => {
    const catalog = new Map(
      SERVER_BLOCK_CATALOG.filter((entry) => entry.extension === 'multiplayer').map((entry) => [
        entry.type,
        entry.label,
      ]),
    )
    const javascript = multiplayerOfficialBlocks('javascript')
    expect(javascript.map((block) => block.id).sort()).toEqual([...catalog.keys()].sort())
    for (const block of javascript) expect(block.label, block.id).toBe(catalog.get(block.id)!)
    const titles = new Map(PYTHON_MULTIPLAYER_CODECS.map((codec) => [codec.id, codec.title]))
    const python = multiplayerOfficialBlocks('python')
    expect(python.length).toBe(
      PYTHON_MULTIPLAYER_PALETTE.flatMap((family) => family.sections.flatMap((s) => s.ids)).length,
    )
    for (const block of python) expect(block.label, block.id).toBe(titles.get(block.id)!)
    expect(MULTIPLAYER_OFFICIAL_BLOCK_IDS.size).toBe(javascript.length + python.length)
  })

  test('a ordem de aprender cobre cada bloco uma vez, nas duas linguagens, na ordem da paleta', () => {
    expect(MULTIPLAYER_PALETTE).toHaveLength(5)
    expect(PYTHON_MULTIPLAYER_PALETTE).toHaveLength(5)
    MULTIPLAYER_PALETTE.forEach((family, index) => {
      expect(family.name.endsWith(MULTIPLAYER_PROGRESSION[index]!.title)).toBe(true)
      expect<string>(PYTHON_MULTIPLAYER_PALETTE[index]!.name).toBe(
        MULTIPLAYER_PROGRESSION[index]!.title,
      )
    })
    for (const language of ['javascript', 'python'] as const) {
      const ids = multiplayerOfficialBlocks(language).map((block) => block.id)
      expect(new Set(ids).size, language).toBe(ids.length)
      for (const step of [0, 1, 2, 3, 4])
        expect(
          multiplayerOfficialBlocks(language).some((block) => block.step === step),
          `${language} ${step}`,
        ).toBe(true)
    }
    expect(MULTIPLAYER_PROGRESSION.at(-1)!.mode).toBe('hybrid')
  })

  test('onde cada motor roda é a decisão real das telas', () => {
    for (const engineId of ENGINES) {
      const support = MULTIPLAYER_ENGINE_SUPPORT[engineId]
      const language = languageOf(engineId)
      expect(support.language).toBe(language)
      const project = (kind: 'classic' | 'pro') => ({
        kind,
        programmingLanguage: language,
        installedExtensions: [{ id: engineId }, { id: 'multiplayer' }],
      })
      // A sala e o laboratório abrem o Clássico dos dez motores; o Pro sem as cópias é recusado.
      expect(labSupport(project('classic'))).toEqual({ ok: true, engineId })
      expect(labSupport(project('pro')).ok).toBe(false)
      expect(support.classicRoom).toBe(true)
      // MP-50: o Pro JavaScript abre a sala com as cópias do Estúdio (sem a árvore, o labSupport
      // acima recusa); desde a MP-44, também o Mundo 3D do Pro (a foto da árvore do Pro).
      expect(support.pro).toBe(language === 'python' ? 'no-room' : 'code-with-room')
      expect(support.webCopy).toBe(language === 'python' ? 'refused' : 'opens-published-game')
    }
    expect(MULTIPLAYER_SCREEN_PHRASES.pythonWebCopy).toBe(PYTHON_MULTIPLAYER_EXPORT_REFUSAL)
    expect<string>(MULTIPLAYER_SCREEN_PHRASES.guardianPermission).toBe(
      playTogetherText('problem.PARENT_PERMISSION_REQUIRED'),
    )
    expect(multiplayerRuntimeSource).toContain(MULTIPLAYER_SCREEN_PHRASES.previewStops)
  })

  test('os números da sala são os do contrato', () => {
    expect(MULTIPLAYER_LIMITS_V1.playersPerRoom).toBe(4)
    expect(MULTIPLAYER_LIMITS_V1.authorRooms).toBe(3)
    expect(multiplayerPromptContext).toContain('até 4 pessoas')
    expect(multiplayerPromptContext).toContain('no máximo 3 salas abertas')
    expect(multiplayerPromptContext).toContain('numerado de 1 a 4')
  })

  test('o manual do servidor é o mesmo texto dos fatos gerais', () => {
    const document = SERVER_MECHANIC_DOCUMENTS.find((item) => item.extension === 'multiplayer')
    expect(document?.content.endsWith(multiplayerPromptContext)).toBe(true)
  })
})

describe('MP-52: a seção de cada motor (revisão de amostra por motor)', () => {
  const CONCEPTS = [
    /a sala/,
    /jogador/,
    /autor/,
    /Quem abre a sala/,
    /3 salas/,
    /4 pessoas/,
    /Valor compartilhado/,
    /Regra/,
    /sua tela/,
    /Cooperação/,
    /Turnos/,
    /Ação e competição/,
    /prévia/,
    /Limites, no app Família/,
  ]

  for (const engineId of ENGINES) {
    test(`${MULTIPLAYER_ENGINE_NAMES[engineId]}: explica a sala, os três jeitos e só cita blocos oficiais`, () => {
      const language = languageOf(engineId)
      const section = getMultiplayerKnowledge({ engineId, language })
      for (const concept of CONCEPTS) expect(section.content, String(concept)).toMatch(concept)
      expectChildVocabulary(section.content, engineId)
      expect(section.content.length).toBeLessThan(9_000)
      expect(section.blocks.length).toBe(multiplayerOfficialBlocks(language).length)
      for (const block of section.blocks)
        expect(MULTIPLAYER_OFFICIAL_BLOCK_IDS.has(block.id)).toBe(true)
      // Todo nome de bloco entre aspas na seção é de um bloco oficial desta linguagem ou é uma
      // frase das telas (as citações das frases da plataforma).
      const labels = new Set(section.blocks.map((block) => block.label))
      const jeitos = section.content.split('## Jeitos de jogar neste motor')[1]!
      for (const quoted of jeitos.matchAll(/"([^"]+)"/g))
        expect(labels.has(quoted[1]!), quoted[1]).toBe(true)
      // Os três jeitos de jogar do motor, com o passo a passo dos exemplos de referência.
      const references = MULTIPLAYER_REFERENCE_INDEX.filter((entry) => entry.engineId === engineId)
      expect(references.filter((entry) => !entry.hybrid)).toHaveLength(3)
      for (const reference of references) {
        expect(section.content).toContain(reference.summary)
        expect(section.content).toContain(reference.steps[0]!)
        // Sem nome de exemplo: a galeria é só da equipe.
        expect(section.content).not.toContain(reference.name)
      }
      expect(section.content.includes('Misturar')).toBe(references.some((entry) => entry.hybrid))
      expect(section.content).toContain(
        language === 'python' ? 'Cópia web: "A cópia web de um jogo Python' : 'não joga online',
      )
      // MP-49: o pacote local do Python, só no Clássico.
      expect(section.content.includes('LEIA-ME do pacote')).toBe(language === 'python')
    })
  }

  test('com a paleta da criança, só os blocos que ela tem; sem nenhum, a ideia sem bloco', () => {
    const nothing = getMultiplayerKnowledge({
      engineId: 'game-2d',
      language: 'javascript',
      capabilities: { allowedBlockIds: [] },
    })
    expect(nothing.blocks).toEqual([])
    expect(nothing.content).toContain('ainda não estão na paleta desta conta')
    expect(nothing.content).not.toContain('"Passar a vez para o jogador"')
    const first = getMultiplayerKnowledge({
      engineId: 'python-pgzero',
      language: 'python',
      capabilities: { allowedBlockIds: ['sz_py_multiplayer_my_player', 'sz_inventado'] },
    })
    expect(first.blocks.map((block) => block.id)).toEqual(['sz_py_multiplayer_my_player'])
    expect(first.content).toContain('Blocos: "meu jogador".')
    expect(first.content).not.toContain('sz_inventado')
  })

  test('o Pro não recebe blocos e sabe quando abre a sala (MP-50)', () => {
    const pro = getMultiplayerKnowledge({
      engineId: 'game-3d',
      language: 'javascript',
      capabilities: { kind: 'pro' },
    })
    expect(pro.blocks).toEqual([])
    expect(pro.content).toContain('"mp"')
    expect(pro.content).toContain('As quatro telas e a sala abrem o jogo Pro')
    expect(pro.content).not.toContain('ainda não abre sala')
    expect(pro.content).not.toContain('Ordem para aprender')
    const world = getMultiplayerKnowledge({
      engineId: 'world-3d',
      language: 'javascript',
      capabilities: { kind: 'pro' },
    })
    // MP-44: o Mundo 3D do Pro abre a sala como os outros motores JavaScript.
    expect(world.content).toContain('As quatro telas e a sala abrem o jogo Pro')
    expect(world.content).not.toContain('ainda não abre sala')
    const python = getMultiplayerKnowledge({
      engineId: 'python-turtle',
      language: 'python',
      capabilities: { kind: 'pro' },
    })
    expect(python.content).not.toContain('"mp"')
    expect(python.content).toContain('Um projeto Pro ainda não abre sala')
  })

  test('o jeito do projeto e o próximo passo saem dos blocos usados, inclusive ação e turnos', () => {
    expect(inferMultiplayerMode([])).toBeNull()
    expect(inferMultiplayerMode(['multiplayer_declare_winner'])).toBe('competitive-action')
    expect(inferMultiplayerMode(['sz_py_multiplayer_rules_pass_turn'])).toBe('turn-based')
    expect(
      inferMultiplayerMode(['multiplayer_define_objective', 'multiplayer_confirm_point']),
    ).toBe('hybrid')
    expect(nextMultiplayerStep('javascript', [])).toBe(0)
    expect(nextMultiplayerStep('javascript', ['multiplayer_my_player'])).toBe(1)
    const all = multiplayerOfficialBlocks('python').map((block) => block.id)
    expect(nextMultiplayerStep('python', all)).toBeNull()
    const action = getMultiplayerKnowledge({
      engineId: 'python-raylib-3d',
      language: 'python',
      capabilities: {
        usedBlockIds: ['sz_py_multiplayer_my_player', 'sz_py_multiplayer_rules_confirm_point'],
      },
    })
    expect(action.mode).toBe('competitive-action')
    expect(action.content).toContain('Ação e competição (o jeito deste projeto)')
    // O jeito do projeto vem primeiro em "Jeitos de jogar".
    const jeitos = action.content.split('## Jeitos de jogar neste motor')[1]!
    expect(jeitos.trimStart().startsWith('- Ação e competição')).toBe(true)
    expect(action.content).toContain('Próximo passo deste projeto: 2. Mundo compartilhado.')
  })

  test('o motor do projeto sai das extensões instaladas', () => {
    expect(multiplayerEngineOf(['world-3d', 'multiplayer'])).toBe('world-3d')
    expect(multiplayerEngineOf(['multiplayer', 'python-pygame'])).toBe('python-pygame')
    expect(multiplayerEngineOf(['game-2d'])).toBeNull()
    expect(multiplayerEngineOf(['multiplayer', 'cena-viva'])).toBeNull()
  })
})

describe('MP-52: a ajuda da paleta fala "a sala", nunca "servidor"', () => {
  test('dicas dos blocos, nomes das seções, escolhas e manual da extensão', () => {
    for (const block of multiplayerBlocks) {
      if (typeof block.tooltip === 'string') expectChildVocabulary(block.tooltip, block.type)
      for (const arg of [...(block.args0 ?? []), ...(block.args1 ?? [])] as { options?: unknown }[])
        if (Array.isArray(arg.options))
          for (const [label] of arg.options as [unknown, string][])
            if (typeof label === 'string') expectChildVocabulary(label, block.type)
    }
    for (const family of MULTIPLAYER_PALETTE)
      for (const section of family.sections) expectChildVocabulary(section.name, family.name)
    for (const codec of PYTHON_MULTIPLAYER_CODECS) {
      expectChildVocabulary(codec.help, codec.id)
      expectChildVocabulary(codec.title, codec.id)
    }
    expectChildVocabulary(multiplayerManifest.description, 'description')
    expectChildVocabulary(multiplayerManifest.docs ?? '', 'docs')
    expectChildVocabulary(multiplayerPromptContext, 'manual')
  })
})
