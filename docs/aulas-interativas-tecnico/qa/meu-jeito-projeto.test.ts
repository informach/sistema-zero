import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  executionRuleBudgetMs,
  isExecutionRule,
  isSectionExecutionRule,
  type SectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import { isSectionCompletion } from '../../../packages/core/src/learning/section-progression'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import { applyLessonArt } from '../../../packages/member-shell/src/lib/lesson-art-slots'
import { pintaAssetFromWire } from '../../../packages/pinta/src/assets/wire'
import { sanitizePintaAsset } from '../../../packages/pinta/src/core/project'
import { evaluateStudioSectionProject } from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { buildWorkspaceStateFromIR } from '../../../packages/studio/src/blockly/workspaceState'
import type { ProjectAsset } from '../../../packages/studio/src/core/project'
import { SZIRInputSchema } from '../../../packages/studio/src/ir/schema'
import { exampleHarness } from '../../../packages/studio/src/official-extensions/game-2d/__tests__/examplePlaythroughHarness'
import { parseProjectFilesFromParts } from '../../../packages/studio/src/parsers/project'
import { fonteNavePoder } from './construtor-poderes-base'
import {
  ANIMACAO_NAVE,
  ANIMACAO_PEDRA,
  arteDeUmQuadro,
  CAIXA_MEDIDA_NAVE,
  CAIXA_MEDIDA_PEDRA,
  NAVE_EXEMPLO,
  PEDRA_EXEMPLO,
  VAGA_NAVE,
  VAGA_PEDRA,
} from './meu-jeito-arte'
import {
  JEITO_BLOCOS_ALEM_DA_NAVE,
  JEITO_ENVIOS,
  JEITO_SECOES,
  type JeitoAula,
  jeitoChecks,
  todasAsSecoesJeito,
} from './meu-jeito-criterios'
import { chaveDaSecao, JEITO_MUTACOES } from './meu-jeito-navegador-casos'
import {
  desenhoInicialDaNave,
  desenhoInicialDaPedra,
  fonteJeito,
  JEITO_AULAS_ESTUDIO,
  JEITO_ETAPAS,
  type JeitoEtapa,
  projetoInicialJeito,
  projetoJeito,
  semArteDaAula,
} from './meu-jeito-projeto'

function types(v: unknown, found = new Set<string>()): Set<string> {
  if (!v || typeof v !== 'object') return found
  if ('type' in v && typeof v.type === 'string' && v.type.startsWith('sz_')) found.add(v.type)
  for (const c of Object.values(v)) types(c, found)
  return found
}

/** A paleta da Nave final (o jogo pronto que o curso abre). */
const paletaDaNave = types(
  JSON.parse(
    readFileSync(
      resolve(
        import.meta.dirname,
        '../../aulas-interativas/construtor/prototipos-base/2d/nave-2d-completo.szproject.json',
      ),
      'utf8',
    ),
  ).blocksState,
)

/** O gabarito mudado pelo código e com os blocos refeitos (o que a criança teria montado). */
function comMudanca(
  etapa: JeitoEtapa,
  aplicar: (js: string) => string,
  arte?: (assets: ProjectAsset[]) => ProjectAsset[],
) {
  const p = projetoJeito(etapa)
  const js = aplicar(p.files['script.js'])
  const ir = parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: js }).ir
  return {
    ...p,
    assets: arte ? arte(p.assets) : p.assets,
    files: { ...p.files, 'script.js': js },
    ir,
    blocksState: buildWorkspaceStateFromIR(ir),
  }
}

const falhasDeBlocos = (
  aula: JeitoAula,
  secao: string,
  projeto: Parameters<typeof evaluateStudioSectionProject>[1],
) =>
  evaluateStudioSectionProject(
    jeitoChecks(aula, secao as never).filter((c) => !isExecutionRule(c.rule)) as never,
    projeto,
  )
    .filter((c) => !c.passed)
    .map((c) => c.checkId)
    .sort()

