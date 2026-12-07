import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject, type ProjectAsset } from '#core'
import { useProjectStore } from '../../state/projectStore'
import { nextRecordingName, SpeechRecorderDialog } from './SpeechRecorderDialog'

/**
 * O gravador das falas da Cena Viva (C5) com um microfone e um `MediaRecorder` de mentira: o
 * happy-dom não tem nenhum dos dois, e o que importa aqui é o caminho até o som entrar no projeto.
 */
type Win = typeof globalThis & { MediaRecorder?: unknown }
const win = window as unknown as Win
const original = { recorder: win.MediaRecorder, devices: navigator.mediaDevices }

class FakeRecorder {
  static isTypeSupported(mime: string) {
    return mime === 'audio/webm'
  }
  state: 'inactive' | 'recording' = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  start() {
    this.state = 'recording'
  }
  stop() {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['voz'], { type: 'audio/webm' }) })
    this.onstop?.()
  }
}

function useFakeMicrophone(allowed = true) {
  win.MediaRecorder = FakeRecorder
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: () =>
        allowed
          ? Promise.resolve({ getTracks: () => [{ stop() {} }] })
          : Promise.reject(new DOMException('não', 'NotAllowedError')),
    },
  })
}

beforeEach(() => {
  useProjectStore.setState({ project: createEmptyProject('p1', 'Cena'), isDirty: false })
})
afterEach(() => {
  cleanup()
  win.MediaRecorder = original.recorder
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: original.devices })
  useProjectStore.setState({ project: null, isDirty: false })
})

describe('gravador das falas da Cena Viva', () => {
  it('grava, ouve e guarda a fala no projeto como fala-1', async () => {
    useFakeMicrophone()
    const saved: string[] = []
    render(<SpeechRecorderDialog onClose={() => {}} onSaved={(name) => saved.push(name)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Gravar' }))
    const stop = await screen.findByRole('button', { name: 'Parar' })
    fireEvent.click(stop)
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(saved).toEqual(['fala-1']))
    const asset = useProjectStore.getState().project?.assets?.find((a) => a.name === 'fala-1')
    expect(asset?.kind).toBe('audio')
    expect(asset?.dataUrl.startsWith('data:audio/webm')).toBe(true)
  })

  it('microfone negado: avisa o adulto e não guarda nada', async () => {
    useFakeMicrophone(false)
    render(<SpeechRecorderDialog onClose={() => {}} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Gravar' }))
    expect((await screen.findByRole('alert')).textContent).toContain('microfone não foi liberado')
    expect(useProjectStore.getState().project?.assets ?? []).toEqual([])
  })

  it('o próximo nome livre segue a maior fala já gravada', () => {
    const audio = (name: string) => ({ name, kind: 'audio' }) as ProjectAsset
    expect(nextRecordingName([])).toBe('fala-1')
    expect(nextRecordingName([audio('fala-1'), audio('fala-7'), audio('musica')])).toBe('fala-8')
  })
})
