/**
 * "Minhas ideias" da Faísca (5–6 anos), proposta aceita em 19/12/2026 (canvas "Galerias do Pensa e
 * do Molda da Faísca (5–6 anos): proposta", pranchas 4 a 6). O MESMO molde das galerias do Estúdio,
 * do Pinta e do Molda da Faísca: o título com o Ouvir, o Zappy com o balão, o "Continuar", os dois
 * começos ("Nova ideia" e "Começar de uma história"), as ideias em ladrilhos com a capa (o Onde
 * atrás do Quem), os cinco pontinhos de quanto da história está pronto, "No Estúdio", o nome lido e
 * o "⋯" com só duas coisas. Saem o Procurar, o Importar, o Baixar, o Mudar o nome e o "Como o Pensa
 * ajuda a criança" (são do adulto, no Família).
 *
 * "Tirar daqui" não pede confirmação: o ladrilho some na hora com "Desfazer" e só sai de verdade
 * depois de `FAISCA_GALLERY_UNDO_MS`, ao abrir outra ideia, num segundo tirar, ao fechar o aviso ou
 * ao sair da galeria. O nome é da criança (ou do adulto): o "Ouvir" dele vai com `textoLivre`.
 *
 * O Pensa não usa Tailwind: tudo em classes `.pz-fxg-*` no fim do `pensa.css`, sobre as peças `fx-*`
 * de `@sistemazero/ui/faixa-faisca.css`.
 */

import { svgDataUrl } from '@sistemazero/core/cena-art'
import type { PensaFaiscaSummary } from '@sistemazero/core/pensa'
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { HostMenuButton, usePensaHostChrome } from '../../components/hostChrome'
import { FxSay } from './FaiscaUi'
import { FAISCA_HISTORIAS_PRONTAS, nomeDaHistoria, passosDaHistoria } from './historiasProntas'
import { FAISCA_SLOTS, faiscaFigure } from './model'

/** Quanto tempo o "Desfazer" do "Tirar daqui" fica na tela antes de a ideia sair. */
export const FAISCA_GALLERY_UNDO_MS = 6000
/** Quantos ladrilhos aparecem antes do "Ver mais ideias". */
export const FAISCA_GALLERY_PRIMEIRAS = 6
const SEGURAR_PARA_OUVIR_MS = 550

/** As frases da galeria (todas da plataforma: vão à voz do Zappy). */
export const FAISCA_IDEIAS = {
  titulo: 'Minhas ideias',
  zappy: 'Toque numa ideia para continuar a história. Ou comece uma nova!',
  primeiraVez: 'Vamos contar a sua primeira ideia?',
  continuar: 'Continuar',
  ideia: 'Ideia',
  nova: 'Nova ideia',
  novaFrase: 'Conte uma história em cinco partes',
  historia: 'Começar de uma história',
  historiaFrase: 'Uma história pronta para mudar',
  comecar: 'Começar uma ideia',
  todas: 'Todas as minhas ideias',
  verMais: 'Ver mais ideias',
  copiar: 'Fazer uma cópia',
  tirar: 'Tirar daqui',
  tirou: 'Tirei esta ideia daqui.',
  naoTirou: 'Não deu para tirar agora. A ideia continua aqui.',
  copiou: 'Pronto! Fiz uma cópia.',
  naoCopiou: 'Não deu para fazer a cópia agora.',
  desfazer: 'Desfazer',
  fecharAviso: 'Fechar o aviso',
  naoVeio: 'Suas ideias não vieram agora. Elas continuam guardadas.',
  tentar: 'Tentar de novo',
  novaMesmoAssim: 'Começar uma ideia mesmo assim',
  abrindo: 'Abrindo…',
  esperando: 'Buscando suas ideias',
  noEstudio: 'No Estúdio',
  chegouUma: 'Chegou uma ideia que um adulto mandou para você.',
  chegaram: (quantas: number) => `Chegaram ${quantas} ideias que um adulto mandou para você.`,
  ver: 'Ver',
  mais: (nome: string) => `Mais coisas para ${nome}`,
  partes: (cheias: number) => `${cheias} de ${FAISCA_SLOTS.length} partes da história prontas`,
  historias: {
    titulo: 'Escolha uma história para mudar do seu jeito',
    escolha: 'Escolha uma história',
    comecarCom: (nome: string) => `Começar com ${nome.charAt(0).toLowerCase()}${nome.slice(1)}`,
    voltar: 'Voltar',
  },
} as const
const T = FAISCA_IDEIAS

