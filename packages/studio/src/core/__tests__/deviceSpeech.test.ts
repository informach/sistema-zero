import { afterEach, beforeEach, expect, test } from 'bun:test'
import {
  primeSpeech,
  resetStudioSpeechForTests,
  type StudioZappyVoice,
  setStudioZappyVoice,
  speak,
  speechAvailable,
  stopSpeech,
  ZAPPY_VOICE_WAIT_MS,
} from '../deviceSpeech'

/** O que saiu em cada voz, na ordem. */
let said: string[]
let played: string[]
/** Faz o próximo `play()` recusar (o iPhone sem gesto). */
let refusePlay: boolean
let audios: FakeAudio[]

class FakeAudio {
  src = ''
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  paused = true
  constructor() {
    audios.push(this)
  }
  play(): Promise<void> {
    if (refusePlay) return Promise.reject(new Error('NotAllowedError'))
    if (!this.src.startsWith('data:')) played.push(this.src)
    this.paused = false
    return Promise.resolve()
  }
  pause(): void {
    this.paused = true
  }
  /** O arquivo acabou de tocar. */
  end(): void {
    this.onended?.()
  }
}

type SpeechWindow = Record<string, unknown>
const win = window as unknown as SpeechWindow
const previous = {
  synth: win.speechSynthesis,
  utterance: win.SpeechSynthesisUtterance,
  audio: (globalThis as Record<string, unknown>).Audio,
}

beforeEach(() => {
  said = []
  played = []
  refusePlay = false
  audios = []
  resetStudioSpeechForTests()
  win.speechSynthesis = {
    cancel: () => said.push('<cancela>'),
    getVoices: () => [],
    speak: (u: { text: string }) => said.push(u.text),
  }
  win.SpeechSynthesisUtterance = class {
    lang = ''
    rate = 1
    voice: unknown = null
    constructor(readonly text: string) {}
  }
  ;(globalThis as Record<string, unknown>).Audio = FakeAudio
})

afterEach(() => {
  resetStudioSpeechForTests()
  win.speechSynthesis = previous.synth
  win.SpeechSynthesisUtterance = previous.utterance
  ;(globalThis as Record<string, unknown>).Audio = previous.audio
})

const spoken = () => said.filter((s) => s !== '<cancela>')
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

function voice(answer: (text: string) => Promise<readonly string[] | null>, known = new Map()) {
  const asked: string[] = []
  const v: StudioZappyVoice = {
    ready: (text) => known.get(text),
    resolve: (text) => {
      asked.push(text)
      return answer(text)
    },
  }
  return { v, asked }
}

test('sem a voz do Zappy registrada, a fala fixa sai no aparelho, como sempre', () => {
  speak('Quando começar.', { fixa: true })
  expect(spoken()).toEqual(['Quando começar.'])
  expect(audios).toHaveLength(0)
})

test('a fala fixa toca os MP3 do Zappy em ordem, sem a voz do aparelho', async () => {
  const { v, asked } = voice(async () => ['https://r2/a.mp3', 'https://r2/b.mp3'])
  setStudioZappyVoice(v)
  speak('Andar. Duas casas.', { fixa: true })
  await tick()
  expect(asked).toEqual(['Andar. Duas casas.'])
  expect(played).toEqual(['https://r2/a.mp3'])
  audios[0]?.end()
  await tick()
  expect(played).toEqual(['https://r2/a.mp3', 'https://r2/b.mp3'])
  expect(spoken()).toEqual([])
})

test('a fala já conhecida toca na hora, sem perguntar de novo', () => {
  const { v, asked } = voice(async () => null, new Map([['Oi', ['https://r2/oi.mp3']]]))
  setStudioZappyVoice(v)
  speak('Oi', { fixa: true })
  expect(asked).toEqual([])
  expect(played).toEqual(['https://r2/oi.mp3'])
})

test('⚠️ a fala livre (com o nome que a criança escreveu) nunca vai à voz do Zappy', async () => {
  const { v, asked } = voice(async () => ['https://r2/x.mp3'])
  setStudioZappyVoice(v)
  speak('meu-gatinho entrou na cena')
  speak('meu-gatinho entrou na cena', { fixa: false })
  await tick()
  expect(asked).toEqual([])
  expect(played).toEqual([])
  expect(spoken()).toEqual(['meu-gatinho entrou na cena', 'meu-gatinho entrou na cena'])
})

