'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { PensaLessonBlock } from '@sistemazero/core/learning'
import { emptyPensaBoard, type PensaBoardDocument } from '@sistemazero/core/pensa'
import { useLessonPreview } from '@sistemazero/member-shell/components/lesson-preview-context'
import type { PensaLessonHandle } from '@sistemazero/pensa/lesson'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Select } from '@sistemazero/ui/select'
import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { createPreviewBoardTransport } from '@/lib/creator-preview-board'
import type { LessonFormSnapshot } from '@/lib/lesson-form-buffer'

const PensaLesson = dynamic(() => import('@sistemazero/pensa/lesson').then((m) => m.PensaLesson), {
  ssr: false,
})

/** A sessão editorial vive só em memória; nenhuma rota ou identidade do aluno é usada. */
function TemporaryBoard({
  document,
  editable = false,
  onUse,
}: {
  document: LessonFormSnapshot<PensaBoardDocument> | null
  editable?: boolean
  onUse?(document: PensaBoardDocument): void
}) {
  const preview = useLessonPreview()
  const [band, setBand] = useState<AgeBand>('faisca')
  const effectiveBand = preview?.band ?? band
  const [session] = useState(() => {
    const id = crypto.randomUUID()
    return {
      id,
      transport: createPreviewBoardTransport({
        id,
        document: document ?? { ...emptyPensaBoard(), title: 'Minhas ideias' },
      }),
    }
  })
  const handle = useRef<PensaLessonHandle | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const apply = async () => {
    setBusy(true)
    setError(null)
    try {
      const board = await handle.current?.flush()
      if (!board) {
        setError('Aplique a edição aberta no cartão antes de usar o quadro.')
        return
      }
      onUse?.(structuredClone(board))
    } catch {
      setError('Não foi possível preparar o quadro. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-3">
      {!preview?.band ? (
        <label className="grid max-w-sm gap-1 text-sm">
          Apresentação da prévia
          <Select
            value={band}
            onChange={(e) => {
              const next = e.target.value
              if (AGE_BANDS.some((b) => b === next)) setBand(next as AgeBand)
            }}
          >
            {AGE_BANDS.map((b) => (
              <option key={b} value={b}>
                {AGE_BAND_DEFINITIONS[b].defaultName}
              </option>
            ))}
          </Select>
        </label>
      ) : null}
      <div className="h-[65dvh] min-h-96 overflow-auto rounded-xl border border-border">
        <PensaLesson
          handleRef={handle}
          boardId={session.id}
          presentation={creatorPedagogicalPresentation('pensa', effectiveBand)}
          adapter={{
            viewerId: 'editorial-preview',
            transport: session.transport,
            boardStorage: 'temporary',
            mode: effectiveBand === 'realizador' ? 'adult' : 'kids',
            readOnly: !editable,
            aiAllowed: false,
            onOpenGame: () => {},
            onOpenMission: () => {},
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {editable ? (
        <Button disabled={busy} onClick={() => void apply()}>
          {busy ? 'Preparando…' : 'Usar este quadro'}
        </Button>
      ) : null}
    </div>
  )
}

export function PensaInitialBoardEditor({
  value,
  onChange,
}: {
  value: LessonFormSnapshot<PensaBoardDocument> | null
  onChange(value: LessonFormSnapshot<PensaBoardDocument> | null): void
}) {
  const [open, setOpen] = useState(false)
  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <p className="font-semibold">Quadro inicial no Pensa</p>
      <p className="text-sm text-muted-foreground">
        {value
          ? `Modelo: ${value.title} (${value.nodes.length} cartões).`
          : 'A criança começa com um quadro vazio.'}{' '}
        O modelo é usado só na primeira entrada. O trabalho que ela já fez é preservado.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setOpen(true)}>
          {value ? 'Editar quadro inicial' : 'Preparar quadro inicial'}
        </Button>
        {value ? (
          <Button variant="ghost" onClick={() => onChange(null)}>
            Começar com quadro vazio
          </Button>
        ) : null}
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Preparar quadro inicial"
        className="max-w-6xl"
        description="Esta cópia é temporária. Use o quadro para confirmar o modelo da aula."
      >
        {open ? (
          <TemporaryBoard
            document={value}
            editable
            onUse={(board) => {
              onChange(board)
              setOpen(false)
            }}
          />
        ) : null}
      </Dialog>
    </section>
  )
}

export function PensaActivityCard({ block }: { block: PensaLessonBlock }) {
  return (
    <section
      aria-label="Atividade no Pensa"
      className="space-y-3 rounded-xl border border-border bg-card p-4"
    >
      <p className="font-semibold">Quadro de ideias no Pensa</p>
      <p className="text-sm text-muted-foreground">
        {block.purpose === 'experiment'
          ? 'Exploração, sem envio obrigatório.'
          : 'O aluno envia o quadro à equipe para concluir.'}{' '}
        A faixa muda a apresentação e os apoios. O conteúdo é o mesmo.
      </p>
      <TemporaryBoard document={block.initialBoard} />
    </section>
  )
}

export function PensaReadonlyBoard({ document }: { document: PensaBoardDocument }) {
  return <TemporaryBoard document={document} />
}
