import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type {
  ActivityAssessmentPlan,
  ActivityAssessmentPlanInput,
  ActivityAssessmentReport,
  AssessmentShareLinkCreated,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '@sistemazero/core/activity-manifests'
import type { ResumoDoSimulado } from '../../src/components/activity-library/explorador-simulado/api-do-realizador'
import { simuladoDoRealizadorDeTeste, tentativaDoSimulado } from '../support/simulado-falso'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// A voz do aparelho, falsa: o Ouvir aparece e o que o Zappy leria fica anotado.
const falado: string[] = []
class Fala {
  text: string
  lang = ''
  rate = 1
  pitch = 1
  voice = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  onstart: (() => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}
Object.assign(window, {
  SpeechSynthesisUtterance: Fala,
  speechSynthesis: {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [],
    cancel() {},
    pause() {},
    resume() {},
    speak(fala: Fala) {
      falado.push(fala.text)
      setTimeout(() => fala.onend?.(), 0)
    },
    addEventListener() {},
    removeEventListener() {},
  },
})

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { SimuladoDoExplorador } = await import(
  '../../src/components/activity-library/explorador-simulado/simulado-do-explorador'
)
const { ResumoDoRealizador } = await import(
  '../../src/components/activity-library/explorador-simulado/resumo-do-realizador'
)
const { ErroDoLink } = await import(
  '../../src/components/activity-library/explorador-simulado/api-do-realizador'
)

const montados: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const desmontar of montados.splice(0)) await desmontar()
  localStorage.clear()
  falado.length = 0
})

/** O plano no "servidor", falso: começa com a meta padrão (38, fora da régua do Realizador). */
function planoFalso(attemptId: string) {
  const gravados: ActivityAssessmentPlanInput[] = []
  let atual: ActivityAssessmentPlan = {
    attemptId,
    strategy: 'two_passes',
    goalMinutes: 38,
    shareProcess: false,
    shareLevel: null,
    todaySections: null,
    calculator: null,
    updatedAt: '2027-02-01T13:00:00.000Z',
  }
  return {
    plano: {
      ler: async () => atual,
      gravar: async (input: ActivityAssessmentPlanInput) => {
        gravados.push(input)
        atual = { ...atual, ...input }
        return atual
      },
    },
    gravados,
  }
}

const TOKEN = 'A'.repeat(43)
/** Os links do resumo no "servidor", falsos: gerar pode cair uma vez (rede). */
function resumoFalso() {
  const chamadas: string[] = []
  let cair = false
  let n = 0
  const api: ResumoDoSimulado = {
    ler: async () => {
      throw new Error('não usado')
    },
    links: async () => {
      chamadas.push('links')
      return []
    },
    criarLink: async (level) => {
      chamadas.push(`criar:${level}`)
      if (cair) {
        cair = false
        throw new ErroDoLink('rede')
      }
      n++
      const criado: AssessmentShareLinkCreated = {
        id: `0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c${String(10 + n)}`,
        level,
        createdAt: '2027-02-01T13:00:00.000Z',
        expiresAt: '2027-03-03T13:00:00.000Z',
        token: TOKEN,
      }
      return criado
    },
    desfazerLink: async (id) => {
      chamadas.push(`desfazer:${id}`)
    },
  }
  return {
    api,
    chamadas,
    cair: () => {
      cair = true
    },
  }
}

async function montarNo(elemento: React.ReactElement) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(elemento))
  const esperar = async () => {
    for (let i = 0; i < 6; i++)
      await act(async () => {
        await new Promise((ok) => setTimeout(ok, 0))
      })
  }
  await esperar()
  const botoes = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const nome = (b: HTMLButtonElement) =>
    (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
  const achar = (rotulo: string) =>
    botoes().find((b) => nome(b) === rotulo) ??
    botoes().find((b) => (b.textContent ?? '').trim() === rotulo)
  const tocar = async (rotulo: string) => {
    const achado = achar(rotulo)
    if (!achado) throw new Error(`Botão ausente: ${rotulo} (há: ${botoes().map(nome).join(' | ')})`)
    if (achado.disabled) throw new Error(`Botão desligado: ${rotulo}`)
    await act(async () => achado.click())
    await esperar()
  }
  const marcar = async (letra: string) => {
    const achado = botoes().find((b) => nome(b).startsWith(`${letra}:`))
    if (!achado) throw new Error(`Alternativa ausente: ${letra}`)
    await act(async () => achado.click())
    await esperar()
  }
  const texto = () => container.textContent ?? ''
  const tem = (trecho: string) => texto().includes(trecho)
  const tela = () => container.querySelector('[data-tela]')?.getAttribute('data-tela')
  const desmontar = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  montados.push(desmontar)
  /** A opção cujo nome começa assim (o texto traz também a frase dela). */
  const opcao = (comeco: string) => botoes().find((b) => nome(b).startsWith(comeco))
  const escolher = async (comeco: string) => {
    await act(async () => opcao(comeco)?.click())
    await esperar()
  }
  return {
    tocar,
    marcar,
    texto,
    tem,
    tela,
    botoes,
    nome,
    achar,
    opcao,
    escolher,
    esperar,
    container,
  }
}