describe('O Jogo do Meu Jeito: projetos', () => {
  test('a etapa nave é a Nave dos Poderes sem nenhuma troca, e cada etapa muda o código', () => {
    expect(fonteJeito('nave')).toBe(fonteNavePoder())
    for (let i = 1; i < JEITO_ETAPAS.length; i++)
      expect(fonteJeito(JEITO_ETAPAS[i]!), JEITO_ETAPAS[i]).not.toBe(
        fonteJeito(JEITO_ETAPAS[i - 1]!),
      )
  })

  test('todas as etapas montam, validam como projeto do Estúdio e fazem o roundtrip só com a paleta da Nave e os blocos novos', () => {
    const alem = new Set<string>()
    for (const etapa of JEITO_ETAPAS) {
      const p = projetoJeito(etapa)
      expect(isStudioAuthoringProject(p), etapa).toBe(true)
      expect(SZIRInputSchema.safeParse(p.ir).success, etapa).toBe(true)
      expect(p.files['script.js'], etapa).not.toContain('rawJS')
      const ir = parseProjectFilesFromParts({
        html: [],
        cssSource: p.files['style.css'],
        jsSource: p.files['script.js'],
      }).ir
      const roundtrip = buildWorkspaceStateFromIR(ir)
      expect([...types(roundtrip)].sort(), etapa).toEqual([...types(p.blocksState)].sort())
      // o código refeito dos blocos refeitos é o mesmo (nada se perde no caminho)
      expect(
        parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: p.files['script.js'] }).ir
          .behavior,
        etapa,
      ).toEqual(ir.behavior)
      for (const tipo of types(p.blocksState)) if (!paletaDaNave.has(tipo)) alem.add(tipo)
    }
    // o que o `allowBlocks` precisa somar à paleta da Nave final
    expect([...alem].sort()).toEqual([...JEITO_BLOCOS_ALEM_DA_NAVE].sort())
  })

  test('as trocas usam os blocos das vagas: imagem, folha, animação e caixa', () => {
    const blocos = JSON.stringify(projetoJeito('final').blocksState)
    for (const trecho of [
      '"NAME":"nave","IMAGE":"minha-nave"',
      '"NAME":"folhaNave","IMAGE":"minha-nave"',
      '"SPRITE":"nave","SHEET":"folhaNave"',
      '"NAME":"folhaPedra","IMAGE":"minha-pedra"',
      '"GROUP":"asteroides","NAME":"pedra","IMAGE":"minha-pedra"',
      '"SPRITE":"pedra","SHEET":"folhaPedra"',
    ])
      expect(blocos).toContain(trecho)
    const js = projetoJeito('final').files['script.js']
    expect(js).toContain('createSprite({ x: 372, y: 396, w: 56, h: 64, image: "minha-nave" })')
    expect(js).toContain('SZGame2D.setHitboxScale(nave, 75);')
    expect(js).toContain('w: 48, h: 48, image: "minha-pedra"')
    expect(js).toMatch(
      /const pedra = SZGame2D\.spawn[^\n]*\n\s*SZGame2D\.setAnimation\(pedra, folhaPedra, 0, 1, 8\);\n\s*SZGame2D\.setHitboxScale\(pedra, 100\);/,
    )
  })

  test('os gabaritos levam a arte das vagas; os projetos iniciais das Aulas 6 a 8 não', () => {
    const vagas = (p: { assets?: ProjectAsset[] }) =>
      (p.assets ?? []).filter((a) => a.source === 'lesson-art').map((a) => a.name)
    expect(vagas(projetoJeito('titulo'))).toEqual([])
    expect(vagas(projetoJeito('nave-animada'))).toEqual([VAGA_NAVE])
    expect(vagas(projetoJeito('caixa-pedra'))).toEqual([VAGA_NAVE, VAGA_PEDRA])
    expect(vagas(projetoJeito('final', { arte: false }))).toEqual([])
    for (const aula of [6, 7, 8] as const) {
      const inicial = projetoInicialJeito(aula)
      expect(vagas(inicial), `Aula ${aula}`).toEqual([])
      expect(inicial.assets).toHaveLength(16)
    }
    const comArte = projetoJeito('final')
    expect(semArteDaAula(comArte).assets).toEqual(projetoJeito('final', { arte: false }).assets)
    expect(vagas(comArte)).toEqual([VAGA_NAVE, VAGA_PEDRA])
  })

  test('a arte de exemplo tem o formato exato que a vaga add põe no jogo', () => {
    const vaga = (a: ProjectAsset) => ({
      name: a.name,
      mode: 'add' as const,
      replaces: null,
      image: {
        dataUrl: a.dataUrl ?? '',
        width: a.width ?? 0,
        height: a.height ?? 0,
        sprite: a.sprite,
      },
    })
    for (const [aula, artes] of [
      [6, [NAVE_EXEMPLO]],
      [7, [NAVE_EXEMPLO, PEDRA_EXEMPLO]],
      [8, [NAVE_EXEMPLO, PEDRA_EXEMPLO]],
    ] as const) {
      const fim = JEITO_AULAS_ESTUDIO[aula].fim
      const aplicado = applyLessonArt(semArteDaAula(projetoJeito(fim)), artes.map(vaga))
      expect(aplicado.assets, `Aula ${aula}`).toEqual(projetoJeito(fim).assets)
    }
    // folhas de dois quadros, animação nomeada e a caixa medida menor que o quadro
    expect(NAVE_EXEMPLO).toMatchObject({ width: 64, height: 32 })
    expect(NAVE_EXEMPLO.sprite).toEqual({
      frameW: 32,
      frameH: 32,
      animations: [{ name: ANIMACAO_NAVE, from: 0, to: 1, fps: 8, loop: true }],
      hitbox: CAIXA_MEDIDA_NAVE,
    })
    expect(PEDRA_EXEMPLO).toMatchObject({ width: 128, height: 64 })
    expect(PEDRA_EXEMPLO.sprite).toEqual({
      frameW: 64,
      frameH: 64,
      animations: [{ name: ANIMACAO_PEDRA, from: 0, to: 1, fps: 8, loop: true }],
      hitbox: CAIXA_MEDIDA_PEDRA,
    })
    // a pedra não gira: o que mexe são as crateras e as chamas
    expect([ANIMACAO_NAVE, ANIMACAO_PEDRA]).toEqual(['voando', 'chamas'])
    // o desenho de um quadro só (a mutação do navegador): folha da largura de um quadro
    for (const [desenho, base] of [
      ['nave', NAVE_EXEMPLO],
      ['pedra', PEDRA_EXEMPLO],
    ] as const) {
      const um = arteDeUmQuadro(desenho)
      expect(um).toMatchObject({ id: base.id, name: base.name, source: 'lesson-art' })
      expect([um.width, um.height]).toEqual([base.height, base.height])
      expect(um.sprite?.animations[0]).toMatchObject({ from: 0, to: 0 })
      expect(Buffer.from(um.dataUrl!.split(',')[1]!, 'base64').toString()).toContain(
        `width="${base.height}"`,
      )
    }
    for (const caixa of [CAIXA_MEDIDA_NAVE, CAIXA_MEDIDA_PEDRA])
      expect(caixa.w * caixa.h).toBeLessThan(1)
  })

  test('os desenhos iniciais do Pinta: nave pixel 32 e pedra vetor 64, dois quadros, animação nomeada, sempre iguais', () => {
    for (const [desenho, tipo, quadro, nome, animacao] of [
      [desenhoInicialDaNave, 'pixel-sprite', 32, VAGA_NAVE, ANIMACAO_NAVE],
      [desenhoInicialDaPedra, 'vector-sprite', 64, VAGA_PEDRA, ANIMACAO_PEDRA],
    ] as const) {
      expect(JSON.stringify(desenho())).toBe(JSON.stringify(desenho()))
      const asset = sanitizePintaAsset(pintaAssetFromWire(desenho()))
      if (!asset || asset.kind !== tipo) throw new Error(`${nome}: tipo errado`)
      expect(asset.name).toBe(nome)
      expect([asset.frameWidth, asset.frameHeight]).toEqual([quadro, quadro])
      expect(asset.animations).toHaveLength(1)
      expect(asset.animations[0]).toMatchObject({ name: animacao, fps: 8, loop: true })
      expect(asset.animations[0]?.frames).toHaveLength(2)
      expect(JSON.stringify(asset)).toBe(JSON.stringify(sanitizePintaAsset(asset)))
    }
  })
})