export interface FaiscaGalleryItem {
  id: string
  title: string
  /** O resumo dos lugares (o Members calcula ao salvar); `null`/ausente = quadro sem os lugares. */
  faisca?: PensaFaiscaSummary | null
  /** A capa feita no aparelho (decisão 4), quando o Quem ou o Onde é desenho. */
  thumb?: string | null
  /** A ideia já virou projeto no Estúdio deste aparelho. */
  inStudio?: boolean
}

export interface FaiscaChegada {
  quantas: number
  /** A ideia que o "Ver" abre (a primeira que chegou), ou `null`. */
  abrir: string | null
}

type Listen = (textos: string[], rotulo: string, textoLivre?: boolean) => ReactNode

/** O que o ladrilho diz de si para quem não vê a capa. */
export function faiscaGalleryStatus(item: FaiscaGalleryItem): {
  ready: boolean
  filled: number | null
} {
  const filled = item.faisca ? item.faisca.filled.length : null
  return { ready: filled === FAISCA_SLOTS.length, filled }
}

/** A capa da ideia feita no aparelho é uma imagem pequena; a miniatura de blocos (SVG) não. */
function capaDoAparelho(thumb: string | null | undefined): string | null {
  return thumb && /^data:image\/(webp|jpeg|png);base64,/.test(thumb) ? thumb : null
}

/** A capa: o lugar ao fundo e quem brinca na frente; sem os dois, a lâmpada tracejada. */
function Capa({ item }: { item: FaiscaGalleryItem }) {
  // A capa feita no aparelho (um desenho no Quem ou no Onde) vale mais que as figuras: ela tem
  // as duas coisas. Sem ela, o Onde ao fundo e o Quem na frente.
  const desenho = capaDoAparelho(item.thumb)
  const place = desenho ? null : faiscaFigure(item.faisca?.onde ?? null)
  const who = desenho ? null : faiscaFigure(item.faisca?.quem ?? null)
  return (
    <span className={`pz-fxg-capa${place || desenho ? '' : ' is-blank'}`} aria-hidden="true">
      {desenho ? (
        <img className="pz-fx-cover__place" src={desenho} alt="" draggable={false} />
      ) : null}
      {place ? (
        <img className="pz-fx-cover__place" src={svgDataUrl(place.svg)} alt="" draggable={false} />
      ) : null}
      {who ? (
        <img
          className={`pz-fx-cover__who${place ? ' is-front' : ''}`}
          src={svgDataUrl(who.svg)}
          alt=""
          draggable={false}
        />
      ) : null}
      {!place && !who && !desenho ? (
        <span className="pz-fx-cover__empty">
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray="2 2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z" />
          </svg>
        </span>
      ) : null}
    </span>
  )
}

/** Os cinco pontinhos: quanto da história está pronto (os cinco cheios ficam verdes). */
function Pontos({ item, linha = false }: { item: FaiscaGalleryItem; linha?: boolean }) {
  const { ready, filled } = faiscaGalleryStatus(item)
  if (filled === null) return null
  return (
    <span
      className={`pz-fxg-pontos${linha ? ' pz-fxg-pontos--linha' : ''}${ready ? ' is-pronta' : ''}`}
      role="img"
      aria-label={T.partes(filled)}
    >
      {FAISCA_SLOTS.map((slot) => (
        <span
          key={slot.id}
          className={`pz-fxg-ponto${item.faisca?.filled.includes(slot.id) ? ' is-cheio' : ''}`}
        />
      ))}
    </span>
  )
}

/** A arte do Pensa (a lâmpada). */
function PensaArte({ size = 84 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#b55a00"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
    </svg>
  )
}

