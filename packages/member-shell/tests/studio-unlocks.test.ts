import { describe, expect, test } from 'bun:test'
import { AGE_BAND_DEFAULT_CAPABILITIES } from '@sistemazero/core/age-bands'
import { JOURNEY_LEVEL_SLUGS } from '@sistemazero/core/journey'
import { STUDIO_ESSENTIAL_PACKAGES } from '@sistemazero/studio/essential-packages'
import { isBlockTypeAllowed } from '../../studio/src/core/levels'
import {
  canShowJavaScriptCreation,
  canShowPythonCreation,
  canShowPythonCreationForTools,
  drawerSnapshotsForBlocks,
  drawersForBlocks,
  extensionsForBlocks,
  groupDrawersByFamily,
  studioTierFromTools,
} from '../src/server/studio-unlocks'
import {
  journeyRankToolsFixture,
  learnerToolsFixture,
  staffToolsFixture,
} from './fixtures/learner-tools'
import { resolveStudioTier as legacyStudioTier } from './fixtures/legacy-studio-tier'

test('extensões instaláveis vêm da união faixa/curso; Programação não inventa extensão', () => {
  const tools = learnerToolsFixture(['studio'], { band: 'construtor' })
  const pack = STUDIO_ESSENTIAL_PACKAGES.construtor
  const essentials = studioTierFromTools(tools, pack.blocks)
  expect(essentials.allowedExtensions).toEqual(['game-2d'])
  expect(essentials.initialExtensions).toEqual([])
  const courseAndBand = studioTierFromTools(tools, [...pack.blocks, 'sz_gk_setup'])
  expect(new Set(courseAndBand.allowedExtensions)).toEqual(new Set(['game-2d', 'game-2d-advanced']))
  expect(courseAndBand.allowBlocks).toEqual([...pack.blocks, 'sz_gk_setup'])
  expect(courseAndBand.initialExtensions).toEqual([])
  expect(studioTierFromTools(tools, ['sz_js_if_else', 'sz_val_number']).allowedExtensions).toEqual(
    [],
  )
  expect(studioTierFromTools(tools, []).allowedExtensions).toEqual([])
})

test('JavaScript creation requires known JavaScript achievements, independently of Python', () => {
  for (const blocks of [[], ['sz_py_pass'], ['sz_js_unknown']])
    expect(canShowJavaScriptCreation('member', blocks)).toBe(false)
  for (const blocks of [['sz_js_array_push'], ['sz_py_pass', 'sz_html_ul']])
    expect(canShowJavaScriptCreation('member', blocks)).toBe(true)
  for (const role of ['staff', 'admin', 'superadmin'])
    expect(canShowJavaScriptCreation(role, [])).toBe(false)
})

describe('Python creation offer follows earned language', () => {
  test('does not offer Python for absent, JavaScript-only or unknown grants', () => {
    for (const blocks of [
      [],
      ['sz_js_array_push'],
      ['sz_py_unknown'],
      ['sz_js_array_push', 'sz_py_unknown'],
    ])
      expect(canShowPythonCreation('member', blocks)).toBe(false)
  })

  test('offers Python for a known earned Python block', () => {
    for (const blocks of [['sz_py_print'], ['sz_js_array_push', 'sz_py_print']])
      expect(canShowPythonCreation('member', blocks)).toBe(true)
  })

  test('staff needs the same earned language as an ordinary paid learner', () => {
    for (const role of ['admin', 'superadmin', 'staff'])
      expect(canShowPythonCreation(role, [])).toBe(false)
    for (const role of [undefined, '', 'member', 'god', 'ADMIN'])
      expect(canShowPythonCreation(role, [])).toBe(false)
  })
})

describe('canShowPythonCreationForTools: a prévia da equipe pelo catálogo do Members', () => {
  test('o catálogo inteiro (a prévia da equipe) oferece Python sem conquista', () => {
    expect(canShowPythonCreationForTools(staffToolsFixture(), [])).toBe(true)
  })
  test('quem aprende (`earned`) precisa da conquista Python, qualquer que seja o papel', () => {
    const tools = learnerToolsFixture(['studio', 'bridge', 'pro'])
    expect(canShowPythonCreationForTools(tools, [])).toBe(false)
    expect(canShowPythonCreationForTools(tools, ['sz_js_array_push'])).toBe(false)
    expect(canShowPythonCreationForTools(tools, ['sz_py_print'])).toBe(true)
  })
})

