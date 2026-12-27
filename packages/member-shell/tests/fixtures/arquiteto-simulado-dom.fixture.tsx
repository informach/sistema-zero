import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type {
  ActivityAssessmentPlan,
  ActivityAssessmentPlanInput,
} from '@sistemazero/core/activity-learning'
import type { MidiaDaExplicacao } from '../../src/components/activity-library/explorador-simulado/midia-da-explicacao'
import { simuladoDoArquitetoDeTeste, tentativaDoSimulado } from '../support/simulado-falso'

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

// A prova pequena do Arquiteto: 9 passos em 3 trechos de 3 (7 questões para a criança). Trecho 1:
// escolha, número (68 reais) e escolha; trecho 2: a questão em itens (a: 10; b: 19; c explicado em
// três partes); trecho 3: escolha, número (12 cm) e escolha.
const publicacao = simuladoDoArquitetoDeTeste()
const passos = publicacao.variants[0]?.steps ?? []
const certa = (i: number) => {
  const step = passos[i]
  const d = step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
  return d?.kind === 'choice' ? d.solution.answerId : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string
const LETRA = ['A', 'B', 'C', 'D', 'E'] as const
const letraDe = (id: string) => LETRA[['a', 'b', 'c', 'd', 'e'].indexOf(id)] as string
const JOGOS = Object.fromEntries(
  Array.from({ length: 25 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)

/** A mídia do item c, falsa: anota o que foi enviado e devolve a referência da rota. */
function midiaFalsa(view: ActivityPlayerView) {
  const enviados: { tipo: 'desenho' | 'fala'; stepId: string; tracos?: number }[] = []
  const pasta = (stepId: string) =>
    `creations/${view.attempt.profileId}/simulado/${view.attempt.id}/${stepId}`
  const midia: MidiaDaExplicacao = {
    enviarDesenho: async (stepId, png) => {
      enviados.push({
        tipo: 'desenho',
        stepId,
        tracos: (JSON.parse(await png.text()) as []).length,
      })
      return {
        ref: { key: `${pasta(stepId)}/desenho.png`, width: 640, height: 400, bytes: 2048 },
        url: 'https://r2.teste/desenho.png',
      }
    },
    enviarFala: async (stepId) => {
      enviados.push({ tipo: 'fala', stepId })
      return {
        ref: { key: `${pasta(stepId)}/fala.webm`, seconds: 4, bytes: 4096 },
        url: 'https://r2.teste/fala.webm',
      }
    },
    linkDoDesenho: async () => 'https://r2.teste/desenho.png',
    linkDaFala: async () => 'https://r2.teste/fala.webm',
    png: async (tracos) => new Blob([JSON.stringify(tracos)], { type: 'image/png' }),
  }
  return { midia, enviados }
}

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

/** Monta o player do Arquiteto num DOM isolado e mexe só com toques. */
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
        faixa="arquiteto"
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
    await tocar('Resultado')
    await tocar(nota)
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

test('só com toques: o plano, riscar, conferir por, vou verificar, as duas voltas, a entrega, o resultado e a correção', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const view = tentativa.view()
  const { midia } = midiaFalsa(view)
  const servidor = planoFalso(tentativa.attemptId)
  const abertos: string[] = []
  let agora = 0
  // A ficha já mostrou os cartões; ainda assim, a tentativa nova abre no plano.
  const p = await montar(view, tentativa.api, {
    pularAbertura: true,
    treinos: async () => JOGOS,
    abrirTreino: (href) => abertos.push(href),
    midia,
    plano: servidor.plano,
    relogio: () => agora,
  })
  const interacoes = () => tentativa.chamadas.filter((c) => c.metodo === 'interact')
  const ultima = () => interacoes().at(-1)

  // 1 · O plano: estratégia (duas voltas, o padrão) e meta por trecho, gravados pela prop.
  expect(p.tela()).toBe('inicio')
  expect(p.tem('Matemática · Arquiteto')).toBe(true)
  expect(p.tem('OBMEP, nível 2: antes de começar, o seu plano')).toBe(true)
  for (const cartao of [
    'Riscar alternativas',
    'Como conferi',
    'Vou verificar',
    'Correção com dois caminhos',
  ])
    expect(p.tem(cartao)).toBe(true)
  expect(pressionado(p.achar('Duas voltas: primeiro as que sei'))).toBe('true')
  expect(pressionado(p.achar('38 min'))).toBe('true')
  expect(p.achar('Mostrar o tempo') !== undefined).toBe(true)
  await p.tocar('45 min')
  await p.tocar('Na ordem, uma de cada vez')
  await p.tocar('Duas voltas: primeiro as que sei')
  expect(servidor.gravados).toEqual([
    { goalMinutes: 45 },
    { strategy: 'order' },
    { strategy: 'two_passes' },
  ])
  await p.tocar('Começar o simulado')
  expect(p.ritmos()[0]).toBe('meta 45 min')

  // 2 · Riscar: a riscada fica riscada e opaca, nunca some; a lista inteira vai no apoio.
  expect(p.tela()).toBe('questao')
  const e0 = letraDe(errada(0))
  await p.tocar(`Riscar a ${e0}`)
  expect(pressionado(p.achar(`Desfazer o risco da ${e0}`))).toBe('true')
  expect(
    p.botoes().some((b) => p.nome(b).startsWith(`${e0}:`) && p.nome(b).endsWith(', riscada')),
  ).toBe(true)
  expect(ultima()).toMatchObject({ action: 'save', choiceId: null })
  expect(ultima()?.support?.struck).toEqual([errada(0)])
  await p.tocar(`Desfazer o risco da ${e0}`)
  expect(ultima()?.support?.struck).toEqual([])

  // 3 · "Conferi por" só depois de responder; o método e "Vou verificar" se excluem.
  expect(p.achar('Estimei')).toBeUndefined()
  agora += 4 * 60_000
  await p.marcar(letraDe(certa(0)))
  await p.tocar('Estimei')
  expect(ultima()?.support).toMatchObject({
    checked: true,
    checkMethod: 'estimate',
    flagged: false,
  })
  expect(p.plano()[0]).toBe('Questão 1, respondida, conferida')
  expect(p.tem('Anotado: estimei.')).toBe(true)
  await p.tocar('Vou verificar depois')
  expect(ultima()?.support).toMatchObject({ checked: false, flagged: true })
  expect(ultima()?.support?.checkMethod).toBeUndefined()
  expect(pressionado(p.achar('Estimei'))).toBe('false')
  expect(p.plano()[0]).toBe('Questão 1, respondida, vai verificar')
  await p.tocar('Testei um caso')
  expect(ultima()?.support).toMatchObject({ checked: true, checkMethod: 'case', flagged: false })
  // Mudar a resposta tira o método (o Zappy diz).
  await p.marcar(e0)
  expect(ultima()).toMatchObject({ action: 'save', choiceId: errada(0) })
  expect(ultima()?.support).toMatchObject({ checked: false })
  expect(p.tem('Você mudou a resposta, então tirei o “como conferi”.')).toBe(true)
  expect(pressionado(p.achar('Testei um caso'))).toBe('false')
  // Risca a certa (o resultado conta).
  await p.tocar(`Riscar a ${letraDe(certa(0))}`)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('Na figura: ')
  await p.tocar('Próxima')

  // 4 · Pular por agora (número) e "Vou verificar" na 3.
  expect(p.tem('Questão 2 de 7')).toBe(true)
  expect(p.visor()).toBe('?reais')
  await p.tocar('Pular por agora')
  await p.marcar(letraDe(certa(2)))
  await p.tocar('Vou verificar depois')
  await p.tocar('Próxima')

  // 5 · A pausa: a meta, o tempo real do trecho, o que ficou e a dica; ajustar a meta.
  expect(p.tela()).toBe('pausa')
  expect(p.tem('Fim do trecho 1 de 3')).toBe(true)
  expect(p.tem('Meta deste trecho: 45 min. Você levou 4 min. Estratégia: duas voltas.')).toBe(true)
  expect(p.tem('1 sem resposta e 1 para verificar: entram na segunda volta.')).toBe(true)
  expect(p.tem('Dentro da meta. Se sobrar tempo no fim, ele vai para as que ficaram.')).toBe(true)
  await p.tocar('30 min')
  expect(servidor.gravados.at(-1)).toEqual({ goalMinutes: 30 })
  await p.tocar('Continuar')
  expect(p.ritmos()[0]).toBe('meta 30 min')

  // 6 · A questão em itens: a no teclado, b fica, c em três partes, revisado com os critérios.
  expect(p.tem('Questão 4 de 7')).toBe(true)
  await p.digitar('10')
  await p.tocar('Próximo item')
  await p.tocar('Item c: falta')
  await p.escrever('Não.', 'claim')
  await p.escrever('As cadeiras vêm de 2 em 2.', 'reason')
  await p.escrever('Com 4 mesas, 10.', 'check')
  const partes = { claim: 'Não.', reason: 'As cadeiras vêm de 2 em 2.', check: 'Com 4 mesas, 10.' }
  expect(ultima()).toMatchObject({
    action: 'save',
    answer:
      'O que vou mostrar: Não.\nPor quê: As cadeiras vêm de 2 em 2.\nComo conferi: Com 4 mesas, 10.',
    parts: partes,
  })
  await p.tocar('Revisar com os critérios')
  const criterios = () => [
    ...p.container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
  ]
  expect(criterios()).toHaveLength(3)
  expect(p.tem('Mostrei por que vale para qualquer caso?')).toBe(true)
  for (const k of [0, 1]) {
    const caixa = criterios()[k]
    await act(async () => caixa?.click())
    await p.esperar()
  }
  expect(p.tem('Pelos critérios marcados: 6 pontos (dois critérios). Você decide.')).toBe(true)
  await p.tocar('Me dou 6')
  expect(ultima()).toMatchObject({ action: 'save', selfGrade: 6, parts: partes })
  expect(p.achar('Item c: revisado') !== undefined).toBe(true)
  await p.tocar('Guardar e seguir')
  expect(p.tela()).toBe('pausa')
  await p.tocar('Continuar')

  // 7 · Trecho 3: uma errada, um erro típico no número, a última fica.
  await p.marcar(letraDe(errada(6)))
  await p.tocar('Próxima')
  await p.digitar('14')
  await p.tocar('Próxima')
  await p.tocar('Ir para o plano')

  // 8 · Duas voltas: "Primeira volta feita" e a segunda só pelas pendentes, na ordem.
  expect(p.tela()).toBe('volta')
  expect(p.tem('Primeira volta feita')).toBe(true)
  expect(p.container.querySelector('.kz-segunda-volta > .kz-figura')).toBeTruthy()
  expect(p.tem('4 questões ficaram para a segunda volta:')).toBe(true)
  expect(
    [...p.container.querySelectorAll('[data-tela="volta"] .kz-questao')].map((x) =>
      x.getAttribute('aria-label'),
    ),
  ).toEqual([
    'Questão 2, sem resposta',
    'Questão 3, para verificar',
    'Questão 4b, sem resposta',
    'Questão 7, sem resposta',
  ])
  await p.tocar('Começar a segunda volta')
  expect(p.tem('Questão 2 de 7 · segunda volta')).toBe(true)
  await p.digitar('68')
  await p.tocar('Próxima')
  expect(p.tem('Questão 3 de 7 · segunda volta')).toBe(true)
  await p.tocar('Próxima')
  expect(p.achar('Item b: falta')?.getAttribute('aria-selected')).toBe('true')
  await p.tocar('Próximo item')
  expect(p.tem('Questão 7 de 7 · segunda volta')).toBe(true)
  await p.tocar('Ir para o plano')
  expect(p.tela()).toBe('revisar')
  expect(p.tem('Fim da segunda volta.')).toBe(true)
  expect(p.achar('Começar a segunda volta')).toBeUndefined()

  // 9 · A entrega: o que falta, o que ficou para verificar e a regra da OBMEP.
  await p.tocar('Entregar o simulado')
  expect(p.tem('Quer entregar mesmo assim?')).toBe(true)
  expect(
    p.tem(
      'Faltam 1 questão e 1 item e 1 ficou para verificar. Na OBMEP, errar não desconta: nas que faltam, risque o que não faz sentido e escolha entre as que sobram.',
    ),
  ).toBe(true)
  await p.tocar('Entregar assim')
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues).toHaveLength(9)
  expect(entregues[0]).toMatchObject({ choiceId: errada(0) })
  expect(entregues[0]?.support).toMatchObject({ checked: false, struck: [certa(0)] })
  expect(entregues[2]?.support).toMatchObject({ flagged: true, checked: false })
  expect(entregues[5]).toMatchObject({ parts: partes, selfGrade: 6 })
  expect(entregues[8]).toMatchObject({ choiceId: 'blank' })
  expect(entregues[8]?.support?.struck).toEqual([])

  // 10 · O resultado: as quatro folhas e a gaveta do que o adulto vê.
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Acertou 3 de 8')).toBe(true)
  // O item c vale pela nota da própria pessoa; o adulto não aparece aí.
  expect(p.tem('Item c: 6 de 10 pontos, pela sua revisão.')).toBe(true)
  expect(p.achar('Questão 4, item c, você se deu 6') !== undefined).toBe(true)
  expect(p.tem('Vou verificar: acertou 1 de 1')).toBe(true)
  expect(
    p.tem('Você riscou a certa em 1 questão. Vale rever o critério que usou para descartar.'),
  ).toBe(true)
  expect(p.tem('Duas voltas, meta de 30 min por trecho.')).toBe(true)
  expect(p.tem('Trecho 1: meta 30 min · levou 4 min')).toBe(true)
  expect(p.tem('Segunda volta e revisão:')).toBe(true)
  expect(p.tem('Respondeu outra pergunta: questões 1, 5')).toBe(true)
  expect(p.tem('Contou de menos ou de mais: questão 6')).toBe(true)
  expect(p.tem('Em branco: 2. Na correção, cada uma tem o seu caminho.')).toBe(true)
  expect(p.tem('Vale treinar')).toBe(true)
  await p.tocar('Mostrar o processo ao adulto')
  expect(p.tem('Como você conferiu e o que riscou ficam só com você.')).toBe(true)
  const nivel = () => p.container.querySelector('[data-nivel]')?.getAttribute('data-nivel')
  const escolher = async (comeco: string) => {
    // O botão do pé tem o mesmo nome, sem a frase.
    const opcao = p
      .botoes()
      .find((b) => p.nome(b).startsWith(comeco) && p.nome(b).length > comeco.length)
    await act(async () => opcao?.click())
    await p.esperar()
  }
  expect(nivel()).toBe('nao')
  await escolher('Mostrar o processo ao adulto')
  expect(servidor.gravados.at(-1)).toEqual({ shareProcess: true })
  expect(nivel()).toBe('sim')
  // Sem rede: volta ao que era, com um aviso curto.
  servidor.cair(true)
  await escolher('Só acertos, tempo e enganos')
  expect(servidor.gravados.at(-1)).toEqual({ shareProcess: false })
  expect(nivel()).toBe('sim')
  expect(p.tem('Não deu para guardar agora. Tente de novo.')).toBe(true)
  await p.tocar('Voltar ao resultado')
  expect(nivel()).toBeUndefined()

  // 11 · A correção: a sua com o tipo, como conferiu, dois caminhos, as outras e o E se.
  await p.tocar('Ver a correção')
  expect(p.tela()).toBe('correcao')
  expect(p.tem('Correção · Questão 1 de 7')).toBe(true)
  expect(p.tem('(respondeu outra pergunta.)')).toBe(true)
  expect(p.tem('Você não marcou como conferiu.')).toBe(true)
  expect(p.tem('Um caminho: pelo caso')).toBe(true)
  expect(p.tem('Outro caminho: em símbolos')).toBe(true)
  expect(p.tem('Por que as outras também não')).toBe(true)
  expect(p.tem('Usou uma relação que não vale')).toBe(true)
  expect(p.tem('E se…?')).toBe(true)
  expect(p.tem('A resposta da questão 1 também dobra.')).toBe(false)
  await p.tocar('Pensei. Ver a resposta')
  expect(p.tem('A resposta da questão 1 também dobra.')).toBe(true)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('Outro caminho, em símbolos')
  await p.tocar('Treinar: jogo 06 · Medidas e cortes')
  expect(abertos).toEqual(['#jogo-06'])
  // A que ficou para verificar (e acertou): "Por que as outras não".
  await p.corrigir('Questão 3, acertou')
  expect(p.tem('Você deixou esta para verificar.')).toBe(true)
  expect(p.tem('Por que as outras não')).toBe(true)
  // A questão em itens: dois jeitos, comparar, a nota que se deu.
  await p.corrigir('Questão 4, item c, você se deu 6')
  expect(p.tem('Dois jeitos de resolver')).toBe(true)
  expect(p.tem('Outro caminho, em símbolos:')).toBe(true)
  expect(p.tem('Os critérios e as notas')).toBe(true)
  const suaNota = () => p.container.querySelector('[data-sua-nota]')?.textContent
  expect(suaNota()).toBe('Você se deu 6 de 10. Dá para mudar quando quiser.')
  await p.tocar('A resposta 1')
  expect(p.tem('Olhe de novo os critérios.')).toBe(true)
  await p.tocar('A resposta 2')
  expect(p.tem('Isso. A 2 cumpre os três critérios')).toBe(true)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).not.toContain('As cadeiras vêm de 2 em 2.')
  // Vendo o modelo, a pessoa muda a nota: o resultado e o "Vale treinar" acompanham.
  expect(p.tem('Você confere pela rubrica')).toBe(true)
  expect(p.tem('o adulto confere')).toBe(false)
  const chamadas = tentativa.chamadas.length
  const nota2 = p.botoes().find((b) => p.nome(b).startsWith('Me dou 2:'))
  await act(async () => nota2?.click())
  await p.esperar()
  expect(suaNota()).toBe('Você se deu 2 de 10. Dá para mudar quando quiser.')
  expect(tentativa.chamadas).toHaveLength(chamadas)
  await p.tocar('Resultado')
  expect(p.tem('Item c: 2 de 10 pontos, pela sua revisão.')).toBe(true)
  expect(p.achar('Questão 4, item c, você se deu 2') !== undefined).toBe(true)
  // Reabrir no mesmo aparelho guarda a nota mudada.
  await p.desmontar()
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, { midia })
  expect(p2.tem('Item c: 2 de 10 pontos, pela sua revisão.')).toBe(true)
})