/** Diz um texto na voz do APARELHO (o nome da ideia: nunca a voz do Zappy). */
function falarNoAparelho(texto: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  if (!('SpeechSynthesisUtterance' in window)) return
  window.speechSynthesis.cancel()
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'pt-BR'
  window.speechSynthesis.speak(voz)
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
    consumir: () => {
      const era = engolir.current
      engolir.current = false
      return era
    },
  }
}

function Icone({ d, cheio = false, size = 24 }: { d: string; cheio?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={cheio ? 'currentColor' : 'none'}
      stroke={cheio ? 'none' : 'currentColor'}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}
const ICONES = {
  voltar: 'M15 5 8 12l7 7',
  fechar: 'M6 6l12 12M18 6 6 18',
  continuar: 'M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z',
  copia: 'M8 8h12v12H8zM16 4H7a3 3 0 0 0-3 3v9',
  tirar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  maisUm: 'M12 5v14M5 12h14',
  livro: 'M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h6',
}

function IconeMais() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19" cy="12" r="2.2" />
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
  icone: string
  aoEscolher: () => void
}) {
  const segurar = useSegurarParaOuvir(rotulo)
  return (
    <button
      type="button"
      className={`pz-fxg-menu__item${variante ? ` pz-fxg-menu__item--${variante}` : ''}`}
      onPointerDown={segurar.onPointerDown}
      onPointerUp={segurar.onPointerUp}
      onPointerLeave={segurar.onPointerLeave}
      onPointerCancel={segurar.onPointerCancel}
      onClick={() => {
        if (segurar.consumir()) return
        aoEscolher()
      }}
    >
      <span className="pz-fxg-menu__icone">
        <Icone d={icone} />
      </span>
      {rotulo}
    </button>
  )
}

function Ladrilho({
  item,
  listen,
  readOnly,
  abrindo,
  menuAberto,
  aoAlternarMenu,
  aoFecharMenu,
  aoAbrir,
  aoCopiar,
  aoTirar,
}: {
  item: FaiscaGalleryItem
  listen: Listen
  readOnly: boolean
  abrindo: boolean
  menuAberto: boolean
  aoAlternarMenu: () => void
  aoFecharMenu: () => void
  aoAbrir: () => void
  aoCopiar: () => void
  aoTirar: () => void
}) {
  const menuRef = useRef<HTMLDivElement | null>(null)
  const gatilhoRef = useRef<HTMLButtonElement | null>(null)
  const segurar = useSegurarParaOuvir(item.title)
  const { filled } = faiscaGalleryStatus(item)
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
  const rotulo = [
    item.title,
    ...(filled === null ? [] : [T.partes(filled)]),
    ...(item.inStudio ? [T.noEstudio] : []),
  ].join(', ')
  return (
    <li className="pz-fxg-desenho" data-pz-faisca-ideia={item.id}>
      <button
        type="button"
        className="fx-bloco pz-fxg-desenho__foto"
        aria-label={rotulo}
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
        <Capa item={item} />
        <Pontos item={item} />
        {item.inStudio ? <span className="pz-fxg-estudio">{T.noEstudio}</span> : null}
        {abrindo ? <span className="pz-fxg-desenho__abrindo">{T.abrindo}</span> : null}
      </button>
      <div className="pz-fxg-desenho__linha">
        <span className="pz-fxg-desenho__nome">{item.title}</span>
        <FxSay size={56}>{listen([item.title], `Ouvir ${item.title}`, true)}</FxSay>
        {readOnly ? null : (
          <button
            ref={gatilhoRef}
            type="button"
            className="pz-fxg-mais"
            aria-label={T.mais(item.title)}
            aria-expanded={menuAberto}
            onClick={aoAlternarMenu}
          >
            <IconeMais />
          </button>
        )}
      </div>
      {menuAberto ? (
        <div ref={menuRef} className="pz-fxg-menu">
          <ItemDoMenu rotulo={T.copiar} icone={ICONES.copia} aoEscolher={aoCopiar} />
          <ItemDoMenu rotulo={T.tirar} variante="tirar" icone={ICONES.tirar} aoEscolher={aoTirar} />
        </div>
      ) : null}
    </li>
  )
}

