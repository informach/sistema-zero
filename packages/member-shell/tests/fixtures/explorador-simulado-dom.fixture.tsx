import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { chaveDoJogo } from '../../src/components/activity-library/explorador-simulado/treino-computacao'
import { simuladoPublicado, tentativaDoSimulado } from '../support/simulado-falso'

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

// A visibilidade da página, falsa: esconder e mostrar disparam o `visibilitychange`.
let visibilidade: DocumentVisibilityState = 'visible'
Object.defineProperty(document, 'visibilityState', {
  configurable: true,
  get: () => visibilidade,
})

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { SimuladoDoExplorador } = await import(
  '../../src/components/activity-library/explorador-simulado/simulado-do-explorador'
)

const publicacao = simuladoPublicado('mirim-1-fase-1')
const passos = publicacao.variants[0]?.steps ?? []
/** A certa de cada questão, do gabarito editorial (só o teste vê). */
const certas = passos.map((step) =>
  step.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? step.workspace.interaction.solution.answerId
    : '',
)
const porque = (i: number, escolha: string) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? (step.workspace.interaction.solution.feedbackByChoiceId[escolha] ?? '')
    : ''
}
const comoPensar = (i: number) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? step.workspace.interaction.solution.explanation
    : ''
}

const montados: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const desmontar of montados.splice(0)) await desmontar()
  localStorage.clear()
  falado.length = 0
  visibilidade = 'visible'
})

async function mudarVisibilidade(valor: DocumentVisibilityState) {
  visibilidade = valor
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

/** Monta o player num DOM isolado e mexe só com toques (pelo nome acessível ou pelo texto). */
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
  const tocar = async (rotulo: string) => {
    const achado =
      botoes().find((b) => nome(b) === rotulo) ??
      botoes().find((b) => (b.textContent ?? '').trim() === rotulo)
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
  const texto = () => container.textContent ?? ''
  const tem = (trecho: string) => texto().includes(trecho)
  const tela = () => container.querySelector('[data-tela]')?.getAttribute('data-tela')
  const desmontar = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  montados.push(desmontar)
  return { tocar, marcar, texto, tem, tela, botoes, nome, esperar, saidas, desmontar }
}

const LETRA = ['A', 'B', 'C', 'D', 'E'] as const
const letraDe = (id: string) => LETRA[['a', 'b', 'c', 'd', 'e'].indexOf(id)] as string
/** Uma errada qualquer da questão (a primeira letra que não é a certa). */
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certas[i]) as string