test('na ordem, sem segunda volta; o Canguru avisa que a errada desconta; reabrir traz o método e as riscadas', async () => {
  const canguru = simuladoDoArquitetoDeTeste({ titulo: 'Canguru B · teste' })
  const tentativa = tentativaDoSimulado(canguru)
  const servidor = planoFalso(tentativa.attemptId)
  const p = await montar(tentativa.view(), tentativa.api, { plano: servidor.plano })
  expect(p.tem('Canguru: antes de começar, o seu plano')).toBe(true)
  // A meta que não grava fica na tela (a prova segue).
  servidor.cair(true)
  expect(pressionado(p.achar('33 min'))).toBe('true')
  await p.tocar('40 min')
  expect(pressionado(p.achar('40 min'))).toBe('true')
  expect(p.tem('Com 40 minutos por trecho, você termina em 2h.')).toBe(true)
  expect(p.tem('Não deu para guardar agora.')).toBe(false)
  servidor.cair(false)
  await p.tocar('Na ordem, uma de cada vez')
  await p.tocar('Começar o simulado')
  // O servidor supõe 38: ao começar, a meta da tela vai para o plano.
  expect(servidor.gravados.at(-1)).toEqual({ goalMinutes: 40 })
  await p.marcar(letraDe(certa(0)))
  await p.tocar('Fiz a conta de volta')
  await p.tocar(`Riscar a ${letraDe(errada(0))}`)
  await p.tocar('Questão 7, sem resposta')
  await p.tocar('Ir para o plano')
  // Na ordem: direto ao plano, sem "Primeira volta feita" nem "Começar a segunda volta".
  expect(p.tela()).toBe('revisar')
  expect(p.achar('Começar a segunda volta')).toBeUndefined()
  await p.tocar('Entregar o simulado')
  expect(
    p.tem(
      'No Canguru, a errada tira um quarto dos pontos da questão: só arrisque se tiver descartado alternativas.',
    ),
  ).toBe(true)
  await p.tocar('Voltar às questões')
  await p.tocar('Sair e continuar depois')
  await p.desmontar()

  // Reabrir (outro aparelho): o método e a riscada vêm do servidor; a abertura não volta.
  localStorage.clear()
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, {
    plano: servidor.plano,
  })
  expect(p2.tela()).toBe('questao')
  await p2.tocar('Questão 1, respondida, conferida')
  expect(pressionado(p2.achar('Fiz a conta de volta'))).toBe('true')
  expect(pressionado(p2.achar(`Desfazer o risco da ${letraDe(errada(0))}`))).toBe('true')

  // Duas voltas pelo plano: com pendentes, o plano em tela cheia tem "Começar a segunda volta".
  const outra = tentativaDoSimulado(publicacao)
  const p3 = await montar(outra.view(), outra.api, {})
  await p3.tocar('Começar o simulado')
  await p3.tocar('Questão 7, sem resposta')
  await p3.tocar('Ir para o plano')
  expect(p3.tela()).toBe('volta')
  await p3.tocar('Ver o plano')
  expect(p3.tela()).toBe('revisar')
  await p3.tocar('Começar a segunda volta')
  expect(p3.tem('Questão 1 de 7 · segunda volta')).toBe(true)
})

test('no celular: o plano e o tempo descem para o pé, com as palavras curtas', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 390,
  })
  try {
    const tentativa = tentativaDoSimulado(publicacao)
    const p = await montar(tentativa.view(), tentativa.api, {})
    expect(p.container.querySelector('[data-tamanho="celular"]') !== null).toBe(true)
    expect(p.tem('Antes de começar: o seu plano')).toBe(true)
    await p.tocar('Começar')
    expect(p.container.querySelector('aside') === null).toBe(true)
    expect(p.achar('Pular') !== undefined).toBe(true)
    expect(p.achar('Pular por agora')).toBeUndefined()
    await p.marcar(letraDe(certa(0)))
    expect(p.achar('Próxima') !== undefined).toBe(true)
    await p.tocar('Outro caminho')
    expect(tentativa.chamadas.at(-1)?.support).toMatchObject({ checkMethod: 'other-way' })
    await p.tocar('Plano')
    expect(p.tela()).toBe('revisar')
    expect(p.achar('Começar a segunda volta') !== undefined).toBe(true)
    await p.tocar('Começar a segunda volta')
    expect(p.tem('Questão 2 de 7')).toBe(true)
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})
