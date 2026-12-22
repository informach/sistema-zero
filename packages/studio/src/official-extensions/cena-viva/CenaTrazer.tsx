import { type JSX, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '#ui'
import { personalIdOf } from '../../asset-library/personalSync'
import {
  addMoldaCreationToProject,
  addPintaCreationToProject,
} from '../../components/assets/addCreationToProject'
import { primeSpeech, speak, speechAvailable } from '../../core/deviceSpeech'
import { normalizeSearchText } from '../../core/searchText'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { type StudioMoldaCreationSummary, useStudioMoldaLibrary } from '../../studio/molda-library'
import { type StudioPintaDrawingSummary, useStudioPintaLibrary } from '../../studio/pinta-library'
import { fitDrawing, isCenaSceneAsset } from './assetPicture'
import { isCenaName } from './catalog'

/**
 * A gaveta "Trazer do Pinta / do Molda" da Cena Viva (canvas "Trazer do Pinta e do Molda: janelas
 * por faixa", 16/12/2026). Sobe de baixo do palco, por cima dele, sem a janela dos materiais atrás.
 *
 * - **Faísca**: escura, a pergunta falada, os desenhos grandes e sem texto; um toque traz, põe em
 *   cena (ou vira o cenário do começo) e a gaveta desce.
 * - **Explorador**: clara, o nome escrito do jeito da criança, o botão "Trazer", os filtros
 *   Personagens e Cenários (no palco 2D) e a busca com mais de 12 desenhos; a gaveta fica aberta.
 * - **Mesa 3D**: só os modelos do Molda (textura e céu não viram personagem na mesa).
 *
 * Segurar um desenho diz o nome dele na voz do aparelho (foi a criança que escreveu) e não traz
 * nada. Quem põe em cena é o painel de arrumação, pelas filas de sempre (`onPlace`, `onScene`).
 */

export type CenaTrazerFiltro = 'personagens' | 'cenarios'

export interface CenaTrazerProps {
  jeito: 'faisca' | 'explorador'
  palco: '2d' | '3d'
  /** O filtro de saída: o + dos personagens abre em Personagens; o + dos cenários, em Cenários. */
  inicial: CenaTrazerFiltro
  /** Os nomes que estão em cena (o visto verde). */
  elenco: readonly string[]
  /** O cenário do começo. */
  inicio: string | undefined
  /** A cena já tem o máximo de personagens. */
  cheia: boolean
  /** Onde a gaveta sobe (o palco). Sem ele, a gaveta fica no lugar. */
  host: Element | null
  onPlace: (nome: string) => void
  onScene: (nome: string) => void
  onClose: () => void
}

interface Item {
  id: string
  nome: string
  thumb: string | null
  fonte: 'pinta' | 'molda'
  /** O papel do desenho no Pinta (o filtro Personagens ou Cenários). */
  role?: StudioPintaDrawingSummary['role']
}

type Lista =
  | { fase: 'carregando' }
  | { fase: 'erro'; modulo: boolean }
  | { fase: 'pronta'; itens: Item[] }

/** Segurar este tempo diz o nome e não traz. */
export const CENA_TRAZER_SEGURAR_MS = 600
/** A busca só aparece com mais que isto no filtro. */
export const CENA_TRAZER_BUSCA_A_PARTIR = 12

/** O nome do desenho do jeito da criança: o hífen do nome guardado vira espaço. */
export const nomeFalado = (nome: string) => nome.replace(/-+/g, ' ').trim()

/** O desenho do Pinta que serve a este filtro da Cena Viva. */
export function pintaServe(
  role: StudioPintaDrawingSummary['role'],
  filtro: CenaTrazerFiltro,
): boolean {
  return filtro === 'cenarios' ? role === 'background' : role === 'sprite'
}

function CharacterThumb({ src }: { src: string }) {
  const [picture, setPicture] = useState(src)
  useEffect(() => {
    if (!src.startsWith('data:image/')) return
    let active = true
    void fitDrawing({ dataUrl: src }).then((frames) => {
      if (active && frames?.[0]) setPicture(frames[0])
    })
    return () => {
      active = false
    }
  }, [src])
  return <img src={picture} alt="" draggable={false} />
}

/** Na mesa só entra modelo: textura e céu do Molda não viram personagem. */
export const moldaServe = (creation: StudioMoldaCreationSummary) => creation.kind === 'model'

const sayFixa = (text: string) => {
  if (speechAvailable()) speak(text, { fixa: true })
}
/** O nome que a criança escreveu nunca vai à voz do Zappy: a frase inteira no aparelho. */
const sayLivre = (text: string) => {
  if (speechAvailable()) speak(text)
}

function titulo(jeito: CenaTrazerProps['jeito'], palco: '2d' | '3d', filtro: CenaTrazerFiltro) {
  if (palco === '3d') return jeito === 'faisca' ? 'Quem vai entrar na mesa?' : 'Trazer do Molda'
  if (jeito === 'explorador') return 'Trazer do Pinta'
  return filtro === 'cenarios' ? 'Qual cenário?' : 'Quem vai entrar?'
}

export function CenaTrazer(props: CenaTrazerProps): JSX.Element | null {
  const { jeito, palco, elenco, inicio, cheia, host, onPlace, onScene, onClose } = props
  const pinta = useStudioPintaLibrary()
  const molda = useStudioMoldaLibrary()
  const storeApi = useProjectStoreApi()
  const precisaGuardar = useProjectStore((s) => s.isDirty || Boolean(s.saveError))
  const mesa = palco === '3d'
  const faisca = jeito === 'faisca'
  const [filtro, setFiltro] = useState<CenaTrazerFiltro>(mesa ? 'personagens' : props.inicial)
  const [lista, setLista] = useState<Lista>({ fase: 'carregando' })
  const [recarregar, setRecarregar] = useState(0)
  const [busca, setBusca] = useState('')
  const [trazendo, setTrazendo] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const vida = useMemo(() => ({ controller: new AbortController(), ativa: true }), [])
  const painel = useRef<HTMLDivElement>(null)
  const segurou = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abriuEditor = useRef(false)
  const tituloAgora = titulo(jeito, palco, filtro)
  const fonte = mesa ? molda : pinta

  useEffect(() => {
    vida.ativa = true
    if (vida.controller.signal.aborted) vida.controller = new AbortController()
    return () => {
      vida.ativa = false
      vida.controller.abort()
      if (timer.current) clearTimeout(timer.current)
    }
  }, [vida])

  // A pergunta é dita ao abrir (e ao trocar de filtro, pelo toque no filtro).
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao abrir
  useEffect(() => {
    sayFixa(tituloAgora)
    painel.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Depois de abrir o Pinta (ou o Molda) noutra aba, a galeria é relida quando a janela volta.
  useEffect(() => {
    const onFocus = () => {
      if (abriuEditor.current) setRecarregar((n) => n + 1)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  useEffect(() => {
    if (!fonte) return
    void recarregar
    let cancelado = false
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, vida.controller.signal])
    setLista((atual) => (atual.fase === 'pronta' ? atual : { fase: 'carregando' }))
    const pedido: Promise<Item[]> = mesa
      ? (molda as NonNullable<typeof molda>).list({ signal }).then((all) =>
          all.filter(moldaServe).map((c) => ({
            id: c.id,
            nome: c.name,
            thumb: c.thumbDataUrl,
            fonte: 'molda' as const,
          })),
        )
      : (pinta as NonNullable<typeof pinta>).list({ signal }).then((all) =>
          all.map((d) => ({
            id: d.id,
            nome: d.name,
            thumb: d.thumbDataUrl,
            fonte: 'pinta' as const,
            role: d.role,
          })),
        )
    pedido
      .then((itens) => {
        if (!cancelado && vida.ativa) setLista({ fase: 'pronta', itens })
      })
      .catch((cause: unknown) => {
        if (cancelado || !vida.ativa || signal.aborted) return
        // Uma aba anterior ao deploy pode pedir um arquivo que já saiu do ar.
        // Não recarregar automaticamente: pode haver um jogo em edição.
        const modulo =
          cause instanceof Error &&
          (cause.name === 'ChunkLoadError' ||
            /failed to load chunk|loading chunk .* failed|dynamically imported module|importing a module script failed/i.test(
              cause.message,
            ))
        setLista({ fase: 'erro', modulo })
      })
    return () => {
      cancelado = true
      controller.abort()
    }
  }, [fonte, mesa, molda, pinta, recarregar, vida])

  const assets = storeApi.getState().project?.assets ?? []
  const noProjeto = (id: string) => assets.find((asset) => personalIdOf(asset) === id)
  const itens =
    lista.fase === 'pronta'
      ? lista.itens.filter(
          (item) => mesa || (item.role !== undefined && pintaServe(item.role, filtro)),
        )
      : []
  const comBusca = !faisca && itens.length > CENA_TRAZER_BUSCA_A_PARTIR
  const q = comBusca ? normalizeSearchText(busca.trim()) : ''
  const visiveis = q
    ? itens.filter((item) => normalizeSearchText(nomeFalado(item.nome)).includes(q))
    : itens

  /** Onde o desenho já está: em cena (ou é o cenário do começo). */
  const estado = (item: Item): 'no-jogo' | 'fora' => {
    const asset = noProjeto(item.id)
    if (!asset) return 'fora'
    if (filtro === 'cenarios') return asset.name === inicio ? 'no-jogo' : 'fora'
    return elenco.includes(asset.name) ? 'no-jogo' : 'fora'
  }

  const editor = fonte?.openEditor ? () => fonte.openEditor?.() : null
  const abrirEditor = () => {
    if (!editor) return
    abriuEditor.current = true
    editor()
  }

  const terminou = (texto: string) => {
    sayLivre(texto)
    if (faisca) onClose()
    else setStatus(texto)
  }

  /** O nome do asset deste desenho no projeto, trazendo antes quando falta. */
  const garantir = async (
    item: Item,
    signal: AbortSignal,
    atual: () => boolean,
  ): Promise<string | null> => {
    const state = storeApi.getState()
    const ja = noProjeto(item.id)
    const cenario = filtro === 'cenarios'
    if (ja) {
      if (cenario && !isCenaSceneAsset(ja)) {
        const err = state.updateAssetImage(ja.id, { dataUrl: ja.dataUrl, background: true })
        if (err) throw new Error(err)
      }
      return ja.name
    }
    if (item.fonte === 'molda') {
      let result = await (molda as NonNullable<typeof molda>).import(item.id, { signal })
      if (!atual()) return null
      // A gaveta não pergunta: aceita a revisão do Molda como o modelo da aula faz.
      if (!result.ok && result.code === 'needs-review' && result.review) {
        result = await (molda as NonNullable<typeof molda>).import(item.id, {
          signal,
          acceptedReview: result.review.token,
        })
        if (!atual()) return null
      }
      if (!result.ok) throw new Error(result.error)
      const err = addMoldaCreationToProject(storeApi.getState(), result.asset)
      if (err) throw new Error(err)
    } else {
      const result = await (pinta as NonNullable<typeof pinta>).import(item.id, { signal })
      if (!atual()) return null
      if (!result.ok) {
        if (result.code === 'not-found')
          setLista((atual) =>
            atual.fase === 'pronta'
              ? { fase: 'pronta', itens: atual.itens.filter((i) => i.id !== item.id) }
              : atual,
          )
        throw new Error(result.error)
      }
      const now = storeApi.getState()
      const err = result.asset.regional
        ? await now.importRegionalPintaMaterial(result.asset, signal)
        : addPintaCreationToProject(now, result.asset, undefined, { background: cenario })
      if (err) throw new Error(err)
    }
    const trazido = (storeApi.getState().project?.assets ?? []).find(
      (asset) => personalIdOf(asset) === item.id,
    )
    if (!trazido) throw new Error('O desenho não chegou ao jogo. Tente de novo.')
    return trazido.name
  }

  const trazer = async (item: Item) => {
    if (segurou.current) {
      segurou.current = false
      return
    }
    const state = storeApi.getState()
    if (trazendo || !state.project || state.editingAccess !== 'author') return
    primeSpeech()
    const projectId = state.project.id
    // O adaptador pode resolver mesmo após o cancelamento. Conferir antes de cada
    // aceite ou escrita, inclusive quando o novo perfil abre um projeto de mesmo id.
    const scope = captureProjectStorageScope()
    const signal = scope.signal
      ? AbortSignal.any([vida.controller.signal, scope.signal])
      : vida.controller.signal
    const atual = () => {
      const agora = storeApi.getState()
      return (
        vida.ativa &&
        !signal.aborted &&
        scope === captureProjectStorageScope() &&
        agora.project?.id === projectId &&
        agora.editingAccess === 'author'
      )
    }
    setTrazendo(item.id)
    setErro(null)
    setStatus(null)
    try {
      const nome = await garantir(item, signal, atual)
      if (nome === null || !atual()) return
      if (!isCenaName(nome)) {
        setErro(
          mesa
            ? 'Troque o nome do modelo no Molda e tente de novo.'
            : 'Troque o nome do desenho no Pinta e tente de novo.',
        )
        return
      }
      const falado = nomeFalado(nome)
      if (filtro === 'cenarios') {
        if (nome !== inicio) onScene(nome)
        terminou(`${falado} é o cenário do começo`)
        return
      }
      if (cheia && !elenco.includes(nome)) {
        terminou(`A cena está cheia. ${falado} ficou nos materiais.`)
        return
      }
      onPlace(nome)
      terminou(
        elenco.includes(nome)
          ? falado
          : faisca
            ? `${falado} entrou na cena`
            : `${falado} entrou no jogo. A gaveta fica aberta para trazer mais.`,
      )
    } catch (cause) {
      if (atual())
        setErro(cause instanceof Error && cause.message ? cause.message : 'Não deu para trazer.')
    } finally {
      if (vida.ativa) setTrazendo(null)
    }
  }

  const segurar = (item: Item) => ({
    onPointerDown: () => {
      segurou.current = false
      primeSpeech()
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        segurou.current = true
        sayLivre(nomeFalado(item.nome))
      }, CENA_TRAZER_SEGURAR_MS)
    },
    onPointerUp: () => {
      if (timer.current) clearTimeout(timer.current)
    },
    onPointerLeave: () => {
      if (timer.current) clearTimeout(timer.current)
    },
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  })

  const novo =
    filtro === 'cenarios' ? 'Desenhar um cenário' : mesa ? 'Modelar um novo' : 'Desenhar um novo'
  const novoNome = mesa
    ? 'Modelar um personagem novo no Molda'
    : filtro === 'cenarios'
      ? 'Desenhar um cenário novo no Pinta'
      : 'Desenhar um personagem novo no Pinta'
  const vazio = lista.fase === 'pronta' && itens.length === 0
  const convite = mesa ? 'Vamos modelar no Molda?' : 'Vamos desenhar no Pinta?'
  // biome-ignore lint/correctness/useExhaustiveDependencies: diz uma vez quando a galeria vem vazia
  useEffect(() => {
    if (vazio && faisca) sayFixa(convite)
  }, [vazio])

  const gaveta = (
    <div
      className={cn(
        'sz-cena-gaveta',
        faisca ? 'sz-cena-gaveta--faisca' : 'sz-cena-gaveta--explorador',
        mesa && 'sz-cena-gaveta--molda',
      )}
      data-sz-cena-gaveta={mesa ? 'molda' : filtro}
    >
      <button
        type="button"
        className="sz-cena-gaveta__fundo"
        aria-label="Fechar"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={painel}
        role="dialog"
        aria-label={tituloAgora}
        tabIndex={-1}
        className="sz-cena-gaveta__painel"
      >
        <span aria-hidden="true" className="sz-cena-gaveta__alca" />
        <div className="sz-cena-gaveta__topo">
          {speechAvailable() ? (
            <button
              type="button"
              className="sz-cena-gaveta__ouvir"
              aria-label={faisca ? 'Ouvir a pergunta' : 'Ouvir'}
              onClick={() => sayFixa(tituloAgora)}
            >
              <SpeakerIcon />
            </button>
          ) : null}
          <h3 className="sz-cena-gaveta__titulo">{tituloAgora}</h3>
          <button
            type="button"
            className="sz-cena-gaveta__fechar"
            aria-label="Fechar"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        {!faisca && !mesa ? (
          <fieldset className="sz-cena-gaveta__filtros" aria-label="Que tipo de desenho">
            {(['personagens', 'cenarios'] as const).map((valor) => (
              <button
                key={valor}
                type="button"
                className="sz-cena-gaveta__chip"
                aria-pressed={filtro === valor}
                onClick={() => {
                  setFiltro(valor)
                  setBusca('')
                  setStatus(null)
                  setErro(null)
                }}
              >
                <span aria-hidden="true">{valor === 'personagens' ? '🧍' : '🖼️'}</span>
                {valor === 'personagens' ? 'Personagens' : 'Cenários'}
              </button>
            ))}
          </fieldset>
        ) : null}
        {comBusca ? (
          <input
            type="search"
            className="sz-cena-gaveta__busca"
            aria-label="Procurar pelo nome"
            placeholder="Procurar pelo nome"
            value={busca}
            onChange={(event) => setBusca(event.currentTarget.value)}
          />
        ) : null}
        {erro ? (
          <p role="alert" className="sz-cena-gaveta__erro">
            {erro}
          </p>
        ) : null}
        <div className="sz-cena-gaveta__corpo">
          {!fonte ? null : lista.fase === 'carregando' ? (
            <p className="sz-cena-gaveta__aviso" role="status">
              {faisca ? '…' : 'Abrindo a galeria…'}
            </p>
          ) : lista.fase === 'erro' ? (
            <div className="sz-cena-gaveta__aviso">
              <p role="alert">
                {mesa ? 'Não deu para abrir os modelos.' : 'Não deu para abrir os desenhos.'}
              </p>
              {lista.modulo ? (
                precisaGuardar ? (
                  <p>Guarde o jogo antes de atualizar a página.</p>
                ) : (
                  <button
                    type="button"
                    className="sz-cena-gaveta__tentar"
                    onClick={() => window.location.reload()}
                  >
                    Atualizar a página
                  </button>
                )
              ) : null}
              <button
                type="button"
                className="sz-cena-gaveta__tentar"
                onClick={() => setRecarregar((n) => n + 1)}
              >
                Tentar de novo
              </button>
            </div>
          ) : vazio ? (
            <div className="sz-cena-gaveta__vazio">
              {editor ? (
                <button
                  type="button"
                  className="sz-cena-gaveta__novo sz-cena-gaveta__novo--grande"
                  aria-label={novoNome}
                  onClick={abrirEditor}
                >
                  <PlusIcon />
                </button>
              ) : null}
              <p>{convite}</p>
            </div>
          ) : (
            <ul className="sz-cena-gaveta__grade">
              {visiveis.map((item) => {
                const agora = estado(item)
                const falado = nomeFalado(item.nome)
                const ocupado = trazendo === item.id
                const acao =
                  agora === 'no-jogo'
                    ? 'No jogo'
                    : filtro === 'cenarios'
                      ? 'Usar como cenário'
                      : 'Trazer'
                return (
                  <li key={item.id} className="sz-cena-gaveta__item">
                    <button
                      type="button"
                      className={cn(
                        'sz-cena-gaveta__cartao',
                        agora === 'no-jogo' && 'is-no-jogo',
                        ocupado && 'is-trazendo',
                      )}
                      aria-label={faisca ? falado : `${acao}: ${falado}`}
                      aria-busy={ocupado || undefined}
                      disabled={trazendo !== null && !ocupado}
                      data-sz-cena-gaveta-item={item.id}
                      onClick={() => void trazer(item)}
                      {...segurar(item)}
                    >
                      <span className="sz-cena-gaveta__figura">
                        {item.thumb && item.role === 'sprite' ? (
                          <CharacterThumb key={item.thumb} src={item.thumb} />
                        ) : item.thumb ? (
                          <img src={item.thumb} alt="" draggable={false} />
                        ) : (
                          <span aria-hidden="true">{mesa ? '🧊' : '🎨'}</span>
                        )}
                        {agora === 'no-jogo' ? (
                          <span className="sz-cena-gaveta__selo" aria-hidden="true">
                            <CheckIcon />
                          </span>
                        ) : null}
                      </span>
                      {faisca ? null : (
                        <>
                          <span className="sz-cena-gaveta__nome">{falado}</span>
                          <span
                            className={cn(
                              'sz-cena-gaveta__acao',
                              agora === 'no-jogo' && 'sz-cena-gaveta__acao--no-jogo',
                            )}
                          >
                            {ocupado ? 'Trazendo…' : acao}
                          </span>
                        </>
                      )}
                    </button>
                  </li>
                )
              })}
              {editor ? (
                <li className="sz-cena-gaveta__item">
                  <button
                    type="button"
                    className="sz-cena-gaveta__novo"
                    aria-label={novoNome}
                    onClick={abrirEditor}
                  >
                    <PlusIcon />
                    {faisca ? null : <span className="sz-cena-gaveta__nome">{novo}</span>}
                  </button>
                </li>
              ) : null}
            </ul>
          )}
        </div>
        {status && !faisca ? (
          <p className="sz-cena-gaveta__status" role="status">
            <span aria-hidden="true" className="sz-cena-gaveta__ponto" />
            {status}
          </p>
        ) : null}
      </div>
    </div>
  )
  return host ? createPortal(gaveta, host) : gaveta
}

function PlusIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CloseIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CheckIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SpeakerIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path
        d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}