test('só com toques: abertura, 5 questões, pausa, pular, sair e voltar, entregar faltando e a correção', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const treinosPedidos: string[] = []
  const abertos: string[] = []
  const p = await montar(tentativa.view(), tentativa.api, {
    treinos: async () => {
      treinosPedidos.push('pediu')
      return Object.fromEntries(
        Array.from({ length: 32 }, (_, i) => [
          chaveDoJogo('basico', i + 1),
          `#jogo-${String(i + 1).padStart(2, '0')}`,
        ]),
      )
    },
    abrirTreino: (href) => abertos.push(href),
  })

  // 1 · Abertura: os números vêm da prova (15 em 3 trechos de 5); sem relógio.
  expect(p.tela()).toBe('inicio')
  expect(p.tem('Hoje é dia de simulado!')).toBe(true)
  expect(p.tem('15 questões, em 3 trechos de 5')).toBe(true)
  expect(p.tem('Ninguém diz se acertou')).toBe(true)
  expect(p.tem('Não tem relógio na tela. Leva uns 45 minutos, com as pausas.')).toBe(true)
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('Hoje é dia de simulado!')
  await p.tocar('Começar')

  // 2 · A questão: trecho, enunciado, cinco alternativas; tocar marca e salva (sem resultado).
  expect(p.tela()).toBe('questao')
  expect(p.tem('Trecho 1 de 3 · Questão 1 de 15')).toBe(true)
  expect(p.tem('Que número falta? 5 mais o número escondido dá 9.')).toBe(true)
  expect(p.botoes().filter((b) => /^[A-E]: /.test(p.nome(b)))).toHaveLength(5)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('A, 14. B, 9. C, 4. D, 3. E, 5.')

  // Q1 certa, mas antes marca outra e muda: o último toque é o que vale.
  await p.marcar('B')
  await p.marcar(letraDe(certas[0] as string))
  const marcada = p.botoes().find((b) => b.getAttribute('aria-pressed') === 'true')
  expect(marcada ? p.nome(marcada) : null).toBe('C: 4')
  expect(p.tem('Marcado! Você pode mudar até entregar.')).toBe(true)
  await p.tocar('Próxima')
  // Q2 errada, Q3–Q5 certas.
  const escolhas: Record<number, string> = {
    0: certas[0] as string,
    1: errada(1),
    2: certas[2] as string,
    3: certas[3] as string,
    4: certas[4] as string,
  }
  for (const i of [1, 2, 3, 4]) {
    expect(p.tem(`Questão ${i + 1} de 15`)).toBe(true)
    await p.marcar(letraDe(escolhas[i] as string))
    await p.tocar('Próxima')
  }
  // Nada de acerto na tela antes de entregar.
  expect(p.tem('Acertou')).toBe(false)
  expect(p.tem('certa')).toBe(false)
  const salvas = tentativa.chamadas.filter((c) => c.action === 'save')
  expect(salvas.map((c) => c.choiceId)).toEqual([
    'b',
    certas[0] as string,
    escolhas[1],
    escolhas[2],
    escolhas[3],
    escolhas[4],
  ])
  expect(tentativa.chamadas.some((c) => c.action === 'submit')).toBe(false)

  // 3 · A pausa depois do trecho 1.
  expect(p.tela()).toBe('pausa')
  expect(p.tem('Fim do trecho 1 de 3!')).toBe(true)
  expect(p.tem('Você já passou por 5 das 15 questões.')).toBe(true)
  expect(p.tem('Trecho 1 ✓')).toBe(true)
  expect(p.tem('Respire fundo e estique os braços.')).toBe(true)
  await p.tocar('Continuar')

  // Pular a 6, responder a 7 e sair pela seta: guarda e pausa.
  expect(p.tem('Trecho 2 de 3 · Questão 6 de 15')).toBe(true)
  await p.tocar('Pular por agora')
  expect(p.tem('Tudo bem! Dá para voltar depois.')).toBe(true)
  expect(p.tem('Questão 7 de 15')).toBe(true)
  escolhas[6] = certas[6] as string
  await p.marcar(letraDe(escolhas[6]))
  await p.tocar('Próxima')
  expect(p.tem('Questão 8 de 15')).toBe(true)
  await p.tocar('Sair e continuar depois')
  expect(p.saidas).toEqual(['saiu'])
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('pause')
  await p.desmontar()

  // Voltar outro dia: abre na mesma questão (8), com a 6 pulada e a resposta da 7 guardada.
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, {
    treinos: async () => {
      treinosPedidos.push('pediu')
      return Object.fromEntries(
        Array.from({ length: 32 }, (_, i) => [
          chaveDoJogo('basico', i + 1),
          `#jogo-${String(i + 1).padStart(2, '0')}`,
        ]),
      )
    },
    abrirTreino: (href) => abertos.push(href),
  })
  expect(p2.tela()).toBe('questao')
  expect(p2.tem('Questão 8 de 15')).toBe(true)
  escolhas[7] = certas[7] as string
  await p2.marcar(letraDe(escolhas[7]))
  // A tentativa estava pausada: retoma antes de salvar.
  const depoisDaVolta = tentativa.chamadas.slice(-2).map((c) => c.metodo)
  expect(depoisDaVolta).toEqual(['resume', 'interact'])
  // 9 e 10 sem resposta.
  for (const n of [9, 10]) {
    await p2.tocar('Próxima')
    expect(p2.tem(`Questão ${n} de 15`)).toBe(true)
  }
  await p2.tocar('Próxima')
  // Fim do trecho 2: a pausa, e dali o mapa das questões.
  expect(p2.tem('Fim do trecho 2 de 3!')).toBe(true)
  await p2.tocar('Ver as questões')

  // 4 · As questões: respondida, pulada, sem resposta.
  expect(p2.tela()).toBe('revisar')
  expect(p2.tem('As 15 questões')).toBe(true)
  const mapa = p2
    .botoes()
    .map(p2.nome)
    .filter((n) => n.startsWith('Questão '))
  expect(mapa).toHaveLength(15)
  expect(mapa[0]).toBe('Questão 1, respondida')
  expect(mapa[5]).toBe('Questão 6, pulada')
  expect(mapa[8]).toBe('Questão 9, sem resposta')
  await p2.tocar('Entregar o simulado')
  // Faltam 8 (6 e 9–15): o aviso, sem janela que trava.
  expect(p2.tem('Faltam 8 questões. Quer entregar mesmo assim?')).toBe(true)
  await p2.tocar('Voltar às questões')
  expect(p2.tem('Faltam 8 questões.')).toBe(false)
  await p2.tocar('Entregar o simulado')
  await p2.tocar('Entregar assim')

  // Entregou: cada questão uma vez, com o branco nas que faltaram, e depois encerra.
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues).toHaveLength(15)
  expect(entregues.map((c) => c.choiceId)).toEqual(
    Array.from({ length: 15 }, (_, i) => escolhas[i] ?? 'blank'),
  )
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('complete')

  // 5 · O resultado.
  const acertos = Array.from({ length: 15 }, (_, i) => escolhas[i] === certas[i]).filter(
    Boolean,
  ).length
  expect(p2.tela()).toBe('resultado')
  expect(p2.tem('Você entregou o simulado!')).toBe(true)
  expect(p2.tem(`Acertou ${acertos} de 15`)).toBe(true)
  expect(p2.tem('Vale treinar')).toBe(true)
  expect(p2.tem('2. Centenas e o valor de cada casa')).toBe(true)
  expect(p2.tem('e mais')).toBe(true)
  const quadrados = p2
    .botoes()
    .map(p2.nome)
    .filter((n) => /^Questão \d+, /.test(n))
  expect(quadrados[0]).toBe('Questão 1, acertou')
  expect(quadrados[1]).toBe('Questão 2, vale treinar')
  expect(treinosPedidos).toEqual(['pediu'])

  // 6 · A correção abre na primeira errada (a 2): a sua, a certa, o porquê e o caminho.
  await p2.tocar('Ver a correção')
  expect(p2.tela()).toBe('correcao')
  expect(p2.tem('Correção · Questão 2 de 15')).toBe(true)
  expect(p2.tem('Sua resposta:')).toBe(true)
  expect(p2.tem(`${letraDe(escolhas[1] as string)}. ${porque(1, escolhas[1] as string)}`)).toBe(
    true,
  )
  expect(p2.tem('Como pensar:')).toBe(true)
  expect(p2.tem(comoPensar(1))).toBe(true)
  const alternativas = [...document.querySelectorAll('li[aria-label]')].map((li) =>
    li.getAttribute('aria-label'),
  )
  expect(alternativas.filter((n) => n?.endsWith('(certa)'))).toHaveLength(1)
  expect(alternativas.filter((n) => n?.endsWith('(sua)'))).toHaveLength(1)
  await p2.tocar('Treinar: jogo 19 · O depósito de blocos')
  expect(abertos).toEqual(['#jogo-19'])

  // A 3 acertou; a 6 ficou em branco.
  await p2.tocar('Próxima')
  expect(p2.tem('Correção · Questão 3 de 15')).toBe(true)
  expect(p2.tem(`${letraDe(certas[2] as string)}, a certa!`)).toBe(true)
  expect(
    [...document.querySelectorAll('li[aria-label]')].some((li) =>
      li.getAttribute('aria-label')?.endsWith('(sua · certa)'),
    ),
  ).toBe(true)
  await p2.tocar('Resultado')
  await p2.tocar('Questão 6, vale treinar')
  expect(p2.tem('Correção · Questão 6 de 15')).toBe(true)
  expect(p2.tem('ficou em branco. Tudo bem!')).toBe(true)
  await p2.tocar('Resultado')
  expect(p2.tela()).toBe('resultado')
})