describe('studioTierFromTools: the Studio modes come from the band tools', () => {
  test('tools govern the modes independently of rank, without granting curriculum blocks', () => {
    const tools = learnerToolsFixture(['studio', 'bridge', 'pro'])
    const tier = studioTierFromTools(tools, [
      'sz_g2d_create_ship',
      'sz_g2d_create_ship',
      'removed-id',
    ])
    expect(tier).toMatchObject({
      freeStudio: true,
      pro: true,
      bridge: true,
      hasPalette: true,
      allowBlocks: ['sz_g2d_create_ship'],
      allowedExtensions: ['game-2d'],
      initialExtensions: [],
    })
    expect(tier.allowedModes).toEqual(['blocks', 'bridge'])
    expect(
      studioTierFromTools(learnerToolsFixture([], { band: 'realizador' }), ['sz_g2d_create_ship']),
    ).toMatchObject({ freeStudio: false, pro: false, bridge: false })
    expect(studioTierFromTools(tools, ['removed-id'])).toMatchObject({
      hasPalette: false,
      allowBlocks: [],
    })
  })

  test('Ponte and Pro require the Studio', () => {
    const tier = studioTierFromTools(learnerToolsFixture(['bridge', 'pro', 'ai']), [
      'sz_g2d_create_ship',
    ])
    expect(tier).toMatchObject({
      freeStudio: false,
      bridge: false,
      pro: false,
      canCreateProProject: false,
      canPromoteToPro: false,
    })
    expect(tier.allowedModes).toEqual(['blocks'])
    expect(studioTierFromTools(learnerToolsFixture(['studio', 'pro']), []).allowedModes).toEqual([
      'blocks',
    ])
  })

  test('Jogo de Treino segue a regra dos cursos: aparece com bloco ganho, some sem ele, equipe vê', () => {
    const learner = learnerToolsFixture(['studio'])
    expect(
      [
        ...(studioTierFromTools(learner, ['sz_jt_answer', 'sz_g2d_create_ship'])
          .allowedExtensions ?? []),
      ].sort(),
    ).toEqual(['game-2d', 'jogo-de-treino'])
    expect(studioTierFromTools(learner, ['sz_g2d_create_ship']).allowedExtensions).not.toContain(
      'jogo-de-treino',
    )
    expect(studioTierFromTools(staffToolsFixture(), []).allowedExtensions).toContain(
      'jogo-de-treino',
    )
  })

  test('Cena Viva (C7b-a): inicial e no jeito da faixa só na Faísca e na Explorador, liberada pelos blocos', () => {
    const blocks = ['sz_frame_cv_comecar', 'sz_cv_andar', 'sz_g2d_create_ship']
    const faisca = studioTierFromTools(learnerToolsFixture(['studio'], { band: 'faisca' }), blocks)
    expect(faisca).toMatchObject({
      freeStudio: true,
      hasPalette: true,
      cenaViva: 'faisca',
      cenaVivaOtherGames: true,
      initialExtensions: ['cena-viva'],
    })
    // "Outro jogo" na Faísca: só com blocos de outros jogos (do núcleo, de outra extensão, Python).
    const only = (extra: string[]) =>
      studioTierFromTools(learnerToolsFixture(['studio'], { band: 'faisca' }), [
        'sz_frame_cv_comecar',
        'sz_cv_andar',
        ...extra,
      ]).cenaVivaOtherGames
    expect(only([])).toBe(false)
    expect(only(['sz_js_array_push'])).toBe(true)
    expect(only(['sz_py_print'])).toBe(true)
    expect([...faisca.allowedExtensions].sort()).toEqual(['cena-viva', 'game-2d'])
    // Os modos seguem as ferramentas: o "só Blocos" vale no editor de um projeto da Cena Viva.
    expect(
      studioTierFromTools(learnerToolsFixture(['studio', 'bridge'], { band: 'faisca' }), blocks)
        .allowedModes,
    ).toEqual(['blocks', 'bridge'])
    expect(
      studioTierFromTools(learnerToolsFixture(['studio'], { band: 'explorador' }), blocks),
    ).toMatchObject({ cenaViva: 'explorador', initialExtensions: ['cena-viva'] })
    // Construtor em diante: a Cena Viva fica na lista (ganhou os blocos), mas não é a inicial.
    for (const band of ['construtor', 'inventor', 'realizador'] as const) {
      const tier = studioTierFromTools(learnerToolsFixture(['studio'], { band }), blocks)
      expect(tier.allowedExtensions).toContain('cena-viva')
      expect(tier.initialExtensions).toEqual([])
      expect(tier).not.toHaveProperty('cenaViva')
    }
    // Sem faixa conhecida, nada de jeito de faixa.
    expect(studioTierFromTools(learnerToolsFixture(['studio']), blocks)).not.toHaveProperty(
      'cenaViva',
    )
    // Sem os blocos da Cena Viva (regra dos cursos), ela não é liberada nem inicial na Faísca.
    const without = studioTierFromTools(learnerToolsFixture(['studio'], { band: 'faisca' }), [
      'sz_g2d_create_ship',
    ])
    expect(without.allowedExtensions).toEqual(['game-2d'])
    expect(without.initialExtensions).toEqual([])
    expect(without).not.toHaveProperty('cenaViva')
    // A Faísca começa pelo Estúdio pela política padrão da faixa (o `studio` está nela).
    expect(
      studioTierFromTools(
        learnerToolsFixture([...AGE_BAND_DEFAULT_CAPABILITIES.faisca], { band: 'faisca' }),
        ['sz_frame_cv_comecar'],
      ),
    ).toMatchObject({ freeStudio: true, hasPalette: true, cenaViva: 'faisca' })
  })

  test('Python course access does not grant JavaScript blocks, extensions or Pro', () => {
    const tools = learnerToolsFixture(['studio', 'bridge'])
    const tier = studioTierFromTools(tools, ['sz_py_print', 'sz_py_turtle_turtle_forward'])
    expect(tier).toMatchObject({ freeStudio: true, hasPalette: true, allowBlocks: [], pro: false })
    expect(tier.allowedExtensions).toEqual([])
    expect(studioTierFromTools(tools, ['sz_py_not_a_real_block']).hasPalette).toBe(false)
    const mixed = studioTierFromTools(tools, ['sz_py_print', 'sz_g2d_create_ship'])
    expect(mixed.allowBlocks).toEqual(['sz_g2d_create_ship'])
    expect(mixed.allowedExtensions).toEqual(['game-2d'])
  })

  test('only the whole catalog sent by Members (`all`) lifts the palette, never a rank', () => {
    const tier = studioTierFromTools(staffToolsFixture(), [])
    expect(tier).toMatchObject({ freeStudio: true, pro: true, bridge: true, hasPalette: true })
    expect(tier).not.toHaveProperty('allowBlocks')
    expect(tier.allowedExtensions).toContain('game-3d')
    // The whole catalog does not grant modes the tools do not have.
    expect(studioTierFromTools(learnerToolsFixture([], { catalog: 'all' }), [])).toMatchObject({
      freeStudio: false,
      pro: false,
      bridge: false,
      hasPalette: true,
    })
    // Every capability with the earned catalog (an adult Realizador) keeps the earned palette.
    const adult = studioTierFromTools({ ...staffToolsFixture(), catalog: 'earned' }, [
      'sz_g2d_create_ship',
    ])
    expect(adult).toMatchObject({ pro: true, allowBlocks: ['sz_g2d_create_ship'] })
    expect(adult.allowedExtensions).toEqual(['game-2d'])
  })

  test('the tools each Journey rank used to give keep the previous modes and curriculum rights', () => {
    for (const level of JOURNEY_LEVEL_SLUGS) {
      const blocks = ['sz_g2d_create_ship']
      const actual = studioTierFromTools(journeyRankToolsFixture(level), blocks)
      const previous = legacyStudioTier(level, undefined, { blocks, extensions: ['game-2d'] })
      for (const key of [
        'freeStudio',
        'bridge',
        'pro',
        'canCreateProProject',
        'canPromoteToPro',
        'allowedModes',
        'allowBlocks',
        'allowedExtensions',
        'initialExtensions',
      ] as const)
        expect(actual[key], `${level}.${key}`).toEqual(previous[key])
      // Explicit palettes restrict the real Studio even though its catalog geometry has a high ceiling.
      const profile = { level: actual.level, allowBlocks: actual.allowBlocks }
      expect(isBlockTypeAllowed('sz_g2d_create_ship', 'iniciante-2d', profile)).toBe(true)
      expect(isBlockTypeAllowed('sz_js_class', 'avancado-2d', profile)).toBe(false)
    }
  })
})