test('sem voz para a fala (null), a rota falhando ou o play recusado: a fala INTEIRA vai ao aparelho', async () => {
  setStudioZappyVoice(voice(async () => null).v)
  speak('Um', { fixa: true })
  await tick()
  expect(spoken()).toEqual(['Um'])

  resetStudioSpeechForTests()
  said = []
  setStudioZappyVoice(voice(async () => Promise.reject(new Error('503'))).v)
  speak('Dois', { fixa: true })
  await tick()
  expect(spoken()).toEqual(['Dois'])

  resetStudioSpeechForTests()
  said = []
  refusePlay = true
  setStudioZappyVoice(voice(async () => ['https://r2/tres.mp3']).v)
  speak('Três', { fixa: true })
  await tick()
  await tick()
  expect(spoken()).toEqual(['Três'])

  resetStudioSpeechForTests()
  said = []
  refusePlay = false
  setStudioZappyVoice(voice(async () => null, new Map([['Quatro', null]])).v)
  speak('Quatro', { fixa: true })
  expect(spoken()).toEqual(['Quatro'])
})

test('a rota que demora passa do prazo e a fala vai ao aparelho', async () => {
  let signal: AbortSignal | undefined
  const v: StudioZappyVoice = {
    ready: () => undefined,
    resolve: (_text, s) =>
      new Promise((resolve) => {
        signal = s
        s.addEventListener('abort', () => resolve(['https://r2/tarde.mp3']))
      }),
  }
  setStudioZappyVoice(v)
  const realSetTimeout = globalThis.setTimeout
  let waited = 0
  globalThis.setTimeout = ((fn: () => void, ms?: number) => {
    if (ms === ZAPPY_VOICE_WAIT_MS) {
      waited = ms
      return realSetTimeout(fn, 0)
    }
    return realSetTimeout(fn, ms)
  }) as typeof setTimeout
  try {
    speak('Devagar', { fixa: true })
  } finally {
    globalThis.setTimeout = realSetTimeout
  }
  await new Promise((resolve) => realSetTimeout(resolve, 5))
  expect(waited).toBe(ZAPPY_VOICE_WAIT_MS)
  expect(signal?.aborted).toBe(true)
  expect(played).toEqual([])
  expect(spoken()).toEqual(['Devagar'])
})

test('uma fala nova cancela a velha: a resposta atrasada não toca por cima', async () => {
  const resolvers: Array<(urls: readonly string[]) => void> = []
  const signals: AbortSignal[] = []
  setStudioZappyVoice({
    ready: () => undefined,
    resolve: (_text, s) => {
      signals.push(s)
      return new Promise((resolve) => resolvers.push(resolve))
    },
  })
  speak('Primeira', { fixa: true })
  speak('Segunda', { fixa: true })
  expect(signals[0]?.aborted).toBe(true)
  resolvers[1]?.(['https://r2/segunda.mp3'])
  resolvers[0]?.(['https://r2/primeira.mp3'])
  await tick()
  expect(played).toEqual(['https://r2/segunda.mp3'])
  expect(spoken()).toEqual([])

  stopSpeech()
  expect(audios[0]?.paused).toBe(true)
})

test('dois registros: tirar um não desliga a voz do outro', () => {
  const first = voice(async () => null, new Map([['Oi', ['https://r2/1.mp3']]]))
  const second = voice(async () => null, new Map([['Oi', ['https://r2/2.mp3']]]))
  const offFirst = setStudioZappyVoice(first.v)
  const offSecond = setStudioZappyVoice(second.v)
  offSecond()
  speak('Oi', { fixa: true })
  expect(played).toEqual(['https://r2/1.mp3'])
  offFirst()
  offFirst()
  speak('Oi', { fixa: true })
  expect(spoken()).toEqual(['Oi'])
})

test('destravar no gesto: só com a voz do Zappy, e só até o primeiro som', async () => {
  primeSpeech()
  expect(audios).toHaveLength(0)
  setStudioZappyVoice(voice(async () => null).v)
  primeSpeech()
  expect(audios[0]?.src.startsWith('data:audio/wav')).toBe(true)
  await tick()
  audios[0]!.src = ''
  primeSpeech()
  expect(audios[0]?.src).toBe('')
})

test('speechAvailable vale também só com a voz do Zappy', () => {
  delete win.speechSynthesis
  expect(speechAvailable()).toBe(false)
  const off = setStudioZappyVoice(voice(async () => null).v)
  expect(speechAvailable()).toBe(true)
  off()
  expect(speechAvailable()).toBe(false)
})
