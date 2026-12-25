import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { simuladoDoConstrutorDeTeste, tentativaDoSimulado } from '../support/simulado-falso'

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

// A prova pequena do Construtor: 6 questões em 3 trechos de 2; a 2 e a 5 são de número (55 e
// 12 cm), as outras de escolha.
const publicacao = simuladoDoConstrutorDeTeste()
const passos = publicacao.variants[0]?.steps ?? []
const definicao = (i: number) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
}
const certa = (i: number) => {
  const d = definicao(i)
  return d?.kind === 'choice' ? d.solution.answerId : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string
const LETRA = ['A', 'B', 'C', 'D', 'E'] as const
const letraDe = (id: string) => LETRA[['a', 'b', 'c', 'd', 'e'].indexOf(id)] as string
const TREINOS = Object.fromEntries(
  Array.from({ length: 25 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)

const montados: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const desmontar of montados.splice(0)) await desmontar()
  localStorage.clear()
  falado.length = 0
})

/** Monta o player do Construtor num DOM isolado e mexe só com toques. */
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
        faixa="construtor"
        initial={initial}
        api={api}
        onSair={() => saidas.push('saiu')}
        {...extra}
      />,
    ),
  )
  const esperar = async () => {
    for (let i = 0; i < 4; i++)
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
  /** A alternativa pela letra ("B"). */
  const marcar = async (letra: string) => {
    const achado = botoes().find((b) => nome(b).startsWith(`${letra}:`))
    if (!achado) throw new Error(`Alternativa ausente: ${letra}`)
    await act(async () => achado.click())
    await esperar()
  }
  /** Digita no teclado da tela. */
  const digitar = async (numero: string) => {
    for (const tecla of numero) await tocar(tecla)
  }
  const visor = () => container.querySelector('[data-visor]')?.textContent ?? null
  const texto = () => container.textContent ?? ''
  const tem = (trecho: string) => texto().includes(trecho)
  const tela = () => container.querySelector('[data-tela]')?.getAttribute('data-tela')
  /** Os chips do plano da prova (o aside), pelo nome. */
  const plano = () =>
    [
      ...container.querySelectorAll<HTMLButtonElement>('aside[aria-label="Plano da prova"] button'),
    ].map(nome)
  const rabiscos = () => container.querySelectorAll('svg[data-rabisco] path').length
  /** Um traço com o mouse (ou o dedo) sobre a camada do rabisco. */
  const riscar = async () => {
    const camada = container.querySelector('svg[data-rabisco]')
    if (!camada) throw new Error('Sem a camada do rabisco.')
    const Evento =
      (window as unknown as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent
    const evento = (tipo: string, x: number, y: number) =>
      new Evento(tipo, { bubbles: true, clientX: x, clientY: y, pointerId: 1 } as MouseEventInit)
    await act(async () => {
      camada.dispatchEvent(evento('pointerdown', 20, 20))
      camada.dispatchEvent(evento('pointermove', 60, 40))
      camada.dispatchEvent(evento('pointermove', 120, 90))
      camada.dispatchEvent(evento('pointerup', 120, 90))
    })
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
    visor,
    texto,
    tem,
    tela,
    plano,
    rabiscos,
    riscar,
    botoes,
    nome,
    achar,
    saidas,
    desmontar,
    container,
  }
}

test('só com toques: escolha e número, bandeirinha, plano, pausa, rabisco, entregar com branco e a correção', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const abertos: string[] = []
  const p = await montar(tentativa.view(), tentativa.api, {
    treinos: async () => TREINOS,
    abrirTreino: (href) => abertos.push(href),
  })
  const interacoes = () => tentativa.chamadas.filter((c) => c.metodo === 'interact')
  const ultima = () => interacoes().at(-1)

  // 1 · Abertura, com o plano da prova ao lado (vazio).
  expect(p.tela()).toBe('inicio')
  expect(p.tem('Simulado do Construtor')).toBe(true)
  expect(p.tem('Hoje é dia de simulado')).toBe(true)
  expect(p.tem('6 questões, em 3 trechos de 2')).toBe(true)
  expect(p.tem('com alternativas ou com um número para escrever')).toBe(true)
  expect(p.tem('Marque para revisar depois')).toBe(true)
  expect(p.plano()).toHaveLength(6)
  expect(p.plano()[0]).toBe('Questão 1, sem resposta')
  await p.tocar('Começar o simulado')

  // 2 · Escolha: tocar marca e salva.
  expect(p.tela()).toBe('questao')
  expect(p.tem('Trecho 1 de 3 · Questão 1 de 6')).toBe(true)
  expect(p.botoes().filter((b) => /^[A-E]: /.test(p.nome(b)))).toHaveLength(5)
  await p.marcar(letraDe(certa(0)))
  expect(ultima()).toMatchObject({ action: 'save', choiceId: certa(0) })
  expect(ultima()?.support?.flagged).toBe(false)

  // A bandeirinha: vai com a mesma resposta e aparece no plano e na barra.
  await p.tocar('Revisar depois')
  expect(ultima()).toMatchObject({ action: 'save', choiceId: certa(0) })
  expect(ultima()?.support?.flagged).toBe(true)
  expect(p.tem('Marcada para revisar')).toBe(true)
  expect(p.tem('Guardei a bandeirinha. Ela aparece no plano da prova.')).toBe(true)
  expect(p.plano()[0]).toBe('Questão 1, respondida, marcada para revisar')
  expect(p.container.querySelectorAll('aside [data-bolinha]')).toHaveLength(1)
  expect(p.container.querySelector('[data-segmento="marcada"]') !== null).toBe(true)

  // O rabisco: só do aparelho (nenhuma chamada), apaga e some ao trocar de questão.
  const antesDoRabisco = tentativa.chamadas.length
  await p.tocar('Rabiscar na figura')
  expect(p.container.querySelector('svg[data-rabisco="ligado"]') !== null).toBe(true)
  await p.riscar()
  expect(p.rabiscos()).toBe(1)
  expect(p.tem('Apagar rabiscos')).toBe(true)
  await p.tocar('Apagar rabiscos')
  expect(p.rabiscos()).toBe(0)
  await p.riscar()
  await p.riscar()
  expect(p.rabiscos()).toBe(2)
  expect(tentativa.chamadas.length).toBe(antesDoRabisco)
  await p.tocar('Próxima')
  expect(p.rabiscos()).toBe(0)
  expect(p.container.querySelector('svg[data-rabisco="ligado"]') === null).toBe(true)

  // 3 · Número: o teclado da tela, até 4 algarismos; cada toque salva (a fila junta os toques).
  expect(p.tem('Questão 2 de 6 · resposta com números')).toBe(true)
  expect(p.botoes().some((b) => /^[A-E]: /.test(p.nome(b)))).toBe(false)
  expect(p.visor()).toBe('?')
  await p.digitar('8912')
  expect(p.visor()).toBe('8912')
  expect(p.achar('3')?.disabled).toBe(true)
  await p.tocar('Apagar o último número')
  expect(p.visor()).toBe('891')
  await p.tocar('Limpar')
  expect(p.visor()).toBe('?')
  await p.digitar('89')
  expect(p.visor()).toBe('89')
  expect(p.tem('Guardado. Dá para mudar até entregar')).toBe(true)
  expect(ultima()).toMatchObject({ action: 'save', answer: '89' })
  await p.tocar('Guardar e seguir')

  // 4 · A pausa, com as marcadas.
  expect(p.tela()).toBe('pausa')
  expect(p.tem('Fim do trecho 1 de 3')).toBe(true)
  expect(p.tem('2 de 6 questões já vistas')).toBe(true)
  expect(p.tem('Você marcou 1 questão para revisar.')).toBe(true)
  await p.tocar('Continuar')

  // A 3 pulada; a 4 errada, marcada e desmarcada (vale a mais nova).
  expect(p.tem('Questão 3 de 6')).toBe(true)
  await p.tocar('Pular por agora')
  expect(p.tem('Tudo bem. Ela fica no plano para depois.')).toBe(true)
  await p.marcar(letraDe(errada(3)))
  await p.tocar('Revisar depois')
  await p.tocar('Marcada para revisar')
  expect(p.tem('Tirei a bandeirinha.')).toBe(true)
  expect(ultima()?.support?.flagged).toBe(false)
  await p.tocar('Próxima')
  expect(p.tela()).toBe('pausa')
  await p.tocar('Ver o plano da prova')

  // 5 · O plano em tela cheia: respondida, pulada, sem resposta e a marcada.
  expect(p.tela()).toBe('revisar')
  expect(p.tem('O plano da prova')).toBe(true)
  expect(p.tem('As com bolinha amarela você marcou para revisar.')).toBe(true)
  const mapa = p
    .botoes()
    .filter((b) => !b.closest('aside'))
    .map(p.nome)
    .filter((n) => n.startsWith('Questão '))
  expect(mapa).toEqual([
    'Questão 1, respondida, marcada para revisar',
    'Questão 2, respondida',
    'Questão 3, pulada',
    'Questão 4, respondida',
    'Questão 5, sem resposta',
    'Questão 6, sem resposta',
  ])
  // Tocar abre a questão (a 6 pelo chip do plano ao lado).
  const chip6 = p
    .botoes()
    .find((b) => b.closest('aside') && p.nome(b) === 'Questão 6, sem resposta')
  await act(async () => chip6?.click())
  expect(p.tem('Trecho 3 de 3 · Questão 6 de 6')).toBe(true)
  await p.marcar(letraDe(certa(5)))
  await p.tocar('Ir para o plano')

  // Entregar: o aviso conta as que faltam e as marcadas.
  await p.tocar('Entregar o simulado')
  expect(p.tem('Faltam 2 questões e 1 marcada para revisar. Quer entregar mesmo assim?')).toBe(true)
  await p.tocar('Entregar assim')

  // Cada questão uma vez: a escolha, o número, o branco de escolha e o de número (blank: true),
  // com a bandeirinha de agora.
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues).toHaveLength(6)
  expect(entregues[0]).toMatchObject({ choiceId: certa(0) })
  expect(entregues[0]?.support?.flagged).toBe(true)
  expect(entregues[1]).toMatchObject({ answer: '89' })
  expect(entregues[1]?.blank).toBeUndefined()
  expect(entregues[2]).toMatchObject({ choiceId: 'blank' })
  expect(entregues[3]).toMatchObject({ choiceId: errada(3) })
  expect(entregues[3]?.support?.flagged).toBe(false)
  expect(entregues[4]).toMatchObject({ answer: '', blank: true })
  expect(entregues[5]).toMatchObject({ choiceId: certa(5) })
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('complete')

  // 6 · O resultado: quadradinhos e o "Vale treinar" com o tema e o jogo.
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Você entregou o simulado')).toBe(true)
  expect(p.tem('Acertou 2 de 6')).toBe(true)
  expect(p.tem('2. Escolher a operação e conferir · jogo 18')).toBe(true)
  expect(p.tem('5. A unidade de medida importa · jogo 22')).toBe(true)
  expect(p.tem('e mais')).toBe(false)

  // 7 · A correção da numérica errada: a resposta (answerText), o porquê e o Treinar.
  await p.tocar('Ver a correção')
  expect(p.tela()).toBe('correcao')
  expect(p.tem('Correção · Questão 2 de 6')).toBe(true)
  expect(p.tem('A resposta:55')).toBe(true)
  expect(p.tem('Sua resposta:89. Somou as 17 em vez de tirar.')).toBe(true)
  expect(p.tem('Como pensar:Três caixas de 24 dão 72 figurinhas; tirando 17, ficam 55.')).toBe(true)
  await p.tocar('Treinar: jogo 18 · A encomenda das caixas')
  expect(abertos).toEqual(['#jogo-18'])

  // A de número em branco, pelo plano ao lado: "ficou em branco" e a resposta com a unidade.
  const chip5 = p
    .botoes()
    .find((b) => b.closest('aside') && p.nome(b) === 'Questão 5, vale treinar')
  await act(async () => chip5?.click())
  expect(p.tem('Correção · Questão 5 de 6')).toBe(true)
  expect(p.tem('A resposta:12 cm')).toBe(true)
  expect(p.tem('Sua resposta:ficou em branco. Tudo bem.')).toBe(true)
  await p.tocar('Anterior')
  expect(p.tem('Correção · Questão 4 de 6')).toBe(true)
  expect(
    [...p.container.querySelectorAll('li[aria-label]')].some((li) =>
      li.getAttribute('aria-label')?.endsWith('(sua)'),
    ),
  ).toBe(true)
})

