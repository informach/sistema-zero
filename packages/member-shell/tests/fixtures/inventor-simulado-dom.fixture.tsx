import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { MidiaDaExplicacao } from '../../src/components/activity-library/explorador-simulado/midia-da-explicacao'
import { chaveDoJogo } from '../../src/components/activity-library/explorador-simulado/treino-computacao'
import {
  simuladoDoInventorDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from '../support/simulado-falso'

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

// A prova pequena do Inventor: 9 passos em 3 trechos de 3 (7 questões para a criança). Trecho 1:
// escolha, número (68 reais) e escolha; trecho 2: a questão em itens (a: 10; b: 19; c explicado);
// trecho 3: escolha, número (12 cm) e escolha.
const publicacao = simuladoDoInventorDeTeste()
const passos = publicacao.variants[0]?.steps ?? []
const certa = (i: number) => {
  const step = passos[i]
  const d = step?.workspace.kind === 'interactive' ? step.workspace.interaction : null
  return d?.kind === 'choice' ? d.solution.answerId : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string
const LETRA = ['A', 'B', 'C', 'D', 'E'] as const
const letraDe = (id: string) => LETRA[['a', 'b', 'c', 'd', 'e'].indexOf(id)] as string
// Os endereços do Básico: pelo número (a questão sem destino) e pela chave do nível e do jogo (a
// questão que escreve o próprio "Treinar", como as da prova publicada).
const JOGOS = Object.fromEntries(
  Array.from({ length: 25 }, (_, i) => i + 1).flatMap((n) => {
    const href = `#jogo-${String(n).padStart(2, '0')}`
    return [
      [n, href],
      [chaveDoJogo('basico', n), href],
    ]
  }),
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

/** Monta o player do Inventor num DOM isolado e mexe só com toques. */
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
        faixa="inventor"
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
  const escrever = async (texto: string) => {
    const campo = container.querySelector('textarea')
    if (!campo) throw new Error('Sem o campo de escrever.')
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
    botoes,
    nome,
    achar,
    saidas,
    desmontar,
    esperar,
    container,
  }
}

test('só com toques: conferi e vou verificar, o relógio, o plano, a questão em itens com texto e desenho, a entrega e a correção', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const view = tentativa.view()
  const { midia, enviados } = midiaFalsa(view)
  const abertos: string[] = []
  let agora = 0
  const p = await montar(view, tentativa.api, {
    treinos: async () => JOGOS,
    abrirTreino: (href) => abertos.push(href),
    midia,
    gravarFala: true,
    relogio: () => agora,
  })
  const interacoes = () => tentativa.chamadas.filter((c) => c.metodo === 'interact')
  const ultima = () => interacoes().at(-1)

  // 1 · Abertura: o plano com as 7 questões (a em itens é uma só), sem Dedé e Debinha.
  expect(p.tela()).toBe('inicio')
  expect(p.tem('Simulado do Inventor')).toBe(true)
  expect(p.tem('Simulado da OBMEP, nível 1')).toBe(true)
  expect(p.tem('7 questões, em 3 trechos')).toBe(true)
  expect(p.tem('Conferi ou vou verificar?')).toBe(true)
  expect(p.tem('A prova de verdade tem 2h30.')).toBe(true)
  expect(p.plano()).toHaveLength(7)
  expect(p.plano()[3]).toBe('Questão 4, itens a, b e c, sem resposta')
  expect(p.container.querySelector('img[src*="dede"]') === null).toBe(true)
  await p.tocar('Começar o simulado')

  // 2 · Conferi e vou verificar: só com resposta, exclusivos, no `support` de cada envio.
  expect(p.tela()).toBe('questao')
  expect(p.tem('Trecho 1 de 3 · Questão 1 de 7')).toBe(true)
  await p.tocar('Conferi esta resposta')
  expect(p.tem('Responda primeiro. Depois diga se conferiu.')).toBe(true)
  expect(interacoes()).toHaveLength(0)
  await p.marcar(letraDe(certa(0)))
  expect(ultima()).toMatchObject({ action: 'save', choiceId: certa(0) })
  expect(ultima()?.support).toMatchObject({ checked: false, flagged: false, clockShown: false })
  await p.tocar('Conferi esta resposta')
  expect(ultima()?.support).toMatchObject({ checked: true, flagged: false })
  expect(p.plano()[0]).toBe('Questão 1, respondida, conferida')
  expect(p.container.querySelectorAll('aside [data-selo="conferi"]')).toHaveLength(1)
  expect(p.tem('Anotado: você conferiu.')).toBe(true)
  await p.tocar('Vou verificar depois')
  expect(ultima()?.support).toMatchObject({ checked: false, flagged: true })
  expect(p.plano()[0]).toBe('Questão 1, respondida, vai verificar')
  expect(p.container.querySelectorAll('aside [data-selo="verificar"]')).toHaveLength(1)
  await p.tocar('Conferi esta resposta')
  expect(ultima()?.support).toMatchObject({ checked: true, flagged: false })
  // Mudar uma resposta conferida tira o "conferi".
  await p.marcar(letraDe(errada(0)))
  expect(ultima()).toMatchObject({ action: 'save', choiceId: errada(0) })
  expect(ultima()?.support).toMatchObject({ checked: false, flagged: false })
  expect(p.tem('Você mudou a resposta, então tirei o “conferi”.')).toBe(true)
  expect(p.achar('Conferi esta resposta')?.getAttribute('aria-pressed')).toBe('false')
  // O Ouvir lê o enunciado, a figura descrita e as alternativas.
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('Na figura: Dois painéis do mesmo tamanho')
  await p.tocar('Próxima')

  // 3 · Número: sem resposta, as marcas saem.
  expect(p.tem('Questão 2 de 7 · resposta com números')).toBe(true)
  await p.digitar('68')
  await p.tocar('Vou verificar depois')
  expect(ultima()?.support).toMatchObject({ flagged: true })
  await p.tocar('Limpar')
  expect(ultima()).toMatchObject({ action: 'save', answer: '' })
  expect(ultima()?.support).toMatchObject({ flagged: false, checked: false })
  await p.digitar('70')
  await p.tocar('Próxima')

  // 4 · O relógio: escondido; mostrar dá os minutos de prova e o ritmo de cada trecho no plano.
  expect(p.ritmos()).toEqual(['questões 1 a 3', 'questões 4 a 4', 'questões 5 a 7'])
  agora += 6 * 60_000
  await p.tocar('Mostrar o tempo')
  expect(p.tem('6 min de 150')).toBe(true)
  expect(p.ritmos()).toEqual(['até uns 50 min', 'até uns 100 min', 'até uns 150 min'])
  expect(p.tem('Mostrando o tempo.')).toBe(true)
  await p.marcar(letraDe(certa(2)))
  expect(ultima()?.support).toMatchObject({ clockShown: true })
  expect(interacoes()[0]?.support?.clockShown).toBe(false)
  await p.tocar('Próxima')

  // 5 · A pausa: só o Zappy, o tempo e o ritmo.
  expect(p.tela()).toBe('pausa')
  expect(p.tem('Fim do trecho 1 de 3')).toBe(true)
  expect(p.tem('3 de 7 questões já vistas')).toBe(true)
  expect(p.tem('Nenhuma resposta marcada para verificar.')).toBe(true)
  expect(p.tem('Você está em 6 min. O ritmo sugerido para o fim deste trecho é uns 50 min.')).toBe(
    true,
  )
  await p.tocar('Continuar')

  // 6 · A questão em itens: abas a, b e c com o estado; a e b no teclado; c escrito e desenhado.
  expect(p.tem('Trecho 2 de 3 · Questão 4 de 7 · itens a, b e c')).toBe(true)
  expect(p.tem('até 20 pontos')).toBe(true)
  expect(p.achar('Item a: falta')?.getAttribute('aria-selected')).toBe('true')
  await p.digitar('10')
  await p.tocar('Conferi esta resposta')
  expect(p.achar('Item a: ✓ conferi') !== undefined).toBe(true)
  await p.tocar('Próximo item')
  expect(p.achar('Item b: falta')?.getAttribute('aria-selected')).toBe('true')
  await p.digitar('19')
  expect(p.plano()[3]).toBe('Questão 4, itens a, b e c, 2 de 3 itens')
  await p.tocar('Item c: falta')
  expect(p.achar('Escrever') !== undefined).toBe(true)
  expect(p.achar('Desenhar') !== undefined).toBe(true)
  expect(p.achar('Falar') !== undefined).toBe(true)
  await p.escrever('Não dá: as cadeiras vêm de 2 em 2.')
  expect(ultima()).toMatchObject({
    action: 'save',
    answer: 'Não dá: as cadeiras vêm de 2 em 2.',
  })
  expect(p.achar('Item c: feito') !== undefined).toBe(true)
  await p.tocar('Desenhar')
  await p.desenhar()
  await p.desenhar()
  expect(p.container.querySelectorAll('svg[data-quadro] path')).toHaveLength(2)
  expect(enviados).toHaveLength(0)
  // Sair do desenho: o PNG vai pela rota e a referência entra na resposta.
  await p.tocar('Escrever ✓')
  expect(enviados).toEqual([{ tipo: 'desenho', stepId: passos[5]?.id as string, tracos: 2 }])
  expect(ultima()).toMatchObject({ action: 'save', answer: 'Não dá: as cadeiras vêm de 2 em 2.' })
  expect(ultima()?.drawing).toMatch(/\/desenho\.png$/)
  expect(p.achar('Desenhar ✓') !== undefined).toBe(true)
  await p.tocar('Guardar e seguir')
  expect(p.tela()).toBe('pausa')
  await p.tocar('Ver o plano da prova')

  // 7 · O plano em tela cheia e a entrega: faltam 3 questões.
  expect(p.tela()).toBe('revisar')
  await p.tocar('Entregar o simulado')
  expect(p.tem('Faltam 3 questões. Quer entregar mesmo assim?')).toBe(true)
  await p.tocar('Entregar assim')
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues).toHaveLength(9)
  expect(entregues[0]).toMatchObject({ choiceId: errada(0) })
  expect(entregues[1]).toMatchObject({ answer: '70' })
  expect(entregues[2]?.support).toMatchObject({ clockShown: true })
  expect(entregues[3]?.support).toMatchObject({ checked: true, flagged: false })
  expect(entregues[5]).toMatchObject({ answer: 'Não dá: as cadeiras vêm de 2 em 2.' })
  expect(entregues[5]?.drawing).toMatch(/\/desenho\.png$/)
  expect(entregues[6]).toMatchObject({ choiceId: 'blank' })
  expect(entregues[7]).toMatchObject({ answer: '', blank: true })
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('complete')

  // 8 · O resultado: o que conferiu e o que supôs, o tempo (o relógio esteve à vista).
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Acertou 3 de 8')).toBe(true)
  // O item c é a própria pessoa que confere: nada de adulto na tela.
  const comparar = 'na correção, compare com “Um jeito de resolver”.'
  expect(p.tem(`Falta a sua nota no item c: ${comparar}`)).toBe(true)
  expect(p.tem('adulto')).toBe(false)
  expect(p.tem('em 6 min, de 150')).toBe(true)
  expect(p.tem('Das que você conferiu, acertou 1 de 1.')).toBe(true)
  expect(p.tem('Nenhuma ficou para verificar.')).toBe(true)
  expect(p.tem('1. Comparar frações de um mesmo inteiro · jogo 01')).toBe(true)
  expect(p.achar('Questão 4, item c, falta a sua nota') !== undefined).toBe(true)
  // Com a e b certos e o c sem nota, a questão ainda não é verde.
  expect(p.plano()[3]).toBe('Questão 4, itens a, b e c, acertou a e b, falta a sua nota no c')

  // 9 · A correção: "Em símbolos" e o Treinar no jogo do Básico do Inventor.
  await p.tocar('Ver a correção')
  expect(p.tela()).toBe('correcao')
  expect(p.tem('Correção · Questão 1 de 7')).toBe(true)
  expect(p.tem('Em símbolos:¾ − ⅔')).toBe(true)
  await p.tocar('Treinar: jogo 01 · Fitas e frações')
  expect(abertos).toEqual(['#jogo-01'])
  await p.tocar('Próxima')
  expect(p.tem('A resposta:68 reais')).toBe(true)
  expect(p.tem('Sua resposta:70 reais. Contou duas a mais.')).toBe(true)
  expect(p.tem('Em símbolos:80 × 0,85 = 68')).toBe(true)
  // A questão em itens: um jeito de resolver e a rubrica para comparar com a sua.
  await p.tocar('Questão 4, itens a, b e c, acertou a e b, falta a sua nota no c')
  expect(p.tem('Correção · Questão 4 de 7')).toBe(true)
  expect(p.tem('Um jeito de resolver')).toBe(true)
  expect(p.tem('Compare com a sua')).toBe(true)
  expect(p.tem('você confere')).toBe(true)
  expect(p.tem('adulto')).toBe(false)
  expect(p.tem('10 pts')).toBe(true)
  expect(p.tem('Responde que não e explica por que o total é sempre par.')).toBe(true)
  expect(p.tem('Sua explicação:Não dá: as cadeiras vêm de 2 em 2.')).toBe(true)
  expect(p.tem('Em símbolos:n mesas têm 2 × n + 2 cadeiras, um número par.')).toBe(true)
  expect(p.container.querySelector('img[src="https://r2.teste/desenho.png"]') !== null).toBe(true)
  falado.length = 0
  await p.tocar('Ouvir')
  expect(falado.join(' ')).toContain('Um jeito de resolver: Não.')
  // Nada do que a criança escreveu.
  expect(falado.join(' ')).not.toContain('as cadeiras vêm de 2 em 2.')
  expect(falado.join(' ')).toContain('Compare com a sua. Leia “Um jeito de resolver”.')
  expect(p.tem('Treinar: jogo 11 · Ache a regra')).toBe(true)

  // 10 · A nota: tocar na linha que combina; muda na hora, fica no aparelho e não vai ao servidor.
  const DEZ = 'Me dou 10: Responde que não e explica por que o total é sempre par.'
  const DOIS = 'Me dou 2: Responde só "não", sem mostrar como sabe.'
  const notaNaTela = () => p.container.querySelector('[data-sua-nota]')?.textContent
  expect(notaNaTela()).toBe('Falta a sua nota.')
  const chamadas = tentativa.chamadas.length
  await p.tocar(DEZ)
  expect(p.achar(DEZ)?.getAttribute('aria-pressed')).toBe('true')
  expect(notaNaTela()).toBe('Você se deu 10 de 10. Dá para mudar quando quiser.')
  expect(p.plano()[3]).toBe('Questão 4, itens a, b e c, acertou')
  await p.tocar(DOIS)
  expect(p.achar(DEZ)?.getAttribute('aria-pressed')).toBe('false')
  expect(p.plano()[3]).toBe('Questão 4, itens a, b e c, vale treinar')
  expect(tentativa.chamadas).toHaveLength(chamadas)
  await p.tocar('Resultado')
  expect(p.tem('Item c: 2 de 10 pontos, pela sua revisão.')).toBe(true)
  expect(p.achar('Questão 4, item c, você se deu 2') !== undefined).toBe(true)
  expect(p.tem('4c. Mesas em fila · jogo 11')).toBe(true)
  await p.desmontar()
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, { midia })
  expect(p2.tem('Item c: 2 de 10 pontos, pela sua revisão.')).toBe(true)
})

