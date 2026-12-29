import { expect, mock, test } from 'bun:test'
import type { AssessmentSharedSummary } from '@sistemazero/core/activity-learning'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/resumo/x',
}))

/** O Members falso: guarda os tokens pedidos e responde o que o teste mandar. */
const pedidos: string[] = []
let resposta: { status: number; body: unknown } = { status: 404, body: null }
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      lookupAssessmentShare: async (token: string) => {
        pedidos.push(token)
        return resposta
      },
    },
  },
}))

const { default: Pagina, metadata } = await import('../../src/app/resumo/[token]/page')
const abrir = (token: string) => Pagina({ params: Promise.resolve({ token }) })
const BOM = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123-_A'

const RESUMO: AssessmentSharedSummary = {
  firstName: 'Maria',
  title: 'Prova intermediária',
  completedAt: '2027-02-01T13:45:00.000Z',
  level: 'scores',
  expiresAt: '2027-03-03T13:45:00.000Z',
  report: {
    format: 'assessment',
    total: 1,
    correct: 1,
    wrong: 0,
    blank: 0,
    recorded: 0,
    durationSeconds: 300,
    canguru: null,
    questions: [
      {
        number: 1,
        theme: 'Preço por quilo',
        lesson: 49,
        outcome: 'correct',
        answer: { letter: 'C', text: 'R$ 0,70' },
        correctLetter: 'C',
        errorHint: null,
        points: null,
        activeSeconds: null,
        readAloud: null,
        flagged: null,
        checked: null,
        clockShown: null,
        grade: null,
        explained: null,
      },
    ],
    practice: [],
    sections: [{ number: 1, from: 1, to: 1, activeSeconds: 240 }],
    readQuestions: null,
    readAloudTotal: null,
    markedQuestions: null,
    markedCorrect: null,
    checkedQuestions: null,
    checkedCorrect: null,
    clockShownQuestions: null,
    obmep: null,
  },
}

test('o link do resumo: sem login, noindex, e o mesmo 404 para token mal formado, vencido ou desfeito', async () => {
  expect(metadata.robots).toEqual({ index: false, follow: false })
  // Mal formado: nem chega ao Members.
  for (const ruim of ['curto', `${BOM}x`, BOM.replace('A', '/'), BOM.replace('-', '.')]) {
    await expect(abrir(ruim)).rejects.toThrow('not-found')
  }
  expect(pedidos).toEqual([])
  // Vencido, desfeito ou inexistente: o Members devolve 404, a página também.
  resposta = { status: 404, body: { error: { code: 'NOT_FOUND', message: 'x' } } }
  await expect(abrir(BOM)).rejects.toThrow('not-found')
  expect(pedidos).toEqual([BOM])
  // Fora do contrato: também 404.
  resposta = { status: 200, body: { title: 'x' } }
  await expect(abrir(BOM)).rejects.toThrow('not-found')
  // Tropeço do serviço: o recado, não o "não existe".
  resposta = { status: 503, body: null }
  const recado = renderToStaticMarkup((await abrir(BOM)) as ReactElement)
  expect(recado).toContain('Não foi possível abrir o resumo agora')
})

test('o link do resumo válido mostra o nível escolhido, o primeiro nome e a validade', async () => {
  resposta = { status: 200, body: RESUMO }
  const html = renderToStaticMarkup((await abrir(BOM)) as ReactElement)
  expect(html).toContain('Resumo compartilhado por Maria')
  expect(html).toContain('Prova intermediária')
  expect(html).toContain('o link vale até 03/03/2027')
  expect(html).toContain('Preço por quilo')
  expect(html).toContain(
    'Simulado autoral da plataforma. Não é prova oficial nem tem nota de corte.',
  )
  // O link "só os acertos" não traz o processo nem as ideias do dia a dia.
  expect(html).not.toContain('Como fez')
  expect(html).not.toContain('Para treinar e usar no dia a dia')
  expect(html).not.toContain(BOM)
})
