/**
 * O painel Versões do Visionário em pixel (18/12/2026, plano §A): a lista das versões DENTRO do
 * desenho (`core/pixelVersions.ts`), cada uma com a miniatura do primeiro quadro do retrato
 * (camadas visíveis achatadas, as cores da paleta do retrato), "Voltar a esta" e o "Guardar
 * versão" com o porquê. A marcação e as classes são as do `PainelVersoes` do vetor
 * (`InventorPaineis.tsx`); o "lado a lado" do vetor fica de fora (o Comparar do pixel faz isso).
 *
 * Nomes e porquês são texto da pessoa: a fala que os leva vai com `fixa: false`.
 */
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { type JSX, type ReactNode, useMemo, useState } from 'react'
import { COPY } from '../../../../core/copy'
import { quadroDoRetratoDoPixel } from '../../../../core/pixelVersions'
import { PINTA_VERSION_WHY_MAX, type PintaPixelVersion } from '../../../../core/project'
import { Painel } from '../ConstrutorPaineis'
import { quando } from '../construtor'
import { PixelImagem } from './PixelImagem'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

function Miniatura({ versao }: { versao: PintaPixelVersion }): JSX.Element {
  const { bitmap, colors } = useMemo(() => quadroDoRetratoDoPixel(versao.snapshot), [versao])
  return (
    <span className="pin-pixel-versao__miniatura">
      <PixelImagem bitmap={bitmap} colors={colors} rotulo={P.miniaturaDaVersao} />
    </span>
  )
}

export function PainelVersoesDoPixel({
  versoes,
  agora,
  onGuardar,
  onVoltar,
  onFechar,
  nota,
}: {
  versoes: readonly PintaPixelVersion[]
  agora: number
  /** Guarda o desenho de agora; `true` quando entrou (o campo limpa). */
  onGuardar: (nome: string, porque: string) => boolean
  onVoltar: (id: string) => void
  onFechar: () => void
  nota?: ReactNode
}): JSX.Element {
  const I = COPY.inventor
  const [nome, setNome] = useState('')
  const [porque, setPorque] = useState('')

  function guardar(): void {
    if (onGuardar(nome, porque)) {
      setNome('')
      setPorque('')
    }
  }

  return (
    <Painel
      rotulo={I.versoes}
      titulo={I.versoes}
      lado="direita"
      onFechar={onFechar}
      selo={
        <span className="pin-construtor-selo">
          {COPY.construtor.versoesConta(versoes.length, CREATION_VERSION_LIMITS.max)}
        </span>
      }
    >
      {nota}
      {versoes.length === 0 ? (
        <p className="pin-construtor-dica">{COPY.construtor.semVersoes}</p>
      ) : (
        <ul className="pin-inventor-lista" aria-label={I.versoes}>
          {versoes.map((versao) => (
            <li key={versao.id} className="pin-inventor-versao" data-versao={versao.id}>
              <Miniatura versao={versao} />
              <span className="pin-inventor-versao__texto">
                <b>{versao.name}</b>
                <span>{quando(versao.createdAt, agora)}</span>
                {versao.why ? (
                  <span className="pin-inventor-versao__porque">{versao.why}</span>
                ) : null}
              </span>
              <button
                type="button"
                className="pin-construtor-mini"
                aria-label={COPY.construtor.voltarAVersao(versao.name)}
                onClick={() => onVoltar(versao.id)}
              >
                {COPY.construtor.voltarAEsta}
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="pin-construtor-campo">
        <span className="sr-only">{COPY.construtor.nomeDaVersao}</span>
        <input
          type="text"
          value={nome}
          maxLength={CREATION_VERSION_LIMITS.nameMax}
          placeholder={COPY.construtor.nomeDaVersao}
          onChange={(event) => setNome(event.target.value)}
        />
      </label>
      <div className="pin-construtor-linha">
        <label className="pin-construtor-campo">
          <span className="sr-only">{I.porqueAria}</span>
          <input
            type="text"
            value={porque}
            maxLength={PINTA_VERSION_WHY_MAX}
            placeholder={I.porque}
            onChange={(event) => setPorque(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <button type="button" className="pin-construtor-botao" onClick={guardar}>
          {COPY.construtor.guardarVersao}
        </button>
      </div>
    </Painel>
  )
}