test('a 2ª fase publicada: as contas certas não bastam; a soma vai até 120 com a nota de cada item c', async () => {
  const prova = simuladoPublicado('inventor/obmep-1-fase-2')
  const tentativa = tentativaDoSimulado(prova)
  const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true })
  // A pergunta do item vem logo embaixo da história, antes da figura.
  const antes = (a: Element | null, b: Element | null) =>
    !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  const painel = p.container.querySelector('[role="tabpanel"]')
  expect(painel?.textContent?.startsWith('a) ')).toBe(true)
  expect(antes(painel, p.container.querySelector('[data-rabisco]'))).toBe(true)
  const passosDaProva = prova.variants[0]?.steps ?? []
  for (const step of passosDaProva) {
    const d = step.workspace.kind === 'interactive' ? step.workspace.interaction : null
    if (d?.kind === 'numeric') await p.digitar(String(d.solution.value))
    else await p.escrever('Não sei explicar.')
    const seguir = ['Próximo item', 'Guardar e seguir', 'Ir para o plano'].find((r) => p.achar(r))
    await p.tocar(seguir as string)
    if (p.tela() === 'pausa') await p.tocar('Continuar')
  }
  await p.tocar('Entregar o simulado')
  if (p.achar('Entregar assim')) await p.tocar('Entregar assim')
  expect(p.tela()).toBe('resultado')
  expect(p.tem('Itens a e b: 12 de 12 · 60 de 120 pontos')).toBe(true)
  expect(p.tem('Falta a sua nota nos 6 itens c')).toBe(true)
  const convite = 'Você acertou os 12 itens de conta. Agora compare as suas 6 explicações.'
  expect(p.tem(convite)).toBe(true)
  expect(p.tem('Você acertou todas!')).toBe(false)
  expect(p.plano().filter((n) => n.endsWith('acertou'))).toHaveLength(0)
  // Cada item c recebe a sua nota: 10, 10, 6, 10, 2 e 0.
  await p.tocar('Ver a correção')
  for (const [k, nota] of [10, 10, 6, 10, 2, 0].entries()) {
    const linha = p.botoes().find((b) => p.nome(b).startsWith(`Me dou ${nota}:`))
    if (!linha) throw new Error(`Sem a linha de ${nota} na questão ${k + 1}.`)
    await p.tocar(p.nome(linha))
    if (k < 5) await p.tocar('Próxima')
  }
  await p.tocar('Resultado')
  expect(p.tem('Itens a e b: 12 de 12 · 98 de 120 pontos')).toBe(true)
  expect(p.tem('Itens c: 38 de 60 pontos, pela sua revisão.')).toBe(true)
  expect(p.tem(convite)).toBe(false)
  expect(p.plano().map((n) => n.split(', ').at(-1))).toEqual([
    'acertou',
    'acertou',
    'acertou',
    'acertou',
    'vale treinar',
    'vale treinar',
  ])
})

