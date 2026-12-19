/**
 * A galeria "Meus modelos" da Faísca (5–6 anos), proposta aceita em 19/12/2026 (canvas "Galerias do
 * Pensa e do Molda da Faísca (5–6 anos): proposta", pranchas 2, 3 e 6). O MESMO molde das galerias
 * do Estúdio e do Pinta da Faísca, copiado por valor (o Molda não importa o Pinta): o título com o
 * Ouvir, o Zappy com o balão, o "Continuar", os dois começos em blocos ("Montar" abre a mesa direto;
 * "Começar de um modelo" cria e abre, sem a tela do nome), os modelos em ladrilhos com o selo, o nome
 * lido e o "⋯" com só duas coisas. Saem a busca, os filtros, o cartão lilás, Renomear e o Apagar sem
 * volta.
 *
 * Só o desenho mora aqui: a leitura, a criação, a nuvem e a caixa do responsável ficam na
 * `GalleryScreen`, que carrega este pedaço sob demanda.
 */
import type { JSX, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MoldaAssetSummary } from '../../../core/assetSummary'
import { displayModelName } from '../../../core/displayName'
import type { GalleryPreviews } from '../../../state/galleryPreviews'
import { useMoldaApp } from '../../appContext'
import { FaiscaApoios } from '../../editor/scene/faisca/FaiscaApoios'
import { FaiscaListen } from '../../editor/scene/faisca/FaiscaZappy'
import { HostMenuButton, useMoldaHostChrome } from '../../hostChrome'
import { ProgressiveThumb } from '../ProgressiveThumb'
import { FAISCA_GALERIA as T } from './faiscaGaleriaCopy'

const LazyFaiscaModelosDialog = lazy(async () => {
  const module = await import('./FaiscaModelosDialog')
  return { default: module.FaiscaModelosDialog }
})

/** Quantos ladrilhos aparecem antes do "Ver mais modelos". */
export const FAISCA_GALERIA_PRIMEIROS = 6
/** Quanto tempo o "Desfazer" fica na tela depois do "Tirar daqui". */
export const FAISCA_GALERIA_DESFAZER_MS = 6000
const SEGURAR_PARA_OUVIR_MS = 550

export type FaiscaTipoDoModelo = 'modelo' | 'outro'

/** O selo pelo tipo: o modelo 3D; textura e céu (feitos com um adulto) são "Outra criação". */
export function faiscaTipoDoModelo(entry: { kind: string }): FaiscaTipoDoModelo {
  return entry.kind === 'model' ? 'modelo' : 'outro'
}

export interface FaiscaChegada {
  quantos: number
  /** O modelo que o "Ver" abre (o primeiro que chegou), ou `null`. */
  abrir: string | null
}

export interface FaiscaModelsGalleryProps {
  /** As criações, da mais nova à mais antiga. */
  assets: readonly MoldaAssetSummary[]
  previews: GalleryPreviews
  /** A galeria leu (com ou sem modelos). */
  ready: boolean
  /** A leitura falhou (os modelos continuam guardados). */
  failed: boolean
  onRetry: () => void
  onOpen: (id: string) => void
  /** "Montar": cria o modelo novo e abre a mesa. `false` = não deu. */
  onMontar: () => Promise<boolean>
  /** "Começar de um modelo": cria o modelo pronto e o abre. `false` = não deu. */
  onPickModel: (templateId: string) => Promise<boolean>
  /** "Fazer uma cópia". `false` = não deu. */
  onCopy: (id: string) => Promise<boolean>
  /**
   * "Tirar daqui", depois que o Desfazer vence: o host guarda por 30 dias (marcas do host) ou o
   * Molda apaga. `false` = não deu (o modelo volta).
   */
  onRemove: (id: string) => Promise<boolean>
  /** Os modelos que o responsável mandou e acabaram de entrar. */
  chegada: FaiscaChegada | null
  onChegadaVista: () => void
  /** Os avisos que não são da Faísca (recuperação): mostrados no topo. */
  avisos?: ReactNode
  /** "Cenários" (a mesma regra de abertura de sempre): ausente = o botão some. */
  onOpenCenarios?: (() => void) | undefined
  /** O rótulo do "Cenários" (o `COPY` do Molda). */
  cenariosLabel?: string
}