test('ao reabrir, o número e a bandeirinha voltam do servidor; a numérica certa diz "55, a certa!"', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true })
  expect(p.tem('Questão 1 de 6')).toBe(true)
  await p.tocar('Revisar depois')
  // A bandeirinha sem resposta vai com a escolha vazia.
  expect(tentativa.chamadas.at(-1)).toMatchObject({ action: 'save', choiceId: null })
  await p.tocar('Próxima')
  await p.digitar('55')
  await p.tocar('Sair e continuar depois')
  expect(p.saidas).toEqual(['saiu'])
  await p.desmontar()
  localStorage.clear()

  // Outro aparelho (nada no armazenamento): abre na primeira sem resposta, com a bandeirinha da 1.
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api)
  expect(p2.tem('Questão 1 de 6')).toBe(true)
  expect(p2.tem('Marcada para revisar')).toBe(true)
  expect(p2.plano()[0]).toBe('Questão 1, sem resposta, marcada para revisar')
  expect(p2.plano()[1]).toBe('Questão 2, respondida')
  await p2.tocar('Questão 2, respondida')
  expect(p2.visor()).toBe('55')
  await p2.desmontar()

  // Entregue com a certa na de número: "55, a certa!"; sem os jogos, o Treinar some.
  const entregue = tentativaDoSimulado(publicacao, {
    respostas: [certa(0), '55', null, errada(3), null, certa(5)],
  })
  const p3 = await montar(entregue.view(), entregue.api, { treinos: async () => ({}) })
  expect(p3.tela()).toBe('resultado')
  expect(p3.tem('Acertou 3 de 6')).toBe(true)
  await p3.tocar('Questão 2, acertou')
  expect(p3.tem('Sua resposta:55, a certa!')).toBe(true)
  expect(p3.tem('A resposta:55')).toBe(true)
  expect(p3.botoes().some((b) => p3.nome(b).startsWith('Treinar'))).toBe(false)
  expect(entregue.chamadas.filter((c) => c.metodo !== 'get')).toHaveLength(0)
})

