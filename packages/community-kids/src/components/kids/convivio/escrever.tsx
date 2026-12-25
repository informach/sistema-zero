'use client'

import { AvisoDeFalha, Botao } from '@sistemazero/member-shell/components/kids'
import { RichEditor } from '@sistemazero/member-shell/components/rich-editor'
import {
  type UploadedAttachment,
  useAttachmentUpload,
} from '@sistemazero/member-shell/lib/use-attachment-upload'
import { Send } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { comecosDoComentario } from '@/lib/comecos-de-comentario'
import { useFaixa, useJovem } from '../moldura/faixa'
import { AnexosEscolhidos, BotaoDeAnexar } from './anexos'
import type { Enviado, MensagemNova } from './tipos'

/** A caixa de escrever com formatação, do mesmo tamanho e contorno do `Campo`. */
export function CampoRico({
  rotulo,
  valor,
  exemplo,
  soLeitor = false,
  onMudar,
}: {
  rotulo: string
  valor: string
  exemplo?: string
  /** O título da parte já diz o que escrever: o nome do campo fica só para o leitor de tela. */
  soLeitor?: boolean
  onMudar: (valor: string) => void
}) {
  return (
    <div className="kz-campo w-full">
      {soLeitor ? null : <span aria-hidden>{rotulo}</span>}
      <RichEditor
        value={valor}
        onChange={onMudar}
        ariaLabel={rotulo}
        placeholder={exemplo}
        compact
      />
    </div>
  )
}

const comComeco = (texto: string, comeco: string) => {
  const base = texto.trim()
  return base ? `${base} ${comeco}` : comeco
}

/**
 * Escrever um comentário no Mural ou uma resposta no Clube, do Construtor em diante. Até o Inventor
 * há três começos de frase. O texto só sai da caixa depois que chegou.
 */
export function Escrever({
  rotulo,
  exemplo,
  enviar,
  soLeitor,
  onEnviar,
  children,
}: {
  rotulo: string
  exemplo?: string
  /** "Comentar" ou "Responder". */
  enviar: string
  soLeitor?: boolean
  onEnviar: (mensagem: MensagemNova) => Promise<Enviado>
  /** Outro botão ao lado de "Mostrar uma imagem". */
  children?: ReactNode
}) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const [texto, setTexto] = useState('')
  const [anexos, setAnexos] = useState<UploadedAttachment[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const envio = useAttachmentUpload({ value: anexos, onChange: setAnexos, disabled: ocupado })

  async function mandar() {
    const mensagem = texto.trim()
    if (!mensagem || ocupado || envio.busy) return
    setOcupado(true)
    setErro(null)
    const fim = await onEnviar({ texto: mensagem, anexos: anexos.map(({ id }) => id) })
    setOcupado(false)
    if (fim.erro !== null) {
      setErro(fim.erro)
      return
    }
    setTexto('')
    setAnexos([])
  }

  return (
    <div className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
      {jovem ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="kz-apoio">Comece com:</span>
          {comecosDoComentario(faixa).map((comeco) => (
            <Botao
              key={comeco.rotulo}
              papel="outro"
              icone={null}
              disabled={ocupado}
              onClick={() => setTexto((atual) => comComeco(atual, comeco.texto))}
            >
              {comeco.rotulo}
            </Botao>
          ))}
        </div>
      )}
      <CampoRico
        rotulo={rotulo}
        valor={texto}
        exemplo={exemplo}
        soLeitor={soLeitor}
        onMudar={setTexto}
      />
      <AnexosEscolhidos envio={envio} desligado={ocupado} />
      {erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null}
      <div className="flex flex-wrap items-center gap-3">
        <BotaoDeAnexar envio={envio} desligado={ocupado} />
        {children}
        <Botao
          papel={erro ? 'denovo' : 'terminar'}
          icone={erro ? undefined : Send}
          className="ms-auto"
          disabled={!texto.trim() || envio.busy}
          ocupado={ocupado && 'Enviando'}
          onClick={() => void mandar()}
        >
          {erro ? 'Tentar de novo' : enviar}
        </Botao>
      </div>
    </div>
  )
}
