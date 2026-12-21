/**
 * A janela "Começar de um modelo" da Faísca (prancha 4 do canvas): um cartão por modelo com a
 * figura, o tipo, a frase e o Ouvir (fora do botão de escolher: botão dentro de botão não pode),
 * e "Começar com <nome>". Os modelos são os de `faiscaModelos.ts` (o fantasminha, o céu com sol e
 * as figuras da Cena Viva). Carregada sob demanda pela galeria.
 */
import type { CSSProperties, JSX } from 'react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AssetThumb } from '../AssetCard'
import { OuvirDaPlataforma } from './FaiscaDrawingsGallery'
import { FAISCA_GALERIA } from './faiscaGaleriaCopy'
import { FAISCA_MODELOS, type FaiscaModelo } from './faiscaModelos'

const M = FAISCA_GALERIA.modelos

export function FaiscaModelosDialog({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  /** Guarda e abre o desenho do modelo. `false` = não deu. */
  aoEscolher: (modelo: FaiscaModelo) => Promise<boolean>
}): JSX.Element {
  const tituloId = useId()
  const caixaRef = useRef<HTMLDivElement | null>(null)
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const ocupadoRef = useRef(false)
  // A figura de cada cartão: o próprio desenho do modelo, montado uma vez por janela aberta.
  const figuras = useMemo(
    () => new Map(FAISCA_MODELOS.map((modelo) => [modelo.id, modelo.montar()])),
    [],
  )

  useEffect(() => {
    caixaRef.current?.querySelector<HTMLButtonElement>('.pin-fx-modelo__escolher')?.focus()
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || ocupadoRef.current) return
      event.preventDefault()
      aoFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  const modelo = FAISCA_MODELOS.find((candidato) => candidato.id === escolhido) ?? null

  const comecar = async () => {
    if (!modelo || ocupadoRef.current) return
    ocupadoRef.current = true
    setOcupado(true)
    setFalhou(false)
    try {
      const ok = await aoEscolher(modelo)
      if (!ok) setFalhou(true)
    } catch {
      setFalhou(true)
    } finally {
      ocupadoRef.current = false
      setOcupado(false)
    }
  }

  return (
    <div className="pin-fx-janela" data-pin-faisca-modelos="">
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="pin-fx-janela__caixa"
      >
        <header className="pin-fx-cabecalho">
          <h2 id={tituloId} className="pin-fx-janela__titulo pin-fx-display">
            {M.titulo}
          </h2>
          <OuvirDaPlataforma textos={[M.titulo, M.fala]} />
          <div className="pin-fx-cabecalho__fim">
            <button
              type="button"
              className="pin-fx-voltar"
              aria-label={M.voltar}
              disabled={ocupado}
              onClick={aoFechar}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </header>
        {falhou ? (
          <p className="pin-fx-recado" role="alert">
            {M.falhou}
          </p>
        ) : null}
        <ul className="pin-fx-modelos">
          {FAISCA_MODELOS.map((item) => {
            const figura = figuras.get(item.id)
            return (
              <li key={item.id} className="pin-fx-modelo" data-escolhido={escolhido === item.id}>
                <button
                  type="button"
                  className="pin-fx-modelo__escolher"
                  aria-pressed={escolhido === item.id}
                  disabled={ocupado}
                  onClick={() => setEscolhido(item.id)}
                >
                  <span className="pin-fx-modelo__cena" aria-hidden="true">
                    {figura ? (
                      <span className="pin-fx-miniatura">
                        <AssetThumb asset={figura} surface="cover" />
                      </span>
                    ) : null}
                  </span>
                  <span className="pin-fx-modelo__linha">
                    <span className="min-w-0 flex-1">
                      <span className="pin-fx-modelo__nome pin-fx-display">{item.nome}</span>
                      <span className="pin-fx-modelo__frase">{FAISCA_GALERIA.selo[item.tipo]}</span>
                    </span>
                  </span>
                </button>
                <div className="flex justify-end px-[1.125rem] pb-[1.125rem]">
                  <OuvirDaPlataforma textos={[item.fala]} rotulo={`Ouvir ${item.nome}`} />
                </div>
              </li>
            )
          })}
        </ul>
        <div className="flex justify-end">
          <button
            type="button"
            className="fx-botao fx-botao--g"
            disabled={!modelo || ocupado}
            style={
              modelo
                ? undefined
                : ({ '--fx-cor': '#5b6785', '--fx-degrau': '#434d66' } as CSSProperties)
            }
            onClick={() => void comecar()}
          >
            {ocupado ? M.abrindo : modelo ? M.comecarCom(modelo.nome) : M.escolha}
          </button>
        </div>
      </div>
    </div>
  )
}