test('a entrega que cai não perde nada: tenta de novo sem reenviar o que já foi', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true })
  expect(p.tem('Questão 1 de 15')).toBe(true)
  await p.marcar('A')
  // Até o fim pelas Próximas (e o Continuar das pausas).
  for (let passo = 0; passo < 20 && p.tela() !== 'revisar'; passo++)
    await p.tocar(
      p.tela() === 'pausa'
        ? 'Continuar'
        : p.tem('Revisar e entregar')
          ? 'Revisar e entregar'
          : 'Próxima',
    )
  expect(p.tela()).toBe('revisar')
  tentativa.falhar('complete')
  await p.tocar('Entregar o simulado')
  expect(p.tem('Faltam 14 questões. Quer entregar mesmo assim?')).toBe(true)
  await p.tocar('Entregar assim')
  expect(p.tem('Não deu para entregar agora. Suas respostas continuam aqui. Tente de novo.')).toBe(
    true,
  )
  expect(tentativa.chamadas.filter((c) => c.action === 'submit')).toHaveLength(15)
  await p.tocar('Tentar de novo')
  // Os 15 envios já estavam lá: só o encerramento repete.
  expect(tentativa.chamadas.filter((c) => c.action === 'submit')).toHaveLength(15)
  expect(p.tela()).toBe('resultado')
  expect(p.tem(`Acertou ${certas[0] === 'a' ? 1 : 0} de 15`)).toBe(true)
})

