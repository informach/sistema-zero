'use client'

import { Button } from '@sistemazero/ui/button'
import { Spinner } from '@sistemazero/ui/spinner'
import { FileText, Film, ImageIcon, Music, Paperclip, X } from 'lucide-react'
import { cn } from '../lib/cn'
import { formatBytes } from '../lib/hub-attachments'
import type { HubAttachmentKind } from '../lib/types'
import { type UploadedAttachment, useAttachmentUpload } from '../lib/use-attachment-upload'

export type { UploadedAttachment }

const KIND_ICON: Record<HubAttachmentKind, typeof FileText> = {
  image: ImageIcon,
  pdf: FileText,
  document: FileText,
  audio: Music,
  video: Film,
}

/** Os anexos de uma publicação na Família. No Kids, o mesmo envio (`useAttachmentUpload`) tem a tela dele. */
export function AttachmentUploader({
  value,
  onChange,
  disabled = false,
  max,
}: {
  value: UploadedAttachment[]
  onChange: (next: UploadedAttachment[]) => void
  disabled?: boolean
  max?: number
}) {
  const { busy, failed, atLimit, remove, input, choose } = useAttachmentUpload({
    value,
    onChange,
    disabled,
    max,
  })

  return (
    <div className="space-y-2">
      <input {...input} className="hidden" />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || busy || atLimit}
        onClick={choose}
      >
        {busy ? <Spinner className="size-4" /> : <Paperclip className="size-4" />}
        {busy ? 'Enviando…' : 'Anexar arquivo'}
      </Button>

      {value.length > 0 && (
        <ul className="space-y-1">
          {value.map((a) => {
            const Icon = KIND_ICON[a.kind]
            return (
              <li
                key={a.id}
                className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2 py-1 text-sm"
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{a.originalName}</span>
                <span className="shrink-0 text-muted-foreground text-xs">
                  {formatBytes(a.sizeBytes)}
                </span>
                <button
                  type="button"
                  aria-label={`Remover ${a.originalName}`}
                  className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                  onClick={() => remove(a.id)}
                  disabled={disabled || busy}
                >
                  <X className="size-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {failed.length > 0 && (
        <ul className={cn('space-y-0.5 text-destructive text-xs')}>
          {failed.map((f) => (
            <li key={f.localId}>{f.name ? `${f.name}: ${f.error}` : f.error}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