/** A capa de uma história pronta (o lugar com quem brinca na frente). */
function CapaDaHistoria({ quem, onde }: { quem: string; onde: string }) {
  return <Capa item={{ id: `${quem}-${onde}`, title: '', faisca: { filled: [], quem, onde } }} />
}

/** "Começar de uma história": as quatro histórias prontas, cada uma com o Ouvir fora do botão. */
function JanelaDasHistorias({
  listen,
  aoFechar,
  aoEscolher,
}: {
  listen: Listen
  aoFechar: () => void
  aoEscolher: (historiaId: string) => void
}) {
  const tituloId = useId()
  const caixaRef = useRef<HTMLDivElement | null>(null)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  useEffect(() => {
    caixaRef.current?.querySelector<HTMLButtonElement>('.pz-fxg-modelo__escolher')?.focus()
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      aoFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aoFechar])
  const historia = FAISCA_HISTORIAS_PRONTAS.find((item) => item.id === escolhida) ?? null
  return (
    <div className="pz-fxg-janela" data-pz-faisca-historias="">
      <div
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="pz-fxg-janela__caixa"
      >
        <header className="pz-fxg-cabecalho">
          <h2 id={tituloId} className="pz-fxg-janela__titulo pz-fxg-display">
            {T.historias.titulo}
          </h2>
          {listen([T.historias.titulo], 'Ouvir')}
          <div className="pz-fxg-cabecalho__fim">
            <button
              type="button"
              className="pz-fxg-voltar"
              aria-label={T.historias.voltar}
              onClick={aoFechar}
            >
              <Icone d={ICONES.fechar} size={28} />
            </button>
          </div>
        </header>
        <ul className="pz-fxg-modelos">
          {FAISCA_HISTORIAS_PRONTAS.map((item) => {
            const nome = nomeDaHistoria(item)
            const passos = passosDaHistoria(item)
            const fala = `${nome}. Primeiro, ${passos[0]}. Depois, ${passos[1]}. No final, ${passos[2]}.`
            return (
              <li key={item.id} className="pz-fxg-modelo" data-escolhido={escolhida === item.id}>
                <button
                  type="button"
                  className="pz-fxg-modelo__escolher"
                  aria-pressed={escolhida === item.id}
                  onClick={() => setEscolhida(item.id)}
                >
                  <span className="pz-fxg-modelo__cena" aria-hidden="true">
                    <CapaDaHistoria quem={item.quem} onde={item.onde} />
                  </span>
                  <span className="pz-fxg-modelo__linha">
                    <span className="pz-fxg-cresce">
                      <span className="pz-fxg-modelo__nome pz-fxg-display">{nome}</span>
                      <span className="pz-fxg-passos">
                        {item.passos.map((acao, indice) => (
                          <span key={acao} className="pz-fxg-passo">
                            <b>{indice + 1}</b>
                            {passos[indice]}
                          </span>
                        ))}
                      </span>
                    </span>
                  </span>
                </button>
                <div className="pz-fxg-modelo__ouvir">{listen([fala], `Ouvir ${nome}`)}</div>
              </li>
            )
          })}
        </ul>
        <div className="pz-fxg-fim">
          <button
            type="button"
            className="fx-botao fx-botao--g"
            disabled={!historia}
            onClick={() => historia && aoEscolher(historia.id)}
          >
            {historia ? T.historias.comecarCom(nomeDaHistoria(historia)) : T.historias.escolha}
          </button>
        </div>
      </div>
    </div>
  )
}

