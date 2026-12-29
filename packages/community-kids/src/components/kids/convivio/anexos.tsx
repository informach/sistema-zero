'use client'

import {
  AvisoDeFalha,
  Botao,
  BotaoDeDesenho,
  Ladrilho,
} from '@sistemazero/member-shell/components/kids'
import type { HubAttachmentKind } from '@sistemazero/member-shell/lib/types'
import type { AttachmentUpload } from '@sistemazero/member-shell/lib/use-attachment-upload'
import { FileText, Film, Image, type LucideIcon, Music, Trash2 } from 'lucide-react'

const ICONE: Readonly<Record<HubAttachmentKind, LucideIcon>> = {
  image: Image,
  pdf: FileText,
  document: FileText,
  audio: Music,
  video: Film,
}

/** "Mostrar uma imagem": abre a escolha de arquivo do aparelho. */
export function BotaoDeAnexar({
  envio,
  desligado,
}: {
  envio: AttachmentUpload
  desligado: boolean
}) {
  return (
    <>
      <input {...envio.input} aria-label="Escolher um arquivo" className="hidden" />
      <Botao
        papel="outro"
        icone={Image}
        disabled={desligado || envio.atLimit}
        ocupado={envio.busy && 'Enviando'}
        onClick={envio.choose}
      >
        Mostrar uma imagem
      </Botao>
    </>
  )
}

/** O que vai junto da mensagem, e o que não deu para enviar. */
export function AnexosEscolhidos({
  envio,
  desligado,
}: {
  envio: AttachmentUpload
  desligado: boolean
}) {
  return (
    <>
      {envio.value.length > 0 ? (
        <ul aria-label="Vai junto" className="m-0 flex list-none flex-col gap-2 p-0">
          {envio.value.map(({ id, kind, originalName }) => (
            <li key={id} className="flex items-center gap-3">
              <Ladrilho icone={ICONE[kind]} cor="roxo" />
              <b className="min-w-0 flex-1 truncate">{originalName}</b>
              <BotaoDeDesenho
                menor
                icone={Trash2}
                rotulo={`Tirar ${originalName}`}
                disabled={desligado || envio.busy}
                onClick={() => envio.remove(id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {envio.failed.length > 0 ? (
        <AvisoDeFalha>
          {envio.failed.map(({ name, error }) => (name ? `${name}: ${error}` : error)).join(' ')}
        </AvisoDeFalha>
      ) : null}
    </>
  )
}
