import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import { LessonSectionStatus } from '@sistemazero/member-shell/components/lesson-section-status'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import {
  resetVozDoZappyNaPlataformaForTests,
  VozDoZappyNaPlataforma,
} from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * ⭐⭐ A voz do Zappy no "Ouvir" da PLATAFORMA (11/12/2026): o botão sem MP3 no dicionário pergunta
 * à rota `POST /api/voz-zappy/falas` e toca o que ela devolver. A régua que estes testes guardam é
 * a de `docs/voz-do-zappy.md`: a fala inteira numa voz só — o Zappy quando TODOS os trechos têm
 * MP3, a legenda quando falta algum — e nunca metade em cada voz.
 */

/** O `<audio>` do hook: registra o que tocou e nunca toca de verdade (happy-dom não toca mídia). */
function audioFalso() {
  const tocados: string[] = []
  const instancias: AudioFalso[] = []
  class AudioFalso {
    src = ''
    onended: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor() {
      instancias.push(this)
    }
    play() {
      tocados.push(this.src)
      return Promise.resolve()
    }
    pause() {}
    load() {}
    removeAttribute() {
      this.src = ''
    }
  }
  const original = globalThis.Audio
  globalThis.Audio = AudioFalso as unknown as typeof Audio
  return {
    /** Só as falas: o silêncio que destrava o iOS no clique fica de fora. */
    falas: () => tocados.filter((src) => !src.startsWith('data:')),
    terminar: () => instancias[0]?.onended?.(),
    restaurar: () => {
      globalThis.Audio = original
    },
  }
}

/** A voz do navegador: o que ela leu. */
function sinteseFalsa() {
  const janela = window as unknown as Record<string, unknown>
  const vozOriginal = janela.speechSynthesis
  const falaOriginal = janela.SpeechSynthesisUtterance
  const falas: string[] = []
  class Fala {
    lang = ''
    voice: unknown = null
    onstart: (() => void) | null = null
    onend: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor(public text: string) {}
  }
  janela.speechSynthesis = {
    getVoices: () => [{ lang: 'pt-BR', name: 'Luciana' }],
    cancel: () => {},
    speak: (f: Fala) => {
      falas.push(f.text)
      f.onstart?.()
    },
  }
  janela.SpeechSynthesisUtterance = Fala
  return {
    falas,
    restaurar: () => {
      janela.speechSynthesis = vozOriginal
      janela.SpeechSynthesisUtterance = falaOriginal
    },
  }
}

const MP3 = (n: number) => `https://media.test/aulas/voz/${n}.mp3`
const TEXTOS = ['Trilha das Cores', 'Escolha uma experiência para começar.']

let audio: ReturnType<typeof audioFalso>
let sintese: ReturnType<typeof sinteseFalsa>
const pedidos: unknown[] = []
let responder: (corpo: unknown) => Response

beforeEach(() => {
  resetVozDoZappyNaPlataformaForTests()
  audio = audioFalso()
  sintese = sinteseFalsa()
  pedidos.length = 0
  responder = () => Response.json({ audios: [MP3(1), MP3(2)] })
})

afterEach(() => {
  audio.restaurar()
  sintese.restaurar()
  cleanup()
})

