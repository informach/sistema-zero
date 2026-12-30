import { afterEach, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InteractiveBlock } from '@sistemazero/core/learning'
import type {
  LearningExecutionAdapter,
  LearningProgressCommand,
} from '../../src/components/learning-execution-context'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { AGE_BANDS } = await import('@sistemazero/core/age-bands')
const { evaluateLearning, publicInteractiveBlock } = await import('@sistemazero/core/learning')
const { conferirRodadaDaFaisca } = await import('@sistemazero/core/learning/servidor')
const { PecasDoKids } = await import('@sistemazero/ui/kids')
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InteractiveLessonBlock } = await import('../../src/components/learning-activity')
const { LearningExecutionProvider } = await import(
  '../../src/components/learning-execution-context'
)

const DOCS = resolve(import.meta.dirname, '../../../../docs/aulas-interativas')
const abertos: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const fechar of abertos.splice(0)) await fechar()
})
const respiro = (ms: number) => act(async () => new Promise((pronto) => setTimeout(pronto, ms)))
async function ate(oque: string, valor: () => boolean) {
  for (let i = 0; i < 100 && !valor(); i++) await respiro(20)
  if (!valor()) throw new Error(`Não chegou: ${oque}`)
}

/** Confere como o servidor da aula. Sem internet, nada volta. */
function servidor(conteudos: InteractiveBlock[], semInternet: boolean): LearningExecutionAdapter {
  const progresso = (
    blockId: string,
    { revision, answers, hintsUsed }: LearningProgressCommand,
  ) => ({
    blockId,
    revision,
    answers,
    hintsUsed,
    positionSeconds: null,
    attemptsCount: 0,
    result: null,
    updatedAt: new Date(0).toISOString(),
  })
  return {
    context: 'recorded',
    viewerId: 'amostra',
    scopeId: `digitacao-${++vez}`,
    progress: [],
    saveProgress: async (blockId, pedido) => {
      if (semInternet) throw new TypeError('Failed to fetch')
      return progresso(blockId, pedido)
    },
    attempt: async (blockId, pedido) => {
      const content = conteudos[Number(blockId.slice(1))]
      if (semInternet || !content) throw new TypeError('Failed to fetch')
      const result = evaluateLearning(content, pedido.answers, conferirRodadaDaFaisca)
      return {
        attempt: { ...pedido, blockId, result, createdAt: new Date(0).toISOString() },
        progress: { ...progresso(blockId, { ...pedido, positionSeconds: null }), result },
      }
    },
  }
}
let vez = 0