export function FaiscaGallery<T extends FaiscaGalleryItem>({
  items,
  loading = false,
  failed = false,
  onRetry,
  readOnly,
  zappy,
  listen,
  notices,
  saved,
  onNew,
  onStory,
  onOpen,
  onDelete,
  onDuplicate,
  chegada = null,
  onChegadaVista,
  undoMs = FAISCA_GALLERY_UNDO_MS,
}: {
  /** As ideias, da mais nova à mais antiga. */
  items: readonly T[]
  loading?: boolean
  /** A leitura falhou (as ideias continuam guardadas). */
  failed?: boolean
  onRetry?: () => void
  readOnly: boolean
  /** A imagem do Zappy (só no Kids). */
  zappy?: string
  listen: Listen
  /** Os avisos do app (suporte, erro, recado): logo abaixo do cabeçalho. */
  notices?: ReactNode
  /** O selo do cabeçalho ("Guardado na sua conta", "Guardado nesta prévia"); sem ele, nada. */
  saved?: string
  onNew(): void
  /** "Começar de uma história": cria a ideia com a história pronta e a abre. */
  onStory(historiaId: string): void
  onOpen(id: string): void
  /** "Tirar daqui", depois que o Desfazer vence. `false` = não deu (a ideia volta). */
  onDelete(id: string): Promise<unknown>
  /** "Fazer uma cópia". `false` = não deu. */
  onDuplicate(id: string): Promise<boolean>
  /** As ideias que o responsável mandou e acabaram de entrar. */
  chegada?: FaiscaChegada | null
  onChegadaVista?: () => void
  /** Só para os testes encurtarem a espera. */
  undoMs?: number
}) {
  const chrome = usePensaHostChrome()
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [menuDe, setMenuDe] = useState<string | null>(null)
  const [todas, setTodas] = useState(false)
  const [historiasAberta, setHistoriasAberta] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; desfazer?: string } | null>(null)
  const [tirando, setTirando] = useState<string | null>(null)
  const [foram, setForam] = useState<ReadonlySet<string>>(new Set())
  const tirandoRef = useRef<string | null>(null)
  const relogioDesfazer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const relogioAviso = useRef<ReturnType<typeof setTimeout> | null>(null)
  const apagarRef = useRef(onDelete)
  apagarRef.current = onDelete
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
      setForam((atual) => {
        const proximo = new Set(atual)
        proximo.delete(id)
        return proximo
      })
      // O recado do "Tirei" ainda pode ter o relógio dele: sem isso, ele apagaria este.
      if (relogioAviso.current) clearTimeout(relogioAviso.current)
      setAviso({ texto: T.naoTirou })
      relogioAviso.current = setTimeout(() => setAviso(null), 4000)
    }
    void apagarRef.current(id).then((ok) => {
      if (ok === false) volta()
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

  // Sair da galeria (abrir uma ideia, trocar de página) tira de vez o que esperava o Desfazer.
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
    relogioAviso.current = setTimeout(() => setAviso(null), desfazer ? undoMs : 4000)
  }

  const tirar = (item: FaiscaGalleryItem) => {
    setMenuDe(null)
    fecharTirada()
    tirandoRef.current = item.id
    setTirando(item.id)
    relogioDesfazer.current = setTimeout(() => fecharTirada(), undoMs)
    mostrarAviso(T.tirou, item.id)
  }

  const desfazer = () => {
    if (relogioDesfazer.current) clearTimeout(relogioDesfazer.current)
    relogioDesfazer.current = null
    tirandoRef.current = null
    setTirando(null)
    setAviso(null)
  }

  const copiar = async (item: FaiscaGalleryItem) => {
    setMenuDe(null)
    const ok = await onDuplicate(item.id).catch(() => false)
    if (montado.current) mostrarAviso(ok ? T.copiou : T.naoCopiou)
  }

  const abrir = (id: string) => {
    setMenuDe(null)
    fecharTirada()
    setAbrindo(id)
    onOpen(id)
  }
  const nova = () => {
    fecharTirada()
    onNew()
  }

  const visiveis = useMemo(
    () => items.filter((item) => item.id !== tirando && !foram.has(item.id)),
    [items, tirando, foram],
  )
  // A lista releu sem a ideia que saiu: ela deixa a lista das escondidas.
  useEffect(() => {
    if (foram.size === 0) return
    const presentes = new Set(items.map((item) => item.id))
    if ([...foram].some((id) => !presentes.has(id)))
      setForam((atual) => new Set([...atual].filter((id) => presentes.has(id))))
  }, [items, foram])

  const pronta = !loading && !failed
  const temIdeias = pronta && visiveis.length > 0
  const ultima = temIdeias ? visiveis[0] : null
  const mostradas = todas ? visiveis : visiveis.slice(0, FAISCA_GALLERY_PRIMEIRAS)
  const falaDoZappy = failed ? T.naoVeio : temIdeias ? T.zappy : T.primeiraVez
  const falaDaPagina = [
    T.titulo,
    ...(loading ? [] : [falaDoZappy]),
    ...(temIdeias ? [T.continuar] : []),
    T.nova,
    T.historia,
    ...(temIdeias ? [T.todas] : []),
  ]
  const voltar = chrome?.back ?? null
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
    <header className="pz-fxg-cabecalho">
      {chrome?.menu ? <HostMenuButton menu={chrome.menu} /> : null}
      {voltar ? (
        <a
          href={voltar.href}
          className="pz-fxg-voltar"
          aria-label={voltar.label}
          onClick={aoVoltar}
        >
          <Icone d={ICONES.voltar} size={28} />
        </a>
      ) : null}
      <h1 className="pz-fxg-titulo pz-fxg-display">{T.titulo}</h1>
      {listen(falaDaPagina, 'Ouvir')}
      <div className="pz-fxg-cabecalho__fim">
        {saved ? (
          <span className="pz-fxg-selo-guardar" data-tom="ok">
            {saved}
          </span>
        ) : null}
      </div>
    </header>
  )

  if (loading)
    return (
      <div className="pz-fxg-galeria" data-pz-faisca-galeria="">
        {cabecalho}
        <div className="pz-fxg-espera fx-espera" role="status">
          <span className="fx-peca fx-espera-figura">
            <PensaArte size={92} />
          </span>
          <p className="pz-fxg-espera__titulo pz-fxg-display">{T.esperando}</p>
          <span className="fx-pontos" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    )

  return (
    <div className="pz-fxg-galeria" data-pz-faisca-galeria="">
      {cabecalho}
      {notices}

      {chegada ? (
        <div className="pz-fxg-recado" role="status">
          <span className="pz-fxg-cresce">
            {chegada.quantas === 1 ? T.chegouUma : T.chegaram(chegada.quantas)}
          </span>
          {listen([chegada.quantas === 1 ? T.chegouUma : T.chegaram(chegada.quantas)], 'Ouvir')}
          {chegada.abrir ? (
            <button
              type="button"
              className="fx-botao"
              onClick={() => {
                const id = chegada.abrir
                onChegadaVista?.()
                if (id) abrir(id)
              }}
            >
              {T.ver}
            </button>
          ) : null}
          <button
            type="button"
            className="pz-fxg-aviso__fechar"
            aria-label={T.fecharAviso}
            onClick={() => onChegadaVista?.()}
          >
            <Icone d={ICONES.fechar} />
          </button>
        </div>
      ) : null}

      <div className="pz-fxg-zappy">
        {zappy ? <img src={zappy} alt="" width={112} height={112} /> : null}
        <div className="fx-balao">
          <p>{falaDoZappy}</p>
          {listen([falaDoZappy], 'Ouvir o Zappy')}
        </div>
      </div>

      {failed ? (
        <div className="fx-carta pz-fxg-nao-veio" role="alert">
          <p className="pz-fxg-nao-veio__frase">{T.naoVeio}</p>
          <div className="pz-fxg-botoes">
            {onRetry ? (
              <button type="button" className="fx-botao" onClick={onRetry}>
                {T.tentar}
              </button>
            ) : null}
            {readOnly ? null : (
              <button type="button" className="fx-botao fx-botao--branco" onClick={nova}>
                {T.novaMesmoAssim}
              </button>
            )}
          </div>
        </div>
      ) : null}

      {ultima ? (
        <section aria-labelledby="pz-fxg-continuar" className="fx-carta pz-fxg-continuar">
          <span className="pz-fxg-continuar__foto" aria-hidden="true">
            <Capa item={ultima} />
          </span>
          <div className="pz-fxg-continuar__texto">
            <span className="pz-fxg-continuar__rotulo">
              {T.ideia} <Pontos item={ultima} linha />
            </span>
            <h2 id="pz-fxg-continuar" className="pz-fxg-continuar__nome pz-fxg-display">
              {ultima.title}
            </h2>
          </div>
          <button
            type="button"
            className="fx-botao fx-botao--g"
            aria-describedby="pz-fxg-continuar"
            disabled={abrindo !== null}
            onClick={() => abrir(ultima.id)}
          >
            <Icone d={ICONES.continuar} cheio size={28} />
            {abrindo === ultima.id ? T.abrindo : T.continuar}
          </button>
        </section>
      ) : null}

      {failed || readOnly ? null : (
        <nav aria-label={T.comecar} className="pz-fxg-comecos">
          <button
            type="button"
            className="fx-bloco pz-fxg-comeco"
            aria-label={T.nova}
            aria-describedby="pz-fxg-nova-frase"
            onClick={nova}
          >
            <span className="pz-fxg-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana pz-fxg-arte">
                <PensaArte />
                <span className="pz-fxg-mais-um">
                  <Icone d={ICONES.maisUm} size={26} />
                </span>
              </span>
            </span>
            <span className="pz-fxg-comeco__texto">
              <span className="pz-fxg-comeco__titulo pz-fxg-display">{T.nova}</span>
              <span id="pz-fxg-nova-frase" className="pz-fxg-comeco__frase">
                {T.novaFrase}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="fx-bloco pz-fxg-comeco pz-fxg-comeco--branco"
            aria-label={T.historia}
            aria-describedby="pz-fxg-historia-frase"
            onClick={() => setHistoriasAberta(true)}
          >
            <span className="pz-fxg-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana pz-fxg-arte pz-fxg-arte--claro">
                <Icone d={ICONES.livro} size={64} />
              </span>
            </span>
            <span className="pz-fxg-comeco__texto">
              <span className="pz-fxg-comeco__titulo pz-fxg-display">{T.historia}</span>
              <span id="pz-fxg-historia-frase" className="pz-fxg-comeco__frase">
                {T.historiaFrase}
              </span>
            </span>
          </button>
        </nav>
      )}

      {temIdeias ? (
        <section aria-labelledby="pz-fxg-todas" className="pz-fxg-secao">
          <h2 id="pz-fxg-todas" className="pz-fxg-secao-titulo pz-fxg-display">
            {T.todas}
          </h2>
          <ul className="pz-fxg-desenhos">
            {mostradas.map((item) => (
              <Ladrilho
                key={item.id}
                item={item}
                listen={listen}
                readOnly={readOnly}
                abrindo={abrindo === item.id}
                menuAberto={menuDe === item.id}
                aoAlternarMenu={() => setMenuDe((atual) => (atual === item.id ? null : item.id))}
                aoFecharMenu={() => setMenuDe(null)}
                aoAbrir={() => abrir(item.id)}
                aoCopiar={() => void copiar(item)}
                aoTirar={() => tirar(item)}
              />
            ))}
          </ul>
          {!todas && visiveis.length > FAISCA_GALLERY_PRIMEIRAS ? (
            <button type="button" className="pz-fxg-ver-mais" onClick={() => setTodas(true)}>
              {T.verMais}
            </button>
          ) : null}
        </section>
      ) : null}

      {aviso ? (
        <div className="pz-fxg-aviso" role="status">
          <span>{aviso.texto}</span>
          {aviso.desfazer ? (
            <button type="button" className="pz-fxg-aviso__desfazer" onClick={desfazer}>
              {T.desfazer}
            </button>
          ) : null}
          <button
            type="button"
            className="pz-fxg-aviso__fechar"
            aria-label={T.fecharAviso}
            onClick={() => {
              if (aviso.desfazer) fecharTirada()
              setAviso(null)
            }}
          >
            <Icone d={ICONES.fechar} />
          </button>
        </div>
      ) : null}

      {historiasAberta ? (
        <JanelaDasHistorias
          listen={listen}
          aoFechar={() => setHistoriasAberta(false)}
          aoEscolher={(historiaId) => {
            setHistoriasAberta(false)
            fecharTirada()
            onStory(historiaId)
          }}
        />
      ) : null}
    </div>
  )
}