test('ao reabrir: as marcas voltam do servidor e o relógio do aparelho; o item c em branco e o Falar só com a permissão', async () => {
  const tentativa = tentativaDoSimulado(publicacao)
  const { midia } = midiaFalsa(tentativa.view())
  const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true, midia })
  await p.marcar(letraDe(certa(0)))
  await p.tocar('Vou verificar depois')
  await p.tocar('Mostrar o tempo')
  expect(
    JSON.parse(localStorage.getItem(`sz-simulado-inventor:${tentativa.attemptId}`) ?? '{}'),
  ).toMatchObject({ tempo: true })
  await p.tocar('Sair e continuar depois')
  expect(p.saidas).toEqual(['saiu'])
  await p.desmontar()

  // O mesmo aparelho: o tempo continua à vista.
  const p2 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, { midia })
  expect(p2.achar('0 min de 150')?.getAttribute('aria-pressed')).toBe('true')
  expect(p2.plano()[0]).toBe('Questão 1, respondida, vai verificar')
  await p2.desmontar()
  localStorage.clear()

  // Outro aparelho: o tempo escondido, a marca do servidor. Sem a permissão, sem o Falar.
  const p3 = await montar(await tentativa.api.get(tentativa.attemptId), tentativa.api, { midia })
  expect(p3.achar('Mostrar o tempo')?.getAttribute('aria-pressed')).toBe('false')
  expect(p3.plano()[0]).toBe('Questão 1, respondida, vai verificar')
  await p3.tocar('Questão 4, itens a, b e c, sem resposta')
  expect(p3.achar('Item a: falta')?.getAttribute('aria-selected')).toBe('true')
  await p3.tocar('Item c: falta')
  expect(p3.achar('Desenhar') !== undefined).toBe(true)
  expect(p3.achar('Falar')).toBeUndefined()
  // Entregar com o item c vazio: vai em branco.
  await p3.tocar('Questão 7, sem resposta')
  await p3.tocar('Ir para o plano')
  await p3.tocar('Entregar o simulado')
  await p3.tocar('Entregar assim')
  const entregues = tentativa.chamadas.filter((c) => c.action === 'submit')
  expect(entregues[5]).toMatchObject({ answer: '', blank: true })
  expect(entregues[0]?.support).toMatchObject({ flagged: true, checked: false })
  await p3.desmontar()

  // Sem a mídia (outro host), o item c fica só com Escrever.
  const outra = tentativaDoSimulado(publicacao)
  const p4 = await montar(outra.view(), outra.api, { pularAbertura: true, gravarFala: true })
  const chip4 = p4.botoes().find((b) => p4.nome(b) === 'Questão 4, itens a, b e c, sem resposta')
  if (!chip4) throw new Error('Sem a questão em itens no plano.')
  await act(async () => chip4.click())
  await p4.esperar()
  await p4.tocar('Item c: falta')
  expect(p4.achar('Escrever') !== undefined).toBe(true)
  expect(p4.achar('Desenhar')).toBeUndefined()
  expect(p4.achar('Falar')).toBeUndefined()
})

test('no celular: o contador abre o plano; as abas em pé; Conferi, Verificar e Pular embaixo', async () => {
  const largura = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 390,
  })
  try {
    const tentativa = tentativaDoSimulado(publicacao)
    const { midia } = midiaFalsa(tentativa.view())
    const p = await montar(tentativa.view(), tentativa.api, { pularAbertura: true, midia })
    expect(p.container.querySelector('[data-retrato]') !== null).toBe(true)
    expect(p.container.querySelector('aside') === null).toBe(true)
    expect(p.achar('Pular') !== undefined).toBe(true)
    await p.marcar(letraDe(certa(0)))
    await p.tocar('Conferi esta resposta')
    expect(tentativa.chamadas.at(-1)?.support).toMatchObject({ checked: true })
    await p.tocar('Questão 1 de 7. Ver o plano da prova')
    expect(p.tela()).toBe('revisar')
    await p.tocar('Questão 4, itens a, b e c, sem resposta')
    expect(
      p.container.querySelector('[role="tablist"][aria-orientation="vertical"]') !== null,
    ).toBe(true)
  } finally {
    if (largura) Object.defineProperty(HTMLElement.prototype, 'clientWidth', largura)
  }
})
