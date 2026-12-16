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
    <div
      role="alert"
      data-faisca-import="falhou"
      className="flex flex-col items-center gap-3 rounded-3xl bg-[#fff4e5] p-5 text-center text-[#0f1a33] shadow-[0_0_0_2px_#f3c98b]"
    >
      <p className="m-0 font-extrabold text-[1.75rem] leading-tight">{titulo}</p>
      <p className="m-0 font-bold text-[#2c3752] text-lg">{FAISCA_JOGO_CONTINUA}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-14 items-center rounded-2xl bg-[#1b5cf3] px-6 font-extrabold text-white text-xl shadow-[0_5px_0_#1343b8] active:translate-y-1 active:shadow-none"
          >
            Tentar de novo
          </button>
        ) : null}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-14 items-center rounded-2xl bg-white px-6 font-extrabold text-[#0f1a33] text-xl shadow-[0_0_0_2px_#d6deea,0_5px_0_2px_#b9c6d9] active:translate-y-1"
        >
          {FAISCA_VOLTAR_AO_JOGO}
        </button>
      </div>
      {tecnico ? (
        <details className="text-left text-[#2c3752] text-sm">
          <summary className="cursor-pointer font-bold">Para um adulto</summary>
          <p className="m-0 mt-1">{tecnico}</p>
        </details>
      ) : null}
    </div>
  )
}