/**
 * Blocos REAIS do catálogo cujo nome de gaveta COLIDE entre famílias: os dois moram numa
 * `📋 Listas`, mas um é do HTML e o outro da Programação. É o par que prova a correção — antes
 * eles viravam uma gaveta só, com a contagem somada.
 */
const LISTAS_DO_HTML = 'sz_html_ul'
const LISTAS_DA_PROGRAMACAO = 'sz_js_array_push'
/** Bloco de KIT: caminho de TRÊS segmentos (`Jogo 2D Avançado › 🧙 Kit RPG › 🧙 mundo`). */
const BLOCO_DE_KIT = 'sz_gk_rpg_move_grid'

/**
 * "Se tiver blocos daquela extensão que eu tô liberando, automaticamente vai estar
 * liberando aquela extensão" — a lista de blocos do curso decide as extensões, ninguém
 * declara à mão. O vínculo vem do catálogo do próprio Studio, então o teste vale contra
 * o catálogo REAL (drift no prefixo de uma extensão aparece aqui).
 */
describe('extensionsForBlocks', () => {
  test('bloco de kit traz a extensão dele', () => {
    expect(extensionsForBlocks(['sz_g2d_create_ship'])).toEqual(['game-2d'])
  })

  test('junta as extensões de blocos de kits diferentes, sem repetir', () => {
    const extensions = extensionsForBlocks([
      'sz_g2d_create_ship',
      'sz_g2d_on_key',
      'sz_g3d_create_box',
    ]).sort()
    expect(extensions).toContain('game-2d')
    expect(extensions).toContain('game-3d')
    expect(extensions.length).toBe(2)
  })

  test('bloco do NÚCLEO não liga extensão nenhuma', () => {
    expect(extensionsForBlocks(['sz_val_number', 'sz_js_if_else'])).toEqual([])
  })

  test('id desconhecido é ignorado (não inventa extensão)', () => {
    expect(extensionsForBlocks(['sz_bloco_que_nao_existe'])).toEqual([])
  })

  test('lista vazia devolve vazio', () => {
    expect(extensionsForBlocks([])).toEqual([])
  })

  test('bloco do Jogo de Treino liga a extensão; as áreas dela não ligam nada sozinhas', () => {
    expect(extensionsForBlocks(['sz_jt_answer'])).toEqual(['jogo-de-treino'])
    expect(extensionsForBlocks(['sz_frame_jt_rule'])).toEqual([])
  })
})

