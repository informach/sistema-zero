/**
 * A janela "Começar de um modelo" da Faísca (prancha 3 do canvas "Galerias do Pensa e do Molda da
 * Faísca"): um cartão por modelo pronto com a figura (a miniatura isométrica do próprio modelo), a
 * frase e o Ouvir (fora do botão de escolher: botão dentro de botão não pode), e "Começar com
 * <nome>", que já cria e abre o modelo, sem a tela do nome. Carregada sob demanda pela galeria.
 */
import type { CSSProperties, JSX } from 'react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { MOLDA_TEMPLATES } from '../../../templates/catalog'
import { IsoModelThumb } from '../thumbs'
import { OuvirDaPlataforma } from './FaiscaModelsGallery'
import { FAISCA_GALERIA } from './faiscaGaleriaCopy'

const M = FAISCA_GALERIA.modelos

export function FaiscaModelosDialog({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  /** Cria e abre o modelo pronto. `false` = não deu. */
  aoEscolher: (templateId: string) => Promise<boolean>
}): JSX.Element {
  const tituloId = useId()
  const caixaRef = useRef<HTMLDivElement | null>(null)
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const ocupadoRef = useRef(false)
  // A figura de cada cartão: o próprio modelo, montado uma vez por janela aberta.
  const modelos = useMemo(
    () =>
      MOLDA_TEMPLATES.map((template) => ({
        id: template.id,
        nome: COPY.templates.items[template.id].title,
        fala: M.fala[template.id] ?? COPY.templates.items[template.id].description,
        figura: template.build(),
      })),
    [],
  )

  useEffect(() => {
    caixaRef.current?.querySelector<HTMLButtonElement>('.mld-fxg-modelo__escolher')?.focus()
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || ocupadoRef.current) return
      event.preventDefault()
      aoFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])

  const modelo = modelos.find((candidato) => candidato.id === escolhido) ?? null

  const comecar = async () => {
    if (!modelo || ocupadoRef.current) return
    ocupadoRef.current = true
    setOcupado(true)
    setFalhou(false)
    try {
      const ok = await aoEscolher(modelo.id)
      if (!ok) setFalhou(true)
    } catch {
      setFalhou(true)
    } finally {
      ocupadoRef.current = false
      setOcupado(false)
    }
  }

  return (
    <div className="mld-fxg-janela" data-mld-faisca-modelos="">
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="mld-fxg-janela__caixa"
      >
        <header className="mld-fxg-cabecalho">
          <h2 id={tituloId} className="mld-fxg-janela__titulo mld-fxg-display">
            {M.titulo}
          </h2>
          <OuvirDaPlataforma textos={[M.titulo]} />
          <div className="mld-fxg-cabecalho__fim">
            <button
              type="button"
              className="mld-fxg-voltar"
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
          <p className="mld-fxg-recado" role="alert">
            {M.falhou}
          </p>
        ) : null}
        <ul className="mld-fxg-modelos">
          {modelos.map((item) => (
            <li key={item.id} className="mld-fxg-modelo" data-escolhido={escolhido === item.id}>
              <button
                type="button"
                className="mld-fxg-modelo__escolher"
                aria-pressed={escolhido === item.id}
                disabled={ocupado}
                onClick={() => setEscolhido(item.id)}
              >
                <span className="mld-fxg-modelo__cena" aria-hidden="true">
                  <span className="mld-fxg-miniatura grid place-items-center p-3">
                    <IsoModelThumb model={item.figura} label={item.nome} />
                  </span>
                </span>
                <span className="mld-fxg-modelo__linha">
                  <span className="min-w-0 flex-1">
                    <span className="mld-fxg-modelo__nome mld-fxg-display">{item.nome}</span>
                    <span className="mld-fxg-modelo__frase">{item.fala}</span>
                  </span>
                </span>
              </button>
              <div className="flex justify-end px-[1.125rem] pb-[1.125rem]">
                <OuvirDaPlataforma
                  textos={[`${item.nome}. ${item.fala}`]}
                  rotulo={`Ouvir ${item.nome}`}
                />
              </div>
            </li>
          ))}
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