function espiarRota() {
  const fetchMock = spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (_url: unknown, init?: RequestInit) => {
        pedidos.push(JSON.parse(String(init?.body)))
        return responder(pedidos.at(-1))
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
  return fetchMock
}

function montar(props: Partial<Parameters<typeof ZappyOuvirButton>[0]> = {}) {
  render(
    <VozDoZappyNaPlataforma ativa>
      <ZappyOuvirButton textos={TEXTOS} {...props} />
    </VozDoZappyNaPlataforma>,
  )
}

describe('o "Ouvir" da plataforma na voz do Zappy', () => {
  test('⭐⭐ pede à rota numa chamada só e toca os MP3 em sequência, sem a voz do navegador', async () => {
    const fetchMock = espiarRota()
    try {
      montar()
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      // Enquanto espera, o botão diz que está carregando (e não trava: um toque cancela).
      expect(screen.queryByRole('button', { name: 'Carregando…' }) !== null).toBe(true)
      await waitFor(() => expect(audio.falas()).toEqual([MP3(1)]))
      act(() => audio.terminar())
      expect(audio.falas()).toEqual([MP3(1), MP3(2)])
      expect(pedidos).toEqual([{ textos: TEXTOS }])
      expect(sintese.falas).toEqual([])
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('o segundo toque toca na hora, sem perguntar de novo à rota', async () => {
    const fetchMock = espiarRota()
    try {
      montar()
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      await waitFor(() => expect(audio.falas()).toEqual([MP3(1)]))
      fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
      fireEvent.click(screen.getByRole('button', { name: 'Ouvir' }))
      // Sem espera: o MP3 sai dentro do próprio clique (é o que o iOS exige).
      expect(audio.falas()).toEqual([MP3(1), MP3(1)])
      expect(pedidos).toHaveLength(1)
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('sem rota, a legenda permanece e não há troca de narrador', async () => {
    responder = () => Response.json({ error: { code: 'VOICE_UNAVAILABLE' } }, { status: 503 })
    const fetchMock = espiarRota()
    const aviso = spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      montar()
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      await screen.findByRole('button', { name: /Voz indisponível/ })
      expect(sintese.falas).toEqual([])
      expect(audio.falas()).toEqual([])
    } finally {
      fetchMock.mockRestore()
      aviso.mockRestore()
    }
  })

  test('⚠️⚠️ um trecho sem voz (null): nada toca na voz do Zappy, nunca metade em cada voz', async () => {
    responder = () => Response.json({ audios: [MP3(1), null] })
    const fetchMock = espiarRota()
    try {
      montar()
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      await screen.findByRole('button', { name: /Voz indisponível/ })
      expect(sintese.falas).toEqual([])
      expect(audio.falas()).toEqual([])
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('o MP3 da autoria com assinatura do Zappy toca sem consultar o servidor', async () => {
    const fetchMock = espiarRota()
    // Mesmo hash conferido em staging para voz, modelo e roteiro.
    const audioUrl = 'https://media.test/aulas/voz/2d46f474625a1d53ef272599a89a611a.mp3'
    try {
      montar({ textos: ['Minhas criações'], audioUrl })
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      await waitFor(() => expect(audio.falas()).toEqual([audioUrl]))
      expect(pedidos).toHaveLength(0)
      expect(sintese.falas).toHaveLength(0)
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('narração antiga não substitui o Zappy e os parágrafos longos cabem na rota', async () => {
    const fetchMock = espiarRota()
    const texto = 'Uma atividade de contagem. '.repeat(16).trim()
    try {
      montar({ textos: [texto], audioUrl: 'https://media.test/antiga.mp3' })
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      await waitFor(() => expect(audio.falas()).toEqual([MP3(1)]))
      const lote = (pedidos[0] as { textos: string[] }).textos
      expect(lote.length).toBe(2)
      expect(lote.join(' ')).toBe(texto)
      expect(lote.every((t) => t.length <= 300)).toBe(true)
      expect(sintese.falas).toEqual([])
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('texto livre (o recado, o que a criança falou) nunca vai à rota', async () => {
    const fetchMock = espiarRota()
    try {
      montar({ textos: ['Oi, eu sou a Lia e moro na rua tal.'], textoLivre: true })
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      expect(pedidos).toEqual([])
      expect(sintese.falas.length > 0).toBe(true)
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('fora do Kids (sem o provedor), o botão segue como sempre: voz do navegador, sem rota', async () => {
    const fetchMock = espiarRota()
    try {
      render(<ZappyOuvirButton textos={TEXTOS} />)
      fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
      expect(pedidos).toEqual([])
      expect(sintese.falas.join(' ')).toBe(TEXTOS.join(' '))
    } finally {
      fetchMock.mockRestore()
    }
  })
})

test('o pé da aula fala também quando a parte está pronta', async () => {
  const fetchMock = espiarRota()
  responder = () => Response.json({ audios: [MP3(1)] })
  try {
    render(
      <VozDoZappyNaPlataforma ativa>
        <PecasDoKids>
          <LessonCopyProvider value={KIDS_LESSON_COPY}>
            <LessonSectionStatus items={[]} completed ouvir />
          </LessonCopyProvider>
        </PecasDoKids>
      </VozDoZappyNaPlataforma>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Ouvir o recado' }))
    await waitFor(() => expect(audio.falas()).toEqual([MP3(1)]))
    expect(JSON.stringify(pedidos)).toContain('Tudo pronto nesta parte. Pode seguir!')
  } finally {
    fetchMock.mockRestore()
  }
})

test('contingência lê a fila inteira em português, e a próxima tentativa volta ao Zappy', async () => {
  const fetchMock = espiarRota()
  try {
    responder = () => Response.json({ audios: [MP3(1), null] })
    render(
      <VozDoZappyNaPlataforma ativa fallbackNavegador>
        <ZappyOuvirButton textos={TEXTOS} />
      </VozDoZappyNaPlataforma>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
    await waitFor(() => expect(sintese.falas.join(' ')).toBe(TEXTOS.join(' ')))
    expect(audio.falas()).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
    responder = () => Response.json({ audios: [MP3(2)] })
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir' }))
    await waitFor(() => expect(audio.falas()).toEqual([MP3(1)]))
    act(() => audio.terminar())
    expect(audio.falas()).toEqual([MP3(1), MP3(2)])
    expect(pedidos).toHaveLength(2)
    expect(sintese.falas.join(' ')).toBe(TEXTOS.join(' '))
  } finally {
    fetchMock.mockRestore()
  }
})

test('a saudação mantém a leitura inteira quando um trecho não cabe na rota', async () => {
  const fetchMock = espiarRota()
  const trecho = 'a'.repeat(301)
  try {
    montar({ textos: ['Olá, Lia!', trecho], saudacao: { saudacao: 'Olá', nome: 'Lia' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
    await waitFor(() => expect(sintese.falas.join(' ')).toBe(`Olá, Lia! ${trecho}`))
    expect(pedidos).toEqual([])
    expect(audio.falas()).toEqual([])
  } finally {
    fetchMock.mockRestore()
  }
})

test('cancelar durante a espera não dispara a contingência e o suporte continua sem narração', async () => {
  const fetchMock = espiarRota()
  try {
    responder = () => Response.json({ audios: [null, null] })
    const view = render(
      <VozDoZappyNaPlataforma ativa fallbackNavegador>
        <ZappyOuvirButton textos={TEXTOS} />
      </VozDoZappyNaPlataforma>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Carregando…' }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(sintese.falas).toEqual([])
    view.rerender(
      <VozDoZappyNaPlataforma ativa={false} fallbackNavegador>
        <ZappyOuvirButton textos={TEXTOS} />
      </VozDoZappyNaPlataforma>,
    )
    expect(screen.queryByRole('button')).toBeNull()
  } finally {
    fetchMock.mockRestore()
  }
})

for (const fallback of [false, true]) {
  test(
    'Computação destaca os trechos em ordem na fila ' + (fallback ? 'de contingência' : 'do Zappy'),
    async () => {
      const fetchMock = espiarRota()
      const indices: number[] = []
      const onPart = (index: number) => {
        indices.push(index)
      }
      const textos = ['Acenda o farol', 'O barco precisa de luz. Vamos acender o farol?']
      function Mapa() {
        const voice = useNarracaoZappy(false, onPart)
        return (
          <button type="button" onClick={() => voice.falar(textos)}>
            Ouvir
          </button>
        )
      }
      try {
        if (fallback) responder = () => Response.json({ audios: [MP3(1), null] })
        render(
          <VozDoZappyNaPlataforma ativa fallbackNavegador={fallback}>
            <Mapa />
          </VozDoZappyNaPlataforma>,
        )
        fireEvent.click(await screen.findByRole('button', { name: 'Ouvir' }))
        await waitFor(() => expect(indices[0]).toBe(0))
        if (fallback) {
          expect(indices).toEqual([0, 1, 1])
          expect(audio.falas()).toEqual([])
        } else {
          expect(indices).toEqual([0])
          act(() => audio.terminar())
          expect(indices).toEqual([0, 1])
          expect(sintese.falas).toEqual([])
        }
        expect(pedidos).toHaveLength(1)
      } finally {
        fetchMock.mockRestore()
      }
    },
  )
}
