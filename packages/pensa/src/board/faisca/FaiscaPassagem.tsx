import type { ReactNode } from 'react'
import { FxIcon, type FxIconName, FxSay } from './FaiscaUi'

/**
 * A passagem de um editor para outro na Faísca (canvas "Estados da Faísca, parte 2", 16/12/2026):
 * indo, as duas figuras com os pontinhos entre elas; não deu, o Zappy pensando, a frase com o
 * Ouvir, onde o trabalho ficou, "Tentar de novo" e o botão de voltar para onde ela estava. Nunca
 * pede que a criança "confira se a ideia foi guardada".
 *
 * ⚠️ O Ouvir só lê as frases fixas daqui (vão ao serviço de voz); nome de desenho nunca entra.
 */

export const PASSAGEM_INDO_ESTUDIO = 'Levando sua ideia para o Estúdio'
export const ESTUDIO_NAO_ABRIU = 'O Estúdio não abriu'
export const IDEIA_CONTINUA_NO_PENSA = 'Sua ideia continua no Pensa.'
export const FICAR_NO_PENSA = 'Ficar no Pensa'
export const DESENHOS_NAO_VIERAM = 'Seus desenhos não vieram agora'
export const DESENHO_NAO_VEIO = 'O desenho não veio'
export const HISTORIA_CONTINUA = 'Sua história continua aqui.'

export const ESTUDIO_FALHA = {
  'board-save': {
    titulo: 'Sua ideia ainda não foi guardada',
    detalhe: 'Seu quadro continua aberto. Toque em Tentar de novo para guardar e abrir o Estúdio.',
  },
  'cloud-check': {
    titulo: 'O Estúdio não conseguiu conferir seus jogos',
    detalhe: IDEIA_CONTINUA_NO_PENSA,
  },
  failed: { titulo: ESTUDIO_NAO_ABRIU, detalhe: IDEIA_CONTINUA_NO_PENSA },
}

type Listen = (textos: string[], rotulo: string, textoLivre?: boolean) => ReactNode

export function FxPassagemIndo({
  frase,
  de,
  para,
}: {
  frase: string
  de: FxIconName
  para: FxIconName
}) {
  return (
    <div className="pz-fx-passagem" role="status" data-faisca-passagem="indo">
      <div className="pz-fx-passagem__figuras" aria-hidden="true">
        <span className="pz-fx-passagem__fig pz-fx-passagem__fig--de">
          <FxIcon name={de} size={44} stroke={2.2} />
        </span>
        <span className="pz-fx-passagem__pontos">
          <span />
          <span />
          <span />
        </span>
        <span className="pz-fx-passagem__fig pz-fx-passagem__fig--para">
          <FxIcon name={para} size={44} stroke={2.2} />
        </span>
      </div>
      <p className="pz-fx-passagem__titulo">{frase}</p>
    </div>
  )
}

export function FxNaoVeio({
  titulo,
  detalhe,
  zappy,
  listen,
  onRetry,
  retryDisabled,
  ficar,
}: {
  titulo: string
  detalhe: string
  zappy?: string | undefined
  listen: Listen
  onRetry(): void
  retryDisabled?: boolean
  /** O segundo botão: voltar para onde ela estava, sem perder nada. */
  ficar?: Readonly<{ rotulo: string; onClick(): void }>
}) {
  return (
    <div
      className="pz-fx-passagem pz-fx-passagem--falhou"
      role="alert"
      data-faisca-passagem="falhou"
    >
      {zappy ? <img className="pz-fx-passagem__zappy" src={zappy} alt="" /> : null}
      <div className="pz-fx-passagem__fala">
        <p className="pz-fx-passagem__titulo">{titulo}</p>
        <FxSay size={56}>{listen([titulo, detalhe], 'Ouvir')}</FxSay>
      </div>
      <p className="pz-fx-passagem__detalhe">{detalhe}</p>
      <div className="pz-fx-passagem__botoes">
        <button
          type="button"
          className="pz-fx-btn pz-fx-btn--blue pz-fx-btn--64"
          onClick={onRetry}
          disabled={retryDisabled}
        >
          <FxIcon name="denovo" size={28} stroke={2.6} />
          Tentar de novo
        </button>
        {ficar ? (
          <button
            type="button"
            className="pz-fx-btn pz-fx-btn--white pz-fx-btn--64"
            onClick={ficar.onClick}
          >
            {ficar.rotulo}
          </button>
        ) : null}
      </div>
    </div>
  )
}
