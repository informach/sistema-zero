// As janelas de Educação financeira que o mapa da plataforma abre (Visionário e Realizador): "Por
// objetivo", "Revisão", "Meu projeto" e os registros. Elas moram dentro do jogo; aqui o jogo é montado
// só para mostrar uma delas (`screen: 'janela'`), sem tela por trás.
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  anotacoesDaAba,
  chaveDoCaderno,
  chaveDoRegistro,
  guardarEstrelas,
  objetivoMostrado,
  percursoEmUso,
  proximoDoPercurso,
  sairDoPercurso,
} from '../src/components/activity-library/games/construtor-financeira/guardado'
import type { FinanceEdition } from '../src/components/activity-library/games/construtor-financeira/screen'

const ligouOHappyDom = typeof document === 'undefined'
beforeAll(() => {
  if (ligouOHappyDom) GlobalRegistrator.register()
  window.matchMedia = ((query: string) => ({ matches: true, media: query })) as never
})
beforeEach(() => sessionStorage.clear())
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})

const JANELAS = {
  visionario: ['projects'],
  'visionario-intermediario': ['projects', 'notesVI'],
  'visionario-avancado': ['projects', 'notesVI', 'reviewVA'],
  realizador: ['projects', 'notesR', 'reviewVA', 'goalsR', 'routeR:1'],
  'realizador-intermediario': ['projects', 'notesVI', 'reviewRI', 'goalsR', 'routeR:1'],
  'realizador-avancado': ['projects', 'notesVI', 'reviewRI', 'goalsR', 'routeR:1'],
} as const satisfies Partial<Record<FinanceEdition, readonly string[]>>

async function abrir(tier: FinanceEdition, acao: string) {
  const { mountFinance } = await import(
    '../src/components/activity-library/games/construtor-financeira/board.js'
  )
  const element = document.createElement('div')
  document.body.append(element)
  const chamadas: string[] = []
  const board = mountFinance(element, {
    tier,
    acao,
    screen: 'janela',
    projectKey: 'materia.biblioteca',
    progress: { done: { '1-0': 1 }, draft: { '1-1': {} }, last: 1, rounds: { 1: 1 } },
    speak: () => {},
    stop: () => {},
    open: (jogo: number) => {
      chamadas.push(`abriu ${jogo}`)
    },
    onFechar: () => chamadas.push('fechou'),
  })
  return {
    chamadas,
    raiz: element.shadowRoot as ShadowRoot,
    janela: element.shadowRoot?.querySelector('#library') as HTMLDialogElement,
    sair() {
      board.destroy()
      element.remove()
    },
  }
}

test('cada botão do mapa abre a janela dele, com título, e ela avisa quando fecha', async () => {
  const falhas: string[] = []
  for (const [tier, acoes] of Object.entries(JANELAS) as [FinanceEdition, readonly string[]][])
    for (const acao of acoes) {
      const { janela, chamadas, raiz, sair } = await abrir(tier, acao)
      const onde = `${tier} ${acao}`
      if (!janela.open) falhas.push(`${onde}: não abriu`)
      if (!janela.querySelector('h2')?.textContent?.trim()) falhas.push(`${onde}: sem título`)
      if (!raiz.querySelector('#play')?.hasAttribute('hidden'))
        falhas.push(`${onde}: o jogo apareceu`)
      if (/undefined|NaN/.test(janela.textContent ?? '')) falhas.push(`${onde}: texto quebrado`)
      janela.close()
      await new Promise((pronto) => setTimeout(pronto, 5))
      if (!chamadas.includes('fechou')) falhas.push(`${onde}: não avisou`)
      sair()
    }
  expect(falhas).toEqual([])
})

test('só o Realizador apaga os dados, nos três níveis', async () => {
  const achados: string[] = []
  for (const tier of Object.keys(JANELAS) as (keyof typeof JANELAS)[]) {
    const acao = JANELAS[tier].find((a) => a.startsWith('notes'))
    if (!acao) continue
    const { janela, sair } = await abrir(tier, acao)
    if (janela.querySelector('[data-do^="clear"]')) achados.push(tier)
    sair()
  }
  expect(achados).toEqual(['realizador', 'realizador-intermediario', 'realizador-avancado'])
})

test('escolher um percurso abre o primeiro jogo dele, e o mapa continua do percurso', async () => {
  const { janela, chamadas, sair } = await abrir('realizador', 'routeR:1')
  const comecar = janela.querySelector('[data-do^="pathGo"]') as HTMLElement
  comecar.click()
  await new Promise((pronto) => setTimeout(pronto, 5))
  sair()
  const percurso = percursoEmUso('realizador', 'materia.biblioteca')
  expect(percurso?.numero).toBe(1)
  expect(chamadas).toContain(`abriu ${percurso?.jogos[0]}`)
})

test('o registro guarda as estrelas sem perder o percurso, e sair do percurso não apaga o resto', () => {
  const chave = chaveDoRegistro('realizador', 'x') as string
  sessionStorage.setItem(chave, JSON.stringify({ route: 0, returnGoal: true, film: { a: 1 } }))
  guardarEstrelas('realizador', 'x', ['1-0'])
  expect(percursoEmUso('realizador', 'x')).toMatchObject({ numero: 0, terminou: true })
  objetivoMostrado('realizador', 'x')
  expect(percursoEmUso('realizador', 'x')?.terminou).toBe(false)
  sairDoPercurso('realizador', 'x')
  expect(percursoEmUso('realizador', 'x')).toBeNull()
  expect(JSON.parse(sessionStorage.getItem(chave) ?? '')).toEqual({
    completed: ['1-0'],
    film: { a: 1 },
  })
})

test('o próximo do percurso parte do último aberto, dando a volta', () => {
  const falta = (jogo: number) => jogo !== 6
  expect(proximoDoPercurso([4, 6, 43, 30], 6, falta)).toBe(43)
  expect(proximoDoPercurso([4, 6, 43, 30], 30, (j) => j === 4)).toBe(4)
  expect(proximoDoPercurso([4, 6, 43, 30], 12, falta)).toBeNull()
  expect(proximoDoPercurso([4, 6, 43, 30], null, falta)).toBeNull()
  expect(proximoDoPercurso([4, 6], 4, () => false)).toBeNull()
})

test('o diário do mapa lê o que o jogo escreveu nesta aba', () => {
  sessionStorage.setItem(chaveDoCaderno('inventor-avancado', 't1', '7-1'), ' Acho que sobe. ')
  sessionStorage.setItem(
    `${chaveDoCaderno('arquiteto-intermediario', 't2', '7-2')}.testes`,
    JSON.stringify({ savedCase: '10 unidades: R$ 40' }),
  )
  expect(anotacoesDaAba('inventor-avancado', 't1', 7)).toEqual([
    { rodada: 1, texto: 'Acho que sobe.' },
  ])
  expect(anotacoesDaAba('arquiteto-intermediario', 't2', 7)).toEqual([
    { rodada: 2, texto: '10 unidades: R$ 40' },
  ])
  expect(anotacoesDaAba('basico', 't1', 7)).toEqual([])
})
