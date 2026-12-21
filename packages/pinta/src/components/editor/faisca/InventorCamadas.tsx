/**
 * As CAMADAS E GRUPOS do Pinta do Inventor (17/12/2026, a coluna "Desenhar" do canvas): Subir,
 * Descer, Novo grupo (leva a camada escolhida), Nova camada e uma linha por grupo (com as camadas
 * dele, recuadas) ou por camada solta, da frente para o fundo. Olho e cadeado nos dois níveis.
 *
 * Cada ação é UM commit (`acaoNoInventor`, `inventorGrupos.ts`): vale para todos os quadros de
 * todas as animações e um Desfazer volta tudo. Os nomes são da criança: as frases com nome nunca
 * vão para a voz da plataforma (`onFala(texto, false)`).
 */
import { type JSX, useId, useState } from 'react'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import type { VectorFrame } from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { useEditor, useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { Traco } from './ConstrutorEscolher'
import { type CamadaVista, camadasDoDesenho, emTodosOsQuadros, temCamadas } from './camadas'
import { IconeOlho } from './icones'
import {
  type AcaoNoInventor,
  acaoNoInventor,
  type GrupoVista,
  INVENTOR_CAMADAS_MAX,
  INVENTOR_GRUPOS_MAX,
  INVENTOR_NOME_MAX,
  linhasDoInventor,
} from './inventorGrupos'

export type AlvoDoInventor = 'camada' | 'grupo'

const CADEADO = 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4'
const ABERTO = 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-2'

function corDaCamada(shapes: VectorFrame, ids: readonly string[]): string {
  const dela = shapes.filter((shape) => shape.groupId !== undefined && ids.includes(shape.groupId))
  const fill = dela.find((shape) => typeof shape.fill === 'string' && shape.fill !== 'none')?.fill
  if (typeof fill === 'string') return fill
  return dela[0]?.stroke?.color ?? '#D6DEEA'
}

function grupoDe(
  linhas: ReturnType<typeof linhasDoInventor>,
  id: string | undefined,
): GrupoVista | null {
  if (!id) return null
  for (const linha of linhas)
    if (linha.tipo === 'grupo' && linha.grupo.id === id) return linha.grupo
  return null
}

export function InventorCamadas({
  ativa,
  alvo,
  onEscolher,
  onFala,
}: {
  /** A camada escolhida (onde as formas novas nascem). */
  ativa: string | null
  alvo: AlvoDoInventor
  onEscolher: (camada: string | null, alvo: AlvoDoInventor) => void
  /** A frase do rodapé; `fixa` = frase da plataforma (pode ir para a voz). */
  onFala: (texto: string, fixa: boolean) => void
}): JSX.Element | null {
  const { editor } = useEditorStores()
  const asset = useEditor((state) => state.asset)
  const { doc, setSelectedIds } = useVectorEditor()
  const [fechados, setFechados] = useState<ReadonlySet<string>>(new Set())
  const [editando, setEditando] = useState<{ tipo: AlvoDoInventor; id: string } | null>(null)
  const [rascunho, setRascunho] = useState('')
  const tituloId = useId()
  if (!temCamadas(asset)) return null
  const camadas = camadasDoDesenho(asset)
  const linhas = linhasDoInventor(asset)
  const camada = camadas.find((item) => item.id === ativa) ?? null
  const grupo = grupoDe(linhas, camada?.groupId)

  function aplicar(acao: AcaoNoInventor, extra?: (shapes: VectorFrame) => VectorFrame): boolean {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return false
    let next = acaoNoInventor(atual, acao)
    if (next === atual) return false
    if (extra) next = emTodosOsQuadros(next, extra)
    return editor.getState().commit(next)
  }

  /** Tira da seleção as formas que sumiram ou travaram (como o cadeado do editor comum). */
  function soltar(ids: readonly string[]): void {
    const fora = new Set(
      doc.shapes
        .filter((shape) => shape.groupId !== undefined && ids.includes(shape.groupId))
        .map((shape) => shape.id),
    )
    setSelectedIds((atual) => atual.filter((id) => !fora.has(id)))
  }

  function novaCamada(): void {
    if (camadas.length >= INVENTOR_CAMADAS_MAX) {
      onFala(COPY.inventor.camadasCheias, true)
      return
    }
    const id = newId()
    // A primeira camada de um desenho com formas soltas leva essas formas (todas, em todos os
    // quadros), para nada ficar de fora das camadas. Tudo no MESMO commit.
    const primeira = camadas.length === 0
    const ok = aplicar(
      { tipo: 'nova', id, nome: '', ...(grupo ? { grupo: grupo.id } : {}) },
      primeira
        ? (frame) => {
            if (frame.every((shape) => shape.groupId)) return frame
            return frame.map((shape) =>
              shape.groupId ? shape : ({ ...shape, groupId: id } as VectorShape),
            )
          }
        : undefined,
    )
    if (!ok) return
    onEscolher(id, 'camada')
    setEditando({ tipo: 'camada', id })
    setRascunho('')
    onFala(COPY.inventor.camadaNova, true)
  }

  function novoGrupo(): void {
    if (!camada) {
      onFala(COPY.inventor.escolhaPrimeiro, true)
      return
    }
    if (grupo && grupo.camadas.length < 2) {
      onFala(COPY.inventor.jaSozinha(camada.name, grupo.name), false)
      return
    }
    const total = temCamadas(asset) ? (asset.vectorLayerGroups?.length ?? 0) : 0
    if (total >= INVENTOR_GRUPOS_MAX) {
      onFala(COPY.inventor.gruposCheios, true)
      return
    }
    const nome = COPY.inventor.grupoPadrao(total + 1)
    const id = newId()
    if (!aplicar({ tipo: 'novoGrupo', camada: camada.id, grupo: id, nome })) return
    onEscolher(camada.id, 'camada')
    setEditando({ tipo: 'grupo', id })
    setRascunho(nome)
    onFala(COPY.inventor.foiParaGrupo(camada.name, nome), false)
  }

  function ordem(passo: 1 | -1): void {
    if (!camada) {
      onFala(COPY.inventor.escolhaPrimeiro, true)
      return
    }
    if (alvo === 'grupo' && grupo) {
      if (aplicar({ tipo: 'ordemGrupo', grupo: grupo.id, passo }))
        onFala(
          passo === -1
            ? COPY.inventor.grupoNaFrente(grupo.name)
            : COPY.inventor.grupoAtras(grupo.name),
          false,
        )
      else onFala(COPY.inventor.grupoJaNaPonta(grupo.name, passo === -1), false)
      return
    }
    if (aplicar({ tipo: 'ordemCamada', camada: camada.id, passo }))
      onFala(
        passo === -1
          ? COPY.inventor.camadaNaFrente(camada.name)
          : COPY.inventor.camadaAtras(camada.name),
        false,
      )
    else onFala(COPY.inventor.camadaJaNaPonta(grupo?.name ?? null, passo === -1), false)
  }

  function olhoGrupo(item: GrupoVista): void {
    if (!aplicar({ tipo: 'olhoGrupo', grupo: item.id })) return
    if (!item.hidden) soltar(item.camadas.map((c) => c.id))
    onFala(
      item.hidden ? COPY.inventor.grupoVoltou(item.name) : COPY.inventor.grupoSumiu(item.name),
      false,
    )
  }

  function cadeadoGrupo(item: GrupoVista): void {
    if (!aplicar({ tipo: 'cadeadoGrupo', grupo: item.id })) return
    if (!item.locked) soltar(item.camadas.map((c) => c.id))
    onFala(
      item.locked ? COPY.inventor.grupoDestravou(item.name) : COPY.inventor.grupoTravou(item.name),
      false,
    )
  }

  function olhoCamada(item: CamadaVista): void {
    if (!aplicar({ tipo: 'olho', id: item.id })) return
    if (!item.hidden) soltar([item.id])
    onFala(
      item.hidden ? COPY.inventor.camadaVoltou(item.name) : COPY.inventor.camadaSumiu(item.name),
      false,
    )
  }

  function cadeadoCamada(item: CamadaVista): void {
    if (!aplicar({ tipo: 'cadeado', id: item.id })) return
    if (!item.locked) soltar([item.id])
    onFala(
      item.locked
        ? COPY.inventor.camadaDestravou(item.name)
        : COPY.inventor.camadaTravou(item.name),
      false,
    )
  }

  function confirmarNome(): void {
    if (!editando) return
    const nome = rascunho.trim()
    const mudou =
      nome.length > 0 &&
      aplicar(
        editando.tipo === 'grupo'
          ? { tipo: 'nomeGrupo', grupo: editando.id, nome }
          : { tipo: 'nome', id: editando.id, nome },
      )
    setEditando(null)
    if (mudou) onFala(COPY.inventor.nomeMudou, true)
  }

  function mudarNome(): void {
    if (alvo === 'grupo' && grupo) {
      setEditando({ tipo: 'grupo', id: grupo.id })
      setRascunho(grupo.name)
      return
    }
    if (!camada) {
      onFala(COPY.inventor.escolhaPrimeiro, true)
      return
    }
    setEditando({ tipo: 'camada', id: camada.id })
    setRascunho(camada.name)
  }

  function campoDoNome(rotulo: string): JSX.Element {
    return (
      <span className="pin-inventor-camada__campo">
        <label className="pin-construtor-campo">
          <span className="sr-only">{rotulo}</span>
          <input
            type="text"
            value={rascunho}
            maxLength={INVENTOR_NOME_MAX}
            // biome-ignore lint/a11y/noAutofocus: o campo abre porque a criança pediu para escrever
            autoFocus
            onChange={(event) => setRascunho(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') confirmarNome()
              if (event.key === 'Escape') {
                event.stopPropagation()
                setEditando(null)
              }
            }}
          />
        </label>
        <button type="button" className="pin-construtor-mini" onClick={confirmarNome}>
          {COPY.inventor.ok}
        </button>
      </span>
    )
  }

  function linhaDaCamada(item: CamadaVista, recuo: boolean): JSX.Element {
    const escolhida = alvo === 'camada' && ativa === item.id
    const emEdicao = editando?.tipo === 'camada' && editando.id === item.id
    return (
      <li
        key={item.id}
        className="pin-inventor-camada"
        data-recuo={recuo ? '' : undefined}
        data-ativa={escolhida ? '' : undefined}
        data-camada={item.id}
      >
        {emEdicao ? (
          campoDoNome(COPY.inventor.nomeDaCamada)
        ) : (
          <button
            type="button"
            className="pin-inventor-camada__nome"
            aria-label={COPY.inventor.escolherCamada(item.name)}
            aria-pressed={escolhida}
            onClick={() => {
              onEscolher(item.id, 'camada')
              onFala(
                COPY.inventor.camadaEscolhida(
                  item.name,
                  grupoDe(linhas, item.groupId)?.name ?? null,
                ),
                false,
              )
            }}
          >
            <span
              className="pin-inventor-camada__cor"
              style={{ background: corDaCamada(doc.shapes, [item.id]) }}
              aria-hidden="true"
            />
            <span className="pin-inventor-camada__texto">{item.name}</span>
          </button>
        )}
        <button
          type="button"
          className="pin-inventor-camada__icone"
          aria-label={
            item.hidden
              ? COPY.inventor.mostrarCamada(item.name)
              : COPY.inventor.esconderCamada(item.name)
          }
          aria-pressed={item.hidden}
          onClick={() => olhoCamada(item)}
        >
          <IconeOlho aberto={!item.hidden} />
        </button>
        <button
          type="button"
          className="pin-inventor-camada__icone"
          data-travada={item.locked ? '' : undefined}
          aria-label={
            item.locked
              ? COPY.inventor.destravarCamada(item.name)
              : COPY.inventor.travarCamada(item.name)
          }
          aria-pressed={item.locked}
          onClick={() => cadeadoCamada(item)}
        >
          <Traco d={item.locked ? CADEADO : ABERTO} size={18} />
        </button>
      </li>
    )
  }

  return (
    <section className="pin-inventor-camadas" aria-labelledby={tituloId}>
      <div className="pin-construtor-linha">
        <h2 id={tituloId} className="pin-faisca-rotulo pin-inventor-camadas__titulo">
          {COPY.inventor.camadasTitulo}
        </h2>
        <button
          type="button"
          className="pin-construtor-mini"
          aria-label={COPY.inventor.subirAria}
          title={COPY.inventor.subir}
          onClick={() => ordem(-1)}
        >
          <Traco d="m6 14 6-6 6 6" size={16} />
        </button>
        <button
          type="button"
          className="pin-construtor-mini"
          aria-label={COPY.inventor.descerAria}
          title={COPY.inventor.descer}
          onClick={() => ordem(1)}
        >
          <Traco d="m6 10 6 6 6-6" size={16} />
        </button>
      </div>
      <div className="pin-construtor-linha pin-inventor-camadas__acoes">
        <button
          type="button"
          className="pin-construtor-mini"
          title={COPY.inventor.novoGrupoTitulo}
          onClick={novoGrupo}
        >
          {COPY.inventor.novoGrupo}
        </button>
        <button type="button" className="pin-construtor-mini" onClick={novaCamada}>
          {COPY.inventor.novaCamada}
        </button>
        <button type="button" className="pin-construtor-mini" onClick={mudarNome}>
          {COPY.inventor.mudarNome}
        </button>
      </div>
      {linhas.length === 0 ? (
        <p className="pin-construtor-dica">{COPY.inventor.semCamadas}</p>
      ) : (
        <ul className="pin-inventor-camadas__lista">
          {linhas.map((linha) => {
            if (linha.tipo === 'camada') return linhaDaCamada(linha.camada, false)
            const item = linha.grupo
            const aberto = !fechados.has(item.id)
            const escolhido = alvo === 'grupo' && grupo?.id === item.id
            const emEdicao = editando?.tipo === 'grupo' && editando.id === item.id
            return (
              <li key={`g-${item.id}`} className="pin-inventor-grupo" data-grupo={item.id}>
                <div className="pin-inventor-camada" data-ativa={escolhido ? '' : undefined}>
                  <button
                    type="button"
                    className="pin-inventor-camada__seta"
                    aria-expanded={aberto}
                    aria-label={
                      aberto
                        ? COPY.inventor.fecharGrupo(item.name)
                        : COPY.inventor.abrirGrupo(item.name)
                    }
                    onClick={() =>
                      setFechados((atual) => {
                        const next = new Set(atual)
                        if (next.has(item.id)) next.delete(item.id)
                        else next.add(item.id)
                        return next
                      })
                    }
                  >
                    {aberto ? '▾' : '▸'}
                  </button>
                  {emEdicao ? (
                    campoDoNome(COPY.inventor.nomeDoGrupo)
                  ) : (
                    <button
                      type="button"
                      className="pin-inventor-camada__nome pin-inventor-camada__nome--grupo"
                      aria-label={COPY.inventor.escolherGrupo(item.name)}
                      aria-pressed={escolhido}
                      onClick={() => {
                        const primeira = item.camadas[0]
                        if (!primeira) return
                        onEscolher(primeira.id, 'grupo')
                        onFala(COPY.inventor.grupoEscolhido(item.name, item.camadas.length), false)
                      }}
                    >
                      <span
                        className="pin-inventor-camada__cor"
                        style={{
                          background: corDaCamada(
                            doc.shapes,
                            item.camadas.map((c) => c.id),
                          ),
                        }}
                        aria-hidden="true"
                      />
                      <span className="pin-inventor-camada__texto">
                        {COPY.inventor.grupoComTotal(item.name, item.camadas.length)}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="pin-inventor-camada__icone"
                    aria-label={
                      item.hidden
                        ? COPY.inventor.mostrarGrupo(item.name)
                        : COPY.inventor.esconderGrupo(item.name)
                    }
                    aria-pressed={item.hidden}
                    onClick={() => olhoGrupo(item)}
                  >
                    <IconeOlho aberto={!item.hidden} />
                  </button>
                  <button
                    type="button"
                    className="pin-inventor-camada__icone"
                    data-travada={item.locked ? '' : undefined}
                    aria-label={
                      item.locked
                        ? COPY.inventor.destravarGrupo(item.name)
                        : COPY.inventor.travarGrupo(item.name)
                    }
                    aria-pressed={item.locked}
                    onClick={() => cadeadoGrupo(item)}
                  >
                    <Traco d={item.locked ? CADEADO : ABERTO} size={18} />
                  </button>
                </div>
                {aberto && item.camadas.length > 0 ? (
                  <ul className="pin-inventor-camadas__lista">
                    {item.camadas.map((c) => linhaDaCamada(c, true))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
