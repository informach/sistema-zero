import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { VozDoZappyNoEstudio } from '@sistemazero/member-shell/components/creator/studio-zappy-voice'
import {
  resetVozDoZappyNaPlataformaForTests,
  VozDoZappyNaPlataforma,
} from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import { resetStudioSpeechForTests, speak } from '@sistemazero/studio/zappy-voice'
import { cleanup, render, waitFor } from '@testing-library/react'

/**
 * ⭐ A voz do Zappy no Estúdio (16/12/2026): a fala FIXA da Cena Viva ("segurar para ouvir", os
 * menus, o painel de arrumação) vai à rota da voz da plataforma quando o Kids liga o provedor, e
 * a fala com um nome que a criança escreveu nunca sai do aparelho.
 */

const MP3 = 'https://media.test/aulas/voz/andar.mp3'
const tocados: string[] = []
const falados: string[] = []
const pedidos: unknown[] = []
const janela = window as unknown as Record<string, unknown>
const original = {
  audio: globalThis.Audio,
  synth: janela.speechSynthesis,
  utterance: janela.SpeechSynthesisUtterance,
}

beforeEach(() => {
  resetVozDoZappyNaPlataformaForTests()
  resetStudioSpeechForTests()
  tocados.length = 0
  falados.length = 0
  pedidos.length = 0
  globalThis.Audio = class {
    src = ''
    onended: (() => void) | null = null
    onerror: (() => void) | null = null
    play() {
      if (!this.src.startsWith('data:')) tocados.push(this.src)
      return Promise.resolve()
    }
    pause() {}
  } as unknown as typeof Audio
  janela.speechSynthesis = {
    getVoices: () => [],
    cancel: () => {},
    speak: (f: { text: string }) => falados.push(f.text),
  }
  janela.SpeechSynthesisUtterance = class {
    lang = ''
    rate = 1
    voice: unknown = null
    constructor(public text: string) {}
  }
})

afterEach(() => {
  cleanup()
  resetStudioSpeechForTests()
  globalThis.Audio = original.audio
  janela.speechSynthesis = original.synth
  janela.SpeechSynthesisUtterance = original.utterance
})

function espiarRota(mp3: string | null = MP3) {
  return spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (url: unknown, init?: RequestInit) => {
        pedidos.push({ url: String(url), corpo: JSON.parse(String(init?.body)) })
        return Response.json({ audios: [mp3] })
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  )
}

describe('a voz do Zappy no Estúdio', () => {
  test('⭐ com o provedor do Kids, a fala fixa pede à rota e toca o MP3 do Zappy', async () => {
    const fetchMock = espiarRota()
    try {
      render(
        <VozDoZappyNaPlataforma ativa>
          <VozDoZappyNoEstudio />
        </VozDoZappyNaPlataforma>,
      )
      speak('Andar, para a direita.', { fixa: true })
      await waitFor(() => expect(tocados).toEqual([MP3]))
      expect(pedidos).toHaveLength(1)
      const [pedido] = pedidos as Array<{ url: string; corpo: { textos: string[] } }>
      expect(pedido?.url.endsWith('/api/voz-zappy/falas')).toBe(true)
      expect(pedido?.corpo.textos).toHaveLength(1)
      expect(falados).toEqual([])
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('⚠️ a fala livre não pede nada à rota', async () => {
    const fetchMock = espiarRota()
    try {
      render(
        <VozDoZappyNaPlataforma ativa>
          <VozDoZappyNoEstudio />
        </VozDoZappyNaPlataforma>,
      )
      speak('meu-gatinho entrou na cena')
      await new Promise((resolve) => setTimeout(resolve, 10))
      expect(pedidos).toEqual([])
      expect(falados).toEqual(['meu-gatinho entrou na cena'])
    } finally {
      fetchMock.mockRestore()
    }
  })

  test('sem o provedor e depois de desmontar, a fala fixa não troca de voz', async () => {
    const fetchMock = espiarRota()
    try {
      const fora = render(<VozDoZappyNoEstudio />)
      speak('Quando começar.', { fixa: true })
      expect(falados).toEqual([])
      fora.unmount()

      const dentro = render(
        <VozDoZappyNaPlataforma ativa>
          <VozDoZappyNoEstudio />
        </VozDoZappyNaPlataforma>,
      )
      dentro.unmount()
      speak('Pular.', { fixa: true })
      await new Promise((resolve) => setTimeout(resolve, 10))
      expect(pedidos).toEqual([])
      expect(falados).toEqual([])
    } finally {
      fetchMock.mockRestore()
    }
  })
})

test('com contingência o Estúdio lê a instrução fixa no aparelho quando falta o MP3', async () => {
  const rota = espiarRota(null)
  try {
    render(
      <VozDoZappyNaPlataforma ativa fallbackNavegador>
        <VozDoZappyNoEstudio />
      </VozDoZappyNaPlataforma>,
    )
    speak('Andar, para a direita.', { fixa: true })
    await waitFor(() => expect(falados).toEqual(['Andar, para a direita.']))
    expect(tocados).toEqual([])
    expect(pedidos).toHaveLength(1)
  } finally {
    rota.mockRestore()
  }
})