/** A arte do Molda (o cubo, a mesma do Criar do Kids). */
export function MoldaArte({ size = 96 }: { size?: number }): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#0e7c86"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </svg>
  )
}

/** O Ouvir de frases da PLATAFORMA: a voz do Zappy do host, ou a do aparelho. */
export function OuvirDaPlataforma({
  textos,
  rotulo,
}: {
  textos: readonly string[]
  rotulo?: string
}): JSX.Element | null {
  const { adapter } = useMoldaApp()
  if (adapter.renderPlatformListen)
    return (
      <>{adapter.renderPlatformListen({ textos: [...textos], ...(rotulo ? { rotulo } : {}) })}</>
    )
  return <FaiscaListen text={textos.join(' ')} />
}

/** Diz um texto na voz do APARELHO (nome de modelo: nunca a voz do Zappy). */
function falarNoAparelho(texto: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  if (!('SpeechSynthesisUtterance' in window)) return
  window.speechSynthesis.cancel()
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'pt-BR'
  window.speechSynthesis.speak(voz)
}

function IconeOuvir(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

/** O Ouvir redondo de um NOME de modelo (a voz do aparelho). */
function OuvirNome({ nome }: { nome: string }): JSX.Element | null {
  const [pode, setPode] = useState(false)
  useEffect(() => {
    setPode('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
  }, [])
  if (!pode) return null
  return (
    <button
      type="button"
      className="mld-fxg-ouvir-nome"
      aria-label={T.ouvirNome(nome)}
      onClick={() => falarNoAparelho(nome)}
    >
      <IconeOuvir />
    </button>
  )
}

/** Segurar 550 ms diz o texto (como as portas do Início); o toque que vem depois não age. */
function useSegurarParaOuvir(texto: string) {
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null)
  const engolir = useRef(false)
  const parar = () => {
    if (relogio.current) clearTimeout(relogio.current)
    relogio.current = null
  }
  useEffect(
    () => () => {
      if (relogio.current) clearTimeout(relogio.current)
    },
    [],
  )
  return {
    onPointerDown: () => {
      engolir.current = false
      parar()
      relogio.current = setTimeout(() => {
        engolir.current = true
        falarNoAparelho(texto)
      }, SEGURAR_PARA_OUVIR_MS)
    },
    onPointerUp: parar,
    onPointerLeave: parar,
    onPointerCancel: parar,
    /** `true` quando o toque foi o de ouvir (o clique é ignorado). */
    consumir: () => {
      const era = engolir.current
      engolir.current = false
      return era
    },
  }
}

function IconeVoltar(): JSX.Element {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 5 8 12l7 7" />
    </svg>
  )
}

function IconeFechar(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function IconeContinuar(): JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
    </svg>
  )
}

function IconeMais(): JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19" cy="12" r="2.2" />
    </svg>
  )
}

function IconeCopia(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="12" height="12" rx="3" />
      <path d="M16 4H7a3 3 0 0 0-3 3v9" />
    </svg>
  )
}

function IconeTirar(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  )
}

