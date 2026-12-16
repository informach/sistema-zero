/**
 * A fala do Estúdio para quem ainda não lê: o "segurar para ouvir" do editor da Faísca, os menus e
 * o painel de arrumação da Cena Viva e o "Ouvir" da nova criação. Módulo puro (sem Blockly nem
 * React), para a lista de projetos não carregar o editor.
 *
 * ⭐ Duas vozes (16/12/2026, "as vozes têm que ser no Zappy do ElevenLabs"):
 * - a do ZAPPY, quando o host registra o encaixe (`setStudioZappyVoice`; no Kids, o member-shell
 *   liga a rota `POST /api/voz-zappy/falas`, que gera o MP3 no ElevenLabs e o guarda no R2 público);
 * - a do APARELHO (`speechSynthesis`), em todo o resto: sem encaixe (Família, Escola, tablet,
 *   playground), com a rota fora do ar, com o `play()` recusado ou com a fala marcada livre.
 *
 * ⚠️⚠️ Proteção do menor: só a fala FIXA do código (`speak(texto, { fixa: true })`) vai ao Zappy.
 * Uma fala que cita um nome que a criança escreveu (o nome de um desenho, de um som) fica INTEIRA
 * na voz do aparelho: o texto iria a um provedor externo e viraria um MP3 público. Nunca metade em
 * cada voz.
 */

/** O que o host oferece para a voz do Zappy. */
export interface StudioZappyVoice {
  /**
   * Os MP3 da fala inteira, se já se sabe: as URLs na ordem; `null` quando a fala não tem voz do
   * Zappy (vai para o aparelho); `undefined` quando falta perguntar.
   */
  ready(text: string): readonly string[] | null | undefined
  /** Pergunta as URLs da fala inteira; `null` = vai para o aparelho. */
  resolve(text: string, signal: AbortSignal): Promise<readonly string[] | null>
}

export interface SpeakOptions {
  /**
   * A fala é TODA texto do código (nenhum nome que a criança escreveu): pode ir à voz do Zappy.
   * Ausente = voz do aparelho.
   */
  fixa?: boolean
}

/** Quanto a fala espera a rota antes de ir para a voz do aparelho. */
export const ZAPPY_VOICE_WAIT_MS = 4000

/** Dois quadros de silêncio, para destravar o `Audio` no gesto (iOS), como o `use-scene-voice`. */
const SILENCE =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='

interface SpeechState {
  /** Os encaixes registrados; vale o último (dois blocos do Estúdio na mesma aula registram os dois). */
  voices: StudioZappyVoice[]
  audio: HTMLAudioElement | null
  /** O elemento já tocou alguma vez: o iPhone o liberou, e destravar de novo cortaria a fala. */
  unlocked: boolean
  /** Cada fala nova ganha uma vez; a resposta atrasada de uma fala velha não toca. */
  turn: number
  pending: AbortController | null
}

const SLOT = Symbol.for('sz.studio.zappy-voice')

/**
 * Em `globalThis`: o host (member-shell) e o editor carregado sob demanda podem ter cópias deste
 * módulo em pedaços diferentes do bundle, e os dois precisam ver o mesmo encaixe.
 */
function state(): SpeechState {
  const g = globalThis as unknown as Record<symbol, SpeechState | undefined>
  g[SLOT] ??= { voices: [], audio: null, unlocked: false, turn: 0, pending: null }
  return g[SLOT]
}

function currentVoice(): StudioZappyVoice | null {
  const { voices } = state()
  return voices[voices.length - 1] ?? null
}

/**
 * Registra a voz do Zappy; devolve quem tira ESTE registro. Vale o último registro ainda de pé:
 * dois blocos do Estúdio na mesma página registram cada um o seu, e o primeiro que sai não
 * desliga a voz do outro. `null` não registra nada.
 */
export function setStudioZappyVoice(voice: StudioZappyVoice | null): () => void {
  if (!voice) return () => {}
  const s = state()
  const entry = { ...voice } satisfies StudioZappyVoice
  s.voices.push(entry)
  return () => {
    const at = s.voices.lastIndexOf(entry)
    if (at >= 0) s.voices.splice(at, 1)
  }
}

/** Só para testes: o bun roda os arquivos no mesmo processo. */
export function resetStudioSpeechForTests(): void {
  const s = state()
  s.pending?.abort()
  s.voices = []
  s.audio = null
  s.unlocked = false
  s.turn = 0
  s.pending = null
}

function deviceSpeechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

/** Há alguma voz: a do aparelho ou a do Zappy. */
export function speechAvailable(): boolean {
  return deviceSpeechAvailable() || currentVoice() !== null
}

function localPortugueseVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.localService && v.lang.toLowerCase() === 'pt-br') ??
      voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('pt')) ??
      null
    )
  } catch {
    return null
  }
}

function speakOnDevice(text: string): void {
  if (!deviceSpeechAvailable()) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'pt-BR'
    utterance.rate = 0.95
    // A voz do próprio aparelho, quando houver: a fala pode levar o nome dos desenhos da criança, e
    // a voz padrão do navegador pode ser um serviço remoto.
    const voice = localPortugueseVoice()
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  } catch {
    // Sem voz no aparelho: nada é dito, e o resto do Estúdio segue.
  }
}

function audioElement(): HTMLAudioElement | null {
  const s = state()
  if (s.audio) return s.audio
  if (typeof Audio !== 'function') return null
  try {
    s.audio = new Audio()
  } catch {
    return null
  }
  return s.audio
}

function stopAll(): void {
  const s = state()
  s.turn += 1
  s.pending?.abort()
  s.pending = null
  const el = s.audio
  if (el) {
    el.onended = null
    el.onerror = null
    try {
      el.pause()
    } catch {
      /* sem áudio */
    }
  }
  if (deviceSpeechAvailable()) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      /* sem voz */
    }
  }
}

/** Para a fala que estiver saindo, nas duas vozes. */
export function stopSpeech(): void {
  stopAll()
}

/**
 * Destrava o áudio DENTRO do gesto (o Safari do iOS só deixa tocar assim): toca um silêncio no
 * mesmo elemento que vai tocar o Zappy. Só com a voz do Zappy registrada; sem ela, nada.
 */
export function primeSpeech(): void {
  const s = state()
  if (!currentVoice() || s.unlocked) return
  const el = audioElement()
  if (!el) return
  try {
    el.onended = null
    el.onerror = null
    el.src = SILENCE
    el.play()?.then(
      () => {
        s.unlocked = true
      },
      () => {
        /* interrompido pela fala de verdade, ou recusado: a fala decide depois */
      },
    )
  } catch {
    /* sem áudio: a fala cai na voz do aparelho */
  }
}

/** Toca os MP3 em sequência; qualquer falha antes do primeiro som vai para o aparelho. */
function playFiles(urls: readonly string[], text: string, turn: number): void {
  const s = state()
  const el = audioElement()
  if (!el || !urls.length) {
    speakOnDevice(text)
    return
  }
  let index = 0
  let started = false
  const fallback = () => {
    if (s.turn !== turn) return
    el.onended = null
    el.onerror = null
    // Já tocou um trecho: não repete a fala no aparelho (seria metade em cada voz, e duas vezes).
    if (!started) speakOnDevice(text)
  }
  const next = () => {
    if (s.turn !== turn) return
    const url = urls[index++]
    if (!url) {
      el.onended = null
      el.onerror = null
      return
    }
    el.src = url
    try {
      const played = el.play()
      if (played && typeof played.then === 'function') {
        played.then(
          () => {
            started = true
            s.unlocked = true
          },
          () => fallback(),
        )
      } else {
        started = true
        s.unlocked = true
      }
    } catch {
      fallback()
    }
  }
  el.onended = next
  el.onerror = fallback
  next()
}

/**
 * Diz o texto. Com `fixa` e a voz do Zappy registrada, na voz do Zappy; senão, na do aparelho.
 * Uma fala nova cancela a anterior.
 */
export function speak(text: string, options: SpeakOptions = {}): void {
  if (!text) return
  stopAll()
  const s = state()
  const voice = options.fixa === true ? currentVoice() : null
  if (!voice) {
    speakOnDevice(text)
    return
  }
  const turn = s.turn
  let known: readonly string[] | null | undefined
  try {
    known = voice.ready(text)
  } catch {
    known = null
  }
  if (known === null) {
    speakOnDevice(text)
    return
  }
  if (known) {
    playFiles(known, text, turn)
    return
  }
  const controller = new AbortController()
  s.pending = controller
  const timer = setTimeout(() => controller.abort(), ZAPPY_VOICE_WAIT_MS)
  let asked: Promise<readonly string[] | null>
  try {
    asked = voice.resolve(text, controller.signal)
  } catch {
    asked = Promise.resolve(null)
  }
  void asked
    .catch(() => null)
    .then((urls) => {
      clearTimeout(timer)
      if (s.turn !== turn) return
      const timedOut = controller.signal.aborted
      if (s.pending === controller) s.pending = null
      if (urls?.length && !timedOut) playFiles(urls, text, turn)
      else speakOnDevice(text)
    })
}
