'use client'

import { Campo } from '@sistemazero/member-shell/components/kids'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { useId } from 'react'

/** Contar com as próprias palavras, escrevendo ou, quando a família liga a voz, falando. */
export function useCampoComFala({
  rotulo,
  valor,
  onMudar,
  onOcupado,
  onFalou,
  viewerId,
  voz,
  paraEquipe = false,
  exemplo = 'Pode deixar vazio',
  linhas = 3,
  maximo = 900,
  desligado = false,
}: {
  rotulo: string
  valor: string
  onMudar: (valor: string) => void
  /** Gravando ou escrevendo a fala: quem envia espera. */
  onOcupado: (ocupado: boolean) => void
  /** Um pedaço do texto veio da fala: os Recados contam isso para a equipe. */
  onFalou?: () => void
  viewerId: string
  voz: boolean
  /** O texto vai para a equipe: vale a "Voz para recados" da família, e não a de criar. */
  paraEquipe?: boolean
  exemplo?: string
  linhas?: number
  maximo?: number
  desligado?: boolean
}) {
  const id = useId()
  return {
    campo: (
      <Campo
        className="w-full"
        id={id}
        linhas={linhas}
        rotulo={rotulo}
        placeholder={exemplo}
        value={valor}
        maxLength={maximo}
        readOnly={desligado}
        onChange={(evento: React.ChangeEvent<HTMLTextAreaElement>) => onMudar(evento.target.value)}
      />
    ),
    falar: voz ? (
      <VoiceInputButton
        teamMessage={paraEquipe}
        viewerId={viewerId}
        value={valor}
        maxLength={maximo}
        onChange={onMudar}
        onSpoken={() => onFalou?.()}
        onBusyChange={onOcupado}
        textareaId={id}
        disabled={desligado}
      />
    ) : null,
  }
}

/** No formulário comum, Falar fica logo depois da caixa de texto. */
export function CampoComFala(props: Parameters<typeof useCampoComFala>[0]) {
  const { campo, falar } = useCampoComFala(props)
  return (
    <>
      {campo}
      {falar}
    </>
  )
}