function IconeMaisUm(): JSX.Element {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ItemDoMenu({
  rotulo,
  variante,
  icone,
  aoEscolher,
}: {
  rotulo: string
  variante?: 'tirar'
  icone: ReactNode
  aoEscolher: () => void
}): JSX.Element {
  const segurar = useSegurarParaOuvir(rotulo)
  return (
    <button
      type="button"
      className={`mld-fxg-menu__item${variante ? ` mld-fxg-menu__item--${variante}` : ''}`}
      onPointerDown={segurar.onPointerDown}
      onPointerUp={segurar.onPointerUp}
      onPointerLeave={segurar.onPointerLeave}
      onPointerCancel={segurar.onPointerCancel}
      onClick={() => {
        if (segurar.consumir()) return
        aoEscolher()
      }}
    >
      <span className="mld-fxg-menu__icone">{icone}</span>
      {rotulo}
    </button>
  )
}

function Miniatura({
  entry,
  previews,
}: {
  entry: MoldaAssetSummary
  previews: GalleryPreviews
}): JSX.Element {
  return (
    <span className="mld-fxg-miniatura">
      <ProgressiveThumb summary={entry} previews={previews} fit="contain" />
    </span>
  )
}

function Ladrilho({
  entry,
  previews,
  abrindo,
  menuAberto,
  aoAlternarMenu,
  aoFecharMenu,
  aoAbrir,
  aoCopiar,
  aoTirar,
}: {
  entry: MoldaAssetSummary
  previews: GalleryPreviews
  abrindo: boolean
  menuAberto: boolean
  aoAlternarMenu: () => void
  aoFecharMenu: () => void
  aoAbrir: () => void
  aoCopiar: () => void
  aoTirar: () => void
}): JSX.Element {
  const menuRef = useRef<HTMLDivElement | null>(null)
  const gatilhoRef = useRef<HTMLButtonElement | null>(null)
  const nome = displayModelName(entry.name)
  const tipo = faiscaTipoDoModelo(entry)
  const segurar = useSegurarParaOuvir(nome)
  useEffect(() => {
    if (!menuAberto) return
    const aoTocar = (event: PointerEvent) => {
      const alvo = event.target as Node | null
      if (alvo && (menuRef.current?.contains(alvo) || gatilhoRef.current?.contains(alvo))) return
      aoFecharMenu()
    }
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      aoFecharMenu()
      gatilhoRef.current?.focus()
    }
    document.addEventListener('pointerdown', aoTocar)
    document.addEventListener('keydown', aoTeclar)
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => {
      document.removeEventListener('pointerdown', aoTocar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [menuAberto, aoFecharMenu])
  return (
    <li className="mld-fxg-desenho" data-mld-faisca-modelo={entry.id}>
      <button
        type="button"
        className="fx-bloco mld-fxg-desenho__foto"
        aria-label={nome}
        aria-busy={abrindo || undefined}
        disabled={abrindo}
        onPointerDown={segurar.onPointerDown}
        onPointerUp={segurar.onPointerUp}
        onPointerLeave={segurar.onPointerLeave}
        onPointerCancel={segurar.onPointerCancel}
        onClick={() => {
          if (segurar.consumir()) return
          aoAbrir()
        }}
      >
        <Miniatura entry={entry} previews={previews} />
        <span className="mld-fxg-selo" data-tipo={tipo}>
          {T.selo[tipo]}
        </span>
        {abrindo ? <span className="mld-fxg-desenho__abrindo">{T.abrindo}</span> : null}
      </button>
      <div className="mld-fxg-desenho__linha">
        <span className="mld-fxg-desenho__nome">{nome}</span>
        <OuvirNome nome={nome} />
        <button
          ref={gatilhoRef}
          type="button"
          className="mld-fxg-mais"
          aria-label={T.mais(nome)}
          aria-expanded={menuAberto}
          onClick={aoAlternarMenu}
        >
          <IconeMais />
        </button>
      </div>
      {menuAberto ? (
        <div ref={menuRef} className="mld-fxg-menu">
          <ItemDoMenu rotulo={T.copiar} icone={<IconeCopia />} aoEscolher={aoCopiar} />
          <ItemDoMenu
            rotulo={T.tirar}
            variante="tirar"
            icone={<IconeTirar />}
            aoEscolher={aoTirar}
          />
        </div>
      ) : null}
    </li>
  )
}

export function FaiscaModelsGallery({
  assets,
  previews,
  ready,
  failed,
  onRetry,
  onOpen,
  onMontar,
  onPickModel,
  onCopy,
  onRemove,
  chegada,
  onChegadaVista,
  avisos,
  onOpenCenarios,
  cenariosLabel,
}: FaiscaModelsGalleryProps): JSX.Element {
  const host = useMoldaHostChrome()
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [montando, setMontando] = useState(false)
  const [menuDe, setMenuDe] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)
  const [modelosAberto, setModelosAberto] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; desfazer?: string } | null>(null)
  // "Tirar daqui": o modelo some da tela na hora, mas só sai de verdade quando o Desfazer vence.
  const [tirando, setTirando] = useState<string | null>(null)
  // Os que já saíram ficam escondidos até a lista reler (sem o modelo voltar por um instante).
  const [foram, setForam] = useState<ReadonlySet<string>>(new Set())
  const tirandoRef = useRef<string | null>(null)
  const relogioDesfazer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const relogioAviso = useRef<ReturnType<typeof setTimeout> | null>(null)
  const removerRef = useRef(onRemove)
  removerRef.current = onRemove
  const montado = useRef(true)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])

  const confirmarTirada = useCallback((id: string) => {
    const volta = () => {
      if (!montado.current) return
      // Não saiu: o modelo volta para a galeria (nada foi apagado).
      setForam((atual) => {
        const proximo = new Set(atual)
        proximo.delete(id)
        return proximo
      })
      setAviso({ texto: T.naoTirou })
    }
    void removerRef.current(id).then((ok) => {
      if (!ok) volta()
    }, volta)
  }, [])

  const fecharTirada = useCallback(() => {
    if (relogioDesfazer.current) clearTimeout(relogioDesfazer.current)
    relogioDesfazer.current = null
    const id = tirandoRef.current
    tirandoRef.current = null
    if (id) {
      setForam((atual) => new Set(atual).add(id))
      confirmarTirada(id)
    }
    setTirando(null)
  }, [confirmarTirada])

  // Sair da galeria (abrir um modelo, trocar de perfil) tira de vez o que esperava o Desfazer.
  useEffect(
    () => () => {
      if (relogioDesfazer.current) clearTimeout(relogioDesfazer.current)
      if (relogioAviso.current) clearTimeout(relogioAviso.current)
      const id = tirandoRef.current
      tirandoRef.current = null
      if (id) confirmarTirada(id)
    },
    [confirmarTirada],
  )

  const mostrarAviso = (texto: string, desfazer?: string) => {
    if (relogioAviso.current) clearTimeout(relogioAviso.current)
    setAviso(desfazer ? { texto, desfazer } : { texto })
    relogioAviso.current = setTimeout(
      () => setAviso(null),
      desfazer ? FAISCA_GALERIA_DESFAZER_MS : 4000,
    )
  }

  const tirar = (entry: MoldaAssetSummary) => {
    setMenuDe(null)
    fecharTirada()
    tirandoRef.current = entry.id
    setTirando(entry.id)
    relogioDesfazer.current = setTimeout(() => fecharTirada(), FAISCA_GALERIA_DESFAZER_MS)
    mostrarAviso(T.tirou, entry.id)
  }

  const desfazer = () => {
    if (relogioDesfazer.current) clearTimeout(relogioDesfazer.current)
    relogioDesfazer.current = null
    tirandoRef.current = null
    setTirando(null)
    setAviso(null)
  }

  const copiar = async (entry: MoldaAssetSummary) => {
    setMenuDe(null)
    const ok = await onCopy(entry.id).catch(() => false)
    if (montado.current) mostrarAviso(ok ? T.copiou : T.naoCopiou)
  }

  const abrir = (id: string) => {
    setMenuDe(null)
    fecharTirada()
    setAbrindo(id)
    onOpen(id)
  }

  const montar = async () => {
    if (montando) return
    fecharTirada()
    setMontando(true)
    const ok = await onMontar().catch(() => false)
    if (!montado.current) return
    setMontando(false)
    if (!ok) mostrarAviso(T.naoMontou)
  }

  const visiveis = useMemo(
    () => assets.filter((entry) => entry.id !== tirando && !foram.has(entry.id)),
    [assets, tirando, foram],
  )

  // A lista releu sem o modelo que saiu: ele deixa a lista dos escondidos.
  useEffect(() => {
    if (foram.size === 0) return
    const presentes = new Set(assets.map((entry) => entry.id))
    if ([...foram].some((id) => !presentes.has(id)))
      setForam((atual) => new Set([...atual].filter((id) => presentes.has(id))))
  }, [assets, foram])

  const temModelos = ready && visiveis.length > 0
  const ultimo = temModelos ? visiveis[0] : null
  const mostrados = todos ? visiveis : visiveis.slice(0, FAISCA_GALERIA_PRIMEIROS)
  const falaDoZappy = temModelos ? T.zappy : T.primeiraVez
  // O Ouvir do título lê a tela inteira, nunca o nome de um modelo.
  const falaDaPagina = [
    T.titulo,
    ...(ready || failed ? [failed && !ready ? T.naoVeio : falaDoZappy] : []),
    ...(temModelos ? [T.continuar] : []),
    T.montar,
    T.modelo,
    ...(temModelos ? [T.todos] : []),
  ]
  const status =
    host?.status ??
    (host?.account
      ? { tone: 'ok' as const, label: host.account.label, text: host.account.label }
      : null)
  const voltar = host?.back ?? null
  const aoVoltar = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (
      !voltar ||
      event.button !== 0 ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    voltar.onNavigate()
  }

  const cabecalho = (
    <header className="mld-fxg-cabecalho">
      {host?.menu ? <HostMenuButton menu={host.menu} /> : null}
      {voltar ? (
        <a
          href={voltar.href}
          className="mld-fxg-voltar"
          aria-label={voltar.label}
          onClick={aoVoltar}
        >
          <IconeVoltar />
        </a>
      ) : null}
      <h1 className="mld-fxg-titulo mld-fxg-display">{T.titulo}</h1>
      <OuvirDaPlataforma textos={falaDaPagina} />
      <div className="mld-fxg-cabecalho__fim">
        {status ? (
          <span
            className="mld-fxg-selo-guardar"
            data-tom={status.tone}
            role="status"
            aria-live="off"
            title={status.text}
          >
            {status.label}
          </span>
        ) : null}
        <FaiscaApoios />
      </div>
    </header>
  )

  // A leitura ainda vem: a espera da Faísca.
  if (!ready && !failed)
    return (
      <div className="mld-fxg-galeria" data-mld-faisca-galeria="">
        {cabecalho}
        <div className="mld-fxg-espera fx-espera" role="status">
          <span className="fx-peca fx-espera-figura">
            <MoldaArte size={92} />
          </span>
          <p className="mld-fxg-espera__titulo mld-fxg-display">{T.esperando}</p>
          <span className="fx-pontos" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    )

  return (
    <div className="mld-fxg-galeria" data-mld-faisca-galeria="">
      {cabecalho}
      {avisos}

      {chegada ? (
        <div className="mld-fxg-recado" role="status">
          <span className="min-w-0 flex-1">
            {chegada.quantos === 1 ? T.chegouUm : T.chegaram(chegada.quantos)}
          </span>
          <OuvirDaPlataforma
            textos={[chegada.quantos === 1 ? T.chegouUm : T.chegaram(chegada.quantos)]}
          />
          {chegada.abrir ? (
            <button
              type="button"
              className="fx-botao"
              onClick={() => {
                const id = chegada.abrir
                onChegadaVista()
                if (id) abrir(id)
              }}
            >
              {T.ver}
            </button>
          ) : null}
          <button
            type="button"
            className="mld-fxg-aviso__fechar"
            aria-label={T.fecharAviso}
            onClick={onChegadaVista}
          >
            <IconeFechar />
          </button>
        </div>
      ) : null}

      <div className="mld-fxg-zappy">
        <img
          src={temModelos ? '/zappy/speaking.webp' : '/zappy/happy.webp'}
          alt=""
          width={112}
          height={112}
        />
        <div className="fx-balao">
          <p>{failed && !ready ? T.naoVeio : falaDoZappy}</p>
          <OuvirDaPlataforma textos={[failed && !ready ? T.naoVeio : falaDoZappy]} />
        </div>
      </div>

      {failed && !ready ? (
        <div className="fx-carta mld-fxg-nao-veio" role="alert">
          <p className="mld-fxg-nao-veio__frase">
            <img src="/zappy/thinking.webp" alt="" width={72} height={72} />
            {T.naoVeio}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="fx-botao" onClick={onRetry}>
              {T.tentar}
            </button>
            <button
              type="button"
              className="fx-botao fx-botao--branco"
              disabled={montando}
              onClick={() => void montar()}
            >
              {T.montarMesmoAssim}
            </button>
          </div>
        </div>
      ) : null}

      {ultimo ? (
        <section aria-labelledby="mld-fxg-continuar" className="fx-carta mld-fxg-continuar">
          <span className="mld-fxg-continuar__foto" aria-hidden="true">
            <Miniatura entry={ultimo} previews={previews} />
          </span>
          <div className="mld-fxg-continuar__texto">
            <span className="mld-fxg-continuar__rotulo">{T.selo[faiscaTipoDoModelo(ultimo)]}</span>
            <h2 id="mld-fxg-continuar" className="mld-fxg-continuar__nome mld-fxg-display">
              {displayModelName(ultimo.name)}
            </h2>
          </div>
          <button
            type="button"
            className="fx-botao fx-botao--g"
            aria-describedby="mld-fxg-continuar"
            disabled={abrindo !== null}
            onClick={() => abrir(ultimo.id)}
          >
            <IconeContinuar />
            {abrindo === ultimo.id ? T.abrindo : T.continuar}
          </button>
        </section>
      ) : null}

      {failed && !ready ? null : (
        <nav aria-label={T.comecar} className="mld-fxg-comecos">
          <button
            type="button"
            className="fx-bloco mld-fxg-comeco"
            aria-label={T.montar}
            aria-describedby="mld-fxg-montar-frase"
            aria-busy={montando || undefined}
            disabled={montando}
            onClick={() => void montar()}
          >
            <span className="mld-fxg-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana relative grid h-36 w-32 place-items-center rounded-[1.9rem]">
                <MoldaArte />
                <span className="mld-fxg-mais-um">
                  <IconeMaisUm />
                </span>
              </span>
            </span>
            <span className="mld-fxg-comeco__texto">
              <span className="mld-fxg-comeco__titulo mld-fxg-display">
                {montando ? T.montando : T.montar}
              </span>
              <span id="mld-fxg-montar-frase" className="mld-fxg-comeco__frase">
                {T.montarFrase}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="fx-bloco mld-fxg-comeco mld-fxg-comeco--branco"
            aria-label={T.modelo}
            aria-describedby="mld-fxg-modelo-frase"
            onClick={() => setModelosAberto(true)}
          >
            <span className="mld-fxg-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana grid h-36 w-32 place-items-center rounded-[1.9rem] bg-[#def3f4]">
                <MoldaArte size={84} />
              </span>
            </span>
            <span className="mld-fxg-comeco__texto">
              <span className="mld-fxg-comeco__titulo mld-fxg-display">{T.modelo}</span>
              <span id="mld-fxg-modelo-frase" className="mld-fxg-comeco__frase">
                {T.modeloFrase}
              </span>
            </span>
          </button>
        </nav>
      )}

      {onOpenCenarios && cenariosLabel ? (
        <div className="flex justify-start">
          <button type="button" className="fx-botao fx-botao--branco" onClick={onOpenCenarios}>
            {cenariosLabel}
          </button>
        </div>
      ) : null}

      {temModelos ? (
        <section aria-labelledby="mld-fxg-todos" className="flex flex-col gap-5">
          <h2 id="mld-fxg-todos" className="mld-fxg-secao-titulo mld-fxg-display">
            {T.todos}
          </h2>
          <ul className="mld-fxg-desenhos">
            {mostrados.map((entry) => (
              <Ladrilho
                key={entry.id}
                entry={entry}
                previews={previews}
                abrindo={abrindo === entry.id}
                menuAberto={menuDe === entry.id}
                aoAlternarMenu={() => setMenuDe((atual) => (atual === entry.id ? null : entry.id))}
                aoFecharMenu={() => setMenuDe(null)}
                aoAbrir={() => abrir(entry.id)}
                aoCopiar={() => void copiar(entry)}
                aoTirar={() => tirar(entry)}
              />
            ))}
          </ul>
          {!todos && visiveis.length > FAISCA_GALERIA_PRIMEIROS ? (
            <button type="button" className="mld-fxg-ver-mais" onClick={() => setTodos(true)}>
              {T.verMais}
            </button>
          ) : null}
        </section>
      ) : null}

      {aviso ? (
        <div className="mld-fxg-aviso" role="status">
          <span>{aviso.texto}</span>
          {aviso.desfazer ? (
            <button type="button" className="mld-fxg-aviso__desfazer" onClick={desfazer}>
              {T.desfazer}
            </button>
          ) : null}
          <button
            type="button"
            className="mld-fxg-aviso__fechar"
            aria-label={T.fecharAviso}
            onClick={() => {
              if (aviso.desfazer) fecharTirada()
              setAviso(null)
            }}
          >
            <IconeFechar />
          </button>
        </div>
      ) : null}

      {modelosAberto ? (
        <Suspense fallback={null}>
          <LazyFaiscaModelosDialog
            aoFechar={() => setModelosAberto(false)}
            aoEscolher={async (templateId) => {
              fecharTirada()
              return onPickModel(templateId)
            }}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
