/**
 * As PARTES do Pinta do Explorador (17/12/2026, coluna direita do canvas do Explorador): uma linha
 * por parte, com a figura, o nome pronto e o olho, e "Nova parte" (desligado com quatro), que abre
 * os nomes que faltam. Sem digitar.
 *
 * A parte é um grupo `parte-<nome>` (ver `partes.ts`). A parte escolhida é onde as formas novas
 * nascem: o editor avisa o escopo por `setNewShapesGroupId`, e o carimbo entra no MESMO commit da
 * forma (sem desfazer a mais).
 */
import { type JSX, useEffect, useId, useState } from 'react'
import { COPY } from '../../../core/copy'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { IconeMais, IconeOlho } from './icones'
import {
  alternarParte,
  formasDaParte,
  grupoDaParte,
  juntarPartes,
  PARTE_COR,
  PARTES,
  PARTES_MAX,
  type ParteId,
  partesDoDesenho,
  parteVisivel,
} from './partes'

const FIGURA: Record<ParteId, JSX.Element> = {
  ceu: <path d="M7 18h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1A4 4 0 0 0 7 18z" />,
  chao: <path d="M3 15c3-2 6-2 9 0s6 2 9 0M3 20h18" />,
  personagem: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c1-4 4-6 7-6s6 2 7 6" />
    </>
  ),
  coisa: (
    <>
      <rect x="5" y="7" width="14" height="12" rx="2" />
      <path d="M5 11h14" />
    </>
  ),
  detalhe: (
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
  ),
}

/** A figura da parte: o quadradinho na cor dela com um desenho pequeno. */
function FiguraParte({ id }: { id: ParteId }): JSX.Element {
  return (
    <span className="pin-faisca-figura" style={{ background: PARTE_COR[id] }} aria-hidden="true">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#0F1A33"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {FIGURA[id]}
      </svg>
    </span>
  )
}

export function ExploradorPartes({ onFala }: { onFala: (texto: string) => void }): JSX.Element {
  const { doc, currentShapes, commitShapes, setSelectedIds, setNewShapesGroupId } =
    useVectorEditor()
  const doDesenho = partesDoDesenho(doc.shapes)
  // A ordem das linhas: as que o desenho tinha ao abrir e as criadas aqui. As que outro quadro
  // trouxer entram no fim (`juntarPartes`).
  const [ordem, setOrdem] = useState<ParteId[]>(() => doDesenho)
  const [ativa, setAtiva] = useState<ParteId | null>(() => doDesenho.at(-1) ?? null)
  const [escolhendo, setEscolhendo] = useState(false)
  const tituloId = useId()
  const lista = juntarPartes(ordem, doDesenho)
  const cheia = lista.length >= PARTES_MAX

  useEffect(() => {
    setNewShapesGroupId(ativa ? grupoDaParte(ativa) : null)
    return () => setNewShapesGroupId(null)
  }, [ativa, setNewShapesGroupId])

  function escolherParte(id: ParteId): void {
    setAtiva(id)
    onFala(COPY.explorador.parteAtiva(COPY.explorador.parte[id]))
  }

  function criar(id: ParteId): void {
    if (lista.includes(id) || cheia) return
    setOrdem([...lista, id])
    setAtiva(id)
    setEscolhendo(false)
    onFala(COPY.explorador.parteNova(COPY.explorador.parte[id]))
  }

  function olho(id: ParteId): void {
    const shapes = currentShapes()
    const next = alternarParte(shapes, id)
    if (next === shapes) return
    const escondeu = parteVisivel(shapes, id)
    commitShapes(next)
    if (escondeu) {
      const fora = new Set(formasDaParte(shapes, id).map((shape) => shape.id))
      setSelectedIds((ids) => ids.filter((shapeId) => !fora.has(shapeId)))
    }
    const nome = COPY.explorador.parte[id]
    onFala(escondeu ? COPY.explorador.parteSumiu(nome) : COPY.explorador.parteVoltou(nome))
  }

  return (
    <section className="pin-faisca-partes" aria-labelledby={tituloId}>
      <h2 id={tituloId} className="pin-faisca-rotulo">
        {COPY.explorador.partes}
      </h2>
      {lista.length > 0 ? (
        <ul className="pin-faisca-partes__lista">
          {lista.map((id) => {
            const nome = COPY.explorador.parte[id]
            const visivel = parteVisivel(doc.shapes, id)
            return (
              <li
                key={id}
                className="pin-faisca-parte"
                data-ativa={ativa === id ? '' : undefined}
                data-parte={id}
              >
                <button
                  type="button"
                  className="pin-faisca-parte__nome"
                  aria-label={COPY.explorador.desenharNaParte(nome)}
                  aria-pressed={ativa === id}
                  onClick={() => escolherParte(id)}
                >
                  <FiguraParte id={id} />
                  <b>{nome}</b>
                </button>
                <button
                  type="button"
                  className="pin-faisca-parte__olho"
                  aria-label={
                    visivel
                      ? COPY.explorador.esconderParte(nome)
                      : COPY.explorador.mostrarParte(nome)
                  }
                  aria-pressed={visivel}
                  onClick={() => olho(id)}
                >
                  <IconeOlho aberto={visivel} />
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
      <button
        type="button"
        className="pin-faisca-nova-parte"
        disabled={cheia}
        aria-expanded={escolhendo && !cheia}
        onClick={() => setEscolhendo((aberto) => !aberto)}
      >
        <IconeMais />
        {COPY.explorador.novaParte}
      </button>
      {escolhendo && !cheia ? (
        <fieldset aria-label={COPY.explorador.nomeDaParte} className="pin-faisca-nomes">
          {PARTES.filter((id) => !lista.includes(id)).map((id) => (
            <button
              key={id}
              type="button"
              className="pin-faisca-nome-parte"
              onClick={() => criar(id)}
            >
              <FiguraParte id={id} />
              {COPY.explorador.parte[id]}
            </button>
          ))}
        </fieldset>
      ) : null}
    </section>
  )
}