function montar(
  initial: ActivityPlayerView,
  api: ReturnType<typeof tentativaDoSimulado>['api'],
  extra: Partial<Parameters<typeof SimuladoDoExplorador>[0]> = {},
) {
  return montarNo(
    <SimuladoDoExplorador
      faixa="realizador"
      initial={initial}
      api={api}
      onSair={() => undefined}
      {...extra}
    />,
  )
}

const pressionado = (b: HTMLButtonElement | undefined) => b?.getAttribute('aria-pressed')

test('só com toques: sem meta, a calculadora no apoio, Ler em partes com o Ouvir, pular com a dica do Realizador, o resultado e a correção com Onde aparece', async () => {
  const tentativa = tentativaDoSimulado(simuladoDoRealizadorDeTeste())
  const servidor = planoFalso(tentativa.attemptId)
  const abertos: string[] = []
  const p = await montar(tentativa.view(), tentativa.api, {
    plano: servidor.plano,
    enderecoDoResumo: `/bibliotecas/tentativa/${tentativa.attemptId}/resumo`,
    questaoAberta: async () => '/bibliotecas/atividade/aberta',
    abrirTreino: (href) => abertos.push(href),
  })
  const interacoes = () => tentativa.chamadas.filter((c) => c.metodo === 'interact')
  const ultima = () => interacoes().at(-1)

  // 1 · A abertura: sem pressa, calculadora permitida; sem meta é o padrão (a 38 do servidor não vale).
  expect(p.tela()).toBe('inicio')
  expect(p.container.querySelector('[data-simulado-realizador]') !== null).toBe(true)
  expect(p.tem('Matemática · Realizador')).toBe(true)
  expect(p.tem('Prova intermediária: antes de começar, o seu plano')).toBe(true)
  expect(p.tem('Sem pressa: o tempo não entra no resultado.')).toBe(true)
  expect(p.tem('Meta de tempo por trecho (opcional)')).toBe(true)
  expect(p.tem('Quem vê o seu resumo, você escolhe no fim e muda quando quiser.')).toBe(true)
  expect(/adulto/i.test(p.texto())).toBe(false)
  expect(pressionado(p.achar('Sem meta'))).toBe('true')
  expect(p.achar('38 min')).toBeUndefined()
  await p.tocar('30 min')
  await p.tocar('Sem meta')
  expect(servidor.gravados).toEqual([{ goalMinutes: 30 }, { goalMinutes: 0 }])
  // Sem olímpica, nada de escolher a calculadora.
  expect(p.container.querySelector('[data-escolha-da-calculadora]') === null).toBe(true)
  await p.tocar('Começar o simulado')

  // 2 · Calculadora e consulta: abrir manda `consulted`; o "=" com a questão na tela, `calculator`.
  expect(p.tela()).toBe('questao')
  expect(p.tem('Antes da calculadora: quanto deve dar?')).toBe(true)
  await p.tocar('Calculadora e consulta')
  expect(p.container.querySelector('[data-consulta]') !== null).toBe(true)
  expect(p.tem('Use à vontade: a calculadora e a consulta não tiram ponto.')).toBe(true)
  expect(p.tem('Triângulo retângulo')).toBe(true)
  expect(ultima()?.support?.consulted).toBe(true)
  expect(ultima()?.support?.calculator).toBeUndefined()
  for (const tecla of ['8', '0', 'vezes', '2', '5', 'por cento']) await p.tocar(tecla)
  const visor = () => p.container.querySelector('[data-visor-da-calculadora]')?.textContent
  expect(visor()).toBe('80×25%')
  await p.tocar('igual')
  expect(visor()).toBe('20')
  expect(ultima()?.support?.calculator).toBe(true)
  const depoisDoIgual = interacoes().length
  await p.tocar('7')
  await p.tocar('dividir')
  await p.tocar('0')
  await p.tocar('igual')
  expect(visor()).toBe('Confira a conta')
  // Uma vez usada, fica: nada a mandar de novo.
  expect(interacoes().length).toBe(depoisDoIgual)
  await p.tocar('Voltar à questão')

  // 3 · Ler em partes: cobre a figura; o Ouvir lê as partes; "Ver a figura" volta.
  await p.tocar('Ler em partes')
  expect(p.container.querySelector('[data-partes]') !== null).toBe(true)
  expect(p.tem('O que eu sei')).toBe(true)
  expect(p.tem('O que pede')).toBe(true)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('O que você sabe: Pacote de 1')
  expect(falado.join(' ')).toContain('O que a pergunta pede:')
  await p.tocar('Ver a figura')
  expect(p.container.querySelector('[data-partes]') === null).toBe(true)
  // Os números não quebram: "R$ 6,50" com NBSP.
  expect(p.tem('R$ 6,50')).toBe(true)
  await p.marcar('C')
  expect(ultima()).toMatchObject({ choiceId: 'c' })
  expect(ultima()?.support).toMatchObject({ consulted: true, calculator: true })
  await p.tocar('Próxima')

  // 4 · Q2 errada; Q3 pulada com motivo: a segunda volta lembra com a dica do Realizador.
  await p.marcar('A')
  await p.tocar('Próxima')
  await p.tocar('Pular por agora')
  await p.tocar('A conta é longa')
  expect(ultima()?.support?.skipReason).toBe('long')
  expect(p.tela()).toBe('volta')
  await p.tocar('Começar a segunda volta')
  expect(p.tem('Segunda volta · você pulou: a conta é longa')).toBe(true)
  await p.marcar('D')
  await p.tocar('Ir para o plano')
  await p.tocar('Entregar o simulado')
  await p.esperar()

  // 5 · O resultado: a calculadora e a consulta, e os caminhos para depois.
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Acertou 2 de 3')).toBe(true)
  expect(p.tem('Usou a calculadora em 1 questão.')).toBe(true)
  expect(p.tem('Abriu a consulta em 1 questão.')).toBe(true)
  expect(p.tem('Duas voltas, sem meta de tempo.')).toBe(true)
  // Sem o servidor dos links, não há o que escolher.
  expect(p.achar('Quem vê o seu resumo')).toBeUndefined()
  const depois = p.container.querySelector('nav[data-depois]')
  expect(depois?.textContent).toBe('Ver o seu resumoA questão aberta')
  const link = [...(depois?.querySelectorAll('a') ?? [])].find((a) =>
    a.textContent?.includes('Ver o seu resumo'),
  )
  await act(async () => link?.click())
  expect(abertos).toEqual([`/bibliotecas/tentativa/${tentativa.attemptId}/resumo`])
  expect(/adulto/i.test(p.texto())).toBe(false)

  // 6 · A correção: "Onde isso aparece" e o Investigue da regra dos 72.
  await p.tocar('Ver a correção')
  expect(p.tela()).toBe('correcao')
  expect(p.tem('Onde isso aparece:')).toBe(true)
  expect(p.tem('passa a ser mais que o dobro')).toBe(true)
  expect(p.tem('A regra dos 72')).toBe(true)
})