describe('O Jogo do Meu Jeito: objetivos', () => {
  test('cada parte tem objetivos válidos, dentro dos limites do executor', () => {
    for (const [aula, secao] of todasAsSecoesJeito()) {
      const checks = jeitoChecks(aula, secao as never)
      expect(isSectionCompletion({ version: 1, blockIds: [], projectChecks: checks }), secao).toBe(
        true,
      )
      expect(new Set(checks.map((c) => c.id)).size, secao).toBe(checks.length)
      const exec = checks.filter((c) => isExecutionRule(c.rule))
      expect(exec.length, secao).toBeLessThanOrEqual(8)
      for (const c of exec) expect(isSectionExecutionRule(c.rule), `${secao}/${c.id}`).toBe(true)
      const total = exec.reduce(
        (s, c) => s + executionRuleBudgetMs(c.rule as SectionExecutionRule),
        0,
      )
      expect(total, secao).toBeLessThanOrEqual(40_000)
    }
    // os envios conferem o jogo rodando (regressões)
    for (const aula of Object.keys(JEITO_ENVIOS).map(Number) as JeitoAula[]) {
      const envio = jeitoChecks(aula, JEITO_ENVIOS[aula] as never)
      expect(envio.filter((c) => isExecutionRule(c.rule)).length, `Aula ${aula}`).toBeGreaterThan(1)
    }
    expect(
      jeitoChecks(8, 'teste-completo')
        .filter((c) => isExecutionRule(c.rule))
        .map((c) => c.id)
        .sort(),
    ).toEqual(
      [
        'abertura-protegida',
        'abertura-sem-pedras',
        'folha-da-pedra-no-jogo',
        'nave-animada',
        'pedra-criada',
        'um-tiro-por-toque',
        'valores-iniciais',
        'voar-direita',
      ].sort(),
    )
  })

  test('o gabarito de cada parte cumpre os objetivos de blocos; o projeto da etapa anterior não', () => {
    for (const [aula, secao, etapa] of todasAsSecoesJeito()) {
      expect(falhasDeBlocos(aula, secao, projetoJeito(etapa)), `${aula}/${secao}`).toEqual([])
      const anterior = JEITO_ETAPAS[JEITO_ETAPAS.indexOf(etapa) - 1]!
      expect(
        falhasDeBlocos(aula, secao, projetoJeito(anterior)).length,
        `${aula}/${secao}`,
      ).toBeGreaterThan(0)
    }
    // o projeto inicial de cada bloco de Estúdio ainda não passa no envio
    for (const aula of Object.keys(JEITO_ENVIOS).map(Number) as JeitoAula[])
      expect(
        falhasDeBlocos(aula, JEITO_ENVIOS[aula], projetoInicialJeito(aula)).length,
        `Aula ${aula}`,
      ).toBeGreaterThan(0)
  })

  test('as mutações derrubam exatamente os objetivos de blocos esperados', () => {
    for (const [aula, secao, etapa] of todasAsSecoesJeito()) {
      const casos = JEITO_MUTACOES[chaveDaSecao(aula, secao)]
      if (!casos) throw new Error(`Sem mutações: ${aula}/${secao}`)
      for (const [nome, mutacao] of Object.entries(casos))
        expect(
          falhasDeBlocos(aula, secao, comMudanca(etapa, mutacao.aplicar, mutacao.arte)),
          `${aula}/${secao}/${nome}`,
        ).toEqual([...mutacao.blocos].sort())
    }
  })

  test('as mutações só citam objetivos que existem na parte', () => {
    for (const [aula, secao] of todasAsSecoesJeito()) {
      const ids = new Set(jeitoChecks(aula, secao as never).map((c) => c.id))
      for (const [nome, m] of Object.entries(JEITO_MUTACOES[chaveDaSecao(aula, secao)] ?? {}))
        for (const id of [...m.jogo, ...m.blocos])
          expect(ids.has(id), `${secao}/${nome}/${id}`).toBe(true)
    }
    expect(Object.keys(JEITO_MUTACOES).sort()).toEqual(
      todasAsSecoesJeito()
        .map(([a, s]) => chaveDaSecao(a, s))
        .sort(),
    )
    expect(Object.keys(JEITO_SECOES).map(Number)).toEqual([1, 6, 7, 8])
  })
})

