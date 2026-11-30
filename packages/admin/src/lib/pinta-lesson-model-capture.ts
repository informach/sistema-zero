import { canonicalJson } from '@sistemazero/core/creations'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import type { LessonDraftSession } from './lesson-draft-session'
import type { PintaLessonModelUpload } from './pinta-lesson-model-upload'

export interface PintaModelCaptureState {
  status: 'dirty' | 'saving' | 'saved' | 'error'
  error: string
}
interface Ports<T extends { kind: string }> {
  blockId: string
  assertCurrent(): void
  assertWritable?(): void
  captureDocument: PintaHandle['captureDocument']
  captureUnsavedDocument: PintaHandle['captureUnsavedDocument']
  captureControls(): boolean
  session: Pick<LessonDraftSession<T>, 'getSnapshot' | 'enqueue' | 'flush'>
  uploader: PintaLessonModelUpload
}

/** A single form opening owns capture, upload and the existing draft queue; no partial asset writer. */
export class PintaLessonModelCapture<T extends { kind: string }> {
  private readonly lifetime = new AbortController()
  private readonly listeners = new Set<() => void>()
  private state: PintaModelCaptureState = { status: 'dirty', error: '' }
  private dirtyVersion = 1
  private savedVersion = 0
  private timer: ReturnType<typeof setTimeout> | null = null
  private running: Promise<void> | null = null
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  constructor(private readonly ports: Ports<T>) {}
  private current = () => {
    this.lifetime.signal.throwIfAborted()
    this.ports.assertCurrent()
  }
  private update(state: PintaModelCaptureState) {
    if (
      this.lifetime.signal.aborted ||
      (this.state.status === state.status && this.state.error === state.error)
    )
      return
    this.state = state
    for (const listener of this.listeners) listener()
  }
  changed() {
    try {
      this.current()
    } catch {
      return false
    }
    this.dirtyVersion++
    this.update({ status: 'dirty', error: '' })
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.timer = null
      void this.flush().catch(() => {})
    }, 700)
    return true
  }
  flush(): Promise<void> {
    try {
      this.current()
    } catch (error) {
      return Promise.reject(error)
    }
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    if (this.running)
      return this.running.then(() => {
        this.current()
        return this.savedVersion < this.dirtyVersion ? this.flush() : undefined
      })
    const work = async () => {
      try {
        while (this.savedVersion < this.dirtyVersion) {
          this.current()
          this.update({ status: 'saving', error: '' })
          const version = this.dirtyVersion,
            snapshot = await this.ports.captureDocument()
          this.current()
          if (!snapshot)
            throw Error('Não foi possível capturar o desenho completo. A edição foi mantida.')
          const previous = this.ports.session
            .getSnapshot()
            .draft?.document.blocks.find((block) => block.id === this.ports.blockId)?.content
          const writable = () => {
            this.current()
            this.ports.assertWritable?.()
          }
          writable()
          const model = await this.ports.uploader.upload(
            snapshot.json,
            this.lifetime.signal,
            writable,
            previous && 'initialAsset' in previous ? previous.initialAsset : null,
          )
          this.current()
          writable()
          if (!this.ports.captureControls())
            throw Error('Os controles do bloco não puderam ser guardados. A edição foi mantida.')
          const block = this.ports.session
            .getSnapshot()
            .draft?.document.blocks.find((item) => item.id === this.ports.blockId)
          if (
            !block ||
            block.content.kind !== 'pinta' ||
            ('gallery' in block.content && block.content.gallery)
          )
            throw Error('A abertura atual não corresponde ao bloco deste desenho.')
          const initial = 'initialAsset' in block.content ? block.content.initialAsset : null
          if (
            canonicalJson(initial) !== canonicalJson(model) &&
            !this.ports.session.enqueue(
              { type: 'pinta-model', blockId: this.ports.blockId, model },
              true,
            )
          )
            throw Error('O rascunho não pode receber o modelo agora. A edição foi mantida.')
          await this.ports.session.flush()
          this.current()
          this.savedVersion = version
        }
        this.update({ status: 'saved', error: '' })
      } catch (error) {
        this.update({
          status: 'error',
          error:
            error instanceof Error
              ? error.message
              : 'Não consegui guardar o modelo completo. A edição foi mantida.',
        })
        throw error
      }
    }
    const job = Promise.resolve().then(work)
    this.running = job
    const clear = () => {
      if (this.running === job) this.running = null
    }
    void job.then(clear, clear)
    return job
  }
  async portable() {
    this.current()
    const snapshot = await this.ports.captureUnsavedDocument()
    this.current()
    if (!snapshot) throw Error('Não consegui capturar o arquivo completo para baixar.')
    return snapshot
  }
  retire() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.lifetime.abort(new Error('Esta abertura do editor foi encerrada.'))
    this.listeners.clear()
  }
}
