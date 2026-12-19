/**
 * A galeria "Meus desenhos" da Faísca (5–6 anos), proposta aceita em 19/12/2026 (canvas "Galeria
 * do Pinta da Faísca (5–6 anos): proposta", pranchas 2 a 5). O MESMO molde da galeria do Estúdio
 * da Faísca: o título com o Ouvir, o Zappy com o balão, o "Continuar", os dois começos em blocos de
 * cor, os desenhos em ladrilhos com o selo do tipo, o nome lido e o "⋯" com só duas coisas. Sai o
 * que o guia de perfis diz para não exigir aos 5 e 6 anos: a busca para digitar, os filtros, o
 * cartão lilás, "Renomear" e o "Apagar" sem volta.
 *
 * Só o desenho mora aqui: a leitura, a criação, a nuvem e a caixa do responsável ficam na
 * `GalleryScreen`, que carrega este pedaço sob demanda.
 */
import type { JSX, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { displayDrawingName } from '../../../core/displayName'
import type { PintaGalleryEntry } from '../../../state/regionGalleryIndex'
import { usePintaApp } from '../../appContext'
import { FaiscaApoios, OuvirAparelho } from '../../editor/faisca/FaiscaZappy'
import { HostMenuButton, usePintaHostChrome } from '../../hostChrome'
import { GalleryEntryThumb } from '../AssetCard'
import { FAISCA_GALERIA as T } from './faiscaGaleriaCopy'
import type { FaiscaModelo } from './faiscaModelos'

const LazyFaiscaModelosDialog = lazy(async () => {
  const module = await import('./FaiscaModelosDialog')
  return { default: module.FaiscaModelosDialog }
})

/** Quantos ladrilhos aparecem antes do "Ver mais desenhos". */
export const FAISCA_GALERIA_PRIMEIROS = 6
/** Quanto tempo o "Desfazer" fica na tela depois do "Tirar daqui". */
export const FAISCA_GALERIA_DESFAZER_MS = 6000
const SEGURAR_PARA_OUVIR_MS = 550

export type FaiscaTipoDoDesenho = 'personagem' | 'cenario' | 'outro'

/** O selo pelo PAPEL do desenho: o personagem e o cenário vetoriais; o resto é "Outro desenho". */
export function faiscaTipoDoDesenho(entry: { kind: string }): FaiscaTipoDoDesenho {
  if (entry.kind === 'vector-sprite') return 'personagem'
  if (entry.kind === 'vector-background') return 'cenario'
  return 'outro'
}

export interface FaiscaChegada {
  quantos: number
  /** O desenho que o "Ver" abre (o primeiro que chegou), ou `null`. */
  abrir: string | null
}

export interface FaiscaDrawingsGalleryProps {
  /** Os desenhos, do mais novo ao mais antigo. */
  assets: readonly PintaGalleryEntry[]
  findAsset: (id: string) => PintaWorkshopAsset | null
  /** A galeria leu (com ou sem desenhos). */
  ready: boolean
  /** A leitura falhou (os desenhos continuam guardados). */
  failed: boolean
  onRetry: () => void
  onOpen: (id: string) => void
  /** "Desenhar": a folha nova de personagem ou de cenário. */
  onDraw: (what: 'personagem' | 'cenario') => Promise<void>
  /** "Começar de um modelo": guarda o desenho do modelo e o abre. `false` = não deu. */
  onPickModel: (modelo: FaiscaModelo) => Promise<boolean>
  /** "Fazer uma cópia". `false` = não deu. */
  onCopy: (id: string) => Promise<boolean>
  /**
   * "Tirar daqui", depois que o Desfazer vence: o host guarda por 30 dias (lote 2) ou o Pinta
   * apaga. `false` = não deu (o desenho volta).
   */
  onRemove: (id: string) => Promise<boolean>
  /** Um mapa usa este desenho: ele não sai (sairia o mapa sem as peças). */
  inUse: (id: string) => boolean
  /** Os desenhos que o responsável mandou e acabaram de entrar. */
  chegada: FaiscaChegada | null
  onChegadaVista: () => void
  /** Os avisos que não são da Faísca (formato novo, recuperação): mostrados no topo. */
  avisos?: ReactNode
}

/** A arte do Pinta (o pincel, a mesma do Criar e do Início do Kids). */
export function PintaArte({ size = 96 }: { size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M83.6 3.8Q85.3 3.2 87.8 3.5Q90.3 3.9 92.1 5.4Q93.8 6.9 94.5 8.6Q95.2 10.3 95.0 12.7Q94.8 15.0 81.6 33.8Q68.4 52.6 64.3 57.5Q60.2 62.3 56.6 58.6Q52.9 54.9 47.8 52.2Q42.6 49.4 51.0 39.0Q59.4 28.5 69.4 17.5Q79.5 6.5 80.6 5.4Q81.8 4.3 83.6 3.8Z"
        fill="#6C3AF5"
      />
      <path
        d="M37.1 55.9Q39.5 54.9 40.7 55.0Q41.8 55.1 43.8 56.0Q45.8 56.9 50.2 60.6Q54.6 64.4 55.6 66.1Q56.5 67.9 56.2 70.4Q55.9 73.0 54.3 75.5Q52.8 78.1 48.8 81.2Q44.9 84.3 41.0 85.9Q37.0 87.5 32.6 87.5Q28.2 87.5 27.8 86.5Q27.3 85.5 28.2 84.2Q29.0 82.9 29.2 81.7Q29.5 80.6 28.9 75.6Q28.4 70.7 29.1 67.3Q29.8 63.9 30.9 61.7Q32.1 59.4 33.4 58.1Q34.7 56.8 37.1 55.9Z"
        fill="#6C3AF5"
      />
      <path
        d="M5.7 86.3Q7.1 85.5 11.3 86.7Q15.6 88.0 18.8 88.0Q22.1 88.0 23.5 89.9Q25.0 91.8 28.0 92.4Q31.0 93.1 28.2 94.6Q25.3 96.1 19.1 96.1Q12.8 96.1 10.0 95.1Q7.3 94.1 5.6 92.7Q4.0 91.4 3.9 90.0Q3.7 88.6 4.0 87.9Q4.3 87.2 5.7 86.3Z"
        fill="#FB4AA4"
      />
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
  const { adapter } = usePintaApp()
  if (adapter.renderPlatformListen)
    return (
      <>{adapter.renderPlatformListen({ textos: [...textos], ...(rotulo ? { rotulo } : {}) })}</>
    )
  return <OuvirAparelho texto={textos.join(' ')} />
}

/** Diz um texto na voz do APARELHO (nome de desenho: nunca a voz do Zappy). */
function falarNoAparelho(texto: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  if (!('SpeechSynthesisUtterance' in window)) return
  window.speechSynthesis.cancel()
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'pt-BR'
  window.speechSynthesis.speak(voz)
}

/** O Ouvir redondo de um NOME de desenho (escrito pela criança: a voz do aparelho). */
function OuvirNome({ nome }: { nome: string }): JSX.Element | null {
  const [pode, setPode] = useState(false)
  useEffect(() => {
    setPode('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)
  }, [])
  if (!pode) return null
  return (
    <button
      type="button"
      className="pin-faisca-ouvir pin-faisca-ouvir--redondo"
      aria-label={T.ouvirNome(nome)}
      onClick={() => falarNoAparelho(nome)}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Z" />
      </svg>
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

/** O boneco do "Personagem" e a paisagem do "Cenário" da janela "Desenhar". */
function FiguraDoDesenhar({ what }: { what: 'personagem' | 'cenario' }): JSX.Element {
  if (what === 'cenario')
    return (
      <svg width="96" height="72" viewBox="0 0 96 72" aria-hidden="true">
        <rect width="96" height="72" rx="12" fill="#9fdcff" />
        <circle cx="74" cy="18" r="9" fill="#ffd34d" />
        <path d="M0 50q24-14 48 0t48 0v22H0z" fill="#6cbf5a" />
      </svg>
    )
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="24" r="14" fill="#ffb347" />
      <circle cx="31" cy="22" r="2.5" fill="#0f1a33" />
      <circle cx="42" cy="22" r="2.5" fill="#0f1a33" />
      <rect x="22" y="40" width="28" height="26" rx="10" fill="#6d3bf5" />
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
      className={`pin-fx-menu__item${variante ? ` pin-fx-menu__item--${variante}` : ''}`}
      onPointerDown={segurar.onPointerDown}
      onPointerUp={segurar.onPointerUp}
      onPointerLeave={segurar.onPointerLeave}
      onPointerCancel={segurar.onPointerCancel}
      onClick={() => {
        if (segurar.consumir()) return
        aoEscolher()
      }}
    >
      <span className="pin-fx-menu__icone">{icone}</span>
      {rotulo}
    </button>
  )
}

function Ladrilho({
  entry,
  findAsset,
  abrindo,
  menuAberto,
  aoAlternarMenu,
  aoFecharMenu,
  aoAbrir,
  aoCopiar,
  aoTirar,
}: {
  entry: PintaGalleryEntry
  findAsset: (id: string) => PintaWorkshopAsset | null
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
  const nome = displayDrawingName(entry.name)
  const tipo = faiscaTipoDoDesenho(entry)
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
    <li className="pin-fx-desenho" data-pin-faisca-desenho={entry.id}>
      <button
        type="button"
        className="fx-bloco pin-fx-desenho__foto"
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
        <GalleryEntryThumb asset={entry} findAsset={findAsset} className="pin-fx-miniatura" />
        <span className="pin-fx-selo" data-tipo={tipo}>
          {T.selo[tipo]}
        </span>
        {abrindo ? <span className="pin-fx-desenho__abrindo">{T.abrindo}</span> : null}
      </button>
      <div className="pin-fx-desenho__linha">
        <span className="pin-fx-desenho__nome">{nome}</span>
        <OuvirNome nome={nome} />
        <button
          ref={gatilhoRef}
          type="button"
          className="pin-fx-mais"
          aria-label={T.mais(nome)}
          aria-expanded={menuAberto}
          onClick={aoAlternarMenu}
        >
          <IconeMais />
        </button>
      </div>
      {menuAberto ? (
        <div ref={menuRef} className="pin-fx-menu">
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

/** A janela "Desenhar": personagem ou cenário, um Ouvir por escolha e o "Voltar" grande. */
function JanelaDesenhar({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  aoEscolher: (what: 'personagem' | 'cenario') => Promise<void>
}): JSX.Element {
  const tituloId = useId()
  const caixaRef = useRef<HTMLDivElement | null>(null)
  const [abrindo, setAbrindo] = useState<'personagem' | 'cenario' | null>(null)
  const ocupado = useRef(false)
  useEffect(() => {
    caixaRef.current?.querySelector<HTMLButtonElement>('.pin-fx-comeco')?.focus()
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || ocupado.current) return
      event.preventDefault()
      aoFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])
  const J = T.desenharJanela
  const escolher = async (what: 'personagem' | 'cenario') => {
    if (ocupado.current) return
    ocupado.current = true
    setAbrindo(what)
    try {
      await aoEscolher(what)
    } finally {
      ocupado.current = false
      setAbrindo(null)
    }
  }
  const opcoes = [
    { what: 'personagem' as const, titulo: J.personagem, frase: J.personagemFrase },
    { what: 'cenario' as const, titulo: J.cenario, frase: J.cenarioFrase },
  ]
  return (
    <div className="pin-fx-janela" data-pin-faisca-desenhar="">
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="pin-fx-janela__caixa"
      >
        <header className="pin-fx-cabecalho">
          <h2 id={tituloId} className="pin-fx-janela__titulo pin-fx-display">
            {J.pergunta}
          </h2>
          <OuvirDaPlataforma textos={[J.pergunta]} />
        </header>
        <div className="pin-fx-comecos">
          {opcoes.map((opcao) => (
            <div key={opcao.what} className="flex flex-col gap-3">
              <button
                type="button"
                className={`fx-bloco pin-fx-comeco${opcao.what === 'cenario' ? ' pin-fx-comeco--branco' : ''}`}
                aria-label={opcao.titulo}
                aria-describedby={`${tituloId}-${opcao.what}`}
                disabled={abrindo !== null}
                onClick={() => void escolher(opcao.what)}
              >
                <span className="pin-fx-comeco__arte" aria-hidden="true">
                  <span className="fx-peca fx-peca--plana grid h-36 w-32 place-items-center rounded-[1.9rem]">
                    <FiguraDoDesenhar what={opcao.what} />
                  </span>
                </span>
                <span className="pin-fx-comeco__texto">
                  <span className="pin-fx-comeco__titulo pin-fx-display">
                    {abrindo === opcao.what ? J.abrindo : opcao.titulo}
                  </span>
                  <span id={`${tituloId}-${opcao.what}`} className="pin-fx-comeco__frase">
                    {opcao.frase}
                  </span>
                </span>
              </button>
              <OuvirDaPlataforma
                textos={[`${opcao.titulo}. ${opcao.frase}.`]}
                rotulo={`Ouvir ${opcao.titulo}`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-start">
          <button
            type="button"
            className="fx-botao fx-botao--branco fx-botao--g"
            disabled={abrindo !== null}
            onClick={aoFechar}
          >
            <IconeVoltar />
            {J.voltar}
          </button>
        </div>
      </div>
    </div>
  )
}

export function FaiscaDrawingsGallery({
  assets,
  findAsset,
  ready,
  failed,
  onRetry,
  onOpen,
  onDraw,
  onPickModel,
  onCopy,
  onRemove,
  inUse,
  chegada,
  onChegadaVista,
  avisos,
}: FaiscaDrawingsGalleryProps): JSX.Element {
  const host = usePintaHostChrome()
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [menuDe, setMenuDe] = useState<string | null>(null)
  const [todos, setTodos] = useState(false)
  const [desenharAberto, setDesenharAberto] = useState(false)
  const [modelosAberto, setModelosAberto] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; desfazer?: string } | null>(null)
  // "Tirar daqui": o desenho some da tela na hora, mas só sai de verdade quando o Desfazer vence.
  const [tirando, setTirando] = useState<string | null>(null)
  // Os que já saíram ficam escondidos até a lista reler (sem o desenho voltar por um instante).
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
    void removerRef.current(id).then(
      (ok) => {
        if (ok || !montado.current) return
        // Não saiu: o desenho volta para a galeria (nada foi apagado).
        setForam((atual) => {
          const proximo = new Set(atual)
          proximo.delete(id)
          return proximo
        })
        setAviso({ texto: T.naoTirou })
      },
      () => {
        if (!montado.current) return
        setForam((atual) => {
          const proximo = new Set(atual)
          proximo.delete(id)
          return proximo
        })
        setAviso({ texto: T.naoTirou })
      },
    )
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

  // Sair da galeria (abrir um desenho, trocar de perfil) tira de vez o que esperava o Desfazer.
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

  const tirar = (entry: PintaGalleryEntry) => {
    setMenuDe(null)
    if (inUse(entry.id)) {
      mostrarAviso(T.usado)
      return
    }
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

  const copiar = async (entry: PintaGalleryEntry) => {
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

  const visiveis = useMemo(
    () => assets.filter((entry) => entry.id !== tirando && !foram.has(entry.id)),
    [assets, tirando, foram],
  )

  // A lista releu sem o desenho que saiu: ele deixa a lista dos escondidos.
  useEffect(() => {
    if (foram.size === 0) return
    const presentes = new Set(assets.map((entry) => entry.id))
    if ([...foram].some((id) => !presentes.has(id)))
      setForam((atual) => new Set([...atual].filter((id) => presentes.has(id))))
  }, [assets, foram])

  const temDesenhos = ready && visiveis.length > 0
  const ultimo = temDesenhos ? visiveis[0] : null
  const mostrados = todos ? visiveis : visiveis.slice(0, FAISCA_GALERIA_PRIMEIROS)
  const falaDoZappy = temDesenhos ? T.zappy : T.primeiraVez
  // O Ouvir do título lê a tela inteira, nunca o nome de um desenho (é da criança).
  const falaDaPagina = [
    T.titulo,
    ...(ready || failed ? [failed && !ready ? T.naoVeio : falaDoZappy] : []),
    ...(temDesenhos ? [T.continuar] : []),
    T.desenhar,
    T.modelo,
    ...(temDesenhos ? [T.todos] : []),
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
  const desenhar = async (what: 'personagem' | 'cenario') => {
    fecharTirada()
    await onDraw(what)
    if (montado.current) setDesenharAberto(false)
  }

  const cabecalho = (
    <header className="pin-fx-cabecalho">
      {host?.menu ? <HostMenuButton menu={host.menu} /> : null}
      {voltar ? (
        <a
          href={voltar.href}
          className="pin-fx-voltar"
          aria-label={voltar.label}
          onClick={aoVoltar}
        >
          <IconeVoltar />
        </a>
      ) : null}
      <h1 className="pin-fx-titulo pin-fx-display">{T.titulo}</h1>
      <OuvirDaPlataforma textos={falaDaPagina} />
      <div className="pin-fx-cabecalho__fim">
        {status ? (
          <span
            className="pin-fx-selo-guardar"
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

  // A leitura ainda vem: a espera da Faísca (aparece depois de 0,4 s; a espera curta não pisca).
  if (!ready && !failed)
    return (
      <div className="pin-fx-galeria" data-pin-faisca-galeria="">
        {cabecalho}
        <div className="pin-fx-espera fx-espera" role="status">
          <span className="fx-peca fx-espera-figura">
            <PintaArte size={92} />
          </span>
          <p className="pin-fx-espera__titulo pin-fx-display">{T.esperando}</p>
          <span className="fx-pontos" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    )

  return (
    <div className="pin-fx-galeria" data-pin-faisca-galeria="">
      {cabecalho}
      {avisos}

      {chegada ? (
        <div className="pin-fx-recado" role="status">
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
            className="pin-fx-aviso__fechar"
            aria-label={T.fecharAviso}
            onClick={onChegadaVista}
          >
            <IconeFechar />
          </button>
        </div>
      ) : null}

      <div className="pin-fx-zappy">
        <img
          src={temDesenhos ? '/zappy/speaking.webp' : '/zappy/happy.webp'}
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
        <div className="fx-carta pin-fx-nao-veio" role="alert">
          <p className="pin-fx-nao-veio__frase">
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
              onClick={() => setDesenharAberto(true)}
            >
              {T.desenharMesmoAssim}
            </button>
          </div>
        </div>
      ) : null}

      {ultimo ? (
        <section aria-labelledby="pin-fx-continuar" className="fx-carta pin-fx-continuar">
          <span className="pin-fx-continuar__foto" aria-hidden="true">
            <GalleryEntryThumb asset={ultimo} findAsset={findAsset} className="pin-fx-miniatura" />
          </span>
          <div className="pin-fx-continuar__texto">
            <span className="pin-fx-continuar__rotulo">{T.selo[faiscaTipoDoDesenho(ultimo)]}</span>
            <h2 id="pin-fx-continuar" className="pin-fx-continuar__nome pin-fx-display">
              {displayDrawingName(ultimo.name)}
            </h2>
          </div>
          <button
            type="button"
            className="fx-botao fx-botao--g"
            aria-describedby="pin-fx-continuar"
            disabled={abrindo !== null}
            onClick={() => abrir(ultimo.id)}
          >
            <IconeContinuar />
            {abrindo === ultimo.id ? T.abrindo : T.continuar}
          </button>
        </section>
      ) : null}

      {failed && !ready ? null : (
        <nav aria-label={T.comecar} className="pin-fx-comecos">
          <button
            type="button"
            className="fx-bloco pin-fx-comeco"
            aria-label={T.desenhar}
            aria-describedby="pin-fx-desenhar-frase"
            onClick={() => setDesenharAberto(true)}
          >
            <span className="pin-fx-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana relative grid h-36 w-32 place-items-center rounded-[1.9rem]">
                <PintaArte />
                <span className="pin-fx-mais-um">
                  <IconeMaisUm />
                </span>
              </span>
            </span>
            <span className="pin-fx-comeco__texto">
              <span className="pin-fx-comeco__titulo pin-fx-display">{T.desenhar}</span>
              <span id="pin-fx-desenhar-frase" className="pin-fx-comeco__frase">
                {T.desenharFrase}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="fx-bloco pin-fx-comeco pin-fx-comeco--branco"
            aria-label={T.modelo}
            aria-describedby="pin-fx-modelo-frase"
            onClick={() => setModelosAberto(true)}
          >
            <span className="pin-fx-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana grid h-36 w-32 place-items-center rounded-[1.9rem] bg-[#efe8ff]">
                <PintaArte size={84} />
              </span>
            </span>
            <span className="pin-fx-comeco__texto">
              <span className="pin-fx-comeco__titulo pin-fx-display">{T.modelo}</span>
              <span id="pin-fx-modelo-frase" className="pin-fx-comeco__frase">
                {T.modeloFrase}
              </span>
            </span>
          </button>
        </nav>
      )}

      {temDesenhos ? (
        <section aria-labelledby="pin-fx-todos" className="flex flex-col gap-5">
          <h2 id="pin-fx-todos" className="pin-fx-secao-titulo pin-fx-display">
            {T.todos}
          </h2>
          <ul className="pin-fx-desenhos">
            {mostrados.map((entry) => (
              <Ladrilho
                key={entry.id}
                entry={entry}
                findAsset={findAsset}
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
            <button type="button" className="pin-fx-ver-mais" onClick={() => setTodos(true)}>
              {T.verMais}
            </button>
          ) : null}
        </section>
      ) : null}

      {aviso ? (
        <div className="pin-fx-aviso" role="status">
          <span>{aviso.texto}</span>
          {aviso.desfazer ? (
            <button type="button" className="pin-fx-aviso__desfazer" onClick={desfazer}>
              {T.desfazer}
            </button>
          ) : null}
          <button
            type="button"
            className="pin-fx-aviso__fechar"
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

      {desenharAberto ? (
        <JanelaDesenhar aoFechar={() => setDesenharAberto(false)} aoEscolher={desenhar} />
      ) : null}

      {modelosAberto ? (
        <Suspense fallback={null}>
          <LazyFaiscaModelosDialog
            aoFechar={() => setModelosAberto(false)}
            aoEscolher={async (modelo) => {
              fecharTirada()
              return onPickModel(modelo)
            }}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