/** Um sprite como o runtime guarda (só o que o teste lê). */
type Sprite = {
  x: number
  y: number
  w: number
  h: number
  imageName?: string | null
  anim?: { sheet: { assetName: string; frameW: number } } | null
  _hitboxArt?: { x: number; y: number; w: number; h: number } | null
  _hitboxManual?: boolean
  _hitboxScale?: number
}
type Api = {
  createSprite(o: Record<string, unknown>): Sprite
  isColliding(a: Sprite, b: Sprite): boolean
}

/** Roda o jogo no harness do Jogo 2D (com o meta das imagens: a caixa medida e a folha). */
function jogo(p: ReturnType<typeof projetoJeito>) {
  const g = exampleHarness(
    { name: p.name, experience: 'game', ir: p.ir as never, assets: p.assets } as never,
    () => 0.5,
  )
  g.nextFrame()
  const api = g.api as unknown as Api
  const sonda = (x: number, y: number) => api.createSprite({ x, y, w: 1, h: 1 })
  return { g, api, sonda }
}

describe('O Jogo do Meu Jeito: as caixas de 75% e 100% vencem a caixa medida do desenho', () => {
  test('a nave desenhada usa a caixa de 75% de 56 × 64, não a medida no desenho', () => {
    for (const etapa of ['nave-imagem', 'nave-animada', 'final'] as const) {
      const { g, api, sonda } = jogo(projetoJeito(etapa))
      const nave = (g.sprites as unknown as Sprite[]).find((s) => s.w === 56 && s.h === 64)
      if (!nave) throw new Error('nave ausente')
      expect([nave.x, nave.y]).toEqual([372, 396])
      // a medida do desenho chegou ao jogo, mas a escolha da criança (o bloco) manda
      expect(nave._hitboxArt).toEqual(CAIXA_MEDIDA_NAVE)
      expect(nave._hitboxManual).toBe(true)
      expect(nave._hitboxScale).toBe(0.75)
      if (etapa !== 'nave-imagem')
        expect(nave.anim?.sheet).toMatchObject({ assetName: VAGA_NAVE, frameW: 32 })
      else expect(nave.imageName).toBe(VAGA_NAVE)
      // 75%: x 379 a 421, y 404 a 452; medida: x 377,3 a 422,8, y 400 a 460,1
      expect(api.isColliding(nave, sonda(400, 430))).toBe(true)
      expect(api.isColliding(nave, sonda(377.6, 430))).toBe(false)
      expect(api.isColliding(nave, sonda(400, 456))).toBe(false)
    }
    // sem o bloco de 75%, a caixa medida no desenho valeria (a prova de que o bloco faz diferença)
    const semCaixa = comMudanca('final', JEITO_MUTACOES['6/animar-nave']!['sem-caixa-75']!.aplicar)
    const { g, api, sonda } = jogo(semCaixa as never)
    const nave = (g.sprites as unknown as Sprite[]).find((s) => s.w === 56 && s.h === 64)!
    expect(nave._hitboxManual).toBeUndefined()
    expect(api.isColliding(nave, sonda(377.6, 430))).toBe(true)
    expect(api.isColliding(nave, sonda(400, 456))).toBe(true)
  })

  test('a pedra desenhada nasce animada com a caixa de 100% de 48 × 48, não a medida no desenho', () => {
    const pedraDoJogo = (p: ReturnType<typeof projetoJeito>) => {
      const r = jogo(p)
      r.g.fireKey('Enter')
      r.g.fireKey('Enter', 'keyup')
      const asteroides = r.g.groups[1] as unknown as { items: Sprite[] }
      for (let i = 0; i < 200 && !asteroides.items.length; i++) r.g.nextFrame()
      const pedra = asteroides.items[0]
      if (!pedra) throw new Error('o relógio não criou a pedra')
      return { ...r, pedra }
    }
    const { api, sonda, pedra } = pedraDoJogo(projetoJeito('final'))
    expect([pedra.w, pedra.h]).toEqual([48, 48])
    expect(pedra.anim?.sheet).toMatchObject({ assetName: VAGA_PEDRA, frameW: 64 })
    expect(pedra._hitboxArt).toEqual(CAIXA_MEDIDA_PEDRA)
    expect(pedra._hitboxManual).toBe(true)
    // 100%: o quadrado inteiro; a medida começa 5,6 px para dentro na esquerda
    expect(api.isColliding(pedra, sonda(pedra.x + 1, pedra.y + 24))).toBe(true)
    expect(api.isColliding(pedra, sonda(pedra.x + 46.5, pedra.y + 24))).toBe(true)
    // sem o bloco de 100%, a pedra encostaria só pela caixa medida
    const semCaixa = pedraDoJogo(
      comMudanca('final', JEITO_MUTACOES['7/caixa-pedra']!['sem-caixa-100']!.aplicar) as never,
    )
    expect(semCaixa.pedra._hitboxManual).toBeUndefined()
    expect(
      semCaixa.api.isColliding(
        semCaixa.pedra,
        semCaixa.sonda(semCaixa.pedra.x + 1, semCaixa.pedra.y + 24),
      ),
    ).toBe(false)
  })
})