test('Educação Financeira mantém a prova sem calculadora nem consulta e reserva a correção para depois da entrega', async () => {
  const manifesto = ActivityManifestSchema.parse(
    JSON.parse(
      readFileSync(
        resolve(
          import.meta.dir,
          '../../../../docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/importacao/educacao-financeira-realizador-avaliacao-parte-01.biblioteca.json',
        ),
        'utf8',
      ),
    ),
  )
  if (manifesto.kind !== 'library' || !manifesto.activities[0]) throw new Error('Sem o simulado')
  const publicacao = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifesto.activities[0].content, () => randomUUID()),
  )
  const passo = publicacao.variants[0]?.steps[0]?.workspace
  if (passo?.kind !== 'interactive' || passo.interaction.kind !== 'choice') {
    throw new Error('Primeira questão sem alternativas')
  }
  const { answerId, explanation } = passo.interaction.solution
  const tentativa = tentativaDoSimulado(publicacao)
  const p = await montar(tentativa.view(), tentativa.api)
  await p.tocar('Começar o simulado')
  expect(p.tem('dinheiro que pode não entrar')).toBe(true)
  expect(p.tem(explanation)).toBe(false)
  expect(p.tem('de 74 pontos')).toBe(false)
  await p.tocar('Ler em partes')
  expect(p.tem('O que pede')).toBe(true)
  // Sem figura nesta questão, as partes só se fecham.
  await p.tocar('Fechar as partes')
  expect(p.tem('Calculadora e consulta')).toBe(false)
  expect(p.tem('Consulta')).toBe(false)
  expect(p.tem('Poder de compra')).toBe(false)

  const entregue = tentativaDoSimulado(publicacao, { respostas: [answerId] })
  let buscouQuestaoAberta = false
  const resultado = await montar(entregue.view(), entregue.api, {
    questaoAberta: async () => {
      buscouQuestaoAberta = true
      return '/bibliotecas/atividade/aberta'
    },
  })
  expect(resultado.tem('Acertou 1 de 20')).toBe(true)
  expect(resultado.tem('3 de 74 pontos')).toBe(true)
  expect(buscouQuestaoAberta).toBe(false)
  await resultado.tocar('Ver a correção')
  expect(resultado.tem('Rever na aula 14')).toBe(true)
  await resultado.tocar('Anterior')
  expect(resultado.tem(explanation)).toBe(true)
})

