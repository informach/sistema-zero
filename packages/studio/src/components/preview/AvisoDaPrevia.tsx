import {
  AvisoNoPalco,
  Botao,
  IconeParar,
  type PapelDoBotao,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { Clock } from 'lucide-react'
import type { ComponentProps, JSX, ReactNode } from 'react'
import { Button } from '#ui'
import { useStudioConfig } from '../../studio/config'
import { OuvirFrase } from '../OuvirFrase'

export interface AcaoDaPrevia {
  rotulo: string
  /** A cor do botão no Kids diz o que ele faz (`denovo`, `tirar`, `outro`). */
  papel: PapelDoBotao
  icone?: ComponentProps<typeof Botao>['icone']
  onClick: () => void
}

/**
 * O recado por cima da prévia: preparando, travou, não abriu, não guardou. É um lugar só para todos,
 * nas peças do design system no Kids e no cartão de sempre nas outras comunidades. A primeira ação é
 * a principal.
 */
export function AvisoDaPrevia({
  titulo,
  texto,
  urgente = false,
  acoes = [],
}: {
  titulo: string
  texto?: ReactNode
  /** Precisa de atenção agora; sem isso, só conta o que está acontecendo. */
  urgente?: boolean
  acoes?: readonly AcaoDaPrevia[]
}): JSX.Element {
  const kids = usePecasDoKids()
  const { faisca, explorador } = useStudioConfig()
  if (kids)
    return (
      <AvisoNoPalco
        titulo={titulo}
        urgente={urgente}
        ouvir={
          faisca || explorador ? (
            <OuvirFrase texto={[titulo, typeof texto === 'string' ? texto : ''].join('. ')} />
          ) : null
        }
        acoes={acoes.map((acao) => (
          <Botao key={acao.rotulo} papel={acao.papel} icone={acao.icone} onClick={acao.onClick}>
            {acao.rotulo}
          </Botao>
        ))}
      >
        {texto}
      </AvisoNoPalco>
    )
  return (
    <div
      role={urgente ? 'alert' : 'status'}
      className="absolute inset-0 flex items-center justify-center bg-sz-panel/95 p-6 text-center"
    >
      <div className="max-w-sm rounded-md border border-sz-border bg-sz-bg p-4 shadow-lg">
        <p className="text-sm font-semibold text-sz-fg">{titulo}</p>
        {texto ? <p className="mt-2 text-xs text-sz-fg-soft">{texto}</p> : null}
        {acoes.length > 0 ? (
          <div className="mt-3 flex items-center justify-center gap-2">
            {acoes.map((acao, i) => (
              <Button
                key={acao.rotulo}
                size="sm"
                variant={i === 0 ? 'primary' : 'ghost'}
                onClick={acao.onClick}
              >
                {acao.rotulo}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** A prévia parou de responder. A ação Parar também cancela um Rodar ainda em gravação. */
export function JogoTravado({ parar, esperar }: { parar: () => void; esperar: () => void }) {
  const { faisca, explorador } = useStudioConfig()
  return (
    <AvisoDaPrevia
      urgente
      titulo="O jogo parece travado"
      texto={
        faisca || explorador
          ? 'Os seus blocos estão guardados.'
          : 'Pode ser uma repetição que não termina. Os seus blocos estão guardados.'
      }
      acoes={[
        { rotulo: 'Parar', papel: 'tirar', icone: IconeParar, onClick: parar },
        { rotulo: 'Continuar esperando', papel: 'outro', icone: Clock, onClick: esperar },
      ]}
    />
  )
}