/**
 * "Minhas ferramentas" mostra GAVETAS, não ids: é o que torna a recompensa legível para
 * criança. O nome vem do caminho REAL da paleta (o que ela lê na caixa de ferramentas).
 */
describe('drawersForBlocks', () => {
  test('agrupa os blocos nas gavetas da paleta, com a contagem', () => {
    const drawers = drawersForBlocks(['sz_g2d_create_ship', 'sz_g2d_draw_sprite'])
    expect(drawers.length).toBeGreaterThan(0)
    const total = drawers.reduce((sum, d) => sum + d.count, 0)
    expect(total).toBe(2)
    for (const drawer of drawers) {
      expect(drawer.key.length).toBeGreaterThan(0)
      expect(drawer.family.length).toBeGreaterThan(0)
      expect(drawer.label.length).toBeGreaterThan(0)
    }
  })

  /**
   * 🚨 A REGRESSÃO que motivou a mudança de chave.
   *
   * Chaveando pela FOLHA do caminho, estes dois blocos viravam UMA gaveta `📋 Listas` com
   * `count: 2` — e a criança que abrisse o HTML veria a gaveta da Programação "crescer".
   * Doze nomes de folha colidem no catálogo real, cobrindo 176 blocos; `🔊 Som` chega a
   * existir em quatro famílias.
   */
  test('🚨 gavetas HOMÔNIMAS de famílias diferentes NÃO se fundem', () => {
    const drawers = drawersForBlocks([LISTAS_DO_HTML, LISTAS_DA_PROGRAMACAO])
    expect(drawers).toHaveLength(2)
    expect(drawers.every((drawer) => drawer.count === 1)).toBe(true)
    // Mesmo rótulo visível, famílias e chaves distintas.
    expect(new Set(drawers.map((drawer) => drawer.label)).size).toBe(1)
    expect(new Set(drawers.map((drawer) => drawer.family)).size).toBe(2)
    expect(new Set(drawers.map((drawer) => drawer.key)).size).toBe(2)
  })

  test('bloco de KIT preserva o segmento do meio no rótulo', () => {
    const [drawer] = drawersForBlocks([BLOCO_DE_KIT])
    expect(drawer?.family).toBe('Jogo 2D Avançado')
    // `at(-1)` sozinho jogava fora o nome do kit, que é o que dá sentido à gaveta.
    expect(drawer?.label).toContain('Kit RPG')
    expect(drawer?.key).toContain(drawer?.family ?? '')
  })

  test('a gaveta mais cheia vem primeiro', () => {
    const drawers = drawersForBlocks([
      'sz_g2d_spawn_asteroid',
      'sz_g2d_spawn_asteroid_edge',
      'sz_g2d_shoot_from',
      'sz_g2d_draw_score',
    ])
    const counts = drawers.map((d) => d.count)
    expect([...counts].sort((a, b) => b - a)).toEqual(counts)
  })

  test('id fora do catálogo NÃO vira gaveta fantasma', () => {
    expect(drawersForBlocks(['sz_bloco_que_nao_existe'])).toEqual([])
  })

  test('sem blocos, sem gavetas (a parte some no perfil)', () => {
    expect(drawersForBlocks([])).toEqual([])
  })
})