test('Educação financeira: a errada leva à missão que treina o assunto', async () => {
  const variante = publicacao.variants[0]
  if (!variante) throw new Error('sem variante')
  const financas = {
    ...publicacao,
    variants: [
      {
        ...variante,
        steps: variante.steps.map((step, i) =>
          i === 3 && step.learning
            ? {
                ...step,
                learning: {
                  ...step.learning,
                  skillKey: 'educacao-financeira-ma01',
                  problemFamilyKey: 'simulado-construtor:educacao-financeira:v3-1:peso-4:missao-07',
                },
              }
            : step,
        ),
      },
    ],
  }
  const entregue = tentativaDoSimulado(financas, {
    respostas: [certa(0), '55', certa(2), errada(3), null, certa(5)],
  })
  const pedidos: unknown[] = []
  const p = await montar(entregue.view(), entregue.api, {
    treinos: async (prova) => {
      pedidos.push(prova)
      return { 7: '/bibliotecas/financas?jogo=7' }
    },
  })
  expect(pedidos).toEqual([{ financas: true }])
  expect(p.tem('· missão 07')).toBe(true)
  await p.tocar('Questão 4, vale treinar')
  expect(p.botoes().some((b) => p.nome(b) === 'Treinar: missão 07')).toBe(true)
  await p.desmontar()
})

test('no celular: o contador abre o plano; Revisar, Pular e Próxima embaixo', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 390,
  })
  try {
    const tentativa = tentativaDoSimulado(publicacao)
    const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true })
    expect(p.container.querySelector('[data-retrato]') !== null).toBe(true)
    expect(p.container.querySelector('aside') === null).toBe(true)
    expect(p.achar('Pular') !== undefined).toBe(true)
    await p.tocar('Revisar depois')
    expect(tentativa.chamadas.at(-1)?.support?.flagged).toBe(true)
    await p.tocar('Questão 1 de 6. Ver o plano da prova')
    expect(p.tela()).toBe('revisar')
    expect(p.tem('falta')).toBe(true)
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})
