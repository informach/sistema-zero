'use client'

import { type RefObject, useRef, useState } from 'react'
import {
  classifyMime,
  formatBytes,
  HUB_ATTACHMENT_LIMITS,
  HUB_UPLOAD_ACCEPT,
} from './hub-attachments'
import { sessionFetch as fetch } from './session-fetch'
import type { HubAttachmentKind } from './types'

export interface UploadedAttachment {
  id: string
  kind: HubAttachmentKind
  mime: string
  originalName: string
  sizeBytes: number
}

/** Um arquivo que não foi, com o motivo. `name` vazio = o limite de arquivos. */
export interface FailedUpload {
  localId: string
  name: string
  error: string
}

async function readError(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
  return body?.error?.message ?? 'Falha no envio do anexo.'
}

async function uploadOne(file: File): Promise<UploadedAttachment> {
  const kind = classifyMime(file.type)
  if (!kind) throw new Error('Tipo de arquivo não suportado.')
  if (file.size > HUB_ATTACHMENT_LIMITS.maxBytesByKind[kind]) {
    throw new Error(`Acima do limite (${formatBytes(HUB_ATTACHMENT_LIMITS.maxBytesByKind[kind])}).`)
  }

  // Imagem: re-encode no BFF (strip EXIF + anti bomba) — vai por multipart.
  if (kind === 'image') {
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/hub/uploads/image', { method: 'POST', body: fd })
    if (!res.ok) throw new Error(await readError(res))
    const b = (await res.json()) as UploadedAttachment
    return b
  }

  // Demais: presign + PUT direto no R2 (Content-Type/Length assinados).
  const presignRes = await fetch('/api/hub/uploads/presign', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      kind,
      mime: file.type,
      sizeBytes: file.size,
      originalName: file.name,
    }),
  })
  if (!presignRes.ok) throw new Error(await readError(presignRes))
  const presign = (await presignRes.json()) as { id: string; uploadUrl: string }
  const put = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': file.type },
    body: file,
  })
  if (!put.ok) throw new Error('Falha ao enviar o arquivo para o armazenamento.')
  return {
    id: presign.id,
    kind,
    mime: file.type,
    originalName: file.name,
    sizeBytes: file.size,
  }
}

export interface AttachmentUpload {
  value: readonly UploadedAttachment[]
  busy: boolean
  failed: readonly FailedUpload[]
  atLimit: boolean
  remove: (id: string) => void
  /** O campo de arquivo, escondido: a tela mostra o botão dela e chama `choose`. */
  input: {
    ref: RefObject<HTMLInputElement | null>
    type: 'file'
    multiple: true
    accept: string
    disabled: boolean
    onChange: (event: { target: HTMLInputElement }) => void
  }
  choose: () => void
}

/**
 * O envio de anexos do hub, sem tela. Imagens vão por `/api/hub/uploads/image` (re-encode WebP no
 * BFF); os demais por presign e PUT direto no R2 (`/api/hub/uploads/presign`): arquivo grande não
 * toca o servidor. Cada envio registra o metadado `pending_upload` no hub, e quem publica manda os
 * `id`s junto (lá viram `ready`). Os envios são um por vez, para não correrem no mesmo valor.
 */
export function useAttachmentUpload({
  value,
  onChange,
  disabled = false,
  max = HUB_ATTACHMENT_LIMITS.maxPerPost,
}: {
  value: UploadedAttachment[]
  onChange: (next: UploadedAttachment[]) => void
  disabled?: boolean
  max?: number
}): AttachmentUpload {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<FailedUpload[]>([])

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setFailed([])
    setBusy(true)
    // `current` evita corrida do `value` capturado no closure entre uploads.
    let current = value
    const room = Math.max(0, max - current.length)
    const batch = Array.from(files).slice(0, room)
    const errors: FailedUpload[] = []
    for (const file of batch) {
      try {
        const uploaded = await uploadOne(file)
        current = [...current, uploaded]
        onChange(current)
      } catch (error) {
        errors.push({
          localId: `${file.name}-${file.size}`,
          name: file.name,
          error: error instanceof Error ? error.message : 'Falha no envio.',
        })
      }
    }
    if (files.length > room) {
      errors.push({ localId: 'limit', name: '', error: `Máximo de ${max} anexos por publicação.` })
    }
    setFailed(errors)
    setBusy(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  function remove(id: string) {
    onChange(value.filter((a) => a.id !== id))
  }

  return {
    value,
    busy,
    failed,
    atLimit: value.length >= max,
    remove,
    input: {
      ref: inputRef,
      type: 'file',
      multiple: true,
      accept: HUB_UPLOAD_ACCEPT,
      disabled: disabled || busy,
      onChange: (event) => void onFiles(event.target.files),
    },
    choose: () => inputRef.current?.click(),
  }
}
