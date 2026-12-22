import { describe, expect, test } from 'bun:test'
import { FAISCA_ACTIONS, type PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import { studioEssentialPackage } from '../../../core/essentialPackages'
import { buildProjectFromIR } from '../../../projects/projectFromIR'
import { CENA_BLOCKS, cenaBlockType } from '../catalog'
import { buildCenaScene } from '../codec'
import { isCenaScene } from '../ir'
import {
  cenaStageFromPensaStory,
  cenaVivaIRFromPensaStory,
  pensaIdeaProjectId,
  pensaStepDone,
  pensaStepMethod,
  pensaStoryActor,
  pensaStoryProgress,
} from '../pensaStory'
import { CENA_DEFAULT_SCENE, CENA_READY_FALLBACK_ACTOR } from '../stageGrid'

const story = (over: Partial<PensaFaiscaStory> = {}): PensaFaiscaStory => ({
  titulo: 'O sapo na lagoa',
  quem: 'sapo',
  onde: 'lagoa',
  passos: [
    { lugar: 'primeiro', acao: 'pular', figura: null },
    { lugar: 'depois', acao: null, figura: 'peixe' },
    { lugar: 'final', acao: 'feliz', figura: null },
  ],
  ...over,
})

const command = (method: string, args: string[] = [], body?: unknown[]) => ({
  type: 'cv:command',
  method,
  args,
  ...(body ? { body } : {}),
})

const irWith = (scripts: { quem: string; body: unknown[] }[]) => ({
  behavior: {
    start: [
      buildCenaScene(
        scripts.map((script) => ({ quando: 'comecar', com: [], ...script })) as never,
        cenaStageFromPensaStory(story(), '2d'),
      ),
    ],
  },
})

describe('a ideia do Pensa vira palco da Cena Viva', () => {
  test('Onde vira a cena, Quem fica escolhido no começo e o peixe do passo entra à direita', () => {
    expect(cenaStageFromPensaStory(story(), '2d')).toEqual({
      palco: '2d',
      inicio: 'pronta:lagoa',
      casas: [
        { quem: 'pronta:sapo', coluna: 1, linha: 2 },
        { quem: 'pronta:peixe', coluna: 4, linha: 2 },
      ],
      escolhido: 'pronta:sapo',
    })
  })

  test('sem Quem nem Onde, o começo de sempre; figura de outro tipo não vale', () => {
    const data = cenaStageFromPensaStory(
      story({
        quem: 'praia',
        onde: 'gato',
        passos: [{ lugar: 'primeiro', acao: null, figura: 'noite' }],
      }),
      '3d',
    )
    expect(data).toEqual({
      palco: '3d',
      inicio: CENA_DEFAULT_SCENE,
      casas: [{ quem: CENA_READY_FALLBACK_ACTOR, coluna: 1, linha: 2 }],
      escolhido: CENA_READY_FALLBACK_ACTOR,
    })
  })

  test('o mesmo personagem do Quem num passo não entra duas vezes', () => {
    const data = cenaStageFromPensaStory(
      story({ passos: [{ lugar: 'primeiro', acao: null, figura: 'sapo' }] }),
      '2d',
    )
    expect(data.casas).toHaveLength(1)
  })

  test('Quem contado recebe um personagem neutro e Quem vazio recebe o gato', () => {
    expect(pensaStoryActor(story({ quem: null, quemContado: true }))).toBe('meu-desenho')
    expect(pensaStoryActor(story({ quem: null }))).toBe(CENA_READY_FALLBACK_ACTOR)
  })

  test('a IR passa no esquema, instala só a Cena Viva e não traz nenhum bloco', () => {
    const ir = cenaVivaIRFromPensaStory(story(), '2d')
    const scene = ir.behavior.start[0]
    expect(scene && isCenaScene(scene)).toBe(true)
    if (!scene || !isCenaScene(scene)) return
    expect(scene.scripts).toEqual([])
    expect(scene.stage.inicio).toBe('pronta:lagoa')
    const project = buildProjectFromIR('O sapo na lagoa', ir)
    expect(project.installedExtensions.map((extension) => extension.id)).toEqual(['cena-viva'])
    expect(project.blocksState).toEqual({
      szCenaViva: cenaStageFromPensaStory(story(), '2d'),
      blocks: { languageVersion: 0, blocks: [] },
    })
  })
})

describe('o Feito de cada passo', () => {
  test('a ação leva ao método do bloco da Cena Viva', () => {
    expect(pensaStepMethod({ acao: 'pular' })).toBe('pular')
    expect(pensaStepMethod({ acao: 'encontrar' })).toBe('irAte')
    expect(pensaStepMethod({ acao: 'cena' })).toBe('mudarCena')
    expect(pensaStepMethod({ acao: 'feliz' })).toBe('cara')
    expect(pensaStepMethod({ acao: null })).toBeNull()
    expect(pensaStepMethod({ acao: 'voar' })).toBeNull()
  })

  test('feito só com o bloco embaixo do personagem da ideia, também dentro de Repetir', () => {
    const actor = pensaStoryActor(story())
    const pular = { acao: 'pular' }
    expect(pensaStepDone(null, pular, actor)).toBe(false)
    expect(pensaStepDone(irWith([]), pular, actor)).toBe(false)
    expect(
      pensaStepDone(irWith([{ quem: 'pronta:peixe', body: [command('pular')] }]), pular, actor),
    ).toBe(false)
    expect(pensaStepDone(irWith([{ quem: actor, body: [command('pular')] }]), pular, actor)).toBe(
      true,
    )
    expect(
      pensaStepDone(
        irWith([{ quem: actor, body: [command('repetir', ['2'], [command('pular')])] }]),
        pular,
        actor,
      ),
    ).toBe(true)
  })

  test('ganhar uma estrela reconhece Mais estrelas da paleta inicial e o antigo Ganhar estrela', () => {
    const actor = 'meu-desenho'
    const done = (method: string, args: string[] = []) =>
      pensaStepDone(
        irWith([{ quem: actor, body: [command(method, args)] }]),
        { acao: 'estrela' },
        actor,
      )
    expect(done('acrescentarEstrelas', ['1'])).toBe(true)
    expect(done('estrela')).toBe(true)
    expect(done('iniciarEstrelas', ['1'])).toBe(false)
    expect(done('retirarEstrelas', ['1'])).toBe(false)
    expect(done('acrescentarEstrelas', ['2'])).toBe(false)
  })

  test('feliz pede a cara feliz; passo sem ação nunca fica feito', () => {
    const actor = pensaStoryActor(story())
    const triste = irWith([{ quem: actor, body: [command('cara', ['triste'])] }])
    const feliz = irWith([{ quem: actor, body: [command('cara', ['feliz'])] }])
    expect(pensaStepDone(triste, { acao: 'feliz' }, actor)).toBe(false)
    expect(pensaStepDone(feliz, { acao: 'feliz' }, actor)).toBe(true)
    expect(pensaStepDone(feliz, { acao: null }, actor)).toBe(false)
  })
})

describe('o projeto da ideia', () => {
  test('id estável por quadro, fora da família pensa- dos planos', () => {
    const id = pensaIdeaProjectId('0A1B2C3D-4E5F-4071-8899-AABBCCDDEEFF')
    expect(id).toBe('ideia-0a1b2c3d4e5f40718899aabbccddeeff')
    expect(id).toMatch(/^[A-Za-z0-9_-]{1,128}$/)
    expect(() => pensaIdeaProjectId('../outro')).toThrow()
  })
})

test('cada ação oferecida no Pensa tem um bloco na Faísca, mesmo sem aulas concluídas', () => {
  const essentials = studioEssentialPackage('faisca')!.blocks
  for (const action of FAISCA_ACTIONS) {
    const block = action.id === 'estrela' ? 'acrescentar_estrelas' : action.block
    const entry = CENA_BLOCKS.find((candidate) => candidate.block === block)!
    expect(essentials).toContain(cenaBlockType(entry))
  }
})

test('um pulo não marca dois passos e Repetir 2 pode fazer os dois', () => {
  const plan = story({
    passos: [
      { lugar: 'primeiro', acao: 'sumir', figura: null },
      { lugar: 'depois', acao: 'pular', figura: null },
      { lugar: 'final', acao: 'pular', figura: null },
    ],
  })
  const quem = pensaStoryActor(plan)
  const done = (...body: unknown[]) =>
    pensaStoryProgress(irWith([{ quem, body }]), plan).map((s) => s.done)
  const jump = command('pular')
  expect(done(jump)).toEqual([false, true, false])
  expect(done(command('mostrar', ['sumir']), jump, jump)).toEqual([true, true, true])
  expect(done(command('repetir', ['2'], [jump]))).toEqual([false, true, true])
  expect(done(command('repetir', ['sempre'], [jump]))).toEqual([false, true, true])
  expect(done(command('se', ['luz-acesa'], [jump]))).toEqual([false, true, false])
})

test('Aparecer e Sumir pedem escolhas diferentes no mesmo bloco', () => {
  const quem = pensaStoryActor(story())
  const ir = irWith([{ quem, body: [command('mostrar', ['aparecer'])] }])
  expect(pensaStepDone(ir, { acao: 'aparecer' }, quem)).toBe(true)
  expect(pensaStepDone(ir, { acao: 'sumir' }, quem)).toBe(false)
})