test('quem vê o seu resumo: gerar o link com a rede caída volta e avisa; gerar, ver a validade e desfazer', async () => {
  const tentativa = tentativaDoSimulado(simuladoDoRealizadorDeTeste(), {
    respostas: ['c', 'a', null],
  })
  const resumo = resumoFalso()
  const p = await montar(tentativa.view(), tentativa.api, {
    resumo: resumo.api,
    origemDoLink: 'https://kids.exemplo',
  })
  expect(p.tela()).toBe('resultado')
  await p.tocar('Quem vê o seu resumo')
  expect(resumo.chamadas).toEqual(['links'])
  expect(pressionado(p.opcao('Só você'))).toBe('true')

  resumo.cair()
  await p.escolher('Um resumo para quem acompanha')
  expect(p.tem('Não deu para gerar o link agora. Tente de novo.')).toBe(true)
  expect(pressionado(p.opcao('Só você'))).toBe('true')
  expect(p.container.querySelector('[data-link]') === null).toBe(true)

  await p.escolher('Um resumo para quem acompanha')
  expect(resumo.chamadas.filter((c) => c.startsWith('criar'))).toEqual([
    'criar:scores',
    'criar:scores',
  ])
  expect(pressionado(p.opcao('Um resumo para quem acompanha'))).toBe('true')
  const campo = p.container.querySelector<HTMLInputElement>('[data-link] input')
  expect(campo?.value).toBe(`https://kids.exemplo/resumo/${TOKEN}`)
  expect(p.container.querySelector('[data-validade]')?.textContent).toBe('vale até 03/03/2027')
  expect(p.achar('Copiar') !== undefined).toBe(true)
  expect(p.tem('O link vale por 30 dias, e dá para desfazer antes.')).toBe(true)

  await p.tocar('Desfazer o link')
  expect(resumo.chamadas.at(-1)?.startsWith('desfazer:')).toBe(true)
  expect(pressionado(p.opcao('Só você'))).toBe('true')
  expect(p.container.querySelector('[data-link]') === null).toBe(true)
})

test('a prova olímpica: "Como na OBMEP" grava a calculadora desligada e a folha vira só a consulta; no celular, a folha lembra a questão', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  try {
    const tentativa = tentativaDoSimulado(
      simuladoDoRealizadorDeTeste({ titulo: 'OBMEP 3 · 1ª fase' }),
    )
    const servidor = planoFalso(tentativa.attemptId)
    const p = await montar(tentativa.view(), tentativa.api, { plano: servidor.plano })
    expect(
      p.container
        .querySelector('[data-escolha-da-calculadora]')
        ?.getAttribute('data-escolha-da-calculadora'),
    ).toBe('on')
    expect(pressionado(p.achar('Com calculadora'))).toBe('true')
    await p.tocar('Como na OBMEP, sem calculadora')
    expect(servidor.gravados).toEqual([{ calculator: 'off' }])
    await p.tocar('Começar o simulado')
    expect(p.achar('Calculadora e consulta')).toBeUndefined()
    expect(p.tem('Antes da conta: quanto deve dar?')).toBe(true)
    await p.tocar('Consulta')
    expect(p.container.querySelector('[data-calculadora]') === null).toBe(true)
    expect(p.tem('Use à vontade: a consulta não tira ponto.')).toBe(true)
    await p.tocar('Voltar à questão')

    // No celular: o plano, a consulta e o tempo descem para o pé; a folha lembra a questão.
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 390,
    })
    const outra = tentativaDoSimulado(simuladoDoRealizadorDeTeste())
    const c = await montar(outra.view(), outra.api, {})
    expect(c.container.querySelector('[data-tamanho="celular"]') !== null).toBe(true)
    expect(c.tem('Calculadora permitida.')).toBe(true)
    await c.tocar('Começar')
    expect(c.container.querySelector('[data-ler-em-partes]') !== null).toBe(true)
    await c.tocar('Calculadora e consulta')
    expect(c.container.querySelector('[data-calculadora]') !== null).toBe(true)
    const lembrete = c.container.querySelector('[data-lembrete-da-questao]')?.textContent ?? ''
    expect(lembrete.startsWith('Questão 1: ')).toBe(true)
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})

