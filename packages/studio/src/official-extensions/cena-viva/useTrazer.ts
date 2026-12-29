import { useEffect, useMemo, useRef, useState } from 'react'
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
import { isCenaSceneAsset } from './assetPicture'
import { isCenaName } from './catalog'
import { nomeFalado } from './useArrumacao'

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

export interface ItemDaGaveta {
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
  | { fase: 'pronta'; itens: ItemDaGaveta[] }

/** Segurar este tempo diz o nome e não traz. */
export const CENA_TRAZER_SEGURAR_MS = 600
/** A busca só aparece com mais que isto no filtro. */
export const CENA_TRAZER_BUSCA_A_PARTIR = 12

/** O desenho do Pinta que serve a este filtro da Cena Viva. */
export function pintaServe(
  role: StudioPintaDrawingSummary['role'],
  filtro: CenaTrazerFiltro,
): boolean {
  return filtro === 'cenarios' ? role === 'background' : role === 'sprite'
}

/** Na mesa só entra modelo: textura e céu do Molda não viram personagem. */
export const moldaServe = (creation: StudioMoldaCreationSummary) => creation.kind === 'model'

export const sayFixa = (text: string) => {
  if (speechAvailable()) speak(text, { fixa: true })
}
/** O nome que a criança escreveu nunca vai à voz do Zappy: a frase inteira no aparelho. */
export const sayLivre = (text: string) => {
  if (speechAvailable()) speak(text)
}

function titulo(jeito: CenaTrazerProps['jeito'], palco: '2d' | '3d', filtro: CenaTrazerFiltro) {
  if (palco === '3d') return jeito === 'faisca' ? 'Quem vai entrar na mesa?' : 'Trazer do Molda'
  if (jeito === 'explorador') return 'Trazer do Pinta'
  return filtro === 'cenarios' ? 'Qual cenário?' : 'Quem vai entrar?'
}

/** A gaveta sem o desenho: a lista do Pinta ou do Molda, o que já está no jogo e o trazer. */
export function useTrazer(props: CenaTrazerProps) {
  const { jeito, palco, elenco, inicio, cheia, onPlace, onScene, onClose } = props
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
    const pedido: Promise<ItemDaGaveta[]> = mesa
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
  const estado = (item: ItemDaGaveta): 'no-jogo' | 'fora' => {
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
    item: ItemDaGaveta,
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

  const trazer = async (item: ItemDaGaveta) => {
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

  const segurar = (item: ItemDaGaveta) => ({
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

  /** Troca de Personagens para Cenários, e o contrário. */
  const trocar = (valor: CenaTrazerFiltro) => {
    setFiltro(valor)
    setBusca('')
    setStatus(null)
    setErro(null)
  }
  return {
    titulo: tituloAgora,
    mesa,
    filtro,
    trocar,
    lista,
    itens: visiveis,
    vazio,
    convite,
    busca,
    setBusca,
    comBusca,
    /** O que não deu certo ao trazer. */
    erro,
    /** A galeria não abriu. */
    fraseDoErro: mesa ? 'Não deu para abrir os modelos.' : 'Não deu para abrir os desenhos.',
    status,
    precisaGuardar,
    trazendo,
    estado,
    trazer,
    segurar,
    recarregar: () => setRecarregar((n) => n + 1),
    /** Abre o Pinta (ou o Molda) para desenhar um novo; `null` quando o host não abre. */
    abrirEditor: editor ? abrirEditor : null,
    novo,
    novoNome,
    painel,
  }
}
