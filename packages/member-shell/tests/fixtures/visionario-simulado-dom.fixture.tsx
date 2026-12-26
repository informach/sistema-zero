import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type {
  ActivityAssessmentPlan,
  ActivityAssessmentPlanInput,
} from '@sistemazero/core/activity-learning'
import { simuladoDoVisionarioDeTeste, tentativaDoSimulado } from '../support/simulado-falso'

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

const montados: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const desmontar of montados.splice(0)) await desmontar()
  localStorage.clear()
  falado.length = 0
})

/** O plano da prova no "servidor", falso: guarda o que chega e pode cair (rede). */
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
  let cair = false
  return {
    plano: {
      ler: async () => atual,
      gravar: async (input: ActivityAssessmentPlanInput) => {
        gravados.push(input)
        if (cair) throw new Error('Sem conexão.')
        atual = { ...atual, ...input }
        return atual
      },
    },
    gravados,
    cair: (sim: boolean) => {
      cair = sim
    },
  }
}

/** Monta o player do Visionário num DOM isolado e mexe só com toques. */
async function montar(
  initial: ActivityPlayerView,
  api: ReturnType<typeof tentativaDoSimulado>['api'],
  extra: Partial<Parameters<typeof SimuladoDoExplorador>[0]> = {},
) {
  const saidas: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <SimuladoDoExplorador
        faixa="visionario"
        initial={initial}
        api={api}
        onSair={() => saidas.push('saiu')}
        {...extra}
      />,
    ),
  )
  const esperar = async () => {
    for (let i = 0; i < 6; i++)
      await act(async () => {
        await new Promise((ok) => setTimeout(ok, 0))
      })
  }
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
  const digitar = async (numero: string) => {
    for (const tecla of numero) await tocar(tecla)
  }
  const escrever = async (texto: string, parte = 'claim') => {
    const campo = container.querySelector<HTMLTextAreaElement>(`textarea[data-parte="${parte}"]`)
    if (!campo) throw new Error(`Sem o campo: ${parte}.`)
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
    await act(async () => {
      setter?.call(campo, texto)
      campo.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await esperar()
  }
  const desenhar = async () => {
    const quadro = container.querySelector('svg[data-quadro]')
    if (!quadro) throw new Error('Sem o quadro.')
    const Evento =
      (window as unknown as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent
    const evento = (tipo: string, x: number, y: number) =>
      new Evento(tipo, { bubbles: true, clientX: x, clientY: y, pointerId: 1 } as MouseEventInit)
    await act(async () => {
      quadro.dispatchEvent(evento('pointerdown', 20, 20))
      quadro.dispatchEvent(evento('pointermove', 80, 60))
      quadro.dispatchEvent(evento('pointerup', 80, 60))
    })
    await esperar()
  }
  const visor = () => container.querySelector('[data-visor]')?.textContent ?? null
  const texto = () => container.textContent ?? ''
  const tem = (trecho: string) => texto().includes(trecho)
  const tela = () => container.querySelector('[data-tela]')?.getAttribute('data-tela')
  const plano = () =>
    [
      ...container.querySelectorAll<HTMLButtonElement>('aside[aria-label="Plano da prova"] button'),
    ].map(nome)
  const ritmos = () =>
    [...container.querySelectorAll('aside [data-ritmo]')].map((s) => s.textContent ?? '')
  /** Na correção não há plano ao lado: outra questão abre pelas notas do resultado. */
  const corrigir = async (nota: string) => {
    if (tela() === 'correcao') await tocar('Resultado')
    await tocar(nota)
  }
  /** A opção cujo nome começa assim (o texto traz também a frase dela). */
  const opcao = (comeco: string) => botoes().find((b) => nome(b).startsWith(comeco))
  const escolher = async (comeco: string) => {
    await act(async () => opcao(comeco)?.click())
    await esperar()
  }
  const desmontar = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  montados.push(desmontar)
  return {
    tocar,
    marcar,
    digitar,
    escrever,
    desenhar,
    visor,
    texto,
    tem,
    tela,
    plano,
    ritmos,
    corrigir,
    opcao,
    escolher,
    botoes,
    nome,
    achar,
    saidas,
    desmontar,
    esperar,
    container,
  }
}

const pressionado = (b: HTMLButtonElement | undefined) => b?.getAttribute('aria-pressed')

// As provas pequenas do Visionário: a objetiva (9 questões de escolha e de número em 3 trechos de
// 3: o plano do dia vale) e a com a questão em itens (a 4: a, b e o item c com os rótulos).
const objetiva = simuladoDoVisionarioDeTeste({ objetiva: true })
const comItens = simuladoDoVisionarioDeTeste()
const certaEm = (publicacao: typeof objetiva) => (i: number) => {
  const step = publicacao.variants[0]?.steps[i]
  const d = step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
  return d?.kind === 'choice' ? d.solution.answerId : ''
}
const certa = certaEm(objetiva)
const LETRA = ['A', 'B', 'C', 'D', 'E'] as const
const letraDe = (id: string) => LETRA[['a', 'b', 'c', 'd', 'e'].indexOf(id)] as string
/** Muda o valor do controle deslizante (como o dedo faria). */
async function deslizar(container: HTMLElement, valor: number) {
  const campo = container.querySelector<HTMLInputElement>('input[type="range"]')
  if (!campo) throw new Error('Sem o controle do Investigue.')
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  await act(async () => {
    setter?.call(campo, String(valor))
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

test('só com toques: hoje eu faço, consulta, estimativa, pular com motivo, parar por hoje e voltar, a dica da segunda volta, o nível do adulto e a correção com o Investigue', async () => {
  const tentativa = tentativaDoSimulado(objetiva)
  const servidor = planoFalso(tentativa.attemptId)
  const p = await montar(tentativa.view(), tentativa.api, { plano: servidor.plano })
  const interacoes = () => tentativa.chamadas.filter((c) => c.metodo === 'interact')
  const ultima = () => interacoes().at(-1)

  // 1 · A abertura: estratégia, meta e "Hoje eu faço"; o que o adulto vê fica para o fim.
  expect(p.tela()).toBe('inicio')
  expect(p.tem('Matemática · Visionário')).toBe(true)
  expect(p.tem('OBMEP, nível 3: antes de começar, o seu plano')).toBe(true)
  expect(p.tem('Hoje eu faço')).toBe(true)
  expect(p.tem('O que o adulto vê, você escolhe no fim e muda quando quiser.')).toBe(true)
  expect(pressionado(p.achar('A prova toda (2h30)'))).toBe('true')
  await p.tocar('1 trecho hoje')
  expect(servidor.gravados).toEqual([{ todaySections: 1 }])
  expect(pressionado(p.achar('1 trecho hoje'))).toBe('true')
  await p.tocar('Começar o simulado')

  // 2 · A folha de consulta abre numa gaveta e manda `consulted` uma vez.
  expect(p.tela()).toBe('questao')
  await p.tocar('Folha de consulta')
  const folha = () => p.container.querySelector('[data-consulta]')
  expect(folha() !== null).toBe(true)
  expect(p.tem('Crescer por fator')).toBe(true)
  expect(ultima()).toMatchObject({ action: 'save', choiceId: null })
  expect(ultima()?.support?.consulted).toBe(true)
  const depoisDaConsulta = interacoes().length
  await p.tocar('Voltar à questão')
  await p.tocar('Folha de consulta')
  expect(interacoes().length).toBe(depoisDaConsulta)
  await p.tocar('Voltar à questão')
  expect(folha() === null).toBe(true)
  expect(p.container.querySelector('aside[aria-label="Plano da prova"]') !== null).toBe(true)

  // 3 · A estimativa, embaixo da figura: vale a mais nova; trocar pode, tirar não.
  expect(p.container.querySelector('[data-estimativa]') !== null).toBe(true)
  await p.tocar('muito')
  expect(ultima()?.support?.estimate).toBe(2)
  await p.tocar('perto do meio')
  expect(ultima()?.support?.estimate).toBe(1)
  await p.tocar('perto do meio')
  expect(pressionado(p.achar('perto do meio'))).toBe('true')
  await p.marcar(letraDe(certa(0)))
  expect(ultima()).toMatchObject({ choiceId: certa(0) })
  expect(ultima()?.support).toMatchObject({ estimate: 1, consulted: true })
  await p.tocar('Próxima')

  // 4 · Pular com motivo: "Voltar" desiste; o motivo vai no apoio; a pulada fica laranja.
  await p.tocar('Pular por agora')
  expect(p.tem('Por que vai pular?')).toBe(true)
  expect(p.achar('Próxima')).toBeUndefined()
  await p.tocar('Voltar')
  expect(p.tem('Por que vai pular?')).toBe(false)
  await p.tocar('Pular por agora')
  await p.tocar('A conta é longa')
  expect(ultima()?.support?.skipReason).toBe('long')
  expect(p.plano()).toContain('Questão 2, pulada')
  expect(p.tem('Pulada')).toBe(true)
  await p.tocar('Pular por agora')
  await p.tocar('Só pular')
  expect(ultima()?.support?.skipReason).toBe('none')

  // 5 · A pausa com o plano do dia cumprido: "Parar por hoje" sai, com tudo guardado.
  expect(p.tela()).toBe('pausa')
  expect(p.tem('Plano de hoje cumprido')).toBe(true)
  await p.tocar('Parar por hoje')
  expect(p.saidas).toEqual(['saiu'])
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('pause')
  await p.desmontar()

  // 6 · A volta abre no trecho seguinte, sem repetir a pausa.
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, {
    plano: servidor.plano,
  })
  expect(p2.tela()).toBe('questao')
  expect(p2.tem('Trecho 2 de 3 · Questão 4 de 9')).toBe(true)
  for (const i of [3, 4]) {
    await p2.marcar(letraDe(certa(i)))
    await p2.tocar('Próxima')
  }
  await p2.marcar(letraDe(certa(5)))
  await p2.tocar('Próxima')
  // Nesta sessão, o plano do dia (1 trecho) se cumpre de novo; dá para continuar.
  expect(p2.tem('Plano de hoje cumprido')).toBe(true)
  await p2.tocar('Continuar')
  await p2.marcar(letraDe(certa(6)))
  await p2.tocar('Próxima')
  await p2.digitar('12')
  await p2.tocar('Próxima')
  await p2.marcar(letraDe(certa(8)))
  await p2.tocar('Ir para o plano')

  // 7 · A segunda volta lembra o motivo e traz a dica.
  expect(p2.tela()).toBe('volta')
  expect(p2.tem('2 questões ficaram para a segunda volta:')).toBe(true)
  expect(p2.tem('2: a conta é longa')).toBe(true)
  await p2.tocar('Começar a segunda volta')
  expect(p2.tem('Segunda volta · você pulou: a conta é longa')).toBe(true)
  expect(p2.tem('Estime antes e risque as que fogem da faixa.')).toBe(true)
  await p2.digitar('68')
  await p2.tocar('Próxima')
  expect(p2.tem('Segunda volta · você pulou esta')).toBe(true)
  expect(p2.tem('na OBMEP, errar não desconta')).toBe(true)
  await p2.marcar(letraDe(certa(2)))
  await p2.tocar('Ir para o plano')
  expect(p2.tela()).toBe('revisar')
  await p2.tocar('Entregar o simulado')

  // 8 · O resultado: estimativas e consulta, os motivos e o nível do adulto.
  expect(p2.tela()).toBe('resultado')
  expect(p2.tem('Acertou 9 de 9')).toBe(true)
  expect(p2.tem('Estimativas: na faixa certa em 1 de 1.')).toBe(true)
  expect(p2.tem('Abriu a folha de consulta em 1 questão.')).toBe(true)
  expect(p2.tem('Pulou (a conta é longa): 2; acertou 1 depois.')).toBe(true)
  expect(p2.tem('Mostrar o processo ao adulto')).toBe(false)
  await p2.tocar('O que o adulto vê')
  expect(pressionado(p2.opcao('Acertos e tempo'))).toBe('true')
  expect(p2.opcao('Também o processo')?.textContent).toContain(
    'O adulto vê também como você conferiu, as estimativas',
  )
  await p2.escolher('Também o processo')
  expect(servidor.gravados.at(-1)).toEqual({ shareLevel: 'process' })
  expect(pressionado(p2.opcao('Também o processo'))).toBe('true')
  // Sem rede: o nível volta e aparece o aviso.
  servidor.cair(true)
  await p2.escolher('Só que fiz a prova')
  expect(servidor.gravados.at(-1)).toEqual({ shareLevel: 'done' })
  expect(pressionado(p2.opcao('Também o processo'))).toBe('true')
  expect(pressionado(p2.opcao('Só que fiz a prova'))).toBe('false')
  expect(p2.tem('Não deu para guardar agora. Tente de novo.')).toBe(true)
  servidor.cair(false)
  await p2.tocar('Voltar ao resultado')

  // 9 · A correção: a estimativa e o Investigue (a conta é do core).
  await p2.tocar('Ver a correção')
  expect(p2.tela()).toBe('correcao')
  expect(p2.tem('Correção · Questão 1 de 9')).toBe(true)
  expect(p2.tem('Sua estimativa: “perto do meio”, na faixa certa.')).toBe(true)
  expect(p2.tem('Investigue: mexa e veja a resposta mudar')).toBe(true)
  expect(p2.tem('Com 5 meses: plano A 2 500, plano B 2 488.')).toBe(true)
  await deslizar(p2.container, 10)
  await p2.esperar()
  expect(p2.tem('Com 10 meses: plano A 4 000, plano B 6 192.')).toBe(true)
  expect(p2.tem('O fator passou o acréscimo')).toBe(true)
  // 10 · Depois de entregar, cada nota abre a correção (nunca a questão).
  await p2.corrigir('Questão 3, acertou')
  expect(p2.tela()).toBe('correcao')
  expect(p2.tem('Correção · Questão 3 de 9')).toBe(true)
  expect(p2.tem('Você não estimou nesta. A resposta estava em “perto do meio”.')).toBe(true)
  expect(p2.container.querySelector('[data-investigue]') === null).toBe(true)
})

test('a 2ª fase: a consulta na questão em itens, o item c em parte com os rótulos, e o Investigue do modelo e dos dados', async () => {
  const tentativa = tentativaDoSimulado(comItens)
  const servidor = planoFalso(tentativa.attemptId)
  const p = await montar(tentativa.view(), tentativa.api, { plano: servidor.plano })
  const ultima = () => tentativa.chamadas.filter((c) => c.metodo === 'interact').at(-1)
  // Sem o plano do dia (a 2ª fase segue numa sessão).
  expect(p.tem('Hoje eu faço')).toBe(false)
  await p.tocar('Começar o simulado')
  await p.tocar('Questão 4, itens a, b e c, sem resposta')
  await p.tocar('Folha de consulta')
  expect(ultima()?.support?.consulted).toBe(true)
  await p.tocar('Voltar à questão')
  await p.digitar('10')
  await p.tocar('Próximo item')
  await p.tocar('Item c: falta')
  expect(p.tem('O que o modelo prevê')).toBe(true)
  expect(p.tem('Por que deixa de valer')).toBe(true)
  await p.escrever('Dia 21.', 'claim')
  await p.escrever('O público acaba.', 'reason')
  // A junção leva os rótulos da questão (o servidor falso confere como o de verdade).
  expect(ultima()).toMatchObject({
    action: 'save',
    answer: 'O que o modelo prevê: Dia 21.\nPor que deixa de valer: O público acaba.',
    parts: { claim: 'Dia 21.', reason: 'O público acaba.', check: '' },
  })
  expect(p.achar('Item c: em parte') !== undefined).toBe(true)
  await p.tocar('Revisar com os critérios')
  expect(p.tem('Expliquei o porquê, e não só o resultado?')).toBe(true)
  expect(p.tem('Ainda em branco: o que eu mudaria. Dá para guardar assim e voltar depois.')).toBe(
    true,
  )
  await p.tocar('Me dou 6')
  expect(ultima()).toMatchObject({ selfGrade: 6 })
  await p.escrever('Um teto.', 'check')
  expect(p.tem('Ainda em branco:')).toBe(false)
  expect(p.achar('Item c: revisado') !== undefined).toBe(true)
  await p.tocar('Questão 7, sem resposta')
  await p.tocar('Ir para o plano')
  await p.tocar('Ver o plano')
  await p.tocar('Entregar o simulado')
  await p.tocar('Entregar assim')
  expect(p.tela()).toBe('resultado')
  const entregue = tentativa.chamadas.find(
    (c) => c.action === 'submit' && c.parts?.check === 'Um teto.',
  )
  expect(entregue?.answer).toBe(
    'O que o modelo prevê: Dia 21.\nPor que deixa de valer: O público acaba.\nO que eu mudaria: Um teto.',
  )
  // O item c vale pela nota da própria pessoa (6), e dá para mudar vendo um jeito de resolver.
  expect(p.tem('Item c: 6 de 10 pontos, pela sua revisão.')).toBe(true)
  expect(p.tem('o adulto confere')).toBe(false)
  // Na correção da questão em itens, o Investigue do modelo e dos dados.
  await p.corrigir('Questão 4, item c, você se deu 6')
  expect(p.tem('Você confere pela rubrica')).toBe(true)
  expect(p.tem('do adulto')).toBe(false)
  await p.escolher('Me dou 10:')
  await p.tocar('Resultado')
  expect(p.tem('Item c: 10 de 10 pontos, pela sua revisão.')).toBe(true)
  await p.corrigir('Questão 4, item c, você se deu 10')
  expect(p.tem('Dois jeitos de resolver')).toBe(true)
  expect(p.container.querySelector('[data-investigue="model-vs-data"]') !== null).toBe(true)
  expect(p.tem('Investigue: a previsão, os dados e um modelo com teto')).toBe(true)
  expect(p.tem('Depois do dia 9, os dados desaceleram e se afastam da previsão.')).toBe(true)
  await deslizar(p.container, 20)
  await p.esperar()
  expect(p.tem('O vídeo tem 16 dias de dados.')).toBe(true)
  expect(p.tem('ainda sem dados')).toBe(true)
})

test('no tablet: o plano, a consulta e o tempo descem para o pé', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 1000,
  })
  try {
    const aoLado = (p: Awaited<ReturnType<typeof montar>>) =>
      p.container.querySelector('aside[aria-label="Plano da prova"]') !== null
    const objetivas = tentativaDoSimulado(objetiva)
    const p = await montar(objetivas.view(), objetivas.api)
    expect(p.container.querySelector('[data-tamanho="medio"]') !== null).toBe(true)
    await p.tocar('Começar o simulado')
    expect(aoLado(p)).toBe(false)
    expect(p.achar('Folha de consulta') !== undefined).toBe(true)
    await p.tocar('Mostrar o tempo')
    expect(p.tem('0 min de ')).toBe(true)
    await p.tocar('Plano da prova')
    expect(p.tela()).toBe('revisar')
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})

test('no celular: a consulta lembra a questão; "Pular" pede o motivo', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 390,
  })
  try {
    const tentativa = tentativaDoSimulado(objetiva)
    const p = await montar(tentativa.view(), tentativa.api, {})
    expect(p.container.querySelector('[data-tamanho="celular"]') !== null).toBe(true)
    expect(p.tem('Hoje eu faço')).toBe(true)
    expect(p.tem('O que o adulto vê, você escolhe no fim e muda quando quiser.')).toBe(true)
    await p.tocar('Começar')
    await p.tocar('Consulta')
    expect(p.container.querySelector('[data-consulta]') !== null).toBe(true)
    const lembrete = p.container.querySelector('[data-lembrete-da-questao]')?.textContent ?? ''
    expect(lembrete.startsWith('Questão 1: ')).toBe(true)
    await p.tocar('Voltar à questão')
    await p.tocar('Pular')
    expect(p.tem('Por que vai pular?')).toBe(true)
    await p.tocar('Quero pensar mais')
    expect(tentativa.chamadas.at(-1)?.support?.skipReason).toBe('think')
    expect(p.tem('Questão 2 de 9')).toBe(true)
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})