/** As duas primeiras aulas da faixa na mesma parte: dois cartões, cada um com o seu teclado. */
async function abrir(faixa: string, semInternet = false) {
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  const conteudos: InteractiveBlock[] = await Promise.all(
    [1, 2].map(async (n) => {
      const { blocks } = await Bun.file(
        resolve(DOCS, `${faixa}/digitacao/nativo/aula-${n}.manifesto.json`),
      ).json()
      return blocks.find((b: { key: string }) => b.key === 'faca-voce').content
    }),
  )
  const execucao = servidor(conteudos, semInternet)
  await act(async () =>
    root.render(
      <PecasDoKids>
        <LearningExecutionProvider value={execucao}>
          <div className="sz-lesson-sections">
            {conteudos.map((content, i) => (
              <div key={JSON.stringify(content)} className="sz-lesson-block">
                <InteractiveLessonBlock
                  block={
                    {
                      id: `b${i}`,
                      kind: 'interactive',
                      blockRevision: 'r1',
                      sortOrder: i,
                      content: publicInteractiveBlock(content),
                    } as never
                  }
                />
              </div>
            ))}
            <div className="sz-lesson-nav-inner" />
          </div>
        </LearningExecutionProvider>
      </PecasDoKids>,
    ),
  )
  await act(async () => {
    await import('../../src/components/simulador')
  })
  abertos.push(async () => {
    await act(async () => root.unmount())
    el.remove()
  })
  return [...el.querySelectorAll<HTMLElement>('.sz-lesson-block')].map((cartao) => {
    const um = (seletor: string) => cartao.querySelector<HTMLElement>(seletor)
    const tocar = async (alvo: HTMLElement | null | undefined, oque: string) => {
      if (!alvo) throw new Error(`${faixa}: faltou ${oque}`)
      await act(async () => alvo.click())
    }
    const botoes = () => [...cartao.querySelectorAll<HTMLElement>('.kz-pe-da-missao button')]
    return {
      mostrar: () => {
        const rodada = um('.kz-dig')
        if (!rodada) throw new Error('Faltou a rodada.')
        rodada.getBoundingClientRect = () => new DOMRect(0, 0, 320, 240)
      },
      frase: () => um('.kz-dig-frase')?.getAttribute('aria-label') ?? '',
      feitas: () => cartao.querySelectorAll('.kz-dig-letra[data-estado="feita"]').length,
      focoEmAvancar: () => document.activeElement === um('[data-avanco-digitacao]'),
      pronta: () => um('.kz-dig')?.hasAttribute('data-fim') ?? false,
      botoes: () => botoes().map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim()),
      resposta: () => um('.kz-balao__caixa')?.getAttribute('data-resposta') ?? null,
      balao: () => um('.kz-balao__caixa')?.textContent ?? '',
      apertar: (nome: string) =>
        tocar(
          botoes().find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === nome),
          nome,
        ),
      seguir: () => tocar(botoes().at(-1), 'a próxima rodada'),
      /** Uma tecla que não é a da vez. */
      errar: () =>
        tocar(
          [...cartao.querySelectorAll<HTMLElement>('.kz-dig-tecla[data-tecla]')].find(
            (t) => !['Shift', '´', '~'].includes(t.dataset.tecla ?? '') && !t.dataset.daVez,
          ),
          'uma tecla errada',
        ),
      /** Escreve a rodada tocando sempre na tecla acesa; com Shift, primeiro nele. */
      escrever: async () => {
        for (let i = 0; i < 80 && !um('.kz-dig')?.hasAttribute('data-fim'); i++) {
          const acesas = [...cartao.querySelectorAll<HTMLElement>('[data-da-vez]')]
          const shift = acesas.find((t) => t.dataset.tecla === 'Shift')
          if (!acesas.length) await tocar(botoes()[0], 'a Dica')
          else if (shift && shift.getAttribute('aria-pressed') !== 'true')
            await tocar(shift, 'Shift')
          else
            await tocar(
              acesas.find((t) => t.dataset.tecla !== 'Shift'),
              'a tecla acesa',
            )
        }
      },
    }
  })
}

for (const faixa of AGE_BANDS)
  test(`${faixa}: confere sozinha, mostra o engano, segue e deixa fazer de novo`, async () => {
    const [um, outro] = await abrir(faixa)
    if (!um || !outro) throw new Error('Faltou um cartão.')
    const primeira = um.frase()
    const pedido = um.balao()
    expect(um.botoes()).toEqual(['Dica', 'Recomeçar'])

    // O engano fala no lugar do pedido, e a frase não volta atrás.
    await um.errar()
    expect(um.resposta()).toBe('quase')
    expect(um.balao()).not.toBe(pedido)
    expect(um.feitas()).toBe(0)
    expect(um.focoEmAvancar()).toBe(false)

    // Na última letra certa, a rodada fecha sem Conferir e sem janela.
    await um.escrever()
    expect(um.pronta()).toBe(true)
    await ate('a resposta certa', () => um.resposta() === 'certa')
    expect(um.focoEmAvancar()).toBe(true)
    expect(outro.focoEmAvancar()).toBe(false)
    expect(um.frase()).toBe(primeira)
    expect(document.querySelector('[role="dialog"], dialog[open]') === null).toBe(true)
    expect(um.botoes()).toHaveLength(1)
    // O cartão de baixo é outra atividade: nada mudou nele.
    expect(outro.feitas()).toBe(0)
    expect(outro.botoes()).toEqual(['Dica', 'Recomeçar'])

    for (let rodada = 2; rodada <= 3; rodada++) {
      await um.seguir()
      expect(um.pronta()).toBe(false)
      expect(document.activeElement?.matches('.kz-dig')).toBe(true)
      expect(um.resposta()).toBeNull()
      await um.escrever()
      await ate(`a rodada ${rodada}`, () => um.resposta() === 'certa')
      expect(um.focoEmAvancar()).toBe(rodada < 3)
    }
    expect(um.pronta()).toBe(true)
    expect(um.botoes()).toEqual(['Fazer de novo'])

    await um.apertar('Fazer de novo')
    expect(um.pronta()).toBe(false)
    expect(um.frase()).toBe(primeira)
    expect(um.botoes()).toEqual(['Dica', 'Recomeçar'])
  })