const pergunta = (n: number, outcome: 'correct' | 'wrong' | 'blank', lesson: number) => ({
  number: n,
  theme: `Tema ${n}`,
  lesson,
  outcome,
  answer: outcome === 'blank' ? null : { letter: 'A', text: 'R$ 1' },
  correctLetter: 'C',
  errorHint: outcome === 'wrong' ? 'Dividiu errado.' : null,
  points: null,
  activeSeconds: null,
  readAloud: null,
  flagged: false,
  checked: null,
  clockShown: null,
  grade: null,
  checkMethod: n === 1 ? ('back' as const) : null,
  errorKind: outcome === 'wrong' ? ('relation' as const) : null,
  estimateInBand: n === 1 ? true : null,
  consulted: n === 1 ? (true as const) : null,
  calculator: n === 1 ? (true as const) : null,
  skipReason: null,
  explained: null,
})
const RELATORIO: ActivityAssessmentReport = {
  format: 'assessment',
  total: 3,
  correct: 1,
  wrong: 1,
  blank: 1,
  recorded: 0,
  durationSeconds: 900,
  canguru: null,
  questions: [pergunta(1, 'correct', 49), pergunta(2, 'wrong', 41), pergunta(3, 'blank', 37)],
  practice: [],
  sections: [{ number: 1, from: 1, to: 3, activeSeconds: 600 }],
  readQuestions: null,
  readAloudTotal: null,
  markedQuestions: null,
  markedCorrect: null,
  checkedQuestions: null,
  checkedCorrect: null,
  clockShownQuestions: null,
  errorKinds: [{ kind: 'relation', questions: 1 }],
  plan: { strategy: 'two_passes', goalMinutes: 0, calculator: null },
  checkMethods: [{ method: 'back', questions: 1, correct: 1 }],
  estimates: { questions: 1, inBand: 1 },
  consultedQuestions: 1,
  calculatorQuestions: 1,
  skipReasons: null,
  obmep: null,
}

test('o resumo nas três vistas: você (tudo), o link para quem acompanha e o que o link não leva', async () => {
  const p = await montarNo(
    <ResumoDoRealizador
      titulo="Prova intermediária"
      completedAt="2027-02-01T13:45:00.000Z"
      report={RELATORIO}
    />,
  )
  const vista = () =>
    p.container
      .querySelector('[data-resumo-do-realizador]')
      ?.getAttribute('data-resumo-do-realizador')
  expect(vista()).toBe('tudo')
  expect(p.tem('Seu resumo · Prova intermediária')).toBe(true)
  expect(p.tem('Simulado autoral da plataforma. Não é prova oficial nem tem nota de corte.')).toBe(
    true,
  )
  expect(p.tem('Como fez')).toBe(true)
  expect(
    p.tem('fiz a conta de volta · estimou na faixa · abriu a consulta · usou a calculadora'),
  ).toBe(true)
  expect(p.tem('Para treinar e usar no dia a dia')).toBe(true)
  expect(p.tem('Jogo 20 · Sequências e somas:')).toBe(true)
  expect(p.tem('1 de 1')).toBe(true)
  expect(p.tem('Usou a calculadora em 1 e a consulta em 1.')).toBe(true)

  await p.tocar('O link para quem acompanha')
  expect(vista()).toBe('link')
  expect(p.tem('Como fez')).toBe(false)
  expect(p.tem('usou a calculadora')).toBe(false)
  expect(p.tem('Para treinar e usar no dia a dia')).toBe(false)
  expect(p.tem('Jogo 20 · Sequências e somas')).toBe(true)
  expect(p.tem('1 de 3')).toBe(true)

  await p.tocar('O que o link não leva')
  expect(vista()).toBe('fora')
  expect(p.tem('O que quem acompanha recebe no link')).toBe(true)
  expect(p.tem('Prova intermediária, entregue em 01/02/2027.')).toBe(true)
  expect(p.tem('O link expira em 30 dias, e você pode desfazer antes.')).toBe(true)
  expect(/adulto|respons[áa]vel/i.test(p.texto())).toBe(false)
})
