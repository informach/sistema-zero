import { STUDIO_PYTHON_MATERIAL_DATA_LIMITS } from '@sistemazero/core/studio/python-material-policy'
import { ArrowLeft, Download, ExternalLink, Music, Pause, Play, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, Modal } from '#ui'
import { isPythonProject } from '../../core/editableProject'
import { projectUsesPgzero } from '../../core/pgzeroMediaPaths'
import { normalizeAssetName } from '../../core/projectAssets'
import { projectUsesRaylib } from '../../core/raylibMediaPaths'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { type StudioSonoraItem, useStudioSonoraLibrary } from '../../studio/sonora-library'
import { uniqueAssetName } from './assetNames'
import { fileToAudioAssetDataUrl } from './imageProcessing'

export function SonoraItems({
  back,
  onBrought,
}: {
  back?: () => void
  onBrought: (name: string) => void
}) {
  const library = useStudioSonoraLibrary()
  const store = useProjectStoreApi()
  const project = useProjectStore((s) => s.project)
  const [items, setItems] = useState<StudioSonoraItem[] | null>(null)
  const [refresh, reload] = useState(0)
  const [filter, changeFilter] = useState<'music' | 'sound'>('music')
  const [error, report] = useState('')
  const [partial, setPartial] = useState(false)
  const [busy, lock] = useState(false)
  const [playing, show] = useState('')
  const preview = useRef<{ url: string; audio: HTMLAudioElement } | null>(null)
  const request = useRef<AbortController | null>(null)
  function stop() {
    const last = preview.current
    if (last) {
      last.audio.pause()
      URL.revokeObjectURL(last.url)
      preview.current = null
    }
    show('')
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: Atualizar relê a galeria editada em outra aba.
  useEffect(() => {
    if (!library) return
    const ctl = new AbortController()
    request.current = ctl
    setItems(null)
    setPartial(false)
    report('')
    lock(false)
    show('')
    library
      .list({
        signal: ctl.signal,
        onIncomplete: () => {
          if (!ctl.signal.aborted) setPartial(true)
        },
      })
      .then((list) => {
        if (!ctl.signal.aborted) setItems(list)
      })
      .catch(() => {
        if (!ctl.signal.aborted)
          report('Não foi possível abrir a galeria do Sonora. Tente de novo.')
      })
    return () => {
      ctl.abort()
      const last = preview.current
      if (last) {
        last.audio.pause()
        URL.revokeObjectURL(last.url)
        preview.current = null
      }
    }
  }, [library, refresh])
  if (!library || !project) return null
  const visible = items?.filter((item) => item.role === filter)
  const python = isPythonProject(project)
  const pgzero = python && projectUsesPgzero(project)
  const raylib = python && projectUsesRaylib(project)
  async function listen(item: StudioSonoraItem) {
    stop()
    report('')
    if (item.id === playing) return
    try {
      const url = URL.createObjectURL(item.audio())
      const audio = new Audio(url)
      preview.current = { url, audio }
      audio.onended = () => {
        if (preview.current?.audio === audio) stop()
      }
      show(item.id)
      await audio.play().catch(() => {
        if (preview.current?.audio === audio) {
          stop()
          report('Não foi possível ouvir o som.')
        }
      })
    } catch (err) {
      report(err instanceof Error ? err.message : 'Não foi possível ouvir o som.')
    }
  }
  async function bring(item: StudioSonoraItem) {
    if (busy) return
    const ctl = request.current
    stop()
    lock(true)
    report('')
    try {
      const file = new File([item.audio()], 'sonora.wav', { type: 'audio/wav' })
      const { dataUrl } = await fileToAudioAssetDataUrl(
        file,
        python ? STUDIO_PYTHON_MATERIAL_DATA_LIMITS : undefined,
      )
      if (!ctl || ctl.signal.aborted) return
      const state = store.getState()
      if (!state.project || state.project.id !== project?.id || state.editingAccess !== 'author')
        throw Error('O projeto mudou. Abra os materiais de novo.')
      const assets = state.project.assets ?? []
      // O título do Sonora aceita 120 caracteres e emojis. No jogo, reservar
      // espaço para o sufixo de nomes repetidos e manter o nome usado nos blocos.
      const existing = assets.find(
        (a) => a.kind === 'audio' && a.source === 'library' && a.libId === item.id,
      )
      const base =
        normalizeAssetName(item.name.slice(0, 40)) ?? (item.role === 'music' ? 'musica' : 'efeito')
      const name = existing?.name ?? uniqueAssetName(base, new Set(assets.map((a) => a.name)))
      // O Pygame Zero só reproduz WAV em sounds/. A Raylib também aceita WAV em music/.
      const problem = state.addAsset({
        name,
        kind: 'audio',
        source: 'library',
        dataUrl,
        libId: item.id,
        ...(pgzero ? { pgzeroAudio: 'sound' as const } : raylib ? { pgzeroAudio: item.role } : {}),
      })
      if (problem) throw Error(problem)
      onBrought(store.getState().project?.assets?.find((a) => a.libId === item.id)?.name ?? name)
    } catch (err) {
      if (!ctl?.signal.aborted)
        report(err instanceof Error ? err.message : 'Não foi possível trazer o som.')
    } finally {
      if (!ctl?.signal.aborted) lock(false)
    }
  }
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-auto p-2">
      <div className="flex flex-wrap items-center gap-2">
        {back ? (
          <Button size="sm" icone={ArrowLeft} onClick={back}>
            Voltar
          </Button>
        ) : null}
        <Button
          size="sm"
          variant={filter === 'music' ? 'primary' : 'subtle'}
          aria-pressed={filter === 'music'}
          icone={Music}
          onClick={() => {
            stop()
            changeFilter('music')
          }}
        >
          Músicas
        </Button>
        <Button
          size="sm"
          variant={filter === 'sound' ? 'primary' : 'subtle'}
          aria-pressed={filter === 'sound'}
          onClick={() => {
            stop()
            changeFilter('sound')
          }}
        >
          Efeitos
        </Button>
        <Button size="sm" icone={RefreshCw} disabled={busy} onClick={() => reload((x) => x + 1)}>
          Atualizar lista
        </Button>
        <Button size="sm" icone={ExternalLink} onClick={library.open}>
          Abrir Sonora
        </Button>
      </div>
      <p className="text-sm text-sz-fg-soft">
        Sons deste perfil.{' '}
        {pgzero ? 'Os sons em WAV ficam na pasta sounds.' : 'O jogo guarda uma cópia de cada som.'}
      </p>
      {partial && (
        <p role="status">
          Mostrando os sons deste aparelho. Use “Atualizar lista” para buscar os demais.
        </p>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {!items && !error ? <p role="status">Buscando sons…</p> : null}
      {visible?.length === 0 && !partial ? (
        <p>Crie no Sonora e volte aqui para atualizar a lista.</p>
      ) : null}
      {visible?.map((item) => {
        const imported = project.assets?.some((a) => a.libId === item.id && a.kind === 'audio')
        return (
          <div
            key={item.id}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-sz-border p-3"
          >
            <div className="min-w-0 flex-1 break-words">
              <strong>{item.name}</strong>
              {item.role === 'sound' ? (
                <p className="text-sm text-sz-fg-soft">{item.project}</p>
              ) : null}
            </div>
            <Button
              size="sm"
              icone={playing === item.id ? Pause : Play}
              disabled={busy}
              onClick={() => void listen(item)}
            >
              {playing === item.id ? 'Parar' : 'Ouvir'}
            </Button>
            <Button
              size="sm"
              variant="primary"
              papel="projeto"
              icone={Download}
              disabled={busy}
              onClick={() => void bring(item)}
            >
              {imported ? 'Atualizar' : 'Trazer'}
            </Button>
          </div>
        )
      })}
    </div>
  )
}

export default function SonoraImport({ onClose }: { onClose: () => void }) {
  return (
    <Modal open title="Trazer do Sonora" onClose={onClose} kids={{ largura: 'larga' }}>
      <SonoraItems onBrought={onClose} />
    </Modal>
  )
}
