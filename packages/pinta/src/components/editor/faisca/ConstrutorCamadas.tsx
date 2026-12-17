/**
 * As CAMADAS do Pinta do Construtor (17/12/2026, a coluna direita do canvas): "Camadas · N de 6",
 * "Nova", a dica "A de cima aparece na frente, em todos os quadros." e uma linha por camada, a de
 * cima primeiro. A linha escolhida abre Subir, Descer, Nome, Travar e Tirar; o nome é digitado.
 *
 * Cada ação é UM commit pelo `acaoNasCamadas` (`camadas.ts`): vale para todos os quadros de todas
 * as animações e um Desfazer volta tudo. A camada escolhida é onde as formas novas nascem (o
 * editor avisa o escopo por `setNewShapesGroupId`).
 */
import { type JSX, useId, useState } from 'react'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import type { VectorFrame } from '../../../core/project'
import { useEditor, useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import {
  type AcaoNasCamadas,
  acaoNasCamadas,
  CAMADAS_MAX,
  type CamadaVista,
  camadasDoDesenho,
  NOME_CAMADA_MAX,
  nomeEhAutomatico,
  temCamadas,
} from './camadas'
import { IconeMais, IconeOlho } from './icones'

function Traco({ d }: { d: string }): JSX.Element {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}

const ICONE = {
  subir: 'M12 19V5M6 11l6-6 6 6',
  descer: 'M12 5v14M6 13l6 6 6-6',
  nome: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z',
  cadeado: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  tirar: 'M4 7h16 M6 7l1 13h10l1-13 M9 7V4h6v3',
} as const

/** A cor da figura da linha: o fundo da primeira forma da camada no quadro de agora. */
function corDaCamada(shapes: VectorFrame, id: string): string {
  const forma = shapes.find((shape) => shape.groupId === id && typeof shape.fill === 'string')
  const fill = forma?.fill
  if (typeof fill === 'string' && fill !== 'none') return fill
  const stroke = shapes.find((shape) => shape.groupId === id)?.stroke?.color
  return stroke ?? '#EFF3F9'
}

export function ConstrutorCamadas({
  ativa,
  onAtiva,
  onFala,
}: {
  /** A camada escolhida (onde as formas novas nascem), ou `null`. */
  ativa: string | null
  onAtiva: (id: string | null) => void
  onFala: (texto: string) => void
}): JSX.Element | null {
  const { editor } = useEditorStores()
  const asset = useEditor((state) => state.asset)
  const { doc, setSelectedIds } = useVectorEditor()
  const [editando, setEditando] = useState<string | null>(null)
  const [rascunho, setRascunho] = useState('')
  const tituloId = useId()
  if (!temCamadas(asset)) return null
  const camadas = camadasDoDesenho(asset)
  const cheia = camadas.length >= CAMADAS_MAX

  /** Aplica a ação num commit; `false` quando nada mudou (recusada). */
  function aplicar(acao: AcaoNasCamadas): boolean {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return false
    const next = acaoNasCamadas(atual, acao)
    if (next === atual) return false
    return editor.getState().commit(next)
  }

  function nova(): void {
    if (cheia) {
      onFala(COPY.construtor.camadasCheias)
      return
    }
    const id = newId()
    if (!aplicar({ tipo: 'nova', id })) return
    onAtiva(id)
    setEditando(id)
    setRascunho('')
    onFala(COPY.construtor.camadaNova)
  }

  function confirmarNome(camada: CamadaVista): void {
    const nome = rascunho.trim() || camada.name
    setEditando(null)
    aplicar({ tipo: 'nome', id: camada.id, nome })
    onFala(
      nomeEhAutomatico(nome)
        ? COPY.construtor.camadaSemNome(nome)
        : COPY.construtor.camadaNomeOk(nome),
    )
  }

  function olho(camada: CamadaVista): void {
    if (!aplicar({ tipo: 'olho', id: camada.id })) return
    if (!camada.hidden) {
      const fora = new Set(
        doc.shapes.filter((shape) => shape.groupId === camada.id).map((shape) => shape.id),
      )
      setSelectedIds((ids) => ids.filter((id) => !fora.has(id)))
    }
    onFala(
      camada.hidden
        ? COPY.construtor.camadaVoltou(camada.name)
        : COPY.construtor.camadaSumiu(camada.name),
    )
  }

  function cadeado(camada: CamadaVista): void {
    if (!aplicar({ tipo: 'cadeado', id: camada.id })) return
    // A travada sai da seleção de ação (o mesmo do cadeado do editor comum).
    if (!camada.locked) {
      const fora = new Set(
        doc.shapes.filter((shape) => shape.groupId === camada.id).map((shape) => shape.id),
      )
      setSelectedIds((ids) => ids.filter((id) => !fora.has(id)))
    }
    onFala(
      camada.locked
        ? COPY.construtor.camadaDestravou(camada.name)
        : COPY.construtor.camadaTravou(camada.name),
    )
  }

  function ordem(camada: CamadaVista, passo: 1 | -1): void {
    if (aplicar({ tipo: 'ordem', id: camada.id, passo })) onFala(COPY.construtor.ordemMudou)
  }

  function tirar(camada: CamadaVista): void {
    if (camada.locked) {
      onFala(COPY.construtor.naoTiraTravada(camada.name))
      return
    }
    if (camadas.length <= 1) {
      onFala(COPY.construtor.naoTiraUnica)
      return
    }
    if (!aplicar({ tipo: 'tirar', id: camada.id })) return
    const fora = new Set(
      doc.shapes.filter((shape) => shape.groupId === camada.id).map((shape) => shape.id),
    )
    setSelectedIds((ids) => ids.filter((id) => !fora.has(id)))
    const resto = camadas.filter((item) => item.id !== camada.id)
    onAtiva(resto.at(-1)?.id ?? null)
    onFala(COPY.construtor.camadaTirada(camada.name))
  }

  // A de cima (a da frente, o fim da lista) aparece primeiro.
  const linhas = [...camadas].reverse()
  return (
    <section className="pin-construtor-camadas" aria-labelledby={tituloId}>
      <div className="pin-construtor-camadas__cabeca">
        <h2 id={tituloId} className="pin-faisca-rotulo">
          {COPY.construtor.camadas(camadas.length, CAMADAS_MAX)}
        </h2>
        <button
          type="button"
          className="pin-construtor-mini"
          aria-label={COPY.construtor.novaCamada}
          aria-disabled={cheia}
          onClick={nova}
        >
          <IconeMais size={16} />
          {COPY.construtor.nova}
        </button>
      </div>
      <p className="pin-construtor-dica">{COPY.construtor.camadasDica}</p>
      {linhas.length === 0 ? (
        <p className="pin-construtor-dica">{COPY.construtor.semCamadas}</p>
      ) : (
        <ul className="pin-construtor-camadas__lista">
          {linhas.map((camada) => {
            const escolhida = ativa === camada.id
            const emEdicao = editando === camada.id
            return (
              <li
                key={camada.id}
                className="pin-construtor-camada"
                data-ativa={escolhida ? '' : undefined}
                data-camada={camada.id}
              >
                <div className="pin-construtor-camada__linha">
                  {emEdicao ? (
                    <>
                      <label className="pin-construtor-camada__campo">
                        <span className="sr-only">{COPY.construtor.nomeDaCamada}</span>
                        <input
                          type="text"
                          value={rascunho}
                          maxLength={NOME_CAMADA_MAX}
                          // biome-ignore lint/a11y/noAutofocus: o campo abre porque a criança pediu para escrever
                          autoFocus
                          onChange={(event) => setRascunho(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') confirmarNome(camada)
                            if (event.key === 'Escape') setEditando(null)
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="pin-construtor-mini"
                        onClick={() => confirmarNome(camada)}
                      >
                        {COPY.construtor.ok}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="pin-construtor-camada__nome"
                        aria-label={COPY.construtor.escolherCamada(camada.name)}
                        aria-pressed={escolhida}
                        onClick={() => {
                          onAtiva(camada.id)
                          onFala(COPY.construtor.camadaEscolhida(camada.name))
                        }}
                      >
                        <span
                          className="pin-construtor-camada__cor"
                          style={{ background: corDaCamada(doc.shapes, camada.id) }}
                          aria-hidden="true"
                        />
                        <b data-escondida={camada.hidden ? '' : undefined}>{camada.name}</b>
                        {camada.locked ? (
                          <span className="pin-construtor-camada__travada">
                            {COPY.construtor.travadaSelo}
                          </span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        className="pin-faisca-parte__olho"
                        aria-label={
                          camada.hidden
                            ? COPY.construtor.mostrarCamada(camada.name)
                            : COPY.construtor.esconderCamada(camada.name)
                        }
                        aria-pressed={!camada.hidden}
                        onClick={() => olho(camada)}
                      >
                        <IconeOlho aberto={!camada.hidden} />
                      </button>
                    </>
                  )}
                </div>
                {escolhida && !emEdicao ? (
                  <div className="pin-construtor-camada__acoes">
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={COPY.construtor.camadaAcaoAria.subir(camada.name)}
                      onClick={() => ordem(camada, 1)}
                    >
                      <Traco d={ICONE.subir} />
                      {COPY.construtor.camadaAcao.subir}
                    </button>
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={COPY.construtor.camadaAcaoAria.descer(camada.name)}
                      onClick={() => ordem(camada, -1)}
                    >
                      <Traco d={ICONE.descer} />
                      {COPY.construtor.camadaAcao.descer}
                    </button>
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={COPY.construtor.camadaAcaoAria.nome(camada.name)}
                      onClick={() => {
                        setEditando(camada.id)
                        setRascunho(camada.name)
                      }}
                    >
                      <Traco d={ICONE.nome} />
                      {COPY.construtor.camadaAcao.nome}
                    </button>
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={
                        camada.locked
                          ? COPY.construtor.camadaAcaoAria.destravar(camada.name)
                          : COPY.construtor.camadaAcaoAria.travar(camada.name)
                      }
                      aria-pressed={camada.locked}
                      onClick={() => cadeado(camada)}
                    >
                      <Traco d={ICONE.cadeado} />
                      {camada.locked
                        ? COPY.construtor.camadaAcao.destravar
                        : COPY.construtor.camadaAcao.travar}
                    </button>
                    <button
                      type="button"
                      className="pin-construtor-mini pin-construtor-mini--tirar"
                      aria-label={COPY.construtor.camadaAcaoAria.tirar(camada.name)}
                      onClick={() => tirar(camada)}
                    >
                      <Traco d={ICONE.tirar} />
                      {COPY.construtor.camadaAcao.tirar}
                    </button>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
