import { Botao, Recado, ZappyDaCasa } from '@sistemazero/ui/kids'
import { ArrowLeft, RotateCw } from 'lucide-react'
import type { JSX } from 'react'

/**
 * A falha do "Trazer do Pinta" e do "Trazer do Molda" no jeito da Faísca (canvas "Estados da
 * Faísca, parte 2", 16/12/2026): a frase grande diz o que não veio e onde o trabalho ficou, com
 * "Tentar de novo" e o botão de voltar ao jogo. O motivo técnico (formato, tamanho) fica guardado
 * para um adulto, fechado.
 */
export const FAISCA_DESENHOS_NAO_VIERAM = 'Seus desenhos não vieram agora'
export const FAISCA_MODELOS_NAO_VIERAM = 'Seus modelos não vieram agora'
export const FAISCA_DESENHO_NAO_ENTROU = 'O desenho não entrou no jogo'
export const FAISCA_MODELO_NAO_ENTROU = 'O modelo não entrou no jogo'
export const FAISCA_JOGO_CONTINUA = 'Seu jogo continua aqui.'
export const FAISCA_VOLTAR_AO_JOGO = 'Voltar ao jogo'

export function FaiscaImportFailure({
  titulo,
  tecnico,
  onRetry,
  onBack,
}: {
  titulo: string
  /** A frase de sempre, para o adulto ("Para um adulto"). */
  tecnico?: string | null
  onRetry?: () => void
  onBack: () => void
}): JSX.Element {
  return (
    <div data-faisca-import="falhou">
      <Recado
        falha
        titulo={titulo}
        figura={<ZappyDaCasa jeito="thinking" />}
        nivel="h3"
        acoes={
          <>
            {onRetry ? (
              <Botao papel="denovo" icone={RotateCw} onClick={onRetry}>
                Tentar de novo
              </Botao>
            ) : null}
            <Botao papel="outro" icone={ArrowLeft} onClick={onBack}>
              {FAISCA_VOLTAR_AO_JOGO}
            </Botao>
          </>
        }
      >
        {FAISCA_JOGO_CONTINUA}
      </Recado>
      {tecnico ? (
        <details className="sz-problema__disse">
          <summary>Para um adulto</summary>
          <p>{tecnico}</p>
        </details>
      ) : null}
    </div>
  )
}