test('o teclado de verdade escreve, e o Recomeçar limpa só aquele cartão', async () => {
  const [um, outro] = await abrir('construtor')
  if (!um || !outro) throw new Error('Faltou um cartão.')
  const letra = um.frase().charAt(0)
  const digitar = async () => {
    const evento = new KeyboardEvent('keydown', { key: letra, bubbles: true, cancelable: true })
    await act(async () => {
      document.body.dispatchEvent(evento)
    })
    return evento.defaultPrevented
  }
  // Sem geometria no DOM de teste, os dois cartões começam fora da área visível.
  expect(await digitar()).toBe(false)
  expect(um.feitas() + outro.feitas()).toBe(0)
  um.mostrar()
  outro.mostrar()
  expect(await digitar()).toBe(true)
  // Uma tecla escreve num cartão só.
  expect(um.feitas() + outro.feitas()).toBe(1)
  await um.apertar('Recomeçar')
  expect(um.feitas()).toBe(0)
})

test('sem internet, a frase fica pronta na tela e o Conferir aparece para tentar de novo', async () => {
  const [um] = await abrir('construtor', true)
  if (!um) throw new Error('Faltou o cartão.')
  await um.escrever()
  expect(um.pronta()).toBe(true)
  expect(um.botoes()).toEqual(['Dica', 'Recomeçar'])
  await ate('o Conferir', () => um.botoes().includes('Conferir'))
  expect(um.focoEmAvancar()).toBe(false)
  await um.apertar('Conferir')
  expect(um.pronta()).toBe(true)
})

test('no Meu Computador, consultar as outras abas mantém a frase em andamento ou pronta', async () => {
  const { DigitacaoDoPc } = await import('@sistemazero/ui/kids/computador')
  const { treinos } = await import('@sistemazero/core/activity-games/simulador')
  const { programaDe } = await import('../../src/components/simulador/programas')
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  abertos.push(async () => {
    await act(async () => root.unmount())
    el.remove()
  })
  await act(async () => {
    root.render(
      <DigitacaoDoPc
        janela={{ programa: programaDe('explorador', 'Digitação') }}
        faixa="explorador"
        missoes={treinos.explorador}
        ativo
        balao={() => null}
        som={() => {}}
      />,
    )
  })
  const tocar = async (botao: HTMLButtonElement | undefined | null) => {
    if (!botao) throw new Error('Faltou um botão.')
    await act(async () => botao.click())
  }
  const aba = (nome: string) =>
    tocar(
      [...el.querySelectorAll<HTMLButtonElement>('.kz-abas-do-programa button')].find(
        (b) => b.textContent === nome,
      ),
    )
  const acertar = () => tocar(el.querySelector<HTMLButtonElement>('button[data-da-vez]'))
  const feitas = () => el.querySelectorAll('.kz-dig-letra[data-estado="feita"]').length
  const total = el.querySelectorAll('.kz-dig-letra').length
  expect(total).toBeGreaterThan(1)
  await acertar()
  await aba('Evolução')
  await aba('Treino')
  expect(feitas()).toBe(1)
  for (let i = 1; i < total; i++) await acertar()
  expect(
    document.activeElement?.matches('[data-avanco-digitacao][aria-keyshortcuts="Enter"]'),
  ).toBe(true)
  const repetir = new KeyboardEvent('keydown', {
    key: 'Enter',
    repeat: true,
    cancelable: true,
    bubbles: true,
  })
  expect(document.activeElement?.dispatchEvent(repetir)).toBe(false)
  await aba('Missões')
  await aba('Treino')
  expect(feitas()).toBe(total)
  expect(el.querySelector('.kz-dig[data-fim]')).not.toBeNull()
})