describe('drawerSnapshotsForBlocks', () => {
  test('preserva ids estáveis por gaveta e deduplica repetições', () => {
    const snapshots = drawerSnapshotsForBlocks([
      'sz_g2d_create_ship',
      'sz_g2d_create_ship',
      'sz_g2d_draw_sprite',
    ])
    expect(snapshots.flatMap((drawer) => drawer.blockIds).sort()).toEqual([
      'sz_g2d_create_ship',
      'sz_g2d_draw_sprite',
    ])
    for (const drawer of snapshots) expect(drawer.key.length).toBeGreaterThan(0)
  })

  test('id fora do catálogo não entra no snapshot', () => {
    expect(drawerSnapshotsForBlocks(['sz_bloco_que_nao_existe'])).toEqual([])
  })

  test('separa as gavetas homônimas, como o `drawersForBlocks`', () => {
    const snapshots = drawerSnapshotsForBlocks([LISTAS_DO_HTML, LISTAS_DA_PROGRAMACAO])
    expect(snapshots).toHaveLength(2)
    expect(new Set(snapshots.map((drawer) => drawer.family)).size).toBe(2)
  })
})

/**
 * O agrupamento que o perfil usa. Sem ele "Minhas ferramentas" é uma fileira só de pílulas
 * que cresce para sempre (16 gavetas com UMA extensão; passa de 40 com três).
 */
describe('groupDrawersByFamily', () => {
  test('junta as gavetas por família e soma os blocos', () => {
    const groups = groupDrawersByFamily(
      drawersForBlocks([LISTAS_DO_HTML, LISTAS_DA_PROGRAMACAO, 'sz_js_array_remove']),
    )
    expect(groups).toHaveLength(2)
    expect(groups.find((group) => group.family === 'Programação')?.blockCount).toBe(2)
    expect(groups.find((group) => group.family === 'Página · HTML')?.blockCount).toBe(1)
  })

  test('a família mais cheia vem primeiro (é a que abre por padrão no perfil)', () => {
    const groups = groupDrawersByFamily(
      drawersForBlocks([LISTAS_DO_HTML, LISTAS_DA_PROGRAMACAO, 'sz_js_array_remove']),
    )
    const counts = groups.map((group) => group.blockCount)
    expect([...counts].sort((a, b) => b - a)).toEqual(counts)
  })

  test('sem gavetas, sem famílias', () => {
    expect(groupDrawersByFamily([])).toEqual([])
  })
})