test('prova já encerrada abre no resultado; sem os jogos achados, o Treinar some', async () => {
  const respostas = certas.map((id, i) => (i % 3 === 0 ? id : i % 3 === 1 ? errada(i) : null))
  const tentativa = tentativaDoSimulado(publicacao, { respostas })
  const p = await montar(tentativa.view(), tentativa.api, { treinos: async () => ({}) })
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Acertou 5 de 15')).toBe(true)
  await p.tocar('Ver a correção')
  expect(p.tem('Correção · Questão 2 de 15')).toBe(true)
  expect(p.tem('Como pensar:')).toBe(true)
  expect(p.botoes().some((b) => p.nome(b).startsWith('Treinar'))).toBe(false)
  // Nenhuma escrita numa prova encerrada.
  expect(tentativa.chamadas.filter((c) => c.metodo !== 'get')).toHaveLength(0)
})

test('o tempo na tela da questão e as leituras pedidas vão no apoio; pausa e página escondida não contam', async () => {
  let agora = 1_000
  const relogio = () => agora
  const tentativa = tentativaDoSimulado(publicacao)
  const apoio = (readAloud: number, activeSeconds: number) => ({
    access: readAloud > 0,
    solutionHint: false,
    openedHints: 0,
    readAloud,
    activeSeconds,
  })
  const ultimaSalva = () => tentativa.chamadas.filter((c) => c.action === 'save').at(-1)
  const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true, relogio })
  expect(p.tem('Questão 1 de 15')).toBe(true)

  // Q1: 40 s na tela, duas leituras pedidas e a escolha: o save leva os dois acumulados.
  agora += 40_000
  await p.tocar('Ouvir')
  await p.tocar('Ouvir')
  await p.marcar('A')
  expect(ultimaSalva()?.support).toEqual(apoio(2, 40))
  agora += 5_000
  await p.tocar('Próxima')

  // Q2: 10 s, a página escondida por 5 min (não conta), mais 2 s, e pula.
  agora += 10_000
  await mudarVisibilidade('hidden')
  agora += 5 * 60_000
  await mudarVisibilidade('visible')
  agora += 2_000
  await p.tocar('Pular por agora')

  // Q3 esquecida aberta por 25 min: o trecho seguido vale no máximo 10 min.
  expect(p.tem('Questão 3 de 15')).toBe(true)
  agora += 25 * 60_000
  await p.tocar('Sair e continuar depois')
  await p.desmontar()
  const guardado = JSON.parse(
    localStorage.getItem(`sz-simulado-explorador:${tentativa.attemptId}`) ?? 'null',
  ) as { puladas: number[]; ms: number[]; leituras: number[] }
  expect(guardado.puladas).toEqual([1])
  expect(guardado.ms.slice(0, 4)).toEqual([45_000, 12_000, 600_000, 0])
  expect(guardado.leituras.slice(0, 3)).toEqual([2, 0, 0])

  // Outro dia, no mesmo aparelho: continua somando de onde parou.
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, { relogio })
  expect(p2.tem('Questão 3 de 15')).toBe(true)
  agora += 20_000
  await p2.marcar('B')
  expect(ultimaSalva()?.support).toEqual(apoio(0, 620))

  // Q4 e Q5 sem tempo; 15 min na pausa e 1 min nas questões não entram em nenhuma.
  await p2.tocar('Próxima')
  await p2.tocar('Próxima')
  await p2.tocar('Próxima')
  expect(p2.tela()).toBe('pausa')
  agora += 15 * 60_000
  await p2.tocar('Ver as questões')
  agora += 60_000

  // A primeira entrega grava e a resposta se perde: a repetição é o MESMO comando.
  tentativa.falharDepois('interact')
  await p2.tocar('Entregar o simulado')
  await p2.tocar('Entregar assim')
  expect(p2.tem('Não deu para entregar agora.')).toBe(true)
  await p2.tocar('Tentar de novo')
  expect(p2.tela()).toBe('resultado')
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues).toHaveLength(16)
  expect(entregues[1]?.stepId).toBe(entregues[0]?.stepId)
  expect(entregues[1]?.operationId).toBe(entregues[0]?.operationId)
  expect(entregues[1]?.support).toEqual(entregues[0]?.support)

  const enviada = (i: number) => entregues.filter((c) => c.stepId === passos[i]?.id).at(-1)
  expect(enviada(0)).toMatchObject({ choiceId: 'a', support: apoio(2, 45) })
  // A pulada vai em branco com o tempo dela.
  expect(enviada(1)).toMatchObject({ choiceId: 'blank', support: apoio(0, 12) })
  expect(enviada(2)).toMatchObject({ choiceId: 'b', support: apoio(0, 620) })
  for (const i of [3, 4, 5, 14]) expect(enviada(i)?.support).toEqual(apoio(0, 0))
  // O "servidor" fica com o maior valor declarado de cada questão.
  expect(tentativa.apoios().slice(0, 3)).toEqual([apoio(2, 45), apoio(0, 12), apoio(0, 620)])
  expect(localStorage.getItem(`sz-simulado-explorador:${tentativa.attemptId}`)).toBeNull()
})
